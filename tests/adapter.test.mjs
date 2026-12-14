import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import test from 'node:test';
import { createAssistantMessage } from '@deepseek-ai/dsh-llm';
import { createPixelAdapter, profileFor } from '../src/index.js';
import { normalizeConfig } from '../src/config.js';
import { PROVIDERS } from '../src/catalog.js';

const content = text => [{ type: 'text', text }];
const sse = event => `data: ${JSON.stringify(event)}\n\n`;
const model = 'gpt-6.2-sol';
const provider = PROVIDERS.codex;

test('DSH PiAiAdapter isolates eight overlapping Responses transcripts and reversed replies', { timeout: 8_000 }, async () => {
  const config = normalizeConfig({});
  const requests = new Map();
  const completionOrder = [];
  const scope = new AsyncLocalStorage();
  const traces = new Map();
  const fixtureFetch = (url, init) => {
    assert.equal(url, `${config.baseURL}/responses`);
    const body = JSON.parse(init.body);
    const number = Number(/^system#(\d+)$/.exec(body.instructions)?.[1]);
    assert.ok(Number.isInteger(number), String(body.instructions));
    const text = `reply#${number}`;
    const item = { type: 'message', role: 'assistant', id: `msg_${number}`, status: 'completed', content: [{ type: 'output_text', text, annotations: [] }] };
    const frames = [
      { type: 'response.output_item.added', output_index: 0, item },
      { type: 'response.output_text.delta', output_index: 0, delta: text },
      { type: 'response.output_item.done', output_index: 0, item },
      { type: 'response.completed', response: { id: `resp_${number}`, model, output: [item], status: 'completed', usage: { input_tokens: 8, output_tokens: 2, total_tokens: 10 } } },
    ].map(sse).join('');
    return new Promise(resolve => {
      requests.set(number, { body, headers: new Headers(init.headers), respond: () => {
        completionOrder.push(number);
        resolve(new Response(frames, { headers: { 'content-type': 'text/event-stream', 'x-oneapi-request-id': `pixel-fixture-${number}` } }));
      } });
      if (requests.size === 8) for (const request of [...requests.values()].reverse()) request.respond();
    });
  };
  const profiles = new Map([[provider, profileFor(config, 'codex', fixtureFetch, () => scope.getStore())]]);
  let started = 0;
  const adapter = createPixelAdapter(() => profiles, { read: async () => 'sk-test-only' }, undefined, {
    scope, begin() { const number = started++; return trace => traces.set(number, trace); },
  });
  const outputs = await Promise.all(Array.from({ length: 8 }, async (_, i) => {
    const options = {
      provider, model, sessionId: `session#${i}`, system: `system#${i}`,
      messages: [
        { role: 'user', content: content(`first#${i}!`) },
        createAssistantMessage({ content: content(`history#${i}!`), source: { provider, model } }),
        { role: 'user', content: content(`latest#${i}!`) },
      ],
      maxTokens: 32,
    };
    const chunks = [];
    const prepared = await adapter.prepareCall(provider, model);
    for await (const event of prepared.stream(options)) chunks.push(event);
    return chunks.filter(event => event.type === 'text-delta').map(event => event.text).join('');
  }));
  assert.equal(requests.size, 8);
  assert.deepEqual(completionOrder, [...requests.keys()].reverse());
  const cacheKeys = new Set();
  for (const [i, { body, headers }] of requests) {
    const payload = JSON.stringify(body.input);
    for (let j = 0; j < 8; j++) for (const marker of ['first', 'history', 'latest']) {
      assert.equal(payload.includes(`${marker}#${j}!`), i === j);
    }
    assert.equal(outputs[i], `reply#${i}`);
    assert.equal(traces.get(i)?.requestId, `pixel-fixture-${i}`);
    assert.equal(traces.get(i)?.outcome, 'completed');
    assert.equal(body.store, false);
    assert.equal(body.previous_response_id, undefined);
    assert.ok(body.prompt_cache_key);
    assert.equal(headers.get('session-id'), body.prompt_cache_key);
    assert.equal(headers.get('x-client-request-id'), body.prompt_cache_key);
    cacheKeys.add(body.prompt_cache_key);
  }
  assert.equal(cacheKeys.size, 8);
});

test('Astra and Sol expose only supported levels and reject removed levels before sending', async () => {
  const model = 'gpt-6.3-astra';
  const row = { id: model, name: model, api: 'openai-responses', contextWindow: 272000, maxTokens: 128000, reasoning: true, vision: false };
  const config = normalizeConfig({ customModels: [row] });
  const sent = [];
  const fetch = async (_, init) => {
    sent.push(JSON.parse(init.body).reasoning?.effort);
    return new Response(sse({ type: 'response.completed', response: { id: 'resp_test', model, status: 'completed', output: [], usage: { input_tokens: 1, output_tokens: 0, total_tokens: 1 } } }), { headers: { 'content-type': 'text/event-stream' } });
  };
  const profiles = new Map([[provider, profileFor(config, 'codex', fetch)]]);
  const adapter = createPixelAdapter(() => profiles, { read: async () => 'sk-test-only' });
  const prepared = await adapter.prepareCall(provider, model);
  const levels = ['low', 'medium', 'high', 'xhigh', 'max'];
  for (const id of [model, 'gpt-6.2-astra', 'gpt-6.2-sol']) {
    const call = await adapter.prepareCall(provider, id);
    assert.deepEqual(call.model.reasoning.efforts.map(x => x.id), levels);
    assert.equal(call.model.reasoning.defaultEffort, undefined);
    for (const reasoningEffort of ['off', 'minimal']) {
      await assert.rejects(async () => {
        const request = { provider, model: id, reasoningEffort, messages: [{ role: 'user', content: content('fixture') }] };
        for await (const event of call.stream(request)) if (event.type === 'error') throw event.error;
      }, { code: 'UNSUPPORTED_REASONING_EFFORT' });
    }
  }
  assert.deepEqual(sent, []);
  for (const reasoningEffort of [undefined, ...levels]) {
    const request = { provider, model, reasoningEffort, messages: [{ role: 'user', content: content('fixture') }], maxTokens: 8 };
    for await (const event of (reasoningEffort === 'max' ? adapter : prepared).stream(request)) assert.notEqual(event.type, 'error');
  }
  assert.deepEqual(sent, [undefined, ...levels]);
});

test('DSH sends Kimi default low and explicit off independently', async () => {
  const config = normalizeConfig({});
  const observed = new Map();
  const model = 'kimi-k3.1-pro';
  const provider = PROVIDERS.api;
  const fetch = async (url, init) => {
    assert.equal(url, `${config.baseURL}/chat/completions`);
    assert.equal(new Headers(init.headers).has('x-dsh-pixel-kimi-off'), false);
    const body = JSON.parse(init.body);
    observed.set(JSON.stringify(body.messages).includes('off fixture') ? 'off' : 'default', body.reasoning_effort);
    const frame = { id: 'chat_fixture', object: 'chat.completion.chunk', model, created: 1, choices: [{ index: 0, delta: { content: 'ok' }, finish_reason: 'stop' }] };
    return new Response(`${sse(frame)}data: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream' } });
  };
  const profiles = new Map([[provider, profileFor(config, 'api', fetch)]]);
  const adapter = createPixelAdapter(() => profiles, { read: async () => 'sk-test-only' });
  for (const prepared of [false, true]) {
    await Promise.all([undefined, 'off'].map(async effort => {
      const request = { provider, model, reasoningEffort: effort, messages: [{ role: 'user', content: content(`${effort ?? 'default'} fixture`) }], maxTokens: 8 };
      const stream = prepared ? (await adapter.prepareCall(provider, model)).stream(request) : adapter.stream(request);
      for await (const event of stream) assert.notEqual(event.type, 'error');
    }));
    assert.equal(observed.get('default'), 'low');
    assert.equal(observed.get('off'), 'off');
    observed.clear();
  }
});
