/**
 * Vùng dòng chảy (mục 6.1) – LUỒNG F. Hàm thuần: không import Phaser/DOM.
 *  - Mỗi tầng có vài vùng hình ellipse ở giữa nước (số vùng: CONFIG.current.perTier), vị trí/hướng/sức đẩy theo seed lượt lặn.
 *  - Trong vùng, nước đẩy thợ lặn trôi theo hướng dòng: mạnh nhất ở tâm, yếu dần ra mép (mượt, không giật).
 *  - Sức đẩy nhỏ hơn tốc độ bơi → luôn bơi ngược dòng được. Đây là cơ chế trò chơi, không mô phỏng hải lưu thật.
 */
import { hashSeed, mulberry32 } from '../rng';
import type { Tier } from '../types';

export interface CurrentZone {
  /** tâm (px thế giới) */
  x: number;
  y: number;
  /** bán trục ngang / dọc (px) */
  rx: number;
  ry: number;
  /** hướng dòng (vector đơn vị) */
  dirX: number;
  dirY: number;
  /** tốc độ đẩy ở tâm (px/s) */
  strength: number;
}

export interface CurrentConfig {
  perTier: Record<number, number>;
  strength: readonly [number, number];
  rx: readonly [number, number];
  ry: readonly [number, number];
  /** bán kính an toàn quanh điểm xuất phát (không đặt vùng) */
  safeR: number;
  /** khoảng cách tối thiểu từ mép dưới vùng tới đáy */
  groundGap: number;
}

export interface CurrentWorld {
  /** chiều rộng thế giới */
  W: number;
  /** y của đáy tại x */
  groundY: (x: number) => number;
  /** y nhỏ nhất (gần mặt nước) mép trên vùng được phép chạm tới */
  minY: number;
  /** x điểm xuất phát của thợ lặn */
  spawnX: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Đặt các vùng dòng chảy của một lượt lặn theo seed (cùng seed → cùng vùng). */
export function planCurrents(seed: number, tier: Tier, world: CurrentWorld, cfg: CurrentConfig): CurrentZone[] {
  const r = mulberry32(hashSeed(seed, 'currents', tier));
  const n = Math.max(0, Math.floor(cfg.perTier[tier] ?? 0));
  const out: CurrentZone[] = [];
  for (let i = 0; i < n; i++) {
    for (let attempt = 0; attempt < 24; attempt++) {
      const rx = lerp(cfg.rx[0], cfg.rx[1], r());
      const ry = lerp(cfg.ry[0], cfg.ry[1], r());
      const margin = rx + 120;
      if (world.W - 2 * margin <= 0) break;
      const x = margin + r() * (world.W - 2 * margin);
      // đáy thấp nhất (y nhỏ nhất) trong bề ngang vùng → vùng không chạm đáy
      let ground = Infinity;
      for (let k = -1; k <= 1; k += 0.25) ground = Math.min(ground, world.groundY(x + k * rx));
      const yMin = world.minY + ry;
      const yMax = ground - cfg.groundGap - ry;
      const u = r();
      const goesRight = r() < 0.5;
      const tilt = (r() - 0.5) * 0.5;
      const strength = lerp(cfg.strength[0], cfg.strength[1], r());
      if (yMax <= yMin) continue;
      if (Math.abs(x - world.spawnX) < cfg.safeR + rx) continue;
      const y = lerp(yMin, yMax, u);
      // không chồng lên vùng khác
      if (out.some((z) => Math.abs(z.x - x) < z.rx + rx + 80 && Math.abs(z.y - y) < z.ry + ry + 40)) continue;
      const ang = (goesRight ? 0 : Math.PI) + tilt;
      out.push({ x, y, rx, ry, dirX: Math.cos(ang), dirY: Math.sin(ang), strength });
      break;
    }
  }
  return out;
}

/** Mức ảnh hưởng 0..1 của vùng tại (x, y): 1 ở tâm, giảm mượt về 0 ở mép ellipse, 0 bên ngoài. */
export function zoneFalloff(z: CurrentZone, x: number, y: number): number {
  const nx = (x - z.x) / z.rx;
  const ny = (y - z.y) / z.ry;
  const k = 1 - (nx * nx + ny * ny);
  if (k <= 0) return 0;
  // smoothstep(0, 1, k)
  return k * k * (3 - 2 * k);
}

/** Vận tốc nước (px/s) tại (x, y): tổng các vùng đang chứa điểm này. Ngoài mọi vùng = { vx: 0, vy: 0 }. */
export function currentAt(zones: readonly CurrentZone[], x: number, y: number): { vx: number; vy: number } {
  let vx = 0;
  let vy = 0;
  for (const z of zones) {
    const f = zoneFalloff(z, x, y);
    if (f <= 0) continue;
    vx += z.dirX * z.strength * f;
    vy += z.dirY * z.strength * f;
  }
  return { vx, vy };
}

/** Chỉ số vùng chứa (x, y) mạnh nhất, hoặc -1. */
export function zoneIndexAt(zones: readonly CurrentZone[], x: number, y: number, minFalloff = 0.05): number {
  let best = -1;
  let bestF = minFalloff;
  zones.forEach((z, i) => {
    const f = zoneFalloff(z, x, y);
    if (f > bestF) {
      bestF = f;
      best = i;
    }
  });
  return best;
}
