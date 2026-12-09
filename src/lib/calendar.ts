import { addDays } from './dates';
import type { FoodItem } from './types';

const ymd = (iso: string) => iso.replaceAll('-', '');

function escapeText(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/**
 * 到期日的全天活動，附兩個提醒：
 * 3 天前 17:00（全天活動從 00:00 起算，往前 2 天 7 小時）與當天 09:00。
 */
export function buildICS(item: Pick<FoodItem, 'id' | 'name' | 'expiry'>, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//foodexpiry//zh-TW',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${item.id}-${ymd(item.expiry)}@foodexpiry`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(item.expiry)}`,
    `DTEND;VALUE=DATE:${ymd(addDays(item.expiry, 1))}`,
    `SUMMARY:${escapeText(`${item.name} 到期`)}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(`${item.name} 3 天後到期`)}`,
    'TRIGGER:-P2DT7H',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(`${item.name} 今天到期`)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n') + '\r\n';
}

/** 網頁：交給 iPhone 開啟 .ics，系統會跳出「加入行事曆」。 */
export async function openInCalendar(item: Pick<FoodItem, 'id' | 'name' | 'expiry'>): Promise<void> {
  const ics = buildICS(item);
  const fileName = `${item.name.replace(/[\\/:*?"<>|]/g, '')}-到期.ics`;
  const file = new File([ics], fileName, { type: 'text/calendar' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
