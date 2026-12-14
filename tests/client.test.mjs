import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import React from 'react';
import { act, create } from 'react-test-renderer';

const clientURL = new URL('../lib/client.js', import.meta.url);
const groups = {
  codex: { provider: 'pixel-codex-subscription', registered: true, canConfigure: true },
  api: { provider: 'pixel-api', registered: true, canConfigure: true },
};
const models = [
  { id: 'gpt-5', name: 'GPT-5', group: 'codex', api: 'openai-responses', enabled: true, contextWindow: 400000, maxTokens: 128000 },
  { id: 'gpt-5-mini', name: 'GPT-5 mini', group: 'codex', api: 'openai-responses', enabled: false, contextWindow: 400000, maxTokens: 128000 },
  { id: 'claude', name: 'Claude', group: 'api', api: 'anthropic-messages', enabled: true, contextWindow: 200000, maxTokens: 64000 },
];

function loadClient(respond, browser = {}) {
  let plugin;
  let slot;
  const style = { dataset: {}, remove() { style.removed = true; } };
  const disposers = [];
  const calls = [];
  const rpc = {
    call(channel, endpoint, command) {
      calls.push([channel, endpoint, { ...command, ...Array.isArray(command.enabled) && { enabled: Array.from(command.enabled) } }]);
      return Promise.resolve(respond(command)).then((value) => ({ ok: true, value }));
    },
  };
  runInNewContext(readFileSync(clientURL, 'utf8'), {
    setTimeout, clearTimeout,
    window: Object.assign(browser, { __ModuleLoader__: { load({ id, factory }) {
      assert.equal(id, 'dsh-pixel-codex-subscription');
      plugin = factory((name) => {
        assert.equal(name, 'react');
        return React;
      });
    } } }),
    document: { createElement: (tag) => { assert.equal(tag, 'style'); return style; }, head: { append() {} } },
  }, { filename: 'lib/client.js' });
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'connection']);
  plugin.apply({
    effect(callback) { disposers.push(callback()); },
    get(name) { assert.equal(name, 'connection'); return { rpc }; },
    slots: {
      inject(name, register) { assert.equal(name, 'settings.section'); register(); },
      register(options, Component) { slot = { options, Component }; },
    },
  });
  return { slot, calls, style, dispose() { for (const dispose of disposers) dispose(); } };
}

for (const walletFirst of [false, true]) {
  test(`wallet without selector: ${walletFirst ? 'wallet' : 'settings'} loads first, teardown and remount`, () => {
    const browser = Object.assign(new EventTarget(), { Event });
    let wallet, settings, stop, store;
    const subscriptions = new Set();
    const watch = name => { subscriptions.add(name); return () => subscriptions.delete(name); };
    browser.__ModuleLoader__ = { load: entry => { wallet = entry.factory(() => React); } };
    runInNewContext(readFileSync(new URL('../wallet/client.js', import.meta.url), 'utf8'), {
      window: browser, AbortController, AbortSignal, setTimeout, clearTimeout,
    });
    const start = () => wallet.apply({
      effect(fn) { stop = fn(); },
      remote: { $on: watch },
      get: name => name === 'connection' ? { generation: { subscribe: () => watch('connection') } }
        : { directoryFor: () => ({ store: {} }) },
      slots: { inject: (_, fn) => fn(), register(opts) { store = opts.inject('demo').store; } },
    });
    if (walletFirst) start();
    settings = loadClient(() => assert.fail('unexpected settings RPC'), browser);
    if (!walletFirst) start();
    assert.equal(browser.__pixelV1UI.getSnapshot().groupingReady, false);
    assert.equal(browser.__pixelV1UI.getSnapshot().walletReady, true);
    assert.equal(store.getSnapshot().active, true);
    assert.equal(subscriptions.size, 4);
    stop();
    assert.equal(store.getSnapshot().active, false);
    assert.equal(subscriptions.size, 0);
    assert.equal(browser.__pixelV1UI.getSnapshot().walletReady, false);
    start();
    assert.equal(store.getSnapshot().active, true);
    settings.dispose();
    assert.equal(store.getSnapshot().active, false);
    assert.equal(subscriptions.size, 0);
    stop();
  });
}

async function mount(t, respond) {
  const fixture = loadClient(respond);
  let page;
  await act(async () => { page = create(React.createElement(fixture.slot.Component, fixture.slot.options.inject())); });
  t.after(() => {
    act(() => page.unmount());
    fixture.dispose();
  });
  return { ...fixture, root: page.root, text: () => JSON.stringify(page.toJSON()) };
}

test('appearance: four combinations, no provider writes, reload, conflict and teardown', async () => {
  const browser = Object.assign(new EventTarget(), { Event, __pixelV1Selector: true, __pixelV1Wallet: true });
  const saved = new Map();
  browser.localStorage = { getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v) };
  const fixture = loadClient(() => status(), browser);
  let page;
  await act(async () => { page = create(React.createElement(fixture.slot.Component, fixture.slot.options.inject())); });
  const switches = () => page.root.findAllByProps({ role: 'switch' });
  const before = fixture.calls.length;
  const store = browser.__pixelV1UI;
  const stop = store.subscribe(() => { throw Error('one faulty subscriber'); });
  for (const pair of [[true,true],[false,true],[false,false],[true,false]]) {
    for (const [index, checked] of pair.entries()) {
      act(() => switches()[index].props.onChange({ currentTarget: { checked } }));
    }
    assert.deepEqual(switches().map(s => s.props.checked), pair);
    assert.deepEqual([store.getSnapshot().grouping,store.getSnapshot().wallet], pair);
  }
  stop();
  assert.equal(fixture.calls.length, before);
  assert.deepEqual([...saved], [['pixel.v1.grouping','1'],['pixel.v1.wallet','0']]);
  delete browser.__pixelV1Selector;
  act(() => { browser.dispatchEvent(new Event('pixel-v1-selector')); });
  assert.deepEqual(switches().map(s => s.props.disabled), [true, false]);
  assert.equal(store.getSnapshot().legacy, false);
  act(() => switches()[1].props.onChange({ currentTarget: { checked: true } }));
  assert.equal(store.getSnapshot().wallet, true);
  act(() => switches()[1].props.onChange({ currentTarget: { checked: false } }));
  delete browser.__pixelV1Wallet;
  act(() => { browser.dispatchEvent(new Event('pixel-v1-wallet')); });
  assert.ok(switches().every(s => s.props.disabled));
  assert.match(JSON.stringify(page.toJSON()), /停用旧插件/);
  browser.__pixelV1Selector = true;
  act(() => { browser.dispatchEvent(new Event('pixel-v1-selector')); });
  assert.deepEqual(switches().map(s => s.props.disabled), [false, true]);
  act(() => page.unmount()); fixture.dispose();
  assert.equal(browser.__pixelV1UI, undefined);
  browser.__pixelV1Selector = true;
  const next = loadClient(() => status(), browser);
  assert.equal(browser.__pixelV1UI.getSnapshot().wallet, false);
  next.dispose();
});

test('appearance: unavailable browser storage does not prevent settings activation', () => {
  const browser = { __pixelV1Selector: true, get localStorage() { throw Error('disabled'); } };
  const fixture = loadClient(() => status(), browser);
  assert.equal(browser.__pixelV1UI.getSnapshot().volatile, true);
  fixture.dispose();
});

const status = (configured = true, nextModels = models, nextGroups = groups) => ({
  ok: true, status: { configured, models: nextModels, groups: nextGroups },
});
const request = (command) => ['/pixel-codex-subscription', 'settings', command];

test('diagnostics show endpoint, exact matched room and copyable safe summary', async (t) => {
  const requestId = 'pixel-request-fixture';
  const { calls, root, text } = await mount(t, action => {
    switch (action.action) {
      case 'status': return { ok: true, status: { ...status().status, endpoint: { baseURL: 'https://cn.ai-pixel.online/v1', proxyMode: 'direct' } } };
      case 'diagnose': return { ok: true, diagnostic: { code: 'ECONNRESET' } };
      case 'latestRequest': return { ok: true, logTokenConfigured: true, attempt: { requestId, model: 'gpt-5', outcome: 'completed' } };
      case 'lookupRoom': return { ok: true, requestId, room: { state: 'confirmed', room: 'room-1326' } };
      default: assert.fail(action.action);
    }
  });
  assert.deepEqual(calls, [request({ action: 'status' })]);
  assert.match(text(), /https:\/\/cn\.ai-pixel\.online\/v1 · 强制直连/);
  assert.equal(button(root, '查询命中房间').props.disabled, true);
  await act(async () => { await button(root, '诊断连接').props.onClick(); });
  assert.match(text(), /连接被重置/);
  await act(async () => { await button(root, '读取最近请求').props.onClick(); });
  assert.equal(button(root, '查询命中房间').props.disabled, false);
  await act(async () => { await button(root, '查询命中房间').props.onClick(); });
  assert.deepEqual(calls.at(-1), request({ action: 'lookupRoom', requestId }));
  assert.match(text(), /命中房间：room-1326/);
  assert.match(root.findByType('textarea').props.value, /连接被重置[\s\S]*pixel-request-fixture[\s\S]*room-1326/);
});
test('proxy mode summaries distinguish system, direct and strict environment', async t => {
  for (const [proxyMode, label] of [['system', '跟随系统代理'], ['direct', '强制直连'], ['environment', '环境代理（严格）']]) {
    const { text } = await mount(t, action => action.action === 'status'
      ? { ok: true, status: { ...status().status, endpoint: { baseURL: 'https://cn.ai-pixel.online/v1', proxyMode } } }
      : assert.fail(action.action));
    assert.ok(text().includes(`https://cn.ai-pixel.online/v1 · ${label}`), proxyMode);
  }
});

const button = (root, label) => root.findByType('section').findAllByType('button').find((node) => node.children.includes(label));
const submit = (root) => root.findByType('form').props.onSubmit({ preventDefault() {} });

async function typeKey(root, value) {
  await act(async () => { root.findByProps({ type: 'password' }).props.onChange({ currentTarget: { value } }); });
}

test('the module registers one Pixel Settings section and reads only status on mount', async (t) => {
  const { calls, slot, style, text } = await mount(t, () => status());
  assert.equal(slot.options.name, 'settings.section');
  assert.equal(slot.options.id, 'pixel-codex-subscription');
  assert.equal(slot.options.label(), 'Pixel 配置');
  assert.deepEqual(calls, [request({ action: 'status' })]);
  assert.match(style.textContent, /--dsw-alias-/);
  assert.match(text(), /Codex 模型/);
  assert.match(text(), /API 模型/);
  assert.match(text(), /400,000/);
  assert.match(text(), /128,000/);
  assert.match(text(), /已配置/);
});

test('the labelled password field never prefills and only nonblank explicit submission can save', async (t) => {
  const { root, calls, text } = await mount(t, ({ action }) => {
    if (action === 'status') return { ...status(), key: 'unused-host-echo' };
    return status();
  });
  const password = root.findByProps({ type: 'password' });
  assert.equal(root.findAllByType('label').some((label) => label.props.htmlFor === password.props.id), true);
  assert.equal(password.props.value, '');
  await typeKey(root, '  ');
  await act(async () => { await submit(root); });
  assert.deepEqual(calls, [request({ action: 'status' })]);
  await typeKey(root, ' offline-placeholder ');
  assert.equal(calls.length, 1);
  await act(async () => { await submit(root); });
  assert.deepEqual(calls[1], request({ action: 'setKey', key: 'offline-placeholder' }));
  assert.equal(password.props.value, '');
  assert.doesNotMatch(text(), /offline-placeholder|unused-host-echo/);
});

test('a failed save keeps the password draft and never renders the host error message', async (t) => {
  const { root, text } = await mount(t, ({ action }) => action === 'status' ? status(false) : {
    ok: false, code: 'UNKNOWN', message: 'Unsafe echo of offline-placeholder',
  });
  await typeKey(root, 'offline-placeholder');
  await act(async () => { await submit(root); });
  assert.equal(root.findByProps({ type: 'password' }).props.value, 'offline-placeholder');
  assert.match(root.findByProps({ role: 'alert' }).children.join(''), /保存密钥失败/);
  assert.doesNotMatch(text(), /Unsafe echo/);
});

test('a model checkbox sends the group’s full selection and waits for confirmed status', async (t) => {
  let resolve;
  const { root, calls } = await mount(t, ({ action }) => action === 'status' ? status() : new Promise((done) => { resolve = done; }));
  const [first, second, api] = root.findAllByProps({ type: 'checkbox' });
  assert.equal(first.props.checked, true);
  assert.equal(second.props.checked, false);
  assert.equal(api.props.checked, true);
  act(() => { void second.props.onChange({ currentTarget: { checked: true } }); });
  assert.deepEqual(calls[1], request({ action: 'setModels', group: 'codex', enabled: ['gpt-5', 'gpt-5-mini'] }));
  assert.equal(second.props.checked, false);
  assert.equal(second.props.disabled, true);
  await act(async () => { resolve(status(true, models.map((model) => ({ ...model, enabled: true })))); });
  assert.equal(second.props.checked, true);
  assert.equal(api.props.checked, true);
});

test('unavailable groups expose their models but disable their checkboxes', async (t) => {
  const { root } = await mount(t, () => status(true, models, { ...groups, api: { ...groups.api, registered: false, canConfigure: false } }));
  const [, codex, api] = root.findAllByProps({ type: 'checkbox' });
  assert.equal(codex.props.disabled, false);
  assert.equal(api.props.disabled, true);
});

test('the last enabled Codex model stays selected', async (t) => {
  const { root, text } = await mount(t, () => status());
  const [codex, , api] = root.findAllByProps({ type: 'checkbox' });
  assert.equal(codex.props.disabled, true);
  assert.equal(api.props.disabled, false);
  assert.match(text(), /至少保留一个 Codex 模型/);
});

test('model checks and balance are manual read-only actions with distinct results', async (t) => {
  const { root, calls, text } = await mount(t, ({ action }) => {
    if (action === 'status') return status();
    if (action === 'checkModels') return { ok: true, checks: [{ id: 'gpt-5', group: 'codex', available: true, code: 'ACCESSIBLE' }, { id: 'claude', group: 'api', available: false, code: 'PROTOCOL_NOT_LISTED' }] };
    return { ok: true, balance: { amount: 0, currency: 'CNY', scope: 'wallet' } };
  });
  await act(async () => { await button(root, '检查模型').props.onClick(); });
  assert.match(text(), /可访问/);
  assert.match(text(), /当前接口未列出/);
  await act(async () => { await button(root, '查询余额').props.onClick(); });
  assert.match(text(), /钱包余额：0 CNY/);
  assert.deepEqual(calls, [request({ action: 'status' }), request({ action: 'checkModels' }), request({ action: 'balance' })]);
});

test('a missing balance is announced as unavailable and never presented as zero', async (t) => {
  const { root, text } = await mount(t, ({ action }) => action === 'status' ? status() : { ok: true, balance: { currency: 'CNY', scope: 'token' } });
  await act(async () => { await button(root, '查询余额').props.onClick(); });
  assert.match(text(), /未返回余额/);
  assert.doesNotMatch(text(), /0 CNY/);
});

test('a status request failure offers retry and keeps credential and lookup controls disabled', async (t) => {
  let attempts = 0;
  const { root, calls, text } = await mount(t, () => ++attempts === 1 ? Promise.reject(Error('offline')) : status());
  assert.equal(root.findByProps({ type: 'password' }).props.disabled, true);
  assert.equal(button(root, '检查模型').props.disabled, true);
  await act(async () => { await button(root, '重试读取').props.onClick(); });
  assert.match(text(), /已配置/);
  assert.deepEqual(calls, [request({ action: 'status' }), request({ action: 'status' })]);
});

const managed = (rows = models, revision = 'v1') => ({ ok: true, status: { ...status(true, rows).status, revision } });
const candidate = { id: 'nova', name: 'Nova', apis: ['openai-completions'], contextWindow: 8192, maxTokens: 512, vision: true, reasoning: false };
const manual = { id: 'manual', name: 'Manual', apis: [], vision: false, reasoning: false };
const directory = { ok: true, snapshot: 'directory-1', at: 1700000000000, candidates: [candidate, manual] };
const click = (root, name) => act(async () => {
  const control = button(root, name);
  assert.ok(control && !control.props.disabled, `expected enabled ${name}`);
  await control.props.onClick();
});
const field = (root, label) => root.findByProps({ 'aria-label': label });
const change = (root, label, value) => act(async () => {
  field(root, label).props.onChange({ currentTarget: { value, checked: value } });
});
const payload = calls => structuredClone(calls.at(-1)[2]);

test('built-in effort editor adds and removes levels, saves off alone or empty and resets by revision', async t => {
  const builtin = { ...models[0], efforts: ['low', 'high'], availableEfforts: ['off', 'low', 'medium', 'high'], verifiedEfforts: true, customEfforts: false };
  const unsupported = { ...models[2], efforts: [], availableEfforts: [] };
  let revision = 1;
  const { root, calls, text } = await mount(t, ({ action, efforts }) => {
    if (action === 'status') return managed([builtin, unsupported]);
    return managed([{ ...builtin, efforts: efforts ?? builtin.efforts, customEfforts: efforts !== null }, unsupported], `v${++revision}`);
  });
  assert.match(text(), /思考档位（默认）low、high/);
  assert.match(text(), /不支持设置思考档位/);
  const expected = (revision, efforts) => ({ action: 'manageModels', revision, op: 'efforts', ids: [builtin.id], efforts });
  await click(root, '思考档位');
  assert.equal(button(root, '保存档位').props.disabled, true);
  assert.equal(field(root, '思考档位 low').props.checked, true);
  await change(root, '思考档位 low', false);
  await change(root, '思考档位 medium', true);
  await click(root, '保存档位');
  assert.deepEqual(payload(calls), expected('v1', ['medium', 'high']));
  assert.match(text(), /思考档位（自定义）medium、high/);
  await click(root, '思考档位');
  await click(root, '清空');
  await change(root, '思考档位 off', true);
  await click(root, '保存档位');
  assert.deepEqual(payload(calls), expected('v2', ['off']));
  await click(root, '思考档位');
  await click(root, '清空');
  await click(root, '保存档位');
  assert.deepEqual(payload(calls), expected('v3', []));
  assert.match(text(), /思考档位（自定义）不指定/);
  await click(root, '思考档位');
  await click(root, '恢复默认');
  assert.deepEqual(payload(calls), expected('v4', null));
  assert.match(text(), /思考档位（默认）low、high/);
});

test('hidden custom model warns about unverified levels and keeps the draft after a stale save', async t => {
  const model = { ...models[1], custom: true, efforts: ['low'], availableEfforts: ['low', 'high'], verifiedEfforts: false };
  let revision = 0;
  const { root, calls, text } = await mount(t, ({ action }) => action === 'status' ? managed([model], `v${++revision}`) : { ok: false, code: 'STALE_CONFIG' });
  await click(root, '思考档位');
  assert.match(text(), /档位尚未验证/);
  await change(root, '思考档位 high', true);
  await click(root, '保存档位');
  await click(root, '重新读取配置');
  assert.equal(field(root, '思考档位 high').props.checked, true);
  await click(root, '保存档位');
  assert.deepEqual(payload(calls), { action: 'manageModels', op: 'efforts', ids: [model.id], revision: 'v2', efforts: ['low', 'high'] });
  await click(root, '取消');
  assert.equal(calls.length, 4);
  assert.match(text(), /思考档位（默认）low · 未验证/);
});

test('first key verifies before save and offers built-in IDs only for explicit addition', async t => {
  let finish, saving;
  const initial = managed([]);
  initial.status.configured = false;
  const {root, calls, text} = await mount(t, ({action}) => {
    if (action === 'setKey') return new Promise(resolve => { finish = resolve; });
    if (action === 'manageModels') return managed([models[0]], 'v2');
    return finish ? managed([]) : initial;
  });
  assert.doesNotMatch(text(), /模型选项|检查模型|搜索模型|全选当前结果|GPT-5|获取最新模型/);
  await typeKey(root, 'fixture-key');
  act(() => { saving = submit(root); });
  assert.match(text(), /正在验证密钥/);
  assert.equal(button(root, '验证中…').props.disabled, true);
  await act(async () => {
    finish({ok:true,status:{...initial.status,configured:true},directory:{snapshot:'first', at:directory.at, offline:false,
      candidates:[{...candidate, id:'gpt-5', name:'GPT-5', apis:['openai-responses']}]}});
    await saving;
  });
  assert.match(text(), /GPT-5 · 待添加/);
  assert.doesNotMatch(text(), /fixture-key/);
  assert.deepEqual(calls.map(c => c[2].action), ['status','setKey']);
  await click(root, '添加');
  await click(root, '确认添加');
  assert.equal(payload(calls).snapshot, 'first');
  assert.equal(payload(calls).models[0].id, 'gpt-5');
});

test('empty verified directory replaces old candidates but keeps manual refresh', async t => {
  const {root,text} = await mount(t, ({action}) => action === 'setKey'
    ? {ok:true,directory:{snapshot:'empty',at:directory.at,offline:false,candidates:[]}}
    : action === 'discoverModels' ? directory : managed([]));
  await click(root,'获取最新模型');
  assert.match(text(), /Nova/);
  await typeKey(root,'replacement');
  await act(async () => { await submit(root); });
  assert.match(text(), /待添加 0 个/);
  assert.doesNotMatch(text(), /Nova|全选当前结果|搜索模型/);
  assert.equal(button(root,'获取最新模型').props.disabled,false);
});

test('rejected replacement keeps previous catalog and selection without echoing host errors', async t => {
  const {root,text,calls} = await mount(t, ({action}) => action === 'setKey'
    ? {ok:false,code:'AUTH',message:'raw-host-error',directory:{candidates:[]}}
    : action === 'discoverModels' ? directory : managed([]));
  await click(root,'获取最新模型');
  await change(root,'选择 nova',true);
  await typeKey(root,'replacement');
  await act(async () => { await submit(root); });
  assert.equal(field(root,'选择 nova').props.checked,true);
  assert.doesNotMatch(text(), /raw-host-error/);
  assert.doesNotMatch(root.findByProps({role:'alert'}).children.join(''), /replacement/);
  assert.equal(payload(calls).action,'setKey');
});

test('directory validation failures explain recovery and keep the password draft', async t => {
  const {root}=await mount(t,({action})=>action==='setKey'
    ? {ok:false,code:'NETWORK',message:'secret upstream details'} : status(false,[]));
  await typeKey(root,'sk-fixture-retry');
  await act(async()=>{await submit(root);});
  assert.match(root.findByProps({role:'alert'}).children.join(''),/连接 Pixel 模型目录失败/);
  assert.equal(root.findByProps({type:'password'}).props.value,'sk-fixture-retry');
  assert.doesNotMatch(root.findByProps({role:'alert'}).children.join(''),/secret upstream details|sk-fixture-retry/);
});

test('legacy empty status offers neither model selection nor checks', async t => {
  const {text} = await mount(t, () => status(false, []));
  assert.doesNotMatch(text(), /模型选项|检查模型/);
});
const probeStatus = () => ({ ok: true, status: { ...managed().status, endpoint: { baseURL: 'https://cn.ai-pixel.online/v1' } } });
const toggleProbe = (root, open) => act(async () => { field(root, '深度连接测试').props.onToggle({ currentTarget: { open } }); });
const preview = { ok: true, model: 'gpt-5-mini', route: 'cn', ticket: 'hidden-ticket' };
const running = { model: preview.model, route: 'cn', state: 'running', runId: 'test-run', sent: 1, handshake: 'open', handshakeMs: 45, rows: [] };
test('handshake button only checks upgrade and safe aggregate labels render', async t => {
  const stability = {total:3,success:2,p50Ms:50,p95Ms:200,maxIdleMs:700,recommendedMinutes:20,longCachePercent:0,longCacheSamples:1,
    models:[{name:'gpt-5',total:3,success:2}],efforts:[{name:'high',total:1,success:1}],rooms:[{name:'room-5',total:1,success:1}]};
  const {root,calls,text}=await mount(t,({action})=>action==='status'?probeStatus():action==='diagnoseHandshake'?
    {ok:true,result:{route:'cn',handshake:'failed',reason:'UPGRADE',httpStatus:400,handshakeMs:41,raw:'sk-test'}}:{ok:true,stability});
  await click(root,'仅测试 WebSocket 握手');
  assert.match(text(),/握手失败.*41 毫秒.*HTTP 400.*协议升级失败/); assert.doesNotMatch(text(),/sk-test/);
  await click(root,'读取最近请求');
  assert.match(text(),/日常稳定性.*66.7%.*P50.*P95.*长输入缓存占比.*0%.*GPT-5.*high.*room-5.*20 分钟/);
  assert.deepEqual(calls.map(c=>c[2].action),['status','diagnoseHandshake','latestRequest']);
});
test('ordinary SSE metrics preserve zeroes, omit missing data and never start a probe', async t => {
  const history = [{ transport: 'sse', connectionReuse: 'first', firstTextMs: 34, inputTokens: 120, cachedTokens: 0 },
    { connectionReuse: 'reused' }, { connectionReuse: 'unknown' }, { transport: 'unsafe', connectionReuse: 'unsafe', cachedTokens: -1 }];
  const metrics = { samples: 4, known: 2, reused: 1, cacheSamples: 1, cachePercent: 0 };
  const { root, calls, text } = await mount(t, ({ action }) => action === 'status' ? probeStatus() : { ok: true, history, metrics });
  await click(root, '读取最近请求');
  assert.match(text(), /SSE.*首次连接.*首字.*34 毫秒.*输入 120.*缓存 0.*复用连接.*复用未知/);
  assert.match(text(), /4 次.*复用 1\/2.*缓存.*0%.*1 次/);
  assert.doesNotMatch(text(), /unsafe|缓存 -1/);
  assert.deepEqual(calls.map(c => c[2].action), ['status', 'latestRequest']);
});
test('probe preview, explicit single start, close, restore, cancel and stop polling independently', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let run = null, resolve;
  const { root, calls, text } = await mount(t, ({ action }) => {
    if (action === 'status') return probeStatus();
    if (action === 'diagnose') return new Promise(done => { resolve = done; });
    if (action === 'prepareTransportProbe') return preview;
    if (action === 'startTransportProbe') run = running;
    if (action === 'cancelTransportProbe') run = { ...run, state: 'cancelled' };
    return { ok: true, run };
  });
  assert.equal(calls.length, 1);
  await toggleProbe(root, true);
  assert.deepEqual(payload(calls), { action: 'transportProbeStatus' });
  await click(root, '预览测试');
  assert.deepEqual(payload(calls), { action: 'prepareTransportProbe' });
  assert.match(text(), /测试目标：gpt-5-mini · 国内入口/);
  assert.doesNotMatch(text(), /hidden-ticket/);
  await click(root, '取消预览');
  assert.equal(calls.length, 3);
  await click(root, '预览测试');
  await act(async () => { button(root, '诊断连接').props.onClick(); });
  const start = button(root, '确认付费测试');
  assert.equal(start.props.disabled, false);
  await act(async () => { await Promise.all([start.props.onClick(), start.props.onClick()]); });
  assert.deepEqual(payload(calls), { action: 'startTransportProbe', ticket: preview.ticket, confirmed: true });
  await act(async () => { resolve({ ok: true, diagnostic: {} }); });
  assert.equal(button(root, '诊断连接').props.disabled, false);
  await act(async () => t.mock.timers.tick(5000));
  assert.deepEqual(payload(calls), { action: 'transportProbeStatus' });
  const count = calls.length;
  await toggleProbe(root, false);
  await act(async () => t.mock.timers.tick(5000));
  assert.equal(calls.length, count);
  await toggleProbe(root, true);
  assert.match(text(), /握手.*45 毫秒/);
  await click(root, '取消测试');
  assert.deepEqual(payload(calls), { action: 'cancelTransportProbe', runId: running.runId });
  await act(async () => t.mock.timers.tick(5000));
  assert.equal(calls.length, count + 2);
  assert.equal(calls.filter(c => c[2].action === 'startTransportProbe').length, 1);
});
test('cancellation supersedes a slow poll and a stale reply cannot restart polling', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let finish, reads = 0;
  const { root, calls } = await mount(t, ({ action }) => {
    if (action === 'status') return probeStatus();
    if (action === 'cancelTransportProbe') return { ok: true, run: { ...running, state: 'cancelled' } };
    if (++reads === 1) return { ok: true, run: running };
    return new Promise(done => { finish = done; });
  });
  await toggleProbe(root, true);
  await act(async () => { t.mock.timers.tick(5000); });
  assert.equal(reads, 2);
  await click(root, '取消测试');
  await act(async () => { finish({ ok: true, run: running }); });
  await act(async () => { t.mock.timers.tick(5000); });
  assert.equal(reads, 2);
  assert.deepEqual(payload(calls), { action: 'cancelTransportProbe', runId: running.runId });
  assert.ok(button(root, '预览测试'));
});
test('probe groups weight valid successful usage and compare only confirmed rooms within each transport', async t => {
  const row = { transport: 'sse', ok: true, inputTokens: 100, cachedTokens: 100, room: 'room-2' };
  const run = { ...running, state: 'done', sent: 5, rows: [row, { ...row, inputTokens: 300, cachedTokens: 0 },
    { ...row, ok: false, room: 'room-3' }, { ...row, transport: 'ws' }, { transport: 'ws', ok: true }] };
  const base = probeStatus(); base.status.endpoint.proxyMode = 'environment';
  const { root, text } = await mount(t, ({ action }) => action === 'status' ? base : { ok: true, run });
  await toggleProbe(root, true);
  const panel = field(root, '深度连接测试').findAllByType('p').map(n => n.children.join('')).join(' ');
  assert.match(panel, /环境代理.*6 次.*64.*计费/);
  assert.match(panel, /SSE.*25%.*房间一致.*WebSocket.*100%.*房间样本不足/);
  assert.doesNotMatch(text(), /房间不一致/);
});
test('unknown paid outcome permits only a status query, never repeats start or echoes raw fields', async t => {
  let run = null;
  const { root, calls, text } = await mount(t, ({ action }) => {
    if (action === 'status') return probeStatus();
    if (action === 'prepareTransportProbe') return preview;
    if (action === 'startTransportProbe') throw new Error('unsafe');
    return { ok: true, run };
  });
  await toggleProbe(root, true);
  await click(root, '预览测试'); await click(root, '确认付费测试');
  assert.ok(!button(root, '预览测试') && !button(root, '确认付费测试'));
  run = { ...running, state: 'done', decision: 'defer', reason: 'unsafe value', rows: [
    { transport: 'ws', ok: true, firstTextMs: 80, room: 'room-123' }, { transport: 'sse', ok: false, error: 'unsafe value', room: 'unsafe' }] };
  await click(root, '查询测试状态');
  assert.deepEqual(payload(calls), { action: 'transportProbeStatus' });
  assert.match(text(), /WebSocket.*80 毫秒.*room-123.*SSE.*失败.*暂缓/);
  assert.doesNotMatch(text(), /unsafe|hidden-ticket|test-run/);
});

test('recovery sends complete typed settings and only reflects confirmed saves', async t => {
  let resolve;
  const { root, calls, text } = await mount(t, ({ action }) => action === 'status' ? managed() : new Promise(done => { resolve = done; }));
  const defaults = { enabled: true, mode: 'conservative', maxRetries: 2, failover: true, threshold: 3, cooldownMinutes: 5 };
  const confirm = recovery => act(async () => resolve({ ok: true, status: { ...managed().status, recovery } }));
  const mode = field(root, '重试模式');
  assert.equal(mode.props.value, 'conservative');
  for (const label of ['重复计费', 'Retry-After', '输出后不再重试', '环境代理']) assert.ok(text().includes(label), label);
  await change(root, '最多重试', '4');
  assert.equal(calls.length, 1);
  let recovery = defaults;
  for (const [label, key, value] of [['重试模式', 'mode', 'balanced'], ['最多重试', 'maxRetries', 3], ['连续失败阈值', 'threshold', 5], ['冷却时间', 'cooldownMinutes', 30], ['自动切换线路', 'failover', false], ['自动恢复', 'enabled', false]]) {
    await change(root, label, typeof value === 'number' ? String(value) : value);
    recovery = { ...recovery, [key]: value };
    assert.deepEqual(payload(calls), { action: 'setRecovery', recovery });
    assert.equal(field(root, '自动恢复').props.disabled, true);
    await confirm(recovery);
    if (key === 'failover') assert.equal(field(root, '冷却时间').props.disabled, true);
  }
  assert.equal(mode.props.disabled, true);
  await change(root, '自动恢复', true);
  await confirm({ enabled: true });
  assert.equal(field(root, '自动恢复').props.checked, false);
  assert.match(root.findByProps({ role: 'alert' }).children.join(''), /自动恢复/);
});

test('history and latest summary distinguish physical attempts without echoing arbitrary fields', async t => {
  const attempt = { route: 'api', retryIndex: 2, switched: true, switchReason: 'CONNECT', outcome: 'ok' };
  const history = [attempt, { route: 'cn', retryIndex: 0, routeFailures: 3, cooldownUntil: 1700000000000 },
    { route: 'unsafe value', switchReason: 'unsafe value', switched: true, retryIndex: -1 }];
  const { root, text } = await mount(t, ({ action }) => action === 'latestRequest' ? { ok: true, attempt, history }
    : { ok: true, status: { ...managed().status, endpoint: { baseURL: 'https://cn.ai-pixel.online/v1' } } });
  await click(root, '读取最近请求');
  const rows = field(root, '请求历史').findAllByType('details');
  assert.match(rows[0].findByType('summary').children.join(''), /国际.*第 2 次重试.*切换.*连接失败/);
  assert.match(rows[1].findByType('summary').children.join(''), /国内.*首次/);
  assert.match(rows[1].findByType('p').children.join(''), /线路连续失败 3 次.*冷却至.*2023/);
  assert.match(field(root, '诊断摘要').props.value, /国际.*第 2 次重试.*连接失败/);
  assert.doesNotMatch(text(), /unsafe value|第 -1 次/);
});

test('stream idle timeout uses numeric presets and only displays confirmed changes', async t => {
  let resolve;
  const { root, calls, text } = await mount(t, ({ action }) => action === 'status' ? managed() : new Promise(done => { resolve = done; }));
  const select = field(root, '流式空闲超时');
  assert.match(text(), /连接与稳定性/);
  assert.deepEqual(select.findAllByType('option').map(option => Number(option.props.value)), [2, 3, 5, 10, 20, 30]);
  assert.equal(Number(select.props.value), 10);
  await change(root, '流式空闲超时', '4');
  assert.equal(calls.length, 1);
  await change(root, '流式空闲超时', '20');
  assert.deepEqual(payload(calls), { action: 'setStreamIdleTimeout', minutes: 20 });
  assert.equal(select.props.disabled, true);
  assert.equal(Number(select.props.value), 10);
  await act(async () => resolve({ ok: true, status: { ...managed().status, streamIdleTimeoutMinutes: 20 } }));
  assert.equal(Number(select.props.value), 20);
  await change(root, '流式空闲超时', '2');
  await act(async () => resolve({ ok: false, message: 'unsafe echo' }));
  assert.equal(Number(select.props.value), 20);
  assert.match(root.findByProps({ role: 'alert' }).children.join(''), /超时/);
  assert.doesNotMatch(text(), /unsafe echo/);
  await change(root, '流式空闲超时', '5');
  await act(async () => resolve(managed()));
  assert.equal(Number(select.props.value), 20, 'missing timeout is not a confirmed change');
});

test('gateway diagnostics show both routes and copy only a validated CDN reference', async t => {
  const attempt={status:502,route:'cn',outcome:'failed',retryIndex:0,gatewayId:'abcdef1234567890123',message:'private-html'};
  const {root,text}=await mount(t,({action})=>action==='latestRequest'?{ok:true,attempt,history:[attempt],routes:[{route:'cn',routeFailures:2}]}:{ok:true,status:{...managed().status,endpoint:{baseURL:'https://cn.ai-pixel.online/v1'}}});
  await click(root,'读取最近请求');
  assert.match(text(),/国内入口 连续故障 2 次.*国际入口 无记录/);
  assert.match(field(root,'诊断摘要').props.value,/HTTP 502.*CDN 请求 ID abcdef1234567890123/);
  assert.doesNotMatch(text(),/private-html/);
});
test('history shows at most 20 expandable safe snapshots, room and copy stay on latest', async t => {
  const attempt = { at: 1700000000000, model: 'gpt-5', outcome: 'failed', phase: 'streaming', failure: 'IDLE_TIMEOUT',
    durationMs: 603000, headersMs: 100, firstEventMs: 3000, lastEventAgoMs: 600000, eventCount: 4, consecutiveFailures: 2,
    requestId: 'request-latest', message: 'unsafe echo', prompt: 'private text', pixelCode: 'nap_hidden' };
  const history = [attempt, { at: attempt.at - 1000, model: 'old-model', outcome: 'ok', requestId: 'request-older', eventCount: 0 },
    { model: 'sk-hidden', code: 'nap_hidden', requestId: 'sk-secret', outcome: 'cancelled' },
    ...Array.from({ length: 18 }, (_, i) => ({ model: `snapshot-${i}`, outcome: 'running', phase: 'waiting' }))];
  const { root, calls, text } = await mount(t, ({ action }) => {
    if (action === 'latestRequest') return { ok: true, attempt, history, logTokenConfigured: true };
    if (action === 'lookupRoom') return { ok: true, requestId: attempt.requestId, room: { state: 'confirmed', room: 'room-123' } };
    return { ok: true, status: { ...managed().status, endpoint: { baseURL: 'https://cn.ai-pixel.online/v1' } } };
  });
  await click(root, '读取最近请求');
  const rows = field(root, '请求历史').findAllByType('details');
  assert.equal(rows.length, 20);
  assert.match(rows[0].findByType('summary').children.join(''), /2023.*GPT-5.*失败/);
  assert.match(rows[1].findByType('summary').children.join(''), /old-model.*已完成/);
  assert.match(text(), /已取消.*进行中.*等待响应/);
  assert.doesNotMatch(text(), /unsafe echo|private text|nap_hidden|sk-hidden|sk-secret|snapshot-17/);
  await click(root, '查询命中房间');
  assert.deepEqual(payload(calls), { action: 'lookupRoom', requestId: attempt.requestId });
  const copy = field(root, '诊断摘要').props.value;
  assert.ok(copy.includes('gpt-5'));
  for (const piece of ['空闲超时', '接收中', '603', '100 毫秒', '3 秒', '600 秒', '4 个事件', '连续失败 2 次', 'room-123']) assert.ok(copy.includes(piece), piece);
  assert.doesNotMatch(copy, /request-older|old-model/);
  await act(async () => root.findAllByProps({ type: 'password' })[0].props.onChange({ currentTarget: { value: 'new-key' } }));
  await act(async () => { await submit(root); });
  assert.doesNotMatch(text(), /old-model|request-latest|room-123/);
});

const recommendation = {
  api: 'openai-completions', contextWindow: 32000, maxTokens: 4096, reasoning: true, vision: false,
  verified: true, limits: { contextWindow: 64000, maxTokens: 6000 }, detail: '参数已核对',
  sources: { api: '目录声明', contextWindow: '公开资料', maxTokens: '接口声明' },
};
const smart = { ...candidate, recommendation };
const priced = { ...smart, recommendation: { ...recommendation, contextWindow:500000,maxTokens:128000,limits:{contextWindow:500000,maxTokens:128000} } };
const prices = () => ({ok:true,updatedAt:Date.now(), stale:false,models:[{id:'nova',tiers:[{min:0,max:271999,input:8,output:40},{min:272000,max:null,input:16,output:60}]}]});
const pricingStatus = rows => ({ok:true,status:{...managed(rows).status,publicPricing:true}});
test('tier defaults stay within capability, full remains opt-in and stale is ignored', async t => {
  let stale=false;
  const {root,text}=await mount(t,({action})=>action==='pricing'?{...prices(),stale}:action==='discoverModels'?{...directory,candidates:[priced]}:pricingStatus());
  await click(root,'获取最新模型'); await click(root,'添加'); await click(root,'高级自定义');
  assert.equal(field(root,'上下文长度').props.value,'271999');
  assert.equal(field(root,'最大输出').props.value,'32768');
  assert.ok(text().includes('272,000') && text().includes('平台基础价'));
  await click(root,'充分发挥'); assert.equal(field(root,'上下文长度').props.value,'500000');
  stale=true; await click(root,'刷新价格'); assert.ok(text().includes('已过期'));
  assert.equal(button(root,'应用智能推荐'),undefined);
});
test('tier refresh never clobbers edits; applying and cancelling or renaming preserves saved values', async t=>{
  let resolve;
  const old={...candidate,api:'openai-completions',custom:true,enabled:true,group:'api',contextWindow:272000,maxTokens:128000};
  const {root,calls}=await mount(t,({action,force})=>action==='pricing'?force?new Promise(r=>{resolve=r;}):prices():pricingStatus([old]));
  await click(root,'编辑'); assert.equal(field(root,'最大输出').props.value,'128000');
  act(()=>{button(root,'刷新价格').props.onClick();}); await change(root,'最大输出','45000');
  await act(async()=>resolve(prices())); assert.equal(field(root,'最大输出').props.value,'45000');
  await click(root,'应用智能推荐'); assert.equal(field(root,'最大输出').props.value,'32768');
  await click(root,'取消'); assert.ok(!calls.some(c=>c[2].action==='manageModels'));
  await click(root,'编辑'); await change(root,'显示名称','Mine'); await click(root,'保存修改');
  const [saved]=payload(calls).models; assert.equal(saved.name,'Mine'); assert.equal(saved.maxTokens,128000); assert.equal(saved.contextWindow,272000);
});
test('tier edits require confirmation for directory estimates and preserve abilities', async t=>{
  const old={...candidate,api:recommendation.api,custom:true,enabled:true,group:'api',contextWindow:272000,maxTokens:128000,vision:true,reasoning:false};
  const estimate={...priced,recommendation:{...priced.recommendation,verified:false,limits:{}}};
  const {root}=await mount(t,({action})=>action==='pricing'?prices():action==='discoverModels'?{...directory,candidates:[estimate]}:pricingStatus([old]));
  await click(root,'获取最新模型'); await click(root,'编辑'); await click(root,'应用智能推荐');
  assert.ok(button(root,'保存修改').props.disabled);
  assert.ok(field(root,'确认使用估算值')); assert.equal(field(root,'支持图片').props.checked,true);
});
const savedSmart = { id: 'nova', name: 'Nova', api: 'openai-completions', contextWindow: 32000, maxTokens: 4096, reasoning: true, vision: false };

test('smart add summarizes sources without numeric inputs; advanced presets respect limits and payload stays strict', async t => {
  const { root, calls, text } = await mount(t, ({ action }) => action === 'discoverModels' ? { ...directory, candidates: [smart] } : managed());
  await click(root, '获取最新模型');
  await click(root, '添加');
  for (const label of ['智能推荐', '目录声明', '公开资料', '接口声明', '参数已核对']) assert.ok(text().includes(label));
  assert.equal(root.findAllByProps({ inputMode: 'numeric' }).length, 0);
  assert.equal(button(root, '确认添加').props.disabled, false);
  await click(root, '高级自定义');
  assert.equal(field(root, '最大输出预设').findByProps({ value: '8192' }).props.disabled, true);
  for (const value of ['256000', '272000', '500000']) {
    assert.equal(field(root, '上下文长度预设').findByProps({ value }).props.disabled, true);
  }
  await click(root, '充分发挥');
  assert.equal(field(root, '上下文长度').props.value, '64000');
  assert.equal(field(root, '最大输出').props.value, '6000');
  await change(root, '最大输出', '6001');
  assert.equal(button(root, '确认添加').props.disabled, true);
  await click(root, '智能推荐');
  await click(root, '确认添加');
  assert.deepEqual(payload(calls).models, [savedSmart]);
});

test('offline estimates need an explicit protocol and acknowledgement; batch only sends complete verified recommendations', async t => {
  const guess = { ...manual, recommendation: { ...recommendation, verified: false, api: '' } };
  const unverified = { ...smart, id: 'guess', recommendation: { ...recommendation, verified: false } };
  const partial = { ...smart, id: 'partial', recommendation: { ...recommendation, maxTokens: undefined } };
  const { root, calls, text } = await mount(t, ({ action }) => action === 'discoverModels'
    ? { ...directory, candidates: [smart, guess, unverified, partial], offline: true } : managed());
  await click(root, '获取最新模型');
  assert.ok(text().includes('离线缓存'));
  assert.doesNotMatch(text(), /当前 Key 未列出/);
  await change(root, '模型状态', 'pending');
  await change(root, '全选当前结果', true);
  await click(root, '批量添加');
  assert.deepEqual(payload(calls).models, [savedSmart]);
  await change(root, '搜索模型', 'manual');
  await click(root, '添加');
  assert.equal(field(root, '模型协议').props.value, '');
  assert.doesNotMatch(text(), /token 个 token/);
  assert.match(text(), /单次回复上限/);
  await change(root, '模型协议', 'anthropic-messages');
  assert.equal(button(root, '确认添加').props.disabled, true);
  await change(root, '确认使用估算值', true);
  await click(root, '确认添加');
  assert.deepEqual(payload(calls).models, [{ ...savedSmart, name: 'Manual', id: 'manual', api: 'anthropic-messages', reasoning: false }]);
});

test('refresh preserves an open add draft and requires acknowledgement if confidence drops', async t => {
  let rec = recommendation;
  const { root, calls } = await mount(t, ({ action }) => action === 'discoverModels'
    ? { ...directory, candidates: [{ ...smart, recommendation: rec }] } : managed());
  await click(root, '获取最新模型');
  await click(root, '添加');
  await click(root, '高级自定义');
  await change(root, '最大输出', '2500');
  rec = { ...recommendation, verified: false, maxTokens: 2000 };
  await click(root, '获取最新模型');
  assert.equal(field(root, '最大输出').props.value, '2500');
  assert.equal(button(root, '确认添加').props.disabled, true);
  await change(root, '确认使用估算值', true);
  await click(root, '确认添加');
  assert.equal(payload(calls).models[0].maxTokens, 2500);
});

test('manual edits respect saved limits, offer correction and only apply compatible recommendations after confirmation', async t => {
  const custom = { ...savedSmart, group: 'api', enabled: true, custom: true, limits: { contextWindow: 48000 }, limitHint: 2048 };
  let rec = { ...recommendation, api: 'openai-responses' };
  const { root, calls, text } = await mount(t, ({ action }) => action === 'status' ? managed([...models, custom]) : action === 'discoverModels'
    ? { ...directory, candidates: [{ ...smart, recommendation: rec }] } : { ok: false, code: 'LIMIT_EXCEEDED' });
  await click(root, '编辑');
  await click(root, '按提示修正最大输出');
  assert.equal(field(root, '最大输出').props.value, '2048');
  assert.equal(calls.length, 1);
  await change(root, '上下文长度', '48001');
  assert.equal(button(root, '保存修改').props.disabled, true);
  await change(root, '显示名称', 'Draft');
  await click(root, '获取最新模型');
  assert.equal(button(root, '应用最新推荐'), undefined);
  rec = { ...recommendation, maxTokens: 1024 };
  await click(root, '获取最新模型');
  assert.equal(button(root, '保存修改').props.disabled, false, 'fresh 64000 limit replaces saved 48000 limit');
  await click(root, '应用最新推荐');
  assert.equal(field(root, '上下文长度').props.value, '48001');
  await click(root, '确认应用推荐');
  assert.equal(field(root, '最大输出').props.value, '1024');
  assert.equal(calls.length, 3);
  await click(root, '保存修改');
  assert.deepEqual(payload(calls).models, [{ ...savedSmart, name: 'Draft', maxTokens: 1024 }]);
  assert.ok(text().includes('超过已知上限'));
});

test('discovery is explicit, filters combined results and forgets the directory on key replacement', async t => {
  const { root, calls, text } = await mount(t, ({ action }) => action === 'discoverModels' ? directory : managed());
  assert.deepEqual(calls, [request({ action: 'status' })]);
  assert.doesNotMatch(text(), /当前 Key 未列出/);
  await click(root, '获取最新模型');
  assert.deepEqual(payload(calls), { action: 'discoverModels' });
  assert.match(text(), /当前 Key 未列出/);
  assert.match(text(), /待添加 2/);
  await change(root, '模型状态', 'pending');
  await change(root, '筛选协议', 'openai-completions');
  assert.doesNotMatch(text(), /Manual|GPT-5/);
  assert.match(text(), /Nova/);
  await change(root, '搜索模型', 'NOVA');
  assert.match(text(), /Nova/);
  await change(root, '搜索模型', 'absent');
  assert.doesNotMatch(text(), /Nova/);
  await change(root, '搜索模型', '');
  await typeKey(root, 'new-key');
  await act(async () => { await submit(root); });
  assert.doesNotMatch(text(), /Nova|当前 Key 未列出/);
  assert.equal(calls.length, 3);
});

test('unknown protocol and limits require input; Messages clears reasoning, rejected add preserves draft', async t => {
  const { root, calls, text } = await mount(t, ({ action }) => action === 'status' ? managed() : action === 'discoverModels' ? directory : { ok: false, code: 'INVALID_MODEL', message: 'unsafe details' });
  await click(root, '获取最新模型');
  await change(root, '搜索模型', 'manual');
  await click(root, '添加');
  for (const name of ['模型协议', '上下文长度', '最大输出']) assert.equal(field(root, name).props.value, '');
  assert.equal(button(root, '确认添加').props.disabled, true);
  await change(root, '模型协议', 'openai-responses');
  await change(root, '支持推理', true);
  await change(root, '模型协议', 'anthropic-messages');
  await change(root, '上下文长度', '256');
  await change(root, '最大输出', '512');
  assert.equal(button(root, '确认添加').props.disabled, true);
  await change(root, '上下文长度', '10000001');
  assert.equal(button(root, '确认添加').props.disabled, true);
  await change(root, '上下文长度', '2000000');
  await change(root, '最大输出', '1000001');
  assert.equal(button(root, '确认添加').props.disabled, true);
  await change(root, '上下文长度', '256');
  await change(root, '最大输出', '64');
  await click(root, '确认添加');
  assert.deepEqual(payload(calls), { action: 'manageModels', revision: 'v1', op: 'add', snapshot: 'directory-1', models: [
    { id: 'manual', name: 'Manual', api: 'anthropic-messages', contextWindow: 256, maxTokens: 64, vision: false, reasoning: false },
  ] });
  assert.equal(field(root, '最大输出').props.value, '64');
  assert.match(text(), /未保存/);
  assert.doesNotMatch(text(), /unsafe details/);
});

test('batch add skips ambiguous and incomplete rows; only saved custom entries can be edited', async t => {
  const saved = { id: 'nova', name: 'Nova', api: 'openai-completions', contextWindow: 8192, maxTokens: 512, vision: true, reasoning: false };
  const multiple = { ...candidate, id: 'multi', name: 'Multi', apis: ['openai-responses', 'anthropic-messages'] };
  const { root, calls, text } = await mount(t, ({ action }) => action === 'status' ? managed() : action === 'discoverModels'
    ? { ...directory, candidates: [...directory.candidates, multiple] } : managed([...models, { ...saved, custom: true, enabled: true, group: 'api' }], 'v2'));
  assert.equal(button(root, '编辑'), undefined);
  await click(root, '获取最新模型');
  await change(root, '模型状态', 'pending');
  await change(root, '全选当前结果', true);
  assert.match(text(), /需补充[^]*manual[^]*multi/);
  await click(root, '批量添加');
  assert.deepEqual(payload(calls), { action: 'manageModels', revision: 'v1', snapshot: 'directory-1', op: 'add', models: [saved] });
  await change(root, '模型状态', 'all');
  await click(root, '编辑');
  assert.equal(field(root, '模型协议').props.disabled, true);
  await change(root, '显示名称', 'Local');
  await click(root, '保存修改');
  assert.deepEqual(payload(calls), { action: 'manageModels', revision: 'v2', op: 'edit', models: [{ ...saved, name: 'Local' }] });
});

test('stale saves keep the draft; explicit retries use the new revision and directory snapshot', async t => {
  let revision = 0, snapshot = 0;
  const { root, calls } = await mount(t, ({ action }) => {
    if (action === 'status') return managed(models, `v${++revision}`);
    if (action === 'discoverModels') return { ...directory, snapshot: `s${++snapshot}` };
    return { ok: false, code: revision === 1 ? 'STALE_CONFIG' : 'STALE_DIRECTORY' };
  });
  await click(root, '获取最新模型');
  await click(root, '添加');
  await change(root, '显示名称', 'Draft');
  await click(root, '确认添加');
  await click(root, '重新读取配置');
  await click(root, '确认添加');
  assert.equal(payload(calls).revision, 'v2');
  assert.match(root.findByProps({ role: 'alert' }).children.join(''), /目录已过期/);
  await click(root, '获取最新模型');
  await click(root, '确认添加');
  assert.equal(payload(calls).snapshot, 's2');
  assert.equal(payload(calls).models[0].name, 'Draft');
  assert.equal(calls.length, 7);
});

test('failed discovery does not imply missing models; hide and restore use scoped IDs and confirmed revisions', async t => {
  const { root, calls, text } = await mount(t, ({ action, op }) => action === 'status' ? managed() : action === 'discoverModels'
    ? { ok: false, code: 'TIMEOUT' } : managed(models.map(row => ({ ...row, enabled: op === 'show' })), 'v2'));
  await click(root, '获取最新模型');
  assert.match(text(), /获取失败/);
  assert.doesNotMatch(text(), /当前 Key 未列出/);
  await change(root, '模型状态', 'visible');
  await change(root, '全选当前结果', true);
  await click(root, '批量隐藏');
  assert.deepEqual(payload(calls), { action: 'manageModels', revision: 'v1', op: 'hide', ids: ['gpt-5', 'claude'] });
  await change(root, '模型状态', 'hidden');
  await change(root, '全选当前结果', true);
  await click(root, '批量恢复');
  assert.deepEqual(payload(calls), { action: 'manageModels', revision: 'v2', op: 'show', ids: models.map(row => row.id) });
});
