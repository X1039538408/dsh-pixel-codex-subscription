import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { createModels, InMemoryCredentialStore } from '@earendil-works/pi-ai';
import { createPixelProvider } from '../src/protocols.js';

const modelIDs = {
  codex: 'gpt-6.2-sol',
  chat: 'kimi-k3.1-pro',
  anthropic: 'deepseek-v4.1-flash-1017',
};
const apiKey = 'fixture-pixel-key-never-real';
const sessionId = 'fixture-internal-session-private';
const headers = {
  authorization: 'Bearer synthetic-header-key',
  'x-api-key': 'synthetic-anthropic-key',
  cookie: 'fixture=private',
  'proxy-authorization': 'Basic synthetic-proxy-key',
  'session-id': 'synthetic-session-header',
  'x-client-request-id': 'synthetic-request-header',
  'user-agent': 'deepseek-harness/1.0.0 (+https://example.invalid)',
  originator: 'not-codex',
};
const user = { role: 'user', content: 'fixture question', timestamp: 1 };
const context = {
  systemPrompt: 'Fixture instructions', messages: [user],
  tools: [{ name: 'fixture_tool', description: 'Synthetic tool', parameters: { type: 'object', properties: {} } }],
};
const encodeSse = (data, event) => `${event ? `event: ${event}\n` : ''}data: ${JSON.stringify(data)}\n\n`;

function responses(res, body) {
  const reasoning = { type: 'reasoning', id: 'rs_fixture', summary: [{ type: 'summary_text', text: 'fixture reasoning' }] };
  const message = { type: 'message', role: 'assistant', id: 'msg_fixture', phase: 'commentary', status: 'completed',
    content: [{ type: 'output_text', text: 'fixture response', annotations: [] }] };
  const toolCall = { type: 'function_call', id: 'fc_fixture', call_id: 'call_fixture', name: 'fixture_tool', arguments: '{}' };
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const [index, item] of [reasoning, message, toolCall].entries()) {
    res.write(encodeSse({ type: 'response.output_item.added', output_index: index, item }));
    if (index === 1) res.write(encodeSse({ type: 'response.output_text.delta', output_index: index, delta: 'fixture response' }));
    res.write(encodeSse({ type: 'response.output_item.done', output_index: index, item }));
  }
  res.end(encodeSse({ type: 'response.completed', response: {
    status: 'completed', id: 'resp_fixture', model: body.model,
    output: [{ ...reasoning, encrypted_content: 'fixture-encrypted-replay' }, message, toolCall],
    usage: { input_tokens: 4, output_tokens: 2, total_tokens: 6 },
  } }));
}

function completions(res, body, { tool = false } = {}) {
  const chunk = { id: 'chat_fixture', object: 'chat.completion.chunk', model: body.model, created: 1 };
  const delta = tool ? { tool_calls: [{ index: 0, id: 'call_fixture', type: 'function', function: { name: 'fixture_tool', arguments: '{}' } }] }
    : { content: 'fixture chat' };
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.end(encodeSse({ ...chunk, choices: [{ index: 0, delta, finish_reason: tool ? 'tool_calls' : 'stop' }],
    usage: { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 } }) + 'data: [DONE]\n\n');
}

function messages(res, body, { tool = false } = {}) {
  const events = [
    { type: 'message_start', message: { id: 'msg_fixture', type: 'message', role: 'assistant', model: body.model, content: [], usage: { input_tokens: 1, output_tokens: 1 } } },
    { type: 'content_block_start', index: 0, content_block: tool
      ? { type: 'tool_use', id: 'toolu_fixture', name: 'fixture_tool', input: {} } : { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: tool
      ? { type: 'input_json_delta', partial_json: '{}' } : { type: 'text_delta', text: 'fixture messages' } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: tool ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 2 } },
    { type: 'message_stop' },
  ];
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.end(events.map(event => encodeSse(event, event.type)).join(''));
}

async function fixture(t, respond) {
  const calls = [];
  const server = createServer(async (req, res) => {
    const parts = [];
    for await (const chunk of req) parts.push(chunk);
    const call = { url: req.url, method: req.method, headers: req.headers, body: parts.length ? JSON.parse(Buffer.concat(parts)) : null };
    calls.push(call);
    respond(res, call.body, call);
  });
  const listening = once(server, 'listening');
  server.listen(0, '127.0.0.1');
  await listening;
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return { baseURL: `http://127.0.0.1:${server.address().port}/v1`, calls };
}

function bind(config, group, modelID, fetch) {
  const provider = createPixelProvider(config, group, { fetch });
  const models = createModels();
  models.setProvider(provider);
  const model = models.getModel(provider.id, modelID);
  assert.ok(model);
  return { provider, model, stream: (ctx, options) => models.streamSimple(model, ctx, options) };
}

test('custom models dispatch only their selected protocol and output budget', async t => {
  for (const [api, group, path, respond, budget] of [
    ['openai-responses','codex','/v1/responses',responses,'max_output_tokens'],
    ['openai-completions','api','/v1/chat/completions',completions,'max_tokens'],
    ['anthropic-messages','api','/v1/messages?beta=true',messages,'max_tokens'],
  ]) {
    const {baseURL,calls}=await fixture(t,respond);
    const row={id:'new-'+api,name:'New',api,contextWindow:32000,maxTokens:512,vision:false,reasoning:false};
    const {stream}=bind({baseURL,customModels:[row]},group,row.id);
    const {message}=await collect(stream(context,{apiKey,maxTokens:200000}));
    assert.notEqual(message.stopReason,'error',message.errorMessage);
    assert.equal(calls.length,1);
    assert.equal(calls[0].url,path);
    assert.equal(calls[0].body.model,row.id);
    assert.equal(calls[0].body[budget],512);
    assert.equal(calls[0].body.reasoning_effort,undefined);
  }
});

async function collect(stream) {
  const events = [];
  for await (const event of stream) events.push(event);
  return { events, message: await stream.result() };
}

function assertBearer(call) {
  assert.equal(call.method, 'POST');
  assert.equal(call.headers.authorization, `Bearer ${apiKey}`);
  for (const header of ['x-api-key', 'cookie', 'proxy-authorization', 'openai-organization', 'openai-project']) {
    assert.equal(call.headers[header], undefined, header);
  }
}

function stableId(id) {
  const hash = createHash('sha256').update(`dsh-pixel-codex-subscription/v1\0${id}`).digest('hex');
  const variant = ((Number.parseInt(hash[16], 16) & 3) | 8).toString(16);
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-${variant}${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

test('Codex Responses emits the request contract and replays signed response items', async t => {
  const local = await fixture(t, responses);
  const { stream } = bind({ ...local, verbosity: 'high' }, 'codex', modelIDs.codex);
  const opts = { apiKey, sessionId, headers, reasoning: 'low' };
  const first = await collect(stream(context, opts));
  assert.equal(first.message.stopReason, 'toolUse', first.message.errorMessage);
  assert.equal(first.message.responseId, 'resp_fixture');
  assert.ok(first.events.some(event => event.type === 'text_delta' && event.delta === 'fixture response'));
  const replay = { ...context, messages: [user, first.message, {
    role: 'toolResult', toolCallId: 'call_fixture|fc_fixture', toolName: 'fixture_tool', content: [{ type: 'text', text: 'result' }], isError: false, timestamp: 2,
  }, user] };
  assert.equal((await stream(replay, opts).result()).stopReason, 'toolUse');
  assert.equal((await stream(context, { ...opts, sessionId: 'different-fixture-session' }).result()).stopReason, 'toolUse');
  const [one, two, three] = local.calls;
  assertBearer(one);
  assert.equal(one.url, '/v1/responses');
  assert.equal(one.headers.originator, 'codex_cli_rs');
  assert.equal(one.headers['user-agent'], 'codex_cli_rs/0.167.0 (Windows 10.0.19045; x86_64) WindowsTerminal');
  assert.equal(one.headers['openai-beta'], 'responses=experimental');
  assert.equal(one.headers['session-id'], stableId(sessionId));
  assert.equal(one.headers['x-client-request-id'], stableId(sessionId));
  assert.equal(one.body.prompt_cache_key, stableId(sessionId));
  assert.equal(two.body.prompt_cache_key, one.body.prompt_cache_key);
  assert.notEqual(three.body.prompt_cache_key, one.body.prompt_cache_key);
  assert.equal(one.body.instructions, context.systemPrompt);
  assert.equal(one.body.input[0].role, 'user');
  assert.equal(one.body.tools[0].name, 'fixture_tool');
  assert.equal(one.body.store, false);
  assert.equal(one.body.stream, true);
  assert.equal(one.body.text.verbosity, 'high');
  assert.ok(one.body.include.includes('reasoning.encrypted_content'));
  assert.equal(two.body.input.find(item => item.type === 'reasoning')?.encrypted_content, 'fixture-encrypted-replay');
  assert.equal(two.body.input.find(item => item.role === 'assistant')?.phase, 'commentary');
  assert.equal(two.body.input.find(item => item.type === 'function_call')?.id, 'fc_fixture');
  assert.equal(two.body.input.find(item => item.type === 'function_call_output')?.call_id, 'call_fixture');
});

test('all Pixel models cap the wire output budget and preserve smaller requests', async t => {
  const cases = [
    ['codex', 'gpt-6.2-sol', responses, 'max_output_tokens', 128_000],
    ['codex', 'gpt-6.2-astra', responses, 'max_output_tokens', 128_000],
    ['codex', 'gpt-6.1-terra', responses, 'max_output_tokens', 128_000],
    ['codex', 'gpt-6-luna', responses, 'max_output_tokens', 128_000],
    ['api', modelIDs.chat, completions, 'max_tokens', 32_768],
    ['api', modelIDs.anthropic, messages, 'max_tokens', 32_768],
  ];
  for (const [group, id, respond, field, limit] of cases) {
    await t.test(id, async modelTest => {
      const local = await fixture(modelTest, respond);
      const { stream } = bind(local, group, id);
      for (const maxTokens of [200_000, limit, 256]) {
        const result = await stream(context, { apiKey, maxTokens }).result();
        assert.notEqual(result.stopReason, 'error', result.errorMessage);
      }
      assert.deepEqual(local.calls.map(({ body }) => body[field]), [limit, limit, 256]);
    });
  }
});

for (const [name, respond, path, text] of [
  ['chat', completions, '/v1/chat/completions', 'fixture chat'],
  ['anthropic', messages, '/v1/messages?beta=true', 'fixture messages'],
]) {
  test(`API ${name} uses its own SDK path and no Codex/cache identity`, async t => {
    const injected = {
      OPENAI_CUSTOM_HEADERS: 'Authorization: Bearer ambient-openai\nX-Ambient: do not forward\nCookie: ambient=openai',
      ANTHROPIC_CUSTOM_HEADERS: 'Authorization: Bearer ambient-anthropic\nX-Ambient: do not forward\nX-Api-Key: ambient-anthropic',
      OPENAI_ORG_ID: 'ambient-org',
      OPENAI_PROJECT_ID: 'ambient-project',
    };
    const saved = Object.fromEntries(Object.keys(injected).map(name => [name, process.env[name]]));
    Object.assign(process.env, injected);
    t.after(() => {
      for (const [name, value] of Object.entries(saved)) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    });
    const local = await fixture(t, respond);
    let usedFetch = 0;
    const { stream } = bind(local, 'api', modelIDs[name], (url, init) => {
      usedFetch++;
      assert.equal(init.redirect, 'manual');
      assert.ok(init.signal);
      return fetch(url, init);
    });
    const result = await collect(stream(context, { apiKey, headers, sessionId, cacheRetention: 'long',
      ...(name === 'anthropic' ? { reasoning: 'low' } : {}),
      fetch: () => assert.fail('request options must not replace the private fetch') }));
    assert.equal(result.message.stopReason, 'stop', result.message.errorMessage);
    assert.ok(result.events.some(event => event.type === 'text_delta' && event.delta === text));
    assert.equal(usedFetch, 1);
    assert.equal(local.calls.length, 1);
    const [call] = local.calls;
    assert.equal(call.url, path);
    assertBearer(call);
    assert.equal(call.headers['user-agent'], headers['user-agent']);
    for (const header of ['originator', 'session-id', 'x-client-request-id', 'x-session-affinity', 'openai-beta', 'x-ambient']) assert.equal(call.headers[header], undefined, header);
    assert.doesNotMatch(JSON.stringify(call.body), /prompt_cache|cache_control|fixture-internal-session|codex_cli_rs/);
    if (name === 'anthropic') {
      assert.deepEqual(call.body.thinking, { type: 'disabled' });
      assert.equal(call.headers['anthropic-version'], '2023-06-01');
    } else {
      assert.equal(call.body.reasoning_effort, 'low');
    }
  });
}

for (const [name, respond, isMessages] of [['chat', completions, false], ['anthropic', messages, true]]) {
  test(`API ${name} replays tool-call and result IDs using the native format`, async t => {
    const local = await fixture(t, (res, body) => respond(res, body, { tool: true }));
    const { stream } = bind(local, 'api', modelIDs[name]);
    const first = await collect(stream(context, { apiKey }));
    assert.equal(first.message.stopReason, 'toolUse', first.message.errorMessage);
    const tool = first.message.content.find(block => block.type === 'toolCall');
    assert.equal(tool.name, 'fixture_tool');
    assert.deepEqual(tool.arguments, {});
    const repeat = await stream({ ...context, messages: [user, first.message, {
      role: 'toolResult', toolCallId: tool.id, toolName: tool.name, content: [{ type: 'text', text: 'fixture output' }], isError: false, timestamp: 2,
    }] }, { apiKey, headers: { 'x-dsh-pixel-kimi-off': '1' } }).result();
    assert.equal(repeat.stopReason, 'toolUse', repeat.errorMessage);
    const [, { body, headers: wireHeaders }] = local.calls;
    assert.equal(wireHeaders['x-dsh-pixel-kimi-off'], undefined);
    const assistant = body.messages.find(message => message.role === 'assistant');
    if (isMessages) {
      const toolUse = assistant.content.find(item => item.type === 'tool_use');
      const toolResult = body.messages.findLast(message => message.role === 'user').content.find(item => item.type === 'tool_result');
      assert.equal(toolUse.id, tool.id);
      assert.equal(toolResult.tool_use_id, tool.id);
      assert.equal(toolResult.content, 'fixture output');
    } else {
      const toolResult = body.messages.find(message => message.role === 'tool');
      assert.equal(assistant.tool_calls[0].id, tool.id);
      assert.equal(toolResult.tool_call_id, tool.id);
      assert.equal(toolResult.content, 'fixture output');
      assert.equal(body.reasoning_effort, 'off');
    }
  });
}

test('concurrent provider instances isolate destinations, keys and sessions', async t => {
  const [left, right] = await Promise.all([fixture(t, responses), fixture(t, responses)]);
  const targets = [left, right];
  await Promise.all(targets.flatMap((target, providerIndex) => {
    const { stream } = bind(target, 'codex', modelIDs.codex, (url, init) => {
      assert.equal(url, `${target.baseURL}/responses`);
      return fetch(url, init);
    });
    return [0, 1].map(async requestIndex => {
      const suffix = `${providerIndex}-${requestIndex}`;
      const result = await stream(context, { apiKey: `${apiKey}-${suffix}`, sessionId: `${sessionId}-${suffix}` }).result();
      assert.equal(result.stopReason, 'toolUse', result.errorMessage);
    });
  }));
  for (const [i, { calls }] of targets.entries()) {
    assert.equal(calls.length, 2);
    for (const j of [0, 1]) {
      const call = calls.find(call => call.headers.authorization === `Bearer ${apiKey}-${i}-${j}`);
      assert.equal(call?.headers['session-id'], stableId(`${sessionId}-${i}-${j}`));
      assert.equal(call.headers['session-id'], call.body.prompt_cache_key);
    }
  }
});

test('no implicit key and no request to caller-overridden destinations', async t => {
  const local = await fixture(t, completions);
  const { provider, model, stream } = bind(local, 'api', modelIDs.chat);
  const noKey = await stream(context, { headers, env: { OPENAI_API_KEY: 'fixture-env-key', PIXEL_API_KEY: 'fixture-env-key' } }).result();
  assert.equal(noKey.stopReason, 'error');
  const credentials = new InMemoryCredentialStore();
  await credentials.modify(provider.id, () => ({ type: 'api_key', key: 'fixture-stored-sdk-key' }));
  const storedOnly = createModels({ credentials });
  storedOnly.setProvider(provider);
  assert.equal((await storedOnly.streamSimple(model, context).result()).stopReason, 'error');
  const wrongEndpoint = await provider.streamSimple({ ...model, baseUrl: `${local.baseURL}/other` }, context, { apiKey }).result();
  assert.equal(wrongEndpoint.stopReason, 'error');
  assert.deepEqual(local.calls, []);
  for (const baseURL of ['http://cn.ai-pixel.online/v1', 'https://cn.ai-pixel.online.evil.invalid/v1',
    'https://cn.ai-pixel.online:444/v1', 'https://cn.ai-pixel.online/v1?ambiguous=1', 'http://user@127.0.0.1/v1']) {
    assert.throws(() => createPixelProvider({ baseURL }, 'codex'));
  }
});

test('HTTP and SSE failures redact the explicit Key and do not retry or redirect', async t => {
  const local = await fixture(t, (res, _body, call) => {
    if (call.url === '/v1/responses') {
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      res.end(encodeSse({ type: 'error', message: `SSE fixture echo ${apiKey}` }, 'error'));
    } else if (call.url === '/v1/messages?beta=true') {
      res.writeHead(503, { 'content-type': 'application/json', 'retry-after': '0' });
      res.end(JSON.stringify({ type: 'error', error: { type: 'overloaded_error', message: `HTTP fixture echo ${apiKey}` } }));
    } else {
      res.writeHead(307, { location: '/should-not-follow' });
      res.end();
    }
  });
  for (const [name, group, visible] of [['codex', 'codex', /SSE fixture echo/], ['anthropic', 'api', /HTTP fixture echo/], ['chat', 'api', /307/]]) {
    const { stream } = bind(local, group, modelIDs[name]);
    const result = await collect(stream(context, { apiKey, maxRetries: 7 }));
    assert.equal(result.message.stopReason, 'error');
    assert.match(result.message.errorMessage, visible);
    assert.ok(!JSON.stringify(result).includes(apiKey));
    assert.equal(result.events.at(-1).type, 'error');
  }
  assert.deepEqual(local.calls.map(call => call.url), ['/v1/responses', '/v1/messages?beta=true', '/v1/chat/completions']);
});

test('abort reaches the transport and closes the stream without another attempt', { timeout: 5000 }, async t => {
  const ready = Promise.withResolvers();
  const local = await fixture(t, () => ready.resolve());
  const controller = new AbortController();
  const { stream } = bind(local, 'api', modelIDs.chat, (url, init) => {
    assert.equal(init.signal.aborted, false);
    return fetch(url, init);
  });
  const active = stream(context, { apiKey, signal: controller.signal });
  await ready.promise;
  controller.abort();
  assert.equal((await active.result()).stopReason, 'aborted');
  assert.equal(local.calls.length, 1);
});
