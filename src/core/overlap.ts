/** Khung nổi (hướng dẫn…) nên ở chỗ nào để che ít nhất những thứ người chơi đang nhìn. Thuần, không phụ thuộc giao diện. */
import type { Rect } from './aim';

export function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Có nên dời sang chỗ kia: chỗ hiện tại đang che, chỗ kia che ít hơn hẳn (dưới một nửa) – tránh nhảy qua nhảy lại. */
export function shouldMove(current: Rect, other: Rect, obstacles: readonly Rect[]): boolean {
  const sum = (r: Rect) => obstacles.reduce((n, o) => n + overlapArea(r, o), 0);
  const now = sum(current);
  return now > 0 && sum(other) < now / 2;
}
