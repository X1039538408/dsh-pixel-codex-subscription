import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import test from 'node:test';
import { createPixelAdapter, profileFor } from '../src/index.js';
import { recentAttempt } from '../src/diagnostics.js';
import { PROVIDERS } from '../src/catalog.js';

const provider = PROVIDERS.codex, model = 'gpt-6.2-sol';
const request = { provider, model, messages: [{ role:'user', content:[{ type:'text', text:'private-prompt' }] }] };
const headers = { 'content-type':'text/event-stream', 'x-oneapi-request-id':'pixel-test-0001' };
const partial = ['response.output_item.added','response.output_text.delta'].map((type,i) => `data: ${JSON.stringify(i ? {type,output_index:0,delta:'private-output'} : {type,output_index:0,item:{id:'msg_test',type:'message',role:'assistant',content:[]}})}\n\n`).join('');
function fixture(fetch, timeout = 2000) {
  const recent = recentAttempt(), scope = new AsyncLocalStorage();
  const profile = profileFor({},'codex',fetch,()=>scope.getStore());
  const profiles = new Map([[provider,{...profile,streamIdleTimeoutMs:timeout}]]);
  const adapter = createPixelAdapter(()=>profiles,{read:async ()=>'sk-fixture-only'},undefined,{scope,begin:recent.begin});
  return { recent, async consume(prepared=false, signal) {
    const source = prepared ? await adapter.prepareCall(provider,model) : adapter;
    const events=[];
    for await(const e of source.stream({...request,signal})) events.push(e);
    return events;
  }};
}
test('six idle presets affect both profiles without an earlier SDK deadline',()=>{
  for(const group of ['codex','api']) {
    assert.equal(profileFor({},group).streamIdleTimeoutMs,600000);
    for(const minutes of [2,3,5,10,20,30]) {
      const p=profileFor({streamIdleTimeoutMinutes:minutes},group);
      assert.equal(p.streamIdleTimeoutMs,minutes*60000);
      assert.ok(p.timeoutMs>p.streamIdleTimeoutMs);
    }
    assert.throws(()=>profileFor({streamIdleTimeoutMinutes:9},group));
  }
});
test('real DSH watchdog finalizes once after headers, with or without an emitted chunk', {timeout:5000}, async()=>{
  const keepAlive=setInterval(()=>{},1000);
  try {
    for(const data of [': ping\n\n',partial]) {
      let calls=0;
      const f=fixture(async (_,init)=>{
        calls++;
        return new Response(new ReadableStream({start(c){
          c.enqueue(new TextEncoder().encode(data));
          init.signal.addEventListener('abort',()=>c.error(new Error('aborted')),{once:true});
        }}),{headers});
      },350);
      await assert.rejects(f.consume(data===partial),/stream idle timeout after 350ms/);
      await new Promise(resolve=>setImmediate(resolve));
      const row=f.recent.get();
      assert.equal(calls,1);
      assert.equal(f.recent.history().length,1);
      assert.equal(row.failure,'IDLE_TIMEOUT');
      assert.equal(row.phase,data===partial?'streaming':'waiting');
      assert.equal(row.eventCount>0,data===partial);
      assert.equal(row.status,200);
      assert.equal(row.requestId,'pixel-test-0001');
      assert.doesNotMatch(JSON.stringify(row),/private-|sk-fixture/);
    }
  } finally { clearInterval(keepAlive); }
});
test('connection, HTTP, early EOF, interrupted output and caller cancellation are distinct',async()=>{
  for (const [fetch,failure] of [
    [async()=>{throw Object.assign(new Error('private-network'),{code:'ECONNREFUSED'});},'CONNECTION'],
    [async()=>new Response('private-failure',{status:503}),'HTTP'],
    [async()=>new Response(': ping\n\n',{headers}),'WAIT_RESPONSE'],
    [async()=>new Response(partial,{headers}),'STREAM_INTERRUPTED'],
  ]) {
    const f=fixture(fetch);
    assert.equal((await f.consume()).at(-1).reason.kind,'error',failure);
    assert.equal(f.recent.get().failure,failure);
    assert.doesNotMatch(JSON.stringify(f.recent.history()),/private-/);
  }
  const abort = new AbortController();
  const f=fixture(async()=>{abort.abort(); throw new Error('stopped');});
  assert.equal((await f.consume(true,abort.signal)).at(-1).reason.kind,'aborted');
  assert.equal(f.recent.get().outcome,'cancelled');
  assert.equal(f.recent.get().consecutiveFailures,0);
});
test('timing, overlapping calls, terminal ordering, bound, reset and key epoch',()=>{
  let t=0;
  const recent=recentAttempt(()=>t), a=recent.begin(request), b=recent.begin(request);
  a.sent({model}); t=11; a.headers({model,status:200}); t=22; a.chunk();
  b.sent({model}); b.finish('failed'); t=35; a.chunk(); t=50; a.finish('ok');
  const [ok,failed]=recent.history();
  assert.deepEqual([ok.headersMs,ok.firstEventMs,ok.lastEventAgoMs,ok.durationMs,ok.eventCount],[11,22,15,50,2]);
  assert.deepEqual([ok.consecutiveFailures,failed.consecutiveFailures],[0,1]);
  for(let i=0;i<25;i++) recent.begin(request).finish('failed');
  assert.equal(recent.history().length,20);
  assert.equal(recent.get().consecutiveFailures,25);
  const stale=recent.begin(request); recent.clear(); stale.finish('failed');
  assert.deepEqual(recent.history(),[]);
});
