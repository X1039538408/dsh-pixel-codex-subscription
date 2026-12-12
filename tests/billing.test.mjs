import test from 'node:test';
import assert from 'node:assert/strict';
import { readBilling } from '../src/billing.js';

const token = 'nap_' + 'x'.repeat(43);
const now = Date.parse('2026-12-12T16:00:01.500Z');
const day = Date.parse('2026-12-12T16:00:00Z') / 1000;
const month = Date.parse('2026-11-30T16:00:00Z') / 1000;
const a = 'req-12345678', b = 'req-87654321';
const row = (request_id, quota, group = 'room-12') => ({ type: 2, request_id, quota, group, created_at: day });
const json = data => Response.json({ success: true, data });
const list = (items, total = items.length) => json({ items, total });
function mock(answer) {
  const calls = [];
  const fetch = async (url, options) => {
    const u = new URL(url);
    const q = Object.fromEntries(u.searchParams);
    calls.push({ u, options, q });
    return answer(q, u.pathname.endsWith('/stat'));
  };
  return { fetch, calls };
}

test('account totals use Beijing midnight, not rolling windows; details are session-only', async () => {
  const { fetch, calls } = mock((q, stat) => stat ? json({ quota: +q.start_timestamp === month ? 500001 : 0 })
    : list([row(b, 0, 'private'), row(a, 25), row('other-id', 100), { ...row(a, 777), type: 1 }]));
  const result = await readBilling(fetch, token, [a,b], undefined, now);
  assert.deepEqual(result, { state: 'ok', today: 0, month: 1.000002,
    byId: new Map([[a, { fee: 0.00005, room: 'room-12' }], [b, { fee: 0 }]]) });
  assert.equal(calls.length, 3);
  assert.deepEqual(calls.filter(c => c.u.pathname.endsWith('/stat')).map(c => +c.q.start_timestamp).sort(), [month, day]);
  for (const { u, options, q } of calls) {
    assert.equal(u.origin, 'https://api.ai-pixel.online');
    assert.match(u.pathname, /^\/api\/log\/self(?:\/stat)?$/);
    assert.equal(q.type, '2'); assert.equal(+q.end_timestamp, day+1);
    assert.equal(options.method, 'GET'); assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error'); assert.equal(options.headers.authorization, `Bearer ${token}`);
    assert.equal(u.href.includes(token), false);
  }
});

test('new year: coalesce identical stats; no detail query without ids', async () => {
  const { fetch, calls } = mock(() => json({ quota: 123 }));
  const result = await readBilling(fetch, token, [], undefined, Date.parse('2026-12-31T16:00:00Z'));
  assert.equal(calls.length, 1); assert.equal(calls[0].q.start_timestamp, calls[0].q.end_timestamp);
  assert.equal(result.today, 123/500000); assert.equal(result.month, result.today);
});

test('no duplicate attribution across pages; invalid quota does not invalidate a verified room', async () => {
  const { fetch } = mock((q, stat) => stat ? json({ quota: null }) :
    json({ page: +q.p, page_size: 2, total: 3, items: q.p === '1' ? [row(a, 1), row(b, -1)] : [row(a, 1)] }));
  assert.deepEqual(await readBilling(fetch, token, [a,b], undefined, now),
    { state: 'ok', byId: new Map([[b, { room: 'room-12' }]]) });
});

test('large account: no per-id fanout or partial sums; latest can still be verified independently', async () => {
  const { fetch, calls } = mock((q, stat) => stat ? json({ quota: '100' }) : q.request_id ? list([row(a, 5)]) : list([row(b, 9)], 100000));
  const ids = [a,b,...Array.from({ length: 500 }, (_, i) => `request-${i}`)];
  const result = await readBilling(fetch, token, ids, undefined, now);
  assert.deepEqual(result, { state: 'ok', byId: new Map([[a, { fee: 0.00001, room: 'room-12' }]]) });
  assert.ok(calls.length <= 7); assert.deepEqual(calls.filter(c => c.q.request_id).map(c => c.q.request_id), [a]);
});

test('incomplete or ambiguous exact query cannot verify a charge', async () => {
  for (const response of [() => list([row(a, 1)], 2), () => list([row(a, 1),row(a, 2)]), () => list([row(b, 2)])]) {
    const { fetch } = mock((q, stat) => stat ? json({ quota: 0 }) : q.request_id ? response() : list([]));
    assert.equal((await readBilling(fetch, token, [a], undefined, now)).byId.size, 0);
  }
});

test('token validation, denial, cancellation and response bounds fail closed', async () => {
  const { fetch, calls } = mock(() => json({ quota: 2 }));
  assert.equal((await readBilling(fetch, 'bad', [a])).state, 'needs_token');
  assert.equal((await readBilling(fetch, token, [a], AbortSignal.abort())).state, 'unavailable');
  assert.equal(calls.length, 0);
  for (const status of [401,403,429,500]) {
    const r = await readBilling(async () => new Response(null, { status }), token, [a], undefined, now);
    assert.deepEqual(r, { state: status < 404 ? 'denied' : 'unavailable', byId: new Map() });
  }
  assert.equal((await readBilling(async () => json({ quota: 1, padding: 'x'.repeat(1100000) }), token, [])).state, 'unavailable');
});

test('busy accounts narrow to a complete recent slice, not just the latest charge', async () => {
  const { fetch, calls } = mock((q, stat) => {
    if (stat) return json({ quota: +q.start_timestamp === day ? 500000 : 5000000 });
    if (+q.start_timestamp === day+1) return list([row(a, 5), row(b, 4)]);
    return list(Array.from({ length: 100 }, (_, i) => row(`unrelated-${i}`, 3)), 3000);
  });
  const result = await readBilling(fetch, token, [a,b], undefined, now);
  assert.equal(result.byId.size, 2); assert.equal(result.today, 1); assert.equal(result.month, 10);
  assert.equal(calls.length, 5);
});

test('server-side rejection invalidates otherwise valid data; failed stats are not zero', async () => {
  const rejected = mock((q, stat) => stat ? json({ quota: 100 }) : new Response(null, { status: 403 }));
  assert.deepEqual(await readBilling(rejected.fetch, token, [a], undefined, now), { state: 'denied', byId: new Map() });
  const partial = mock(q => +q.start_timestamp === day ? json({ quota: 50 }) : Response.json({ success: false }));
  assert.deepEqual(await readBilling(partial.fetch, token, [], undefined, now), { state: 'ok', today: 0.0001, byId: new Map() });
});

test('a stalled transport cannot ignore caller cancellation', async () => {
  const controller = new AbortController();
  const pending = readBilling(() => new Promise(() => {}), token, [a], controller.signal, now);
  controller.abort();
  assert.deepEqual(await pending, { state: 'unavailable', byId: new Map() });
});
