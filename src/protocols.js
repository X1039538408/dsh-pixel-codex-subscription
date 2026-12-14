import { createHash } from 'node:crypto';
import { createProvider, lazyStream } from '@earendil-works/pi-ai';
import { anthropicMessagesApi } from '@earendil-works/pi-ai/api/anthropic-messages.lazy';
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy';
import { openAIResponsesApi } from '@earendil-works/pi-ai/api/openai-responses.lazy';
import { CATALOG, DISPLAY, PROVIDERS } from './catalog.js';
import { toCatalog } from './dynamic.js';
import { withEfforts } from './efforts.js';
import { normalizeConfig } from './config.js';
import { pixelRequestId, safeHttpError, transportCode, suggestedAction } from './diagnostics.js';

// DSH drops explicit off from SimpleStreamOptions; the host can mark it locally.
// pixelFetch builds fresh headers and never sends the marker upstream.
export const PIXEL_KIMI_OFF = 'x-dsh-pixel-kimi-off';

const CODEX_ORIGINATOR = 'codex_cli_rs';
const CODEX_USER_AGENT = `${CODEX_ORIGINATOR}/0.167.0 (Windows 10.0.19045; x86_64) WindowsTerminal`;
const SESSION_NAMESPACE = 'dsh-pixel-codex-subscription/v1\0';
// The SDKs require local auth material to construct a request. They never receive the Pixel key.
const SDK_PLACEHOLDER = 'pixel-transport-placeholder';
const ZERO_COST = Object.freeze({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
const CHAT = 'openai-completions';
const MESSAGES = 'anthropic-messages';
const RESPONSES = 'openai-responses';
const protocols = {
  [RESPONSES]: { create: openAIResponsesApi, path: '/responses' },
  [CHAT]: { create: openAICompletionsApi, path: '/chat/completions' },
  // The pinned Anthropic SDK supplies the version prefix and uses its beta Messages resource.
  [MESSAGES]: { create: anthropicMessagesApi, path: '/messages?beta=true' },
};

function hasKey(value) {
  return typeof value === 'string' && /^[A-Za-z0-9._~+/\-]+=*$/.test(value);
}

function codexSessionId(sessionId) {
  if (typeof sessionId !== 'string' || !sessionId) return undefined;
  const bytes = createHash('sha256').update(SESSION_NAMESPACE + sessionId).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function attributionUserAgent(headers, apiKey) {
  for (const [name, value] of Object.entries(headers ?? {})) {
    if (name.toLowerCase() === 'user-agent' && typeof value === 'string' && /^[\x20-\x7e]+$/.test(value) && !value.includes(apiKey)) {
      return value;
    }
  }
  return 'pixel-api';
}

const redact = (text, apiKey) => typeof text === 'string' ? text.replaceAll(apiKey, '[redacted]') : text;

function pixelFetch(fetch, endpoint, api, apiKey, session, userAgent, trace, record) {
  let sent = false;
  return async (input, init) => {
    // Accept only the pinned SDK's exact protocol route, not just any same-origin URL.
    if (String(input) !== endpoint || init?.method !== 'POST') throw new Error('Unexpected Pixel SDK endpoint');
    if (sent) throw new Error('Pixel transport allows one SDK attempt');
    sent = true;
    const header = {
      accept: 'text/event-stream',
      'content-type': 'application/json',
      'user-agent': userAgent,
      authorization: `Bearer ${apiKey}`,
    };
    if (api === RESPONSES) {
      header.originator = CODEX_ORIGINATOR;
      header['openai-beta'] = 'responses=experimental';
      if (session) {
        header['session-id'] = session;
        header['x-client-request-id'] = session;
      }
    } else if (api === MESSAGES) {
      header['anthropic-version'] = '2023-06-01';
    }
    let response;
    try {
      // Rebuild, rather than merge, to strip SDK/env-derived auth, cookies, organization,
      // project, routing, and identity headers. Set redirect per-request before passing the Key.
      record?.sent?.(trace);
      const request = {
        method: 'POST', body: init.body, signal: init.signal, headers: header,
        redirect: 'manual', credentials: 'omit',
      };
      const send = () => record?.dispatch ? record.dispatch(fetch, endpoint, request) : fetch(endpoint, request);
      response = await (api === RESPONSES && record?.observe ? record.observe(send) : send());
    } catch (error) {
      trace.code = transportCode(error, init.signal);
      // A diagnostic code can represent just one branch of an aggregate failure.
      if (record?.dispatch) {
        let cause = error;
        for (let i = 0; cause && i < 16; i++, cause = cause.cause) {
          if (cause.errors || (cause.code && cause.code !== trace.code)) trace.noRetry = true;
        }
        if (cause) trace.noRetry = true;
      }
      throw new Error(trace.code === 'TRANSPORT' ? 'fetch failed' : `fetch failed (${trace.code})`);
    }
    if (response.redirected || (response.url && response.url !== (record?.endpoint ?? endpoint))) {
      await response.body?.cancel().catch(() => {});
      throw new Error('Unexpected Pixel response endpoint');
    }
    trace.status = response.status;
    if (record?.dispatch && !response.ok) trace.retryAfter = response.headers.get('retry-after');
    trace.requestId = pixelRequestId(response, apiKey);
    record?.headers?.(trace);
    if (!response.ok) {
      trace.code = suggestedAction(response.status);
      trace.pixelCode = await safeHttpError(response, trace, apiKey);
      const gateway = [502,503,504].includes(response.status);
      if ((gateway && !trace.apiError) || /text\/html|application\/xhtml/i.test(response.headers.get('content-type') ?? '')) {
        // Do not pass the CDN page, headers or status text into SDK error messages.
        void response.body?.cancel().catch(() => {});
        const message = [gateway ? 'Pixel 网关异常' : 'Pixel 返回了网页而非接口数据',
          gateway && record?.gatewaySummary?.(), trace.pixelCode && `Pixel ${trace.pixelCode}`,
          trace.gatewayId && `CDN 请求 ID ${trace.gatewayId}`,
          trace.noRetry || !gateway ? '请检查连接诊断。' : '请稍后再试，持续失败请联系 Pixel。'].filter(Boolean).join(' · ');
        return new Response(message, {status:response.status});
      }
    }
    return response;
  };
}

function codexPayload(payload, verbosity) {
  // pi-ai already normalized legacy prompts, transcript system updates and tools.
  // Move the resolved leading system item outside input without touching replay items.
  const [first] = payload.input;
  const hasInstructions = first?.role === 'system' || first?.role === 'developer';
  return {
    ...payload,
    input: hasInstructions ? payload.input.slice(1) : payload.input,
    instructions: (hasInstructions && first.content) || 'You are a helpful assistant.',
    tool_choice: payload.tool_choice ?? 'auto',
    parallel_tool_calls: true,
    text: { verbosity },
    include: ['reasoning.encrypted_content'],
  };
}

async function* redactErrors(stream, apiKey, trace, record) {
  for await (const event of stream) {
    if (!['start', 'error', 'done'].includes(event.type)) record?.output?.();
    if (event.type === 'error') {
      // pi-ai shares the final message with prior partial events. Sanitize it in place
      // before forwarding the terminal event (and its result) to the caller.
      const details = [trace.pixelCode, trace.requestId && `Pixel 请求 ID ${trace.requestId}`].filter(Boolean);
      event.error.errorMessage = [redact(event.error.errorMessage, apiKey), ...details].filter(Boolean).join(' · ');
      if (event.error.rawStopReason) event.error.rawStopReason = redact(event.error.rawStopReason, apiKey);
      const outcome = event.reason === 'aborted' ? 'aborted' : 'error';
      record?.({ ...trace, code: trace.code ?? (outcome === 'aborted' ? 'ABORTED' : 'STREAM_ERROR'), outcome });
    } else if (event.type === 'done') {
      record?.({ ...trace, outcome: 'completed' });
    }
    yield event;
  }
}

function protocolAdapter(api, models, baseURL, verbosity, fetch, beginAttempt) {
  const protocol = protocols[api];
  const sdk = protocol.create();
  const endpoint = `${baseURL}${protocol.path}`;
  const run = (method, model, context, options = {}) => lazyStream(model, async () => {
    if (options.signal?.aborted) throw new Error('Pixel request aborted');
    // Caller models can be clones; match identity but take all transport data from the catalog.
    const catalogModel = models.get(model.id);
    if (!catalogModel || model.api !== api || model.provider !== catalogModel.provider || model.baseUrl !== catalogModel.baseUrl) {
      throw new Error('Model is not configured for this Pixel transport');
    }
    const apiKey = options.apiKey;
    if (!hasKey(apiKey)) throw new Error('An explicit Pixel API Key is required');
    const trace = { provider: catalogModel.provider, model: catalogModel.id };
    const record = beginAttempt?.();
    const codex = api === RESPONSES;
    const session = codex ? codexSessionId(options.sessionId) : undefined;
    const userAgent = codex ? CODEX_USER_AGENT : attributionUserAgent(options.headers, apiKey);
    const builtin = CATALOG.some(row => row.id === catalogModel.id);
    const kimi = api === CHAT && builtin;
    const kimiOff = kimi && catalogModel.thinkingLevelMap.off !== null && options.headers?.[PIXEL_KIMI_OFF] === '1';
    const requested = kimiOff ? 'off' : (options.reasoning ?? options.reasoningEffort);
    if (requested !== undefined && catalogModel.reasoning && !catalogModel.thinkingLevelMap?.[requested]) {
      throw new Error('Unsupported Pixel reasoning effort');
    }
    const reasoning = !catalogModel.reasoning ? undefined : (requested ?? (kimi && catalogModel.thinkingLevelMap.low ? 'low' : undefined));
    // Explicit allowlist: do not pass request-owned onPayload, transport, fetch, env,
    // identity, client, retry count, or arbitrary headers into the SDK.
    const sdkOptions = {
      apiKey: SDK_PLACEHOLDER,
      fetch: pixelFetch(fetch, endpoint, api, apiKey, session, userAgent, trace, record),
      signal: options.signal,
      maxTokens: options.maxTokens > catalogModel.maxTokens ? catalogModel.maxTokens : options.maxTokens,
      temperature: options.temperature,
      toolChoice: options.toolChoice,
      timeoutMs: options.timeoutMs,
      maxRetries: 0,
      cacheRetention: codex ? 'short' : 'none',
      disableContinuation: true,
      ...(codex && record?.providerEvent ? { onProviderStreamEvent: record.providerEvent } : {}),
      sessionId: session,
      ...(api === MESSAGES ? {
        thinkingEnabled: false,
        onPayload: builtin ? payload => ({ ...payload, thinking: { type: 'disabled' } }) : undefined,
      } : {
        reasoning,
        reasoningEffort: reasoning === 'off' ? undefined : reasoning,
        onPayload: codex && builtin ? payload => codexPayload(payload, verbosity) : undefined,
      }),
    };
    const sdkModel = api === MESSAGES ? { ...catalogModel, baseUrl: new URL(baseURL).origin } : catalogModel;
    return redactErrors(sdk[method](sdkModel, context, sdkOptions), apiKey, trace, record);
  }, undefined, options.signal);
  return {
    stream: (model, context, options) => run('stream', model, context, options),
    streamSimple: (model, context, options) => run('streamSimple', model, context, options),
  };
}

export function createPixelProvider(config, group, { fetch = globalThis.fetch, beginAttempt } = {}) {
  if (!Object.hasOwn(PROVIDERS, group)) throw new Error('Invalid Pixel provider group');
  if (typeof fetch !== 'function') throw new Error('Pixel transport requires a fetch function');
  // Host configuration has a production-only allowlist. Explicit loopback support here
  // permits offline SDK fixtures without permitting arbitrary network destinations.
  const normalized = normalizeConfig(config, { loopback: true });
  const { baseURL, verbosity } = normalized;
  const id = PROVIDERS[group];
  // Visibility belongs to the adapter's listModels, never the dispatch catalog.
  const catalog = [...CATALOG, ...normalized.customModels.map(toCatalog)];
  const models = new Map(catalog.filter(row => row.group === group).map(row => withEfforts(row, normalized.modelEfforts)).map(({ group: _group, ...row }) => [
    row.id, Object.freeze({ ...row, provider: id, baseUrl: baseURL, cost: ZERO_COST }),
  ]));
  const apis = group === 'codex' ? [RESPONSES] : [CHAT, MESSAGES];
  return createProvider({
    id,
    name: DISPLAY[group],
    baseUrl: baseURL,
    auth: {
      apiKey: {
        name: 'Pixel API Key',
        // pi-ai passes both explicit overrides and stored credentials through this resolver.
        // Do not return the credential as auth: Models keeps only a caller's apiKey override.
        resolve: ({ credential }) => hasKey(credential?.key) ? { auth: {}, source: 'External Pixel auth' } : undefined,
      },
    },
    models: [...models.values()],
    api: Object.fromEntries(apis.map(api => [api, protocolAdapter(api, models, baseURL, verbosity, fetch, beginAttempt)])),
  });
}
