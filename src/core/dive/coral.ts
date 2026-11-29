/**
 * Va chạm san hô và Điểm Xanh (mục 6.1) – LUỒNG F. Hàm thuần: không import Phaser/DOM.
 *  - Chạm san hô → trừ Điểm Xanh (CONFIG.green.coralHit), KHÔNG xuống dưới 0, kèm lời nhắc ngắn.
 *  - Thời gian chờ (CONFIG.coral.cooldownSec) giữa hai lần trừ – tính chung cho mọi khóm san hô:
 *    cọ mãi vào một rạn (hoặc lướt qua nhiều khóm liền nhau) không bị trừ dồn dập.
 */

/** Trạng thái chờ giữa hai lần trừ. `lastAt` = thời điểm (giây trong lượt) của lần trừ gần nhất. */
export interface CoralGuard {
  lastAt: number | null;
}

export const newCoralGuard = (): CoralGuard => ({ lastAt: null });

export interface CoralConfig {
  /** số Điểm Xanh bị trừ mỗi lần (số dương) */
  penalty: number;
  /** giây chờ tối thiểu giữa hai lần trừ */
  cooldownSec: number;
}

/** Cộng/trừ Điểm Xanh nhưng không để tổng xuống dưới 0. `delta` = phần thật sự thay đổi. */
export function applyGreen(green: number, change: number): { green: number; delta: number } {
  const g = Math.max(0, Number.isFinite(green) ? green : 0);
  const next = Math.max(0, g + change);
  return { green: next, delta: next - g };
}

export interface CoralHit {
  guard: CoralGuard;
  /** lần chạm này có được tính (ngoài thời gian chờ) không – được tính thì hiện lời nhắc, đếm 1 lần va chạm */
  counted: boolean;
  /** Điểm Xanh thay đổi (≤ 0; 0 khi đã hết điểm hoặc đang trong thời gian chờ) */
  delta: number;
  /** Điểm Xanh sau lần chạm */
  green: number;
}

/** Thợ lặn chạm san hô lúc `now` (giây). Trong thời gian chờ → không trừ, không đếm. */
export function coralHit(guard: CoralGuard, now: number, green: number, cfg: CoralConfig): CoralHit {
  if (guard.lastAt !== null && now - guard.lastAt < cfg.cooldownSec) {
    return { guard, counted: false, delta: 0, green: Math.max(0, green) };
  }
  const r = applyGreen(green, -Math.abs(cfg.penalty));
  return { guard: { lastAt: now }, counted: true, delta: r.delta, green: r.green };
}

/** Còn bao nhiêu giây nữa mới có thể bị trừ tiếp (0 = hết thời gian chờ). */
export function coralCooldownLeft(guard: CoralGuard, now: number, cfg: CoralConfig): number {
  if (guard.lastAt === null) return 0;
  return Math.max(0, cfg.cooldownSec - (now - guard.lastAt));
}

/** Vùng va chạm hình ellipse của một khóm san hô (World.corals). */
export interface CoralShape {
  ex: number;
  ey: number;
  erx: number;
  ery: number;
}

/** Thợ lặn (tâm x, y, bán kính r) có chạm khóm san hô không. Nới ellipse thêm 0,6·r như giai đoạn 1. */
export function touchesCoral(x: number, y: number, r: number, c: CoralShape): boolean {
  const nx = (x - c.ex) / (c.erx + r * 0.6);
  const ny = (y - c.ey) / (c.ery + r * 0.6);
  return nx * nx + ny * ny < 1;
}
