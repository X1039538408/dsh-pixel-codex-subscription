import { boundedJson, transportCode } from './diagnostics.js';

export const LOG_PAT_RECORD = 'pixel-codex-subscription/usage-log';
export function logCredential(credentials) {
  return {
    async read() {
      try {
        const record = await credentials.readRecord(LOG_PAT_RECORD);
        return record?.kind === 'grant' ? validLogToken(record.payload?.token) : undefined;
      } catch { return undefined; }
    },
    write: token => credentials.modifyRecord(LOG_PAT_RECORD, async () => ({ kind: 'grant', payload: { token } })),
    clear: () => credentials.deleteRecord(LOG_PAT_RECORD),
  };
}
const LOG_ENDPOINT = 'https://api.ai-pixel.online/api/log/self';
export function validLogToken(value) {
  const token = typeof value === 'string' ? value.trim() : '';
  return /^nap_[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined;
}
export function describeRoom(body, requestId) {
  if (body?.success !== true || !Array.isArray(body.data?.items)) return { state: 'unavailable' };
  if (Number.isSafeInteger(body.data.total) && body.data.total > body.data.items.length) return { state: 'unavailable' };
  const exact = body.data.items.filter(row => row?.request_id === requestId);
  if (exact.length === 0) return { state: 'not_found' };
  // An error log can name a candidate that never handled the request. Only
  // consumption records (Pixel common log type 2) prove actual attribution.
  const consumed = exact.filter(row => row.type === 2 || row.type === '2');
  const groups = new Set(consumed.map(row => row.group));
  if (groups.size !== 1) return { state: 'unavailable' };
  const [group] = groups;
  if (typeof group !== 'string' || !group) return { state: 'unavailable' };
  return /^room-[0-9]{1,20}$/.test(group) ? { state: 'confirmed', room: group } : { state: 'unavailable' };
}
export async function lookupRoom(fetch, rawToken, attempt, signal) {
  const pat = validLogToken(rawToken);
  if (!pat) return { state: 'needs_token' };
  if (!attempt?.requestId) return { state: 'no_request' };
  const url = new URL(LOG_ENDPOINT);
  url.search = new URLSearchParams({ p: '1', page_size: '10', request_id: attempt.requestId });
  const bounded = AbortSignal.any([AbortSignal.timeout(8000), ...(signal ? [signal] : [])]);
  try {
    const response = await fetch(url, { method: 'GET', redirect: 'error', credentials: 'omit', signal: bounded,
      headers: { authorization: `Bearer ${pat}`, accept: 'application/json' } });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      return { state: response.status === 401 || response.status === 403 ? 'denied' : 'unavailable' };
    }
    const body = await boundedJson(response, 512 * 1024, bounded);
    return describeRoom(body, attempt.requestId);
  } catch (error) { return { state: 'unavailable', code: transportCode(error, bounded) }; }
}
