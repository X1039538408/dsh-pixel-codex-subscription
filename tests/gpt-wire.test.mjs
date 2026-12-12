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

async function capture(model, reasoningEffort) {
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
  const profiles = new Map([[provider, profileFor(config, 'codex', fetch)]]);
  const adapter = createPixelAdapter(() => profiles, { read: async () => 'sk-test-only' });
  const prepared = await adapter.prepareCall(provider, model);
  const stream = prepared.stream({ provider, model, system: 'wire system', sessionId: 'wire session',
    messages: [{ role: 'user', content: [{ type: 'text', text: 'wire question' }] }],
    tools: [{ name: 'lookup', description: 'Lookup', parameters: { type: 'object', properties: {} } }],
    reasoningEffort, maxTokens: 321 });
  for await (const event of stream) if (event.type === 'finish') assert.equal(event.reason.kind, 'stop');
  assert.equal(requests.length, 1);
  return requests[0];
}

for (const effort of [undefined, 'off', 'high', 'xhigh', 'max']) {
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

    const enabled = effort !== undefined && effort !== 'off';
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
      assert.deepEqual(body.reasoning, enabled ? { effort, summary: 'auto' } : { effort: 'none' });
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
