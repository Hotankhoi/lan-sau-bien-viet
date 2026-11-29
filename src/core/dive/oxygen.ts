/**
 * Oxy trong lượt lặn (mục 6.1) – LUỒNG F. Hàm thuần: không import Phaser/DOM.
 *  - Oxy giảm theo thời gian; bơi nhanh tốn hơn, tăng tốc tốn hơn nữa; Tầng 2 tốn hơn Tầng 1.
 *  - Bình oxy lớn (cấp bình) + thiết bị Điểm Xanh tăng dung tích.
 *  - Hết oxy → tự nổi lên. Không "chết", không mất tiến trình: ảnh, rác, loài mới của lượt được giữ nguyên.
 * Hằng số nằm trong src/config.ts (CONFIG.oxygen) – DiveScene truyền vào.
 */
import type { Tier } from '../types';

export interface OxygenConfig {
  /** giây oxy cơ bản (bình cấp 0) */
  baseSeconds: number;
  /** giây cộng thêm cho mỗi cấp "Bình oxy lớn" */
  perTankLevel: number;
  /** hệ số tốn oxy khi tăng tốc */
  sprintMul: number;
  /** mỗi cấp chân vịt giảm phần tốn thêm khi tăng tốc bấy nhiêu (0,12 = 12 %) */
  finsSprintSave: number;
  /** bơi nhanh (không tăng tốc) ở tốc độ tối đa tốn thêm bấy nhiêu phần (0,35 = +35 %) */
  fastSwimExtra: number;
  /** hệ số theo tầng */
  tierMul: Record<number, number>;
  /** dưới ngưỡng này: cảnh báo oxy thấp */
  lowThreshold: number;
}

/** Dung tích bình (giây) = cơ bản + cấp bình × giây/cấp + thiết bị (không âm). Luôn ≥ 1 giây. */
export function oxygenCapacity(cfg: OxygenConfig, tankLevel: number, gearSeconds = 0): number {
  const lv = Math.max(0, Math.floor(tankLevel || 0));
  return Math.max(1, cfg.baseSeconds + lv * cfg.perTankLevel + Math.max(0, gearSeconds || 0));
}

export interface DrainInput {
  tier: Tier;
  /** tốc độ bơi hiện tại (px/s) */
  speed: number;
  /** đang giữ nút tăng tốc (và đang bơi) */
  sprint: boolean;
  /** cấp chân vịt carbon */
  finsLevel: number;
  /** tốc độ coi là "bơi chậm" (px/s) – dưới mức này không tốn thêm */
  calmSpeed: number;
  /** tốc độ bơi tối đa khi không tăng tốc (px/s) */
  maxSpeed: number;
}

/**
 * Tốc độ tiêu oxy: số "giây oxy" mất đi trong mỗi giây chơi (1 = bình thường).
 *  - Tăng tốc: sprintMul × (1 − cấp chân vịt × finsSprintSave), không thấp hơn 1.
 *  - Không tăng tốc: 1 + fastSwimExtra × (mức nhanh 0..1 giữa calmSpeed và maxSpeed).
 *  - Nhân hệ số tầng.
 */
export function oxygenDrainRate(cfg: OxygenConfig, inp: DrainInput): number {
  const tierK = cfg.tierMul[inp.tier] ?? 1;
  let move: number;
  if (inp.sprint) {
    const save = Math.min(0.9, Math.max(0, inp.finsLevel) * cfg.finsSprintSave);
    move = Math.max(1, cfg.sprintMul * (1 - save));
  } else {
    const span = Math.max(1, inp.maxSpeed - inp.calmSpeed);
    const fast = Math.min(1, Math.max(0, (inp.speed - inp.calmSpeed) / span));
    move = 1 + cfg.fastSwimExtra * fast;
  }
  return move * tierK;
}

/** Oxy (0..1) sau dt giây với tốc độ tiêu `rate` và dung tích `capacitySec` giây. */
export function stepOxygen(o2: number, dt: number, rate: number, capacitySec: number): number {
  const next = o2 - (Math.max(0, dt) * Math.max(0, rate)) / Math.max(1, capacitySec);
  return Math.min(1, Math.max(0, next));
}

/** Hết oxy → tự nổi lên. */
export function mustSurface(o2: number): boolean {
  return o2 <= 0;
}

/** Oxy thấp → cảnh báo (tiếng bíp, viền đỏ). */
export function isLowOxygen(cfg: OxygenConfig, o2: number): boolean {
  return o2 < cfg.lowThreshold;
}

/** Số giây còn lại nếu giữ nguyên tốc độ tiêu hiện tại. */
export function secondsLeft(o2: number, rate: number, capacitySec: number): number {
  return (Math.max(0, o2) * Math.max(1, capacitySec)) / Math.max(1e-6, rate);
}

export type SurfaceReason = 'surface' | 'oxygen' | 'timeout';

/** Phần "thu hoạch" của một lượt lặn (khớp các trường tương ứng của DiveSummary). */
export interface DiveHaul<P> {
  photos: readonly P[];
  newSpecies: readonly string[];
  research: number;
  green: number;
  trash: number;
  coralHits: number;
  dangerHits: readonly string[];
}

/** Kết quả của finishDive (mảng mới, có thể gán thẳng vào DiveSummary). */
export interface FinishedDive<P> {
  photos: P[];
  newSpecies: string[];
  research: number;
  green: number;
  trash: number;
  coralHits: number;
  dangerHits: string[];
  reason: SurfaceReason;
}

/**
 * Kết thúc lượt lặn (nổi lên chủ động, hết oxy hay hết giờ): sao chép toàn bộ những gì đã thu được –
 * KHÔNG bỏ ảnh, loài mới hay rác nào, kể cả khi hết oxy (không có "chết" / phạt mất đồ).
 */
export function finishDive<P>(haul: DiveHaul<P>, reason: SurfaceReason): FinishedDive<P> {
  return {
    photos: [...haul.photos],
    newSpecies: [...haul.newSpecies],
    research: haul.research,
    green: haul.green,
    trash: haul.trash,
    coralHits: haul.coralHits,
    dangerHits: [...haul.dangerHits],
    reason,
  };
}
