import test from 'node:test';
import assert from 'node:assert/strict';
import { recentAttempt } from '../src/diagnostics.js';
import { createRpcHandler } from '../src/index.js';

test('wallet RPC uses the billing reader and refuses conflicting units',async()=>{
  const {diagnostics,add,query}=fixture();
  delete diagnostics.billing;
  add('chat','request-one',{input_tokens:10,input_tokens_details:{cached_tokens:8}});
  for (const meta of [{},{currency:'USD'},{quota_per_unit:1000}]) {
    diagnostics.fetch=async url=>Response.json({success:true,data:url.pathname.endsWith('/stat')?
      {quota:500000,...meta}:{total:1,items:[{request_id:'request-one',type:2,quota:25,group:'room-12',...meta}]}});
    const {wallet}=await query('chat');
    assert.equal(wallet.latest.cached,8);
    assert.equal(wallet.latest.room,'room-12');
    assert.equal(wallet.session,Object.keys(meta).length?undefined:0.00005);
    assert.equal(wallet.month,Object.keys(meta).length?undefined:1);
  }
});

test('walletLocal is owner-only, scoped and reads neither PAT nor billing', async () => {
  const {add,query,diagnostics}=fixture();
  diagnostics.logCredential.read=diagnostics.billing=()=>assert.fail('remote lookup');
  add('chat','secret-request',{input_tokens:10,input_tokens_details:{cached_tokens:7}});
  add('other','other-request',{input_tokens:99});
  const local={action:'walletLocal'};
  const {wallet}=await query('chat','owner',local);
  assert.deepEqual([wallet.state,wallet.latest.cached,wallet.total],['local',7,1]);
  assert.doesNotMatch(JSON.stringify(wallet),/secret-request|room|fee/);
  assert.equal((await query('chat','guest',local)).ok,false);
  assert.equal((await query('','owner',local)).ok,false);
});

function fixture() {
  const recent = recentAttempt(Date.now, {run: fn => fn()});
  const log = new Map();
  let token = 'nap_' + 'a'.repeat(43);
  const diagnostics = {recent, logCredential:{read:async()=>token}, billing:async (_,pat,ids)=>({
    state:pat?'ok':'needs_token', byId:new Map(ids.filter(k=>pat && log.has(k)).map(k=>[k,log.get(k)])), today:0, month:2,
  })};
  function add(sessionId,requestId,usage) {
    const record = recent.begin({sessionId,model:'astra',effort:'medium'});
    record.observe(()=>{});
    record.headers({requestId});
    record.providerEvent({type:'response.completed',response:{usage}});
    record.finish('ok');
  }
  const rpc = createRpcHandler({diagnostics,keys:{read:async()=> 'configured'}});
  const query = async (sessionId,kind='owner',extra={}) => (await rpc('settings',{action:'wallet',sessionId,...extra},undefined,{principal:{kind}})).value;
  return {add,query,recent,log,diagnostics,unset(){token=undefined;}};
}

test('wallet keeps session entries past the global diagnostic window, counts zero, never discloses ids',async()=>{
  const {add,query,recent,log}=fixture();
  add('chat-A','request-old'); log.set('request-old',{fee:0.013});
  for(let i=0;i<25;i++) add('chat-B',`request-other-${i}`);
  add('chat-A','request-new',{input_tokens:10,input_tokens_details:{cached_tokens:0},output_tokens:2});
  log.set('request-new',{fee:0,room:'room-3'});
  const {wallet}=await query('chat-A');
  assert.equal(wallet?.session,0.013);
  assert.deepEqual([wallet.total,wallet.matched,wallet.today,wallet.month],[2,2,0,2]);
  assert.deepEqual(wallet.latest,{model:'astra',effort:'medium',input:10,cached:0,output:2,room:'room-3',fee:0});
  assert.doesNotMatch(JSON.stringify(wallet),/request-|chat-|nap_/);
  assert.doesNotMatch(JSON.stringify(recent.history()),/chat-/);
  assert.equal((await query('chat-C')).wallet.latest,undefined);
});

test('no token keeps local counts, missing cache stays unknown; duplicates cannot transfer fees',async()=>{
  const {add,query,log,unset}=fixture();
  add('A','request-shared',{input_tokens:3}); add('B','request-shared');
  log.set('request-shared',{fee:1,room:'room-4'});
  const {wallet}=await query('A');
  assert.equal(wallet?.matched,0); assert.equal(wallet.latest.room,undefined); assert.equal(wallet.session,undefined);
  unset(); const result=(await query('A')).wallet;
  assert.equal(result.state,'needs_token'); assert.equal(result.latest.input,3); assert.equal(result.latest.cached,undefined);
});

test('restrict owner RPC, reject forged ids, discard credential reset or changed request during read',async()=>{
  const {query,add,diagnostics,recent,unset}=fixture();
  assert.equal((await query('A','guest')).code,'ACCESS_DENIED');
  assert.equal((await query('A','owner',{requestId:'request-forged'})).code,'INVALID_REQUEST');
  assert.equal((await query('')).code,'INVALID_REQUEST');
  for (const change of [()=>recent.clear(),()=>add('A','request-next'),unset]) {
    diagnostics.billing=async()=>{change();return {state:'ok',byId:new Map(),month:99};};
    assert.equal((await query('A')).code,'WALLET_CHANGED');
  }
});
