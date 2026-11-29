/**
 * TRANG GIÁO VIÊN (mục 6.3, 6.5, 6.6) – LUỒNG H sở hữu thư mục src/ui/teacher/.
 * App.ts gọi các hàm dưới đây (chữ ký giữ nguyên theo hợp đồng docs/HOP_DONG_GD2.md); phần thân do luồng H viết.
 *
 *  - hub.ts         khung: kết nối backend, đăng nhập Google (backend.signInTeacher), các thẻ; chưa có máy chủ
 *                   (backend.available = false) → t('backend.notConfigured') + công cụ không cần máy chủ
 *  - classes.ts     Lớp của tôi: tạo lớp, mã vào lớp + QR + link (?join=MÃ), mục tiêu, bảng xếp hạng, học sinh, XÓA LỚP
 *  - quizBuilder.ts Tạo đề: ngân hàng câu hỏi (lọc vùng/mức độ/dạng/số câu), câu tự soạn, nhập CSV, bài về nhà (?mode=homework…)
 *  - results.ts     Kết quả: bảng, câu sai nhiều nhất, loài ít người tìm thấy, "nghi bấm bừa", xuất CSV (UTF-8 BOM)
 *  - Công cụ khác:  Tạo tiết học (openLessonBuilder), Chế độ lớp học nhanh (ctx.classroom()), Thư gửi phụ huynh (openParentLetter)
 *  - testHook.ts    chỉ khi ?test=1&backend=fake: học sinh giả làm bài cho e2e
 */
import './teacher.css';
import '../quiz/quiz.css';
import type { UiCtx } from '../ctx';
import { openHub } from './hub';
import { installTestHook } from './testHook';

/** Mở trang giáo viên từ màn tiêu đề. */
export function openTeacherHub(ctx: UiCtx): void {
  installTestHook(ctx);
  openHub(ctx);
}

/** Bỏ ?mode=teacher khỏi thanh địa chỉ (giữ ?test=1, backend=fake…) để tải lại trang vào game bình thường. */
function clearTeacherMode(): void {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('mode') !== 'teacher') return;
    url.searchParams.delete('mode');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  } catch {
    /* trình duyệt chặn history – bỏ qua */
  }
}

/** ?mode=teacher – mở thẳng trang giáo viên (link gửi cho giáo viên). */
export function startTeacherMode(ctx: UiCtx): void {
  clearTeacherMode();
  openTeacherHub(ctx);
}
