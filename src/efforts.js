import { getSupportedThinkingLevels } from '@earendil-works/pi-ai';
import { CATALOG, requiresReasoning } from './catalog.js';

const levels = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'];

// Only exact model identities establish capabilities. Family similarity is insufficient.
export function effortInfo(row, overrides = []) {
  const id = row.id.toLowerCase().replace(/^openai\//, '');
  const builtin = CATALOG.find(m => m.id === id && (m.api === row.api || m.group === 'codex'));
  const mandatory = requiresReasoning(row.id);
  const verifiedEfforts = !!builtin || mandatory;
  const availableEfforts = !row.reasoning || row.api === 'anthropic-messages' ? []
    : mandatory ? levels.slice(2) : builtin ? (builtin.reasoning ? getSupportedThinkingLevels(builtin) : []) : levels;
  const saved = overrides.find(entry => entry.id === row.id);
  return { availableEfforts, verifiedEfforts, customEfforts: !!saved,
    efforts: saved?.efforts ?? (verifiedEfforts ? availableEfforts : []) };
}

export function validateEfforts(row, efforts) {
  const { availableEfforts } = effortInfo(row);
  if (!availableEfforts.length || !Array.isArray(efforts) || efforts.length > levels.length) throw new Error('Invalid Pixel efforts');
  const ordered = availableEfforts.filter(level => efforts.includes(level));
  if (ordered.length !== efforts.length) throw new Error('Invalid Pixel efforts');
  return Object.freeze(ordered);
}

export function withEfforts(row, overrides) {
  if (!row.reasoning) return row;
  const { efforts } = effortInfo(row, overrides);
  const map = Object.fromEntries(levels.map(level => [level, !efforts.includes(level) ? null
    : level === 'off' ? (row.thinkingLevelMap?.off ?? 'none') : level]));
  return { ...row, reasoning: efforts.length > 0, thinkingLevelMap: Object.freeze(map) };
}
