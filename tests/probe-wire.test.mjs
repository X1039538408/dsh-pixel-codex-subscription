import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createProbeWire } from '../src/probe-wire.js';

const delta = { type: 'response.output_text.delta', delta: 'OK' };
const completed = { type: 'response.completed', response: { status: 'completed', usage: { input_tokens: 12, input_tokens_details: { cached_tokens: 4 } } } };
const signal = () => AbortSignal.timeout(3000);
const lines = events => events.map(event => `data: ${JSON.stringify(event)}\r\n\r\n`).join('');
function encode(event) {
  const body = Buffer.from(JSON.stringify(event));
  return Buffer.concat([Buffer.from(body.length < 126 ? [129, body.length] : [129, 126, 0, body.length]), body]);
}
async function fixture(t, { http, upgrade, message, observe, model = 'local-test' } = {}) {
  const calls = [], handshakes = [], sockets = new Set();
  const server = createServer(async (req, res) => {
    const body = await Array.fromAsync(req);
    calls.push({ req, body: JSON.parse(Buffer.concat(body)) });
    if (http) return http(req, res);
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'x-oneapi-request-id': 'request_1234' });
    const text = ': heartbeat\r\n\r\n' + lines([delta, completed]);
    res.write(text.slice(0, 25)); setImmediate(() => res.end(text.slice(25)));
  });
  server.on('connection', socket => { sockets.add(socket); socket.on('error', () => {}); });
  server.on('upgrade', (req, socket) => {
    handshakes.push(req);
    if (upgrade) return upgrade(req, socket);
    const accept = createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    let buffer = Buffer.alloc(0);
    socket.on('data', chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      if (buffer.length < 8) return;
      if (buffer[0] === 136) return socket.end();
      const pos = (buffer[1] & 127) === 126 ? 4 : 2;
      const len = pos === 4 ? buffer.readUInt16BE(2) : buffer[1] & 127;
      if (buffer.length < pos + 4 + len) return;
      const body = buffer.subarray(pos + 4, pos + 4 + len).map((v, i) => v ^ buffer[pos + i % 4]);
      buffer = buffer.subarray(pos + 4 + len);
      calls.push({ req, body: JSON.parse(body.toString()) });
      if (message) return message(socket);
      socket.write(Buffer.concat([encode(delta), encode(completed)]));
    });
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const make = () => {
    const wire = createProbeWire({ baseURL: `http://127.0.0.1:${server.address().port}/v1`, proxyMode: 'direct', key: 'sk-local-test', model, observe });
    t.after(() => wire.close());
    return wire;
  };
  t.after(() => { for (const socket of sockets) socket.destroy(); server.close(); });
  return { wire: make(), make, calls, handshakes };
}

test('both probe transports omit reasoning for Astra and Sol', async t => {
  for (const model of ['gpt-6.3-astra', 'openai/gpt-6.3-astra', 'gpt-6.2-astra', 'gpt-6.2-sol']) {
    const { wire, calls } = await fixture(t, { model });
    await wire.connect(signal());
    for (const transport of ['ws', 'sse']) await wire.generate(transport, signal(), () => {});
    assert.deepEqual(calls.map(call => Object.hasOwn(call.body, 'reasoning')), [false, false]);
  }
});

test('single handshake, sequential WS generations, SSE parity, isolated groups and reuse observation', async t => {
  let charges = 0, observations = 0;
  const f = await fixture(t, { observe: { run(fn, cb) { const result = fn(); cb(observations++ ? 'reused' : 'first'); return result; } } });
  const charge = () => { charges++; };
  await f.wire.connect(signal());
  await assert.rejects(f.wire.connect(signal()), { code: 'DISCONNECTED' });
  assert.equal(f.calls.length, 0);
  for (const transport of ['ws', 'sse']) {
    for (const reuse of ['first', 'reused']) {
      const pending = f.wire.generate(transport, signal(), charge);
      assert.equal(charges, f.calls.length + 1);
      const result = await pending;
      assert.equal(result.connectionReuse, reuse);
      assert.ok(result.durationMs >= result.firstTextMs && result.firstTextMs >= 0);
      assert.equal(result.inputTokens, 12); assert.equal(result.cachedTokens, 4);
      assert.equal(result.requestId, transport === 'sse' ? 'request_1234' : undefined);
    }
  }
  assert.equal(f.handshakes.length, 1); assert.equal(charges, 4); assert.equal(observations, 2);
  const { type, ...body } = f.calls[0].body;
  assert.equal(type, 'response.create');
  assert.notEqual(body.prompt_cache_key, f.calls[2].body.prompt_cache_key);
  assert.equal('stream' in body, false);
  assert.equal(body.max_output_tokens, 64); assert.equal(Object.hasOwn(body, 'reasoning'), false);
  assert.deepEqual({ ...body, stream: true, prompt_cache_key: f.calls[2].body.prompt_cache_key }, f.calls[2].body);
  for (const call of f.calls) assert.equal(call.req.headers['session-id'], call.body.prompt_cache_key);
  assert.notEqual(f.calls[2].req.headers['session-id'], f.handshakes[0].headers['session-id']);
  assert.equal(f.calls[2].req.headers['session-id'], f.calls[3].req.headers['session-id']);
  assert.deepEqual(f.calls[0].body, f.calls[1].body); assert.deepEqual(f.calls[2].body, f.calls[3].body);
  assert.equal(f.calls[2].req.socket, f.calls[3].req.socket);
  for (const {req} of f.calls) {
    assert.equal(req.url, '/v1/responses'); assert.equal(req.headers.authorization, 'Bearer sk-local-test');
    assert.equal(req.headers['session-id'], req.headers['x-client-request-id']);
  }
  await f.make().generate('sse', signal(), charge);
  assert.notEqual(f.calls[4].req.headers['session-id'], f.calls[0].req.headers['session-id']);
  assert.notEqual(f.calls[4].body.prompt_cache_key, body.prompt_cache_key);
});

test('three SSE then three WS generations on one wire; no observer means unknown', async t => {
  const f = await fixture(t);
  let charged = 0;
  for (const transport of ['sse', 'ws']) {
    if (transport === 'ws') await f.wire.connect(signal());
    for (let i = 0; i < 3; i++) {
      const row = await f.wire.generate(transport, signal(), () => charged++);
      assert.equal(row.connectionReuse, transport === 'sse' ? 'unknown' : i ? 'reused' : 'first');
    }
  }
  assert.equal(charged, 6); assert.equal(f.calls.length, 6); assert.equal(f.handshakes.length, 1);
});

test('no redirect, no implicit 421 redispatch, sanitized errors and incomplete streams', async t => {
  for (const [status, code] of [[307,'PROTOCOL'],[401,'AUTH'],[402,'QUOTA'],[403,'ACCESS'],[429,'RATE_LIMIT'],[421,'TRANSPORT'],[503,'TRANSPORT'],[200,'INCOMPLETE']]) {
    const f = await fixture(t, { http(req, res) {
      res.writeHead(status, { location: '/target', 'content-type': 'text/event-stream' });
      res.end(status === 200 ? lines([delta]) : 'sk-local-test');
    } });
    let charged = 0;
    await assert.rejects(f.wire.generate('sse', signal(), () => charged++), { code, message: code });
    assert.equal(charged, 1); assert.equal(f.calls.length, 1);
  }
});

test('drain trailing DONE before reusing an SSE connection', async t => {
  const f = await fixture(t, { http(_, res) {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write(lines([delta,completed])); setTimeout(() => res.end('data: [DONE]\n\n'), 15);
  } });
  for (let i = 0; i < 2; i++) await f.wire.generate('sse', signal(), () => {});
  assert.equal(new Set(f.calls.map(call => call.req.socket)).size, 1);
});

test('whitespace-only output is not first text', async t => {
  const f = await fixture(t, { http(_,res) {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.end(lines([{ ...delta, delta: '  \n ' }, completed]));
  } });
  await assert.rejects(f.wire.generate('sse', signal(), () => {}), {code:'INCOMPLETE'});
});

test('business failures in gateway bodies stop the run with a safe code', async t => {
  for (const [body,code] of [[{error:{code:'insufficient_user_quota'}},'QUOTA'],[{error:{type:'authentication_error'}},'AUTH'],[{code:'rate_limit_exceeded'},'RATE_LIMIT'],['insufficient quota: sk-local-test','QUOTA']]) {
    const f = await fixture(t, { http(_,res) { res.writeHead(503); res.end(JSON.stringify(body)); } });
    await assert.rejects(f.wire.generate('sse', signal(), () => {}), { code, message: code });
    assert.equal(f.calls.length, 1);
  }
});

test('parallel handshake rejections retain only their own status and safe reason; no retry or generation', async t => {
  await Promise.all([[401,'AUTH'],[402,'QUOTA'],[403,'ACCESS'],[429,'RATE_LIMIT'],[404,'UPGRADE'],[421,'UPGRADE'],[503,'TRANSPORT'],[101,'UPGRADE']].map(async ([httpStatus,code]) => {
    const f = await fixture(t, { upgrade: (_, socket) => socket.end(`HTTP/1.1 ${httpStatus} Rejected\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: wrong\r\nX-Private: sk-local-test\r\nContent-Length: 0\r\n\r\n`) });
    await assert.rejects(f.wire.connect(signal()), error => {
      assert.deepEqual({...error}, {code,httpStatus}); assert.equal(error.message, code); assert.equal(error.cause, undefined); return true;
    });
    await assert.rejects(f.wire.connect(signal()), { code: 'DISCONNECTED' });
    assert.equal(f.handshakes.length, 1); assert.equal(f.calls.length, 0);
  }));
});

test('strict environment mode rejects a missing proxy before creating a probe wire', () => {
  assert.throws(() => createProbeWire({
    baseURL: 'https://api.ai-pixel.online/v1', proxyMode: 'environment', env: {}, key: 'sk-local-test', model: 'local-test',
  }), { code: 'PROXY_NOT_CONFIGURED' });
});

test('local DNS failure is sanitized without any outbound lookup or retry', async t => {
  const { default: dns } = await import('node:dns');
  const lookup = t.mock.method(dns, 'lookup', (_, options, callback) => {
    process.nextTick(callback, Object.assign(new Error('private detail'), {code:'ENOTFOUND'}));
  });
  const wire = createProbeWire({baseURL:'http://localhost/v1', key:'sk-local-test', model:'local-test'});
  t.after(() => wire.close());
  await assert.rejects(wire.connect(signal()), error => { assert.deepEqual({...error},{code:'DNS'}); assert.equal(error.message,'DNS'); return true; });
  assert.equal(lookup.mock.callCount(), 1);
});

test('standalone handshake and close perform no generation', async t => {
  const f = await fixture(t);
  await f.wire.connect(signal()); await f.wire.close();
  assert.equal(f.handshakes.length, 1); assert.equal(f.calls.length, 0);
});

test('refused TCP, TLS to plaintext and malformed client URL do not report HTTP status', async t => {
  const server = createServer();
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => server.close());
  const host = `127.0.0.1:${server.address().port}`;
  for (const [baseURL,code] of [[`https://${host}/v1`,'TLS'],['http://[','CLIENT'],[`http://${host}/v1`,'TCP']]) {
    if (code === 'TCP') { server.close(); await once(server, 'close'); }
    const wire = createProbeWire({ baseURL, key:'sk-local-test', model:'local-test' });
    t.after(() => wire.close());
    await assert.rejects(wire.connect(signal()), error => { assert.deepEqual({...error},{code}); return true; });
  }
});

test('closed, cancelled, denied or disconnected requests never trigger another send', async t => {
  const f = await fixture(t, { message: socket => socket.destroy() });
  let charges = 0;
  const charge = () => charges++;
  await assert.rejects(f.wire.generate('ws', signal(), charge), { code: 'DISCONNECTED' });
  await assert.rejects(f.wire.generate('sse', AbortSignal.abort(), charge), { code: 'DISCONNECTED' });
  await assert.rejects(f.wire.generate('sse', signal(), () => { throw Error('blocked'); }), { code: 'TRANSPORT' });
  await f.wire.connect(signal());
  await assert.rejects(f.wire.generate('ws', signal(), charge), { code: 'DISCONNECTED' });
  await f.wire.close(); await f.wire.close();
  await assert.rejects(f.wire.generate('sse', signal(), charge), { code: 'DISCONNECTED' });
  assert.equal(charges, 1); assert.equal(f.calls.length, 1);
});

test('WS error and cancellation end the attempt and discard the socket', async t => {
  for (const abort of [false, true]) {
    const ctrl = new AbortController();
    const f = await fixture(t, { message: socket => abort ? ctrl.abort() : socket.write(encode({ type: 'error', error: { code: 'insufficient_quota', message: 'secret' } })) });
    await f.wire.connect(signal());
    const code = abort ? 'DISCONNECTED' : 'QUOTA';
    await assert.rejects(f.wire.generate('ws', AbortSignal.any([signal(), ctrl.signal]), () => {}), { code, message: code });
    await assert.rejects(f.wire.generate('ws', signal(), () => {}), { code: 'DISCONNECTED' });
    assert.equal(f.calls.length, 1);
  }
});
