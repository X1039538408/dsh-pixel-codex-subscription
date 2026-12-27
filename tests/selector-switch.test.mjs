import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../selector/client.js', import.meta.url), 'utf8');
const slot = 'conversation.input.model';
const raw = process.env.PIXEL_OFFICIAL_SELECTOR;
function fixture({ late = false, unknown = false, frozen = false } = {}) {
  const window = Object.assign(new EventTarget(), { Event });
  const announcements = [], cleanup = [], changes = new Set(), languages = new Set();
  const catalog = { current: null, failures: [], groups: ['pixel-api', 'pixel-codex'].map(id => ({
    id, name: id, models: [{ id: 'test', name: 'Test' }],
  })) };
  let subscribe, plugin, translationFails = false, entry, command, visible = !late;
  const dependencies = {
    '@deepseek-ai/cordis': { Service: class {} },
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
    react: {
      Component: class { constructor(props) { this.props = props; } },
      useSyncExternalStore(sub, read) { subscribe = sub; return read(); },
    },
  };
  window.__ModuleLoader__ = { load: spec => { plugin = spec.factory(id => dependencies[id] ?? {}); } };
  window.addEventListener('pixel-v1-selector', () => announcements.push(window.__pixelV1Selector));
  const locale = { register(ns) {
    assert.ok(!languages.has(ns)); languages.add(ns); return () => languages.delete(ns);
  }, bind: () => key => {
    if (translationFails && key.startsWith('pixel.source.')) throw Error('Translation failed');
    return key;
  } };
  let code = source;
  if (raw) {
    runInNewContext(readFileSync(raw, 'utf8'), { window });
    const host = {
      effect: fn => fn(), plugin() {}, inject: (_, fn) => fn(host), locale,
      sessions: { subagentAddress() {} }, modelDirectories: { directoryFor: () => ({ load: async () => catalog }) },
      commandUi: { register: c => { command = c; } }, get: () => host.commandUi,
      slots: { inject: (_, fn) => fn(), register: (config, component) => { entry = { ...config, component }; } },
    };
    plugin.apply(host);
  } else {
    entry = { component: function ModelSelect() {}, locale: 'model', inject() {}, children: {
      [slot + '.label']: { kind: 'single' }, [slot + '.options']: { kind: 'list' },
    } };
    command = { ui: { kind: 'popupSelect', searchMode: 'fuzzy-label', onSelect() {}, async options() {
      return catalog.groups.map(g => ({ id: g.id + '/test', group: { name: g.id, label: g.name }, label: 'Test' }));
    } } };
    // Offline tests pin the stub functions. build-selector runs this suite again
    // against the real npm artifact with no changes to the generated code.
    const fingerprint = runInNewContext('(' + source.slice(source.indexOf('function fingerprint('), source.indexOf('// Included inside')).trim() + ')');
    code = code.replace(/const signatures = .*;/, `const signatures = ${JSON.stringify([fingerprint(entry.component), fingerprint(command.ui.options)])};`);
  }
  if (unknown) entry.component = () => null;
  if (frozen) Object.freeze(command.ui);
  const original = { ...entry, options: command.ui.options, onSelect: command.ui.onSelect };
  const styles = new Set();
  const document = {
    createElement(tag) { assert.equal(tag, 'style'); return { dataset: {}, remove() { styles.delete(this); } }; },
    head: { appendChild(style) { styles.add(style); } },
  };
  runInNewContext(code, { window, document });
  window.styles = styles;
  const dismissed = [];
  const ctx = {
    effect: fn => cleanup.push(fn()), locale,
    get: () => ({ dismiss: name => dismissed.push(name), live: { contributions: new Map([['model', command]]) } }),
    slots: {
      entriesOfSlot(key) { assert.equal(key, slot); return visible ? [entry] : []; },
      subscribe(key, fn) { assert.equal(key, slot); changes.add(fn); return () => changes.delete(fn); },
    },
  };
  plugin.apply(ctx);
  return {
    window, announcements, entry, original, languages, changes, dismissed, ui: command.ui,
    apply: () => plugin.apply(ctx), show(value) { visible = value; changes.forEach(fn => fn()); },
    dispose: () => cleanup.reverse().forEach(fn => fn?.()),
    ready: () => window.dispatchEvent(new Event('pixel-v1-ready')),
    menu: () => entry.component({}), subscribe: fn => subscribe(fn),
    options: async () => Array.from(await command.ui.options({ sessionId: 'session' }), r => r.group.name),
    failTranslation: () => { translationFails = true; },
  };
}
const stock = ['pixel-api', 'pixel-codex'];
const grouped = ['family/pixel', 'family/pixel'];
const active = { grouping: true, wallet: false, legacy: false };

test('late readiness and disposal synchronize both pickers and preserve upstream seats', async () => {
  const f = fixture();
  assert.deepEqual(f.announcements, [true]);
  assert.equal(f.menu().type, f.original.component);
  for (const key of ['inject', 'children', 'locale']) assert.equal(f.entry[key], f.original[key]);
  assert.equal(f.ui.onSelect, f.original.onSelect);
  assert.deepEqual(await f.options(), stock);
  const listeners = new Set();
  let snapshot = active, updates = 0;
  const stop = f.subscribe(() => updates++);
  f.window.__pixelV1UI = { getSnapshot: () => snapshot, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); } };
  f.ready(); f.ready();
  assert.equal(listeners.size, 1);
  const boundary = f.menu();
  const instance = new boundary.type(boundary.props);
  assert.equal(instance.render().type.name, 'GroupedModelSelect');
  assert.deepEqual(await f.options(), grouped);
  instance.state = boundary.type.getDerivedStateFromError(Error('broken renderer'));
  assert.equal(instance.render().type, f.original.component);
  assert.deepEqual(f.dismissed, ['model']);
  snapshot = { ...active, wallet: true };
  listeners.forEach(fn => fn());
  assert.deepEqual(f.dismissed, ['model']);
  for (const override of [{ grouping: false }, { legacy: true }]) {
    snapshot = active;
    listeners.forEach(fn => fn());
    snapshot = { ...active, ...override };
    const before = updates;
    listeners.forEach(fn => fn());
    assert.equal(updates, before + 1);
    assert.equal(f.menu().type, f.original.component);
    assert.deepEqual(await f.options(), stock);
  }
  stop(); f.ready();
  assert.deepEqual(f.dismissed, Array(4).fill('model'));
  f.dispose();
  assert.deepEqual(f.dismissed, Array(5).fill('model'));
  assert.equal(listeners.size, 0);
  assert.deepEqual(f.announcements, [true, undefined]);
  assert.equal(f.entry.component, f.original.component);
  assert.equal(f.ui.options, f.original.options);
  assert.equal(f.languages.has('dsh-pixel-v1-selector'), false);
  assert.equal(f.changes.size, 0);
});

test('read failures, broken subscription and failed projection keep original results', async () => {
  const f = fixture();
  const ui = f.window.__pixelV1UI = { getSnapshot() { throw Error(); }, subscribe() { throw Error(); } };
  assert.equal(f.menu().type, f.original.component);
  const stop = f.subscribe(() => {});
  f.ready();
  ui.getSnapshot = () => active;
  assert.deepEqual(await f.options(), stock);
  ui.subscribe = () => () => {};
  f.ready();
  assert.deepEqual(await f.options(), grouped);
  f.failTranslation();
  assert.deepEqual(await f.options(), stock);
  stop(); f.dispose();
});

test('reject unknown or read-only selectors and roll back partial changes', () => {
  for (const opts of [{ unknown: true }, { frozen: true }]) {
    const f = fixture(opts);
    assert.equal(f.entry.component, f.original.component);
    assert.equal(f.ui.options, f.original.options);
    assert.deepEqual(f.announcements, []);
    f.dispose();
  }
});

test('slot replacement, duplicate apply and third-party ownership are safe', () => {
  const f = fixture({ late: true });
  assert.deepEqual(f.announcements, []);
  f.show(true);
  const [style] = f.window.styles;
  assert.equal(style.dataset.pluginCss, 'dsh-pixel-v1-selector/ModelSelect.module.css');
  assert.match(style.textContent, /\._pixelV1Selector_menu\{[^}]*position:fixed/);
  assert.match(source, /menu: `_pixelV1Selector_menu`/);
  const wrapped = f.entry.component;
  assert.notEqual(wrapped, f.original.component);
  f.apply(); f.show(true);
  assert.equal(f.entry.component, wrapped);
  assert.deepEqual(f.announcements, [true]);
  assert.equal(f.window.styles.size, 1);
  f.show(false);
  assert.equal(f.window.styles.size, 0);
  assert.equal(f.entry.component, f.original.component);
  assert.equal(f.ui.options, f.original.options);
  f.show(true);
  const thirdParty = f.entry.component = () => null;
  f.dispose();
  assert.equal(f.entry.component, thirdParty);
  assert.equal(f.ui.options, f.original.options);
});
