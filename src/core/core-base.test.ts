import { describe, expect, it } from 'vitest';
import { hashSeed, mulberry32, pickDistinct, shuffle } from './rng';
import { addDays, dayKey, daysBetween, diveSeed, isNight, parseDayKey } from './date';
import { CENTER_ZONE, MIN_FILL, maxStarsFor, scorePhoto, SPECIAL_BY_BEHAVIOR } from './photoScore';
import { isActiveNow, rumorOfDay } from './daily';
import type { PhotoScoreInput } from './types';

describe('rng', () => {
  it('cùng seed → cùng dãy, khác seed → khác dãy', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const c = mulberry32(43);
    const sa = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(sa);
    expect([c(), c(), c()]).not.toEqual(sa);
    for (const x of sa) expect(x >= 0 && x < 1).toBe(true);
  });
  it('hashSeed ổn định', () => {
    expect(hashSeed('a', 1)).toBe(hashSeed('a', 1));
    expect(hashSeed('a', 1)).not.toBe(hashSeed('a', 2));
  });
  it('shuffle không mất phần tử, không sửa mảng gốc', () => {
    const src = [1, 2, 3, 4, 5, 6];
    const out = shuffle(src, mulberry32(1));
    expect([...out].sort()).toEqual(src);
    expect(src).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('pickDistinct chọn đủ và không trùng', () => {
    const out = pickDistinct(['a', 'b', 'c', 'd'], 3, () => 1, mulberry32(7));
    expect(new Set(out).size).toBe(3);
  });
});

describe('date', () => {
  it('dayKey theo giờ máy', () => {
    expect(dayKey(new Date(2026, 11, 31, 23, 59))).toBe('20261231');
    expect(dayKey(new Date(2027, 0, 1, 0, 0))).toBe('20270101');
  });
  it('addDays/daysBetween qua tháng, qua năm', () => {
    expect(addDays('20261231', 1)).toBe('20270101');
    expect(addDays('20270301', -1)).toBe('20270228');
    expect(daysBetween('20261230', '20270102')).toBe(3);
    expect(parseDayKey('20260230')).toBeNull();
  });
  it('đêm từ 18:00 đến 05:59', () => {
    expect(isNight(new Date(2026, 0, 1, 17, 59))).toBe(false);
    expect(isNight(new Date(2026, 0, 1, 18, 0))).toBe(true);
    expect(isNight(new Date(2026, 0, 1, 5, 59))).toBe(true);
    expect(isNight(new Date(2026, 0, 1, 6, 0))).toBe(false);
  });
  it('seed lượt lặn: cùng ngày + cùng số lượt → cùng seed', () => {
    expect(diveSeed('20261126', 3, 'mien_trung', 1)).toBe(diveSeed('20261126', 3, 'mien_trung', 1));
    expect(diveSeed('20261126', 3, 'mien_trung', 1)).not.toBe(diveSeed('20261126', 4, 'mien_trung', 1));
  });
});

describe('scorePhoto', () => {
  const base: PhotoScoreInput = { captured: true, centerOffset: 0.1, fill: 0.3, visibleFrac: 1, hasSpecial: true, specialActive: false };
  it('không chụp được → 0', () => expect(scorePhoto({ ...base, captured: false })).toBe(0));
  it('lệch tâm → 1 sao', () => expect(scorePhoto({ ...base, centerOffset: CENTER_ZONE + 0.01 })).toBe(1));
  it('quá nhỏ trong khung → 1 sao', () => expect(scorePhoto({ ...base, fill: MIN_FILL - 0.01 })).toBe(1));
  it('đúng tâm, đủ lớn → 2 sao', () => expect(scorePhoto(base)).toBe(2));
  it('thêm hành vi đặc biệt → 3 sao', () => expect(scorePhoto({ ...base, specialActive: true })).toBe(3));
  it('loài không có hành vi đặc biệt → tối đa 2 sao', () => expect(scorePhoto({ ...base, hasSpecial: false, specialActive: true })).toBe(2));
  it('mọi kiểu hành vi đều có điều kiện 3 sao', () => {
    for (const b of Object.keys(SPECIAL_BY_BEHAVIOR)) expect(maxStarsFor(b as keyof typeof SPECIAL_BY_BEHAVIOR)).toBe(3);
  });
});

describe('daily', () => {
  const rare = [{ id: 'x' }, { id: 'a' }, { id: 'm' }];
  it('cùng ngày → cùng tin đồn, không phụ thuộc thứ tự dữ liệu', () => {
    expect(rumorOfDay('20261126', rare)).toBe(rumorOfDay('20261126', [...rare].reverse()));
  });
  it('các ngày khác nhau không phải lúc nào cũng cùng một loài', () => {
    const picks = new Set(Array.from({ length: 30 }, (_, i) => rumorOfDay(addDays('20261101', i), rare)));
    expect(picks.size).toBeGreaterThan(1);
  });
  it('activeTime chưa xác minh = both', () => {
    expect(isActiveNow(undefined, true)).toBe(true);
    expect(isActiveNow('night', false)).toBe(false);
    expect(isActiveNow('day', true)).toBe(false);
  });
});
