import { describe, expect, it } from 'vitest';
import { groupMembers, isEarned, newlyEarned, ruleProgress, toSpeciesLite } from './badges';
import { defaultSave } from './save';
import { hasKey, t } from './i18n';
import type { BadgeDef, BadgeRule, SaveData, SpeciesLite } from './types';
import badgesJson from '@theme/badges.json';
import { SPECIES, isProtected } from '../data/types';

const DEFS = badgesJson as BadgeDef[];
const REAL = toSpeciesLite(SPECIES, isProtected);

const SP: SpeciesLite[] = [
  { id: 'a', region: 'mien_trung', tier: 1, ecosystem: 'ran_san_ho', protected: false },
  { id: 'b', region: 'mien_trung', tier: 1, ecosystem: 'ran_san_ho', protected: true },
  { id: 'c', region: 'mien_trung', tier: 2, ecosystem: 'co_bien', protected: false },
  { id: 'd', region: 'khoi_xa', tier: 3, ecosystem: 'bien_sau', protected: true },
];
const withSpecies = (ids: string[], d: SaveData = defaultSave()) => {
  for (const id of ids) d.species[id] = { count: 1, bestStars: 1, firstSeen: 1 };
  return d;
};

describe('ruleProgress', () => {
  it('nhóm loài theo hệ sinh thái / tầng / vùng / cần bảo vệ', () => {
    const s = withSpecies(['a', 'c', 'd']);
    expect(ruleProgress({ kind: 'species_group', group: 'ecosystem', value: 'ran_san_ho' }, s, SP)).toEqual({ have: 1, need: 2 });
    expect(ruleProgress({ kind: 'species_group', group: 'tier', value: '1' }, s, SP)).toEqual({ have: 1, need: 2 });
    expect(ruleProgress({ kind: 'species_group', group: 'tier', value: '3' }, s, SP)).toEqual({ have: 1, need: 1 });
    expect(ruleProgress({ kind: 'species_group', group: 'region', value: 'mien_trung', count: 2 }, s, SP)).toEqual({ have: 2, need: 2 });
    expect(ruleProgress({ kind: 'species_group', group: 'protected' }, s, SP)).toEqual({ have: 1, need: 2 });
  });
  it('count lớn hơn số loài của nhóm → cần đủ nhóm', () => {
    expect(ruleProgress({ kind: 'species_group', group: 'protected', count: 50 }, withSpecies(['b', 'd']), SP)).toEqual({ have: 2, need: 2 });
  });
  it('số liệu thống kê: rác, lặn đêm, ảnh 3★, chuỗi ngày (have chặn ở need)', () => {
    const s = defaultSave();
    s.stats.trashTotal = 31;
    s.stats.nightDives = 2;
    s.stats.threeStarPhotos = 7;
    s.streak = { current: 1, best: 4, lastDay: '20261126' };
    expect(ruleProgress({ kind: 'trash_total', count: 25 }, s, SP)).toEqual({ have: 25, need: 25 });
    expect(ruleProgress({ kind: 'trash_total', count: 100 }, s, SP)).toEqual({ have: 31, need: 100 });
    expect(ruleProgress({ kind: 'night_dives', count: 5 }, s, SP)).toEqual({ have: 2, need: 5 });
    expect(ruleProgress({ kind: 'three_star_photos', count: 5 }, s, SP)).toEqual({ have: 5, need: 5 });
    expect(ruleProgress({ kind: 'streak', count: 3 }, s, SP)).toEqual({ have: 3, need: 3 });
    expect(ruleProgress({ kind: 'streak', count: 7 }, s, SP)).toEqual({ have: 4, need: 7 });
  });
});

describe('newlyEarned', () => {
  const defs: BadgeDef[] = [
    { id: 'reef', icon: '🪸', nameKey: 'x', descKey: 'x', rule: { kind: 'species_group', group: 'ecosystem', value: 'ran_san_ho' } },
    { id: 'tr', icon: '♻️', nameKey: 'x', descKey: 'x', rule: { kind: 'trash_total', count: 10 } },
    { id: 'nt', icon: '🌙', nameKey: 'x', descKey: 'x', rule: { kind: 'night_dives', count: 1 } },
  ];
  it('trả về huy hiệu đủ điều kiện', () => {
    const s = withSpecies(['a', 'b']);
    s.stats.trashTotal = 12;
    expect(newlyEarned(defs, s, SP)).toEqual(['reef', 'tr']);
  });
  it('không trả huy hiệu đã có', () => {
    const s = withSpecies(['a', 'b']);
    s.stats.trashTotal = 12;
    s.badges = { reef: 1700000000000 };
    expect(newlyEarned(defs, s, SP)).toEqual(['tr']);
    s.badges.tr = 1700000000001;
    expect(newlyEarned(defs, s, SP)).toEqual([]);
  });
  it('chưa đủ điều kiện → không trả', () => {
    expect(newlyEarned(defs, defaultSave(), SP)).toEqual([]);
    expect(isEarned({ kind: 'night_dives', count: 1 }, defaultSave(), SP)).toBe(false);
  });
});

describe('src/themes/bien-viet/badges.json', () => {
  it('hợp lệ: ≥ 14 huy hiệu, id duy nhất, nameKey/descKey có trong i18n', () => {
    expect(DEFS.length).toBeGreaterThanOrEqual(14);
    expect(new Set(DEFS.map((d) => d.id)).size).toBe(DEFS.length);
    for (const d of DEFS) {
      expect(d.id).toMatch(/^[a-z0-9_]+$/);
      expect(d.icon.length).toBeGreaterThan(0);
      expect(hasKey(d.nameKey), d.nameKey).toBe(true);
      expect(hasKey(d.descKey), d.descKey).toBe(true);
      expect(d.nameKey).toBe(`progress.badge.${d.id}.name`);
      expect(d.descKey).toBe(`progress.badge.${d.id}.desc`);
    }
  });
  it('đủ các nhóm: 4 hệ sinh thái, mỗi tầng, loài cần bảo vệ, rác, lặn đêm, ảnh 3★, chuỗi ngày', () => {
    const rules = DEFS.map((d) => d.rule);
    const eco = new Set(rules.filter((r): r is Extract<BadgeRule, { kind: 'species_group' }> => r.kind === 'species_group' && r.group === 'ecosystem').map((r) => r.value));
    expect([...eco].sort()).toEqual(['bien_khoi', 'bien_sau', 'co_bien', 'ran_san_ho']);
    const tiers = new Set(rules.filter((r): r is Extract<BadgeRule, { kind: 'species_group' }> => r.kind === 'species_group' && r.group === 'tier').map((r) => r.value));
    expect([...tiers].sort()).toEqual(['1', '2', '3']);
    expect(rules.some((r) => r.kind === 'species_group' && r.group === 'protected')).toBe(true);
    const counts = (k: BadgeRule['kind']) => rules.filter((r) => r.kind === k).map((r) => (r as { count: number }).count);
    expect(counts('trash_total')).toEqual([25, 100, 250]);
    expect(counts('night_dives')).toEqual([1, 5, 15]);
    expect(counts('three_star_photos')).toEqual([5, 20, 46]);
    expect(counts('streak')).toEqual([3, 7]);
  });
  it('mọi huy hiệu nhóm loài đều đạt được với danh sách loài thật, có loài trong nhóm', () => {
    const all = withSpecies(REAL.map((s) => s.id));
    for (const d of DEFS) {
      if (d.rule.kind !== 'species_group') continue;
      expect(groupMembers(d.rule, REAL).length, d.id).toBeGreaterThan(0);
      if (d.rule.count) expect(d.rule.count, d.id).toBeLessThanOrEqual(groupMembers(d.rule, REAL).length);
      expect(isEarned(d.rule, all, REAL), d.id).toBe(true);
    }
  });
  it('mô tả có tham số {n} điền được', () => {
    for (const d of DEFS) {
      const { need } = ruleProgress(d.rule, defaultSave(), REAL);
      expect(t(d.descKey, { n: need })).not.toContain('{');
    }
  });
});

describe('toSpeciesLite', () => {
  it('map từ species.json, protected = isProtected', () => {
    expect(REAL).toHaveLength(SPECIES.length);
    expect(REAL.filter((s) => s.protected).length).toBe(SPECIES.filter(isProtected).length);
    const first = REAL[0];
    expect(Object.keys(first).sort()).toEqual(['ecosystem', 'id', 'protected', 'region', 'tier']);
  });
});
