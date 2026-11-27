/**
 * "Rạn san hô của tôi" lớn dần theo mốc tổng Điểm Xanh từng kiếm được (mục 5.3) – LUỒNG A sở hữu file này.
 * Hàm thuần.
 */
import type { ReefStage } from './types';

/**
 * Giai đoạn hiện tại theo greenTotal.
 *  - index: chỉ số giai đoạn đã đạt (mốc lớn nhất ≤ greenTotal) trong danh sách đã sắp tăng dần theo minGreenTotal
 *    (src/data/shop.json đã sắp sẵn, có test kiểm tra);
 *  - next: mốc kế tiếp (null = đã tới giai đoạn cuối);
 *  - progress: 0…1 từ mốc hiện tại tới mốc kế tiếp (giai đoạn cuối = 1).
 */
export function reefStage(greenTotal: number, stages: readonly ReefStage[]): { index: number; next: ReefStage | null; progress: number } {
  if (!stages.length) return { index: 0, next: null, progress: 0 };
  const sorted = [...stages].sort((a, b) => a.minGreenTotal - b.minGreenTotal);
  const total = Number.isFinite(greenTotal) ? Math.max(0, greenTotal) : 0;
  let index = 0;
  for (let i = 0; i < sorted.length; i++) if (total >= sorted[i].minGreenTotal) index = i;
  const next = sorted[index + 1] ?? null;
  if (!next) return { index, next: null, progress: 1 };
  const from = sorted[index].minGreenTotal;
  const span = next.minGreenTotal - from;
  const progress = span > 0 ? Math.max(0, Math.min(1, (total - from) / span)) : 1;
  return { index, next, progress };
}
