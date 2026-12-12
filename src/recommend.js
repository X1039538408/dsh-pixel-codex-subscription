import { familyReference } from './catalog.js';
import { APIS } from './dynamic.js';

const valid = (value, ceiling) => Number.isSafeInteger(value) && value > 0 && value <= ceiling;

function protocol(candidate, local, builtin) {
  const listed = candidate.apis ?? [];
  const allowed = listed.length ? APIS.filter(api => listed.includes(api)) : APIS;
  if (candidate.manualResponses && /^(?:openai\/)?gpt-/i.test(candidate.id) && allowed.includes('openai-responses')) {
    return ['openai-responses', 'GPT 估算'];
  }
  if (listed.length === 1 && allowed.length) return [allowed[0], 'Pixel 声明'];
  if (allowed.includes(local?.api)) return [local.api, '本地同名参考'];
  if (allowed.includes(builtin?.api)) return [builtin.api, '内置同族估算'];
  return ['', '请选择'];
}

export function recommend(candidate, local, detailLabel = '') {
  const builtin = familyReference(candidate.id);
  const [api, apiSource] = protocol(candidate, local, builtin);
  const sources = { api: apiSource };
  const limits = {};

  // Only Pixel declarations constrain edits. Local and catalog values are suggestions.
  function pick(field, ceiling, fallback) {
    if (valid(candidate[field], ceiling)) {
      sources[field] = 'Pixel 声明';
      limits[field] = candidate[field];
      return candidate[field];
    }
    if (valid(local?.[field], ceiling)) {
      sources[field] = '本地同名参考';
      return local[field];
    }
    sources[field] = builtin ? '内置同族估算' : '保守估算';
    return builtin?.[field] ?? fallback;
  }

  let contextWindow = pick('contextWindow', 10_000_000, 32768);
  let maxTokens = pick('maxTokens', Math.min(1_000_000, limits.contextWindow ?? Infinity), 4096);
  if (maxTokens > contextWindow) {
    if (limits.maxTokens) {
      contextWindow = maxTokens;
      sources.contextWindow = '按输出估算';
    } else {
      maxTokens = contextWindow;
      sources.maxTokens = '按上下文估算';
    }
  }
  return {
    api, contextWindow, maxTokens, sources, limits, detail: detailLabel,
    verified: Boolean(api && candidate.apis?.length === 1 && !candidate.manualResponses && limits.contextWindow && limits.maxTokens),
    vision: candidate.vision === true,
    reasoning: candidate.reasoning === true && api !== 'anthropic-messages',
  };
}
