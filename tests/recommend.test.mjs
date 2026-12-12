import test from 'node:test';
import assert from 'node:assert/strict';
import { discover } from '../src/dynamic.js';
import { recommend } from '../src/recommend.js';

const model = row => discover({ data: [row] })[0];
const astra = model({ id: 'gpt-6.3-astra', supported_endpoint_types: ['openai'] });

test('Pixel Chat-only Astra gets manual Responses and named catalog estimates, not capabilities', () => {
  const r = recommend(astra, undefined, '离线');
  assert.equal(r.api, 'openai-responses');
  assert.match(r.sources.api, /估/);
  assert.deepEqual([r.contextWindow, r.maxTokens], [272000, 128000]);
  assert.deepEqual([r.verified, r.vision, r.reasoning, r.detail, r.limits], [false, false, false, '离线', {}]);
  assert.equal(recommend({ ...astra, contextWindow: 400000, maxTokens: 10000 }).verified, false);
});

test('only a single Pixel route with both valid limits verifies', () => {
  const candidate = model({ id: 'gpt-6.3-astra', supported_endpoint_types: ['responses'], context_window: 300000,
    max_output_tokens: 60000, supports_vision: true, supports_reasoning: true });
  const r = recommend(candidate, { api: 'openai-completions', contextWindow: 8192, maxTokens: 500 });
  assert.deepEqual([r.api, r.contextWindow, r.maxTokens, r.verified, r.vision, r.reasoning],
    ['openai-responses', 300000, 60000, true, true, true]);
  assert.deepEqual(r.limits, { contextWindow: 300000, maxTokens: 60000 });
  assert.ok(Object.values(r.sources).every(s => s.includes('Pixel')));
  assert.equal(recommend({ ...candidate, apis: [...candidate.apis, 'openai-completions'] }).verified, false);
});

test('mixes per-field references without turning local values into Pixel limits', () => {
  const local = Object.freeze({ contextWindow: 99999, maxTokens: 7000, api: 'openai-completions' });
  const r = recommend({ id: 'kimi-k4', apis: ['anthropic-messages'], contextWindow: 64000, reasoning: true }, local);
  assert.deepEqual([r.api, r.contextWindow, r.maxTokens, r.verified, r.reasoning], ['anthropic-messages', 64000, 7000, false, false]);
  assert.deepEqual(r.limits, { contextWindow: 64000 });
  assert.match(r.sources.maxTokens, /本地/);
  const offline = recommend({ id: 'deepseek-v5', apis: [] }, { contextWindow: 88000, api: local.api });
  assert.deepEqual([offline.api, offline.contextWindow, offline.maxTokens], [local.api, 88000, 32768]);
  assert.deepEqual(offline.limits, {});
});

test('offline families match by name, unknowns require protocol choice', () => {
  for (const [id, api, context, output] of [
    ['openai/gpt-6.4-sol', 'openai-responses', 500000, 128000],
    ['kimi-k4', 'openai-completions', 256000, 32768],
    ['deepseek-v5', 'anthropic-messages', 256000, 32768],
    ['not-gpt-6.3-astra', '', 32768, 4096],
  ]) {
    const r = recommend(model({ id }));
    assert.deepEqual([r.api, r.contextWindow, r.maxTokens, r.verified], [api, context, output, false]);
  }
  assert.equal(recommend({ ...astra, apis: ['anthropic-messages'] }).api, 'anthropic-messages');
  assert.equal(recommend({ id: 'kimi-k4', apis: ['unsupported'] }).api, '');
});

test('rejects malformed and oversized fields, bounds output and preserves valid Pixel output', () => {
  for (const value of [0, -1, 1.2, '4096', Infinity, NaN, 10000001]) {
    const invalid = { contextWindow: value, maxTokens: value };
    const r = recommend({ id: 'unknown', apis: ['openai-completions'], ...invalid }, invalid);
    assert.deepEqual([r.contextWindow, r.maxTokens, r.limits, r.verified], [32768, 4096, {}, false]);
  }
  const small = recommend({ ...astra, contextWindow: 2048, maxTokens: 2049 });
  assert.equal(small.maxTokens, 2048);
  assert.deepEqual(small.limits, { contextWindow: 2048 });
  const large = recommend({ id: 'unknown', maxTokens: 1000000 }, { contextWindow: 10000 });
  assert.ok(large.contextWindow >= large.maxTokens);
  assert.equal(large.maxTokens, 1000000);
  assert.deepEqual(large.limits, { maxTokens: 1000000 });
  assert.deepEqual(recommend({ id: 'unknown', contextWindow: 10000000, maxTokens: 1000001 }).limits, { contextWindow: 10000000 });
});
