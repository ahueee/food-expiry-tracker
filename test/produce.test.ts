import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCE, shelfDays, type ProduceInfo } from '../src/lib/produce.ts';

test('每個品項都有建議位置的天數，且數字合理', () => {
  for (const [key, info] of Object.entries(PRODUCE) as [string, ProduceInfo][]) {
    const best = shelfDays(info, info.best, 'fresh');
    assert.ok(best >= 1 && best <= 120, `${key} ${best}`);
    for (const loc of ['fridge', 'pantry', 'freezer'] as const) {
      const d = shelfDays(info, loc, 'fresh');
      assert.ok(Number.isInteger(d) && d >= 1, `${key} ${loc} ${d}`);
      assert.ok(shelfDays(info, loc, 'ripe') <= d, `${key} ripe`);
      assert.ok(shelfDays(info, loc, 'cut') <= Math.max(d, 1), `${key} cut`);
    }
  }
});

test('冷凍天數 ≥ 冷藏（肉品、海鮮）', () => {
  for (const k of ['pork', 'chicken', 'beef', 'ground_meat', 'fish', 'seafood'] as const) {
    const info: ProduceInfo = PRODUCE[k];
    assert.ok(shelfDays(info, 'freezer', 'fresh') > shelfDays(info, 'fridge', 'fresh'), k);
  }
});

test('快壞了一律 1 天', () => {
  assert.equal(shelfDays(PRODUCE.apple, 'fridge', 'overripe'), 1);
});
