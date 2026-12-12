import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { groupChoices } from '../selector/group-choices.mjs';

const baseline = process.env.PIXEL_SELECTOR_BASELINE;
const source = readFileSync(baseline || new URL('../selector/client.js', import.meta.url), 'utf8');
const extract = (start, end) => {
  const i = source.indexOf(start);
  const j = source.indexOf(end, i + start.length);
  assert.ok(i >= 0 && j > i, `missing ${start}`);
  return source.slice(i, j);
};
const t = key => ({
  'provider.account': 'DeepSeek account',
  'pixel.source.native': 'Native',
  'pixel.source.subscription': 'Subscription',
  'pixel.source.api': 'API',
})[key] ?? key;
const dataset = () => {
  const sol = { id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol', reasoning: { defaultEffort: 'low' } };
  return {
    current: { provider: 'pixel-codex', model: sol.id, reasoningEffort: 'high' },
    groups: [
      { id: 'unrelated', name: 'Other', models: [{ id: sol.id, name: sol.name }] },
      { id: 'pixel-codex', name: 'Pixel Codex', models: [sol] },
      { id: 'deepseek-account', name: 'original', models: [{ id: 'deepseek', name: 'DeepSeek' }] },
      { id: 'pixel-codex-subscription', name: 'Pixel subscription', models: [{ ...sol, reasoning: { defaultEffort: 'medium' } }] },
      { id: 'pixel-api', name: 'Pixel API', models: [{ id: 'kimi', name: 'Kimi' }, { id: 'deepseek-v4', name: 'DeepSeek V4' }] },
      { id: 'pixel-custom', name: 'Another Pixel', models: [{ id: 'custom', name: 'Custom' }] },
    ],
    failures: [{ id: 'broken', name: 'Unavailable', message: 'offline' }],
  };
};
const project = runInNewContext(`(${extract('    function projectOptions', '    const inject =')})`, { groupChoices });
function stockRows(directory) {
  const groups = [...directory.groups].sort((a, b) => Number(b.id === 'deepseek-account') - Number(a.id === 'deepseek-account'));
  return groups.flatMap(group => group.models.map(model => ({
    id: `${group.id}/${model.id}`, label: model.name,
    group: { name: group.id, label: group.id === 'deepseek-account' ? t('provider.account') : group.name },
    ...(directory.current.provider === group.id && directory.current.model === model.id ? { active: true } : {}),
  }))).concat(directory.failures.map(f => ({ id: `failure/${f.id}`, label: f.name, detail: f.message })));
}
const popup = { optionsOf: directory => project(stockRows(directory), t) };
const plain = v => JSON.parse(JSON.stringify(v));

test('both model pickers project one Pixel heading with all models intact', () => {
  const directory = dataset();
  const rows = plain(popup.optionsOf(directory, t));
  assert.deepEqual([...new Set(rows.filter(row => row.group).map(row => row.group.label))], [
    'DeepSeek account', 'Other', 'Pixel', 'Another Pixel',
  ]);
  const pixel = rows.filter(row => row.group?.label === 'Pixel');
  assert.deepEqual(pixel.map(row => row.label), ['Native: GPT-6.2 Sol', 'Subscription: GPT-6.2 Sol', 'Kimi', 'DeepSeek V4']);
  const display = groupChoices(directory.groups, group => group.name, source => t(`pixel.source.${source}`));
  const composerRows = display.find(group => group.label === 'Pixel').rows;
  assert.deepEqual(composerRows.map(row => row.name), pixel.map(row => row.label));
  assert.equal(rows.at(-1).id, 'failure/broken');
});

test('original provider/model identity, current effort and model default survive selection', () => {
  const directory = dataset();
  const rows = plain(popup.optionsOf(directory, t));
  assert.equal(rows.filter(row => row.active).length, 1);
  assert.equal(rows.find(row => row.active).id, 'pixel-codex/gpt-6.2-sol');
  const stock = stockRows(directory);
  for (const row of stock) row.extra = { effort: 'high', default: 'medium' };
  const projected = project(stock, t);
  assert.deepEqual(Array.from(projected, r => r.id).sort(), stock.map(r => r.id).sort());
  for (const row of projected) {
    const original = stock.find(r => r.id === row.id);
    assert.equal(row.extra, original.extra);
    if (!row.id.startsWith('pixel-') || row.id.startsWith('pixel-custom/')) assert.equal(row, original);
  }
});

test('empty or unavailable routes do not create empty headings or phantom duplicates', () => {
  const [native, addon] = dataset().groups.filter(group => group.id.startsWith('pixel-codex'));
  const onlyNative = { ...addon, models: [] };
  const before = { ...dataset(), groups: [onlyNative, native] };
  assert.deepEqual(plain(popup.optionsOf(before, t))[0], {
    id: 'pixel-codex/gpt-6.2-sol', label: 'GPT-6.2 Sol', group: { name: 'family/pixel', label: 'Pixel' }, active: true,
  });
  assert.equal(popup.optionsOf({ ...before, groups: [onlyNative] }, t).length, 1);
});

test('composer keyboard, click, check and extension labels use the original route', () => {
  const render = extract('children: filteredGroups.map(', 'filteredGroups.length === 0 &&');
  assert.match(render, /group\.rows\.map/);
  assert.match(render, /choose\(\{\s*provider: provider\.id,\s*model: model\.id,/);
  assert.match(render, /state\.current\?\.provider === provider\.id/);
  assert.match(render, /pending\?\.provider === provider\.id/);
  assert.match(render, /children: \[prefix, renderModelLabel\(provider, model, `option`, selected\)\]/);
  assert.match(source, /currentDisplay\?\.name \?\? t\(`trigger.fallback`\)/);
  assert.match(render, /title: name,/);
  assert.match(render, /rowId\(provider\.id, model\.id\)/);
  assert.match(source, /group\.rows\.map\(\(\{ provider, model \}\) => \(\{ provider: provider\.id, model: model\.id \}\)\)/);
  assert.match(source, /rankByName\)\(group\.rows, showSearch \? query\.trim\(\)/);
});

test('independent selector depends on upstream and does not register a slot or command', () => {
  const manifest = JSON.parse(readFileSync(new URL('../selector/package.json', import.meta.url), 'utf8'));
  assert.doesNotMatch(source, /command\.register\(|slots\.register\(|ModelDirectoryResolver/);
  assert.equal(manifest.name, 'dsh-pixel-v1-selector');
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-model-selection'));
  assert.ok(source.includes(`id: \`${manifest.name}\``));
  assert.ok(source.includes('const signatures = ["19466:1002199525","226:1039581027"]'));
  assert.match(readFileSync(new URL('../selector/LICENSE', import.meta.url), 'utf8'), /Permission is hereby granted/);
});
