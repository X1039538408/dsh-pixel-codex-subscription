const URL = 'https://api.ai-pixel.online/api/pricing';
const TTL = 24 * 60 * 60 * 1000;
const MAX_BYTES = 2_000_000;
const MAX_EXPR = 4096;
const VARIABLES = new Set(['p', 'c', 'cr', 'cc', 'cc1h', 'cc12h', 'ai']);

function stripOuter(source) {
  let s = source.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0, wraps = true;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      if (s[i] === ')') depth--;
      if (depth === 0 && i < s.length - 1) { wraps = false; break; }
      if (depth < 0) { wraps = false; break; }
    }
    if (!wraps || depth !== 0) break;
    s = s.slice(1, -1).trim();
  }
  return s;
}
function parseFormula(source) {
  const terms = source.split('+');
  if (!terms.length || terms.some(x => !x.trim())) throw Error('invalid formula');
  const coeff = {};
  for (const raw of terms) {
    const term = raw.trim();
    let match = term.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*\*\s*((?:\d+(?:\.\d*)?|\.\d+))$/);
    let variable, amount;
    if (match) [, variable, amount] = match;
    else if ((match = term.match(/^((?:\d+(?:\.\d*)?|\.\d+))\s*\*\s*([A-Za-z_][A-Za-z0-9_]*)$/))) [, amount, variable] = match;
    else throw Error('unsupported term');
    const value = Number(amount);
    if (!VARIABLES.has(variable) || !Number.isFinite(value) || value < 0) throw Error('invalid coefficient');
    if (Object.hasOwn(coeff, variable)) throw Error('duplicate coefficient');
    coeff[variable] = value;
  }
  return coeff;
}
function parseTier(source) {
  const s = stripOuter(source);
  const m = s.match(/^tier\(\s*"([A-Za-z0-9_+<>.\- ]{1,48})"\s*,\s*(.+)\s*\)$/s);
  if (!m) throw Error('invalid tier');
  return { name: m[1], coefficients: parseFormula(m[2]) };
}
// Carry the parent interval down both branches, rejecting unreachable leaves.
function parseExpr(source, min = 0, max = null, depth = 0) {
  if (depth > 16) throw Error('too many branches');
  const s = stripOuter(source);
  const q = s.indexOf('?');
  if (q < 0) {
    const { coefficients: { p: input, c: output }, name } = parseTier(s);
    if (input == null || output == null) throw Error('missing rate');
    return [{ min, max, input, output, name }];
  }
  const [, op, literal] = stripOuter(s.slice(0,q)).match(/^len\s*(<=|>=|<|>)\s*(\d+)$/) ?? [];
  const boundary = Number(literal) + Number(op === '<=' || op === '>');
  if (!Number.isSafeInteger(boundary) || boundary <= min || (max !== null && boundary > max)) throw Error('invalid boundary');
  let colon = q + 1, nested = 0;
  for (; colon < s.length; colon++) {
    if (s[colon] === '?') nested++;
    if (s[colon] === ':' && nested-- === 0) break;
  }
  if (colon === s.length) throw Error('missing branch');
  const yes = s.slice(q + 1, colon), no = s.slice(colon + 1);
  const ascending = op.startsWith('<');
  return [...parseExpr(ascending ? yes : no, min, boundary - 1, depth + 1),
    ...parseExpr(ascending ? no : yes, boundary, max, depth + 1)];
}
function parseModel(model) {
  const id = model?.model_name ?? model?.id;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9._:/+-]{1,160}$/.test(id) || model.pricing_class !== 'token') return null;
  if (!model.billing_mode && !model.billing_expr) return { id, tiers: [] };
  const expr = model.billing_expr;
  if (model.billing_mode !== 'tiered_expr' || typeof expr !== 'string' || expr.length > MAX_EXPR) return {id, unsupported:true};
  try {
    let depth = 0;
    for (const char of expr) {
      if ((char === '(' && ++depth > 48) || (char === ')' && --depth < 0)) throw Error('invalid nesting');
    }
    if (depth) throw Error('unbalanced');
    return { id, tiers: parseExpr(expr) };
  } catch { return { id, unsupported: true }; }
}
async function readBody(response) {
  if (!response.body?.getReader) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > MAX_BYTES) throw Error('pricing response too large');
    return text;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); throw Error('pricing response too large'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock?.(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
function parsePayload(text) {
  if (new TextEncoder().encode(text).byteLength > MAX_BYTES) throw Error('pricing response too large');
  const value = JSON.parse(text);
  const rows = Array.isArray(value) ? value : value?.data;
  if (!Array.isArray(rows) || rows.length > 5000 || value?.success === false) throw Error('invalid pricing response');
  const models = rows.map(parseModel).filter(Boolean);
  if (!models.length) throw Error('empty pricing');
  const ids = new Set();
  for (const model of models) {
    if (ids.has(model.id)) throw Error('conflicting model ids');
    ids.add(model.id);
  }
  return models;
}

export function createPricing({ fetch: fetchImpl = globalThis.fetch, now = Date.now } = {}) {
  let cached = { updatedAt: 0, models: [] };
  let inFlight = null;
  return async function getPricing({ force = false } = {}) {
    if (!force && !cached.stale && cached.updatedAt && now() - cached.updatedAt < TTL) return { ...cached, stale: false };
    if (inFlight) return inFlight;
    inFlight = Promise.resolve().then(async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        let response;
        try {
          response = await fetchImpl(URL, { method: 'GET', credentials: 'omit', redirect: 'error', headers: { accept: 'application/json' }, signal: controller.signal });
          if (!response?.ok || response.redirected) throw Error('pricing request failed');
          const declaredLength = Number(response.headers?.get?.('content-length'));
          if (Number.isFinite(declaredLength) && declaredLength > MAX_BYTES) throw Error('pricing response too large');
          const models = parsePayload(await readBody(response));
          cached = { updatedAt: now(), models };
          return { ...cached, stale: false };
        } finally { clearTimeout(timer); }
      } catch (error) {
        if (cached.updatedAt) { cached.stale = true; return { ...cached }; }
        throw error;
      } finally { inFlight = null; }
    });
    return inFlight;
  };
}
