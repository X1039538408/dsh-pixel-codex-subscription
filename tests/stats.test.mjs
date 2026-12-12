import test from 'node:test';
import assert from 'node:assert/strict';
import * as metrics from '../src/metrics.js';
import { recentAttempt } from '../src/diagnostics.js';
import { createRecovery } from '../src/recovery.js';

const ok = { outcome: 'ok', model: 'gpt-test', effort: 'max' };
test('stability caps physical attempts and computes successful nearest-rank first text only', () => {
  const rows = Array.from({length:20}, (_,i) => ({ ...ok, firstTextMs: 19-i, maxIdleMs: i }));
  rows.push({outcome:'failed',maxIdleMs:5000});
  const summary = metrics.stability(rows, 10);
  assert.equal(summary.total,20);
  assert.equal(summary.success,20);
  assert.equal(summary.p50Ms,9);
  assert.equal(summary.p95Ms,18);
  assert.equal(summary.maxIdleMs,19);
  assert.deepEqual(summary.models,[{name:'gpt-test',total:20,success:20}]);
  assert.deepEqual(summary.efforts,[{name:'max',total:20,success:20}]);
  assert.equal(rows[0].firstTextMs,19);
  const empty = metrics.stability([{outcome:'failed',firstTextMs:200},ok], 10);
  assert.equal(empty.p50Ms,undefined);
  assert.equal(empty.p95Ms,undefined);
  assert.equal(empty.maxIdleMs,undefined);
  assert.equal(empty.longCachePercent,undefined);
});
test('long cache uses weighted successful valid totals inclusive of 1024', () => {
  const rows = [[1024,0],[3072,2048],[1023,1023],[1024,1025],[2048,undefined],[2048,-1]].map(([inputTokens,cachedTokens]) => ({ ...ok,inputTokens,cachedTokens }));
  rows.push({...rows[1],outcome:'failed'});
  const s = metrics.stability(rows,10);
  assert.equal(s.longCacheSamples,2);
  assert.equal(s.longCachePercent,50);
  assert.equal(metrics.stability([rows[0]],10).longCachePercent,0);
});
test('timeout recommendation needs successful coverage and current pressure; never decreases or exceeds maximum', () => {
  const success = Array(10).fill({...ok,maxIdleMs:100});
  const near = {...ok,maxIdleMs:240000};
  const timeout = {outcome:'failed',failure:'IDLE_TIMEOUT',maxIdleMs:300012};
  const advice = (rows,idle=5) => metrics.stability(rows,idle).recommendedMinutes;
  assert.equal(advice([...success.slice(2),near,timeout,timeout]),undefined);
  assert.equal(advice([...success,timeout]),undefined);
  assert.equal(advice([...success,near]),10);
  assert.equal(advice([...success,timeout,timeout]),10);
  assert.equal(advice([...success,timeout,timeout],10),undefined);
  assert.equal(advice([...success,{...near,maxIdleMs:1800000}],30),undefined);
});
test('only unique confirmed request IDs count; duplicate, invalid and cleared IDs cannot bind', () => {
  const recent = recentAttempt();
  function push(id) { const record = recent.begin(ok); record.sent({requestId:id}); record.finish('ok'); }
  push('request-1'); push('request-2');
  assert.equal(recent.confirmRoom('request-1','sk-invalid'),false);
  assert.equal(recent.confirmRoom('request-1','room-23'),true);
  assert.deepEqual(metrics.stability(recent.history(),10).rooms,[{name:'room-23',total:1,success:1}]);
  push('request-1');
  assert.equal(recent.confirmRoom('request-1','room-23'),false);
  assert.deepEqual(metrics.stability(recent.history(),10).rooms,[]);
  recent.clear();
  assert.equal(recent.confirmRoom('request-2','room-23'),false);
});
test('max gap includes initial wait, inter-event wait, tail, and zero chunks; headers do not reset it', () => {
  let t = 0;
  const recent = recentAttempt(() => t);
  for (const gaps of [[10,3,2],[1,11,2],[3,7,12],[13]]) {
    const r = recent.begin({effort:'sk-secret'});
    t++; r.headers({}); t--;
    for (const gap of gaps.slice(0,-1)) { t += gap; r.chunk(); }
    t += gaps.at(-1); r.finish('failed');
    assert.equal(recent.get().maxIdleMs,Math.max(...gaps));
    assert.ok(!JSON.stringify(recent.get()).includes('sk-secret'));
  }
});
test('recovery records retries independently; usage resets silence without counting output', async () => {
  let t = 0, index = 0;
  const recent = recentAttempt(() => t);
  const recovery = createRecovery({baseURL:'https://cn.ai-pixel.online/v1',policy:()=>({enabled:true,maxRetries:1,threshold:3,mode:'conservative'}),pause:async()=>{t+=1000;}});
  async function* open(record) {
    if (!index++) { t+=5; record.sent({code:'ENOTFOUND'}); throw Error('connect'); }
    t+=8; yield {type:'text-delta',text:'  '};
    t+=9; yield {type:'text-delta',text:'private'};
    t+=10; yield {type:'usage',usage:{input:1}};
    t+=7; yield {type:'finish',reason:{kind:'stop'}};
  }
  for await (const chunk of recovery.run({model:ok.model,reasoningEffort:'high'},recent.begin,open)) {
    if (chunk.text === 'private') t += 10000; // downstream work is outside watchdog.next()
  }
  assert.equal(recent.get().firstTextMs,17);
  assert.equal(recent.get().eventCount,2);
  assert.equal(recent.get().maxIdleMs,10);
  assert.ok(!JSON.stringify(recent.history()).includes('private'));
  const s = metrics.stability(recent.history(),10);
  assert.deepEqual(s.efforts,[{name:'high',total:2,success:1}]);
  assert.deepEqual(s.models,[{name:ok.model,total:2,success:1}]);
});
