import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { connect as connectTcp } from 'node:net';
import test from 'node:test';
import { createTransport, Config, normalizeConfig } from '../src/config.js';

async function listen(t, handler, onConnect) {
  const server = createServer(handler);
  if (onConnect) server.on('connect', onConnect);
  const ready = once(server, 'listening');
  server.listen(0, '127.0.0.1');
  await ready;
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

const env = ({ HTTP_PROXY = '', HTTPS_PROXY = '', NO_PROXY = '' } = {}) => ({ HTTP_PROXY, HTTPS_PROXY, NO_PROXY });

test('proxy mode defaults to system while retaining explicit legacy modes', () => {
  assert.equal(normalizeConfig(Config({})).proxyMode, 'system');
  for (const proxyMode of ['system', 'direct', 'environment']) {
    assert.equal(normalizeConfig(Config({ proxyMode })).proxyMode, proxyMode);
  }
});

test('system follows environment proxy and direct bypasses it', async t => {
  let targetCalls = 0, proxyCalls = 0;
  const target = await listen(t, (_request, response) => { targetCalls++; response.end('target'); });
  const proxy = await listen(t, () => {}, (_request, client, head) => {
    proxyCalls++;
    const port = Number(_request.url.split(':').at(-1));
    const upstream = connectTcp(port, '127.0.0.1', () => {
      client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head.length) upstream.write(head);
      client.pipe(upstream); upstream.pipe(client);
    });
    upstream.on('error', () => client.destroy());
  });
  const proxyEnv = env({ HTTP_PROXY: proxy });
  const system = createTransport('system', proxyEnv);
  t.after(system.close);
  const direct = createTransport('direct', proxyEnv);
  t.after(direct.close);

  assert.equal(await (await system.fetch(target, { signal: AbortSignal.timeout(3000) })).text(), 'target');
  assert.equal([targetCalls, proxyCalls].join(','), '1,1');
  assert.equal(await (await direct.fetch(target, { signal: AbortSignal.timeout(3000) })).text(), 'target');
  assert.equal([targetCalls, proxyCalls].join(','), '2,1');
});

test('system connects directly when no proxy is configured', async t => {
  let targetCalls = 0;
  const target = await listen(t, (_request, response) => { targetCalls++; response.end('target'); });
  const transport = createTransport('system', env());
  t.after(transport.close);
  assert.equal(await (await transport.fetch(target)).text(), 'target');
  assert.equal(targetCalls, 1);
});

test('NO_PROXY bypasses the configured system proxy', async t => {
  let targetCalls = 0, proxyCalls = 0;
  const target = await listen(t, (_request, response) => { targetCalls++; response.end('target'); });
  const proxy = await listen(t, (_request, response) => { proxyCalls++; response.end('proxy'); });
  const transport = createTransport('system', env({ HTTP_PROXY: proxy, NO_PROXY: '127.0.0.1' }));
  t.after(transport.close);
  assert.equal(await (await transport.fetch(target)).text(), 'target');
  assert.equal([targetCalls, proxyCalls].join(','), '1,0');
});

test('environment mode requires an applicable proxy and never falls back to direct', async t => {
  let targetCalls = 0;
  const target = await listen(t, (_request, response) => { targetCalls++; response.end('target'); });
  const missing = createTransport('environment', env());
  await assert.rejects(missing.fetch(target), { code: 'PROXY_NOT_CONFIGURED' });
  t.after(missing.close);

  const proxy = await listen(t, () => {}, (_request, client) => {
    client.end('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n');
  });
  const bypass = createTransport('environment', env({ HTTP_PROXY: proxy, NO_PROXY: '127.0.0.1' }));
  t.after(bypass.close);
  assert.equal(await (await bypass.fetch(target)).text(), 'target');
  assert.equal(targetCalls, 1);

  const transport = createTransport('environment', env({ HTTP_PROXY: proxy }));
  t.after(transport.close);
  await assert.rejects(transport.fetch(target));
  assert.equal(targetCalls, 1);
});
