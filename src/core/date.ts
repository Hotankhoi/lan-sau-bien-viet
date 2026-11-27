/** Ngày theo giờ máy (mục 4.3). Mọi thứ "theo ngày" dùng khóa YYYYMMDD. */
import { NIGHT_END_HOUR, NIGHT_START_HOUR, type DayKey } from './types';
import { hashSeed } from './rng';

const pad = (n: number) => String(n).padStart(2, '0');

/** Khóa ngày "YYYYMMDD" theo giờ máy (giờ địa phương). */
export function dayKey(d: Date = new Date()): DayKey {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/** Chuyển khóa ngày về Date (00:00 giờ địa phương). Khóa sai → null. */
export function parseDayKey(k: DayKey): Date | null {
  if (!/^\d{8}$/.test(k)) return null;
  const d = new Date(Number(k.slice(0, 4)), Number(k.slice(4, 6)) - 1, Number(k.slice(6, 8)));
  return dayKey(d) === k ? d : null;
}

/** Cộng/trừ số ngày theo lịch (an toàn với giờ mùa hè). */
export function addDays(k: DayKey, n: number): DayKey {
  const d = parseDayKey(k);
  if (!d) return k;
  d.setDate(d.getDate() + n);
  return dayKey(d);
}

/** Số ngày lịch giữa hai khóa (b − a). */
export function daysBetween(a: DayKey, b: DayKey): number {
  const da = parseDayKey(a);
  const db = parseDayKey(b);
  if (!da || !db) return NaN;
  const ua = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
  const ub = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
  return Math.round((ub - ua) / 86400000);
}

/** Đêm = 18:00 → 05:59 theo giờ máy. */
export function isNight(d: Date = new Date()): boolean {
  const h = d.getHours();
  return h >= NIGHT_START_HOUR || h < NIGHT_END_HOUR;
}

/** Seed của một ngày (mọi học sinh cùng ngày thấy cùng nhiệm vụ / cùng "tin đồn"). */
export function daySeed(k: DayKey, salt = ''): number {
  return hashSeed('day', k, salt);
}

/** Seed vị trí sinh vật và rác của một lượt lặn: ngày + số lượt lặn (+ vùng/tầng). */
export function diveSeed(k: DayKey, diveCount: number, region: string, tier: number): number {
  return hashSeed('dive', k, diveCount, region, tier);
}
