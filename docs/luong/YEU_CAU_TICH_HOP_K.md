# Yêu cầu tích hợp – luồng K

Việc agent chính cần làm khi gộp `phase-3-K-lang` (file ngoài phần sở hữu của K). Số dòng theo commit hợp đồng `fe593ed`.

## 1. Bắt buộc / nên làm ngay khi gộp

| # | File | Sửa gì | Vì sao |
|---|---|---|---|
| 1 | `scripts/questions/generate.test.ts` (luồng H) dòng 14 + test "chữ an toàn / bảo tồn lấy nguyên văn từ repo" | Đổi `quizTs = readFileSync('src/systems/Quiz.ts')` thành đọc `src/data/i18n/vi/classroom.json` (các khóa `classroom.q.safetyAnswer`, `safetyWrong1..3`). Sau đó **xóa khối chú thích "Câu an toàn …"** trong `src/systems/Quiz.ts` (K để tạm cho test này qua) | Câu hỏi Chế độ lớp học đã chuyển sang i18n; test đang đối chiếu nguyên văn với mã nguồn Quiz.ts |
| 2 | `docs/BAN_DICH_CAN_DUYET.md` (luồng M) | Gộp danh sách trong `docs/luong/BAN_DICH_CAN_DUYET_K.md` | Hợp đồng: bản dịch nội dung khoa học phải đánh dấu cần duyệt |
| 3 | `README.md` / `docs/HUONG_DAN_KY_THUAT.md` | Gộp `docs/luong/HDKT_K.md` (cách thêm ngôn ngữ / khóa, quy tắc namespace, nút đổi ngôn ngữ) | Tài liệu chung thuộc agent chính |

## 2. Định dạng số/ngày theo ngôn ngữ (dùng `localeOf(getLang())` từ `src/core/lang.ts`)

| File | Dòng | Hiện tại |
|---|---|---|
| `src/ui/dom.ts` | 77 | `fmt()` → `toLocaleString('vi-VN')` (tiếng Anh sẽ hiện "1.234 points" thay vì "1,234 points") |
| `src/ui/pages/sources.ts` | 44 | `toLocaleDateString('vi-VN')` |
| `src/ui/progress/goals.ts` | 186 | `toLocaleDateString('vi-VN')` |
| `src/ui/quiz/ui.ts` | 23 | `toLocaleString('vi-VN', …)` |
| `src/ui/teacher/common.ts` | 46 | `toLocaleString('vi-VN', …)` |
| `src/core/quiz/text.ts` | 30 | `toLocaleLowerCase('vi')` – dùng để so khớp câu trả lời, **giữ nguyên** |

## 3. Chuỗi tiếng Việt còn viết cứng trong file của luồng khác (quét `src/**/*.ts`, bỏ chú thích)

Hiện ra với người dùng (nên chuyển sang `t()` – namespace của chủ file hoặc namespace mới):

| File | Dòng | Chuỗi | Ghi chú |
|---|---|---|---|
| `src/core/quiz/exportCsv.ts` | 11–13, 50 | Tiêu đề cột CSV kết quả ("Biệt danh", "Đề", "Loại bài", "Điểm"…), "Trên lớp", "Về nhà", "Có", "Câu " | File CSV giáo viên tải về. Nếu đổi theo ngôn ngữ thì giữ thứ tự cột; test của file này đang so tiêu đề tiếng Việt |
| `src/core/species.ts` | 33 | `{ title: 'Sách Đỏ Việt Nam' }` (PROJECT_SOURCES) | Hiện trong màn "Nguồn và thẩm định" / Sổ tay. Tiếng Anh: "Vietnam Red Data Book" |
| `src/services/firebase-validate.ts` | 97–128 | Tên trường trong lỗi kiểm dữ liệu (`bad('tiêu đề đề')`, `'biệt danh'`, `'điểm'`…) | Chỉ hiện nếu giao diện in nguyên thông báo lỗi; kiểm lại rồi quyết |
| `src/services/firebase.ts` | 151, 287, 323–388, 556, 575 | "quá thời gian chờ", "Giáo viên (emulator)", "tên lớp", "mục tiêu", "chưa vào lớp", "biểu tượng"… | Như trên (lỗi kiểm dữ liệu / tên hiển thị máy chủ thử) |
| `src/services/memory.ts` | 87–307 | "không phải chủ lớp", "chưa vào lớp", "Giáo viên (thử)", "tên lớp"… | Máy chủ lớp học giả (dev/e2e) – ưu tiên thấp |
| `src/art/submarine.ts` | 57 | Chữ "HẢI ÂU" vẽ trên thân tàu | Tên riêng – **giữ nguyên** |

Chỉ dành cho dev (K đề nghị giữ nguyên): `src/art/rasterize.ts:62`, `src/art/species/index.ts:21`, `src/core/backup.ts:79,86`, `src/core/prepost.ts:108–123` (kiểm file câu hỏi), `src/core/metrics.ts` (CSV nghiên cứu), `src/ui/lesson/pwa.ts:48,52` (console), `src/ui/teacher/testHook.ts:31,35`, `src/core/quiz/csvImport.ts:232` (ký tự "Đ" trong bộ nhận dạng đáp án Đúng/Sai – logic, giữ nguyên).

## 4. Khác (không gấp)

- `vite.config.ts`: manifest PWA (tên, mô tả) chỉ có tiếng Việt – manifest không đổi theo ngôn ngữ được trong một bản build; giữ tiếng Việt là hợp lý.
- `src/systems/Progress.ts` và `src/ui/Classroom.ts` còn viết cứng id vùng (`mien_trung`, `bac_bo`, `mien_nam`) cho luật mở khóa / vùng mặc định – thuộc phạm vi tách chủ đề (luồng L / agent chính), K không đổi logic.
- `tests/e2e/controls.spec.ts:211` (luồng B) – bài "lặn… chụp được một sinh vật" trên mobile chập chờn khi máy bận (chạm vào sinh vật đang bơi bị trượt; commit gốc `fe593ed` cũng chỉ qua 3/4 lần). Nên thêm vòng thử chạm tối đa 3 lần như bước chụp trong `dive.spec.ts`.
- Bản dịch tiếng Anh của namespace cũ (`title`, `common`, `settings`…) do M làm; khi gộp M, các nút menu và tiêu đề màn dùng lại khóa cũ (xem QUYET_DINH_K.md #2) sẽ tự sang tiếng Anh. `tests/e2e/lang.spec.ts` tìm nút menu bằng cả hai thứ tiếng (`/Cài đặt|Settings/`) nên vẫn qua sau khi gộp M.
