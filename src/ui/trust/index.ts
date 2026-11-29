/**
 * TRANG TIN CẬY (mục 6.7) – LUỒNG I sở hữu thư mục src/ui/trust/.
 *  - privacy.ts – Quyền riêng tư: thu gì (biệt danh, điểm, số loài, thời gian chơi, kết quả bài – chỉ khi vào lớp),
 *    lưu ở đâu (máy em / Firebase của nhóm dự án), ai xem (giáo viên của lớp; bảng xếp hạng chỉ tên lớp + tổng điểm),
 *    xóa thế nào (giáo viên xóa lớp – nút dẫn tới trang giáo viên; học sinh "Rời lớp và xóa bản ghi của em" có hộp xác nhận)
 *  - parents.ts – Thư gửi phụ huynh: trang in được (nội dung giống docs/giao-vien/thu-phu-huynh.md)
 */
import './trust.css';
import type { UiCtx } from '../ctx';
import { openPrivacy as privacy } from './privacy';
import { openParentLetter as parents } from './parents';

/** `back` (tùy chọn): nơi quay về; mặc định màn tiêu đề. */
export function openPrivacy(ctx: UiCtx, back?: () => void): void {
  privacy(ctx, back);
}

export function openParentLetter(ctx: UiCtx, back?: () => void): void {
  parents(ctx, back);
}
