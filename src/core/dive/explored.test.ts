import { describe, expect, it } from 'vitest';
import { REGIONS, SPECIES } from '../../data/types';
import { addVisitedTier, exploredTiers, hasVisited, parseTierKey, tierKey } from './explored';

describe('tầng đã lặn (stats.visitedTiers)', () => {
  it('khóa "<vùng>:<tầng>" đọc/ghi được', () => {
    expect(tierKey('mien_trung', 2)).toBe('mien_trung:2');
    expect(parseTierKey('khoi_xa:3')).toEqual({ region: 'khoi_xa', tier: 3 });
    expect(parseTierKey('khoi_xa:4')).toBeNull();
    expect(parseTierKey('rác')).toBeNull();
  });
  it('thêm không trùng, trả mảng mới', () => {
    const a = addVisitedTier([], 'mien_trung', 1);
    expect(a).toEqual(['mien_trung:1']);
    const b = addVisitedTier(a, 'mien_trung', 1);
    expect(b).toEqual(['mien_trung:1']);
    expect(b).not.toBe(a);
    expect(addVisitedTier(b, 'bac_bo', 2)).toEqual(['mien_trung:1', 'bac_bo:2']);
    expect(addVisitedTier(undefined, 'bac_bo', 1)).toEqual(['bac_bo:1']);
    // dữ liệu cũ lỡ có trùng → gộp lại
    expect(addVisitedTier(['bac_bo:1', 'bac_bo:1'], 'bac_bo', 1)).toEqual(['bac_bo:1']);
  });
  it('hasVisited', () => {
    expect(hasVisited(['mien_nam:2'], 'mien_nam', 2)).toBe(true);
    expect(hasVisited(['mien_nam:2'], 'mien_nam', 1)).toBe(false);
    expect(hasVisited(undefined, 'mien_nam', 1)).toBe(false);
  });
});

describe('tầng đã khám phá = đã lặn ∪ có loài đã ghi nhận', () => {
  it('chưa khám phá gì → rỗng', () => {
    expect(exploredTiers([], [], REGIONS)).toEqual([]);
    expect(exploredTiers(undefined, [], REGIONS)).toEqual([]);
  });
  it('gộp hai nguồn, không trùng, theo thứ tự vùng/tầng của bản đồ', () => {
    const found = SPECIES.filter((s) => s.id === 'ca_khoang_co' || s.id === 'oc_anh_vu');
    const got = exploredTiers(['khoi_xa:1', 'mien_trung:1', 'mien_trung:2'], found, REGIONS);
    expect(got).toEqual([
      { region: 'mien_trung', tier: 1 },
      { region: 'mien_trung', tier: 2 },
      { region: 'khoi_xa', tier: 1 },
      { region: 'khoi_xa', tier: 3 },
    ]);
  });
  it('bỏ khóa sai dạng và tầng không tồn tại (Miền Trung không có Tầng 3)', () => {
    expect(exploredTiers(['mien_trung:3', 'abc', 'xyz:1', 'bac_bo:2'], [], REGIONS)).toEqual([{ region: 'bac_bo', tier: 2 }]);
  });
});
