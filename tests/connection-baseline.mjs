// Run directly before and after instrumentation. No external traffic.
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createTransport} from '../src/config.js';
import {recentAttempt} from '../src/diagnostics.js';
import {createPixelAdapter,profileFor} from '../src/index.js';
import {PROVIDERS} from '../src/catalog.js';
import {AsyncLocalStorage} from 'node:async_hooks';
import assert from 'node:assert/strict';
const sockets=new Set(), model='gpt-6.2-astra', provider=PROVIDERS.codex;
const server=createServer((req,res)=>{
  sockets.add(req.socket);req.resume();
  const item={type:'message',id:'msg_a',role:'assistant',status:'completed',content:[{type:'output_text',text:'ok',annotations:[]}]};
  const response={id:'resp_a',model,status:'completed',output:[item],usage:{input_tokens:10,output_tokens:1,total_tokens:11,input_tokens_details:{cached_tokens:2}}};
  res.writeHead(200,{'content-type':'text/event-stream'});
  for(const frame of [{type:'response.output_item.added',output_index:0,item},{type:'response.output_text.delta',output_index:0,delta:'ok'},{type:'response.output_item.done',output_index:0,item},{type:'response.completed',response}]) res.write(`data: ${JSON.stringify(frame)}\n\n`);
  res.end();
});
server.listen(0,'127.0.0.1');await once(server,'listening');
const transport=createTransport('direct'),scope=new AsyncLocalStorage();
const observe=process.argv.includes('--observe')?(await import('../src/metrics.js')).createObserver():undefined;
const recent=recentAttempt(Date.now,observe);
const profiles=new Map([[provider,profileFor({baseURL:`http://127.0.0.1:${server.address().port}/v1`},'codex',transport.fetch,()=>scope.getStore())]]);
const adapter=createPixelAdapter(()=>profiles,{read:async()=>'sk-test-only'},undefined,{scope,begin:recent.begin});
const times=[];
try {
  for(let i=0;i<12;i++) {
    const start=performance.now();let first;
    for await(const e of adapter.stream({provider,model,messages:[{role:'user',content:[{type:'text',text:'ok'}]}],tools:[],sessionId:'demo',maxTokens:64})){
      if(e.type==='finish')assert.equal(e.reason.kind,'stop');
      if(JSON.stringify(e).includes('"ok"'))first??=performance.now()-start;
    }
    assert.ok(first>=0);times.push([first,performance.now()-start]);
  }
  console.log({connections:sockets.size,requests:times.length,warmMedianMs:[0,1].map(i=>times.slice(1).map(t=>t[i]).sort((a,b)=>a-b)[5]),reused:recent.history().filter(r=>r.connectionReuse==='reused').length});
  if (observe) {
    assert.equal(recent.history().filter(row => row.connectionReuse === 'reused').length, times.length - sockets.size);
    for (const row of recent.history()) {
      assert.equal(row.cachedTokens, 2);
      assert.equal(row.inputTokens, 10);
      assert.ok(row.firstTextMs >= 0);
      assert.notEqual(row.connectionReuse, 'unknown');
    }
  }
} finally {observe?.close();await transport.close();server.close();}
