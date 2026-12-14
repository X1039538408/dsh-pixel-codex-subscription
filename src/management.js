import { createHash, randomUUID } from 'node:crypto';
import { CATALOG, MODEL_FIELD, DEFAULT_MODELS } from './catalog.js';
import { discover, toCatalog, validateCustom } from './dynamic.js';
import { ReadError } from './read-only.js';
import { enrich } from './enrich.js';
import { effortInfo, validateEfforts } from './efforts.js';

function savedLimits(config,id) {
  const row=config.modelLimits?.find(item=>item.id===id);
  return row && { ...(row.contextWindow && {contextWindow:row.contextWindow}), ...(row.maxTokens && {maxTokens:row.maxTokens}) };
}

const hash = value => createHash('sha256').update(value).digest('hex');
const invalid = () => { throw new ReadError('INVALID_MODEL', '模型或参数不合法。'); };
const stale = () => { throw new ReadError('STALE_DIRECTORY', '请重新获取最新模型。'); };
export function modelStatus(config) {
  const hidden = new Set(config.hiddenModels);
  const selected = new Set([...config.enabledModels, ...config.enabledApiModels]);
  const builtins = CATALOG.filter(row => selected.has(row.id));
  const models = [...builtins, ...config.customModels.map(toCatalog)].map((row, index) => {
    const {id,name,api,group,contextWindow,maxTokens,reasoning} = row;
    const custom = index >= builtins.length;
    const enabled = !hidden.has(id) && (custom || config[MODEL_FIELD[group]].includes(id));
    const limits=custom && savedLimits(config,id);
    return {id,name,api,group,contextWindow,maxTokens,reasoning,vision:row.input.includes('image'),custom,enabled,
      ...effortInfo(row, config.modelEfforts), ...(limits && {limits})};
  });
  return {models, revision:hash(JSON.stringify(models))};
}

export function createManagement({keys, reads, config, local}) {
  let directory, generation = 0;
  const verified = new WeakMap();
  return {
    reset() { generation++; directory = undefined; },
    async verify(key, signal) {
      const start=++generation;
      let body;
      try { body=await reads.directory(key,signal); }
      catch (error) { signal?.throwIfAborted(); if (generation!==start) stale(); throw error; }
      if (generation!==start) stale();
      if (!Array.isArray(body?.data)) throw new ReadError('UPSTREAM','Pixel 未返回模型列表。');
      let candidates;
      try {
        if (!Array.isArray(body?.data)) throw new Error('invalid directory');
        candidates=discover(body).filter(row=>!row.id.includes(key)&&!row.name.includes(key));
      } catch { throw new ReadError('UPSTREAM','模型目录格式不正确。'); }
      await enrich(candidates,reads,key,signal,local,body.data);
      if (generation!==start) stale();
      const result=Object.freeze({snapshot:randomUUID(),at:Date.now(),candidates,offline:false});
      verified.set(result,{identity:hash(key),snapshot:result.snapshot,at:result.at,rows:new Map(candidates.map(row=>[row.id,row]))});
      return result;
    },
    accept(key, result) {
      const prepared=verified.get(result);
      if (!prepared || prepared.identity!==hash(key)) stale();
      verified.delete(result);
      directory=prepared;
      return result;
    },
    async refresh(signal) {
      const start = ++generation;
      const key = await keys.read();
      if (!key) throw new ReadError('MISSING_CREDENTIAL','请先配置 Pixel Key。');
      let body;
      try { body=await reads.directory(key, signal); }
      catch (error) {
        signal?.throwIfAborted();
        if (key !== await keys.read() || generation !== start) stale();
        if (error.code === 'NETWORK' && directory?.identity===hash(key) && Date.now()-directory.at<3600000) {
          const {snapshot,at,rows}=directory;
          return {snapshot,at,candidates:[...rows.values()],offline:true};
        }
        if (error.code === 'AUTH') directory=undefined;
        throw error;
      }
      if (key !== await keys.read() || generation !== start) stale();
      let candidates;
      try { candidates = discover(body).filter(row => !row.id.includes(key) && !row.name.includes(key)); }
      catch { throw new ReadError('UPSTREAM','模型目录格式不正确。'); }
      await enrich(candidates, reads, key, signal, local, body.data);
      if (key !== await keys.read() || generation !== start) stale();
      if (!directory || directory.identity!==hash(key)) directory=undefined;
      const snapshot = randomUUID(), at = Date.now();
      directory = {snapshot, at, identity:hash(key), rows:new Map(candidates.map(row => [row.id,row]))};
      return {snapshot,at,candidates};
    },
    async patch(command) {
      const {op,revision} = command;
      const key = (op==='add' || op==='edit') && await keys.read();
      const current = key && directory && directory.identity===hash(key) && Date.now()-directory.at<=3600000 ? directory : null;
      if (op === 'add' && (!current || current.snapshot !== command.snapshot)) stale();
      const cfg = config();
      const state = modelStatus(cfg);
      if (revision !== state.revision) throw new ReadError('STALE_CONFIG','模型配置已变化，请重新读取。');
      const known = new Map(state.models.map(row => [row.id,row]));
      const batch = ['add','edit'].includes(op) ? command.models : command.ids;
      if (!Array.isArray(batch) || !batch.length || batch.length > 518) invalid();
      const changed = new Set();
      const hidden = new Set(cfg.hiddenModels);
      const custom = new Map(cfg.customModels.map(row => [row.id,row]));
      const patch = {};
      for (const item of batch) {
        const id = typeof item === 'string' ? item : item?.id;
        if (typeof id !== 'string' || changed.has(id)) invalid();
        changed.add(id);
        const old = known.get(id);
        if (op === 'efforts') {
          if (!old?.availableEfforts.length || item !== id || batch.length !== 1) invalid();
          patch.modelEfforts = (cfg.modelEfforts ?? []).filter(entry => entry.id !== id);
          if (command.efforts !== null) {
            try { patch.modelEfforts.push({ id, efforts: validateEfforts(old, command.efforts) }); }
            catch { invalid(); }
          }
        } else if (op === 'hide' || op === 'show') {
          if (!old || item !== id) invalid();
          if (op === 'hide') hidden.add(id);
          else {
            hidden.delete(id);
            const field = MODEL_FIELD[old.group];
            if (!old.custom && !cfg[field].includes(id)) {
              const restored = new Set([...(patch[field] ?? cfg[field]),id]);
              patch[field] = DEFAULT_MODELS[field].filter(value => restored.has(value));
            }
          }
          patch.hiddenModels = [...hidden];
        } else if (op === 'add' || op === 'edit') {
          const builtin = op==='add' && CATALOG.find(row=>row.id===id);
          if (builtin) {
            const offered=current.rows.get(id);
            if (old || !offered?.apis.includes(builtin.api)) invalid();
            const field=MODEL_FIELD[builtin.group];
            const selected=new Set([...(patch[field]??cfg[field]),id]);
            patch[field]=DEFAULT_MODELS[field].filter(value=>selected.has(value));
            const restoredHidden=cfg.hiddenModels.filter(value=>value!==id);
            if (restoredHidden.length!==cfg.hiddenModels.length) { hidden.delete(id); patch.hiddenModels=[...hidden]; }
            continue;
          }
          let row;
          try { row = validateCustom(item); } catch { invalid(); }
          if (op === 'edit') {
            if (!old?.custom || old.api !== row.api) invalid();
            if (row.name === old.name) row = { ...row, name: custom.get(id).name };
          } else {
            const offered = directory.rows.get(id);
            if (old || !offered || (offered.apis.length && !offered.apis.includes(row.api))) invalid();
          }
          const latest=current?.rows.get(id)?.recommendation;
          if ((row.vision && latest?.noVision) || (row.reasoning && latest?.noReasoning)) invalid();
          const limits={...old?.limits,...latest?.limits};
          if (row.contextWindow>limits.contextWindow || row.maxTokens>limits.maxTokens) {
            throw new ReadError('LIMIT_EXCEEDED','参数超过已知上限，请更新推荐配置。');
          }
          if (limits.contextWindow || limits.maxTokens) {
            const others=(patch.modelLimits ?? cfg.modelLimits).filter(value=>value.id!==id);
            patch.modelLimits=[...others,{id,contextWindow:limits.contextWindow??0,maxTokens:limits.maxTokens??0}];
          }
          if (old?.custom && !row.reasoning && cfg.modelEfforts?.some(entry => entry.id === id)) {
            patch.modelEfforts = (patch.modelEfforts ?? cfg.modelEfforts).filter(entry => entry.id !== id);
          }
          custom.set(id,row);
        } else invalid();
      }
      if (custom.size > 512) invalid();
      if (op === 'add' || op === 'edit') patch.customModels = [...custom.values()];
      return patch;
    },
  };
}
