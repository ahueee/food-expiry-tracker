// 日期一律用本地日曆日的 "YYYY-MM-DD" 字串，避免時區造成差一天。

export type ISODate = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(now: Date = new Date()): ISODate {
  return toISO(now);
}

export function isValidYMD(y: number, m: number, d: number): boolean {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (m < 1 || m > 12 || d < 1) return false;
  const last = new Date(y, m, 0).getDate();
  return d <= last;
}

export function makeISO(y: number, m: number, d: number): ISODate | null {
  return isValidYMD(y, m, d) ? `${y}-${pad(m)}-${pad(d)}` : null;
}

export function addDays(iso: ISODate, days: number): ISODate {
  const d = fromISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** 加月份：1/31 + 1 個月 → 2/28（月底對齊，不溢位到 3 月）。 */
export function addMonths(iso: ISODate, months: number): ISODate {
  const [y, m, d] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(ny, nm, 0).getDate();
  return makeISO(ny, nm, Math.min(d, last))!;
}

export function daysBetween(from: ISODate, to: ISODate): number {
  const ms = fromISO(to).getTime() - fromISO(from).getTime();
  return Math.round(ms / 86_400_000);
}

/** 兩位數西元年 → 20xx；民國年（100–199）→ +1911。 */
export function normalizeYear(y: number): number {
  if (y < 100) return 2000 + y;
  if (y >= 100 && y < 200) return y + 1911;
  return y;
}

export type ShelfLifeUnit = 'day' | 'month' | 'year';

/** 製造日＋保存期限 → 到期日。標示「保存期限 12 個月」通常指到製造日起算的同日前一天，這裡取保守值（減一天）。 */
export function expiryFromShelfLife(manufactured: ISODate, value: number, unit: ShelfLifeUnit): ISODate {
  if (unit === 'day') return addDays(manufactured, value - 1);
  const months = unit === 'year' ? value * 12 : value;
  return addDays(addMonths(manufactured, months), -1);
}

/** AI 讀出的日期是否合理：過期太久或遠到不可能的，多半是讀錯（例如把製造日當成到期日、年份讀錯）。 */
export function isPlausibleExpiry(iso: ISODate, today: ISODate): boolean {
  const diff = daysBetween(today, iso);
  return diff >= -365 && diff <= 365 * 6;
}

/**
 * 手動輸入的日期字串。接受：
 * 2026/12/20、2026-12-20、2026.12.20、115.12.20、26/12/20、20261220、1151220、
 * 12/20、1220（只有月日 → 今年，若已過就算明年）。
 */
export function parseDateInput(input: string, today: ISODate): ISODate | null {
  const s = input.trim().replace(/[年月]/g, '/').replace(/[日號号]/g, '').replace(/\s+/g, '');
  if (!s) return null;

  const parts = s.split(/[\/\-.]/).filter(Boolean);
  let y: number | null = null;
  let m: number;
  let d: number;

  if (parts.length === 3) {
    [y, m, d] = parts.map(Number);
  } else if (parts.length === 2) {
    [m, d] = parts.map(Number);
  } else if (/^\d{8}$/.test(s)) {
    y = +s.slice(0, 4); m = +s.slice(4, 6); d = +s.slice(6, 8);
  } else if (/^\d{7}$/.test(s)) {
    y = +s.slice(0, 3); m = +s.slice(3, 5); d = +s.slice(5, 7);
  } else if (/^\d{6}$/.test(s)) {
    y = +s.slice(0, 2); m = +s.slice(2, 4); d = +s.slice(4, 6);
  } else if (/^\d{3,4}$/.test(s)) {
    const t = s.padStart(4, '0');
    m = +t.slice(0, 2); d = +t.slice(2, 4);
  } else {
    return null;
  }

  if (y === null) {
    const ty = fromISO(today).getFullYear();
    const thisYear = makeISO(ty, m, d);
    if (!thisYear) return null;
    return daysBetween(today, thisYear) < -7 ? makeISO(ty + 1, m, d) : thisYear;
  }
  return makeISO(normalizeYear(y), m, d);
}

export type Urgency = 'expired' | 'urgent' | 'soon' | 'ok';

/** 🔴 3 天內（含過期）／🟡 1 週內／🟢 安全 */
export function urgencyOf(daysLeft: number): Urgency {
  if (daysLeft < 0) return 'expired';
  if (daysLeft <= 3) return 'urgent';
  if (daysLeft <= 7) return 'soon';
  return 'ok';
}

export function daysLeftLabel(daysLeft: number): string {
  if (daysLeft < 0) return `過期 ${-daysLeft} 天`;
  if (daysLeft === 0) return '今天到期';
  if (daysLeft === 1) return '明天到期';
  if (daysLeft < 60) return `還有 ${daysLeft} 天`;
  if (daysLeft < 365) return `還有 ${Math.round(daysLeft / 30)} 個月`;
  return `還有 ${(daysLeft / 365).toFixed(1).replace(/\.0$/, '')} 年`;
}

export function formatDate(iso: ISODate, today?: ISODate): string {
  const [y, m, d] = iso.split('-').map(Number);
  const sameYear = today && Number(today.slice(0, 4)) === y;
  return sameYear ? `${m}/${d}` : `${y}/${m}/${d}`;
}
