import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../selector/client.js', import.meta.url), 'utf8');
const slot = 'conversation.input.model';
const raw = process.env.PIXEL_OFFICIAL_SELECTOR;

function fixture(modern, change = () => {}) {
  let plugin, entry, ui, dispose;
  const requires = [];
  const jsx = (type, props) => ({ type, props });
  const react = {
    Component: class { constructor(props) { this.props = props; } },
    useSyncExternalStore: (_, get) => get(), useMemo: fn => fn(), useId: () => 'id',
    useRef: current => ({ current }), useState: value => [value, () => {}],
    useEffect() {}, useLayoutEffect() {}, useCallback: fn => fn,
  };
  const window = { __pixelV1UI: { getSnapshot: () => ({ grouping: true, legacy: false }), subscribe: () => () => {} },
    __ModuleLoader__: { load(spec) { plugin = spec.factory(id => {
      requires.push(id);
      if (id === 'react') return react;
      if (id === 'react/jsx-runtime') return { jsx, jsxs: jsx };
      return { Service: class {}, rankByName: rows => rows };
    }); } } };
  let source = code;
  if (raw) {
    runInNewContext(readFileSync(raw, 'utf8'), { window });
    const host = { effect: fn => fn(), plugin() {}, inject: (_, fn) => fn(host), locale: { register() {}, bind() {} },
      commandUi: { register: c => { ui = c.ui; } }, get: () => host.commandUi,
      slots: { inject: (_, fn) => fn(), register: (config, component) => { entry = { ...config, component }; } } };
    plugin.apply(host);
    modern = !!ui.searchLabels && !ui.searchMode;
  } else {
    entry = { locale: 'model', component() {}, inject() {}, children: {
      [slot + '.label']: { kind: 'single' }, [slot + '.options']: { kind: 'list' },
      ...(modern && { [slot + '.pane']: { kind: 'keyed' } }),
    } };
    ui = { kind: 'popupSelect', options() {}, onSelect() {}, ...(modern ? { searchLabels() {} } : { searchMode: 'fuzzy-label' }) };
    const hash = runInNewContext('(' + source.slice(source.indexOf('function fingerprint('), source.indexOf('// Included inside')).trim() + ')');
    const key = modern ? 'modernSignatures' : 'signatures';
    source = source.replace(new RegExp(`const ${key} = .*;`), `const ${key} = ${JSON.stringify([hash(entry.component), hash(ui.options)])};`);
  }
  requires.length = 0;
  change(entry, ui, modern);
  const original = entry.component, options = ui.options;
  runInNewContext(source, { window });
  plugin.apply({ effect: fn => { dispose = fn(); }, locale: { register() {}, bind: () => key => key },
    slots: { entriesOfSlot: () => [entry], subscribe: () => () => {} },
    commandUi: { contributions: new Map([['model', { ui }]]) } });
  return { entry, ui, original, options, dispose, requires, modern };
}

for (const modern of raw ? [null] : [true, false]) {
  test(`only resolve matching renderer dependencies: ${modern ?? 'official'}`, () => {
    const f = fixture(modern);
    assert.notEqual(f.entry.component, f.original);
    assert.deepEqual(f.requires.filter(id => id.includes('ui-primitives')), ['@deepseek-ai/dsh-client-ui-primitives' + (f.modern ? '/client' : '')]);
    const groups = ['pixel-api', 'pixel-codex'].map(id => ({ id, name: id, models: [{ id: 'shared', name: 'Shared' }] }));
    const teamSlots = [];
    const menu = f.entry.component({ t: key => key, available: true,
      useProjection: (key, project) => { assert.equal(key, 'agentTeam'); return project({ enabled: true }); },
      renderSlot: (key, props, opts) => {
        if (key === slot + '.teamIcon') teamSlots.push(props.size);
        return opts?.fallback;
      },
      useMobile: () => false, useDocumentPortal: () => 'Portal', directory: { getSnapshot: () => ({
        groups, status: 'ready', failures: [], current: { provider: 'pixel-api', model: 'shared' },
      }) } });
    const view = new menu.type(menu.props).render();
    assert.equal(view.type.toString().includes('useDocumentPortal'), f.modern);
    assert.match(JSON.stringify(view.type(view.props)), /pixel.source.api: /);
    assert.deepEqual(teamSlots, f.entry.children[slot + '.teamIcon'] ? [16, 14] : []);
    f.dispose();
    assert.equal(f.ui.options, f.options);
  });
  test(`reject mismatched search schema, pane or options: ${modern ?? 'official'}`, () => {
    for (const change of [(_, ui) => { ui.options = () => []; }, (_, ui, next) => { ui.searchMode = next ? 'fuzzy-label' : undefined; },
      (entry, _, next) => { delete entry.children[slot + (next ? '.pane' : '.label')]; }]) {
      const f = fixture(modern, change);
      assert.equal(f.entry.component, f.original);
      assert.equal(f.ui.options, f.options);
      f.dispose();
    }
  });
}
