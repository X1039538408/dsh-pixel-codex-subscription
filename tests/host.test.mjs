import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, CHANNEL, Config, createRpcHandler, credentialAccess } from '../src/index.js';
import { NATIVE_REF, PRIVATE_REF, normalizeConfig, validateRecovery } from '../src/config.js';
import { createReadOnlyService, describeAvailability, describeBalance, ReadError } from '../src/read-only.js';

const owner = { principal: { kind: 'owner' } };
const guest = { principal: { kind: 'guest' } };
const signal = new AbortController().signal;
const SYNTHETIC = 'sk-fixture-not-a-real-key';

function credentials(initial = []) {
  const values = new Map(initial);
  const calls = [];
  return {
    calls, values,
    async resolve(ref) { calls.push(['read', ref]); return { value: values.get(ref) }; },
    async set(ref, value) { calls.push(['write', ref]); values.set(ref, value); },
  };
}

function host(initial, collisions = [], initialCredentials = [[NATIVE_REF, SYNTHETIC]]) {
  const routes = new Map([['pixel-codex', { existing: true }], ...collisions.map(id => [id, { existing: true }])]);
  const events = new Map();
  const keyStore = credentials(initialCredentials);
  const cleanup = [];
  const raw = { ...initial };
  const fiber = { entry: { options: { id: 'pixel-codex-subscription' } } };
  let rpc;
  const input = {
    ...raw, recovery: { get: () => raw.recovery },
    streamIdleTimeoutMinutes: { get: () => raw.streamIdleTimeoutMinutes }, customModels: { get: () => raw.customModels }, hiddenModels: { get: () => raw.hiddenModels }, enabledModels: { get: () => raw.enabledModels }, enabledApiModels: { get: () => raw.enabledApiModels },
  };
  const ctx = {
    fiber, credentials: keyStore,
    get: () => undefined, logger: { warn: () => {} }, on: (name, fn) => events.set(name, fn),
    effect: fn => { cleanup.push(fn()); },
    settings: {
      configure: () => () => {},
      async update(id, patch) {
        assert.equal(id, 'pixel-codex-subscription');
        const next = events.get('internal/config')(fiber, () => ({ ...raw, ...patch }));
        Object.assign(raw, next);
        events.get('loader/volatile-update')();
      },
    },
    llm: {
      listProviders: () => [...routes.keys()].map(id => ({ id })),
      registerAdapter(ids, adapter) {
        let owned = [];
        const replace = next => {
          for (const id of next) assert.ok(!routes.has(id) || owned.includes(id), `collision ${id}`);
          for (const id of owned) routes.delete(id);
          for (const id of next) routes.set(id, adapter);
          owned = next;
        };
        replace(ids);
        return Object.assign(() => replace([]), { replace });
      },
    },
    inject(keys, fn) {
      assert.deepEqual(keys, ['connection', 'webServer']);
      fn({ connection: { register(_ctx, channel, handler) { assert.equal(channel, CHANNEL); rpc = handler; } } });
    },
  };
  apply(ctx, input);
  return { keyStore, routes, raw, invoke: async (command, peer = owner) => (await rpc('settings', command, signal, peer)).value,
    close: () => Promise.all(cleanup.map(fn => fn?.())) };
}

test('status hides every model until a credential exists without changing stored choices', async t => {
  const f = host({ enabledModels: ['gpt-6-luna'], enabledApiModels: ['kimi-k3.1-pro'] }, [], []);
  t.after(f.close);
  const result = await f.invoke({ action: 'status' });
  assert.equal(result.status.configured, false);
  assert.deepEqual(result.status.models, []);
  assert.deepEqual(f.raw.enabledModels, ['gpt-6-luna']);
  assert.deepEqual(f.raw.enabledApiModels, ['kimi-k3.1-pro']);
});

const defaultRecovery = { enabled: true, mode: 'conservative', maxRetries: 2, failover: true, threshold: 3, cooldownMinutes: 5 };
const customRecovery = { enabled: false, mode: 'aggressive', maxRetries: 3, failover: false, threshold: 5, cooldownMinutes: 30 };
const invalidRecovery = [
  undefined, null, [], {}, { enabled: true }, { ...defaultRecovery, extra: true },
  { ...defaultRecovery, enabled: 1 }, { ...defaultRecovery, failover: 'false' },
  { ...defaultRecovery, mode: 'auto' }, { ...defaultRecovery, maxRetries: '2' },
  { ...defaultRecovery, maxRetries: 4 }, { ...defaultRecovery, threshold: 4 },
  { ...defaultRecovery, cooldownMinutes: 15 },
];

test('recovery config uses one volatile object and immutable complete snapshots', () => {
  assert.deepEqual(normalizeConfig({}).recovery, defaultRecovery);
  assert.deepEqual(Config({}).recovery.get(), defaultRecovery);
  for (const recovery of [
    defaultRecovery, customRecovery,
    { ...defaultRecovery, mode: 'balanced', maxRetries: 1, threshold: 2, cooldownMinutes: 1 },
    { ...defaultRecovery, cooldownMinutes: 10 },
  ]) {
    const snapshot = validateRecovery(recovery);
    assert.notEqual(snapshot, recovery);
    assert.ok(Object.isFrozen(snapshot));
    assert.deepEqual(snapshot, recovery);
    assert.deepEqual(normalizeConfig(Config({ recovery: snapshot })).recovery, recovery);
  }
  for (const recovery of invalidRecovery) assert.throws(() => validateRecovery(recovery), { code: 'INVALID_RECOVERY' });
  assert.throws(() => normalizeConfig(Config({ recovery: { enabled: false } })));
});

test('recovery RPC rejects unauthorized or invalid replacements without writing', async t => {
  const h = host({});
  t.after(h.close);
  const action = 'setRecovery';
  assert.equal((await h.invoke({ action, recovery: customRecovery }, guest)).code, 'ACCESS_DENIED');
  for (const recovery of invalidRecovery) assert.equal((await h.invoke({ action, recovery })).code, 'INVALID_RECOVERY');
  assert.equal(h.raw.recovery, undefined);
  assert.deepEqual((await h.invoke({ action: 'status' })).status.recovery, defaultRecovery);
});

test('recovery RPC refreshes status in place and persists across reloads', async t => {
  const h = host({ streamIdleTimeoutMinutes: 20 });
  t.after(h.close);
  const routes = [...h.routes];
  assert.deepEqual((await h.invoke({ action: 'status' })).status.recovery, defaultRecovery);
  const result = await h.invoke({ action: 'setRecovery', recovery: customRecovery });
  assert.equal(result.ok, true);
  assert.deepEqual(result.status.recovery, customRecovery);
  assert.deepEqual(h.raw.recovery, customRecovery);
  assert.equal(result.status.streamIdleTimeoutMinutes, 20);
  for (const [id, adapter] of routes) assert.equal(h.routes.get(id), adapter);
  const again = host(JSON.parse(JSON.stringify(h.raw)));
  t.after(again.close);
  assert.deepEqual((await again.invoke({ action: 'status' })).status.recovery, customRecovery);
  assert.deepEqual((await again.invoke({ action: 'setRecovery', recovery: defaultRecovery })).status.recovery, defaultRecovery);
});

test('idle preference persists for owner only and refreshes both adapters in place', async t => {
  const h = host({ enabledModels: ['gpt-6.2-sol', 'gpt-6.2-astra', 'gpt-6.1-terra', 'gpt-6-luna'], enabledApiModels: ['kimi-k3.1-pro', 'deepseek-v4.1-flash-1017'] });
  t.after(h.close);
  const action = 'setStreamIdleTimeout';
  assert.equal((await h.invoke({action:'status'})).status.streamIdleTimeoutMinutes,10);
  assert.equal((await h.invoke({action, minutes:30},guest)).code,'ACCESS_DENIED');
  for (const minutes of ['10',0,11,null]) assert.equal((await h.invoke({action,minutes})).code,'INVALID_TIMEOUT');
  const routes = [...h.routes].filter(([id])=>id !== 'pixel-codex');
  assert.equal(routes.length,2);
  for (const minutes of [20,3,10]) {
    assert.equal((await h.invoke({action,minutes})).status.streamIdleTimeoutMinutes,minutes);
    assert.equal(h.raw.streamIdleTimeoutMinutes,minutes);
    for (const [id,adapter] of routes) {
      assert.equal(h.routes.get(id),adapter);
      assert.equal(adapter.config.profiles().get(id).streamIdleTimeoutMs,minutes*60000);
    }
  }
});

test('normalizes DSH Config without accepting arbitrary destinations or model IDs', () => {
  assert.equal(normalizeConfig(Config({})).baseURL, 'https://cn.ai-pixel.online/v1');
  assert.equal(normalizeConfig(Config({ proxyMode: 'environment' })).baseURL, 'https://api.ai-pixel.online/v1');
  for (const baseURL of ['https://cn.ai-pixel.online.evil.test/v1', 'https://cn.ai-pixel.online@evil.test/v1', 'https://cn.ai-pixel.online:8443/v1', 'https://cn.ai-pixel.online/v1?x=y', 'https://cn.ai-pixel.online/v1/messages', 'http://127.0.0.1:98/v1']) {
    assert.throws(() => normalizeConfig({ baseURL }));
  }
  assert.throws(() => normalizeConfig({ enabledModels: ['not-a-model'] }));
  assert.throws(() => normalizeConfig({ enabledApiModels: ['mismatch'] }));
});

test('fall back only to the explicit shared Pixel ref; new Key cannot change native route credential', async () => {
  const store = credentials([[NATIVE_REF, SYNTHETIC]]);
  const access = credentialAccess(store);
  assert.equal(await access.read(), SYNTHETIC);
  store.calls.length=0;
  assert.equal(access.validate('  sk-new-fixture  '),'sk-new-fixture');
  assert.deepEqual(store.calls,[]);
  assert.throws(()=>access.validate('not-a-key'),{code:'INVALID_KEY'});
  assert.deepEqual(store.calls,[]);
  await assert.rejects(() => access.write('nap-fixture'), { code: 'INVALID_KEY' });
  await access.write('  sk-new-fixture  ');
  assert.equal(store.values.get(NATIVE_REF), SYNTHETIC);
  assert.equal(store.values.get(PRIVATE_REF), 'sk-new-fixture');
  assert.equal(await access.read(), 'sk-new-fixture');
});

test('new key is saved only after a fresh authenticated directory succeeds', async () => {
  let stored='sk-old-fixture'; const calls=[];
  const directory={snapshot:'opaque-snapshot',at:1,candidates:[],offline:false};
  const handler=createRpcHandler({
    keys:{validate(raw){calls.push('validate');if(raw!=='sk-new-fixture')throw new ReadError('INVALID_KEY','请输入有效的 Pixel sk- 密钥。');return raw;},async write(key){calls.push('write');stored=key;}},
    management:{async verify(key){calls.push('verify');assert.equal(key,'sk-new-fixture');return directory;},accept(key,value){calls.push('accept');assert.equal(value,directory);}},
    async status(){calls.push('status');return {configured:true,models:[]};},onKeySaved(){calls.push('reset');},
  });
  const response=await handler('settings',{action:'setKey',key:'sk-new-fixture'},signal,owner);
  assert.equal(response.value.ok,true);
  assert.deepEqual(calls,['validate','verify','write','reset','accept','status']);
  assert.equal(stored,'sk-new-fixture');
  assert.deepEqual(response.value.directory,directory);
  assert.doesNotMatch(JSON.stringify(response),/sk-new-fixture/);
});

test('invalid key or rejected directory keeps previous credential and never echoes secrets',async()=>{
  let stored='sk-old-fixture'; const calls=[];
  const handler=createRpcHandler({
    keys:{validate(raw){if(raw==='sk-invalid')throw new ReadError('INVALID_KEY','请输入有效的 Pixel sk- 密钥。');return raw;},async write(key){calls.push('write');stored=key;}},
    management:{async verify(key){calls.push(key);throw new ReadError('AUTH','Pixel 拒绝当前 Key 访问该接口。');}},
  });
  const invalid=await handler('settings',{action:'setKey',key:'sk-invalid'},signal,owner);
  assert.equal(invalid.value.code,'INVALID_KEY');
  const rejected=await handler('settings',{action:'setKey',key:'sk-rejected'},signal,owner);
  assert.equal(rejected.value.code,'AUTH');
  assert.equal(stored,'sk-old-fixture');
  assert.deepEqual(calls,['sk-rejected']);
  assert.doesNotMatch(JSON.stringify([invalid,rejected]),/sk-(?:invalid|rejected)/);
  assert.equal((await handler('settings',{action:'setKey',key:'sk-rejected'},signal,guest)).value.code,'ACCESS_DENIED');
});

test('live registry hides all rows without orphaning prepared or historical calls, restores after reload', async t => {
  const row = {id:'example-llm', name:'Example', api:'openai-completions', contextWindow:32000, maxTokens:2048, vision:false, reasoning:false};
  const f = host({customModels:[row], enabledModels:['gpt-6-luna']});
  t.after(f.close);
  const provider = 'pixel-api';
  const adapter = f.routes.get(provider);
  const before = await adapter.prepareCall(provider,row.id);
  const initial = (await f.invoke({action:'status'})).status;
  const hide = await f.invoke({action:'manageModels',revision:initial.revision,op:'hide',ids:initial.models.map(m=>m.id)});
  assert.equal(hide.ok,true);
  assert.deepEqual(await adapter.listModels(provider),[]);
  assert.equal((await adapter.prepareCall(provider,row.id)).model.id,row.id);
  const edit = await f.invoke({action:'manageModels',revision:hide.status.revision,op:'edit',models:[{...row,maxTokens:128}]});
  assert.equal(edit.ok,true);
  assert.equal(before.model.defaultMaxTokens,2048);
  assert.equal((await adapter.prepareCall(provider,row.id)).model.defaultMaxTokens,128);
  const again = host(JSON.parse(JSON.stringify(f.raw))); t.after(again.close);
  const saved = (await again.invoke({action:'status'})).status;
  assert.equal(saved.models.some(m=>m.enabled),false);
  const show=await again.invoke({action:'manageModels',revision:saved.revision,op:'show',ids:[row.id,'gpt-6-luna']});
  assert.equal(show.ok,true);
  assert.deepEqual((await again.routes.get(provider).listModels(provider)).map(m=>m.id),[row.id]);
  assert.deepEqual((await again.routes.get('pixel-codex-subscription').listModels('pixel-codex-subscription')).map(m=>m.id),['gpt-6-luna']);
});

test('independent routes, empty API can re-enable, native Pixel never changes', async () => {
  const fixture = host({ enabledModels: ['gpt-6.2-sol', 'gpt-6.2-astra', 'gpt-6.1-terra', 'gpt-6-luna'], enabledApiModels: ['kimi-k3.1-pro', 'deepseek-v4.1-flash-1017'] });
  try {
    const codex = fixture.routes.get('pixel-codex-subscription');
    const native = fixture.routes.get('pixel-codex');
    const api = fixture.routes.get('pixel-api');
    assert.equal((await codex.listModels('pixel-codex-subscription')).length, 4);
    assert.equal((await api.listModels('pixel-api')).length, 2);
    assert.equal((await fixture.invoke({ action: 'setModels', group: 'codex', enabled: [] })).ok, true);
    const empty = await fixture.invoke({ action: 'setModels', group: 'api', enabled: [] });
    assert.equal(empty.status.groups.api.registered, false);
    assert.equal(empty.status.groups.api.canConfigure, true);
    assert.equal(fixture.routes.has('pixel-api'), false);
    const selected = await fixture.invoke({ action: 'setModels', group: 'api', enabled: ['kimi-k3.1-pro'] });
    assert.equal(selected.status.groups.api.registered, true);
    assert.deepEqual((await api.listModels('pixel-api')).map(model => model.id), ['kimi-k3.1-pro']);
    assert.equal(fixture.routes.get('pixel-codex'), native);
    assert.equal(fixture.routes.get('pixel-codex-subscription'), undefined);
    assert.equal(JSON.stringify(selected).includes(SYNTHETIC), false);
  } finally { await fixture.close(); }
});

test('a foreign pixel-api route does not prevent or shadow Codex registration', async () => {
  const fixture = host({ enabledModels: ['gpt-6-luna'] }, ['pixel-api']);
  try {
    const result = await fixture.invoke({ action: 'status' });
    assert.equal(result.status.groups.api.canConfigure, false);
    assert.equal(result.status.groups.codex.registered, true);
    assert.equal((await fixture.invoke({ action: 'setModels', group: 'api', enabled: [] })).code, 'ROUTE_IN_USE');
    assert.equal(fixture.routes.get('pixel-api').existing, true);
  } finally { await fixture.close(); }
});

test('model list distinguishes visibility and advertised protocol; balance fails closed', () => {
  const result = new Map(describeAvailability({ data: [
    { id: 'gpt-6.2-sol' },
    { id: 'kimi-k3.1-pro', supported_endpoint_types: ['openai'] },
    { id: 'deepseek-v4.1-flash-1017', supported_endpoint_types: ['openai'] },
  ] }).map(row => [row.id, row.code]));
  assert.equal(result.get('gpt-6.2-sol'), 'LISTED');
  assert.equal(result.get('kimi-k3.1-pro'), 'ACCESSIBLE');
  assert.equal(result.get('deepseek-v4.1-flash-1017'), 'PROTOCOL_NOT_LISTED');
  assert.equal(result.get('gpt-6.1-terra'), 'NOT_LISTED');
  assert.deepEqual(describeBalance({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '0.00' }] }), { amount: 0, currency: 'CNY', scope: 'wallet' });
  assert.throws(() => describeBalance({ is_available: false }), { code: 'BALANCE_UNAVAILABLE' });
  assert.throws(() => describeBalance({ is_available: true, balance_infos: [{ currency: 'CNY', total_balance: '' }] }), { code: 'BALANCE_UNAVAILABLE' });
});

test('read-only API uses Bearer GET, rejects redirects and isolates cache by Key', async () => {
  const calls = [];
  const reads = createReadOnlyService({ baseURL: 'https://cn.ai-pixel.online/v1', fetch: async (url, init) => {
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'error');
    assert.ok(init.headers.authorization.startsWith('Bearer sk-'));
    calls.push(url);
    if (url.endsWith('/models')) return Response.json({ data: [] });
    return new Response(`error: ${SYNTHETIC}`, { status: 401 });
  } });
  await reads.checkModels(SYNTHETIC, 'a', signal);
  await reads.checkModels(SYNTHETIC, 'a', signal);
  await reads.checkModels('sk-other-fixture', 'b', signal);
  await assert.rejects(() => reads.balance(SYNTHETIC, signal), error => error.code === 'AUTH' && !error.message.includes(SYNTHETIC));
  assert.deepEqual(calls, ['https://cn.ai-pixel.online/v1/models', 'https://cn.ai-pixel.online/v1/models', 'https://cn.ai-pixel.online/v1/user/balance']);
});
