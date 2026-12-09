import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planReminders, MAX_REMINDERS } from '../src/lib/reminders.ts';
import { addDays } from '../src/lib/dates.ts';
import type { FoodItem } from '../src/lib/types.ts';

const TODAY = '2026-12-09';
const item = (name: string, expiry: string, addedAt = TODAY): FoodItem => ({
  id: name, name, expiry, addedAt, dateSource: 'printed', location: 'fridge',
});

test('到期前 3 天與當天各提醒一次', () => {
  const r = planReminders([item('牛奶', '2026-12-20')], TODAY, true);
  assert.deepEqual(r.map((x) => x.date), ['2026-12-17', '2026-12-20']);
  assert.match(r[0].body, /3 天後到期：牛奶/);
  assert.match(r[1].body, /今天到期：牛奶/);
});

test('同一天合併成一則', () => {
  const r = planReminders([item('牛奶', '2026-12-20'), item('豆腐', '2026-12-20'), item('雞蛋', '2026-12-23')], TODAY, true);
  const d20 = r.find((x) => x.date === '2026-12-20')!;
  assert.match(d20.body, /今天到期：牛奶、豆腐/);
  assert.match(d20.body, /3 天後到期：雞蛋/);
  assert.equal(d20.title, '有食材今天到期');
});

test('長期存放多一則一個月前提醒', () => {
  const r = planReminders([item('鮪魚罐頭', '2027-06-01')], TODAY, true);
  assert.deepEqual(r.map((x) => x.date), ['2027-05-02', '2027-05-29', '2027-06-01']);
});

test('過去的日期不排；今天的時間過了也不排', () => {
  const r1 = planReminders([item('優格', '2026-12-10')], TODAY, true);
  assert.deepEqual(r1.map((x) => x.date), ['2026-12-10']);
  const r2 = planReminders([item('優格', TODAY)], TODAY, false);
  assert.equal(r2.length, 0);
  const r3 = planReminders([item('優格', TODAY)], TODAY, true);
  assert.equal(r3.length, 1);
});

test('超過上限只排最近的', () => {
  const items = Array.from({ length: 100 }, (_, i) => item(`品項${i}`, addDays(TODAY, 10 + i)));
  const r = planReminders(items, TODAY, true);
  assert.equal(r.length, MAX_REMINDERS);
  assert.equal(r[0].date, addDays(TODAY, 7));
});

test('名稱太多時縮短', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => item(n, '2026-12-20'));
  const r = planReminders(items, TODAY, true);
  assert.match(r.at(-1)!.body, /a、b、c、d 等 6 樣/);
});
