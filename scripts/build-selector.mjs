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
    get: () => ({ register: c => { command = c; } }),
    slots: { inject: (_, fn) => fn(), register: (config, component) => { entry = { ...config, component }; } },
  };
  plugin.apply(ctx);
  return [fingerprint(entry.component), fingerprint(command.ui.options)];
}

const cwd = mkdtempSync(join(tmpdir(), 'dsh-pixel-selector-'));
const npm = process.env.npm_execpath ?? join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const run = (cmd, args) => execFileSync(cmd, args, { cwd, timeout: 60_000, encoding: 'utf8' });
const selector = '@deepseek-ai/dsh-client-ui-model-selection@0.2.2-rc.5';
try {
  const [pkg] = JSON.parse(run(process.execPath, [npm, 'pack', selector, '--ignore-scripts', '--json']));
  const archive = join(cwd, pkg.filename);
  const digest = createHash('sha256').update(readFileSync(archive)).digest('hex');
  if (digest !== 'a8c818554c837762eef9e39bca1195c106b3e6a89814d3a25b9b62491d1d07dd') {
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
  // Only the enhanced renderer is derived from upstream. Its real owner keeps
  // the stylesheet, model directory, original component and /model command.
  once('id: `@deepseek-ai/dsh-client-ui-model-selection`', 'id: `dsh-pixel-v1-selector`');
  block('    let _deepseek_ai_cordis =', '    let react_jsx_runtime =', '');
  block('    const SIMPLE_ESCAPES =', '    function r(e) {', '');
  block('    const tagId =', '    var ModelSelect_module_css_default =', '');
  source = source.replaceAll('_7KE1Ra_', '_pixelV1Selector_');
  // Keep the original route groups for selection and state; project only the displayed lists.
  once('    function orderModelProviders(groups) {', `    ${groupChoices.toString()}\n    function orderModelProviders(groups) {`);
  block('      const filteredGroups =', '      const currentVisibleIndex =', `      const displayGroups = (0, react.useMemo)(() => groupChoices(
        groups, group => group.provider.name, source => t('pixel.source.' + source),
      ), [groups, t]);
      const filteredGroups = (0, react.useMemo)(() => displayGroups.map(group => ({
        ...group, rows: (0, _deepseek_ai_dsh_client_ui_primitives.rankByName)(group.rows, showSearch ? query.trim() : ''),
      })).filter(group => group.rows.length > 0), [displayGroups, showSearch, query]);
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
  const bridge = readFileSync(new URL('../selector/bridge.js', import.meta.url), 'utf8');
  const signatures = upstream(readFileSync(join(cwd, 'package/lib/client.js'), 'utf8'));
  block('    function optionsOf(', '    exports.apply = apply;', `    const signatures = ${JSON.stringify(signatures)};\n    ${fingerprint.toString()}\n${bridge}\n`);
  once('//# sourceMappingURL=client.js.map', '');
  source = source.trimEnd() + '\n';
  mkdirSync('selector', { recursive: true });
  writeFileSync('selector/client.js', `/* Derived from ${selector}; see LICENSE. */\n${source}`);
  copyFileSync(join(cwd, 'package/LICENSE'), 'selector/LICENSE');
  execFileSync(process.execPath, ['--test', 'tests/selector-switch.test.mjs'], {
    stdio: 'inherit', env: { ...process.env, PIXEL_OFFICIAL_SELECTOR: join(cwd, 'package/lib/client.js') },
  });
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
