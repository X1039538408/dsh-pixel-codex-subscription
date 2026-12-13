import test from 'node:test';
import assert from 'node:assert/strict';
import { createPricing } from '../src/pricing.js';

const payload = (data) => JSON.stringify({ data });
const model = (id, billing_expr, extra = {}) => ({ id, pricing_class: 'token', billing_mode: 'tiered_expr', billing_expr, ...extra });
function response(body, { status = 200, redirected = false } = {}) {
  return { ok: status >= 200 && status < 300, status, redirected, headers: { get: () => 'application/json' }, text: async () => body };
}

test('parses inclusive multi-tier boundaries and keeps dynamic unsupported models explicit', async () => {
  const fetch = async () => response(payload([
    model('gpt-6.3-astra', 'len >= 272000 ? tier(">272k", p * 16 + c * 60) : tier("base", p * 8 + c * 40)'),
    model('gpt-6-luna', 'len <= 272000 ? tier("standard", p * 10 + c * 50) : tier("long", p * 20 + c * 75)'),
    model('dynamic', 'weekday("Asia/Shanghai") > 1 ? tier("peak", p * 2) : tier("off", p)')
  ]));
  const result = await createPricing({ fetch, now: () => 1234 })();
  assert.equal(result.updatedAt, 1234);
  const astra = result.models.find(x => x.id === 'gpt-6.3-astra');
  assert.deepEqual(astra.tiers, [
    { min: 0, max: 271999, input: 8, output: 40, name: 'base' },
    { min: 272000, max: null, input: 16, output: 60, name: '>272k' }
  ]);
  const luna = result.models.find(x => x.id === 'gpt-6-luna');
  assert.equal(luna.tiers[0].max, 272000);
  assert.equal(luna.tiers[1].min, 272001);
  assert.deepEqual(result.models.find(x => x.id === 'dynamic'), { id: 'dynamic', unsupported: true });
});

test('returns ordinary token model without expression as empty tiers', async () => {
  const service = createPricing({ fetch: async () => response(payload([{ id: 'plain', pricing_class: 'token' }])) });
  assert.deepEqual((await service()).models, [{ id: 'plain', tiers: [] }]);
});

test('merges concurrent reads and serves fresh memory cache', async () => {
  let calls = 0;
  const service = createPricing({ fetch: async () => { calls++; await new Promise(r => setTimeout(r, 5)); return response(payload([model('m', 'tier("base", p * 1 + c * 2)')])); }, now: () => 5000 });
  const [a, b] = await Promise.all([service(), service()]);
  assert.equal(calls, 1);
  assert.deepEqual(a, b);
  await service();
  assert.equal(calls, 1);
});

test('refresh failure retains prior data and timestamp with stale true', async () => {
  let calls = 0;
  const service = createPricing({ fetch: async () => ++calls === 1 ? response(payload([model('m', 'tier("base", p * 1 + c * 2)')])) : Promise.reject(new Error('offline')), now: () => calls * 1000 });
  const first = await service();
  const next = await service({ force: true });
  assert.equal(next.updatedAt, first.updatedAt);
  assert.deepEqual(next.models, first.models);
  assert.equal(next.stale, true);
});

test('rejects redirects, oversized payloads and duplicate model ids', async () => {
  for (const fetch of [
    async () => response(payload([]), { redirected: true }),
    async () => ({ ...response(''), headers: { get: () => 'application/json' }, text: async () => 'x'.repeat(2_000_001) }),
    async () => response(payload([model('same', 'tier("base", p * 1 + c * 2)'), model('same', 'tier("base", p * 2 + c * 3)')]))
  ]) {
    const service = createPricing({ fetch });
    await assert.rejects(service());
  }
  const dynamic = createPricing({ fetch: async () => response(payload([model('dynamic', 'len >= 100 ? tier("a", p + c) : tier("b", p * 2 + c)')])) });
  assert.deepEqual((await dynamic()).models, [{ id: 'dynamic', unsupported: true }]);
});

test('only requests fixed public endpoint with redirect rejection and no user details', async () => {
  let options;
  const service = createPricing({ fetch: async (url, opts) => { options = { url, opts }; return response(payload([{model_name:"plain",pricing_class:"token"}])); } });
  await service();
  assert.equal(options.url, 'https://api.ai-pixel.online/api/pricing');
  assert.equal(options.opts.method, 'GET');
  assert.equal(options.opts.redirect, 'error');
  assert.deepEqual(options.opts.headers, { accept: 'application/json' });
});
