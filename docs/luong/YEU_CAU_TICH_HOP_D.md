# Yêu cầu tích hợp – Luồng D

Luồng D chỉ sửa file của mình. Dưới đây là những việc agent chính (hoặc luồng khác) cần biết/làm khi gộp.
**Không có yêu cầu bắt buộc phải sửa file chung**: các điểm nối App.ts gọi sẵn (`parseAppMode`, `startLesson`, `isLessonActive`, `lessonSummary`, `openLessonBuilder`, `startProjector`, `registerPwa`) giữ nguyên chữ ký và đủ dùng.

## Không cần sửa (đã kiểm tra)

1. **`index.html` – `<link rel="manifest">`**: vite-plugin-pwa tự chèn `<link rel="manifest" href="/lan-sau-bien-viet/manifest.webmanifest">` khi build (đã kiểm tra trong `dist/index.html`, có test e2e). Không cần thêm tay.
2. **`vite.config.ts` – cấu hình PWA**: `scope`/`start_url` = `/lan-sau-bien-viet/`, `navigateFallback: 'index.html'` chạy đúng dưới base (test e2e: mất mạng tải lại vẫn hiện màn tiêu đề và link tiết học). Không cần đổi dòng nào.
   - Ghi chú: lúc build có cảnh báo `globPattern "species/*-thumb.webp"` không khớp file nào – do luồng C chưa có ảnh thật trong nhánh này; vô hại, tự hết khi gộp nhánh C.
3. **`src/vite-env.d.ts`** đã có `/// <reference types="vite-plugin-pwa/client" />` → `import { registerSW } from 'virtual:pwa-register'` đúng kiểu.

## Cần lưu ý khi gộp

4. **Luồng E (tài liệu giáo viên)**: nhiệm vụ `khoi_xa_ran_vong` nay yêu cầu **chụp 2 loài** (không phải 3) vì khơi xa Tầng 1 chỉ có 2 loài trong `species.json` (cá bướm chỉ, cá Napoleon). Tên hiển thị các nhiệm vụ nằm ở `lesson.task.<id>`, mô tả ở `lesson.taskDesc.<id>` (`src/data/i18n/vi/lesson.json`). Mục tiêu đầy đủ:
   | id | vùng · tầng | mục tiêu | phút gợi ý |
   |---|---|---|---|
   | `mien_trung_3_loai` | miền Trung · T1 | chụp 3 loài khác nhau | 15 |
   | `mien_trung_nhat_rac` | miền Trung · T1 | nhặt 5 món rác | 10 |
   | `mien_trung_anh_dep` | miền Trung · T1 | 2 loài có ảnh ≥ 2★ | 15 |
   | `bac_bo_3_loai` | Bắc Bộ · T1 | chụp 3 loài khác nhau | 15 |
   | `mien_nam_co_bien` | miền Nam · T1 | chụp 3 loài khác nhau | 15 |
   | `khoi_xa_ran_vong` | khơi xa · T1 | chụp **2** loài khác nhau | 15 |
5. **Luồng B (HUD)**: đồng hồ tiết học tự đặt ngay dưới phần tử `.hud .hud-tl` (ô oxy). Nếu luồng B đổi tên/bỏ class này, đồng hồ lùi về góc trên trái (top 14 px) và có thể đè lên ô oxy → giữ class `.hud-tl` hoặc báo lại để luồng D đổi bộ chọn trong `src/ui/lesson/session.ts` (`updateOverlay`).
6. **App.ts – nhiệm vụ ngày trong tiết học (tùy chọn, quyết định sản phẩm)**: `App.summary()` hiện `return` sang `Lesson.lessonSummary` **trước** `Progress.onDiveEnd(...)`, nên lượt lặn trong tiết học không cộng nhiệm vụ ngày/huy hiệu/chuỗi ngày. Luồng D để nguyên (tránh toast/hộp thoại của luồng A đè lên màn tiết học). Nếu muốn cộng: chuyển dòng `Progress.onDiveEnd(this.ctx(), lite);` lên trước khối `if (Lesson.isLessonActive()) {…}` trong `src/ui/App.ts` và kiểm tra các thông báo của luồng A không che nút "Lặn tiếp".
7. **sessionStorage** khóa `lan-sau-lesson-v1` (chỉ trong thẻ trình duyệt, không định danh) – ghi vào tài liệu quyền riêng tư (luồng E) cạnh khóa `lan-sau-save-v1`.
8. Kiểu `LessonTally`, `LessonPhoto`, `QuizSpecies`, `GoalProgress` khai báo trong `src/core/lesson.ts` (chỉ luồng D dùng) – không cần đưa vào `types.ts`.
