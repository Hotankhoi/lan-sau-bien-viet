import { describe, expect, it } from 'vitest';
import { currentStreak, defaultStreak, playedToday, recordPlay } from './streak';
import { dayKey } from './date';
import type { StreakState } from './types';

const play = (days: string[], s: StreakState = defaultStreak()) => days.reduce(recordPlay, s);

describe('recordPlay', () => {
  it('lần đầu chơi → chuỗi 1', () => {
    expect(recordPlay(defaultStreak(), '20261126')).toEqual({ current: 1, best: 1, lastDay: '20261126' });
  });
  it('chơi nhiều lượt cùng ngày không tăng', () => {
    expect(play(['20261126', '20261126', '20261126'])).toEqual({ current: 1, best: 1, lastDay: '20261126' });
  });
  it('ngày liên tiếp → +1 mỗi ngày', () => {
    expect(play(['20261124', '20261125', '20261126'])).toEqual({ current: 3, best: 3, lastDay: '20261126' });
  });
  it('qua nửa đêm: 23:59 rồi 00:01 hôm sau là 2 ngày liên tiếp', () => {
    const a = dayKey(new Date(2026, 10, 26, 23, 59));
    const b = dayKey(new Date(2026, 10, 27, 0, 1));
    expect(play([a, b]).current).toBe(2);
    // hai lượt trong cùng đêm trước nửa đêm vẫn là một ngày
    expect(play([dayKey(new Date(2026, 10, 26, 0, 1)), dayKey(new Date(2026, 10, 26, 23, 59))]).current).toBe(1);
  });
  it('lỡ một ngày → về 1, kỷ lục giữ nguyên', () => {
    const s = play(['20261120', '20261121', '20261122', '20261123']);
    expect(s.current).toBe(4);
    const after = recordPlay(s, '20261125');
    expect(after).toEqual({ current: 1, best: 4, lastDay: '20261125' });
    expect(recordPlay(after, '20261126')).toEqual({ current: 2, best: 4, lastDay: '20261126' });
  });
  it('qua tháng và qua năm mới', () => {
    expect(play(['20261130', '20261201']).current).toBe(2);
    expect(play(['20261230', '20261231', '20270101', '20270102']).current).toBe(4);
    expect(play(['20280228', '20280229', '20280301']).current).toBe(3); // năm nhuận
    expect(play(['20270228', '20270301']).current).toBe(2);
    expect(play(['20261231', '20270102']).current).toBe(1);
  });
  it('đồng hồ máy bị chỉnh lùi → không phạt, không tăng', () => {
    const s = play(['20261125', '20261126']);
    expect(recordPlay(s, '20261120')).toEqual({ current: 2, best: 2, lastDay: '20261126' });
  });
  it('khóa ngày hỏng trong bộ lưu → bắt đầu lại từ 1', () => {
    expect(recordPlay({ current: 5, best: 7, lastDay: 'hỏng' }, '20261126')).toEqual({ current: 1, best: 7, lastDay: '20261126' });
  });
  it('không sửa trạng thái đầu vào', () => {
    const s = { current: 2, best: 3, lastDay: '20261125' };
    recordPlay(s, '20261126');
    expect(s).toEqual({ current: 2, best: 3, lastDay: '20261125' });
  });
});

describe('currentStreak', () => {
  const s = play(['20261124', '20261125', '20261126']);
  it('hôm nay hoặc hôm qua có chơi → còn chuỗi', () => {
    expect(currentStreak(s, '20261126')).toBe(3);
    expect(currentStreak(s, '20261127')).toBe(3);
  });
  it('lỡ ≥ 1 ngày → 0', () => {
    expect(currentStreak(s, '20261128')).toBe(0);
    expect(currentStreak(s, '20270101')).toBe(0);
  });
  it('qua năm mới vẫn tính đúng', () => {
    const y = play(['20261230', '20261231']);
    expect(currentStreak(y, '20270101')).toBe(2);
    expect(currentStreak(y, '20270102')).toBe(0);
  });
  it('chưa chơi bao giờ / ngày hỏng → 0', () => {
    expect(currentStreak(defaultStreak(), '20261126')).toBe(0);
    expect(currentStreak({ current: 4, best: 4, lastDay: 'x' }, '20261126')).toBe(0);
  });
  it('playedToday', () => {
    expect(playedToday(s, '20261126')).toBe(true);
    expect(playedToday(s, '20261127')).toBe(false);
  });
});
