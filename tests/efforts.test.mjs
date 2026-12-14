import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig } from '../src/config.js';
import { createManagement, modelStatus } from '../src/management.js';
import { PROVIDERS } from '../src/catalog.js';
import { createPixelAdapter, profileFor } from '../src/index.js';

const kimi = 'kimi-k3.1-pro', sol = 'gpt-6.2-sol', unknown = 'custom-reasoner';
const custom = { id:unknown, api:'openai-completions', name:'Test', contextWindow:65536, maxTokens:8192, vision:false, reasoning:true };
const initial = { enabledModels:[sol], enabledApiModels:[kimi], customModels:[custom] };

test('management saves, reloads, isolates, validates and resets efforts', async () => {
  let cfg = normalizeConfig(initial);
  const state = () => modelStatus(cfg);
  const row = id => state().models.find(m => m.id === id);
  const management = createManagement({config:() => cfg});
  const change = async (id, efforts, revision = state().revision) => {
    const patch = await management.patch({op:'efforts', ids:[id], revision, efforts});
    cfg = normalizeConfig(JSON.parse(JSON.stringify({...cfg, ...patch})));
  };
  const original = state().revision;
  assert.deepEqual(row(unknown).efforts, []);
  await change(unknown, ['max','minimal']);
  assert.deepEqual(row(unknown).efforts, ['minimal','max']);
  await assert.rejects(change(sol, [], original), {code:'STALE_CONFIG'});
  for (const bad of [['off'], ['minimal'], ['high','high'], ['invalid'], 'low']) await assert.rejects(change(sol,bad), {code:'INVALID_MODEL'});
  await change(sol, ['high']);
  await change(kimi, []);
  assert.deepEqual(row(kimi).efforts, []);
  assert.deepEqual(row(sol).efforts, ['high']);
  await change(sol, null);
  assert.equal(row(sol).customEfforts, false);
  assert.deepEqual(row(sol).efforts, ['low','medium','high','xhigh','max']);
  assert.deepEqual(row(unknown).efforts, ['minimal','max']);
  assert.throws(() => normalizeConfig({...initial, modelEfforts:[{id:kimi, efforts:['max']}]}));
});

test('Chat sends only selected levels including off alone and omits cleared defaults', async () => {
  for (const [model, efforts, explicit, expected] of [[kimi,[],undefined,undefined],[kimi,['off'],undefined,'off'],[unknown,[],undefined,undefined],[unknown,['max'],'max','max'],[unknown,['minimal'],'minimal','minimal']]) {
    let body;
    const fetch = async (_, init) => {
      body = JSON.parse(init.body);
      const frame = {id:'chat_fixture',object:'chat.completion.chunk',model,created:1,choices:[{index:0,delta:{content:'ok'},finish_reason:'stop'}]};
      return new Response(`data: ${JSON.stringify(frame)}\n\ndata: [DONE]\n\n`, {headers:{'content-type':'text/event-stream'}});
    };
    const provider = PROVIDERS.api;
    const profile = profileFor({...initial, modelEfforts:[{id:model,efforts}]}, 'api', fetch);
    const adapter = createPixelAdapter(() => new Map([[provider,profile]]), {read:async ()=>'sk-test-only'});
    const call = await adapter.prepareCall(provider, model);
    assert.deepEqual(call.model.reasoning?.efforts.map(e=>e.id) ?? [], efforts);
    for await (const event of call.stream({provider,model,reasoningEffort:explicit,messages:[{role:'user',content:[{type:'text',text:'OK'}]}]})) assert.notEqual(event.type,'error');
    assert.equal(body.reasoning_effort, expected);
  }
});
