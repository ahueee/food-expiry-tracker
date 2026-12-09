import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildICS } from '../src/lib/calendar.ts';

test('ics: 全天活動、兩個提醒、跳脫逗號', () => {
  const ics = buildICS({ id: 'a1', name: '牛奶, 全脂', expiry: '2026-12-31' }, new Date('2026-12-10T03:04:05Z'));
  assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270101\r\n/);
  assert.match(ics, /SUMMARY:牛奶\\, 全脂 到期\r\n/);
  assert.match(ics, /DTSTAMP:20261210T030405Z\r\n/);
  assert.equal(ics.match(/BEGIN:VALARM/g)?.length, 2);
  assert.match(ics, /TRIGGER:-P2DT7H/);
  assert.match(ics, /TRIGGER:PT9H/);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});
