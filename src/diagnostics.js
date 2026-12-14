import { walletLedger, tokenCounts } from './wallet.js';
import { cacheUsage } from './metrics.js';

// Keep only enumerated transport codes and an opaque ID actually returned by Pixel.
const NETWORK = new Set([
  'ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', 'ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET', 'PROXY_NOT_CONFIGURED',
  'CERT_HAS_EXPIRED', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'SELF_SIGNED_CERT_IN_CHAIN',
  'DEPTH_ZERO_SELF_SIGNED_CERT', 'ERR_TLS_CERT_ALTNAME_INVALID', 'ERR_SSL_WRONG_VERSION_NUMBER',
]);
const PIXEL = new Set([
  'invalid_request', 'bad_request_body', 'invalid_token', 'insufficient_user_quota', 'pre_consume_token_quota_failed',
  'access_denied', 'group_ratio_changed', 'model_price_changed', 'token_ratio_cap_exceeded', 'token_price_cap_exceeded',
  'model_not_found', 'room_member_limit_exceeded', 'rate_limit_exceeded', 'account_pool_exhausted', 'upstream_model_mismatch',
]);
export const suggestedAction = status => status === 401 ? 'AUTH' : status === 402 ? 'QUOTA' : status === 403 ? 'ACCESS'
  : status === 404 ? 'MODEL_OR_ENDPOINT' : status === 429 ? 'RATE_LIMIT' : status >= 500 ? 'UPSTREAM' : 'HTTP';
export function transportCode(error, signal) {
  if (signal?.aborted) return signal.reason?.name === 'TimeoutError' ? 'TIMEOUT' : 'ABORTED';
  const queue = [error];
  const seen = new Set();
  while (queue.length && seen.size < 16) {
    const value = queue.shift();
    if (!value || typeof value !== 'object' || seen.has(value)) continue;
    seen.add(value);
    if (value.name === 'TimeoutError') return 'TIMEOUT';
    if (NETWORK.has(value.code)) return value.code;
    queue.push(value.cause);
    if (Array.isArray(value.errors)) queue.push(...value.errors.slice(0, 8));
  }
  return 'TRANSPORT';
}
export function pixelRequestId(response, secret) {
  const id = response.headers.get('x-oneapi-request-id');
  return typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{7,95}$/.test(id)
    && !/^(sk-|nap_)/i.test(id) && !(secret && id.includes(secret)) ? id : undefined;
}
export async function boundedJson(response, maxBytes, signal) {
  return JSON.parse(await boundedText(response, maxBytes, signal));
}
async function boundedText(response, maxBytes, signal) {
  if (!response.body) throw new Error('Missing JSON body');
  const reader = response.body.getReader();
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener('abort', cancel, { once: true });
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      signal?.throwIfAborted();
      const { value, done } = await reader.read();
      signal?.throwIfAborted();
      if (done) break;
      if ((size += value.byteLength) > maxBytes) throw new Error('JSON body exceeds limit');
      chunks.push(value);
    }
    return Buffer.concat(chunks, size).toString('utf8');
  } catch (error) {
    // A cloned response may still have another reader; never await tee cancellation.
    cancel();
    throw error;
  } finally {
    signal?.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
}
export async function safeHttpError(response, trace, secret) {
  const gateway = trace && [502,503,504].includes(response.status);
  if (!gateway && !response.headers.get('content-type')?.toLowerCase().includes('application/json')) return undefined;
  try {
    const text = await boundedText(response.clone(), 16 * 1024, AbortSignal.timeout(250));
    if (gateway && /^\s*</.test(text) && text.includes('QEdge CDN')) {
      const id = /id="label-request-id"><\/span>\s*<span class="v">([a-f0-9]{16,40})<\/span>/i.exec(text)?.[1];
      if (id && !secret?.includes(id)) trace.gatewayId = id;
      return;
    }
    const body = JSON.parse(text);
    const message = body?.error?.message;
    if (gateway && typeof message === 'string' && message.length <= 1024 && !/[<>]/.test(JSON.stringify(body))
        && response.headers.get('content-type')?.toLowerCase().includes('application/json')) trace.apiError = true;
    // Keep only a veto, never an untrusted business code or message.
    if (trace && [429,502,503,504].includes(response.status)) {
      const code = body?.error?.code ?? body?.code;
      const type = body?.error?.type;
      if ((code != null && !['account_pool_exhausted','rate_limit_exceeded','server_error','overloaded_error',response.status].includes(code)) ||
          (code === 'rate_limit_exceeded' && response.status !== 429) ||
          (type === 'rate_limit_error' && response.status !== 429) ||
          ['authentication_error','permission_error','invalid_request_error','insufficient_quota'].includes(type) ||
          (typeof message === 'string' && /insufficient[_ ]quota|context[_ ]length|context window|invalid api key|余额不足|额度不足/i.test(message))) trace.noRetry = true;
    }
    if (trace && [400,422].includes(response.status) && typeof message === 'string') {
      // Never infer a limit from a requested count or a context-window error.
      const match = /\bmax_(?:output_|completion_)?tokens['"]?\s+(?:must be (?:less than or equal to|at most|<=)|cannot exceed|has a maximum of)\s+([1-9]\d{0,6})(?=\s|$|[.;](?:\s|$))/i.exec(message);
      if (match && Number(match[1]) <= 1_000_000) trace.limitHint = Number(match[1]);
    }
    return PIXEL.has(body?.error?.code) ? body.error.code : undefined;
  } catch { return undefined; }
}
function classifyFailure(trace, phase, error) {
  if (error?.code === 'TIMEOUT' && /^pi-ai stream idle timeout after \d+ms$/.test(error.message)) return 'IDLE_TIMEOUT';
  if (trace.status >= 300) return 'HTTP';
  if (trace.code === 'UND_ERR_HEADERS_TIMEOUT') return 'WAIT_RESPONSE';
  if (phase === 'preparing') return 'LOCAL';
  if (phase === 'streaming') return 'STREAM_INTERRUPTED';
  if (phase === 'waiting') return 'WAIT_RESPONSE';
  return 'CONNECTION';
}

export function recentAttempt(now = Date.now, observer) {
  const history = [];
  const ledger = walletLedger();
  let epoch = 0, failures = 0;
  return {
    confirmRoom(requestId, room) {
      if (typeof requestId !== 'string' || !requestId || typeof room !== 'string' || !/^room-[0-9]{1,20}$/.test(room)) return false;
      const matches = history.filter(item => item.requestId === requestId);
      if (matches.length !== 1 || (matches[0].room && matches[0].room !== room)) return false;
      matches[0].room = room;
      return true;
    },
    begin(context) {
      let maxIdleMs = 0, lastTick = 0, firstTextMs, usage;
      const generation = epoch, start = now();
      let trace = {}, phase = 'preparing', headersMs, first, last, count = 0, closed = false;
      const elapsed = () => Math.max(0, now() - start);
      function finish(outcome, error) {
        if (closed || generation !== epoch) return;
        closed = true;
        const durationMs = elapsed();
        if (outcome === 'failed') failures++;
        if (outcome === 'ok') failures = 0;
        const failure = outcome === 'failed' ? classifyFailure(trace, phase, error) : undefined;
        const item = {
          provider: trace.provider ?? context?.provider, model: trace.model ?? context?.model,
          status: trace.status, requestId: trace.requestId, pixelCode: trace.pixelCode,
          code: trace.code, limitHint: trace.limitHint,
          at: now(), durationMs, headersMs, firstEventMs: first,
          lastEventAgoMs: count ? Math.max(0, durationMs - last) : undefined,
          eventCount: count, consecutiveFailures: failures, failure,
          phase: outcome === 'ok' ? 'completed' : outcome === 'cancelled' ? 'cancelled' : phase,
          outcome: context ? outcome : trace.outcome,
        };
        if (failure === 'IDLE_TIMEOUT') item.code = 'TIMEOUT';
        if (trace.gatewayId) item.gatewayId = trace.gatewayId;
        if (context?.route) {
          for (const key of ['route','retryIndex','switchReason','switched','routeFailures','cooldownUntil']) item[key] = context[key];
        }
        item.effort = ['off','minimal','low','medium','high','xhigh','max'].includes(context?.effort) ? context.effort : 'default';
        item.maxIdleMs = Math.max(maxIdleMs, durationMs - lastTick);
        if (firstTextMs !== undefined) item.firstTextMs = firstTextMs;
        if (metrics) Object.assign(item, metrics);
        // A later duplicate also invalidates any earlier attribution in this window.
        if (item.requestId) for (const prior of history) {
          if (prior.requestId === item.requestId) delete prior.room;
        }
        ledger.record(context?.sessionId, item, usage);
        history.unshift(item);
        if (history.length > 20) history.pop();
      }
      // The SDK may report an abort after DSH has already declared an idle timeout.
      // Only the outer adapter knows the final outcome and which chunks reset its timer.
      function record(data) {
        trace = data;
        if (!context) finish(data.outcome === 'error' ? 'failed' : data.outcome === 'aborted' ? 'cancelled' : 'ok');
      }
      record.sent = data => { trace = data; phase = 'connecting'; };
      record.headers = data => { trace = data; headersMs = elapsed(); phase = 'waiting'; };
      // DSH arms its watchdog only while awaiting next(), never while the consumer owns a chunk.
      record.resume = () => { lastTick = elapsed(); };
      record.watchdog = () => {
        const tick = elapsed();
        maxIdleMs = Math.max(maxIdleMs, tick - lastTick);
        lastTick = tick;
        return tick;
      };
      record.chunk = chunk => {
        last = record.watchdog(); first ??= last; count++; phase = 'streaming';
        if (firstTextMs === undefined && chunk?.type === 'text-delta' && typeof chunk.text === 'string' && chunk.text.trim()) firstTextMs = last;
      };
      let metrics;
      if (observer) {
        record.observe = send => {
          metrics = { transport: 'sse', connectionReuse: 'unknown' };
          return observer.run(send, value => { metrics.connectionReuse = value; });
        };
        record.providerEvent = event => {
          if (!metrics || closed || generation !== epoch) return;
          if (event?.type === 'response.output_text.delta' && typeof event.delta === 'string' && event.delta.trim()) metrics.firstTextMs ??= elapsed();
          if (event?.type === 'response.completed') {
            usage = tokenCounts(event.response?.usage);
            Object.assign(metrics, cacheUsage(event.response?.usage));
          }
        };
      }
      record.finish = finish;
      return record;
    },
    get: () => history[0],
    history: () => history.slice(),
    wallet: ledger.snapshot,
    clear() { epoch++; failures = 0; history.length = 0; ledger.clear(); },
  };
}
