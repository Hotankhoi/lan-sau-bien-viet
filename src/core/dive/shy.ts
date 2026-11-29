/**
 * Loài nhút nhát (behavior "shy", mục 6.1) – LUỒNG F. Hàm thuần: không import Phaser/DOM.
 * Luật: thợ lặn LẠI GẦN nhanh hơn ngưỡng `fleeSpeed` khi đang ở trong bán kính `radius` → bỏ chạy.
 * Lại gần chậm (hoặc bơi ngang qua, bơi ra xa) → không chạy. Ngưỡng + bán kính: CONFIG.shy (src/config.ts).
 * "Tốc độ lại gần" = thành phần vận tốc thợ lặn hướng về phía sinh vật (px/s), âm khi đang ra xa.
 * Vận tốc ở đây là vận tốc BƠI của thợ lặn (không tính phần bị dòng chảy đẩy – sinh vật cũng trôi theo dòng).
 */

export interface ShyConfig {
  /** bán kính R (px) */
  radius: number;
  /** ngưỡng tốc độ lại gần (px/s) */
  fleeSpeed: number;
  /** lại gần chậm hơn mức này: sinh vật hoàn toàn bình thản (độ hoảng 0) – thường là CONFIG.diver.calmSpeed */
  calmSpeed: number;
}

export interface Mover {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Tốc độ lại gần (px/s): >0 đang tiến về phía `target`, <0 đang ra xa, 0 khi trùng vị trí. */
export function closingSpeed(diver: Mover, target: { x: number; y: number }): number {
  const dx = target.x - diver.x;
  const dy = target.y - diver.y;
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return 0;
  return (diver.vx * dx + diver.vy * dy) / d;
}

export interface ShyReaction {
  /** khoảng cách thợ lặn – sinh vật (px) */
  dist: number;
  /** tốc độ lại gần (px/s) */
  closing: number;
  /** trong bán kính R */
  inside: boolean;
  /** bỏ chạy ngay */
  flee: boolean;
  /**
   * độ "lo lắng" 0..1 (cho thanh độ hoảng và điều kiện ảnh 3★ "calm"): 0 khi lại gần chậm hơn calmSpeed,
   * tăng dần tới 1 khi tốc độ lại gần chạm ngưỡng. Chỉ trong bán kính R.
   */
  nervous: number;
}

/** Phản ứng của một sinh vật nhút nhát với thợ lặn ở khung hình này. */
export function shyReaction(diver: Mover, target: { x: number; y: number }, cfg: ShyConfig): ShyReaction {
  const dist = Math.hypot(target.x - diver.x, target.y - diver.y);
  const closing = closingSpeed(diver, target);
  const inside = dist < cfg.radius;
  const flee = inside && closing > cfg.fleeSpeed;
  const span = Math.max(1, cfg.fleeSpeed - cfg.calmSpeed);
  const nervous = inside ? Math.min(1, Math.max(0, (closing - cfg.calmSpeed) / span)) : 0;
  return { dist, closing, inside, flee, nervous };
}
