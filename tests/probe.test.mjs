import {test} from 'node:test';
import assert from 'node:assert/strict';
import {channel} from 'node:diagnostics_channel';
import {createProbe,recommend} from '../src/probe.js';
import {normalizeConfig} from '../src/config.js';
import {createRpcHandler} from '../src/index.js';
import {cacheUsage,createObserver,summarize} from '../src/metrics.js';

function fixture(hook, connect, makeWire) {
  const state = {key:'sk-example',calls:[],lookups:[],closed:0,config:normalizeConfig({enabledModels:['gpt-6-luna']})};
  const diagnostics = {logCredential:{read:async()=>`nap_${'a'.repeat(43)}`},fetch: async url=>{
    const request_id=url.searchParams.get('request_id'); state.lookups.push(request_id);
    return Response.json({success:true,data:{items:[{request_id,type:2,group:'room-12'}]}});
  }};
  const probe = createProbe({keys:{read:async()=>state.key},config:()=>state.config,diagnostics,createWire:makeWire ?? (()=>({
    connect:connect ?? (async()=>{}),close(){state.closed++;},async generate(t,signal,charge){
      charge(); state.calls.push(t); await hook?.(state,signal,charge);
      return {firstTextMs:t==='ws'?1:2,durationMs:3,connectionReuse:'reused',inputTokens:4,cachedTokens:0,
        requestId:t==='sse'?`req_test_${state.calls.length}`:undefined,raw:'sk-example'};
    }
  }))});
  const start=async()=>probe.start({...await probe.prepare(),confirmed:true}).run;
  async function finish(){await new Promise(resolve=>setImmediate(resolve));return probe.status().run;}
  return {probe,state,start,finish,diagnostics};
}
test('owner-only RPC refuses caller-selected targets and never dispatches on preview',async()=>{
  const {probe,state}=fixture(); const rpc=createRpcHandler({probe});
  const call=async(payload,kind='owner')=>(await rpc('settings',payload,undefined,{principal:{kind}})).value;
  const action='prepareTransportProbe';
  assert.equal((await call({action},'guest')).code,'ACCESS_DENIED');
  assert.equal((await call({action,url:'test'})).code,'INVALID_REQUEST');
  const {ticket}=await call({action});assert.ok(ticket);
  assert.equal((await call({action:'startTransportProbe',ticket})).ok,false);
  assert.equal(state.calls.length,0);
});
test('single use, one active run, 3+3, exact attribution, sanitized result and decision',async()=>{
  const {probe,state,finish}=fixture(); const plan={...await probe.prepare(),confirmed:true};
  probe.start(plan);assert.throws(()=>probe.start(plan));await assert.rejects(probe.prepare());
  const run=await finish();assert.equal(run.state,'done');assert.equal(run.sent,6);assert.equal(run.decision,'expand');
  assert.deepEqual(state.calls,['sse','sse','sse','ws','ws','ws']);assert.equal(state.closed,1);
  assert.equal(state.lookups.length,3);assert.equal(run.rows[0].room,'room-12');assert.equal(run.rows[3].room,undefined);
  assert.doesNotMatch(JSON.stringify(run),/sk-example|req_test|nap_/);assert.throws(()=>probe.start(plan));
  run.rows[4].durationMs=4;assert.equal(recommend(run.rows),'defer');assert.equal(probe.status().run.rows[4].durationMs,3);
});
test('fatal errors stop both groups, other failures stop only one, no retries',async()=>{
  for(const code of ['AUTH','QUOTA','ACCESS','RATE_LIMIT','INCOMPLETE','PROTOCOL','DISCONNECTED','sk-example']){
    const {start,state,finish}=fixture(s=>{if(s.calls.length===1)throw Object.assign(new Error('sk-example'),{code});});
    await start();const result=await finish();assert.equal(result.state,'failed');assert.equal(result.decision,'defer');
    assert.equal(state.calls.length,['AUTH','QUOTA','ACCESS','RATE_LIMIT'].includes(code)?1:4);
    assert.doesNotMatch(JSON.stringify(result),/sk-example/);
  }
});
test('handshake failure never sends WS; changed credentials and cancellation veto further sends',async()=>{
  const a=fixture(undefined,async()=>{throw Error();});await a.start();assert.equal((await a.finish()).handshake,'failed');assert.equal(a.state.calls.length,3);
  const b=fixture(s=>s.key='sk-updated');await b.start();assert.equal((await b.finish()).reason,'CHANGED');assert.equal(b.state.calls.length,1);
  for(const reset of [true,false]){
    const c=fixture((s,signal)=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error()))));
    const run=await c.start();await c.finish();assert.throws(()=>c.probe.cancel({runId:'wrong'}));
    if(reset)await c.probe.reset();else c.probe.cancel(run);
    const result=await c.finish();assert.equal(result?.state,reset?undefined:'cancelled');assert.equal(c.state.closed,1);assert.equal(c.state.calls.length,1);
  }
});
test('handshake-only RPC is single flight, never generates, and leaves the paid snapshot untouched',async()=>{
  let attempts=0;
  const {probe,state}=fixture(undefined,async()=>{attempts++;throw Object.assign(Error('sk-example'),{httpStatus:502,code:'UPGRADE'});});
  const rpc=createRpcHandler({probe});
  const call=async(payload,kind='owner')=>(await rpc('settings',payload,undefined,{principal:{kind}})).value;
  const action='diagnoseHandshake';
  assert.equal((await call({action},'guest')).code,'ACCESS_DENIED');
  assert.equal((await call({action,url:'bad'})).code,'INVALID_REQUEST');
  const pending=call({action}); assert.equal((await call({action})).ok,false);
  const {result}=await pending;
  assert.equal(result.httpStatus,502);assert.equal(result.reason,'UPGRADE');assert.equal(result.handshake,'failed');
  assert.equal(attempts,1); assert.equal(state.closed,1);assert.equal(state.calls.length,0);assert.equal(probe.status().run,null);
  assert.doesNotMatch(JSON.stringify(result),/sk-example/);
});
test('handshake factory failures return only a safe proxy configuration code', async () => {
  const f = fixture(undefined, undefined, () => { throw Object.assign(Error('private proxy detail'), { code: 'PROXY_NOT_CONFIGURED' }); });
  const result = await f.probe.handshake();
  assert.equal(result.handshake, 'failed');
  assert.equal(result.reason, 'PROXY_NOT_CONFIGURED');
  assert.doesNotMatch(JSON.stringify(result), /private proxy detail/);
  assert.equal(f.state.closed, 0);
});
test('nonfatal handshake rejection preserves SSE attribution and distinguishes unavailable evidence',async()=>{
  for (const reason of ['confirmed','needs_token','denied','not_found']) {
    const f=fixture(undefined,async()=>{throw Object.assign(Error(),{code:'UPGRADE',httpStatus:400});});
    if(reason==='needs_token') f.diagnostics.logCredential.read=async()=>undefined;
    if(reason==='denied') f.diagnostics.fetch=async()=>new Response(null,{status:403});
    if(reason==='not_found') f.diagnostics.fetch=async()=>Response.json({success:true,data:{items:[]}});
    await f.start();const run=await f.finish();assert.equal(run.sent,3);assert.equal(run.httpStatus,400);
    assert.deepEqual(run.rows.map(r=>r.roomState),Array(3).fill(reason));
  }
});
test('missing or inconsistent usage is unknown, real zero counts, ratio uses totals',()=>{
  const usage=(n,c)=>cacheUsage({input_tokens:n,input_tokens_details:{cached_tokens:c}});
  for(const args of [[0,0],[2,3],[1,-1],[1,null],[1],[3,1.2]])assert.equal(usage(...args),undefined);
  const ok={transport:'sse',outcome:'ok'};
  assert.deepEqual(summarize([{...ok,...usage(1,0),connectionReuse:'first'},{...ok,...usage(9,8),connectionReuse:'reused'},ok,{...ok,...usage(9,1),outcome:'failed'}]),{samples:4,known:2,reused:1,cacheSamples:2,cachePercent:80});
});
test('observer correlates by identity across interleaved dispatch and drops stale callbacks',()=>{
  const observer=createObserver(),socket={},seen=[];
  const create=()=>{const request={method:'POST',path:'/v1/responses',origin:'test'};channel('undici:request:create').publish({request});return request;};
  const track=i=>observer.run(create,x=>seen.push([i,x]));const send=request=>channel('undici:client:sendHeaders').publish({request,socket});
  try {const a=track(1),b=track(2);send(create());send(b);send(a);const c=track(3);observer.reset();send(c);send(track(4));}finally{observer.close();}
  send(track(5));assert.deepEqual(seen,[[2,'first'],[1,'reused'],[4,'first']]);
});
