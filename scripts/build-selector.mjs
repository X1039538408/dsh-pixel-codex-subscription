import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { groupChoices } from '../selector/group-choices.mjs';
import { dirname } from 'node:path';
import { runInNewContext } from 'node:vm';

// Fingerprint the shipped functions, not the prettier output. This is a
// compatibility check, not a security boundary (the tarball is SHA-256 pinned).
function fingerprint(fn) {
  const text = Function.prototype.toString.call(fn).replaceAll('\r', '');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return text.length + ':' + (hash >>> 0);
}
function upstream(raw) {
  let plugin, entry, command;
  const window = { __ModuleLoader__: { load: spec => { plugin = spec.factory(() => ({ Service: class {} })); } } };
  runInNewContext(raw, { window });
  const ctx = {
    effect: fn => fn(), plugin() {}, inject: (_, fn) => fn(ctx), locale: { register() {}, bind() {} },
    commandUi: { register: c => { command = c; } }, get: () => ctx.commandUi,
    slots: { inject: (_, fn) => fn(), register: (config, component) => { entry = { ...config, component }; } },
  };
  plugin.apply(ctx);
  return [fingerprint(entry.component), fingerprint(command.ui.options)];
}

const cwd = mkdtempSync(join(tmpdir(), 'dsh-pixel-selector-'));
const npm = process.env.npm_execpath ?? join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const run = (cmd, args) => execFileSync(cmd, args, { cwd, timeout: 60_000, encoding: 'utf8' });
const selector = '@deepseek-ai/dsh-client-ui-model-selection@0.2.2-rc.5';
const modernSelector = '@deepseek-ai/dsh-client-ui-model-selection@0.3.0-rc.1';
const teamSelector = '@deepseek-ai/dsh-client-ui-model-selection@0.4.0-rc.1';
const teamSelectorRc2 = '@deepseek-ai/dsh-client-ui-model-selection@0.4.0-rc.2';
function rawClient(spec, sha) {
  const [pkg] = JSON.parse(run(process.execPath, [npm, 'pack', spec, '--ignore-scripts', '--json']));
  const archive = join(cwd, pkg.filename);
  const digest = createHash('sha256').update(readFileSync(archive)).digest('hex');
  if (digest !== sha) {
    throw new Error('Unrecognized upstream model selector');
  }
  run('tar', ['-xf', archive, 'package/lib/client.js']);
  return join(cwd, 'package/lib/client.js');
}
function renderer(spec, sha, modern) {
  const [pkg] = JSON.parse(run(process.execPath, [npm, 'pack', spec, '--ignore-scripts', '--json']));
  const archive = join(cwd, pkg.filename);
  const digest = createHash('sha256').update(readFileSync(archive)).digest('hex');
  if (digest !== sha) {
    throw new Error('Unrecognized upstream model selector');
  }
  run('tar', ['-xf', archive, 'package/lib/client.js', 'package/LICENSE']);
  let source = run(process.execPath, [npm, 'exec', '--yes', '--package=prettier@3.8.1', '--', 'prettier', 'package/lib/client.js']);
  const once = (before, after) => {
    if (source.indexOf(before) === -1 || source.indexOf(before) !== source.lastIndexOf(before)) {
      throw new Error(`Patch anchor is missing or ambiguous: ${String(before).slice(0, 180)}`);
    }
    source = source.replace(before, () => after);
  };
  const block = (start, end, replacement) => {
    const i = source.indexOf(start);
    const j = source.indexOf(end, i + start.length);
    if (i < 0 || j < 0) throw new Error(`Missing block: ${start}`);
    once(source.slice(i, j), replacement);
  };
  const raw = join(cwd, pkg.filename + '.js');
  copyFileSync(join(cwd, 'package/lib/client.js'), raw);
  const text = readFileSync(raw, 'utf8');
  const signatures = upstream(text);
  // Keep version-specific require calls lazy: the primitives module changed its id.
  if (modern) {
    let css;
    runInNewContext(text, { window: { __ModuleLoader__: { load: spec => {
      css = spec.meta().stylesheets['src/client/ModelSelect.module.css'].text();
    } } } });
    if (!css?.includes('._7KE1Ra_menu{')) throw Error('Missing modern menu styles');
    // 0.4 moved the sort/localization helpers inside the removed service block.
    let helpers = '';
    if (spec === teamSelector) {
      const start = source.indexOf('    function priority(id) {');
      const end = source.indexOf('    var ModelDirectoryResolver =', start);
      if (start < 0 || end <= start) throw Error('Missing picker helpers');
      helpers = source.slice(start, end);
    }
    block('    let _deepseek_ai_dsh_client_store =', '    function r(e) {',
      `    const css = ${JSON.stringify(css)};\n${helpers}`);
  } else {
    block('    let _deepseek_ai_cordis =', '    let react_jsx_runtime =', '');
    block('    const SIMPLE_ESCAPES =', '    function r(e) {', '');
    block('    const tagId =', '    var ModelSelect_module_css_default =', '');
  }
  source = source.replaceAll('_7KE1Ra_', '_pixelV1Selector_');
  // Only project display rows. Search still uses the host version's own index.
  const search = modern ? `      const groupIndexes = (0, react.useMemo)(() => displayGroups.map(group => ({
        group, index: new TextSearchIndex(group.rows, row => ({
          fuzzy: [row.name, row.model.id], substring: [row.model.description],
        })),
      })), [displayGroups]);
      const filteredGroups = (0, react.useMemo)(() => groupIndexes.map(({ group, index }) => ({
        ...group, rows: index.search(showSearch ? query : ''),
      })).filter(group => group.rows.length > 0), [groupIndexes, query, showSearch]);` : `      const filteredGroups = (0, react.useMemo)(() => displayGroups.map(group => ({
        ...group, rows: (0, _deepseek_ai_dsh_client_ui_primitives.rankByName)(group.rows, showSearch ? query.trim() : ''),
      })).filter(group => group.rows.length > 0), [displayGroups, showSearch, query]);`;
  block(modern ? '      const groupIndexes =' : '      const filteredGroups =', '      const currentVisibleIndex =', `      const displayGroups = (0, react.useMemo)(() => groupChoices(
        groups, group => group.provider.name, source => t('pixel.source.' + source),
      ), [groups, t]);
${search}
      const visibleModels = (0, react.useMemo)(() => filteredGroups.flatMap(group =>
        group.rows.map(({ provider, model }) => ({ provider: provider.id, model: model.id })),
      ), [filteredGroups]);
`);
  once('      const waiting = currentChoice', `      const currentDisplay = displayGroups.flatMap(group => group.rows).find(({ provider, model }) =>
        provider.id === state.current?.provider && model.id === state.current.model,
      );
      const waiting = currentChoice`);
  once('currentChoice?.model.name ?? t(`trigger.fallback`)', 'currentDisplay?.name ?? t(`trigger.fallback`)');
  block('      const renderModelLabel =', '      let itemIndex =', (() => {
    const label = source.slice(source.indexOf('      const renderModelLabel ='), source.indexOf('      let itemIndex ='));
    return label.replace('(0, react_jsx_runtime.jsx)(`span`, {', '(0, react_jsx_runtime.jsxs)(`span`, {')
      .replace('children: renderSlot(', 'children: [placement === `option` ? null : currentDisplay?.prefix, renderSlot(')
      .replace(/\),\s*\}\);\s*$/, ')],\n        });\n');
  })());
  const renderStart = source.indexOf('children: filteredGroups.map(');
  const renderEnd = source.indexOf('filteredGroups.length === 0 &&', renderStart);
  if (renderStart < 0 || renderEnd < 0) throw new Error('Missing composer option renderer');
  const oldRender = source.slice(renderStart, renderEnd);
  const newRender = oldRender
    .replace('label: group.provider.name,', 'label: group.label,')
    .replace('group.models.map((model) => {', 'group.rows.map(({ provider, model, name, prefix }) => {')
    .replaceAll('group.id', 'provider.id')
    .replace('title: model.name,', 'title: name,')
    .replace(/children: \(0,\s*react_jsx_runtime.jsx\)\(`span`, \{(?=\s*className:\s*ModelSelect_module_css_default.modelName)/, 'children: (0, react_jsx_runtime.jsxs)(`span`, {')
    .replace(/children: renderModelLabel\(\s*group.provider,\s*model,\s*`option`,\s*selected,\s*\),/, 'children: [prefix, renderModelLabel(provider, model, `option`, selected)],')
    .replace(/^([ \t]+)model\.id,$/m, '$1rowId(provider.id, model.id),')
    .replace(/^([ \t]+)provider\.id,$/m, '$1group.key,');
  if (newRender.includes('group.provider') || !newRender.includes('group.key,') ||
      !newRender.includes('rowId(provider.id, model.id),') || !newRender.includes('title: name,') ||
      !newRender.includes('children: [prefix, renderModelLabel(provider, model, `option`, selected)]')) {
    throw new Error('Could not safely patch composer option renderer');
  }
  once(oldRender, newRender);
  once('    function ModelSelect(', '    function GroupedModelSelect(');
  block('    const zh = {', '    function rowId(', '');
  const start = source.indexOf('    let _deepseek_ai_dsh_client_ui_primitives');
  const end = source.indexOf('    function optionsOf(');
  if (start < 0 || end <= start) throw Error('Missing renderer boundaries');
  return { raw, signatures, body: source.slice(start, end), license: readFileSync(join(cwd, 'package/LICENSE'), 'utf8') };
}
try {
  const legacy = renderer(selector, 'a8c818554c837762eef9e39bca1195c106b3e6a89814d3a25b9b62491d1d07dd', false);
  const modern = renderer(modernSelector, 'e153c59c323f08996d41cafdb3b75b5a71ebb137951a622fc3173993199ab0be', true);
  const team = renderer(teamSelector, '7655265022956df83ead0bc05c9c11685de24af24740bb473d32200aaf94f0db', true);
  if (legacy.license !== modern.license || legacy.license !== team.license) throw Error('Review upstream licenses');
  const rc2Raw = rawClient(teamSelectorRc2, 'a6aaca871698d10dcf7dd528ca9f99fbc64eb7f757decf59ec028243554bcd7c');
  if (readFileSync(rc2Raw, 'utf8') !== readFileSync(team.raw, 'utf8')) {
    throw Error('0.4.0-rc.2 selector differs from team renderer; build a dedicated renderer');
  }
  const bridge = readFileSync(new URL('../selector/bridge.js', import.meta.url), 'utf8');
  const source = `/* Derived from ${selector}, ${modernSelector} and ${teamSelector}; see LICENSE. */
window.__ModuleLoader__.load({
  id: \`dsh-pixel-v1-selector\`,
  factory: (require) => {
    const react = require('react');
    const react_jsx_runtime = require('react/jsx-runtime');
    ${groupChoices.toString()}
    function legacyRenderer() {
${legacy.body}      return { GroupedModelSelect, css };
    }
    function modernRenderer() {
${modern.body}      return { GroupedModelSelect, css };
    }
    function teamRenderer() {
${team.body}      return { GroupedModelSelect, css };
    }
    const teamSignatures = ${JSON.stringify(team.signatures)};
    const signatures = ${JSON.stringify(legacy.signatures)};
    const modernSignatures = ${JSON.stringify(modern.signatures)};
    ${fingerprint.toString()}
${bridge}
    return { apply, inject };
  },
});
`;
  mkdirSync('selector', { recursive: true });
  writeFileSync('selector/client.js', source);
  writeFileSync('selector/LICENSE', legacy.license);
  for (const raw of [legacy.raw, modern.raw, team.raw, rc2Raw]) {
    execFileSync(process.execPath, ['--test', 'tests/selector-switch.test.mjs', 'tests/selector101.test.mjs'], {
      stdio: 'inherit', env: { ...process.env, PIXEL_OFFICIAL_SELECTOR: raw },
    });
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
