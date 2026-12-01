/**
 * Chụp ảnh nét hơn màn hình: vùng khung ngắm được vẽ lại ở cỡ ảnh (PHOTO_SIZE), chia thành các ô vừa canvas. Hàm thuần.
 */

/** Cỡ ảnh lưu (px) theo chất lượng đồ họa – cùng tỉ lệ khung ngắm 300:210. */
export const PHOTO_SIZE = { high: { w: 1200, h: 840 }, low: { w: 900, h: 630 } } as const;
/** Ảnh nhỏ nằm trong bộ lưu (localStorage) – dùng khi không có ảnh nét. */
export const PHOTO_THUMB = { w: 480, h: 336 } as const;

export interface PhotoTile {
  /** góc trên-trái của ô trong ảnh (px ảnh) */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Chia ảnh W×H thành các ô không lớn hơn canvas. */
export function photoTiles(W: number, H: number, canvasW: number, canvasH: number): PhotoTile[] {
  const tw = Math.max(1, Math.floor(canvasW));
  const th = Math.max(1, Math.floor(canvasH));
  const out: PhotoTile[] = [];
  for (let y = 0; y < H; y += th) for (let x = 0; x < W; x += tw) out.push({ x, y, w: Math.min(tw, W - x), h: Math.min(th, H - y) });
  return out;
}

/**
 * Gốc phóng to của camera (px canvas) để ảnh = phép phóng thuần túy k lần quanh điểm f của màn hình hiện tại:
 * camera đang vẽ o + z(p − o); cần k(o + z(p − o) − f) = o' + kz(p − o').
 * Trả về null khi k·z ≈ 1 (không có gốc nào) – người gọi đổi k một chút.
 */
export function zoomOrigin(o: number, z: number, k: number, f: number): number | null {
  const d = 1 - k * z;
  if (Math.abs(d) < 0.01) return null;
  return (k * o * (1 - z) - k * f) / d;
}

/** Dấu nhận dạng ngắn của một ảnh (chuỗi data URL) – để ghép ảnh nét với đúng ảnh nhỏ trong bộ lưu. */
export function photoSig(s: string): string {
  let a = 5381;
  let b = 52711;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a, 33) ^ c;
    b = (Math.imul(b, 31) + c) | 0;
  }
  return `${s.length.toString(36)}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`;
}

/** Hệ số độ nét thêm cho texture: px ảnh mỗi px texture, không dưới 1 và không để canvas vượt maxDim. */
export function detailFactor(photoPxPerTexPx: number, texW: number, texH: number, maxDim: number): number {
  const cap = maxDim / Math.max(1, texW, texH);
  return Math.max(1, Math.min(photoPxPerTexPx, cap));
}
