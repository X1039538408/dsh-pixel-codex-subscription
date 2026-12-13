import test from 'node:test';
import assert from 'node:assert/strict';
import { createPixelAdapter, profileFor } from '../src/index.js';
import { PROVIDERS } from '../src/catalog.js';

const id = 'gpt-6.3-astra';
const cfg = { customModels: [{ id, name: 'Astra', api: 'openai-responses', vision: true,
  reasoning: true, maxTokens: 32768, contextWindow: 271999 }] };
const image = digit => ({ type: 'image', attachment: { attachmentId: `sha256:${digit.repeat(64)}`,
  width: 794, height: 503, bytes: 3, mediaType: 'image/png' } });
const text = { role: 'user', content: [{ type: 'text', text: 'continue' }] };
function validate(target) {
  if ('maxBytes' in target) assert.equal(target.maxBytes, 3145728);
  else {
    assert.equal(target.maxImageBytes, 786432);
    assert.equal(target.imageTargetBytes, target.maxImageBytes);
  }
  assert.ok(target.width * target.height <= 1_500_000);
}

for (const [group, model] of [['codex', id], ['codex', 'gpt-6.2-sol'], ['api', 'kimi-k3.1-pro']]) {
  test(`image target has a finite per-image limit: ${model}`, () => {
    const provider = PROVIDERS[group];
    const profile = profileFor(cfg, group, () => assert.fail('unexpected fetch'));
    const adapter = createPixelAdapter(() => new Map([[provider, profile]]), {});
    validate(adapter.imageRequestTarget(provider, model, {...image('a').attachment, width:4000, height:3000}));
    assert.equal(profile.maxRequestImageBytes, 20 * 1024 * 1024);
  });
}

for (const [label, history, count] of [
  ['text only', [], 0],
  ['earlier user images', [{role:'user', content:[image('a'), image('b')]}], 2],
  ['tool screenshot', [{role:'tool', toolCallId:'call_1', content:[image('c')]}], 1],
]) {
  test(`text follow-up reaches transport after ${label}`, async () => {
    const provider = PROVIDERS.codex, targets = [], bodies = [];
    const profile = profileFor(cfg, 'codex', async (_, init) => {
      bodies.push(init.body);
      return Response.json({error:{message:'offline fixture'}}, {status:400});
    });
    const adapter = createPixelAdapter(() => new Map([[provider,profile]]), {read:async()=> 'sk-fixture'}, () => ({
      async readImageRequest(ref, target) {
        targets.push(target);
        if (!Number.isSafeInteger(target.maxImageBytes ?? target.maxBytes)) throw Error('invalid image budget');
        return {...ref, data:Buffer.from([1,2,3])};
      },
    }));
    const prepared = await adapter.prepareCall(provider,id);
    const events = await Array.fromAsync(prepared.stream({provider, model:id, sessionId:'fixture', messages:[...history,text]}));
    assert.equal(targets.length,count);
    targets.forEach(validate);
    assert.equal(bodies.length,1,JSON.stringify(events.at(-1)));
    assert.match(bodies[0],/continue/);
    assert.equal((bodies[0].match(/data:image\/png;base64,AQID/g) ?? []).length,count);
  });
}
