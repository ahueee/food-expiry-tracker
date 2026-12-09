import { test } from 'node:test';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';
import { readImages, MODEL } from '../src/lib/recognize.ts';

test('送出的請求格式與回應解析', async () => {
  type Captured = { url: string; headers: Headers; body: any };
  const box: { c?: Captured } = {};
  const reading = {
    name: '林鳳營鮮乳', category: 'packaged', date_kind: 'expiry', date_text: '2026.12.20',
    year: 2026, month: 12, day: 20, day_month_order_unclear: false,
    shelf_life_value: null, shelf_life_unit: null, storage: 'fridge',
    produce_key: null, produce_condition: null, produce_fridge_days: null, produce_pantry_days: null,
  };
  const fakeFetch = async (url: any, init: any) => {
    box.c = { url: String(url), headers: new Headers(init.headers), body: JSON.parse(init.body) };
    return new Response(JSON.stringify({
      id: 'msg_1', type: 'message', role: 'assistant', model: MODEL,
      content: [{ type: 'text', text: JSON.stringify(reading) }],
      stop_reason: 'end_turn', stop_sequence: null,
      usage: { input_tokens: 1500, output_tokens: 120 },
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const client = new Anthropic({ apiKey: 'test', fetch: fakeFetch as any, dangerouslyAllowBrowser: true });
  const { reading: out } = await readImages(client, [{ base64: 'AAAA', mediaType: 'image/jpeg' }]);

  assert.equal(out.name, '林鳳營鮮乳');
  assert.ok(box.c);
  const c = box.c!;
  assert.match(c.url, /\/v1\/messages/);
  assert.match(c.headers.get('anthropic-beta') ?? '', /server-side-fallback-2026-07-01/);
  assert.equal(c.body.model, 'claude-opus-5-5');
  assert.equal(c.body.fallbacks, 'default');
  assert.equal(c.body.output_config.effort, 'low');
  assert.equal(c.body.output_config.format.type, 'json_schema');
  assert.equal(c.body.messages[0].content[0].type, 'image');
  assert.equal(c.body.messages[0].content[0].source.media_type, 'image/jpeg');
  assert.equal('thinking' in c.body, false);
  assert.equal('temperature' in c.body, false);
});
