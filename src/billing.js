import { boundedJson } from './diagnostics.js';
import { validLogToken } from './room.js';

// Pixel console: /usage-logs/common. Quota is integer CNY credit, not a token count.
// https://docs.api.ai-pixel.online/docs/developers/billing
const endpoint = 'https://api.ai-pixel.online/api/log/self';
const compatible = data => (data?.currency === undefined || data.currency === 'CNY') &&
  (data?.quota_per_unit === undefined || data.quota_per_unit === 500_000);
const fee = data => compatible(data) && validCount(data?.quota) ? data.quota / 500_000 : undefined;
const validCount = n => Number.isSafeInteger(n) && n >= 0;
const pageSize = 100;

function periods(now) {
  const offset = 8 * 3600;
  const end = Math.floor(now / 1000);
  const local = new Date((end + offset) * 1000);
  const day = Math.floor((end + offset) / 86400) * 86400 - offset;
  const month = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) / 1000 - offset;
  return { day, month, end };
}

// A page is never evidence of uniqueness if more matching rows might be on a
// missing page. Prefer a complete shorter interval to a truncated long one.
async function details(read, ids, { month, day, end }) {
  const byId = new Map();
  if (!ids.size) return byId;
  const seen = new Set();
  function consume(rows, only) {
    for (const row of rows) {
      const id = row?.request_id;
      if (!ids.has(id) || (only && only !== id) || (row.type !== 2 && row.type !== '2')) continue;
      if (seen.has(id)) { byId.delete(id); continue; }
      seen.add(id);
      const item = {};
      const amount = fee(row);
      if (amount !== undefined) item.fee = amount;
      if (typeof row.group === 'string' && /^room-[0-9]{1,20}$/.test(row.group)) item.room = row.group;
      if (item.room || item.fee !== undefined) byId.set(id, item);
    }
  }
  let remaining = 4;
  // On busy accounts even today's logs may exceed the budget. Narrow the
  // next query to the complete newest time slice (exclude a split second).
  const starts = new Set([month, day]);
  for (const start of starts) {
    const rows = [];
    let total, size;
    for (let p = 1; remaining > 0; p++) {
      remaining--;
      const data = await read('', { p, page_size: pageSize, start_timestamp: start, end_timestamp: end });
      if (!data) return byId;
      total ??= data.total;
      size ??= data.page_size ?? pageSize;
      if (!validCount(total) || data.total !== total || !Array.isArray(data.items)
        || !validCount(size) || !size || size > pageSize || (data.page_size ?? size) !== size
        || (data.page ?? data.p ?? p) !== p || data.items.length !== Math.min(size, total - rows.length)) break;
      if (total > rows.length + (remaining + 1) * size) {
        const oldest = data.items.at(-1)?.created_at;
        if (start >= day && validCount(oldest) && oldest >= start && oldest < end) starts.add(oldest + 1);
        break;
      }
      rows.push(...data.items);
      if (rows.length === total) { consume(rows); break; }
    }
    if (rows.length === total && total !== undefined) break;
  }
  // A session may span months. At most one unbounded-in-date exact lookup,
  // never one request per message. Do not retry a known ambiguous match.
  const latest = ids.values().next().value;
  if (!seen.has(latest)) {
    const data = await read('', { p: 1, page_size: 10, request_id: latest });
    if (Array.isArray(data?.items) && data.total === data.items.length && data.total <= 10) consume(data.items, latest);
  }
  return byId;
}

export async function readBilling(fetch, token, ids, signal, now = Date.now()) {
  const empty = state => ({ state, byId: new Map() });
  const pat = validLogToken(token);
  if (!pat) return empty('needs_token');
  const range = periods(now);
  if (signal?.aborted || !Number.isFinite(range.month)) return empty('unavailable');
  const stop = new AbortController();
  const bounded = AbortSignal.any([stop.signal, AbortSignal.timeout(8000), ...(signal ? [signal] : [])]);
  let denied = false;
  async function read(path, query) {
    try {
      bounded.throwIfAborted();
      const url = new URL(endpoint + path);
      url.search = new URLSearchParams({ type: 2, ...query });
      const response = await fetch(url, { method: 'GET', redirect: 'error', credentials: 'omit', signal: bounded,
        headers: { authorization: `Bearer ${pat}`, accept: 'application/json' } });
      if (!response.ok || bounded.aborted) {
        void response.body?.cancel().catch(() => {});
        if (response.status === 401 || response.status === 403) { denied = true; stop.abort(); }
        return;
      }
      const body = await boundedJson(response, path ? 64 * 1024 : 1024 * 1024, bounded);
      if (body?.success === true && compatible(body) && compatible(body.data)) return body.data;
    } catch { /* Do not leak credentials, remote errors or raw log records. */ }
  }
  const wanted = new Set(ids.filter(id => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{7,95}$/.test(id)
    && !/^(sk-|nap_)/i.test(id) && !id.includes(pat)));
  const stat = async start => fee(await read('/stat', { start_timestamp: start, end_timestamp: range.end }));
  // Keep independently completed fields on an internal timeout. Caller
  // cancellation or a permission failure invalidates the entire snapshot.
  const timeout = new Promise(resolve => bounded.addEventListener('abort', () => resolve(undefined), { once: true }));
  const daily = stat(range.day);
  const monthly = range.month === range.day ? daily : stat(range.month);
  const [today, month, byId = new Map()] = await Promise.all([daily, monthly, details(read, wanted, range)]
    .map(promise => Promise.race([timeout, promise])));
  stop.abort();
  if (denied) return empty('denied');
  if (signal?.aborted) return empty('unavailable');
  if (today === undefined && month === undefined && !byId.size) return empty('unavailable');
  return { state: 'ok', byId, ...(today !== undefined && { today }), ...(month !== undefined && { month }) };
}
