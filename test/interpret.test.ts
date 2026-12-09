import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpret, type Reading } from '../src/lib/recognize.ts';

const TODAY = '2026-12-09';
const r = (over: Partial<Reading>): Reading => ({
  name: '林鳳營鮮乳', category: 'packaged', date_kind: 'expiry', date_text: '2026.12.20',
  year: 2026, month: 12, day: 20, day_month_order_unclear: false,
  shelf_life_value: null, shelf_life_unit: null, storage: 'fridge',
  produce_key: null, produce_condition: null, produce_fridge_days: null, produce_pantry_days: null, ...over,
});

test('一次就讀到品名與到期日', () => {
  const x = interpret(r({}), TODAY);
  assert.equal(x.expiry, '2026-12-20');
  assert.equal(x.need, null);
  assert.equal(x.dateSource, 'printed');
});

test('民國年', () => {
  assert.equal(interpret(r({ year: 115, month: 12, day: 31 }), TODAY).expiry, '2026-12-31');
});

test('兩碼年份', () => {
  assert.equal(interpret(r({ year: 27, month: 3, day: 1 }), TODAY).expiry, '2027-03-01');
});

test('製造日＋保存期限由程式計算', () => {
  const x = interpret(r({ date_kind: 'manufacture_with_shelf_life', year: 2026, month: 11, day: 1, shelf_life_value: 18, shelf_life_unit: 'month' }), TODAY);
  assert.equal(x.expiry, '2028-04-30');
});

test('只有製造日 → 要補拍日期', () => {
  const x = interpret(r({ date_kind: 'manufacture_only', year: 2026, month: 11, day: 1 }), TODAY);
  assert.equal(x.expiry, null);
  assert.equal(x.need, 'date');
});

test('沒拍到日期 → 要補拍日期', () => {
  assert.equal(interpret(r({ date_kind: 'none', year: null, month: null, day: null }), TODAY).need, 'date');
});

test('有日期沒品名 → 要補拍正面', () => {
  assert.equal(interpret(r({ name: null }), TODAY).need, 'name');
});

test('不合理日期視為沒讀到', () => {
  assert.equal(interpret(r({ year: 2019 }), TODAY).expiry, null);
  assert.equal(interpret(r({ month: 2, day: 30 }), TODAY).expiry, null);
});

const produce = (over: Partial<Reading>) =>
  r({ category: 'produce', date_kind: 'none', date_text: null, year: null, month: null, day: null, ...over });

test('生鮮沒日期也不知道類別：不要求補拍，交給手動', () => {
  const x = interpret(produce({ name: '不明蔬菜', produce_key: null }), TODAY);
  assert.equal(x.need, null);
  assert.equal(x.expiry, null);
});

test('葉菜：冷藏 4 天', () => {
  const x = interpret(produce({ name: '小白菜', produce_key: 'leafy_greens', produce_condition: 'fresh' }), TODAY);
  assert.equal(x.expiry, '2026-12-13');
  assert.equal(x.location, 'fridge');
  assert.equal(x.dateSource, 'estimated');
  assert.equal(x.need, null);
});

test('高麗菜：冷藏 14 天', () => {
  assert.equal(interpret(produce({ name: '高麗菜', produce_key: 'cabbage' }), TODAY).expiry, '2026-12-23');
});

test('香蕉建議常溫；熟了天數減半', () => {
  const fresh = interpret(produce({ name: '香蕉', produce_key: 'banana', produce_condition: 'fresh', storage: 'fridge' }), TODAY);
  assert.equal(fresh.location, 'pantry');
  assert.equal(fresh.expiry, '2026-12-13');
  const ripe = interpret(produce({ name: '香蕉', produce_key: 'banana', produce_condition: 'ripe' }), TODAY);
  assert.equal(ripe.expiry, '2026-12-11');
});

test('切開的西瓜：改冷藏、最多 3 天', () => {
  const x = interpret(produce({ name: '西瓜', produce_key: 'watermelon', produce_condition: 'cut' }), TODAY);
  assert.equal(x.location, 'fridge');
  assert.equal(x.expiry, '2026-12-12');
});

test('肉品冷藏 2 天、冷凍 90 天', () => {
  const x = interpret(produce({ name: '豬五花', produce_key: 'pork' }), TODAY);
  assert.equal(x.estimate!.days.fridge, 2);
  assert.equal(x.estimate!.days.freezer, 90);
});

test('表外品項用 AI 推估，並限制在 30 天內', () => {
  const x = interpret(produce({ name: '百香果', produce_key: 'other', produce_fridge_days: 60, produce_pantry_days: 5, storage: 'fridge' }), TODAY);
  assert.equal(x.estimate!.source, 'ai');
  assert.equal(x.estimate!.days.fridge, 30);
  assert.equal(x.estimate!.days.pantry, 5);
});

test('包裝上有日期的生鮮以印的日期為準', () => {
  const x = interpret(r({ name: '雞胸肉', category: 'produce', produce_key: 'chicken' }), TODAY);
  assert.equal(x.expiry, '2026-12-20');
  assert.equal(x.dateSource, 'printed');
});

test('生鮮認不出品名 → 要補拍', () => {
  assert.equal(interpret(produce({ name: null, produce_key: 'leafy_greens' }), TODAY).need, 'name');
});
