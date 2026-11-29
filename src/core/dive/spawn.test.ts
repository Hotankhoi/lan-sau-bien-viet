import { describe, expect, it } from 'vitest';
import { CONFIG } from '../../config';
import { RARITY_INFO, SPECIES, speciesOf, type Species } from '../../data/types';
import { diveSeed } from '../date';
import { pickSpawns, placeCreatures, placeTrash, type PickOptions, type PlaceWorld } from './spawn';

const weight = Object.fromEntries(Object.entries(RARITY_INFO).map(([k, v]) => [k, v.weight])) as PickOptions<Species>['weight'];
const opts = (extra: Partial<PickOptions<Species>> = {}): PickOptions<Species> => ({
  total: CONFIG.spawn.creaturesPerDive[1],
  rumorId: null,
  rareChance: 0.65,
  rumorChance: 0.95,
  legendChance: 0.12,
  weight,
  ...extra,
});
const world: PlaceWorld = {
  W: CONFIG.worldWidth,
  groundY: (x) => 1440 + 110 * Math.sin(x / 760) + 55 * Math.sin(x / 270),
  anemones: [{ x: 1500 }, { x: 3200 }],
  rocks: [{ x: 2600, r: 60 }],
  habitat: CONFIG.habitat,
  artHeight: () => 200,
  spawnX: 700,
};
const TRASH_KINDS = ['bottle', 'bag', 'net', 'can'];
const pool = speciesOf('mien_trung', 1);

/** Toàn bộ kế hoạch của một lượt lặn theo seed */
function plan(seed: number, o = opts()) {
  const picks = pickSpawns(pool, seed, o);
  return {
    species: picks.map((p) => `${p.sp.id}×${p.n}`),
    creatures: placeCreatures(picks, world, seed),
    trash: placeTrash(seed, CONFIG.spawn.trashPerDive, TRASH_KINDS, world),
  };
}

describe('seed lượt lặn – cùng seed → cùng vị trí, khác seed → khác', () => {
  const s1 = diveSeed('2026-11-27', 4, 'mien_trung', 1);
  const s2 = diveSeed('2026-11-27', 5, 'mien_trung', 1);
  it('cùng seed: cùng loài, cùng vị trí sinh vật, cùng rác', () => {
    expect(plan(s1)).toEqual(plan(s1));
  });
  it('khác seed (lượt kế tiếp): vị trí sinh vật và rác khác', () => {
    const a = plan(s1);
    const b = plan(s2);
    expect(b.creatures.map((c) => [c.x, c.y])).not.toEqual(a.creatures.map((c) => [c.x, c.y]));
    expect(b.trash.map((t) => [t.x, t.y])).not.toEqual(a.trash.map((t) => [t.x, t.y]));
  });
  it('khác ngày, khác vùng/tầng cũng cho seed khác', () => {
    const a = diveSeed('2026-11-27', 4, 'mien_trung', 1);
    expect(diveSeed('2026-11-28', 4, 'mien_trung', 1)).not.toBe(a);
    expect(diveSeed('2026-11-27', 4, 'mien_trung', 2)).not.toBe(a);
    expect(diveSeed('2026-11-27', 4, 'bac_bo', 1)).not.toBe(a);
  });
  it('20 seed khác nhau → 20 bố cục rác khác nhau', () => {
    const keys = new Set<string>();
    for (let i = 0; i < 20; i++) keys.add(JSON.stringify(placeTrash(diveSeed('2026-11-27', i, 'mien_nam', 1), 9, TRASH_KINDS, world).map((t) => [Math.round(t.x), Math.round(t.y)])));
    expect(keys.size).toBe(20);
  });
});

describe('chọn loài', () => {
  it('mỗi loài thường gặp / ít gặp của vùng-tầng có mặt ít nhất một lần', () => {
    const ids = new Set(pickSpawns(pool, 99, opts()).map((p) => p.sp.id));
    for (const s of pool) if (s.rarity === 'thuong_gap' || s.rarity === 'it_gap') expect(ids.has(s.id)).toBe(true);
  });
  it('đủ (hoặc gần đủ) số cá thể mong muốn, không vượt giới hạn mỗi loài', () => {
    const picks = pickSpawns(pool, 7, opts());
    const n = picks.reduce((a, p) => a + p.n, 0);
    expect(n).toBeGreaterThanOrEqual(Math.min(opts().total, 10));
    const per = new Map<string, number>();
    for (const p of picks) per.set(p.sp.id, (per.get(p.sp.id) ?? 0) + 1);
    for (const [id, k] of per) {
      const sp = SPECIES.find((s) => s.id === id)!;
      if (sp.rarity === 'hiem' || sp.rarity === 'huyen_thoai') expect(k).toBe(1);
      else expect(k).toBeLessThanOrEqual(4);
    }
  });
  it('loài bí ẩn luôn có mặt (kể cả loài huyền thoại, kể cả khi không nằm trong pool)', () => {
    const legend = pool.find((s) => s.rarity === 'huyen_thoai')!;
    expect(legend).toBeTruthy();
    for (let seed = 1; seed <= 30; seed++) {
      const picks = pickSpawns(pool, seed, opts({ legendChance: 0, mystery: legend }));
      expect(picks.filter((p) => p.sp.id === legend.id)).toHaveLength(1);
    }
    const outside = SPECIES.find((s) => s.region === 'khoi_xa' && s.tier === 3)!;
    expect(pickSpawns(pool, 3, opts({ mystery: outside })).some((p) => p.sp.id === outside.id)).toBe(true);
    // không có loài bí ẩn: loài huyền thoại chỉ xuất hiện khi trúng tỉ lệ
    expect(pickSpawns(pool, 3, opts({ legendChance: 0 })).some((p) => p.sp.rarity === 'huyen_thoai')).toBe(false);
  });
  it('loài bí ẩn có vị trí theo seed (cùng seed → cùng chỗ)', () => {
    const legend = pool.find((s) => s.rarity === 'huyen_thoai')!;
    const where = (seed: number) => placeCreatures(pickSpawns(pool, seed, opts({ mystery: legend })), world, seed).find((c) => c.id === legend.id);
    expect(where(42)).toEqual(where(42));
    expect(where(42)).not.toEqual(where(43));
  });
  it('loài tin đồn hôm nay dễ xuất hiện hơn loài hiếm thường', () => {
    const rare = pool.find((s) => s.rarity === 'hiem')!;
    let withRumor = 0;
    let without = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (pickSpawns(pool, seed, opts({ rumorId: rare.id, rareChance: 0.3, rumorChance: 0.95 })).some((p) => p.sp.id === rare.id)) withRumor++;
      if (pickSpawns(pool, seed, opts({ rareChance: 0.3 })).some((p) => p.sp.id === rare.id)) without++;
    }
    expect(withRumor).toBeGreaterThan(without);
  });
  it('pool rỗng → không có sinh vật nào (trừ loài bí ẩn)', () => {
    expect(pickSpawns([], 1, opts())).toEqual([]);
    expect(pickSpawns([], 1, opts({ mystery: pool[0] })).map((p) => p.sp.id)).toEqual([pool[0].id]);
  });
});

describe('vị trí sinh vật và rác', () => {
  const picks = pickSpawns(pool, 2024, opts());
  const placed = placeCreatures(picks, world, 2024);
  it('số cá thể = tổng n của các nhóm; vị trí nằm trong thế giới, trên đáy', () => {
    expect(placed).toHaveLength(picks.reduce((a, p) => a + p.n, 0));
    for (const c of placed) {
      expect(c.x).toBeGreaterThan(0);
      expect(c.x).toBeLessThan(world.W);
      expect(c.y).toBeLessThan(world.groundY(c.x));
    }
  });
  it('cá khoang cổ sinh quanh hải quỳ; loài sống đáy nằm sát đáy', () => {
    for (const c of placed.filter((p) => p.id === 'ca_khoang_co')) expect(world.anemones.some((a) => Math.abs(a.x - c.anchorX) < 1)).toBe(true);
    for (const c of placed) {
      const sp = SPECIES.find((s) => s.id === c.id)!;
      if (sp.behavior === 'static') expect(c.y).toBeCloseTo(world.groundY(c.x) - 10, 6);
    }
  });
  it('loài nguy hiểm không sinh sát điểm xuất phát', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const ps = pickSpawns(pool, seed, opts());
      for (const c of placeCreatures(ps, world, seed)) {
        const sp = SPECIES.find((s) => s.id === c.id)!;
        if (sp.danger === 'nguy_hiem' || sp.danger === 'cuc_ky_nguy_hiem') expect(Math.abs(c.anchorX - world.spawnX)).toBeGreaterThanOrEqual(480);
      }
    }
  });
  it('rác: đúng số lượng, trong thế giới; lưới luôn nằm dưới đáy và không trôi', () => {
    const tr = placeTrash(77, 30, TRASH_KINDS, world);
    expect(tr).toHaveLength(30);
    for (const t of tr) {
      expect(t.x).toBeGreaterThanOrEqual(300);
      expect(t.x).toBeLessThanOrEqual(world.W - 300);
      expect(t.y).toBeLessThan(world.groundY(t.x));
      if (TRASH_KINDS[t.kind] === 'net') expect(t.onBottom).toBe(true);
      if (t.onBottom) expect(t.vx).toBe(0);
    }
    expect(placeTrash(77, 5, [], world)).toEqual([]);
  });
});
