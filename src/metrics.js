import { AsyncLocalStorage } from 'node:async_hooks';
import { channel } from 'node:diagnostics_channel';
import { IDLE_MINUTES } from './config.js';

const validMs = n => Number.isFinite(n) && n >= 0;
const succeeded = row => row.outcome === 'ok';

function grouped(rows, field) {
  const buckets = new Map();
  for (const row of rows) {
    const name = row[field];
    if (typeof name !== 'string' || !name) continue;
    if (!buckets.has(name)) buckets.set(name, { name, total: 0, success: 0 });
    const bucket = buckets.get(name);
    bucket.total++;
    if (succeeded(row)) bucket.success++;
  }
  return [...buckets.values()];
}

// Never shorten an idle deadline on the strength of a short, censored window.
function recommendIdle(rows, idleMinutes) {
  const index = IDLE_MINUTES.indexOf(idleMinutes);
  if (index < 0 || index === IDLE_MINUTES.length - 1) return;
  const completed = rows.filter(succeeded);
  if (completed.length < 10) return;
  const limit = idleMinutes * 60_000;
  const near = completed.some(r => r.maxIdleMs >= limit * 0.8);
  const timeouts = rows.filter(r => r.failure === 'IDLE_TIMEOUT' && Math.abs(r.maxIdleMs - limit) <= limit * 0.1);
  if (near || timeouts.length >= 2) return IDLE_MINUTES[index + 1];
}

export function stability(history, idleMinutes) {
  const rows = history.slice(0, 20);
  const successful = rows.filter(succeeded);
  const text = successful.map(r => r.firstTextMs).filter(validMs).sort((a,b) => a-b);
  const percentile = p => text[Math.ceil(p * text.length) - 1];
  const measured = rows.filter(r => validMs(r.maxIdleMs));
  const recommendedMinutes = recommendIdle(measured, idleMinutes);
  let input = 0, cached = 0, longCacheSamples = 0;
  for (const {inputTokens, cachedTokens} of successful) {
    if (!Number.isSafeInteger(inputTokens) || inputTokens < 1024 || !Number.isSafeInteger(cachedTokens) || cachedTokens < 0 || cachedTokens > inputTokens) continue;
    input += inputTokens; cached += cachedTokens; longCacheSamples++;
  }
  return {
    total: rows.length, success: successful.length,
    ...(text.length && { p50Ms: percentile(0.50), p95Ms: percentile(0.95) }),
    ...(measured.length && { maxIdleMs: Math.max(...measured.map(r => r.maxIdleMs)) }),
    ...(recommendedMinutes && { recommendedMinutes }),
    longCacheSamples, ...(input && { longCachePercent: 100 * cached / input }),
    models: grouped(rows, 'model'), efforts: grouped(rows, 'effort'), rooms: grouped(rows, 'room'),
  };
}

// Scope only the dispatch. sendHeaders may run later in another request's context.
export function createObserver() {
  const scope = new AsyncLocalStorage();
  const created = channel('undici:request:create');
  const sent = channel('undici:client:sendHeaders');
  let pending = new WeakMap(), sockets = new WeakMap();
  function capture({ request }) {
    const callback = scope.getStore();
    if (callback && request?.method === 'POST' && request.path === '/v1/responses') pending.set(request, callback);
  }
  function identify({ request, socket }) {
    const callback = pending.get(request);
    if (!callback || !socket || typeof socket !== 'object') return;
    pending.delete(request);
    try {
      const origin = String(request.origin);
      const reused = sockets.get(socket) === origin;
      sockets.set(socket, origin);
      callback(reused ? 'reused' : 'first');
    } catch { /* Diagnostics must never break a stream. */ }
  }
  created.subscribe(capture);
  sent.subscribe(identify);
  function reset() { pending = new WeakMap(); sockets = new WeakMap(); }
  return {
    run: (fn, callback) => scope.run(callback, fn), reset,
    close() { created.unsubscribe(capture); sent.unsubscribe(identify); scope.disable(); reset(); },
  };
}

export function cacheUsage(usage) {
  const inputTokens = usage?.input_tokens, cachedTokens = usage?.input_tokens_details?.cached_tokens;
  if (Number.isSafeInteger(inputTokens) && inputTokens > 0 && Number.isSafeInteger(cachedTokens) && cachedTokens >= 0 && cachedTokens <= inputTokens) {
    return { inputTokens, cachedTokens };
  }
}

export function summarize(history) {
  const rows = history.filter(row => row.transport === 'sse');
  let input = 0, cached = 0, cacheSamples = 0, known = 0, reused = 0;
  for (const row of rows) {
    if (row.connectionReuse === 'reused') reused++;
    if (['first', 'reused'].includes(row.connectionReuse)) known++;
    if (row.outcome !== 'ok' || !row.inputTokens || row.cachedTokens == null) continue;
    input += row.inputTokens; cached += row.cachedTokens; cacheSamples++;
  }
  return { samples: rows.length, known, reused, cacheSamples, ...(input && { cachePercent: 100 * cached / input }) };
}
