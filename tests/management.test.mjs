import assert from 'node:assert/strict';
import test from 'node:test';
import { createRpcHandler, createPixelAdapter, profileFor } from '../src/index.js';
import { Config, normalizeConfig } from '../src/config.js';
import { createReadOnlyService } from '../src/read-only.js';
import { createManagement, modelStatus } from '../src/management.js';
import { discover } from '../src/dynamic.js';
test('fresh configuration has no implicit built-in models while saved choices survive',()=>{
  const fresh=normalizeConfig({});
  assert.deepEqual(fresh.enabledModels,[]);
  assert.deepEqual(fresh.enabledApiModels,[]);
  assert.deepEqual(modelStatus(fresh).models,[]);
  const legacy=normalizeConfig({enabledModels:['gpt-6-luna'],enabledApiModels:['kimi-k3.1-pro']});
  assert.deepEqual(modelStatus(legacy).models.map(model=>model.id),['gpt-6-luna','kimi-k3.1-pro']);
});
test('Chat-only GPT listing permits explicit Responses confirmation without silently choosing either',()=>{
  const [candidate]=discover({data:[{id:'gpt-6.3-astra',supported_endpoint_types:['openai']}]});
  assert.equal(candidate.manualResponses,true);
  assert.deepEqual(candidate.apis,['openai-responses','openai-completions']);
});
const row = { id:'future-chat', name:'Future', api:'openai-completions', contextWindow:32768, maxTokens:1024, vision:false, reasoning:false };
const owner = { principal: { kind: 'owner' } };
function fixture(fetchImpl) {
  let cfg = normalizeConfig({}), key = 'sk-fixture-test';
  const keys = { read: async () => key };
  const reads = createReadOnlyService({baseURL:cfg.baseURL, fetch:fetchImpl ?? (async (url,init) => {
    assert.equal(init.method,'GET'); assert.equal(init.redirect,'error'); assert.ok(url.endsWith('/models'));
    return Response.json({data:[{id:row.id,supported_endpoint_types:['openai']},{id:'other-model'},{id:key}]});
  })});
  const status = () => modelStatus(cfg);
  const management = createManagement({keys,reads,config:()=>cfg});
  let q = Promise.resolve();
  function manage(command) {
    const task = q.then(async () => { const patch = await management.patch(command); cfg = normalizeConfig(Config({...cfg,...patch})); });
    q = task.catch(()=>{}); return task;
  }
  const rpc = createRpcHandler({keys,reads,status,management,manage});
  return {status, config:()=>cfg, rotate:()=>{key='sk-rotated-test';}, invoke:async (command,peer=owner)=>(await rpc('settings',command,undefined,peer)).value};
}
test('directory snapshot required for additions, no leaked credentials, duplicates or wrong protocols',async()=>{
  const f=fixture(); const command={action:'discoverModels'};
  assert.equal((await f.invoke(command,{})).code,'ACCESS_DENIED');
  const found=await f.invoke(command); assert.equal(found.ok,true); assert.doesNotMatch(JSON.stringify(found),/sk-fixture/);
  const add={action:'manageModels',op:'add',revision:f.status().revision,snapshot:found.snapshot,models:[row]};
  assert.equal((await f.invoke(add,{})).code,'ACCESS_DENIED');
  for (const models of [[row,row],[{...row,id:'unknown'}],[{...row,api:'openai-responses'}],[{...row,maxTokens:999999}]]) {
    assert.equal((await f.invoke({...add,models})).code,'INVALID_MODEL');
  }
  const saved=await f.invoke(add); assert.equal(saved.ok,true); assert.equal(saved.status.models.at(-1).custom,true);
  assert.equal((await f.invoke(add)).code,'STALE_CONFIG');
  f.rotate(); assert.equal((await f.invoke({...add,revision:saved.status.revision,models:[{...row,id:'other-model'}]})).code,'STALE_DIRECTORY');
});
test('hidden definition survives persisted config, prepared dispatch and edits; concurrent writes cannot clobber',async()=>{
  const f=fixture(); const {snapshot}=await f.invoke({action:'discoverModels'});
  const send=(op,data)=>f.invoke({action:'manageModels',revision:f.status().revision,op,...data});
  assert.equal((await send('add',{snapshot,models:[row]})).ok,true);
  const [hidden,stale]=await Promise.all([send('hide',{ids:[row.id]}),send('hide',{ids:['gpt-6.2-sol']})]);
  assert.equal(hidden.ok,true); assert.equal(stale.code,'STALE_CONFIG');
  assert.equal((await send('edit',{models:[{...row,api:'openai-responses'}]})).code,'INVALID_MODEL');
  assert.equal((await send('edit',{models:[{...row,maxTokens:512}]})).ok,true);
  const cfg=normalizeConfig(Config(JSON.parse(JSON.stringify(f.config()))));
  const provider='pixel-api'; const profiles=new Map([[provider,profileFor(cfg,'api')]]);
  const adapter=createPixelAdapter(()=>profiles,{read:async()=>'sk-fixture-test'});
  assert.equal((await adapter.listModels(provider)).some(m=>m.id===row.id),false);
  const {model}=await adapter.prepareCall(provider,row.id);
  assert.equal(model.defaultMaxTokens,512);
  assert.equal(model.context.contextWindow,row.contextWindow);
  assert.equal((await send('show',{ids:[row.id]})).status.models.at(-1).enabled,true);
});
test('late discovery after credential rotation never becomes active',async()=>{
  const f=fixture(async()=>{f.rotate();return Response.json({data:[{id:row.id}]});});
  assert.equal((await f.invoke({action:'discoverModels'})).code,'STALE_DIRECTORY');
});
test('candidate key must produce a valid fresh directory before its snapshot can be accepted',async()=>{
  let current='sk-old-key'; const calls=[];
  const cfg=normalizeConfig({});
  const keys={read:async()=>current};
  const reads={directory:async key=>{calls.push(key);return {data:[{id:'gpt-6-luna',supported_endpoint_types:['openai-responses'],context_window:272000,max_output_tokens:128000}]}},detail:async()=>undefined};
  const manager=createManagement({keys,reads,config:()=>cfg});
  const verified=await manager.verify('sk-new-key');
  assert.equal(calls[0],'sk-new-key');
  assert.equal(verified.candidates[0].id,'gpt-6-luna');
  assert.doesNotMatch(JSON.stringify(verified),/sk-new-key/);
  current='sk-new-key';
  manager.reset();
  manager.accept(current,verified);
  const patch=await manager.patch({op:'add',revision:modelStatus(cfg).revision,snapshot:verified.snapshot,
    models:[{id:'gpt-6-luna',name:'GPT-6 Luna',api:'openai-responses',contextWindow:272000,maxTokens:128000,reasoning:true,vision:true}]});
  assert.deepEqual(patch.enabledModels,['gpt-6-luna']);
});
test('a successful empty server directory is a valid candidate snapshot',async()=>{
  const manager=createManagement({keys:{read:async()=>undefined},reads:{directory:async()=>({data:[]})},config:()=>normalizeConfig({})});
  const directory=await manager.verify('sk-empty-key');
  assert.deepEqual(directory.candidates,[]);
  assert.equal(directory.offline,false);
});
