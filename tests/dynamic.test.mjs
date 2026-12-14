import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/catalog.js';
import { effortInfo } from '../src/efforts.js';
import { APIS, discover, toCatalog, validateCustom } from '../src/dynamic.js';

const responses = 'openai-responses', chat = 'openai-completions', messages = 'anthropic-messages';
const custom = { id: 'org/model-1.0:free', name: '模型 One (V1)', api: chat, contextWindow: 65536, maxTokens: 8192 };

test('invalid envelopes fail rather than reporting a successful empty refresh', () => {
  for (const body of [undefined, null, {}, { data: {} }, { data: [null, { id: 123 }] }]) assert.throws(() => discover(body));
  assert.deepEqual(discover({ data: [] }), []);
});

test('discovery preserves listed builtins and maps only supported aliases, without guessing missing protocols', () => {
  assert.deepEqual(APIS, [responses, chat, messages]);
  const rows = discover({ data: [null, {}, ...CATALOG.map(({ id }) => ({ id })),
    { id: 'x', supported_endpoint_types: ['anthropic', 'openai', 'openai-response', 'openai-responses', 'other'] },
    { id: 'y', supported_endpoint: ['responses', chat, messages] }, { id: 'z', supported_endpoint_types: [] },
  ] });
  assert.deepEqual(rows.map(row => row.id), [...CATALOG.map(row => row.id), 'x', 'y', 'z']);
  assert.deepEqual(rows.slice(-3).map(row => row.apis), [APIS, APIS, []]);
  assert.deepEqual(rows[0].apis, []);
});

test('merges duplicate protocol evidence but omits conflicting limits and capabilities', () => {
  const rows = discover({ data: [
    { id: 'a', supported_endpoint: ['openai'], context_length: 8192, max_output_tokens: 512, vision: true },
    { id: 'a', supported_endpoint: ['responses'], context_window: 4096, max_tokens: 512, vision: false },
    { id: 'b', contextWindow: 4096, maxTokens: 8192 },
  ] });
  assert.deepEqual(rows, [
    { id: 'a', name: 'a', apis: [responses, chat], maxTokens: 512, vision: false, reasoning: false },
    { id: 'b', name: 'b', apis: [], contextWindow: 4096, vision: false, reasoning: false },
  ]);
});

test('returns only validated discovery fields and explicit capability evidence', () => {
  assert.deepEqual(discover({ data: [
    { id: 'a', display_name: '模型 A', context_window: 8192, max_output_tokens: 512, input_modalities: ['text', 'image'], supports_reasoning: true, headers: { secret: 'x' }, url: 'https://bad' },
    { id: 'b', name: '<img onerror=x>', vision: 'true', reasoning: {}, context_length: -1, max_tokens: '512', script: 'x' },
    { id: 'c', supported_endpoint: ['anthropic'], reasoning: true },
    { id: '<bad>' }, { id: 'https://bad' }, { id: 'sk-live-secret' }, { id: 'javascript:alert' },
    { id: 'd', name: 'Bearer sk-example' },
  ] }), [
    { id: 'a', name: '模型 A', apis: [], contextWindow: 8192, maxTokens: 512, vision: true, reasoning: true },
    { id: 'b', name: 'b', apis: [], vision: false, reasoning: false },
    { id: 'c', name: 'c', apis: [messages], vision: false, reasoning: false },
    { id: 'd', name: 'd', apis: [], vision: false, reasoning: false },
  ]);
});

test('excludes explicitly unsupported endpoints, prohibited families and non-dialogue models', () => {
  const excluded = ['google/Gemini-3', 'antigravity-x', 'text-embedding-3', 'rerank-v2', 'gpt-image-1', 'dall-e-3', 'whisper-1', 'tts-1', 'sora-2', 'omni-moderation-latest'];
  assert.deepEqual(discover({ data: [...excluded.map(id => ({ id, supported_endpoint: ['openai'] })),
    { id: 'x', supported_endpoint_types: ['other'] }, { id: 'y', supported_endpoint: 'embeddings' },
    { id: 'z', type: 'embedding' }, { id: 'w', output_modalities: ['image'] }, { id: 'v', name: 'Gemini Pro' },
  ] }), []);
  for (const id of excluded) assert.throws(() => validateCustom({ ...custom, id }));
});

test('validates only custom fields, rejects builtin overrides, arbitrary transport and unsafe text', () => {
  assert.deepEqual(validateCustom(custom), { ...custom, vision: false, reasoning: false });
  for (const row of [null, [], ...CATALOG.map(({ id }) => ({ ...custom, id })), Object.create(custom)]) assert.throws(() => validateCustom(row));
  for (const bad of [
    { id: '__proto__' }, { id: 'constructor' }, { id: 'a/../b' }, { id: 'https://bad' }, { id: 'bad\n' }, { id: 'a'.repeat(300) },
    { name: ' ' }, { name: '<script>' }, { name: 'a\u202eb' }, { name: 'https://bad' }, { api: 'unknown' },
    { api: messages, reasoning: true }, { vision: 'true' }, { reasoning: 1 }, { headers: {} }, { baseURL: 'x' }, { script: 'x' }, { compat: {} },
    { contextWindow: 10_000_001 }, { contextWindow: 0 }, { contextWindow: '65536' }, { maxTokens: 0 }, { maxTokens: 1.5 },
    { maxTokens: NaN }, { maxTokens: Infinity }, { maxTokens: 65537 }, { contextWindow: 2_000_000, maxTokens: 1_000_001 },
  ]) assert.throws(() => validateCustom({ ...custom, ...bad }));
});

test('only confirmed model identities receive automatic efforts', () => {
  const row = { ...custom, id: 'gpt-6.3-astra', api: responses, reasoning: true };
  for (const id of ['gpt-6.4-astra', 'gpt-6-sol', 'openai/gpt-6.5-luna']) {
    assert.deepEqual(effortInfo(toCatalog({ ...row, id })).efforts, []);
  }
  const supported = ['low', 'medium', 'high', 'xhigh', 'max'];
  assert.deepEqual(effortInfo(toCatalog({ ...row, api: chat })).efforts, supported);
  assert.deepEqual(effortInfo(toCatalog({ ...row, id: 'openai/gpt-6.3-astra' })).efforts, supported);
  for (const override of [{ reasoning: false }, { id: 'gpt-6.3-unknown' }, { id: 'other/gpt-6.3-astra' }, { id: 'gpt-6.3-astra-mini' }]) {
    assert.deepEqual(effortInfo(toCatalog({ ...row, ...override })).efforts, []);
  }
});

test('catalog routes and generic compatibility are independent of built-in model flags', () => {
  for (const api of APIS) {
    const row = toCatalog({ ...custom, api, vision: true, reasoning: api !== messages });
    assert.equal(row.group, api === responses ? 'codex' : 'api');
    assert.deepEqual(row.input, ['text', 'image']);
    assert.equal(row.api, api);
    assert.equal(row.reasoning, api !== messages);
    for (const field of ['id', 'name', 'contextWindow', 'maxTokens']) assert.equal(row[field], custom[field]);
    assert.equal(row.thinkingLevelMap, undefined);
    if (api === responses) {
      assert.equal(row.compat.supportsDeveloperRole, false);
      assert.equal(row.compat.supportsMaxOutputTokens, true);
      assert.equal(row.compat.supportsOpenAIGrammarTools, false);
    } else if (api === chat) {
      assert.equal(row.compat.maxTokensField, 'max_tokens');
      assert.equal(row.compat.supportsDeveloperRole, false);
      assert.equal(row.compat.supportsStore, false);
    } else assert.equal(row.compat, undefined);
  }
  assert.deepEqual(toCatalog(custom).input, ['text']);
  assert.throws(() => toCatalog({ ...custom, headers: {} }));
});
