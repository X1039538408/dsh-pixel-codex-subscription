export const PROVIDERS = Object.freeze({ codex: 'pixel-codex-subscription', api: 'pixel-api' });
export const DISPLAY = Object.freeze({ codex: 'Pixel · Codex subscription', api: 'Pixel · API' });
export const GROUPS = Object.freeze(['codex', 'api']);

const codexCompat = Object.freeze({
  supportsStrictMode: true,
  supportsOpenAIGrammarTools: true,
  supportsAdditionalTools: false,
  supportsToolSearch: false,
  supportsMidConvoSystemMessages: false,
  supportsExplicitPromptCacheMode: true,
  supportsMidConvoEffort: false,
  supportsMaxOutputTokens: true,
  sessionAffinityFormat: 'openai',
});
export const extendedCodexEfforts = Object.freeze({ xhigh: 'xhigh', max: 'max' });

// pi-ai treats null as unavailable. Missing keys would enable SDK defaults.
export function requiresReasoning(id) {
  return /^(?:openai\/)?gpt-(?:6\.3-astra|6\.2-(?:astra|sol))$/i.test(id);
}

function family(id) {
  const name = id.toLowerCase().split('/').at(-1);
  const gpt = /^gpt-\d+(?:\.\d+)*-([a-z]+)(?:-|$)/.exec(name);
  return gpt ? `gpt-${gpt[1]}` : /^(kimi|deepseek)(?:-|$)/.exec(name)?.[1];
}

export function familyReference(id) {
  const key = family(id);
  return key && CATALOG.find(row => family(row.id) === key);
}
const text = Object.freeze(['text']);
const vision = Object.freeze(['text', 'image']);
function codex(id, name, contextWindow) {
  const thinkingLevelMap = Object.freeze({ off: requiresReasoning(id) ? null : 'none', minimal: null, low: 'low', medium: 'medium', high: 'high', ...extendedCodexEfforts });
  return Object.freeze({ id, name, group: 'codex', api: 'openai-responses', contextWindow, maxTokens: 128_000, reasoning: true, input: vision, thinkingLevelMap, compat: codexCompat });
}

export const CATALOG = Object.freeze([
  codex('gpt-6.2-sol', 'GPT-6.2 Sol', 500_000),
  codex('gpt-6.2-astra', 'GPT-6.2 Astra', 272_000),
  codex('gpt-6.1-terra', 'GPT-6.1 Terra', 500_000),
  codex('gpt-6-luna', 'GPT-6 Luna', 272_000),
  Object.freeze({ id: 'kimi-k3.1-pro', name: 'Kimi K3.1 Pro', group: 'api', api: 'openai-completions', contextWindow: 256_000, maxTokens: 32_768, reasoning: true, input: text, thinkingLevelMap: Object.freeze({ off: 'off', minimal: null, low: 'low', medium: null, high: null, xhigh: null, max: null }), compat: Object.freeze({ supportsDeveloperRole: false, supportsReasoningEffort: true, supportsStore: false, maxTokensField: 'max_tokens' }) }),
  Object.freeze({ id: 'deepseek-v4.1-flash-1017', name: 'DeepSeek V4.1 Flash', group: 'api', api: 'anthropic-messages', contextWindow: 256_000, maxTokens: 32_768, reasoning: false, input: text }),
]);

export const MODEL_FIELD = Object.freeze({ codex: 'enabledModels', api: 'enabledApiModels' });
export const DEFAULT_MODELS = Object.freeze(Object.fromEntries(GROUPS.map(group => [MODEL_FIELD[group], Object.freeze(CATALOG.filter(row => row.group === group).map(row => row.id))])));
export function validateModels(group, ids) {
  if (!GROUPS.includes(group) || !Array.isArray(ids)) throw new Error('Invalid model selection');
  const allowed = DEFAULT_MODELS[MODEL_FIELD[group]];
  if (ids.length > allowed.length || new Set(ids).size !== ids.length || ids.some(id => !allowed.includes(id))) throw new Error('Invalid model selection');
  return allowed.filter(id => ids.includes(id));
}
