/**
 * Ngắm/chạm/chấm ảnh (mục 5.2, 5.3) – LUỒNG B sở hữu file này. Hàm thuần: không import Phaser/DOM.
 * Toạ độ đều là "đơn vị thế giới" (px của cảnh Phaser) trừ khi tên tham số ghi rõ là CSS px.
 */
import { CLOSEUP_FILL } from './photoScore';
import type { PhotoScoreInput, SpecialKind } from './types';

/** Kích thước tối thiểu của nút chạm (CSS px). */
export const MIN_TOUCH_PX = 48;
/** Sinh vật trong khung bơi chậm lại 50% khi đang ngắm. */
export const AIM_SLOW_FACTOR = 0.5;
/** Vùng nhận chạm của sinh vật lớn hơn hình vẽ bao nhiêu lần. */
export const HIT_SCALE = 1.35;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---------------------------------------------------------------------------
// Hình chữ nhật
// ---------------------------------------------------------------------------

export const area = (r: Rect): number => Math.max(0, r.w) * Math.max(0, r.h);
export const centerX = (r: Rect): number => r.x + r.w / 2;
export const centerY = (r: Rect): number => r.y + r.h / 2;

export function rectContains(r: Rect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Diện tích phần giao của hai hình chữ nhật (0 nếu không giao). */
export function intersectArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Hình chữ nhật bao nhỏ nhất chứa tất cả (mảng rỗng → null). */
export function unionRect(rs: readonly Rect[]): Rect | null {
  if (!rs.length) return null;
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const r of rs) {
    x1 = Math.min(x1, r.x);
    y1 = Math.min(y1, r.y);
    x2 = Math.max(x2, r.x + r.w);
    y2 = Math.max(y2, r.y + r.h);
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

// ---------------------------------------------------------------------------
// Vùng nhận chạm mở rộng
// ---------------------------------------------------------------------------

/**
 * Vùng nhận chạm mở rộng của sinh vật: phóng to `scale` lần quanh tâm và không nhỏ hơn `minPx` CSS px
 * (đổi ra đơn vị thế giới qua pxPerUnit = số CSS px của một đơn vị thế giới, tức zoom camera / dpr).
 */
export function expandHitArea(r: Rect, opts: { scale: number; minPx: number; pxPerUnit: number }): Rect {
  const minU = opts.pxPerUnit > 0 ? opts.minPx / opts.pxPerUnit : 0;
  const k = Math.max(1, opts.scale);
  const w = Math.max(r.w * k, minU);
  const h = Math.max(r.h * k, minU);
  const cx = centerX(r);
  const cy = centerY(r);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

// ---------------------------------------------------------------------------
// Sinh vật chậm lại khi đang ngắm
// ---------------------------------------------------------------------------

/** Hệ số tốc độ của sinh vật: đang ngắm và nằm trong khung → AIM_SLOW_FACTOR, còn lại 1. */
export function creatureSpeedFactor(aiming: boolean, inFrame: boolean): number {
  return aiming && inFrame ? AIM_SLOW_FACTOR : 1;
}

/** Ngưỡng "nằm trong khung" để làm chậm: tâm trong khung hoặc ≥ 30% thân trong khung. */
export const IN_FRAME_MIN = 0.3;

/** Sinh vật (khung bao b) có nằm trong khung ngắm f không. */
export function isInFrame(b: Rect, f: Rect): boolean {
  if (rectContains(f, centerX(b), centerY(b))) return true;
  const a = area(b);
  return a > 0 && intersectArea(b, f) / a >= IN_FRAME_MIN;
}

// ---------------------------------------------------------------------------
// Khung ngắm tự co giãn theo sinh vật ("lấy khung" như máy ảnh thật)
// ---------------------------------------------------------------------------

/** Tỉ lệ khung ngắm (rộng / cao) – giữ đúng tỉ lệ ảnh lưu 300×210. */
export const FRAME_ASPECT = 300 / 210;
/** Khi lấy khung, sinh vật chiếm khoảng 78% chiều rộng hoặc chiều cao khung. */
export const FIT_MARGIN = 0.78;
/** Ống kính thường: khung hẹp nhất 130 đơn vị thế giới. Ống kính macro: 70 (chụp được sinh vật nhỏ to rõ hơn). */
export const LENS_MIN_W = 130;
export const MACRO_MIN_W = 70;

/**
 * Chiều rộng khung (đơn vị thế giới) để chứa trọn sinh vật `subject` khi tâm khung đặt ở (fcx, fcy):
 * sinh vật lệch tâm thì khung phải rộng ra mới chứa được (→ ảnh lệch tâm, sinh vật nhỏ trong khung).
 * Kết quả kẹp trong [minW, maxW].
 */
export function fitFrameWidth(subject: Rect, fcx: number, fcy: number, opts: { aspect?: number; margin?: number; minW: number; maxW: number }): number {
  const aspect = opts.aspect ?? FRAME_ASPECT;
  const margin = opts.margin ?? FIT_MARGIN;
  const halfW = Math.abs(centerX(subject) - fcx) + subject.w / 2;
  const halfH = Math.abs(centerY(subject) - fcy) + subject.h / 2;
  const needW = Math.max((2 * halfW) / margin, ((2 * halfH) / margin) * aspect);
  return Math.max(opts.minW, Math.min(Math.max(opts.minW, opts.maxW), needW));
}

/** Khung (đơn vị thế giới) có tâm (cx, cy), rộng w, theo tỉ lệ aspect. */
export function frameAt(cx: number, cy: number, w: number, aspect = FRAME_ASPECT): Rect {
  const h = w / aspect;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

// ---------------------------------------------------------------------------
// Dữ liệu chấm sao (PhotoScoreInput)
// ---------------------------------------------------------------------------

/** "Chụp được": thấy ≥ 40% thân trong khung, hoặc sinh vật phủ ≥ 50% khung (sinh vật rất lớn). */
export const CAPTURE_MIN_VISIBLE = 0.4;
export const CAPTURE_MIN_COVER = 0.5;

/** Tâm sinh vật → tâm khung, chuẩn hóa theo nửa đường chéo khung: 0 = đúng tâm, 1 = góc khung (kẹp ở 1). */
export function centerOffset(b: Rect, f: Rect): number {
  const half = 0.5 * Math.hypot(f.w, f.h);
  if (half <= 0) return 1;
  return Math.min(1, Math.hypot(centerX(b) - centerX(f), centerY(b) - centerY(f)) / half);
}

/** Phần thân sinh vật nằm trong khung (0…1). */
export function visibleFrac(b: Rect, f: Rect): number {
  const a = area(b);
  return a > 0 ? Math.min(1, intersectArea(b, f) / a) : 0;
}

/** Diện tích sinh vật / diện tích khung. */
export function fillRatio(b: Rect, f: Rect): number {
  const fa = area(f);
  return fa > 0 ? area(b) / fa : 0;
}

/**
 * Dựng PhotoScoreInput cho một sinh vật (hoặc một đàn – subject là khung bao của cả đàn trong khung).
 * special = điều kiện 3 sao của loài (không có → tối đa 2 sao); specialActive = điều kiện đó đang đúng.
 */
export function photoInput(subject: Rect, frame: Rect, special: SpecialKind | undefined, specialActive: boolean): PhotoScoreInput {
  const vis = visibleFrac(subject, frame);
  const covers = area(frame) > 0 ? intersectArea(subject, frame) / area(frame) : 0;
  return {
    captured: vis >= CAPTURE_MIN_VISIBLE || covers >= CAPTURE_MIN_COVER,
    centerOffset: centerOffset(subject, frame),
    fill: fillRatio(subject, frame),
    visibleFrac: vis,
    hasSpecial: !!special,
    specialActive: !!special && specialActive,
  };
}

// ---------------------------------------------------------------------------
// Điều kiện "hành vi đặc biệt" cho ảnh 3 sao (luật chơi – xem SpecialKind trong core/types.ts)
// ---------------------------------------------------------------------------

/** calm: độ hoảng dưới ngưỡng này và không đang chạy trốn */
export const CALM_ALARM_MAX = 0.3;
/** group: số cá thể cùng loài tối thiểu trong khung */
export const GROUP_MIN = 3;
/** side: tốc độ ngang tối thiểu để coi là "đang bơi" (đơn vị/giây) */
export const SIDE_MIN_SPEED = 4;
/** approach: tốc độ tiến về phía thợ lặn tối thiểu (đơn vị/giây) */
export const APPROACH_MIN_SPEED = 8;
/** steady: thợ lặn gần như đứng yên (đơn vị/giây) */
export const STEADY_SPEED_MAX = 45;
/** emerged: độ vùi cát dưới ngưỡng này */
export const EMERGED_HIDDEN_MAX = 0.2;
/** lit: mức được đèn chiếu tối thiểu */
export const LIT_MIN = 0.7;

export const isCalm = (alarm: number, fleeing: boolean): boolean => !fleeing && alarm < CALM_ALARM_MAX;
export const isGroup = (sameSpeciesInFrame: number): boolean => sameSpeciesInFrame >= GROUP_MIN;
export const isSideOn = (vx: number, vy: number, flipping: boolean): boolean => !flipping && Math.abs(vx) > Math.abs(vy) && Math.abs(vx) >= SIDE_MIN_SPEED;
export const isSteady = (diverSpeed: number): boolean => diverSpeed < STEADY_SPEED_MAX;
export const isCloseup = (fill: number): boolean => fill >= CLOSEUP_FILL;
export const isEmerged = (hidden: number): boolean => hidden < EMERGED_HIDDEN_MAX;
export const isLit = (litAmt: number): boolean => litAmt >= LIT_MIN;

/** Vận tốc của sinh vật (vx, vy) tại (cx, cy) có hướng về phía thợ lặn (dx, dy) đủ nhanh không. */
export function isApproaching(cx: number, cy: number, vx: number, vy: number, dx: number, dy: number): boolean {
  const ox = dx - cx;
  const oy = dy - cy;
  const d = Math.hypot(ox, oy);
  if (d < 1) return true;
  return (vx * ox + vy * oy) / d >= APPROACH_MIN_SPEED;
}

/** Trạng thái sinh vật/thợ lặn lúc chụp – đủ để xét mọi điều kiện đặc biệt. */
export interface SpecialState {
  alarm: number;
  fleeing: boolean;
  /** số cá thể cùng loài (kể cả chính nó) có trong khung */
  sameSpeciesInFrame: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  flipping: boolean;
  diverX: number;
  diverY: number;
  diverSpeed: number;
  /** sinh vật tò mò đang chủ động bơi quanh/lại gần thợ lặn */
  approachMode: boolean;
  fill: number;
  hidden: number;
  litAmt: number;
}

export function specialActive(kind: SpecialKind | undefined, s: SpecialState): boolean {
  switch (kind) {
    case 'calm':
      return isCalm(s.alarm, s.fleeing);
    case 'group':
      return isGroup(s.sameSpeciesInFrame);
    case 'side':
      return isSideOn(s.vx, s.vy, s.flipping);
    case 'approach':
      return s.approachMode || isApproaching(s.x, s.y, s.vx, s.vy, s.diverX, s.diverY);
    case 'steady':
      return isSteady(s.diverSpeed);
    case 'closeup':
      return isCloseup(s.fill);
    case 'emerged':
      return isEmerged(s.hidden);
    case 'lit':
      return isLit(s.litAmt);
    default:
      return false;
  }
}
