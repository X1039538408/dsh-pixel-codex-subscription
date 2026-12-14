import { randomUUID } from 'node:crypto';
import { fetch, WebSocket } from 'undici';
import { createProxyDispatcher } from './config.js';
import { pixelRequestId } from './diagnostics.js';

const failure = code => Object.assign(new Error(code), { code });
const count = n => Number.isSafeInteger(n) && n >= 0;
const LIMIT = 512 * 1024;
function classify(status, error) {
  const code = error?.code ?? error?.type;
  if (status === 401 || ['invalid_token', 'invalid_api_key', 'authentication_error'].includes(code)) return 'AUTH';
  if (status === 402 || ['insufficient_user_quota', 'pre_consume_token_quota_failed', 'insufficient_quota'].includes(code)) return 'QUOTA';
  if (status === 403 || ['permission_error', 'access_denied'].includes(code)) return 'ACCESS';
  if (status === 429 || ['rate_limit_exceeded', 'rate_limit_error'].includes(code)) return 'RATE_LIMIT';
  return status >= 500 ? 'TRANSPORT' : 'PROTOCOL';
}

// Reduce dispatcher errors immediately; never retain response headers, messages or causes.
function networkCode(error) {
  for (let depth = 0; error && depth < 4; depth++, error = error.cause) {
    const code = error.code;
    if (typeof code !== 'string') continue;
    if (['ENOTFOUND','EAI_AGAIN','EAI_FAIL','ENODATA'].includes(code)) return 'DNS';
    if (['ECONNREFUSED','ECONNRESET','ETIMEDOUT','ENETUNREACH','EHOSTUNREACH','EPIPE','UND_ERR_CONNECT_TIMEOUT'].includes(code)) return 'TCP';
    if (/^(?:ERR_TLS_|ERR_SSL_|CERT_|DEPTH_ZERO_SELF_SIGNED_CERT|SELF_SIGNED_CERT_IN_CHAIN|UNABLE_TO_VERIFY_|UNABLE_TO_GET_ISSUER_|EPROTO$)/.test(code)) return 'TLS';
    if (code === 'PROXY_NOT_CONFIGURED') return code;
    if (['ERR_INVALID_URL','ERR_INVALID_ARG_TYPE','UND_ERR_INVALID_ARG'].includes(code)) return 'CLIENT';
  }
  return 'TRANSPORT';
}

// A terminal event and a real text delta are required; never retain the generated content.
function measure() {
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  let firstTextMs, size = 0;
  return data => {
    if (typeof data !== 'string' || (size += data.length) > LIMIT) throw failure('PROTOCOL');
    if (data === '[DONE]') throw failure('INCOMPLETE');
    let event;
    try { event = JSON.parse(data); } catch { throw failure('PROTOCOL'); }
    if (typeof event?.type !== 'string') throw failure('PROTOCOL');
    const response = event.response;
    if (event.type === 'error' || event.type === 'response.failed' || response?.error) {
      throw failure(classify(event.status ?? event.status_code, response?.error ?? event.error ?? event));
    }
    if (event.type === 'response.incomplete' || event.type === 'response.cancelled') throw failure('INCOMPLETE');
    if (event.type === 'response.output_text.delta' && typeof event.delta === 'string' && event.delta.trim()) firstTextMs ??= elapsed();
    if (event.type !== 'response.completed') return;
    if (firstTextMs === undefined || (response?.status && response.status !== 'completed')) throw failure('INCOMPLETE');
    const result = { firstTextMs, durationMs: elapsed() };
    const input = response?.usage?.input_tokens, cached = response?.usage?.input_tokens_details?.cached_tokens;
    if (count(input)) result.inputTokens = input;
    if (count(cached) && (!count(input) || cached <= input)) result.cachedTokens = cached;
    return result;
  };
}

async function readSse(body, accept) {
  const decoder = new TextDecoder();
  let rest = '', bytes = 0, data = [], result;
  for await (const chunk of body) {
    if ((bytes += chunk.byteLength) > LIMIT) throw failure('PROTOCOL');
    const lines = (rest + decoder.decode(chunk, { stream: true })).split(/\r?\n/);
    rest = lines.pop();
    for (const line of lines) {
      if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
      if (!line && data.length) {
        // Freeze timing at completion but drain the HTTP body to preserve keep-alive.
        result ??= accept(data.join('\n'));
        data = [];
      }
    }
  }
  if (!result) throw failure('INCOMPLETE');
  return result;
}

// Inspect only a bounded prefix, never propagate gateway text or parsed error objects.
async function httpFailure({ status, body }) {
  const fallback = classify(status);
  if (!body) return fallback;
  if (['AUTH', 'QUOTA', 'ACCESS', 'RATE_LIMIT'].includes(fallback)) {
    void body.cancel().catch(() => {});
    return fallback;
  }
  let remaining = 16384, text = '';
  const decoder = new TextDecoder();
  try {
    for await (const chunk of body) {
      text += decoder.decode(chunk.subarray(0, remaining), { stream: true });
      remaining -= chunk.length;
      if (remaining <= 0) break;
    }
  } catch { /* Keep the HTTP status and any already received classification evidence. */ }
  if (/quota|insufficient[_ -]balance|额度不足|余额不足|配额不足/i.test(text)) return 'QUOTA';
  if (/authenticat|unauthorized|invalid[_ -](?:api[_ -]?key|token)|无效的令牌|鉴权失败/i.test(text)) return 'AUTH';
  if (/rate[_ -]?limit|too many requests|限流|请求过于频繁/i.test(text)) return 'RATE_LIMIT';
  if (/access[_ -]denied|permission[_ -](?:denied|error)|forbidden|无权访问/i.test(text)) return 'ACCESS';
  return fallback;
}

// Fetch can internally redispatch a 421. Fence every individual POST/upgrade, not the pool.
function once(agent, hooks = {}) {
  let sent = false;
  return { dispatch(options, handler) {
    if (sent) throw failure('PROTOCOL');
    sent = true;
    for (const name of Object.keys(hooks)) {
      const next = handler[name];
      handler[name] = function (...args) { hooks[name](...args); return next.apply(this, args); };
    }
    return agent.dispatch({ ...options, idempotent: false }, handler);
  } };
}

export function createProbeWire({ baseURL, proxyMode = 'direct', key, model, observe, env = process.env }) {
  const url = `${baseURL.replace(/\/$/, '')}/responses`;
  // Each transport is a separate measurement group, even within a single probe run.
  function group(websocket) {
    const session = randomUUID();
    const headers = { authorization: `Bearer ${key}`, 'session-id': session, 'x-client-request-id': session,
      originator: 'codex_cli_rs', 'user-agent': 'codex_cli_rs/0.167.0 (Windows 10.0.19045; x86_64) WindowsTerminal' };
    const body = JSON.stringify({ ...(websocket && { type: 'response.create' }), model, store: false,
      ...(!websocket && { stream: true }), prompt_cache_key: session, max_output_tokens: 64,
      reasoning: { effort: 'none' }, instructions: 'Reply with only OK.',
      input: [{ role: 'user', content: [{ type: 'input_text', text: 'OK' }] }] });
    return { headers, body };
  }
  const httpGroup = group(false), wsGroup = group(true);
  const agent = createProxyDispatcher(proxyMode, baseURL, env, { connections: 1, pipelining: 1 });
  let ws, socket, attempted = false, used = false, busy = false, closed = false, interrupt;

  async function sse(signal, charge) {
    let connectionReuse = 'unknown';
    const accept = measure();
    let sent = false;
    const send = () => {
      if (signal?.aborted || closed) throw failure('DISCONNECTED');
      if (sent) throw failure('PROTOCOL');
      sent = true;
      charge();
      return fetch(url, { dispatcher: once(agent), method: 'POST', redirect: 'manual', credentials: 'omit', signal,
        headers: { ...httpGroup.headers, 'openai-beta': 'responses=experimental', accept: 'text/event-stream', 'content-type': 'application/json' }, body: httpGroup.body });
    };
    const response = await (observe ? observe.run(send, value => {
      connectionReuse = ['first', 'reused'].includes(value) ? value : 'unknown';
    }) : send());
    if (!response.ok) throw failure(await httpFailure(response));
    if (!response.body || !/^text\/event-stream(?:;|$)/i.test(response.headers.get('content-type') ?? '')) {
      void response.body?.cancel().catch(() => {});
      throw failure(classify(response.status));
    }
    const requestId = pixelRequestId(response, key);
    const result = await readSse(response.body, accept);
    return { ...result, connectionReuse, ...(requestId && { requestId }) };
  }

  // An upgraded socket no longer belongs to the HTTP agent. Destroy it on cancellation
  // or failure so late frames can never be attributed to the next measurement.
  function exchange(signal, charge) {
    return new Promise((resolve, reject) => {
      let status, accept, network;
      function handshakeFailure(error) {
        if (!Number.isInteger(status) || status < 100 || status > 599) return fail(network ?? networkCode(error));
        const code = classify(status);
        fail(code === 'PROTOCOL' ? 'UPGRADE' : code, status);
      }
      const abort = () => fail('DISCONNECTED');
      const clear = () => {
        signal?.removeEventListener('abort', abort);
        interrupt = undefined;
        if (ws) ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      };
      function fail(code, httpStatus) {
        clear();
        ws?.close(); socket?.destroy();
        const error = failure(code);
        if (httpStatus !== undefined) error.httpStatus = httpStatus;
        reject(error);
      }
      const done = value => { clear(); resolve(value); };
      try {
        if (!charge) {
          const dispatcher = once(agent, {
            onHeaders: code => { if (code >= 200) status = code; },
            onError: error => { network ??= networkCode(error); },
            onUpgrade: (code, _headers, stream) => { status = code; socket = stream; if (closed || signal?.aborted) stream.destroy(); },
          });
          ws = new WebSocket(url.replace(/^http/, 'ws'), { dispatcher,
            headers: { ...wsGroup.headers, 'openai-beta': 'responses_websockets=2026-02-06' } });
          ws.onopen = () => done();
        }
        interrupt = abort;
        signal?.addEventListener('abort', abort, { once: true });
        ws.onerror = event => charge ? fail('DISCONNECTED') : handshakeFailure(event.error);
        ws.onclose = abort;
        if (!charge) return;
        const connectionReuse = used ? 'reused' : 'first';
        accept = measure();
        ws.onmessage = event => {
          try {
            const result = accept(event.data);
            if (result) done({ ...result, connectionReuse });
          } catch (error) { fail(error.code ?? 'PROTOCOL'); }
        };
        charge();
        ws.send(wsGroup.body);
        used = true;
      } catch { fail(charge ? 'TRANSPORT' : 'CLIENT'); }
    });
  }

  return {
    async connect(signal) {
      if (closed || attempted || busy || signal?.aborted) throw failure('DISCONNECTED');
      attempted = busy = true;
      try { await exchange(signal); } finally { busy = false; }
    },
    async generate(transport, signal, charge) {
      if (closed || signal?.aborted) throw failure('DISCONNECTED');
      if (busy || typeof charge !== 'function' || !['ws', 'sse'].includes(transport)) throw failure('PROTOCOL');
      if (transport === 'ws' && ws?.readyState !== WebSocket.OPEN) throw failure('DISCONNECTED');
      busy = true;
      try { return await (transport === 'ws' ? exchange(signal, charge) : sse(signal, charge)); }
      catch (error) {
        if (signal?.aborted || closed) throw failure('DISCONNECTED');
        throw failure(['AUTH', 'QUOTA', 'ACCESS', 'RATE_LIMIT', 'PROTOCOL', 'INCOMPLETE', 'DISCONNECTED'].includes(error?.code) ? error.code : 'TRANSPORT');
      } finally { busy = false; }
    },
    async close() {
      if (closed) return;
      closed = true;
      interrupt?.(); ws?.close(); socket?.destroy();
      await agent.destroy();
    },
  };
}
