import z from '@deepseek-ai/schemastery';
import { Agent, EnvHttpProxyAgent, fetch as undiciFetch } from 'undici';
import { CATALOG, DEFAULT_MODELS, validateModels } from './catalog.js';
import { validateCustom } from './dynamic.js';
import { validateEfforts } from './efforts.js';

export const HOSTS = Object.freeze(['cn.ai-pixel.online', 'api.ai-pixel.online']);
export const DEFAULT_BASE = 'https://cn.ai-pixel.online/v1';
const PROXY_MODES = Object.freeze(['system', 'direct', 'environment']);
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
  modelEfforts: z.array(z.object({ id: z.string(), efforts: z.array(z.string()) })).default([]).volatile(),
  modelLimits: z.array(z.object({id:z.string(),contextWindow:z.number(),maxTokens:z.number()})).default([]).volatile(),
  baseURL: z.string(),
  proxyMode: z.union(PROXY_MODES.map(value => z.const(value))).default('system'),
  verbosity: z.union(['low', 'medium', 'high'].map(value => z.const(value))).default('low'),
  enabledModels: z.array(z.string()).default([]).volatile(),
  enabledApiModels: z.array(z.string()).default([]).volatile(),
});

export function normalizeConfig(input = {}, { loopback = false } = {}) {
  const read = (name, fallback) => {
    const raw = input[name];
    return (typeof raw?.get === 'function' ? raw.get() : raw) ?? fallback;
  };
  const proxyMode = read('proxyMode', 'system');
  const configuredBase = read('baseURL', proxyMode === 'environment' ? 'https://api.ai-pixel.online/v1' : DEFAULT_BASE);
  const url = new URL(configuredBase);
  const approved = url.protocol === 'https:' && !url.port && HOSTS.includes(url.hostname);
  const local = loopback && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((!approved && !local) || url.username || url.password || url.search || url.hash || !['/', '/v1', '/v1/'].includes(url.pathname)) {
    throw new Error('Pixel base URL must point to an approved Pixel host and the /v1 API root');
  }
  const verbosity = read('verbosity', 'low');
  if (!PROXY_MODES.includes(proxyMode) || !['low', 'medium', 'high'].includes(verbosity)) throw new Error('Invalid Pixel transport configuration');
  const custom = read('customModels', []);
  const hidden = read('hiddenModels', []);
  if (!Array.isArray(custom) || custom.length > 512 || !Array.isArray(hidden)) throw new Error('Invalid Pixel model configuration');
  const customModels = custom.map(row => Object.freeze(validateCustom(row, { saved: true })));
  const ids = new Set([...CATALOG, ...customModels].map(row => row.id));
  if (ids.size !== CATALOG.length + custom.length || new Set(hidden).size !== hidden.length || hidden.some(id => !ids.has(id))) {
    throw new Error('Invalid Pixel model identities');
  }
  const selections = read('modelEfforts', []);
  if (!Array.isArray(selections) || selections.length > ids.size || new Set(selections.map(r => r.id)).size !== selections.length) throw new Error('Invalid Pixel effort selections');
  const models = new Map([...CATALOG, ...customModels].map(row => [row.id, row]));
  const modelEfforts = selections.map(({ id, efforts }) => {
    if (!models.has(id)) throw new Error('Unknown Pixel model');
    return Object.freeze({ id, efforts: validateEfforts(models.get(id), efforts) });
  });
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
    modelEfforts: Object.freeze(modelEfforts),
    customModels: Object.freeze(customModels), hiddenModels: Object.freeze([...hidden]),
    baseURL: `${url.origin}/v1`, proxyMode, verbosity,
    enabledModels: Object.freeze(validateModels('codex', read('enabledModels', []))),
    enabledApiModels: Object.freeze(validateModels('api', read('enabledApiModels', []))),
  });
}

function proxyEnvironment(env) {
  return {
    httpProxy: env.http_proxy ?? env.HTTP_PROXY ?? '',
    httpsProxy: env.https_proxy ?? env.HTTPS_PROXY ?? '',
    noProxy: env.no_proxy ?? env.NO_PROXY ?? '',
  };
}

function hasApplicableProxy(url, env) {
  const { protocol } = url instanceof URL ? url : new URL(url);
  const { httpProxy, httpsProxy } = proxyEnvironment(env);
  return protocol === 'http:' ? Boolean(httpProxy)
    : protocol === 'https:' ? Boolean(httpsProxy || httpProxy) : false;
}

function missingProxyError() {
  return Object.assign(new Error('Pixel environment proxy is not configured'), { code: 'PROXY_NOT_CONFIGURED' });
}

function createDispatcher(proxyMode, env, options = {}) {
  const limits = { headersTimeout: NETWORK_GUARD_MS, bodyTimeout: NETWORK_GUARD_MS, ...options };
  if (!PROXY_MODES.includes(proxyMode)) throw new Error('Invalid Pixel transport configuration');
  if (proxyMode === 'direct') return new Agent(limits);
  return new EnvHttpProxyAgent({ ...limits, ...proxyEnvironment(env) });
}

export function createTransport(proxyMode, env = process.env) {
  const dispatcher = createDispatcher(proxyMode, env);
  return {
    fetch(input, init) {
      if (proxyMode === 'environment') {
        try {
          const url = input instanceof URL ? input : new URL(typeof input === 'string' ? input : input.url);
          if (!hasApplicableProxy(url, env)) return Promise.reject(missingProxyError());
        } catch (error) {
          return Promise.reject(error);
        }
      }
      return undiciFetch(input, { ...init, dispatcher });
    },
    close: () => dispatcher?.destroy(),
  };
}

export function createProxyDispatcher(proxyMode, baseURL, env = process.env, options) {
  if (proxyMode === 'environment' && !hasApplicableProxy(new URL(baseURL), env)) throw missingProxyError();
  return createDispatcher(proxyMode, env, options);
}
