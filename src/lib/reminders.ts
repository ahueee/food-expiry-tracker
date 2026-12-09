import { addDays, daysBetween, type ISODate } from './dates';
import type { FoodItem } from './types';

export interface PlannedReminder {
  date: ISODate;
  title: string;
  body: string;
}

/** iOS 最多保留 64 個排程通知，留一點餘裕。 */
export const MAX_REMINDERS = 60;

type Kind = 'month' | 'three' | 'today';

/**
 * 每個品項提醒：
 * - 到期前 3 天、到期當天
 * - 長期存放（登記時距到期 > 60 天）再加到期前 30 天
 * 同一天的提醒合併成一則，避免一次跳很多通知。
 */
export function planReminders(items: FoodItem[], today: ISODate, includeToday: boolean): PlannedReminder[] {
  const byDate = new Map<ISODate, Map<Kind, string[]>>();
  const push = (date: ISODate, kind: Kind, name: string) => {
    const left = daysBetween(today, date);
    if (left < 0 || (left === 0 && !includeToday)) return;
    if (!byDate.has(date)) byDate.set(date, new Map());
    const kinds = byDate.get(date)!;
    if (!kinds.has(kind)) kinds.set(kind, []);
    kinds.get(kind)!.push(name);
  };

  for (const item of items) {
    push(item.expiry, 'today', item.name);
    push(addDays(item.expiry, -3), 'three', item.name);
    if (daysBetween(item.addedAt, item.expiry) > 60) push(addDays(item.expiry, -30), 'month', item.name);
  }

  const dates = [...byDate.keys()].sort().slice(0, MAX_REMINDERS);
  return dates.map((date) => {
    const kinds = byDate.get(date)!;
    const lines: string[] = [];
    if (kinds.has('today')) lines.push(`今天到期：${joinNames(kinds.get('today')!)}`);
    if (kinds.has('three')) lines.push(`3 天後到期：${joinNames(kinds.get('three')!)}`);
    if (kinds.has('month')) lines.push(`1 個月後到期：${joinNames(kinds.get('month')!)}`);
    const title = kinds.has('today') ? '有食材今天到期' : '有食材快到期';
    return { date, title, body: lines.join('\n') };
  });
}

function joinNames(names: string[]): string {
  const unique = [...new Set(names)];
  if (unique.length <= 4) return unique.join('、');
  return `${unique.slice(0, 4).join('、')} 等 ${unique.length} 樣`;
}
