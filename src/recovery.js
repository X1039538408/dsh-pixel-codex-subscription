import { setTimeout as sleep } from 'node:timers/promises';
import { createHash } from 'node:crypto';
import { LlmError } from '@deepseek-ai/dsh-llm';
import { HOSTS } from './config.js';

const beforeSend = new Set(['ENOTFOUND','EAI_AGAIN','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH','UND_ERR_CONNECT_TIMEOUT']);
const other = route => route === 'cn' ? 'api' : 'cn';
const host = route => HOSTS[route === 'cn' ? 0 : 1];
const wait = (ms, signal) => sleep(ms, undefined, { signal });

function retryAfter(value, now) {
  if (value == null) return undefined;
  const ms = /^\d+$/.test(value) ? Number(value) * 1000 :
    /^[A-Z][a-z]{2}, .* GMT$/.test(value) ? Math.max(0, Date.parse(value) - now) : NaN;
  return ms >= 0 && ms <= 60_000 ? ms : Infinity;
}

function classify(trace, error) {
  if (!trace || trace.noRetry || trace.limitHint || (trace.pixelCode && !['rate_limit_exceeded','account_pool_exhausted'].includes(trace.pixelCode))) return;
  if (!trace.status && beforeSend.has(trace.code)) return 'CONNECT';
  if (trace.status === 429) return 'RATE_LIMIT';
  if ([502,503,504].includes(trace.status)) return 'HTTP';
  if ((!trace.status || trace.status === 200) && error?.code === 'TIMEOUT' && /^pi-ai stream idle timeout after \d+ms$/.test(error.message)) return 'IDLE_TIMEOUT';
}

export function createRecovery({ baseURL, policy, alternate, now = Date.now, pause = wait }) {
  const primary = new URL(baseURL).hostname === HOSTS[0] ? 'cn' : 'api';
  if (baseURL !== `https://${host(primary)}/v1`) throw new Error('Invalid Pixel recovery endpoint');
  let health = new Map(), keyEpoch = 0;
  function state(route) {
    let value = health.get(route);
    if (!value || (value.cooldownUntil && value.cooldownUntil <= now())) {
      value = { routeFailures: 0, cooldownUntil: 0 };
      health.set(route, value);
    }
    return value;
  }
  function update(route, outcome, reason, cfg) {
    const row = state(route);
    if (outcome === 'ok') { row.routeFailures = 0; row.cooldownUntil = 0; }
    else if (outcome === 'failed' && reason && reason !== 'RATE_LIMIT' && !row.cooldownUntil) {
      if (++row.routeFailures >= cfg.threshold) row.cooldownUntil = now() + cfg.cooldownMinutes * 60_000;
    }
    return row;
  }
  async function* run(options, begin, open) {
    const cfg = policy(), generation = health, epoch = keyEpoch, signal = options.signal;
    const canSwitch = cfg.enabled && cfg.failover;
    let route = primary, switchReason, switched = false, fingerprint;
    if (canSwitch && state(primary).cooldownUntil && !state(other(primary)).cooldownUntil) {
      route = other(primary); switchReason = 'COOLDOWN'; switched = true;
    }
    for (let retryIndex = 0; ; retryIndex++) {
      if (retryIndex && (signal?.aborted || generation !== health)) throw new LlmError('Pixel retry cancelled', 'ABORTED');
      const context = { sessionId: options.sessionId, provider: options.provider, model: options.model, effort: options.reasoningEffort, route, retryIndex, switchReason, switched };
      const record = begin(context);
      record.gatewaySummary = () => {
        const mode = !cfg.enabled ? '自动重试已关闭' : cfg.mode === 'conservative' ? '保守模式不重试网关错误' : retryIndex >= cfg.maxRetries ? '已达重试上限' : '';
        return [route === 'cn' ? '国内线路' : '国际线路', switched && '已切线', `已重试 ${retryIndex} 次`, mode].filter(Boolean).join(' · ');
      };
      let trace, emitted = false, terminal, error, done = false;
      const sent = record.sent;
      record.sent = data => { trace = data; sent(data); };
      record.output = () => { emitted = true; };
      // Never replay a different credential, session, or request body after an async gap.
      record.dispatch = (fetch, endpoint, init) => {
        if (epoch !== keyEpoch || (retryIndex && generation !== health) || signal?.aborted || init.signal?.aborted) throw new Error('Pixel request cancelled');
        const url = new URL(endpoint);
        if (url.origin !== `https://${host(primary)}`) throw new Error('Unexpected Pixel origin');
        if (cfg.enabled) {
          const digest = createHash('sha256').update(JSON.stringify([endpoint, init.headers])).update(init.body).digest('hex');
          fingerprint ??= digest;
          if (digest !== fingerprint) throw new Error('Pixel retry inputs changed');
        }
        if (route === primary) return fetch(endpoint, init);
        url.hostname = host(route);
        record.endpoint = url.href;
        return alternate(url.href, init);
      };
      const usage = [];
      try {
        try {
          for await (const chunk of open(record)) {
            if (chunk.type === 'finish') { terminal = chunk; break; }
            if (chunk.type === 'usage') { record.watchdog?.(); usage.push(chunk); continue; }
            emitted = true;
            record.chunk(chunk);
            try { yield chunk; } finally { record.resume?.(); }
          }
        } catch (cause) { error = cause; }
        const kind = terminal?.reason.kind;
        const cancelled = signal?.aborted || kind === 'aborted' || error?.code === 'ABORTED';
        const outcome = cancelled ? 'cancelled' : error || kind === 'error' ? 'failed' : 'ok';
        const reason = outcome === 'failed' ? classify(trace, error) : undefined;
        if (generation === health && cfg.enabled) Object.assign(context, update(route, outcome, reason, cfg));
        record.finish(outcome, error);
        done = true;
        const delay = retryAfter(trace?.retryAfter, now());
        const allowed = reason === 'CONNECT' || (cfg.mode !== 'conservative' &&
          (reason === 'HTTP' || (reason === 'RATE_LIMIT' && delay !== undefined) ||
          (reason === 'IDLE_TIMEOUT' && cfg.mode === 'aggressive')));
        const usedTokens = usage.some(chunk => Object.values(chunk.usage ?? {}).some(value => value > 0));
        const bothCooling = canSwitch && state(route).cooldownUntil && state(other(route)).cooldownUntil;
        if (!cfg.enabled || emitted || usedTokens || bothCooling || !allowed || delay === Infinity || retryIndex >= cfg.maxRetries || generation !== health) {
          yield* usage;
          if (error) throw error;
          if (terminal) yield terminal;
          return;
        }
        try { await pause(Math.max(delay ?? 0, 1000 * 2 ** retryIndex), signal); }
        catch (cause) {
          if (signal?.aborted) throw new LlmError('Pixel retry cancelled', 'ABORTED');
          throw cause;
        }
        switchReason = reason;
        switched = canSwitch && reason !== 'RATE_LIMIT' && generation === health && !state(other(route)).cooldownUntil;
        if (switched) route = other(route);
      } finally {
        if (!done) record.finish('cancelled');
      }
    }
  }
  return { run, health: () => [...health.keys()].map(route => ({route, ...state(route)})), reset({ credentials = true } = {}) {
    health = new Map();
    if (credentials) keyEpoch++;
  } };
}
