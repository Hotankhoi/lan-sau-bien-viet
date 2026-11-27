/**
 * Chuỗi ngày chơi (mục 5.3) – LUỒNG A sở hữu file này.
 * Có chơi (hoàn thành ≥ 1 lượt lặn) hôm nay → chuỗi +1 nếu hôm qua cũng chơi; lỡ một ngày → về lại từ đầu.
 * Ngày tính theo lịch giờ máy (khóa YYYYMMDD) nên đúng cả khi qua nửa đêm, qua tháng, qua năm.
 */
import type { DayKey, StreakState } from './types';
import { daysBetween } from './date';

export function defaultStreak(): StreakState {
  return { current: 0, best: 0, lastDay: null };
}

/**
 * Gọi khi người chơi hoàn thành một lượt lặn vào ngày `today`.
 *  - cùng ngày: không tăng;
 *  - hôm qua có chơi: +1;
 *  - lỡ ≥ 1 ngày (hoặc chưa chơi bao giờ): về 1;
 *  - đồng hồ máy bị chỉnh lùi (today trước lastDay): giữ nguyên, không phạt.
 * Luôn cập nhật kỷ lục `best`.
 */
export function recordPlay(s: StreakState, today: DayKey): StreakState {
  const gap = s.lastDay ? daysBetween(s.lastDay, today) : NaN;
  let current: number;
  let lastDay: DayKey | null = today;
  if (gap === 0) current = Math.max(1, s.current);
  else if (gap === 1) current = Math.max(0, s.current) + 1;
  else if (gap < 0) {
    current = Math.max(1, s.current);
    lastDay = s.lastDay;
  } else current = 1;
  return { current, best: Math.max(s.best, current), lastDay };
}

/** Chuỗi đang hiển thị vào ngày `today`: hôm nay hoặc hôm qua có chơi → còn chuỗi; lỡ ≥ 1 ngày → 0. */
export function currentStreak(s: StreakState, today: DayKey): number {
  if (!s.lastDay) return 0;
  const gap = daysBetween(s.lastDay, today);
  if (Number.isNaN(gap)) return 0;
  if (gap <= 1) return Math.max(0, s.current);
  return 0;
}

/** Hôm nay đã chơi chưa (đã giữ chuỗi cho hôm nay). */
export function playedToday(s: StreakState, today: DayKey): boolean {
  return s.lastDay === today;
}
