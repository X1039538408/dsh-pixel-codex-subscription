import { modelName } from './model-name.js';
import { CATALOG, extendedCodexEfforts, familyReference } from './catalog.js';

const RESPONSES = 'openai-responses';
const CHAT = 'openai-completions';
const MESSAGES = 'anthropic-messages';
export const APIS = Object.freeze([RESPONSES, CHAT, MESSAGES]);
const aliases = {
  [RESPONSES]: ['openai-response', RESPONSES, 'responses'],
  [CHAT]: ['openai', CHAT],
  [MESSAGES]: ['anthropic', MESSAGES],
};
const builtinIds = new Set(CATALOG.map(row => row.id.toLowerCase()));
const fields = new Set(['id', 'name', 'api', 'contextWindow', 'maxTokens', 'vision', 'reasoning']);
const MAX_CONTEXT = 10_000_000;
const MAX_OUTPUT = 1_000_000;
const positive = (value, limit) => Number.isSafeInteger(value) && value > 0 && value <= limit;
const excluded = /gemini|anti[-_ ]?gravity|(?:^|[^a-z0-9])(?:embed(?:ding)?s?|rerank(?:er|ing)?|images?|imagen|dall[-_ ]?e|video|sora|veo|tts|stt|audio|speech|whisper|transcribe|transcription|moderation|realtime)(?![a-z])/i;

const unsafeText = /:\/|\b(?:javascript|data|file|https?|authorization)\s*:|\b(?:sk-|bearer )/i;
function safeId(id) {
  return typeof id === 'string' && id.length <= 128 && /^[a-z0-9][a-z0-9._:-]*(?:\/[a-z0-9][a-z0-9._:-]*)*$/i.test(id)
    && !id.includes('..') && !unsafeText.test(id) && !Object.hasOwn(Object.prototype, id) && id !== 'prototype';
}
function safeName(name) {
  return typeof name === 'string' && name.length <= 128 && name.trim() !== '' && !unsafeText.test(name)
    && /^[\p{L}\p{N} ._:+/()（）·-]+$/u.test(name);
}

// Missing evidence is not a default. Conflicting duplicate declarations require manual completion.
function unique(values) {
  const set = new Set(values.filter(value => value != null));
  return set.size === 1 ? set.values().next().value : undefined;
}

function candidate(id, rows) {
  if (excluded.test(id) || rows.some(row =>
    [row.name, row.display_name, row.type, row.model_type, row.task, row.owned_by, row.provider]
      .some(value => typeof value === 'string' && excluded.test(value)) ||
    (Array.isArray(row.output_modalities) && row.output_modalities.length && !row.output_modalities.includes('text'))
  )) return;

  const types = new Set(rows.flatMap(row => row.supported_endpoint_types ?? row.supported_endpoint ?? []));
  const apis = APIS.filter(api => aliases[api].some(alias => types.has(alias)));
  if (types.size && !apis.length) return;

  const name = unique(rows.map(row => row.display_name ?? row.name));
  const context = unique(rows.flatMap(row => [row.context_window, row.context_length, row.contextWindow, row.max_context_tokens]));
  const output = unique(rows.flatMap(row => [row.max_output_tokens, row.max_tokens, row.maxTokens, row.max_completion_tokens]));
  const vision = unique(rows.flatMap(row => [row.vision, row.supports_vision,
    Array.isArray(row.input_modalities) ? row.input_modalities.includes('image') : undefined])) === true;
  const reasoning = unique(rows.flatMap(row => [row.reasoning, row.supports_reasoning])) === true
    && !(apis.length === 1 && apis[0] === MESSAGES);
  // Pixel's GPT directory can advertise Chat alone even for known working
  // Responses routes. Offer manual confirmation, not automatic fallback.
  const result = { id, name: modelName(id, safeName(name) ? name.trim() : id), apis, vision, reasoning };
  if (/^(?:openai\/)?gpt-/i.test(id) && apis.includes(CHAT) && !apis.includes(RESPONSES)) {
    result.manualResponses = true;
    apis.unshift(RESPONSES);
  }
  if (positive(context, MAX_CONTEXT)) result.contextWindow = context;
  if (positive(output, MAX_OUTPUT) && output <= (result.contextWindow ?? MAX_CONTEXT)) result.maxTokens = output;
  return result;
}

export function discover(body) {
  if (!Array.isArray(body?.data)) throw new Error('Pixel 未返回模型列表。');
  const grouped = new Map();
  for (const row of body.data) {
    if (!safeId(row?.id)) continue;
    if (!grouped.has(row.id)) grouped.set(row.id, []);
    grouped.get(row.id).push(row);
  }
  if (body.data.length && !grouped.size) throw new Error('Pixel 模型列表格式无效。');
  const models = [];
  for (const [id, rows] of grouped) {
    const model = candidate(id, rows);
    if (model) models.push(model);
  }
  return models;
}

export function validateCustom(row, { saved = false } = {}) {
  if (!row || typeof row !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(row))
    || Object.keys(row).some(key => !fields.has(key))) throw new Error('模型配置字段无效。');
  const { id, name, api, contextWindow, maxTokens, vision = false, reasoning = false } = row;
  if (!safeId(id) || builtinIds.has(id.toLowerCase()) || excluded.test(id)) throw new Error('模型 ID 无效或已保留。');
  const empty = saved && (name == null || (typeof name === 'string' && /^ {0,128}$/.test(name)));
  if (!empty && (!safeName(name) || excluded.test(name))) throw new Error('模型名称无效。');
  if (!APIS.includes(api)) throw new Error('不支持该模型协议。');
  if (!positive(contextWindow, MAX_CONTEXT) || !positive(maxTokens, MAX_OUTPUT) || maxTokens > contextWindow) {
    throw new Error('上下文与最大输出必须为有效正整数，最大输出不得超过上下文。');
  }
  if (typeof vision !== 'boolean' || typeof reasoning !== 'boolean' || (api === MESSAGES && reasoning)) {
    throw new Error('模型能力配置无效。');
  }
  return { id, name: empty ? name : name.trim(), api, contextWindow, maxTokens, vision, reasoning };
}

export function toCatalog(row) {
  const { vision, ...model } = validateCustom(row, { saved: true });
  model.name = modelName(model.id, model.name);
  model.group = model.api === RESPONSES ? 'codex' : 'api';
  model.input = vision ? ['text', 'image'] : ['text'];
  if (model.api === CHAT) {
    model.compat = { maxTokensField: 'max_tokens', supportsDeveloperRole: false, supportsStore: false,
      supportsReasoningEffort: model.reasoning, supportsStrictMode: false, supportsOpenAIGrammarTools: false };
  } else if (model.api === RESPONSES) {
    // Extend only known Pixel families; preserve the SDK's existing base levels and default.
    if (model.reasoning && /^(?:openai\/)?gpt-6(?:\.\d+)?-[a-z]+$/i.test(model.id)
      && familyReference(model.id)?.api === RESPONSES) model.thinkingLevelMap = extendedCodexEfforts;
    model.compat = { supportsMaxOutputTokens: true, supportsDeveloperRole: false, supportsStrictMode: false, supportsOpenAIGrammarTools: false,
      supportsAdditionalTools: false, supportsToolSearch: false, supportsMidConvoSystemMessages: false,
      supportsExplicitPromptCacheMode: false, supportsMidConvoEffort: false };
  }
  return model;
}
