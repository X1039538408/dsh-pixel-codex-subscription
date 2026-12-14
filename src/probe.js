import { randomUUID, createHash } from 'node:crypto';
import { modelStatus } from './management.js';
import { lookupRoom } from './room.js';
import { ReadError } from './read-only.js';
import { cacheUsage } from './metrics.js';

const digest = key => createHash('sha256').update(key).digest('hex');
const fail = () => { throw new ReadError('PROBE_UNAVAILABLE', '请确认已启用 GPT、配置有效 Key 且实验未在运行，再重新预览。'); };
const fatal = new Set(['AUTH','QUOTA','ACCESS','RATE_LIMIT','CHANGED','CANCELLED']);
const codes = new Set([...fatal,'DNS','TCP','TLS','UPGRADE','CLIENT','PROTOCOL','DISCONNECTED','TRANSPORT','INCOMPLETE','TIMEOUT','HTTP','UPSTREAM','PROXY_NOT_CONFIGURED']);
const safeCode = (error, signal) => signal.aborted ? (signal.reason?.name === 'TimeoutError' ? 'TIMEOUT' : 'CANCELLED') : codes.has(error?.code) ? error.code : 'TRANSPORT';
const elapsed = start => Math.round(performance.now() - start);

export function recommend(rows) {
  if (rows.length !== 6 || !rows.every(r => r.ok)) return 'defer';
  for (const i of [1,2]) {
    const s = rows[i], w = rows[i+3];
    if (w.connectionReuse !== 'reused' || !(w.firstTextMs < s.firstTextMs) || !(w.durationMs <= 1.1 * s.durationMs)) return 'defer';
  }
  return 'expand';
}

export function createProbe({ keys, config, diagnostics, observe, createWire }) {
  let preview, run = null, controller, epoch = 0, completion;
  const status = () => ({run: structuredClone(run)});
  function reset() {
    epoch++; preview = undefined; run = null; controller?.abort();
    return completion?.catch(() => {});
  }
  async function prepare() {
    const generation = epoch, cfg = config();
    if (controller || !cfg) fail();
    const models = modelStatus(cfg).models.filter(m => m.enabled && m.group === 'codex' && m.api === 'openai-responses' && /^gpt-/i.test(m.id));
    const model = (models.find(m => m.id === 'gpt-6.3-astra') ?? models[0])?.id;
    const key = await keys.read();
    if (!key || !model || generation !== epoch || controller) fail();
    const view = { ticket: randomUUID(), model, route: cfg.baseURL === 'https://cn.ai-pixel.online/v1' ? 'cn' : 'api' };
    preview = { ...view, hash: digest(key), cfg, expires: Date.now() + 120000 };
    return view;
  }
  // Same official route and wire as the comparison; never call generate or replace its results.
  function handshake(parent) {
    const cfg = config();
    if (controller || !cfg) fail();
    controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(10000), ...(parent ? [parent] : [])]);
    completion = (async () => {
      const key = await keys.read();
      if (!key || signal.aborted || cfg !== config()) fail();
      const result = {route:cfg.baseURL === 'https://cn.ai-pixel.online/v1' ? 'cn' : 'api', proxyMode:cfg.proxyMode};
      let wire;
      try {
        wire = createWire({baseURL:cfg.baseURL, proxyMode:cfg.proxyMode, key, observe});
        await connect(wire, signal, result);
        return result;
      } catch (e) {
        result.handshake = 'failed'; result.reason = safeCode(e,signal);
        if (Number.isInteger(e?.httpStatus) && e.httpStatus >= 100 && e.httpStatus <= 599) result.httpStatus = e.httpStatus;
        return result;
      } finally { await wire?.close(); }
    })().finally(() => { controller = undefined; });
    return completion;
  }
  async function connect(wire, signal, result) {
    const start = performance.now();
    try {
      await wire.connect(signal); signal.throwIfAborted();
      result.handshake = 'open';
    } catch (e) {
      result.handshake = 'failed'; result.reason = safeCode(e,signal);
      if (Number.isInteger(e?.httpStatus) && e.httpStatus >= 100 && e.httpStatus <= 599) result.httpStatus = e.httpStatus;
    } finally { result.handshakeMs = elapsed(start); }
  }
  async function execute(job, plan, signal) {
    let wire;
    const ids = new Map();
    async function check() {
      signal.throwIfAborted();
      const key = await keys.read();
      signal.throwIfAborted();
      if (!key || digest(key) !== plan.hash || JSON.stringify(config()) !== JSON.stringify(plan.cfg)) throw Object.assign(new Error(), {code:'CHANGED'});
      return key;
    }
    try {
      const key = await check();
      wire = createWire({baseURL:plan.cfg.baseURL, proxyMode:plan.cfg.proxyMode, model:job.model, key, observe});
      for (const transport of ['sse','ws']) {
        if (transport === 'ws') {
          await check();
          await connect(wire, AbortSignal.any([signal,AbortSignal.timeout(10000)]), job);
          if (job.handshake === 'failed') {
            if (fatal.has(job.reason)) throw Object.assign(new Error(), {code:job.reason});
            break; // Retain attribution for successful SSE calls even if WS rejected the upgrade.
          }
        }
        for (let i=0;i<3;i++) {
          await check();
          const timeout = AbortSignal.any([signal,AbortSignal.timeout(60000)]), start = performance.now();
          let charged = false;
          try {
            const result = await wire.generate(transport, timeout, () => {
              timeout.throwIfAborted();
              if (charged || job.sent >= 6 || run !== job) fail();
              charged = true; job.sent++;
            });
            timeout.throwIfAborted();
            if (!charged) fail();
            const {firstTextMs,durationMs,connectionReuse,requestId,inputTokens,cachedTokens} = result;
            const row = {transport,ok:true,firstTextMs,durationMs,connectionReuse,
              ...cacheUsage({input_tokens:inputTokens,input_tokens_details:{cached_tokens:cachedTokens}})};
            job.rows.push(row);
            row.roomState = requestId ? 'skipped' : 'no_request';
            if (requestId && ids.has(requestId)) {
              const previous = ids.get(requestId);
              if (previous) previous.roomState = 'duplicate';
              row.roomState = 'duplicate'; ids.set(requestId,null);
            } else if (requestId) ids.set(requestId,row);
          } catch (e) {
            const error = safeCode(e,timeout);
            job.rows.push({transport,ok:false,error,durationMs:elapsed(start)});
            job.reason = error;
            if (signal.aborted || fatal.has(error)) throw e;
            break;
          }
        }
      }
      await check();
      const token = await diagnostics.logCredential.read();
      let blocked = token ? undefined : 'needs_token';
      for (const [requestId,row] of ids) {
        if (!row) continue;
        if (!blocked && await diagnostics.logCredential.read() !== token) blocked = 'changed';
        if (blocked) { row.roomState = blocked; continue; }
        signal.throwIfAborted();
        const match = await lookupRoom(diagnostics.fetch,token,{requestId},signal);
        if (await diagnostics.logCredential.read() !== token) blocked = 'changed';
        else if (match.state === 'denied') blocked = 'denied';
        row.roomState = blocked ?? match.state;
        if (row.roomState === 'confirmed') row.room = match.room;
      }
      signal.throwIfAborted();
      job.state = job.reason ? 'failed' : 'done';
      job.decision = recommend(job.rows);
    } catch (error) {
      job.reason = safeCode(error,signal);
      job.state = job.reason === 'CANCELLED' ? 'cancelled' : 'failed';
      job.decision = 'defer';
    } finally {
      try { await wire?.close(); } catch { /* No raw transport errors in RPC. */ }
      controller = undefined;
    }
  }
  function start(payload) {
    if (controller || !preview || preview.ticket !== payload.ticket || payload.confirmed !== true || preview.expires <= Date.now()) fail();
    const plan = preview; preview = undefined;
    controller = new AbortController();
    run = {runId:randomUUID(),model:plan.model,route:plan.route,state:'running',sent:0,handshake:'pending',rows:[]};
    completion = execute(run,plan,AbortSignal.any([controller.signal,AbortSignal.timeout(420000)]));
    return status();
  }
  function cancel({runId}) {
    if (!run || run.runId !== runId) fail();
    if (run.state === 'running') controller?.abort();
    return status();
  }
  return {prepare,start,status,cancel,reset,handshake};
}
