import {CATALOG} from './catalog.js';
import {discover} from './dynamic.js';
import {recommend} from './recommend.js';

const internal = new Set(CATALOG.map(row => row.id));
// Read generated local definitions only. Never invoke another vendor's listModels API
// with account-specific Pixel model IDs, or send a credential to a metadata service.
let builtins;
async function builtin(id) {
  builtins ??= import('@earendil-works/pi-ai/providers/all').then(({getBuiltinModels,getBuiltinProviders}) => {
    const rows = new Map();
    for (const provider of getBuiltinProviders()) {
      if (!['openai','openai-codex','anthropic','deepseek','moonshot','moonshotai','kimi-coding'].includes(provider)) continue;
      for (const {id,contextWindow,maxTokens,api} of getBuiltinModels(provider)) {
        if (!rows.has(id)) rows.set(id,{contextWindow,maxTokens,api});
      }
    }
    return rows;
  }).catch(()=>new Map());
  return (await builtins).get(id);
}
export function localCatalog(llm) {
  return async (id,signal) => {
    const known = await builtin(id);
    if (!/^gpt-[a-z0-9.-]+$/i.test(id) || !llm?.resolveModelInfo) return known;
    // DSH's existing Pixel route can provide exact locally configured context/defaults.
    try {
      const row = await llm.resolveModelInfo('pixel-codex',id,signal);
      if (row?.id===id && row.provider==='pixel-codex') return {
        contextWindow:row.context?.contextWindow ?? known?.contextWindow,
        maxTokens:row.defaultMaxTokens ?? known?.maxTokens, api:'openai-responses',
      };
    } catch { /* Native route or exact model not installed. */ }
    return known;
  };
}

function capabilities(row,raw) {
  if (raw.vision === false || raw.supports_vision === false || (Array.isArray(raw.input_modalities) && raw.input_modalities.length && !raw.input_modalities.includes('image'))) row.noVision=true;
  if (raw.reasoning === false || raw.supports_reasoning === false) row.noReasoning=true;
  if (row.noVision) row.vision=false;
  if (row.noReasoning) row.reasoning=false;
}

function supplement(row,raw) {
  if (raw?.id !== row.id) return '详情未匹配，使用已有资料';
  const detail = discover({data:[raw]})[0];
  if (!detail) return '详情不适用，使用已有资料';
  let changed = false;
  if (detail.vision) row.vision=true;
  if (detail.reasoning) row.reasoning=true;
  capabilities(row,raw);
  for (const k of ['contextWindow','maxTokens']) {
    if (detail[k] && (!row[k] || detail[k]<row[k])) { row[k]=detail[k]; changed=true; }
  }
  // Contradictory declarations must not manufacture a verified output limit.
  if (row.maxTokens>row.contextWindow) delete row.maxTokens;
  if (detail.apis.length && (!row.apis.length || (row.manualResponses && !detail.manualResponses && detail.apis.includes('openai-responses')))) {
    row.apis=detail.apis;
    row.manualResponses=Boolean(detail.manualResponses);
    changed=true;
  }
  return changed ? '已从 Pixel 详情补全' : 'Pixel 详情未提供更多参数';
}

export async function enrich(rows,reads,key,signal,local,rawRows) {
  const byId=new Map(rows.map(row=>[row.id,row]));
  for (const raw of rawRows) {
    const row=byId.get(raw?.id);
    if (row) capabilities(row,raw);
  }
  const budget = AbortSignal.timeout(3600);
  const bounded = signal ? AbortSignal.any([signal,budget]) : budget;
  let next=0,requests=0;
  async function worker() {
    while (next<rows.length) {
      const row=rows[next++];
      if (internal.has(row.id)) continue;
      let label='',reference;
      if (!bounded.aborted && local) {
        try { reference=await local(row.id,bounded); } catch { /* Only a reference. */ }
      }
      if (!row.contextWindow || !row.maxTokens || !row.apis.length || row.manualResponses) {
        label='使用本地资料';
        if (!bounded.aborted && requests<12 && reads.detail) {
          requests++;
          try { label=supplement(row,await reads.detail(key,row.id,bounded)); }
          catch { label='详情不可用，使用已有资料'; }
        }
      }
      row.recommendation=recommend(row,reference,label);
      if (row.noVision) row.recommendation.noVision=true;
      if (row.noReasoning) row.recommendation.noReasoning=true;
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  signal?.throwIfAborted();
  return rows;
}
