import { describe, expect, it } from 'vitest';
import speciesJson from '../data/species.json';
import { CAN_XAC_MINH, type BehaviorId } from './types';
import { SPECIAL_BY_BEHAVIOR } from './photoScore';
import { PROJECT_SOURCES, RED_BOOK_NO, RED_BOOK_YES, buildClue, isRedBookProvisional, isUnverified, redBookValue, starTotals, toSpeciesView, unverifiedFields, type SpeciesJsonLike } from './species';

const ALL = speciesJson as unknown as SpeciesJsonLike[];
const base = ALL.find((s) => s.id === 'ca_ngua_den')!;

describe('toSpeciesView – dữ liệu thật (46 loài)', () => {
  it('mọi loài dựng được, không trường nào undefined', () => {
    for (const sp of ALL) {
      const v = toSpeciesView(sp, buildClue(['Sống ở: x', 'y']));
      for (const [k, val] of Object.entries(v)) if (k !== 'specialBehavior') expect(val, `${sp.id}.${k}`).not.toBeUndefined();
      expect(v.id).toBe(sp.id);
    }
  });

  it('không bịa: chữ trong view lấy nguyên từ species.json', () => {
    for (const sp of ALL) {
      const v = toSpeciesView(sp, 'manh mối');
      expect(v.nameVi).toBe(sp.nameVi);
      expect(v.nameSci).toBe(sp.nameSci);
      expect(v.quickFact).toBe(sp.funFact);
      expect(v.details).toBe(`${sp.description}\n\n${sp.ecoRole}`);
      expect(v.conservation.iucn).toBe(sp.iucn);
      expect(v.sources).toEqual(PROJECT_SOURCES);
      expect(v.activeTime).toBe('both');
      expect(v.depth).toBe(sp.tier);
      expect(v.region).toBe(sp.region);
      expect(v.shy).toBe(sp.behavior === 'shy');
      expect(v.specialBehavior).toBe(SPECIAL_BY_BEHAVIOR[sp.behavior]);
      expect(v.conservation.lastVerified).toBeNull();
    }
  });

  it('Sách Đỏ chưa xác minh: true → "Có" (dự kiến), false → CAN_XAC_MINH', () => {
    for (const sp of ALL) {
      const v = toSpeciesView(sp, 'x');
      if (sp.redBookVN) {
        expect(v.conservation.vnRedBook).toBe(RED_BOOK_YES);
        expect(isRedBookProvisional(v)).toBe(true);
      } else expect(v.conservation.vnRedBook).toBe(CAN_XAC_MINH);
    }
  });

  it('độ hiếm 3 bậc', () => {
    const r = (rarity: SpeciesJsonLike['rarity']) => toSpeciesView({ ...base, rarity }, 'x').rarity;
    expect(r('thuong_gap')).toBe('common');
    expect(r('it_gap')).toBe('uncommon');
    expect(r('hiem')).toBe('rare');
    expect(r('huyen_thoai')).toBe('rare');
  });
});

describe('toSpeciesView – trường thiếu → CAN_XAC_MINH, không lỗi', () => {
  it('thiếu nội dung', () => {
    const sp = { ...base, nameVi: '', nameSci: '', funFact: '', description: '', ecoRole: '', iucn: '', redBookVN: undefined as unknown as boolean };
    const v = toSpeciesView(sp, '');
    expect(v.nameVi).toBe(CAN_XAC_MINH);
    expect(v.nameSci).toBe(CAN_XAC_MINH);
    expect(v.quickFact).toBe(CAN_XAC_MINH);
    expect(v.details).toBe(CAN_XAC_MINH);
    expect(v.clue).toBe(CAN_XAC_MINH);
    expect(v.conservation.iucn).toBe(CAN_XAC_MINH);
    expect(v.conservation.vnRedBook).toBe(CAN_XAC_MINH);
    expect(unverifiedFields(v)).toEqual(['nameVi', 'nameSci', 'quickFact', 'details', 'clue', 'conservation.vnRedBook', 'conservation.iucn', 'conservation.lastVerified']);
  });
  it('chỉ có một trong hai đoạn mô tả', () => {
    expect(toSpeciesView({ ...base, ecoRole: '' }, 'x').details).toBe(base.description);
    expect(toSpeciesView({ ...base, description: '  ' }, 'x').details).toBe(base.ecoRole);
  });
  it('mã IUCN lạ → CAN_XAC_MINH', () => {
    expect(toSpeciesView({ ...base, iucn: 'XYZ' }, 'x').conservation.iucn).toBe(CAN_XAC_MINH);
    expect(toSpeciesView({ ...base, iucn: 'vu' }, 'x').conservation.iucn).toBe('VU');
  });
  it('activeTime lạ → both; có giá trị hợp lệ thì giữ', () => {
    expect(toSpeciesView({ ...base, activeTime: 'sometimes' as never }, 'x').activeTime).toBe('both');
    expect(toSpeciesView({ ...base, activeTime: 'night' }, 'x').activeTime).toBe('night');
  });
  it('nguồn riêng của loài được dùng khi có; mục rỗng bị bỏ', () => {
    const own = [{ title: 'Nguồn A', url: 'https://a.example' }];
    expect(toSpeciesView({ ...base, sources: own }, 'x').sources).toEqual(own);
    expect(toSpeciesView({ ...base, sources: [{ title: ' ' }] }, 'x').sources).toEqual(PROJECT_SOURCES);
    expect(toSpeciesView({ ...base, sources: [] }, 'x').sources).toEqual(PROJECT_SOURCES);
  });
  it('kiểu hành vi lạ → không có điều kiện 3 sao, không lỗi', () => {
    expect(toSpeciesView({ ...base, behavior: 'lạ' as BehaviorId }, 'x').specialBehavior).toBeUndefined();
  });
});

describe('Sách Đỏ / manh mối / tổng sao', () => {
  it('redBookValue', () => {
    expect(redBookValue(true, null)).toBe(RED_BOOK_YES);
    expect(redBookValue(false, null)).toBe(CAN_XAC_MINH);
    expect(redBookValue(true, '2026-12-01')).toBe(RED_BOOK_YES);
    expect(redBookValue(false, '2026-12-01')).toBe(RED_BOOK_NO);
    expect(redBookValue(undefined, '2026-12-01')).toBe(CAN_XAC_MINH);
    const verified = toSpeciesView({ ...base, lastVerified: '2026-12-01' }, 'x');
    expect(isRedBookProvisional(verified)).toBe(false);
  });
  it('buildClue bỏ mảnh rỗng', () => {
    expect(buildClue(['Sống ở: Thảm cỏ biển', 'Rất nhút nhát'])).toBe('Sống ở: Thảm cỏ biển · Rất nhút nhát');
    expect(buildClue(['', null, undefined, ' a '])).toBe('a');
    expect(buildClue([])).toBe('');
  });
  it('isUnverified', () => {
    expect(isUnverified(CAN_XAC_MINH)).toBe(true);
    expect(isUnverified('')).toBe(true);
    expect(isUnverified(null)).toBe(true);
    expect(isUnverified('Có')).toBe(false);
  });
  it('tổng sao tối đa = 138 cho 46 loài; đếm sao cao nhất, không vượt quá tối đa', () => {
    const list = ALL.map((s) => ({ id: s.id, behavior: s.behavior }));
    expect(starTotals(list, {})).toEqual({ got: 0, max: 138 });
    const recs = { [ALL[0].id]: { bestStars: 2 }, [ALL[1].id]: { bestStars: 3 }, [ALL[2].id]: { bestStars: 9 }, [ALL[3].id]: { bestStars: -1 }, [ALL[4].id]: {} };
    expect(starTotals(list, recs)).toEqual({ got: 8, max: 138 });
  });
});
