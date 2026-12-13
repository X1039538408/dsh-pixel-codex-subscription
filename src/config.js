import z from '@deepseek-ai/schemastery';
import { Agent, EnvHttpProxyAgent, fetch as undiciFetch } from 'undici';
import { CATALOG, DEFAULT_MODELS, validateModels } from './catalog.js';
import { validateCustom } from './dynamic.js';

export const HOSTS = Object.freeze(['cn.ai-pixel.online', 'api.ai-pixel.online']);
export const DEFAULT_BASE = 'https://cn.ai-pixel.online/v1';
export const PRIVATE_REF = 'PIXEL_CODEX_SUBSCRIPTION_API_KEY';
export const NATIVE_REF = 'PIXEL_API_KEY';

export const IDLE_MINUTES = Object.freeze([2, 3, 5, 10, 20, 30]);
const DEFAULT_IDLE = 10;
// Leave deadline ownership to the DSH chunk watchdog, not Undici's 5-minute default.
export const NETWORK_GUARD_MS = (Math.max(...IDLE_MINUTES) + 1) * 60_000;
const DEFAULT_RECOVERY = Object.freeze({
  enabled: true, mode: 'conservative', maxRetries: 2, failover: true, threshold: 3, cooldownMinutes: 5,
});
const recoveryChoices = {
  enabled: [true, false], mode: ['conservative', 'balanced', 'aggressive'], maxRetries: [1, 2, 3],
  failover: [true, false], threshold: [2, 3, 5], cooldownMinutes: [1, 5, 10, 30],
};
const recoveryFields = Object.entries(recoveryChoices);

export function validateRecovery(value) {
  const invalid = () => Object.assign(new TypeError('Invalid Pixel recovery configuration'), { code: 'INVALID_RECOVERY' });
  if (!value || typeof value !== 'object' || Array.isArray(value) || Reflect.ownKeys(value).length !== recoveryFields.length) throw invalid();
  const result = {};
  for (const [key, choices] of recoveryFields) {
    const field = Object.getOwnPropertyDescriptor(value, key);
    if (!field?.enumerable || !choices.includes(field.value)) throw invalid();
    result[key] = field.value;
  }
  return Object.freeze(result);
}

export const Config = z.object({
  // Wrap the whole policy so a hot update replaces all six fields together.
  recovery: z.object(Object.fromEntries(recoveryFields.map(([key, choices]) => [
    key, (typeof choices[0] === 'boolean' ? z.boolean() : z.union(choices.map(value => z.const(value)))).required(),
  ]))).default({ ...DEFAULT_RECOVERY }).volatile(),
  streamIdleTimeoutMinutes: z.number().default(DEFAULT_IDLE).volatile(),
  customModels: z.array(z.object({
    id: z.string(), name: z.string(), api: z.string(), contextWindow: z.number(), maxTokens: z.number(),
    vision: z.boolean(), reasoning: z.boolean(),
  })).default([]).volatile(),
  hiddenModels: z.array(z.string()).default([]).volatile(),
  modelLimits: z.array(z.object({id:z.string(),contextWindow:z.number(),maxTokens:z.number()})).default([]).volatile(),
  baseURL: z.string(),
  proxyMode: z.union(['direct', 'environment'].map(value => z.const(value))).default('direct'),
  verbosity: z.union(['low', 'medium', 'high'].map(value => z.const(value))).default('low'),
  enabledModels: z.array(z.string()).default([...DEFAULT_MODELS.enabledModels]).volatile(),
  enabledApiModels: z.array(z.string()).default([...DEFAULT_MODELS.enabledApiModels]).volatile(),
});

export function normalizeConfig(input = {}, { loopback = false } = {}) {
  const read = (name, fallback) => {
    const raw = input[name];
    return (typeof raw?.get === 'function' ? raw.get() : raw) ?? fallback;
  };
  const proxyMode = read('proxyMode', 'direct');
  const configuredBase = read('baseURL', proxyMode === 'environment' ? 'https://api.ai-pixel.online/v1' : DEFAULT_BASE);
  const url = new URL(configuredBase);
  const approved = url.protocol === 'https:' && !url.port && HOSTS.includes(url.hostname);
  const local = loopback && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((!approved && !local) || url.username || url.password || url.search || url.hash || !['/', '/v1', '/v1/'].includes(url.pathname)) {
    throw new Error('Pixel base URL must point to an approved Pixel host and the /v1 API root');
  }
  const verbosity = read('verbosity', 'low');
  if (!['direct', 'environment'].includes(proxyMode) || !['low', 'medium', 'high'].includes(verbosity)) throw new Error('Invalid Pixel transport configuration');
  const custom = read('customModels', []);
  const hidden = read('hiddenModels', []);
  if (!Array.isArray(custom) || custom.length > 512 || !Array.isArray(hidden)) throw new Error('Invalid Pixel model configuration');
  const customModels = custom.map(row => Object.freeze(validateCustom(row, { saved: true })));
  const ids = new Set([...CATALOG, ...customModels].map(row => row.id));
  if (ids.size !== CATALOG.length + custom.length || new Set(hidden).size !== hidden.length || hidden.some(id => !ids.has(id))) {
    throw new Error('Invalid Pixel model identities');
  }
  // Persist only explicit bounds confirmed alongside a saved model; zero means unspecified.
  const bounds = read('modelLimits', []);
  if (!Array.isArray(bounds) || bounds.length > customModels.length || new Set(bounds.map(r=>r.id)).size !== bounds.length) throw new Error('Invalid Pixel limits');
  const modelLimits = bounds.map(({id,contextWindow,maxTokens}) => {
    const row = customModels.find(m=>m.id===id);
    if (!row || !Number.isSafeInteger(contextWindow) || !Number.isSafeInteger(maxTokens) || contextWindow<0 || maxTokens<0 ||
        contextWindow>10_000_000 || maxTokens>1_000_000 || (contextWindow && row.contextWindow>contextWindow) || (maxTokens && row.maxTokens>maxTokens)) throw new Error('Invalid Pixel limits');
    return Object.freeze({id,contextWindow,maxTokens});
  });
  const streamIdleTimeoutMinutes = read('streamIdleTimeoutMinutes', DEFAULT_IDLE);
  if (!IDLE_MINUTES.includes(streamIdleTimeoutMinutes)) throw new Error('Invalid Pixel idle timeout');
  return Object.freeze({
    streamIdleTimeoutMinutes,
    recovery: validateRecovery(read('recovery', DEFAULT_RECOVERY)),
    modelLimits: Object.freeze(modelLimits),
    customModels: Object.freeze(customModels), hiddenModels: Object.freeze([...hidden]),
    baseURL: `${url.origin}/v1`, proxyMode, verbosity,
    enabledModels: Object.freeze(validateModels('codex', read('enabledModels', DEFAULT_MODELS.enabledModels))),
    enabledApiModels: Object.freeze(validateModels('api', read('enabledApiModels', DEFAULT_MODELS.enabledApiModels))),
  });
}

export function createTransport(proxyMode) {
  const limits = { headersTimeout: NETWORK_GUARD_MS, bodyTimeout: NETWORK_GUARD_MS };
  const dispatcher = proxyMode === 'environment' ? new EnvHttpProxyAgent(limits) : new Agent(limits);
  return {
    fetch: (input, init) => undiciFetch(input, { ...init, dispatcher }),
    close: () => dispatcher?.destroy(),
  };
}
