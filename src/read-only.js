import { CATALOG } from './catalog.js';
import { boundedJson, pixelRequestId, safeHttpError, transportCode, suggestedAction } from './diagnostics.js';

export class ReadError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const MAX_BYTES = 2 * 1024 * 1024;
const endpoint = Object.freeze({ models: '/models', balance: '/user/balance' });
const endpointTypes = Object.freeze({
  'openai-responses': ['openai-response', 'openai-responses', 'responses'],
  'openai-completions': ['openai', 'openai-completions'],
  'anthropic-messages': ['anthropic', 'anthropic-messages'],
});

async function readJson(baseURL, fetch, key, action, signal, trace) {
  let response;
  const timeout = AbortSignal.timeout(12_000);
  const bounded = signal ? AbortSignal.any([signal, timeout]) : timeout;
  try {
    const path = typeof action === 'string' ? endpoint[action] : `/models/${encodeURIComponent(action.id)}`;
    response = await fetch(`${baseURL}${path}`, {
      method: 'GET', headers: { ...(key ? { authorization: `Bearer ${key}` } : {}), accept: 'application/json' },
      redirect: 'error', signal: bounded,
    });
  } catch (error) {
    if (trace) trace.code = transportCode(error, bounded);
    throw new ReadError('NETWORK', 'Pixel 只读接口暂不可用。');
  }
  if (trace) {
    trace.status = response.status;
    trace.requestId = pixelRequestId(response, key);
    if (!response.ok) {
      trace.code = suggestedAction(response.status);
      trace.pixelCode = await safeHttpError(response);
    }
  }
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => {});
    if (response.status === 401 || response.status === 403) throw new ReadError('AUTH', 'Pixel 拒绝当前 Key 访问该接口。');
    throw new ReadError('UPSTREAM', 'Pixel 未返回可读取的结果。');
  }
  try { return await boundedJson(response, MAX_BYTES, bounded); }
  catch (error) {
    if (trace && bounded.aborted) trace.code = transportCode(error, bounded);
    throw new ReadError('UPSTREAM', 'Pixel 返回了不可识别的数据。');
  }
}

export function describeAvailability(body) {
  if (!Array.isArray(body?.data)) throw new ReadError('UPSTREAM', 'Pixel 未返回模型列表。');
  const rows = new Map(body.data.filter(row => typeof row?.id === 'string').map(row => [row.id, row]));
  return CATALOG.map(({ id, group, api }) => {
    const row = rows.get(id);
    const types = row?.supported_endpoint_types ?? row?.supported_endpoint;
    const validTypes = Array.isArray(types) && types.length > 0 && types.every(type => typeof type === 'string');
    const code = !row ? 'NOT_LISTED' : !validTypes ? 'LISTED'
      : endpointTypes[api].some(type => types.includes(type)) ? 'ACCESSIBLE' : 'PROTOCOL_NOT_LISTED';
    return { id, group, code, available: code === 'ACCESSIBLE' || code === 'LISTED' };
  });
}

export function describeBalance(body) {
  if (body?.is_available !== true || !Array.isArray(body.balance_infos)) {
    throw new ReadError('BALANCE_UNAVAILABLE', '没有可读取的钱包余额，请检查 Key 的额度查询权限。');
  }
  for (const wanted of ['CNY', 'USD']) {
    for (const row of body.balance_infos) {
      const raw = row?.total_balance;
      if (row?.currency === wanted && (typeof raw === 'number' || (typeof raw === 'string' && /^[+-]?\d+(\.\d+)?$/.test(raw))) && Number.isFinite(Number(raw))) {
        return { amount: Number(raw), currency: wanted, scope: 'wallet' };
      }
    }
  }
  throw new ReadError('BALANCE_UNAVAILABLE', 'Pixel 没有提供受支持的余额币种或数值。');
}

export function createReadOnlyService({ baseURL, fetch }) {
  // Cache only safe model-list projections, keyed by an opaque digest supplied by the caller.
  let snapshot;
  return {
    directory(key, signal) { return readJson(baseURL, fetch, key, 'models', signal); },
    async detail(key, id, signal) {
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9._:/-]{0,127}$/i.test(id) || id.includes('..')) throw new ReadError('INVALID_MODEL','模型 ID 无效。');
      const body = await readJson(baseURL, fetch, key, {id}, signal);
      const row = body?.data ?? body;
      return row?.id === id ? row : undefined;
    },
    async checkModels(key, identity, signal) {
      if (snapshot?.identity === identity && Date.now() < snapshot.expires) return snapshot.checks;
      const checks = describeAvailability(await readJson(baseURL, fetch, key, 'models', signal));
      snapshot = { identity, expires: Date.now() + 15_000, checks };
      return checks;
    },
    async diagnose(key, signal) {
      const trace = { configured: Boolean(key) };
      try {
        const body = await readJson(baseURL, fetch, key, 'models', signal, trace);
        return { ...trace, code: key ? 'OK' : 'MISSING_CREDENTIAL', checks: key ? describeAvailability(body) : [] };
      } catch (error) {
        if (!key && trace.status === 401) trace.code = 'MISSING_CREDENTIAL';
        return { ...trace, code: trace.code || (error instanceof ReadError ? error.code : 'UPSTREAM') };
      }
    },
    async balance(key, signal) { return describeBalance(await readJson(baseURL, fetch, key, 'balance', signal)); },
  };
}
