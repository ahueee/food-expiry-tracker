import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonths, daysBetween, daysLeftLabel, expiryFromShelfLife, isPlausibleExpiry,
  normalizeYear, parseDateInput, urgencyOf,
} from '../src/lib/dates.ts';

const TODAY = '2026-12-09';

test('民國年與兩位數年份', () => {
  assert.equal(normalizeYear(115), 2026);
  assert.equal(normalizeYear(26), 2026);
  assert.equal(normalizeYear(2027), 2027);
});

test('手動輸入各種寫法', () => {
  const cases: [string, string | null][] = [
    ['2026/12/20', '2026-12-20'],
    ['2026-12-20', '2026-12-20'],
    ['2026.12.20', '2026-12-20'],
    ['115.12.20', '2026-12-20'],
    ['115/1/5', '2026-01-05'],
    ['27/03/01', '2027-03-01'],
    ['20261220', '2026-12-20'],
    ['1151220', '2026-12-20'],
    ['270301', '2027-03-01'],
    ['12/20', '2026-12-20'],
    ['1220', '2026-12-20'],
    ['1/15', '2027-01-15'], // 已過的月日 → 明年
    ['12/5', '2026-12-05'], // 一週內剛過 → 視為今年（可能是剛過期的東西）
    ['2027年3月1日', '2027-03-01'],
    ['2026/2/30', null],
    ['abc', null],
    ['', null],
  ];
  for (const [input, expected] of cases) {
    assert.equal(parseDateInput(input, TODAY), expected, input);
  }
});

test('製造日＋保存期限', () => {
  assert.equal(expiryFromShelfLife('2026-12-01', 7, 'day'), '2026-12-07');
  assert.equal(expiryFromShelfLife('2026-12-01', 12, 'month'), '2027-11-30');
  assert.equal(expiryFromShelfLife('2026-01-31', 1, 'month'), '2026-02-27');
  assert.equal(expiryFromShelfLife('2026-06-15', 2, 'year'), '2028-06-14');
});

test('月底加月份不溢位', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(addMonths('2026-11-30', 3), '2027-02-28');
});

test('跨年與天數', () => {
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
  assert.equal(daysBetween(TODAY, TODAY), 0);
});

test('合理日期範圍', () => {
  assert.equal(isPlausibleExpiry('2027-06-01', TODAY), true);
  assert.equal(isPlausibleExpiry('2024-01-01', TODAY), false);
  assert.equal(isPlausibleExpiry('2040-01-01', TODAY), false);
});

test('急迫程度與文字', () => {
  assert.equal(urgencyOf(-1), 'expired');
  assert.equal(urgencyOf(0), 'urgent');
  assert.equal(urgencyOf(3), 'urgent');
  assert.equal(urgencyOf(4), 'soon');
  assert.equal(urgencyOf(7), 'soon');
  assert.equal(urgencyOf(8), 'ok');
  assert.equal(daysLeftLabel(-2), '過期 2 天');
  assert.equal(daysLeftLabel(0), '今天到期');
  assert.equal(daysLeftLabel(1), '明天到期');
  assert.equal(daysLeftLabel(12), '還有 12 天');
  assert.equal(daysLeftLabel(90), '還有 3 個月');
  assert.equal(daysLeftLabel(548), '還有 1.5 年');
});
