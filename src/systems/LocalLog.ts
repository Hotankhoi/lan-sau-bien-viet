/**
 * Ghi đo lường cục bộ, ẩn danh cho đợt thử nghiệm (mục 5.8). KHÔNG gửi dữ liệu đi đâu.
 * Logic nằm ở src/core/metrics.ts (luồng E); file này chỉ nối với bộ lưu.
 */
import { dayKey } from '../core/date';
import { recordDive, recordPlayDay, recordReadMore } from '../core/metrics';
import type { DiveSummaryLite } from '../core/types';
import { Save } from './Save';

export const LocalLog = {
  /** gọi một lần khi mở game */
  playDay(now = new Date()): void {
    Save.update((d) => (d.metrics = recordPlayDay(d.metrics, dayKey(now))));
  },
  dive(dive: DiveSummaryLite, now = new Date()): void {
    Save.update((d) => (d.metrics = recordDive(d.metrics, dive, dayKey(now))));
  },
  /** mở phần "Đọc thêm" của một loài trong Sổ tay */
  readMore(speciesId: string): void {
    Save.update((d) => (d.metrics = recordReadMore(d.metrics, speciesId)));
  },
};
