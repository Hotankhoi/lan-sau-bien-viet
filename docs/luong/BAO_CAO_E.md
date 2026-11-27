# Báo cáo luồng E – Tài liệu & trang (giai đoạn 1)

Nhánh `phase-1-E-pages`, tách từ commit hợp đồng `fe9afc3`.

## 1. Đã làm

### 5.8 – TR2: công cụ đo cho đợt thử nghiệm
- `src/core/csv.ts`: `csvCell` (bọc `"…"` khi có `,` `;` `"` Tab CR LF hoặc khoảng trắng đầu/cuối, nhân đôi `"`, chặn CSV injection `= + - @` Tab CR – trừ số âm thuần), `toCsv` (BOM `\uFEFF`, CRLF), `parseCsv` (đọc lại để kiểm tra).
- `src/core/metrics.ts`: `recordPlayDay`, `recordDive` (giữ `METRICS_MAX_DIVES` lượt gần nhất), `recordReadMore`, `summarizeMetrics`, `metricsCsvRows` (dòng 1–2 = tổng hợp 1 máy; các bảng: lượt lặn, Đọc thêm theo loài, câu trả lời bài kiểm tra). `defaultMetrics()` giữ nguyên.
- `src/core/prepost.ts`: `buildTestForm` (seed cố định theo mode; posttest luôn khác pretest cả thứ tự câu lẫn đáp án), `scoreTest`, `isTestScore`, `answerCorrectness`, `validateBank`.
- `scripts/prepost/build-prepost.ts` + `select.ts` + `doc.ts`: sinh một lần 10 câu từ `makeQuiz` → `src/data/prepost-questions.json` (đủ 7 dạng câu, 4 vùng, bỏ loài cần kiểm chứng, `reviewed: false`); `--doc` viết `docs/giao-vien/bai-kiem-tra-truoc-sau.md`.
- Màn **"📊 Xuất dữ liệu thử nghiệm"** (`?research=1`): giải thích dữ liệu ẩn danh chỉ trên máy, xem trước 9 số liệu chính, nút **Tải CSV** (`lan-sau-thu-nghiem-YYYYMMDD.csv`), link bài kiểm tra, cách mở bằng Excel; cảnh báo khi `?test=1`.
- **Bài kiểm tra trước/sau** (`?mode=pretest|posttest`): màn giới thiệu không hỏi tên (không có ô nhập nào), từng câu một, không báo đúng/sai, quay lại câu trước, xác nhận khi nộp thiếu / thoát / làm lại ghi đè; cuối bài chỉ hiện điểm + thời gian; lưu `Save.data.prepost.pre|post`.

### 5.6 – GV4, GV6
- Trang **"🔎 Nguồn và thẩm định"**: 46 loài theo 4 vùng – tên, tên khoa học, nguồn (riêng hoặc "nguồn chung"), ngày cập nhật ("Chưa thẩm định"), người thẩm định từ `src/data/reviewers.json` (đang trống → "Đang chờ thẩm định"); mục nguồn chung, người thẩm định chung, 10 loài cần kiểm chứng, nút sang trang Nguồn ảnh (`openImageCredits` của luồng C).
- `docs/giao-vien/`: `huong-dan-nhanh.md`, `giao-an-mau-1..3.md`, `phieu-hoc-tap.md`, `ban-do-bai-hoc.md`, `bai-kiem-tra-truoc-sau.md` – dòng đầu mỗi file "BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT".

### 5.7 – TR1
- Trang **"📦 Các gói"**: Cơ bản / Lớp học / Trường học / Trưng bày, mỗi tính năng ghi ✓ (đã có) hoặc 🕒 Dự kiến; không giá; "Miễn phí trong giai đoạn thí điểm – liên hệ để hợp tác"; liên hệ qua giáo viên hướng dẫn / trang giới thiệu dự án (không bịa email/URL).

Chữ hiển thị: `src/data/i18n/vi/pages.json` qua `t('pages.…')`. CSS riêng: `src/ui/pages/pages.css`.

## 2. Kiểm thử

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | Đạt (không lỗi) |
| `npm test` | Đạt – 9 file, 89 test |
| `npm run build` | Đạt |
| `PW_PORT=4185 npx playwright test tests/e2e/pages.spec.ts` | Đạt – 10/10 (5 test × desktop + mobile), 5,7 phút trên máy đang chạy nhiều trình duyệt song song |

Ghi chú e2e: lần chạy trước, test posttest trên desktop treo > 4 phút ở bước "chờ phần tử ổn định" vì cảnh Phaser vẫn vẽ phía sau màn che kín (đo được 1–38 khung hình/giây). Đã sửa gốc trong `pages.css` (bỏ `backdrop-filter`, ẩn canvas khi màn bài kiểm tra mở → 66–123 khung hình/giây), không dùng `force`; e2e kiểm canvas hiện lại khi về màn tiêu đề. Chi tiết: `QUYET_DINH_E.md` mục Kiểm thử e2e.

Unit test mới: `src/core/{csv,metrics,prepost}.test.ts`, `src/ui/pages/model.test.ts`, `scripts/prepost/{select,doc}.test.ts`.
E2E `tests/e2e/pages.spec.ts` (desktop 1366×768 + mobile 390×844): Nguồn và thẩm định thấy "Đang chờ thẩm định" (46 loài); Các gói 4 gói, không tràn ngang; `?research=1` tải CSV, kiểm tra tên file, 3 byte đầu `EF BB BF`, dòng tiêu đề; `?mode=pretest` làm 10 câu thấy điểm, không hiện đúng/sai, đã lưu; `?mode=posttest` thứ tự khác pretest, làm lại phải xác nhận.

## 3. Kiểm tra CSV mở bằng Excel

Máy làm việc **không có Excel** (trong `C:\Program Files\Microsoft Office\root\Office16` chỉ có `WINWORD.EXE`, không có `EXCEL.EXE`) → chưa thử mở bằng Excel thật. Đã kiểm tra:
- 3 byte đầu file tải về là `EF BB BF` (UTF-8 BOM) – e2e đọc trực tiếp file download; unit test `toCsv` mã hóa ra đúng 3 byte này.
- Nội dung đọc lại (`parseCsv`) giữ đúng tiếng Việt có dấu, dấu phẩy, ngoặc kép, xuống dòng.
- Mọi số là số nguyên (không có dấu thập phân).

**Nhóm tự kiểm tra trên máy có Excel:**
1. Vào game với `?research=1` → "📊 Xuất dữ liệu thử nghiệm" → **Tải CSV**.
2. **Bấm đúp** file `.csv` → Excel mở. Kiểm tra ô A1 là "Phiên bản bảng", các tiêu đề "Ngày chơi đầu tiên", "Số lần mở Đọc thêm" hiện đúng dấu; dòng 2 có số liệu, mỗi số một cột.
3. Nếu chữ lỗi (kiểu "PhiÃªn") hoặc mọi thứ dồn vào cột A (máy đặt dấu phân cách danh sách là `;`): mở Excel trống → **Data → From Text/CSV** → chọn file → "File Origin" chọn **65001: Unicode (UTF-8)**, "Delimiter" chọn **Comma** → **Load**.
4. Gộp nhiều máy: đổi tên file theo số máy (`may-01.csv`…), mở từng file, chép **dòng 2** sang một bảng chung có dòng tiêu đề của dòng 1.

## 4. Còn chưa làm / giới hạn
- Chưa thử Excel thật (xem mục 3).
- 10 câu bài kiểm tra chưa được giáo viên duyệt (`reviewed: false`) – danh sách việc cần xem: `CAN_XAC_MINH_E.md`.
- Nút "Báo lỗi nội dung" không làm ở đây (luồng C, đang ẩn vì chưa có email).
- Trang "Các gói" ghi "Đã có" cho tính năng giai đoạn 1 của luồng A/C/D – cần kiểm lại khi gộp (`YEU_CAU_TICH_HOP_E.md` mục 1).
- Nhiệm vụ `khoi_xa_ran_vong` có thể không hoàn thành được (chỉ 2 loài ở Vùng khơi xa – Tầng 1) – đã báo.

## 5. Tự kiểm tra nhanh
- `npm run dev` → màn tiêu đề → **🔎 Nguồn và thẩm định**, **📦 Các gói**.
- Thêm `?research=1` → **📊 Xuất dữ liệu thử nghiệm** → Tải CSV.
- `?mode=pretest`, `?mode=posttest` → làm bài, so thứ tự câu.
- `npx tsx scripts/prepost/build-prepost.ts` → "File hiện có trùng khớp với bộ câu sinh lại."
