/**
 * Độ dịch ngang (px) để một khối rộng `width`, tâm ở `center`, nằm trọn trong màn rộng `view` (chừa mép `pad`).
 * Khối rộng hơn chỗ trống → canh giữa màn.
 */
export function shiftInside(center: number, width: number, view: number, pad = 8): number {
  if (width + pad * 2 >= view) return Math.round(view / 2 - center);
  const half = width / 2;
  const want = Math.min(view - pad - half, Math.max(pad + half, center));
  return Math.round(want - center);
}
