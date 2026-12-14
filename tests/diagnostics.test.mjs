import assert from 'node:assert/strict';
import test from 'node:test';
import { createModels } from '@earendil-works/pi-ai';
import { createPixelProvider } from '../src/protocols.js';
import { createReadOnlyService } from '../src/read-only.js';
import { createRpcHandler } from '../src/index.js';
import { pixelRequestId, recentAttempt, transportCode } from '../src/diagnostics.js';
import { describeRoom, logCredential, lookupRoom, LOG_PAT_RECORD } from '../src/room.js';

const key = 'sk-test-this-is-not-a-real-key';
const pat = `nap_${'q'.repeat(43)}`;
const id = '202612111515090047603388268d9d671SonkIO';
const model = 'gpt-6.2-sol';
const baseURL = 'https://cn.ai-pixel.online/v1';
const headers = { 'x-oneapi-request-id': id };
const logs = (...items) => ({ success: true, data: { items, total: items.length } });
const fault = code => new TypeError('sensitive text', { cause: new AggregateError([{ code, message: key }]) });

async function run(fetch, recent = recentAttempt()) {
  const provider = createPixelProvider({ baseURL }, 'codex', { fetch, beginAttempt: recent.begin });
  const models = createModels();
  models.setProvider(provider);
  const stream = models.streamSimple(models.getModel(provider.id, model), {
    messages: [{ role: 'user', content: 'synthetic offline fixture', timestamp: 1 }],
  }, { apiKey: key });
  const events = [];
  for await (const event of stream) events.push(event);
  return { result: await stream.result(), trace: recent.get(), events };
}

test('same SDK transport failure now preserves DNS vs socket code without adding attempts', async () => {
  for (const code of ['ENOTFOUND', 'ECONNRESET']) {
    let n = 0;
    const { result, trace } = await run(async () => { n++; throw fault(code); });
    assert.equal(n, 1);
    assert.equal(trace.code, code);
    assert.equal(trace.outcome, 'error');
    assert.equal(trace.requestId, undefined);
    assert.match(result.errorMessage, new RegExp(code));
    assert.doesNotMatch(JSON.stringify({ result, trace }), /sensitive text|sk-test/);
  }
  assert.equal(transportCode({ code: 'PROXY_NOT_CONFIGURED', message: key }), 'PROXY_NOT_CONFIGURED');
  assert.equal(transportCode({ code: 'arbitrary-secret', message: key }), 'TRANSPORT');
  assert.equal(transportCode(null, AbortSignal.abort(new DOMException('', 'TimeoutError'))), 'TIMEOUT');
});

test('request diagnostics capture a safe HTTP status, Pixel code and own response ID', async () => {
  const { result, trace } = await run(async () => Response.json({ error: { code: 'group_ratio_changed', message: key } }, { status: 403, headers }));
  assert.equal(trace.status, 403);
  assert.equal(trace.code, 'ACCESS');
  assert.equal(trace.pixelCode, 'group_ratio_changed');
  assert.equal(trace.requestId, id);
  assert.match(result.errorMessage, new RegExp(id));
  assert.doesNotMatch(JSON.stringify({ result, trace }), /sk-test/);
  assert.equal(pixelRequestId(new Response(null, { headers: { 'x-request-id': id } }), key), undefined);
  assert.equal(pixelRequestId(new Response(null, { headers: { 'x-oneapi-request-id': pat } }), key), undefined);
});

test('diagnostic GET makes no request without a key and separates auth, DNS and visible models', async () => {
  const responses = [Response.json({}, { status: 401, headers }), fault('ENOTFOUND'), Response.json({ data: [{ id: model }] })];
  let calls=0;
  const reads = createReadOnlyService({ baseURL, fetch: async (url, init) => {
    calls++;
    assert.equal(url, `${baseURL}/models`);
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers.authorization, `Bearer ${key}`);
    const reply = responses.shift();
    if (reply instanceof Error) throw reply;
    return reply;
  } });
  assert.equal((await reads.diagnose()).code, 'MISSING_CREDENTIAL');
  assert.equal(calls,0);
  assert.equal((await reads.diagnose(key)).code, 'AUTH');
  assert.equal((await reads.diagnose(key)).code, 'ENOTFOUND');
  const good = await reads.diagnose(key);
  assert.equal(good.code, 'OK');
  assert.equal(good.checks.find(row => row.id === model).code, 'LISTED');
});

test('matched room requires matching request ID and unique official group', () => {
  const group = { request_id: id, type: 2, group: 'room-1326', content: 'do not project', room_name: 'do not trust' };
  assert.deepEqual(describeRoom(logs(group, { request_id: 'different', group: 'room-42' }), id), { state: 'confirmed', room: 'room-1326' });
  assert.deepEqual(describeRoom(logs({ ...group, request_id: 'different' }), id), { state: 'not_found' });
  assert.deepEqual(describeRoom(logs(group, { ...group, group: 'room-42' }), id), { state: 'unavailable' });
  assert.deepEqual(describeRoom(logs({ ...group, group: 'default' }), id), { state: 'unavailable' });
  assert.deepEqual(describeRoom(logs({ ...group, type: 5 }), id), { state: 'unavailable' });
  assert.deepEqual(describeRoom(logs({ ...group, group: undefined }), id), { state: 'unavailable' });
  assert.deepEqual(describeRoom({ success: false, data: { items: [group] } }, id), { state: 'unavailable' });
});

test('log query uses a separate PAT only on the official self-log endpoint', async () => {
  const attempt = { requestId: id };
  const nope = async () => { assert.fail('network should not be called'); };
  assert.deepEqual(await lookupRoom(nope, key, attempt), { state: 'needs_token' });
  assert.deepEqual(await lookupRoom(nope, pat, {}), { state: 'no_request' });
  const result = await lookupRoom(async (url, init) => {
    assert.equal(url.origin, 'https://api.ai-pixel.online');
    assert.equal(url.pathname, '/api/log/self');
    assert.equal(url.searchParams.get('request_id'), id);
    assert.equal(init.headers.authorization, `Bearer ${pat}`);
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'error');
    assert.equal(init.credentials, 'omit');
    return Response.json(logs({ request_id: id, type: 2, group: 'room-2618' }));
  }, pat, attempt);
  assert.deepEqual(result, { state: 'confirmed', room: 'room-2618' });
  assert.deepEqual(await lookupRoom(async () => new Response(null, { status: 403 }), pat, attempt), { state: 'denied' });
});

test('owner gates every diagnostic action; stale requests cannot query a different room', async () => {
  const recent = recentAttempt();
  recent.begin()({ requestId: id });
  let stored, calls = 0;
  let onRead;
  const credential = logCredential({
    async resolve() { assert.fail('ambient credentials are not used'); },
    async readRecord(ref) { assert.equal(ref, LOG_PAT_RECORD); onRead?.(); return stored; },
    async modifyRecord(ref, change) { assert.equal(ref, LOG_PAT_RECORD); stored = await change(stored); },
    async deleteRecord(ref) { assert.equal(ref, LOG_PAT_RECORD); stored = undefined; },
  });
  const rpc = createRpcHandler({ diagnostics: { recent, logCredential: credential, fetch: async () => {
    calls++;
    return Response.json(logs({ request_id: id, type: 2, group: 'room-1' }));
  } } });
  async function invoke(action, fields, kind = 'owner') { return (await rpc('settings', { action, ...fields }, undefined, { principal: { kind } })).value; }
  for (const action of ['diagnose', 'latestRequest', 'lookupRoom', 'setLogToken', 'clearLogToken']) {
    assert.equal((await invoke(action, { token: pat }, 'viewer')).code, 'ACCESS_DENIED');
  }
  assert.equal((await invoke('setLogToken', { token: key })).code, 'INVALID_LOG_TOKEN');
  assert.equal((await invoke('setLogToken', { token: pat })).ok, true);
  assert.equal((await invoke('lookupRoom', { requestId: 'stale' })).room.state, 'changed');
  assert.equal(calls, 0);
  const result = await invoke('lookupRoom', { requestId: id });
  assert.equal(result.room.room, 'room-1');
  assert.equal(calls, 1);
  assert.doesNotMatch(JSON.stringify(await invoke('latestRequest')), /nap_/);
  let reads = 0;
  onRead = () => { if (++reads === 2) recent.clear(); };
  assert.equal((await invoke('lookupRoom', { requestId: id })).room.state, 'changed');
  onRead = undefined;
  recent.begin()({ requestId: id });
  await invoke('clearLogToken');
  assert.equal((await invoke('lookupRoom', { requestId: id })).room.state, 'needs_token');
  const old = recent.begin();
  recent.clear();
  old({ requestId: id });
  assert.equal(recent.get(), undefined);
});
