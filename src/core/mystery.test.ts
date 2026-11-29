import { describe, expect, it } from 'vitest';
import { activeMystery, markMysteryFound, MYSTERY_MAX_PENDING, pendingMysteries, pickMystery, unlockMystery, type MysteryCandidate } from './mystery';
import { mulberry32 } from './rng';
import type { MysteryState } from './types';

const ALL: MysteryCandidate[] = [
  { id: 'a_thuong', region: 'mien_trung', tier: 1, rarity: 'thuong_gap' },
  { id: 'b_hiem', region: 'mien_trung', tier: 2, rarity: 'hiem' },
  { id: 'c_hiem', region: 'mien_trung', tier: 1, rarity: 'hiem' },
  { id: 'd_bac', region: 'bac_bo', tier: 1, rarity: 'huyen_thoai' },
  { id: 'e_xa', region: 'khoi_xa', tier: 3, rarity: 'huyen_thoai' },
];
const byId = (id: string) => ALL.find((s) => s.id === id);
const yes = () => true;
const none = () => false;

describe('pickMystery', () => {
  it('ưu tiên loài hiếm nhất của vùng tiết học mà học sinh chưa ghi nhận', () => {
    const id = pickMystery('mien_trung', ALL, none, [], yes, mulberry32(1));
    expect(['b_hiem', 'c_hiem']).toContain(id);
  });
  it('cùng seed thì cùng kết quả', () => {
    expect(pickMystery('mien_trung', ALL, none, [], yes, mulberry32(9))).toBe(pickMystery('mien_trung', ALL, none, [], yes, mulberry32(9)));
  });
  it('bỏ loài đã ghi nhận, loài đã là bí ẩn, và vùng/tầng chưa mở ở chế độ thường', () => {
    const discovered = (id: string) => id === 'c_hiem';
    const cur: MysteryState[] = [{ speciesId: 'b_hiem', taskId: 't', unlockedAt: 1, foundAt: null }];
    expect(pickMystery('mien_trung', ALL, discovered, cur, yes, mulberry32(1))).toBe('a_thuong');
    const onlyTier1 = (_r: string, t: number) => t === 1;
    expect(pickMystery('khoi_xa', ALL, none, [], onlyTier1, mulberry32(1))).not.toBe('e_xa');
  });
  it('vùng tiết học hết loài → lấy loài phù hợp ở vùng khác; hết hẳn → null', () => {
    const discovered = (id: string) => id.includes('_') && byId(id)!.region === 'mien_trung';
    expect(['d_bac', 'e_xa']).toContain(pickMystery('mien_trung', ALL, discovered, [], yes, mulberry32(2)));
    expect(pickMystery('mien_trung', ALL, yes, [], yes, mulberry32(2))).toBeNull();
  });
  it(`đã có ${MYSTERY_MAX_PENDING} loài đang chờ → không mở thêm`, () => {
    const cur = ['x', 'y', 'z'].map((s) => ({ speciesId: s, taskId: 't', unlockedAt: 1, foundAt: null }));
    expect(pickMystery('mien_trung', ALL, none, cur, yes, mulberry32(1))).toBeNull();
    cur[0].foundAt = 5 as unknown as null;
    expect(pickMystery('mien_trung', ALL, none, cur, yes, mulberry32(1))).not.toBeNull();
  });
});

describe('vòng đời loài bí ẩn', () => {
  it('mở khóa → xuất hiện đúng vùng/tầng ở chế độ thường → chụp được thì hết', () => {
    let m = unlockMystery([], 'b_hiem', 'mien_trung_3_loai', 100);
    m = unlockMystery(m, 'b_hiem', 'khac', 200); // không trùng
    expect(m).toEqual([{ speciesId: 'b_hiem', taskId: 'mien_trung_3_loai', unlockedAt: 100, foundAt: null }]);
    expect(activeMystery(m, 'mien_trung', 2, byId)).toBe('b_hiem');
    expect(activeMystery(m, 'mien_trung', 1, byId)).toBeNull();
    expect(activeMystery(m, 'mien_trung', 2, byId, 'lesson')).toBeNull();
    expect(activeMystery(m, 'mien_trung', 2, byId, 'homework')).toBeNull();
    expect(pendingMysteries(m)).toHaveLength(1);
    m = markMysteryFound(m, 'b_hiem', 300);
    expect(m[0].foundAt).toBe(300);
    expect(activeMystery(m, 'mien_trung', 2, byId)).toBeNull();
    expect(pendingMysteries(m)).toHaveLength(0);
    expect(markMysteryFound(m, 'b_hiem', 999)[0].foundAt).toBe(300);
  });
  it('loài không còn trong dữ liệu → bỏ qua, không lỗi', () => {
    const m = unlockMystery([], 'khong_co', 't', 1);
    expect(activeMystery(m, 'mien_trung', 1, byId)).toBeNull();
  });
});
