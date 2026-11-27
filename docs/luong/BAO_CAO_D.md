# Báo cáo – Luồng D (Lớp học, mục 5.5 – GV3)

Nhánh `phase-1-D-lesson` (từ commit hợp đồng `fe9afc3`). Quyết định: `QUYET_DINH_D.md`. Việc khi gộp: `YEU_CAU_TICH_HOP_D.md`.

## Đã làm

| Phần | File | Tóm tắt |
|---|---|---|
| Lõi (hàm thuần) | `src/core/lesson.ts` | `parseAppMode`, `sanitizeClassCode`, `sanitizeTaskId`, `clampMinutes`, `lessonError`, `findLessonTask`, `buildLessonUrl`, `buildModeUrl`, `remainingSeconds`, `formatClock`, `goalProgress` (tiến độ nhiệm vụ trong tiết), `reviveTally`, `lessonSpecies`, `makeProjectorQuestions` (câu "Đây là loài gì?", PRNG có seed, `reviewed: false`). |
| Dữ liệu | `src/data/lesson-tasks.json` | Giữ 6 id; `khoi_xa_ran_vong` đổi mục tiêu 3 → 2 loài (vùng/tầng chỉ có 2 loài). |
| Chữ | `src/data/i18n/vi/lesson.json` | Toàn bộ chữ của mảng (tiêu đề + mô tả 6 nhiệm vụ, mục tiêu, tiết học, trang giáo viên, chiếu chung, PWA). |
| Tiết học | `src/ui/lesson/session.ts`, `quiz.ts` | Màn giới thiệu (mã lớp, nhiệm vụ, vùng/tầng, số phút, nút lớn "Bắt đầu") → lặn thẳng vùng/tầng nhiệm vụ, **bỏ qua khóa vùng** → đồng hồ đếm ngược lớn + tiến độ (đếm qua bus `'photo'`, `'trash:pick'`; gỡ listener khi xong) → hết giờ `bus.emit('force:surface','timeout')`. Nổi lên giữa giờ: chỉ "Lặn tiếp" + kết quả. Hết giờ: tổng kết tiết học (đạt/chưa, số loài, ảnh đẹp nhất, rác, lần chạm san hô, thời gian, danh sách loài) + 5 câu trắc nghiệm (`makeQuiz` của chế độ lớp học cũ) + "Về màn hình chính". Link sai → màn báo lỗi + nút về màn chính. Lỡ tải lại trang → tiếp tục đúng giờ (sessionStorage). |
| Trang giáo viên | `src/ui/lesson/builder.ts`, `qr.ts` | 3 bước ngắn; chọn 6 nhiệm vụ (vùng/tầng/mục tiêu/phút gợi ý), số phút 5–45, mã lớp (nhắc không ghi tên); link `origin + BASE_URL + ?mode=lesson&…`, mã QR lớn (bấm để phóng to chiếu lên bảng), sao chép link, "Mở thử", link chế độ chiếu chung. |
| Chiếu chung | `src/ui/lesson/projector.ts` | Chọn vùng (tất cả/4 vùng) + số câu (5/10/15) → câu "Đây là loài gì?" chữ to, hình vẽ loài, 4 lựa chọn A–D; "Hiện đáp án" tô đáp án + "Bạn có biết?"; câu trước/tiếp; phím Space/Enter/←/→ (+ PageUp/PageDown của bút trình chiếu); toàn màn hình; nhãn "câu sinh tự động"; thoát về màn chính. |
| PWA | `src/ui/lesson/pwa.ts` | `registerSW` của `virtual:pwa-register`: dải "Có bản mới – tải lại" (Tải lại / Để sau) và toast "Đã sẵn sàng chơi khi mất mạng". `npm run dev`: module ảo là hàm rỗng → không lỗi. |
| Giao diện | `src/ui/lesson/lesson.css` | CSS riêng của mảng, dùng lại biến và class của `ui.css`. |

## Kiểm thử

- **Unit (Vitest)**: `src/core/lesson.test.ts` – 36 test (dữ liệu nhiệm vụ: đủ 6 id, đủ chuỗi i18n, mục tiêu làm được; làm sạch mã lớp/id/số phút với ký tự lạ, dấu tiếng Việt, emoji, HTML; `parseAppMode` các ca đúng/sai/thiếu/viết hoa/chế độ khác; `buildLessonUrl` mã hóa + khứ hồi; đồng hồ; tiến độ nhiệm vụ; câu chiếu chung: tái lập theo seed, 4 lựa chọn khác nhau, đáp án nhiễu cùng vùng, vùng ít loài). `src/ui/lesson/qr.test.ts` – 5 test: **mã QR giải bằng `jsqr` ra đúng URL** (có mã lớp, có `&`, có `%26`, mọi nhiệm vụ, ô 3 px; và chính ảnh PNG mà giao diện hiển thị).
- **E2E (Playwright, bản build + `vite preview`, cổng 4184, desktop 1366×768 + mobile 390×844 cảm ứng)**:
  - `tests/e2e/lesson.spec.ts`: link tiết học → giới thiệu đúng nhiệm vụ → Bắt đầu → đồng hồ chạy + đúng nhiệm vụ → nổi lên giữa giờ chỉ có "Lặn tiếp" (không bản đồ/nâng cấp) → lặn tiếp đúng vùng/tầng; `minutes=1` (kẹp 5) + `page.clock` tua 5 phút → tự nổi lên → tổng kết tiết học → 5 câu trắc nghiệm → về màn chính (địa chỉ hết `?mode`); link sai → màn báo lỗi; trang tạo tiết học → link đúng + **ảnh QR trên trang giải ra đúng link** + kẹp số phút + phóng to QR.
  - `tests/e2e/projector.spec.ts`: câu hỏi + 4 lựa chọn A–D, hiện đáp án + "Bạn có biết?", phím → Space Enter ←, hết bộ câu, thoát.
  - `tests/e2e/pwa.spec.ts`: `manifest.webmanifest` có `scope`/`start_url` = `/lan-sau-bien-viet/`, icon tải được, `<link rel="manifest">` có trong trang; service worker cache xong (toast offline) → tải lại để SW điều khiển → `context.setOffline(true)` → tải lại vẫn thấy màn tiêu đề và mở được link tiết học; `?test=1` vẫn chạy (dải kiểm thử + link tiết học).
  - Các spec chặn phông Google (bên thứ ba) và chờ `domcontentloaded`, đánh dấu `test.slow()`: máy chạy nhiều luồng Playwright cùng lúc nên một test có lúc mất 1–2 phút; service worker chỉ đăng ký sau sự kiện `load`.

## Kết quả

Lần chạy cuối (27/11/2026, Edge có sẵn, cổng 4184):

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | qua (0 lỗi) |
| `npm test` | 5 file, **67 test qua** (luồng D thêm 41: `lesson.test.ts` 36 + `qr.test.ts` 5) |
| `npm run build` | qua; PWA precache 58 mục (~2,4 MB), `manifest.webmanifest` + `sw.js` sinh ra, `<link rel="manifest">` tự chèn vào `index.html` |
| `PW_PORT=4184 npx playwright test tests/e2e/lesson.spec.ts tests/e2e/pwa.spec.ts tests/e2e/projector.spec.ts` | **16/16 qua** (8 test × desktop + mobile), 5,5 phút |

Cảnh báo lúc build không phải của luồng D: `globPattern "species/*-thumb.webp"` chưa khớp file nào (ảnh thật của luồng C chưa có trong nhánh này).

## Cách thử bằng tay

1. `npm run build && npx vite preview --host 127.0.0.1 --port 4184` → mở `http://127.0.0.1:4184/lan-sau-bien-viet/`.
2. **Tiết học**: màn chính → "⏱️ Tạo tiết học" → chọn nhiệm vụ, số phút, mã lớp → quét mã QR bằng điện thoại (cùng mạng thì thay `127.0.0.1` bằng IP máy) hoặc "Mở thử" → "Bắt đầu". Đồng hồ ở dưới ô oxy. Thử nhanh hết giờ: dùng link `…?mode=lesson&task=mien_trung_nhat_rac&minutes=5`.
3. **Chiếu chung**: `…/lan-sau-bien-viet/?mode=projector` (hoặc nút trên trang tạo tiết học) → chọn vùng/số câu → Space để hiện đáp án / sang câu.
4. **Offline (Chrome/Edge)**: mở trang một lần, chờ toast "Đã sẵn sàng chơi khi mất mạng" → tải lại trang một lần → DevTools › Application › Service Workers thấy `sw.js` "activated and is running" → DevTools › Network chọn **Offline** (hoặc tắt Wi-Fi) → tải lại: màn tiêu đề vẫn hiện, lặn được (phông Google thay bằng phông hệ thống nếu chưa cache). Link tiết học cũng mở được khi mất mạng.
5. **Có bản mới**: build lại sau khi sửa một chữ bất kỳ, giữ trang cũ đang mở rồi tải lại một lần → dải "🔄 Có bản mới – tải lại" hiện ở đáy màn hình → "Tải lại" (trang tự tải lại với bản mới) hoặc "Để sau".

## Chưa làm / giới hạn

- Chưa có thoát sớm khỏi tiết học (đúng yêu cầu "chỉ có Lặn tiếp"); muốn dừng thì đóng thẻ hoặc chờ hết giờ.
- Lượt lặn trong tiết học không cộng nhiệm vụ ngày/huy hiệu (App bỏ qua `Progress.onDiveEnd` khi đang trong tiết học – xem yêu cầu tích hợp số 6).
- Dải "Có bản mới" chỉ thử bằng tay (khó giả lập hai bản build trong cùng một lần chạy Playwright).
- Câu hỏi chiếu chung chỉ một dạng ("Đây là loài gì?"); giáo viên chưa sửa/duyệt được câu (để GV1/GV2 giai đoạn sau).
- Không có `CAN_XAC_MINH_D.md`: luồng D không thêm nội dung khoa học mới (mô tả nhiệm vụ lấy từ `REGIONS`/`ecosystems.json`; "Bạn có biết?" lấy `funFact` có sẵn).
