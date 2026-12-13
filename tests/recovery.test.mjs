import assert from 'node:assert/strict';
import test from 'node:test';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createPixelAdapter, profileFor } from '../src/index.js';
import { createRecovery } from '../src/recovery.js';
import { recentAttempt } from '../src/diagnostics.js';
import { normalizeConfig } from '../src/config.js';
import { PROVIDERS } from '../src/catalog.js';

const headers = {'content-type':'text/event-stream'};
const frame = data => `data: ${JSON.stringify(data)}\n\n`;
const item = {type:'message', id:'msg_test', role:'assistant', status:'completed', content:[{type:'output_text',text:'yes',annotations:[]}]};
const partial = frame({type:'response.output_item.added',output_index:0,item:{...item,content:[]}}) + frame({type:'response.output_text.delta',output_index:0,delta:'yes'});
const ok = () => new Response(partial + frame({type:'response.output_item.done',output_index:0,item}) + frame({type:'response.completed',response:{id:'resp_ok',status:'completed',output:[item],usage:{input_tokens:1,output_tokens:1,total_tokens:2}}}),{headers});
const fail = code => () => { throw Object.assign(new Error('private-error'),{code}); };
const http = (status, seconds, code) => () => new Response(JSON.stringify({error:{code,message:'error'}}),{status,headers:{'content-type':'application/json',...(seconds != null ? {'retry-after':String(seconds)} : {})}});
function fixture(replies, policy={}, {model='gpt-6.2-sol', pause, proxyMode='direct', timeout=2000}={}) {
  const group = model.startsWith('gpt')?'codex':'api', provider = PROVIDERS[group];
  const cfg = normalizeConfig({proxyMode}), now=()=>clock;
  let clock=500, key='sk-fixture';
  const recent=recentAttempt(now,{run: fn=>fn()}), scope=new AsyncLocalStorage(), requests=[], delays=[];
  const send = alternate => async (url, init) => {
    requests.push({alternate,url,body:init.body,headers:init.headers,redirect:init.redirect});
    const response=await replies.shift()(init);
    Object.defineProperty(response,'url',{value:url});
    return response;
  };
  const recovery=createRecovery({baseURL:cfg.baseURL,policy:()=>({...cfg.recovery,...policy}),now,alternate:send(true),pause:pause ?? (async ms=>{delays.push(ms);})});
  const profile=profileFor(cfg,group,send(false),()=>scope.getStore());
  const profiles=new Map([[provider,{...profile,streamIdleTimeoutMs:timeout}]]);
  const adapter=createPixelAdapter(()=>profiles,{read:async()=>key},undefined,{scope,begin:recent.begin,recovery});
  async function consume(signal, direct=false) {
    const source=direct ? adapter : await adapter.prepareCall(provider,model);
    return Array.fromAsync(source.stream({provider,model,sessionId:'room-abc',signal,messages:[{role:'user',content:[{type:'text',text:'private-question'}]}]}));
  }
  return {consume,requests,recent,delays,recovery,tick:ms=>{clock+=ms;},rotate:()=>{key='sk-changed';}};
}

const gateway = (status=502, type='text/html') => () => new Response('<!DOCTYPE html><style>private-css</style><span id="label-request-id"></span><span class="v">abcdef1234567890123</span>192.0.2.1<script>secret</script>QEdge CDN', {status, headers:{'content-type':type}});
test('gateway page is replaced before the SDK, without enabling billable retries',async()=>{
  const f=fixture([gateway()]);
  const result=JSON.stringify(await f.consume());
  assert.doesNotMatch(result,/DOCTYPE|private-css|192\.0\.2|<script|secret/i);
  assert.match(result,/502.*国内.*保守/);
  assert.match(result,/abcdef1234567890123/);
  assert.equal(f.requests.length,1);
  assert.equal(f.recent.history()[0].gatewayId,'abcdef1234567890123');
  assert.equal(f.recent.history()[0].requestId,undefined);
});
test('gateway failover recovers or reports final retry and route without leaking HTML',async()=>{
  const f=fixture([gateway(),ok],{mode:'balanced'});
  assert.equal((await f.consume()).at(-1).reason.kind,'stop');
  assert.deepEqual(f.requests.map(r=>r.alternate),[false,true]);
  assert.deepEqual(f.recovery.health().map(r=>[r.route,r.routeFailures]),[['cn',1],['api',0]]);
  f.recovery.reset();
  assert.deepEqual(f.recovery.health(),[]);
  for(const model of ['gpt-6.2-sol','kimi-k3.1-pro','deepseek-v4.1-flash-1017']) {
    const g=fixture([gateway(503),gateway(504,'text/plain')],{mode:'balanced',maxRetries:1},{model});
    const result=JSON.stringify(await g.consume());
    assert.doesNotMatch(result,/DOCTYPE|private-css|192\.0\.2|secret/i);
    assert.match(result,/504.*国际.*已重试 1 次/);
    assert.deepEqual(g.delays,[1000]);
  }
});
test('real prepared and direct calls: same payload and one terminal result on either backup',async()=>{
  for(const proxyMode of ['direct','environment']) {
    const f=fixture([fail('ECONNREFUSED'),ok],{},{proxyMode});
    const events=await f.consume(undefined,proxyMode==='direct');
    assert.equal(events.at(-1).reason.kind,'stop');
    assert.equal(events.filter(e=>e.type==='usage').length,1);
    assert.equal(events.filter(e=>e.type==='finish').length,1);
    const hosts=proxyMode==='direct'?['cn','api']:['api','cn'];
    assert.deepEqual(f.requests.map(r=>r.url),hosts.map(h=>`https://${h}.ai-pixel.online/v1/responses`));
    const [a,b]=f.requests;
    assert.deepEqual(b,{...a,alternate:true,url:b.url});
    assert.equal(b.redirect,'manual');
    const wallet = f.recent.wallet('room-abc').summary({state:'needs_token',byId:new Map()});
    assert.deepEqual([wallet.total,wallet.latest.input,wallet.latest.cached,wallet.latest.output],[2,1,undefined,1]);
    assert.equal(f.recent.wallet('unrelated').summary({state:'needs_token',byId:new Map()}).total,0);
    assert.deepEqual(f.recent.history().map(r=>[r.route,r.retryIndex,r.switchReason,r.switched,r.outcome]),[[hosts[1],1,'CONNECT',true,'ok'],[hosts[0],0,undefined,false,'failed']]);
    assert.doesNotMatch(JSON.stringify(f.recent.history()),/private-|sk-fixture|room-abc/);
  }
});
test('Chat and Messages retain exact protocol and body; budget is shared across hosts',async()=>{
  for(const [model,path] of [['kimi-k3.1-pro','chat/completions'],['deepseek-v4.1-flash-1017','messages?beta=true']]) {
    const f=fixture(Array(5).fill(fail('ENOTFOUND')),{},{model});
    assert.equal((await f.consume()).at(-1).reason.kind,'error');
    assert.deepEqual(f.requests.map(r=>r.url),['cn','api','cn'].map(h=>`https://${h}.ai-pixel.online/v1/${path}`));
    assert.equal(new Set(f.requests.map(r=>r.body)).size,1);
    assert.deepEqual(f.delays,[1000,2000]);
  }
});
test('fail closed on uncertain send, permanent errors, disabled recovery, and missing or long rate hints',async()=>{
  for(const [first,policy] of [[fail('EAI_AGAIN'),{enabled:false}],[http(503),{}],...[fail('ECONNRESET'),fail('ETIMEDOUT'),fail('UND_ERR_SOCKET'),http(400),http(401),http(402),http(403),http(429),http(429,61),http(429,'bad'),http(503,2,'insufficient_user_quota'),http(500),()=>new Response(': ping\n\n',{headers})].map(fn=>[fn,{mode:'aggressive'}])]) {
    const f=fixture([first,ok],policy);
    assert.equal((await f.consume()).at(-1).reason.kind,'error');
    assert.equal(f.requests.length,1);
  }
});
test('balanced: transient status, Retry-After minimum, no rate-limit hopping or disabled switching',async()=>{
  for(const status of [502,503,504,429]) {
    const f=fixture([http(status,3),ok],{mode:'balanced',failover:status!==503});
    assert.equal((await f.consume()).at(-1).reason.kind,'stop');
    assert.deepEqual(f.delays,[3000]);
    assert.equal(f.requests[1].alternate,![429,503].includes(status));
  }
});
test('business errors take precedence over gateway status and ambiguous network causes',async()=>{
  for(const first of [http(503,undefined,'rate_limit_exceeded'),http(429,2,'insufficient_quota'),http(502,2,'context_length_exceeded'),()=>{throw new AggregateError(['ECONNREFUSED','ECONNRESET'].map(code=>({code})));}]) {
    const f=fixture([first,ok],{mode:'balanced'});
    await f.consume(); assert.equal(f.requests.length,1);
  }
});
test('policy updates during first preparation do not cancel it; revocation does',async()=>{
  for(const credentials of [false,true]) {
    const f=fixture([]); let sent=0;
    await Array.fromAsync(f.recovery.run({},f.recent.begin,async function*(record){
      f.recovery.reset({credentials});
      try {record.dispatch(()=>sent++, 'https://cn.ai-pixel.online/v1/responses',{body:'{}',headers:{}});} catch { /* no dispatch */ }
      yield {type:'finish',reason:{kind:'stop'}};
    }));
    assert.equal(sent,credentials?0:1);
  }
});
test('cooling primary is bypassed without probes and returns after the deadline',async()=>{
  const f=fixture([fail('EAI_AGAIN'),ok,fail('EAI_AGAIN'),ok,ok,ok],{threshold:2,cooldownMinutes:1});
  await f.consume(); await f.consume();
  assert.equal(f.recent.history()[1].cooldownUntil,60500);
  await f.consume(); assert.equal(f.recent.get().switchReason,'COOLDOWN');
  f.tick(60000); await f.consume();
  assert.deepEqual(f.requests.map(r=>r.alternate),[false,true,false,true,true,false]);
});
test('abort, reset or credential drift during backoff never sends the retry',async()=>{
  for(const action of ['abort','reset','rotate']) {
    const ctrl=new AbortController();
    const f=fixture([fail('EAI_AGAIN'),ok],{},{pause:async()=>action==='abort'?ctrl.abort():action==='reset'?f.recovery.reset():f.rotate()});
    if(action==='rotate') assert.equal((await f.consume(ctrl.signal)).at(-1).reason.kind,'error');
    else await assert.rejects(f.consume(ctrl.signal),{code:'ABORTED'});
    assert.equal(f.requests.length,1);
  }
});
test('both routes cooling: stop retrying; next user request gets one primary attempt',async()=>{
  const f=fixture(Array(10).fill(fail('ENOTFOUND')),{threshold:2,maxRetries:3});
  await f.consume(); await f.consume();
  assert.deepEqual(f.requests.map(r=>r.alternate),[false,true,false,true,false]);
  assert.deepEqual(f.delays,[1000,2000,4000]);
});
test('changed request body, reasoning activity and billed usage never replay',async()=>{
  for(const action of ['body','thinking','usage']) {
    const f=fixture([]); let sent=0, attempts=0;
    const chunks=await Array.fromAsync(f.recovery.run({},f.recent.begin,async function*(record){
      const trace={}; record.sent(trace);
      try { record.dispatch(()=>sent++, 'https://cn.ai-pixel.online/v1/responses',{body:String(attempts++),headers:{}}); }
      catch { yield {type:'finish',reason:{kind:'error'}}; return; }
      trace.code='ENOTFOUND';
      if(action==='thinking') record.output();
      if(action==='usage') yield {type:'usage',usage:{inputTokens:12,totalTokens:12}};
      yield {type:'finish',reason:{kind:'error'}};
    }));
    assert.equal(sent,1); assert.equal(attempts,action==='body'?2:1);
    assert.equal(chunks.filter(c=>c.type==='usage').length,action==='usage'?1:0);
  }
});
test('watchdog: aggressive retries heartbeat only, never text or tool events; balanced never retries idle',{timeout:6000},async()=>{
  const timer=setInterval(()=>{},1000);
  const tool=frame({type:'response.output_item.added',output_index:0,item:{type:'function_call',id:'fc_test',call_id:'call_test',name:'example',arguments:''}})+frame({type:'response.function_call_arguments.delta',output_index:0,delta:'{}'});
  try {
    for(const [mode,data,retry] of [['aggressive',': ping\n\n',true],['balanced',': ping\n\n',false],['aggressive',partial,false],['aggressive',tool,false]]) {
      const stall=init=>new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(data));init.signal.addEventListener('abort',()=>c.error(new Error('aborted')),{once:true});}}),{headers});
      const f=fixture([stall,ok],{mode},{timeout:300});
      if(retry) assert.equal((await f.consume()).at(-1).reason.kind,'stop');
      else await assert.rejects(f.consume(),/stream idle timeout/);
      assert.equal(f.requests.length,retry?2:1);
      assert.equal(f.recent.history().at(-1).failure,'IDLE_TIMEOUT');
    }
  } finally {clearInterval(timer);}
});
