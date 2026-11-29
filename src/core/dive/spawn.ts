/**
 * Sinh vật + rác của một lượt lặn theo SEED (mục 6.1) – LUỒNG F. Hàm thuần: không import Phaser/DOM.
 * Cùng seed → cùng loài, cùng vị trí, cùng rác (cả lớp cùng ngày, cùng lượt thứ n thấy cùng một biển).
 * Seed của lượt: diveSeed(ngày, số lượt đã lặn, vùng, tầng) – src/core/date.ts. Mỗi phần dùng một luồng con
 * hashSeed(seed, 'species' | 'creatures' | 'trash') để thêm/bớt một phần không làm xáo trộn phần khác.
 * (Sau khi sinh ra, sinh vật bơi theo AI riêng trong src/systems/Behavior.ts – phần đó không cần theo seed.)
 */
import { hashSeed, mulberry32 } from '../rng';
import type { BehaviorId, GameRarity } from '../types';

export interface SpawnSpecies {
  id: string;
  rarity: GameRarity;
  behavior: BehaviorId;
  sizeCm: number;
  danger: string;
}

export interface PickOptions<S extends SpawnSpecies> {
  /** tổng số cá thể mong muốn (CONFIG.spawn.creaturesPerDive) */
  total: number;
  /** loài "tin đồn hôm nay" */
  rumorId: string | null;
  /** tỉ lệ xuất hiện của loài hiếm / loài tin đồn */
  rareChance: number;
  rumorChance: number;
  /** tỉ lệ có một loài huyền thoại */
  legendChance: number;
  /** luôn có loài huyền thoại (nền màn tiêu đề) */
  forceLegend?: boolean;
  /** trọng số khi chọn thêm theo độ hiếm (RARITY_INFO.weight) */
  weight: Readonly<Record<GameRarity, number>>;
  /** loài bí ẩn PHẢI xuất hiện trong lượt này (mục 6.4) – có thể nằm ngoài `pool` (ví dụ bị lọc ngày/đêm) */
  mystery?: S | null;
}

export interface SpawnPick<S extends SpawnSpecies> {
  sp: S;
  /** số cá thể trong nhóm */
  n: number;
}

/** Số cá thể mỗi lần chọn một loài (loài bơi đàn đi theo nhóm). */
function groupOf(sp: SpawnSpecies, r: () => number): number {
  if (sp.id === 'ca_khoang_co') return 2 + Math.floor(r() * 2);
  if (sp.behavior !== 'school') return 1;
  return sp.sizeCm >= 100 ? 3 + Math.floor(r() * 2) : 5 + Math.floor(r() * 4);
}

/** Số lần tối đa một loài được chọn (loài to/đàn thì ít hơn để không chật màn hình). */
function capOf(sp: SpawnSpecies): number {
  if (sp.rarity === 'huyen_thoai' || sp.rarity === 'hiem') return 1;
  if (sp.behavior === 'school') return sp.sizeCm >= 100 ? 1 : 2;
  if (sp.sizeCm >= 150) return 2;
  return sp.id === 'ca_khoang_co' ? 4 : 3;
}

/**
 * Chọn loài cho lượt lặn: mỗi loài thường/ít gặp ít nhất 1 lần; loài hiếm theo rareChance (loài tin đồn: rumorChance);
 * có thể có 1 loài huyền thoại; loài bí ẩn (nếu có) luôn có mặt; rồi chọn thêm theo trọng số tới `total` cá thể.
 */
export function pickSpawns<S extends SpawnSpecies>(pool: readonly S[], seed: number, opts: PickOptions<S>): SpawnPick<S>[] {
  const r = mulberry32(hashSeed(seed, 'species'));
  const picks: SpawnPick<S>[] = [];
  const used = new Map<string, number>();
  const add = (sp: S) => {
    used.set(sp.id, (used.get(sp.id) ?? 0) + 1);
    picks.push({ sp, n: groupOf(sp, r) });
  };
  for (const sp of pool) {
    if (sp.rarity === 'thuong_gap' || sp.rarity === 'it_gap') add(sp);
    else if (sp.rarity === 'hiem' && r() < (sp.id === opts.rumorId ? opts.rumorChance : opts.rareChance)) add(sp);
  }
  const legend = pool.filter((s) => s.rarity === 'huyen_thoai');
  if (legend.length && (r() < opts.legendChance || opts.forceLegend)) add(legend[Math.floor(r() * legend.length)]);
  if (opts.mystery && !used.has(opts.mystery.id)) add(opts.mystery);
  const count = () => picks.reduce((a, q) => a + q.n, 0);
  for (let guard = 0; guard < 200 && count() < opts.total; guard++) {
    const avail = pool.filter((s) => s.rarity !== 'huyen_thoai' && (used.get(s.id) ?? 0) < capOf(s));
    if (!avail.length) break;
    const wsum = avail.reduce((a, s) => a + opts.weight[s.rarity], 0);
    let k = r() * wsum;
    let chosen = avail[0];
    for (const s of avail) {
      k -= opts.weight[s.rarity];
      if (k <= 0) {
        chosen = s;
        break;
      }
    }
    add(chosen);
  }
  return picks;
}

export interface PlaceWorld {
  /** chiều rộng thế giới */
  W: number;
  /** y của đáy tại x */
  groundY: (x: number) => number;
  anemones: readonly { x: number }[];
  rocks: readonly { x: number; r: number }[];
  /** loài sống sát đáy/rạn: chiều cao tối đa trên đáy (CONFIG.habitat) */
  habitat: Readonly<Record<string, number>>;
  /** chiều cao viewBox hình vẽ của loài (art.viewBox[1]) */
  artHeight: (id: string) => number;
  /** x điểm xuất phát của thợ lặn – không sinh loài nguy hiểm sát đây */
  spawnX: number;
}

export interface CreaturePlacement {
  id: string;
  /** chỉ số nhóm = chỉ số trong danh sách pickSpawns */
  group: number;
  x: number;
  y: number;
  /** hướng mặt ban đầu */
  face: 1 | -1;
  /** thứ tự vẽ */
  depth: number;
  /** giây chờ trước lần lướt qua đầu (fast_pass) */
  passCooldown: number;
  /** điểm neo của cả nhóm (x) và y đáy tại đó – cá khoang cổ lấy làm "nhà" quanh hải quỳ */
  anchorX: number;
  anchorGround: number;
}

const ON_BOTTOM = new Set<BehaviorId>(['static', 'camouflage', 'buried']);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Vị trí từng cá thể theo seed. Cá khoang cổ quanh hải quỳ, loài ngụy trang cạnh đá, loài nguy hiểm xa điểm xuất phát. */
export function placeCreatures(picks: readonly SpawnPick<SpawnSpecies>[], world: PlaceWorld, seed: number): CreaturePlacement[] {
  const r = mulberry32(hashSeed(seed, 'creatures'));
  const W = world.W;
  const out: CreaturePlacement[] = [];
  let ai = 0;
  picks.forEach(({ sp, n }, group) => {
    let x = 400 + r() * (W - 800);
    if (sp.id === 'ca_khoang_co' && world.anemones.length) x = world.anemones[ai++ % world.anemones.length].x;
    if (sp.behavior === 'camouflage' && world.rocks.length) {
      const rock = world.rocks[Math.floor(r() * world.rocks.length)];
      x = rock.x + (r() < 0.5 ? -1 : 1) * (rock.r + 30);
    }
    // vùng an toàn quanh điểm xuất phát: không sinh loài nguy hiểm sát thợ lặn
    if ((sp.danger === 'nguy_hiem' || sp.danger === 'cuc_ky_nguy_hiem') && Math.abs(x - world.spawnX) < 480) x += 960;
    const gy = world.groundY(x);
    const hab = world.habitat[sp.id];
    for (let i = 0; i < n; i++) {
      const gx = x + (r() - 0.5) * (sp.id === 'ca_khoang_co' ? 90 : 160);
      const ground = world.groundY(gx);
      let y: number;
      if (ON_BOTTOM.has(sp.behavior)) y = ground - 10;
      else if (sp.id === 'ca_khoang_co') y = gy - 70 - r() * 60;
      else if (hab) y = ground - 45 - world.artHeight(sp.id) * 0.02 - r() * hab;
      else y = clamp(ground - 130 - r() * Math.min(700, ground * 0.6), 160, ground - 110);
      const depth = sp.behavior === 'buried' ? 9 : 15 + r() * 2;
      const passCooldown = 6 + r() * 10;
      const face: 1 | -1 = r() < 0.5 ? 1 : -1;
      out.push({ id: sp.id, group, x: gx, y, face, depth, passCooldown, anchorX: x, anchorGround: gy });
    }
  });
  return out;
}

export interface TrashPlacement {
  /** chỉ số loại rác trong danh sách `kinds` */
  kind: number;
  x: number;
  y: number;
  /** nằm dưới đáy (không trôi) */
  onBottom: boolean;
  /** tốc độ trôi ngang (px/s) */
  vx: number;
  /** pha dập dềnh */
  phase: number;
}

/** Rác của lượt lặn theo seed. `kinds` = id các loại rác (lưới "net" luôn nằm dưới đáy). */
export function placeTrash(seed: number, count: number, kinds: readonly string[], world: { W: number; groundY: (x: number) => number }): TrashPlacement[] {
  const r = mulberry32(hashSeed(seed, 'trash'));
  const out: TrashPlacement[] = [];
  if (!kinds.length) return out;
  for (let i = 0; i < count; i++) {
    const kind = Math.floor(r() * kinds.length);
    const x = 300 + r() * (world.W - 600);
    const gy = world.groundY(x);
    const onBottom = kinds[kind] === 'net' || r() < 0.3;
    const y = onBottom ? gy - 18 : 160 + r() * (gy - 380);
    const vx = onBottom ? 0 : (r() - 0.5) * 12;
    const phase = r() * 6;
    out.push({ kind, x, y, onBottom, vx, phase });
  }
  return out;
}
