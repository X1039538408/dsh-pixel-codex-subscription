import test from 'node:test';
import assert from 'node:assert/strict';
import {createReadOnlyService} from '../src/read-only.js';
import {createManagement,modelStatus} from '../src/management.js';
import {normalizeConfig,Config} from '../src/config.js';
import {safeHttpError} from '../src/diagnostics.js';
import {localCatalog} from '../src/enrich.js';

test('DSH native defaults and bundled pi-ai catalog are read locally for exact IDs only',async()=>{
  const routes=[];
  const local=localCatalog({async resolveModelInfo(provider,id){
    routes.push(provider);
    return {provider,id,context:{contextWindow:270000},defaultMaxTokens:7000};
  }});
  assert.deepEqual(await local('gpt-6.3-astra'),{contextWindow:270000,maxTokens:7000,api:'openai-responses'});
  assert.equal(await local('unknown-company/model-test'),undefined);
  assert.deepEqual(routes,['pixel-codex']);
  const built=await localCatalog()('gpt-4o');
  assert.ok(built?.contextWindow>0 && built.maxTokens>0);
});
const baseURL='https://cn.ai-pixel.online/v1';
const id='future-chat';
const item={id,name:'Future',api:'openai-completions',contextWindow:16000,maxTokens:2000,vision:false,reasoning:false};
const listed={id,supported_endpoint_types:['openai']};
function setup(fetch,local){
  let key='sk-example-secret', cfg=normalizeConfig({});
  const reads=createReadOnlyService({baseURL,fetch});
  const management=createManagement({keys:{read:async()=>key},config:()=>cfg,reads,local});
  return {management,rotate(){key='sk-next-test';},get cfg(){return cfg;},async save(snapshot,model,op='add'){
    const patch=await management.patch({op,models:[model],revision:modelStatus(cfg).revision,snapshot});
    cfg=normalizeConfig(Config(JSON.parse(JSON.stringify({...cfg,...patch}))));
  }};
}
test('official detail scoped to exact ID, merged with local references and guarded on edit even after reload',async()=>{
  const urls=[];
  const f=setup(async(url,init)=>{
    urls.push(url);assert.equal(init.method,'GET');assert.equal(init.redirect,'error');assert.equal(init.headers.authorization,'Bearer sk-example-secret');
    return Response.json(url.endsWith('/models')?{data:[listed]}:{data:{id,context_window:16000,max_output_tokens:2000,secret:'sk-example-secret'}});
  },async()=>({contextWindow:90000,maxTokens:9000}));
  const result=await f.management.refresh();
  assert.deepEqual(urls,[baseURL+'/models',baseURL+'/models/'+id]);
  assert.doesNotMatch(JSON.stringify(result),/sk-example/);
  const rec=result.candidates[0].recommendation;
  assert.equal(rec.verified,true);assert.equal(rec.maxTokens,2000);assert.equal(rec.contextWindow,16000);
  await assert.rejects(f.save(result.snapshot,{...item,maxTokens:2001}),{code:'LIMIT_EXCEEDED'});
  await f.save(result.snapshot,item); f.management.reset();
  assert.equal(modelStatus(f.cfg).models.at(-1).limits.maxTokens,2000);
  await assert.rejects(f.save(undefined,{...item,contextWindow:16001},'edit'),{code:'LIMIT_EXCEEDED'});
});
test('negative capabilities win over conflicting details, unsafe flags cannot be saved',async()=>{
  const f=setup(async url=>Response.json(url.endsWith('/models')?{data:[{...listed,supports_vision:false}]}:{id,vision:true,supports_reasoning:false}));
  const found=await f.management.refresh();
  const rec=found.candidates[0].recommendation;
  assert.ok(rec.noVision && rec.noReasoning && !rec.vision && !rec.reasoning);
  for(const flag of ['vision','reasoning']) await assert.rejects(f.save(found.snapshot,{...item,[flag]:true}),{code:'INVALID_MODEL'});
});

test('bad detail ID uses local values, network-only cache is isolated by key',async()=>{
  let fail=false;
  const f=setup(async url=>{if(fail)throw new Error('offline');return Response.json(url.endsWith('/models')?{data:[listed]}:{id:'wrong',max_output_tokens:2000});},async()=>({contextWindow:65000,maxTokens:9000}));
  const first=await f.management.refresh();const rec=first.candidates[0].recommendation;
  assert.equal(rec.maxTokens,9000);assert.equal(rec.verified,false);
  fail=true;const cached=await f.management.refresh();assert.equal(cached.offline,true);assert.equal(cached.at,first.at);
  f.rotate();await assert.rejects(f.management.refresh(),{code:'NETWORK'});
});
test('detail calls bounded and delayed response invalidated by credential change',async()=>{
  const data=Array.from({length:50},(_,i)=>({id:'example-'+i}));let count=0;
  const f=setup(async url=>{if(url.endsWith('/models'))return Response.json({data});count++;return Response.json({id:url.split('/').at(-1)});});
  assert.equal((await f.management.refresh()).candidates.length,50);assert.ok(count>0 && count<=12);
  const g=setup(async url=>{if(url.endsWith('/models'))return Response.json({data:[listed]});g.rotate();return Response.json({id});});
  await assert.rejects(g.management.refresh(),{code:'STALE_DIRECTORY'});
});
test('only strict numeric output-limit errors provide correction hints',async()=>{
  for(const [message,expected] of [['max_output_tokens must be less than or equal to 8192',8192],['maximum context length is 65536',undefined],['max_tokens requested 200000',undefined]]){
    const trace={};await safeHttpError(Response.json({error:{message}},{status:400}),trace);
    assert.equal(trace.limitHint,expected);assert.ok(!JSON.stringify(trace).includes(message));
  }
});
