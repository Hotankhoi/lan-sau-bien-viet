/**
 * Chế độ tiết học, trang tạo tiết học + QR, chế độ chiếu chung, PWA (mục 5.5) – LUỒNG D sở hữu thư mục src/ui/lesson/.
 * App.ts gọi các hàm dưới đây (chữ ký giữ nguyên theo hợp đồng); phần thân nằm ở các file cùng thư mục.
 */
import './lesson.css';
import type { UiCtx } from '../ctx';
import type { DiveSummaryLite, LessonParams } from '../../core/types';
import * as Session from './session';
import { openLessonBuilder as builder } from './builder';
import { startProjector as projector } from './projector';
import { registerPwa as pwa } from './pwa';

/** Đang trong tiết học (?mode=lesson, đã bấm Bắt đầu) không. App dùng để thay màn tổng kết thường. */
export function isLessonActive(): boolean {
  return Session.isLessonActive();
}

/** Bắt đầu tiết học từ tham số URL: màn giới thiệu → vào thẳng nhiệm vụ (bỏ qua khóa vùng), đồng hồ đếm ngược. */
export function startLesson(ctx: UiCtx, p: LessonParams): void {
  Session.startLesson(ctx, p);
}

/** Màn tổng kết khi nổi lên (còn giờ → chỉ có "Lặn tiếp") hoặc hết giờ (tổng kết tiết học). */
export function lessonSummary(ctx: UiCtx, dive: DiveSummaryLite): HTMLElement {
  return Session.lessonSummary(ctx, dive);
}

/** Trang tạo tiết học cho giáo viên (chọn nhiệm vụ, số phút → link + mã QR). */
export function openLessonBuilder(ctx: UiCtx): void {
  builder(ctx);
}

/** Chế độ chiếu chung (?mode=projector). */
export function startProjector(ctx: UiCtx): void {
  projector(ctx);
}

/** Đăng ký service worker + thông báo "Có bản mới – tải lại". */
export function registerPwa(ctx: UiCtx): void {
  pwa(ctx);
}
