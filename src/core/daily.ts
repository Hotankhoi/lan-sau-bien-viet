/** "Tin đồn hôm nay" (loài hiếm theo ngày) và ngày/đêm (mục 5.3). Hàm thuần. */
import type { ActiveTime, DayKey } from './types';
import { mulberry32 } from './rng';
import { daySeed } from './date';

/** Loài "tin đồn hôm nay" có tỉ lệ xuất hiện cao hơn hẳn loài hiếm thường (mặc định 65%). */
export const RUMOR_SPAWN_CHANCE = 0.95;
export const RARE_SPAWN_CHANCE = 0.65;

/**
 * Chọn 1 loài hiếm làm "tin đồn hôm nay" theo ngày: cùng ngày → cùng loài với mọi học sinh.
 * candidates nên là các loài rarity "hiem" (sắp theo id để thứ tự không phụ thuộc file dữ liệu).
 */
export function rumorOfDay(day: DayKey, candidates: readonly { id: string }[]): string | null {
  if (!candidates.length) return null;
  const sorted = [...candidates].map((c) => c.id).sort();
  const r = mulberry32(daySeed(day, 'rumor'));
  return sorted[Math.floor(r() * sorted.length)];
}

/** Loài có hoạt động vào lúc này không. activeTime chưa xác minh luôn là "both". */
export function isActiveNow(activeTime: ActiveTime | undefined, night: boolean): boolean {
  const a = activeTime ?? 'both';
  if (a === 'both') return true;
  return a === 'night' ? night : !night;
}
