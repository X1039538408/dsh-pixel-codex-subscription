import test from 'node:test';
import assert from 'node:assert/strict';
import { createPricing } from '../src/pricing.js';
import { createRpcHandler } from '../src/index.js';
const row = (model_name,billing_expr) => ({model_name,billing_expr,pricing_class:'token',billing_mode:'tiered_expr',ordinary_pricing:true});
const rows = [
  row('gpt-6.3-astra','((len >= 272000)) ? (tier(">272k", p * 16 + c * 60 + cr * 0.8 + cc * 20 + cc12h * 40)) : (tier("base", p * 8 + c * 40 + cr * 0.4 + cc * 10 + cc12h * 20))'),
  row('gpt-6.2-sol','((len >= 272000)) ? (tier(">272k", p * 4 + c * 15 + cr * 0.2 + cc * 5)) : (tier("base", p * 2 + c * 10 + cr * 0.1 + cc * 2.5))'),
  row('gpt-6-luna','len <= 272000 ? tier("0_272k", p * 0.1 + cr * 0.01 + cc * 0.125 + c * 0.5) : tier("272k_plus", p * 0.2 + cr * 0.02 + cc * 0.25 + c * 0.75)'),
];
const read = data => createPricing({fetch:async()=>Response.json({data})})();
test('public payload through owner RPC: actual numeric rates at all three boundaries',async()=>{
  const rpc=createRpcHandler({pricing: opts=>{assert.deepEqual(opts,{force:false});return read(rows);}});
  const invoke=kind=>rpc('settings',{action:'pricing',force:'true'},undefined,{principal:{kind}});
  assert.equal((await invoke('guest')).value.code,'ACCESS_DENIED');
  const {models}= (await invoke('owner')).value;
  assert.deepEqual(models.map(m=>m.id),rows.map(m=>m.model_name));
  assert.deepEqual(models.map(m=>[271999,272000,272001].map(n=>m.tiers.find(t=>n>=t.min&&(t.max===null||n<=t.max)).input)),[[8,16,16],[2,4,4],[0.1,0.1,0.2]]);
  assert.equal(models[0].tiers[1].output,60);
});
test('nested length branches are contiguous; contradictory, incomplete and hostile inputs fail closed',async()=>{
  const a='tier("a",p*1+c*2)',b='tier("b",p*2+c*3)',c='tier("c",p*3+c*4)';
  const {models}=await read([`len < 100 ? ${a} : len > 200 ? ${c} : ${b}`,`len <= 200 ? (len < 100 ? ${a} : ${b}) : ${c}`,`len > 200 ? (len < 100 ? ${a} : ${b}) : ${c}`,`len < 100 ? tier("x",p*1) : ${c}`,`len < 100 ? ${a} : globalThis.x()`, '('.repeat(100)+a+')'.repeat(100)].map((expr,i)=>row('m'+i,expr)));
  for(const m of models.slice(0,2)) assert.deepEqual(m.tiers.map(t=>[t.min,t.max,t.input]),[[0,99,1],[100,200,2],[201,null,3]]);
  assert.equal(models.length,6); assert.ok(models.slice(2).every(m=>m.unsupported));
});
