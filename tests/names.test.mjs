import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, PROVIDERS } from '../src/catalog.js';
import { discover, validateCustom } from '../src/dynamic.js';
import { Config, normalizeConfig } from '../src/config.js';
import { createManagement, modelStatus } from '../src/management.js';
import { modelName } from '../src/model-name.js';
import { createPixelAdapter, profileFor } from '../src/index.js';

const id = 'gpt-6.3-astra';
const row = { id, name: id, api: 'openai-responses', contextWindow: 272000, maxTokens: 128000, reasoning: true, vision: false };

test('discovery uses readable defaults but respects safe directory names', () => {
  const data = [{ id, name: id }, { id: 'glm-5.4' }, { id: 'minimax-m4', display_name: '自选 M4' }];
  assert.deepEqual(discover({ data }).map(m => [m.id, m.name]), [
    [id, 'GPT-6.3 Astra'], ['glm-5.4', 'GLM-5.4'], ['minimax-m4', '自选 M4'],
  ]);
});

for (const name of [id, '', undefined, '我的 Astra']) {
  test(`saved ${JSON.stringify(name)} is preserved while status and DSH receive a label`, async () => {
    const saved = Object.freeze({ ...row, name });
    const cfg = normalizeConfig({ customModels: [saved] });
    const expected = name === '我的 Astra' ? name : 'GPT-6.3 Astra';
    assert.equal(cfg.customModels[0].name, name);
    assert.equal(modelStatus(cfg).models.find(m => m.id === id).name, expected);
    const provider = PROVIDERS.codex;
    const profile = profileFor(cfg, 'codex', () => assert.fail('unexpected request'));
    const adapter = createPixelAdapter(() => new Map([[provider, profile]]), { read: async () => 'sk-test-only' });
    const listed = (await adapter.listModels(provider)).find(m => m.id === id);
    assert.equal(listed.name, expected);
    assert.equal((await adapter.prepareCall(provider, id)).model.id, id);
    assert.equal(cfg.customModels[0].name, name);
  });
}

test('new model validation still rejects blank and unsafe names', () => {
  for (const name of ['', ' ', '<tag>', 1]) assert.throws(() => validateCustom({ ...row, name }));
});

test('adding a discovered model keeps its ID through config and status', async () => {
  const cfg = normalizeConfig({});
  const manager = createManagement({
    config: () => cfg, keys: { read: async () => 'sk-test-only' },
    reads: { directory: async () => ({ data: [{ id, supported_endpoint_types: ['responses'] }] }) },
  });
  const { snapshot, candidates } = await manager.refresh();
  const patch = await manager.patch({ op: 'add', snapshot, revision: modelStatus(cfg).revision,
    models: [{ ...row, name: candidates[0].name }] });
  const added = modelStatus(normalizeConfig(Config({ ...cfg, ...patch }))).models.find(m => m.id === id);
  assert.equal(added.name, 'GPT-6.3 Astra');
  assert.equal(added.enabled, true);
});

test('only recognized brands and variants get automatic labels', () => {
  for (const [key, label] of [
    ...CATALOG.map(m => [m.id, m.name]), [id, 'GPT-6.3 Astra'], ['openai/' + id, 'GPT-6.3 Astra'],
    ['gemini-4-neon', 'Gemini 4 Neon'], ['glm-5.4', 'GLM-5.4'], ['minimax-m4', 'MiniMax M4'],
  ]) {
    for (const name of [key, '', ' ', undefined]) assert.equal(modelName(key, name), label);
    assert.equal(modelName(key, '版本 A'), '版本 A');
  }
  for (const key of ['other/' + id, id + '-Xx', 'foo-BAR', 'gpt-6.3-unknown', 'constructor']) {
    assert.equal(modelName(key), key);
  }
});

for (const name of ['', id, '自定义']) {
  test(`legacy name ${JSON.stringify(name)} survives editing and reloading`, async () => {
    const cfg = normalizeConfig(Config({ customModels:[{...row,name}] }));
    const manager = createManagement({config:()=>cfg,keys:{read:async()=>undefined}});
    const state = modelStatus(cfg);
    const display = state.models.find(m=>m.id===id).name;
    const patch = await manager.patch({op:'edit',revision:state.revision,models:[{...row,name:display,contextWindow:271999,maxTokens:32768}]});
    const reopened = normalizeConfig(Config({...cfg,...patch}));
    assert.equal(reopened.customModels[0].name,name);
    const model = modelStatus(reopened).models.find(m=>m.id===id);
    assert.deepEqual([model.name,model.contextWindow,model.maxTokens],[display,271999,32768]);
  });
}
