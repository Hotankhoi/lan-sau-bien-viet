# Báo cáo – Luồng H (câu hỏi và giáo viên, mục 6.5, 6.6; GV1, GV5, GV2)

Nhánh `phase-2-H-teacher` (từ commit hợp đồng `ff0e752`). Không push, không merge.

## Đã xong

1. **Ngân hàng 278 câu** `src/data/questions.json`, sinh bằng `scripts/questions/` từ dữ liệu loài/hệ sinh thái/chữ an toàn có sẵn – không viết kiến thức mới, không dùng loài `needsVerification`, `redBookVN`, `activeTime`, chuỗi `CAN_XAC_MINH`. Id ổn định, sinh lại giữ câu đã duyệt. Mọi câu `reviewed: false`.

   | Mức độ | mcq4 | true_false_4 | short_answer | Cộng |
   |---|---:|---:|---:|---:|
   | nhận biết | 114 | 3 | 47 | 164 |
   | thông hiểu | 27 | 39 | 4 | 70 |
   | vận dụng | 30 | 3 | 11 | 44 |
   | **Cộng** | 171 | 45 | 62 | **278** |

   44 câu vận dụng (tình huống) liệt kê kèm lý do trong `docs/luong/CAN_XAC_MINH_H.md`.
2. **Hàm thuần `src/core/quiz/`** + test: kiểm tra câu, chọn câu theo bộ lọc (vùng/mức độ/dạng/số câu, chọn đa dạng), xáo câu + đáp án theo seed `uid + quizId`, chấm 3 dạng (Đúng/Sai thang 0/0,1/0,25/0,5/1; trả lời ngắn chấp nhận gõ không dấu), nhập CSV báo lỗi đúng số dòng trong file (dòng trống, ô nhiều dòng, CRLF, `;`, BOM), thống kê (câu sai nhiều nhất, loài ít người tìm thấy, "nghi bấm bừa"), xuất CSV UTF-8 BOM chặn công thức. `src/core/csv.ts` thêm `detectDelimiter`, `parseCsvRecords` (giữ hàm cũ).
3. **Trình làm bài `playQuiz`** (`src/ui/quiz/`, đúng chữ ký khung): 3 dạng câu, thứ tự riêng từng học sinh, đồng hồ gợi ý, chuyển câu bằng ô số, nháp trên máy (tải lại / mất mạng không mất bài), nộp lỗi → thông báo + **Thử lại**, xem điểm + đáp án + giải thích, nhãn "Câu tự động – chờ giáo viên duyệt".
4. **Trang giáo viên** (`src/ui/teacher/`):
   - chưa có máy chủ → `t('backend.notConfigured')` + Tạo tiết học / Chế độ lớp học nhanh / Thư gửi phụ huynh;
   - đăng nhập Google (lỗi → câu thông báo của backend), nhắc quy định biệt danh (game không lưu tên thật);
   - **Lớp của tôi**: tạo lớp (tên, mục tiêu rác/Điểm Xanh, bảng xếp hạng giữa các lớp **mặc định tắt**), mã lớp chữ lớn + QR + link + chiếu lên bảng, tiến độ mục tiêu, đổi tên/mục tiêu, danh sách học sinh, **Xóa lớp** (gõ lại mã lớp, nói rõ không hoàn tác);
   - **Tạo đề**: lọc ngân hàng, xem trước, đổi/bỏ từng câu, câu tự soạn (biểu mẫu có kiểm tra), nhập CSV (bảng lỗi theo dòng) + tải file mẫu, duyệt câu nhập, bài về nhà 10 phút + vùng/tầng → link `homeworkLink` + QR, làm thử, sửa/xóa đề;
   - **Kết quả**: theo lớp/đề – bảng biệt danh, loại bài, điểm, thời gian làm, ngày làm, cờ **nghi bấm bừa**; câu sai nhiều nhất; loài ít bạn tìm thấy nhất; **Xuất CSV**.
   - Chạy ở 1366×768 và 390×844 không cuộn ngang (bảng có thanh cuộn riêng) – e2e kiểm tra.
5. **Tài liệu giáo viên**: `docs/giao-vien/huong-dan-lop-hoc.md` (tạo lớp, chiếu mã/QR, giao bài trên lớp và về nhà, xem kết quả, cờ nghi bấm bừa, xuất CSV mở bằng Excel, nhập CSV, xóa lớp, quy định biệt danh) và `docs/giao-vien/mau-cau-hoi.csv` (8 câu lấy từ ngân hàng, đủ 3 dạng × 3 mức, sinh bằng script, test khớp).
6. **Ghi chép**: `QUYET_DINH_H.md`, `CAN_XAC_MINH_H.md`, `YEU_CAU_TICH_HOP_H.md`, `HDKT_H.md`.

## Kiểm thử

- `npm run typecheck` qua; `npm test`: **36 file, 514 test qua** (93 test trong các file của luồng H: `src/core/quiz/*.test.ts`, `src/core/csv.test.ts`, `scripts/questions/generate.test.ts`, `src/ui/teacher/keys.test.ts`).
- `npm run format:check` qua.
- `npm run build` qua.
- e2e `PW_PORT=4193 npx playwright test tests/e2e/teacher.spec.ts`: **4/4 qua** (2 test × desktop 1366×768 + mobile 390×844):
  1. giáo viên đăng nhập (giả) → tạo lớp (kiểm tra tên quá ngắn, QR giải mã ra đúng link vào lớp) → tạo đề: lọc + chọn câu + đổi câu, câu tự soạn (báo lỗi khi thiếu), nhập CSV có 2 dòng lỗi (đúng số dòng 6, 7 dù có ô 2 dòng và dòng trống), duyệt câu nhập, bài về nhà (QR giải mã ra đúng link) → giáo viên làm thử → **thẻ thứ hai**: học sinh vào lớp bằng mã + làm bài bằng `playQuiz`, mở lại trang vẫn còn bài, nộp lỗi mạng (giả) → Thử lại → điểm + đáp án → 2 bài thêm thẳng vào "máy chủ" giả → giáo viên xem kết quả (cờ nghi bấm bừa đúng bài), câu sai nhiều nhất, loài ít bạn tìm thấy → **tải CSV** (BOM, tiêu đề, cột từng câu, "Có" ở bài bấm bừa) → danh sách học sinh → xóa lớp (sai mã → nút khóa; đúng mã chữ thường + khoảng trắng → xóa sạch lớp/mã/kết quả/đề);
  2. chưa kết nối máy chủ: thông báo + 3 công cụ, mở được Tạo tiết học.

## Chưa làm / giới hạn

- Phần học sinh trong e2e đi qua `window.__lanSauTeacherTest` (chỉ có với `?test=1&backend=fake`) vì "Lớp của em" là việc của luồng I; chưa chạy với Firebase Emulator (chỉ luồng G chạy emulator).
- Chưa có giáo viên bộ môn duyệt câu: mọi câu ngân hàng còn `reviewed: false` (xem `CAN_XAC_MINH_H.md`).
- Thống kê "câu sai nhiều nhất" chưa tách theo mệnh đề của câu Đúng/Sai.
- Không có bản tiếng Anh của `teacher.json` (giao diện tiếng Việt; khóa thiếu tự dùng tiếng Việt).

## Tự kiểm tra

```bash
npm run typecheck && npm test && npm run format:check
npx tsx scripts/questions/build-questions.ts          # phải báo "trùng khớp" cho cả 2 file
npm run build
PW_PORT=4193 npx playwright test tests/e2e/teacher.spec.ts
```
Thử tay: `npm run build && npx vite preview`, mở `/lan-sau-bien-viet/?test=1&backend=fake&mode=teacher` (giáo viên giả); mở thẻ khác cùng trình duyệt để làm học sinh (`window.__lanSauTeacherTest.playAsStudent('<mã lớp>', 'So 07', '<id đề>')` trong console). Không có `backend=fake` → trang báo "Chưa kết nối máy chủ lớp học".

## Khai báo AI

- Toàn bộ mã, test, script sinh câu hỏi và tài liệu của luồng H do **Claude Opus 5.5** (Anthropic, qua Claude Code) viết theo đề bài MASTER PROMPT mục 6.5–6.6 và `docs/HOP_DONG_GD2.md`; mỗi commit có dòng `Co-Authored-By: Claude Opus 5.5`.
- **Câu hỏi không do AI "biết" mà do script ghép từ dữ liệu có sẵn** của dự án (nội dung loài đã có từ giai đoạn trước); AI viết khuôn câu dẫn và 3 đáp án nhiễu kiểu hành vi của câu "mua sản phẩm" (ghi rõ trong `CAN_XAC_MINH_H.md`). Tất cả câu ở trạng thái **chờ giáo viên duyệt**.
- Tài liệu giáo viên là **bản nháp, cần giáo viên bộ môn duyệt** (dòng đầu mỗi file).
