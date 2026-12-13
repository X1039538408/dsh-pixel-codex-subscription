import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import * as llm from '@deepseek-ai/dsh-llm';
import * as credentialsApi from '@deepseek-ai/dsh-credentials';
const { LlmError, resolveRetryPolicy } = llm;
// DSH 0.3 moved API key validation to the credential service.
const normalizeApiKey = credentialsApi.normalizeApiKey ?? llm.normalizeApiKey;
if (typeof normalizeApiKey !== 'function') throw new Error('DSH API key validator unavailable');
import { PiAiAdapter } from '@deepseek-ai/dsh-llm-pi-ai';
import { DISPLAY, GROUPS, MODEL_FIELD, PROVIDERS, validateModels } from './catalog.js';
import { modelStatus, createManagement } from './management.js';
import { modelName } from './model-name.js';
import { createPricing } from './pricing.js';
import { localCatalog } from './enrich.js';
import { createRecovery } from './recovery.js';
import { Config, validateRecovery, IDLE_MINUTES, NETWORK_GUARD_MS, NATIVE_REF, PRIVATE_REF, createTransport, normalizeConfig } from './config.js';
import { createPixelProvider, PIXEL_KIMI_OFF } from './protocols.js';
import { ReadError, createReadOnlyService } from './read-only.js';
import { recentAttempt } from './diagnostics.js';
import { createObserver, summarize, stability } from './metrics.js';
import { createProbe } from './probe.js';
import { createProbeWire } from './probe-wire.js';
import { logCredential, lookupRoom, validLogToken } from './room.js';

export { Config };
export const name = 'pixel-codex-subscription';
export const CHANNEL = '/pixel-codex-subscription';
export const inject = ['llm', 'credentials', 'settings'];
const retryPolicy = resolveRetryPolicy({ mode: 'normal', maxRetries: 0 }, name);

function validKey(value) {
  if (typeof value !== 'string' || value.length > 512) return undefined;
  const checked = normalizeApiKey(value);
  return checked.ok && checked.value.startsWith('sk-') && checked.value.length > 3 ? checked.value : undefined;
}

export function credentialAccess(credentials) {
  const validate = raw => {
    const key = validKey(raw);
    if (!key) throw new ReadError('INVALID_KEY', '请输入有效的 Pixel sk- 密钥。');
    return key;
  };
  return {
    validate,
    async read() {
      for (const ref of [PRIVATE_REF, NATIVE_REF]) {
        const key = validKey((await credentials.resolve(ref))?.value);
        if (key) return key;
      }
    },
    async write(raw) {
      await credentials.set(PRIVATE_REF, validate(raw));
    },
  };
}

const IMAGE_BYTE_LIMIT = 3 * 1024 * 1024;

export function profileFor(config, group, fetch, beginAttempt) {
  const provider = PROVIDERS[group];
  const normalized = normalizeConfig(config, { loopback: true });
  const piProvider = createPixelProvider(normalized, group, { fetch, beginAttempt });
  return Object.freeze({
    provider, displayName: DISPLAY[group], piProvider,
    visible: new Set(modelStatus(normalized).models.filter(row => row.group === group && row.enabled).map(row => row.id)),
    configuredMaxTokens: new Map(piProvider.getModels().map(model => [model.id, model.maxTokens])),
    modelErrors: new Map(),
    cacheRetention: group === 'codex' ? 'short' : 'none',
    transport: 'sse', timeoutMs: NETWORK_GUARD_MS,
    streamIdleTimeoutMs: normalized.streamIdleTimeoutMinutes * 60_000,
    maxRequestImageBytes: 20 * 1024 * 1024, requestImagePixelBudget: 1_500_000,
    // Pixel constructs resolved profiles directly, bypassing the host's defaults.
    requestImageMaxBytes: IMAGE_BYTE_LIMIT, // DSH 0.2
    maxImageBytes: IMAGE_BYTE_LIMIT, requestImageBudgetCount: 20, // DSH 0.3
    retryPolicy,
  });
}

export function createPixelAdapter(profiles, keys, resolveAttachments = () => undefined, tracking) {
  const reasoningOff = new AsyncLocalStorage();
  class PixelAdapter extends PiAiAdapter {
    async listModels(provider) {
      const rows = await super.listModels(provider);
      const visible = profiles().get(provider)?.visible;
      return rows.filter(row => visible?.has(row.id));
    }
    stream(options) {
      if (!tracking?.recovery) return this.open(options, super.stream(options));
      const frozen = super.prepareCall(options.provider, options.model, options.signal);
      return this.fromSnapshot(options, frozen);
    }
    async *fromSnapshot(options, frozen) {
      const prepared = await frozen;
      yield* this.run(options, prepared);
    }
    async prepareCall(provider, model, signal) {
      const prepared = await super.prepareCall(provider, model, signal);
      return { ...prepared, stream: options => this.run(options, prepared) };
    }
    run(options, prepared) {
      if (!tracking?.recovery) return this.open(options, prepared.stream(options));
      return tracking.recovery.run(options, tracking.begin, record => this.open(options, prepared.stream(options), record));
    }
    async *open(options, stream, attempt) {
      const off = options.provider === PROVIDERS.api && options.model === 'kimi-k3.1-pro' && options.reasoningEffort === 'off';
      const local = attempt ? undefined : tracking?.begin({ sessionId: options.sessionId, provider: options.provider, model: options.model, effort: options.reasoningEffort });
      const iterator = stream[Symbol.asyncIterator]();
      try {
        for (;;) {
          const next = () => reasoningOff.run(off, () => iterator.next());
          const event = await (tracking ? tracking.scope.run(attempt ?? local, next) : next());
          if (event.done) { local?.finish?.('ok'); return; }
          if (local && event.value.type === 'finish') {
            const kind = event.value.reason.kind;
            local.finish?.(kind === 'aborted' ? 'cancelled' : kind === 'error' ? 'failed' : 'ok');
          } else if (event.value.type === 'usage') local?.watchdog?.();
          else local?.chunk?.(event.value);
          try { yield event.value; } finally { local?.resume?.(); }
        }
      } catch (error) {
        local?.finish?.(options.signal?.aborted || error?.code === 'ABORTED' ? 'cancelled' : 'failed', error);
        throw error;
      } finally {
        local?.finish?.('cancelled');
        await iterator.return?.();
      }
    }
  }
  return new PixelAdapter({
    profiles, resolveAttachments,
    prepareHeaders(_request, headers) {
      if (reasoningOff.getStore() === true) headers.set(PIXEL_KIMI_OFF, '1');
      return headers;
    },
    async resolveApiKey() {
      let key;
      try { key = await keys.read(); }
      catch { throw new LlmError('Could not read the Pixel credential', 'AUTH_FAILED'); }
      if (!key) throw new LlmError('Set the Pixel API Key in Pixel settings', 'MISSING_CREDENTIAL');
      return key;
    },
  });
}

const failure = (code, message) => ({ ok: false, code, message });
const reply = value => ({ ok: true, value });

export function createRpcHandler({ label = modelName, pricing = createPricing(), probe, keys, status, setModels, setIdle, setRecovery, reads, management, manage, diagnostics, onKeySaved = () => {} }) {
  let keyWrites=Promise.resolve();
  function saveKey(raw,signal) {
    const operation=keyWrites.then(async()=>{
      const key=keys.validate(raw);
      const directory=await management.verify(key,signal);
      signal?.throwIfAborted();
      await keys.write(key);
      onKeySaved();
      management.accept(key,directory);
      let current;
      try { current=await status(); } catch { /* The verified save remains successful; the client can retry status. */ }
      return {ok:true,...(current && {status:current}),directory};
    });
    keyWrites=operation.catch(()=>{});
    return operation;
  }
  return async (method, payload, signal, peer) => {
    if (peer?.principal?.kind !== 'owner') return reply(failure('ACCESS_DENIED', '仅 DSH 所有者可访问 Pixel 配置。'));
    if (method !== 'settings' || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return reply(failure('INVALID_REQUEST', '无效的 Pixel 配置操作。'));
    }
    try {
      signal?.throwIfAborted();
      switch (payload.action) {
        case 'status': return reply({ ok: true, status: await status() });
        case 'setRecovery': {
          let recovery;
          try { recovery = validateRecovery(payload.recovery); }
          catch { return reply(failure('INVALID_RECOVERY', '请选择有效的重试和切线设置。')); }
          await setRecovery(recovery);
          return reply({ ok: true, status: await status() });
        }
        case 'setStreamIdleTimeout':
          if (!IDLE_MINUTES.includes(payload.minutes)) return reply(failure('INVALID_TIMEOUT', '请选择支持的超时档位。'));
          await setIdle(payload.minutes);
          return reply({ ok: true, status: await status() });
        case 'setKey': return reply(await saveKey(payload.key,signal));
        case 'pricing': return reply({ ok: true, ...await pricing({ force: payload.force === true }) });
        case 'discoverModels': return reply({ ok: true, ...await management.refresh(signal) });
        case 'manageModels':
          await manage(payload);
          return reply({ ok: true, status: await status() });
        case 'setModels': {
          let enabled;
          try { enabled = validateModels(payload.group, payload.enabled); }
          catch { return reply(failure('INVALID_MODELS', '模型组、模型 ID 或启用数量无效。')); }
          await setModels(payload.group, enabled);
          return reply({ ok: true, status: await status() });
        }
        case 'diagnose': {
          if (!diagnostics) break;
          return reply({ ok: true, diagnostic: await reads.diagnose(await keys.read(), signal) });
        }
        case 'diagnoseHandshake':
          if (!probe || Object.keys(payload).length !== 1) break;
          return reply({ ok:true, result: await probe.handshake(signal) });
        case 'prepareTransportProbe':
        case 'startTransportProbe':
        case 'transportProbeStatus':
        case 'cancelTransportProbe': {
          const allowed = payload.action === 'startTransportProbe' ? ['ticket','confirmed'] : payload.action === 'cancelTransportProbe' ? ['runId'] : [];
          if (!probe || Object.keys(payload).some(k => k !== 'action' && !allowed.includes(k))) break;
          const result = payload.action === 'prepareTransportProbe' ? await probe.prepare() :
            payload.action === 'startTransportProbe' ? probe.start(payload) :
            payload.action === 'cancelTransportProbe' ? probe.cancel(payload) : probe.status();
          return reply({ ok:true, ...result });
        }
        case 'walletLocal':
        case 'wallet': {
          const { sessionId } = payload;
          if (!diagnostics || typeof sessionId !== 'string' || !sessionId.trim() || sessionId.length > 256 ||
              Object.keys(payload).some(k => k !== 'action' && k !== 'sessionId')) break;
          const key = await keys.read();
          if (!key) return reply(failure('MISSING_CREDENTIAL', '请先配置 Pixel API Key。'));
          const snapshot = diagnostics.recent.wallet(sessionId);
          const summarize = result => {
            const wallet = snapshot.summary(result);
            if (!wallet.latest?.model) return wallet;
            const displayName = label(wallet.latest.model);
            return displayName === wallet.latest.model ? wallet : { ...wallet, latest: { ...wallet.latest, displayName } };
          };
          if (payload.action === 'walletLocal') {
            return reply({ ok: true, wallet: summarize({ state: 'local', byId: new Map() }) });
          }
          const token = await diagnostics.logCredential.read();
          const read = diagnostics.billing ?? (await import('./billing.js')).readBilling;
          const result = await read(diagnostics.fetch, token, snapshot.ids, signal);
          if (key !== await keys.read() || token !== await diagnostics.logCredential.read() || !snapshot.current()) {
            return reply(failure('WALLET_CHANGED', '钱包数据已变化，请刷新。'));
          }
          return reply({ ok: true, wallet: summarize(result) });
        }
        case 'latestRequest': {
          if (!diagnostics) break;
          const logTokenConfigured = Boolean(await diagnostics.logCredential.read());
          const history = diagnostics.recent.history();
          return reply({ ok: true, attempt: diagnostics.recent.get(), history, routes: diagnostics.health?.(), metrics: summarize(history), stability: stability(history, diagnostics.idle?.() ?? 10), logTokenConfigured });
        }
        case 'setLogToken': {
          if (!diagnostics) break;
          const token = validLogToken(payload.token);
          if (!token) return reply(failure('INVALID_LOG_TOKEN', '请输入 Pixel 只读访问令牌。'));
          await diagnostics.logCredential.write(token);
          return reply({ ok: true });
        }
        case 'clearLogToken': {
          if (!diagnostics) break;
          await diagnostics.logCredential.clear();
          return reply({ ok: true });
        }
        case 'lookupRoom': {
          if (!diagnostics) break;
          const attempt = diagnostics.recent.get();
          if (!attempt?.requestId) return reply({ ok: true, room: { state: 'no_request' } });
          if (payload.requestId !== attempt.requestId) return reply({ ok: true, room: { state: 'changed' } });
          const token = await diagnostics.logCredential.read();
          const room = await lookupRoom(diagnostics.fetch, token, attempt, signal);
          const currentToken = await diagnostics.logCredential.read();
          if (attempt !== diagnostics.recent.get() || token !== currentToken) {
            return reply({ ok: true, room: { state: 'changed' } });
          }
          if (room.state === 'confirmed' && diagnostics.recent.confirmRoom?.(attempt.requestId, room.room) === false) {
            return reply({ ok:true, room:{state:'duplicate'}, requestId:attempt.requestId });
          }
          return reply({ ok: true, room, requestId: attempt.requestId,
            stability: stability(diagnostics.recent.history(), diagnostics.idle?.() ?? 10) });
        }
        case 'checkModels':
        case 'balance': {
          const key = await keys.read();
          if (!key) return reply(failure('MISSING_CREDENTIAL', '请先配置 Pixel API Key。'));
          if (payload.action === 'balance') return reply({ ok: true, balance: await reads.balance(key, signal) });
          const identity = createHash('sha256').update(key).digest('hex');
          return reply({ ok: true, checks: await reads.checkModels(key, identity, signal) });
        }
        default: break;
      }
      return reply(failure('INVALID_REQUEST', '无效的 Pixel 配置操作。'));
    } catch (error) {
      // Never return raw errors from credentials, fetch, or the settings service.
      if (error instanceof ReadError) return reply(failure(error.code, error.message));
      return reply(failure('OPERATION_FAILED', 'Pixel 配置操作没有完成，请重试。'));
    }
  };
}

export function apply(ctx, input) {
  const initial = normalizeConfig(input);
  const transport = createTransport(initial.proxyMode);
  const observe = createObserver();
  const recent = recentAttempt(Date.now, observe);
  const scope = new AsyncLocalStorage();
  const readTracker = () => scope.getStore();
  const keys = credentialAccess(ctx.credentials);
  let config = initial;
  const diagnostics = { recent, health: () => recovery.health(), idle: () => config.streamIdleTimeoutMinutes, fetch: transport.fetch, logCredential: logCredential(ctx.credentials) };
  ctx.on('credentials/reference-updated', ref => {
    if (ref === PRIVATE_REF || ref === NATIVE_REF) { recent.clear(); observe.reset(); probe.reset(); recovery.reset(); management.reset(); }
  });
  const reads = createReadOnlyService({ baseURL: initial.baseURL, fetch: transport.fetch });
  const entries = new Map();
  const occupied = new Set();
  let backup;
  const recovery = createRecovery({ baseURL: initial.baseURL, policy: () => config.recovery,
    alternate(url, init) {
      backup ??= createTransport(initial.baseURL === 'https://cn.ai-pixel.online/v1' ? 'environment' : 'direct');
      return backup.fetch(url, init);
    },
  });
  const management = createManagement({ keys, reads, config: () => config, local: localCatalog(ctx.llm) });
  // Legacy group disable is distinct from hiding every row in the new manager.
  const registered = (cfg, group) => cfg[MODEL_FIELD[group]].length > 0 || cfg.customModels.some(row => (row.api === 'openai-responses' ? 'codex' : 'api') === group);
  const groupState = (cfg, group) => JSON.stringify([registered(cfg, group), modelStatus(cfg).models.filter(row => row.group === group)]);

  const probe = createProbe({ keys, diagnostics, observe, createWire: createProbeWire,
    config: () => entries.get('codex')?.active ? config : undefined });
  ctx.effect(() => () => {
    recovery.reset(); recent.clear(); observe.close();
    return Promise.all([probe.reset(), transport.close(), backup?.close()]);
  });
  ctx.effect(() => ctx.settings.configure({ auto: false }, ctx.fiber));
  for (const group of GROUPS) {
    const provider = PROVIDERS[group];
    if (ctx.llm.listProviders().some(row => row.id === provider)) {
      occupied.add(group);
      ctx.logger.warn('Pixel did not register %s: this route is already in use', provider);
      continue;
    }
    const entry = { profiles: new Map([[provider, profileFor(config, group, transport.fetch, readTracker)]]), active: true };
    const adapter = createPixelAdapter(() => entry.profiles, keys, () => ctx.get('attachments'), { scope, begin: recent.begin, recovery });
    entry.handle = ctx.llm.registerAdapter([provider], adapter);
    entries.set(group, entry);
    if (!registered(config, group)) {
      entry.handle.replace([]);
      entry.active = false;
    }
  }

  function sync() {
    const next = normalizeConfig(input);
    for (const [group, entry] of entries) {
      const sameModels = groupState(next, group) === groupState(config, group);
      if (sameModels && next.streamIdleTimeoutMinutes === config.streamIdleTimeoutMinutes) continue;
      const provider = PROVIDERS[group];
      const previous = entry.profiles;
      entry.profiles = new Map([[provider, profileFor(next, group, transport.fetch, readTracker)]]);
      // No registration churn for timeout-only changes. Prepared calls keep their snapshot.
      if (sameModels) continue;
      try {
        entry.handle.replace(registered(next, group) ? [provider] : []);
        entry.active = registered(next, group);
      } catch (error) {
        entry.profiles = previous;
        if (error instanceof LlmError && error.code === 'DUPLICATE_ADAPTER') occupied.add(group);
        throw error;
      }
    }
    if (JSON.stringify(next.recovery) !== JSON.stringify(config.recovery)) recovery.reset({ credentials: false });
    if (JSON.stringify(next) !== JSON.stringify(config)) probe.reset();
    config = next;
  }

  // Volatile configuration is DSH-owned; validate before the editor commits it.
  ctx.on('internal/config', (fiber, next) => {
    const raw = next();
    if (fiber === ctx.fiber) normalizeConfig(Config(raw));
    return raw;
  });
  ctx.on('loader/volatile-update', () => {
    try { sync(); } catch { ctx.logger.warn('Pixel model selection could not be refreshed'); }
  });

  let writes = Promise.resolve();
  function setModels(group, enabled) {
    const operation = writes.then(async () => {
      const provider = PROVIDERS[group];
      const entry = entries.get(group);
      if (!entry || (enabled.length && !entry.active && ctx.llm.listProviders().some(row => row.id === provider))) {
        throw new ReadError('ROUTE_IN_USE', '此路由由其他供应商管理。');
      }
      await ctx.settings.update(ctx.fiber.entry.options.id, { [MODEL_FIELD[group]]: enabled });
      sync();
    });
    writes = operation.catch(() => {});
    return operation;
  }

  function manage(command) {
    const operation = writes.then(async () => {
      const patch = await management.patch(command);
      const next = normalizeConfig({ ...config, ...patch });
      if (modelStatus(next).revision === modelStatus(config).revision) return;
      for (const group of GROUPS) {
        if (groupState(next,group) === groupState(config,group)) continue;
        const entry = entries.get(group);
        if (!entry || (!entry.active && ctx.llm.listProviders().some(row => row.id === PROVIDERS[group]))) {
          throw new ReadError('ROUTE_IN_USE', '此路由由其他供应商管理。');
        }
      }
      await ctx.settings.update(ctx.fiber.entry.options.id, patch);
      sync();
      if (modelStatus(config).revision !== modelStatus(next).revision) throw new ReadError('STALE_CONFIG','请重新读取设置。');
    });
    writes = operation.catch(() => {});
    return operation;
  }
  function setIdle(minutes) {
    const operation = writes.then(async () => {
      if (config.streamIdleTimeoutMinutes === minutes) return;
      await ctx.settings.update(ctx.fiber.entry.options.id, { streamIdleTimeoutMinutes: minutes });
      sync();
      if (config.streamIdleTimeoutMinutes !== minutes) throw new ReadError('STALE_CONFIG', '请重新读取设置。');
    });
    writes = operation.catch(() => {});
    return operation;
  }
  function setRecovery(value) {
    const operation = writes.then(async () => {
      await ctx.settings.update(ctx.fiber.entry.options.id, { recovery: value });
      sync();
      if (Object.keys(value).some(key => config.recovery[key] !== value[key])) throw new ReadError('STALE_CONFIG', '请重新读取设置。');
    });
    writes = operation.catch(() => {});
    return operation;
  }
  const handler = createRpcHandler({ label: id => modelName(id, config.customModels.find(m => m.id === id)?.name), probe, keys, reads, setRecovery, setIdle, setModels, management, manage, diagnostics, onKeySaved() {
    observe.reset(); probe.reset();
    management.reset();
    recovery.reset();
    recent.clear();
    for (const [group, entry] of entries) {
      if (!entry.active) continue;
      try { entry.handle.replace([PROVIDERS[group]]); }
      catch { ctx.logger.warn('Pixel model list could not be refreshed after saving the Key'); }
    }
  }, async status() {
    const state=modelStatus(config);
    const configured=Boolean(await keys.read());
    const last=recent.get();
    const affected=last?.limitHint && state.models.find(row=>row.custom && row.id===last.model && PROVIDERS[row.group]===last.provider);
    if (affected && last.limitHint<affected.maxTokens) affected.limitHint=last.limitHint;
    return {
      recovery: config.recovery,
      streamIdleTimeoutMinutes: config.streamIdleTimeoutMinutes,
      configured,
      endpoint: { baseURL: initial.baseURL, proxyMode: initial.proxyMode },
      logTokenConfigured: Boolean(await diagnostics.logCredential.read()),
      ...state, ...(configured ? {} : {models: []}), publicPricing: true,
      groups: Object.fromEntries(GROUPS.map(group => [group, {
        provider: PROVIDERS[group], registered: entries.get(group)?.active === true, canConfigure: entries.has(group) && !occupied.has(group),
      }])),
    };
  } });

  // Use the plugin's own web-capable context; no change to DSH's Connection entry.
  ctx.inject(['connection', 'webServer'], webCtx => {
    webCtx.connection.register(webCtx, CHANNEL, handler);
  });
}
