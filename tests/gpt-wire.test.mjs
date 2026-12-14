import assert from 'node:assert/strict';
import test from 'node:test';
import { PROVIDERS } from '../src/catalog.js';
import { createPixelAdapter, profileFor } from '../src/index.js';

const provider = PROVIDERS.codex;
const dynamic = 'gpt-6.3-astra';
const builtin = 'gpt-6.2-astra';
const config = {
  baseURL: 'http://127.0.0.1:1/v1', verbosity: 'high',
  customModels: [{ id: dynamic, name: 'GPT-6.3 Astra', api: 'openai-responses',
    contextWindow: 272000, maxTokens: 128000, vision: true, reasoning: true }],
};

async function capture(model, reasoningEffort, overrides = {}, modelEfforts = []) {
  const requests = [];
  const fetch = async (url, init) => {
    requests.push({ url, method: init.method, headers: Object.fromEntries(new Headers(init.headers)), body: JSON.parse(init.body) });
    const item = { type: 'message', id: 'msg_wire', role: 'assistant', status: 'completed',
      content: [{ type: 'output_text', text: 'ok', annotations: [] }] };
    const response = { id: 'resp_wire', model, status: 'completed', output: [item],
      usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } };
    const frames = [
      { type: 'response.output_item.added', output_index: 0, item },
      { type: 'response.output_text.delta', output_index: 0, delta: 'ok' },
      { type: 'response.output_item.done', output_index: 0, item },
      { type: 'response.completed', response },
    ];
    return new Response(frames.map(frame => `data: ${JSON.stringify(frame)}\n\n`).join(''),
      { headers: { 'content-type': 'text/event-stream' } });
  };
  const profiles = new Map([[provider, profileFor({...config, modelEfforts}, 'codex', fetch)]]);
  const adapter = createPixelAdapter(() => profiles, { read: async () => 'sk-test-only' });
  const prepared = await adapter.prepareCall(provider, model);
  const stream = prepared.stream({ provider, model, system: 'wire system', sessionId: 'wire session',
    messages: [{ role: 'user', content: [{ type: 'text', text: 'wire question' }] }],
    tools: [{ name: 'lookup', description: 'Lookup', parameters: { type: 'object', properties: {} } }],
    reasoningEffort, maxTokens: 321, ...overrides });
  for await (const event of stream) if (event.type === 'finish') assert.equal(event.reason.kind, 'stop');
  assert.equal(requests.length, 1);
  return requests[0];
}

test('saved effort deletions remove Responses defaults for builtins and dynamic models', async () => {
  for (const id of ['gpt-6.1-terra', dynamic]) {
    for (const efforts of [[], ['high']]) {
      const { body } = await capture(id, undefined, {}, [{id, efforts}]);
      assert.equal(Object.hasOwn(body, 'reasoning'), false);
    }
    assert.equal((await capture(id, 'high', {}, [{id, efforts:['high']}])).body.reasoning.effort, 'high');
  }
});

test('Astra timeline report preserves tool history without live tools and respects the report budget', async () => {
  const { body } = await capture(dynamic, undefined, { tools: undefined, maxTokens: 4096, messages: [
    { role: 'user', content: [{ type: 'text', text: 'question' }] },
    { role: 'assistant', source: { provider, model: dynamic }, content: [{ type: 'tool-call', id: 'call_1', name: 'lookup', arguments: '{}' }] },
    { role: 'tool', toolCallId: 'call_1', content: [{ type: 'text', text: 'result' }] },
    { role: 'user', content: [{ type: 'text', text: 'summarize' }] },
  ] });
  assert.equal(body.max_output_tokens, 4096);
  assert.equal(body.tools, undefined);
  assert.deepEqual(body.input.filter(item => item.call_id).map(item => item.type), ['function_call', 'function_call_output']);
  assert.equal(Object.hasOwn(body, 'reasoning'), false);
});

test('Astra title leaves effort unspecified', async () => {
  const { body } = await capture(dynamic, undefined, { tools: undefined, maxTokens: 64 });
  assert.equal(body.max_output_tokens, 64);
  assert.equal(Object.hasOwn(body, 'reasoning'), false);
});

test('Sol omits effort while Terra and Luna still accept none', async () => {
  assert.equal((await capture('gpt-6.2-sol')).body.reasoning, undefined);
  for (const model of ['gpt-6.1-terra', 'gpt-6-luna']) {
    const { body } = await capture(model, 'off');
    assert.equal(body.reasoning.effort, 'none');
  }
});

for (const effort of [undefined, 'low', 'medium', 'high', 'xhigh', 'max']) {
  test(`Responses: dynamic Astra vs built-in Codex (${effort ?? 'default'})`, async () => {
    const custom = await capture(dynamic, effort);
    const codex = await capture(builtin, effort);
    assert.deepEqual(custom.headers, codex.headers);
    assert.equal(custom.headers.originator, 'codex_cli_rs');
    assert.equal(custom.headers['openai-beta'], 'responses=experimental');
    assert.equal(custom.headers.accept, 'text/event-stream');
    const session = custom.headers['session-id'];
    assert.ok(session && session !== 'wire session');
    assert.equal(custom.headers['x-client-request-id'], session);

    const enabled = effort !== undefined;
    const encrypted = ['reasoning.encrypted_content'];
    const user = { role: 'user', content: [{ type: 'input_text', text: 'wire question' }] };
    const tool = { type: 'function', name: 'lookup', description: 'Lookup', parameters: { type: 'object', properties: {} } };
    for (const { url, method, body } of [custom, codex]) {
      assert.equal(url, `${config.baseURL}/responses`);
      assert.equal(method, 'POST');
      assert.equal(body.stream, true);
      assert.equal(body.store, false);
      assert.equal(body.previous_response_id, undefined);
      assert.equal(body.prompt_cache_key, session);
      assert.equal(body.max_output_tokens, 321);
      assert.deepEqual(body.reasoning, enabled ? { effort, summary: 'auto' } : undefined);
    }

    // Extended effort support does not opt a saved model into the built-in Codex payload rewrite.
    assert.equal(custom.body.model, dynamic);
    assert.deepEqual(custom.body.input, [{ role: 'system', content: 'wire system' }, user]);
    assert.deepEqual(custom.body.tools, [tool]);
    assert.deepEqual(custom.body.include, enabled ? encrypted : undefined);
    for (const field of ['instructions', 'tool_choice', 'parallel_tool_calls', 'text']) {
      assert.equal(Object.hasOwn(custom.body, field), false, field);
    }
    assert.equal(codex.body.model, builtin);
    assert.deepEqual(codex.body.input, [user]);
    assert.equal(codex.body.instructions, 'wire system');
    assert.deepEqual(codex.body.tools, [{ ...tool, strict: false }]);
    assert.equal(codex.body.tool_choice, 'auto');
    assert.equal(codex.body.parallel_tool_calls, true);
    assert.deepEqual(codex.body.text, { verbosity: 'high' });
    assert.deepEqual(codex.body.include, encrypted);
  });
}
