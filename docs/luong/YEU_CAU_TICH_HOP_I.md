# Yêu cầu tích hợp – luồng I (Lớp và tin cậy)

Luồng I **không sửa** file ngoài phạm vi (App.ts, Journal.ts, Save/save.ts, services, quiz, teacher… đều giữ nguyên). Các lời gọi trong khung của hợp đồng (`ClassUi.*`, `Trust.*`, `shareCardButton`) dùng được ngay, không cần sửa App/Journal. Dưới đây là những việc cần agent chính / luồng khác làm khi gộp.

## Bắt buộc / nên làm khi gộp

1. **Luồng H – `playQuiz`**: luồng I gọi `playQuiz(ctx, { quiz, uid, nickname, kind, newSpecies?, subtitle, onSubmit, onExit })`.
   - `onSubmit(r)` → `backend.submitResult(classId, r)`; lỗi được ném lại để H cho "thử lại".
   - `onExit()` → I mở lại "Lớp của em" (bài của lớp) hoặc xóa trạng thái bài về nhà rồi mở "Lớp của em" (bài về nhà).
   - Sau khi gộp H: chạy lại `tests/e2e/class.spec.ts` (test bài về nhà hiện chỉ kiểm tới bước gọi `playQuiz` vì khung rỗng gọi `onExit` ngay) và thêm bước làm bài + kiểm `results` có `kind: 'homework'`, `newSpecies`.
2. **Luồng F – loài bí ẩn**: loài bí ẩn chỉ xuất hiện ở lượt lặn thường. F nên kiểm tra `ClassUi.isHomeworkActive()` (và `Lesson.isLessonActive()`) để **không** cho loài bí ẩn xuất hiện trong bài về nhà / tiết học. I đã gọi `markMysteryFound` trong `onDiveEnd` (chỉ chạy ở lượt lặn thường).
3. **Luồng G – rules Firestore** phải cho phép đúng những gì giao diện I dùng (bản giả `MemoryBackend` đã kiểm tra như vậy):
   - học sinh ẩn danh: `joinClass`, `getClass` (lớp mình), `syncProgress` (giới hạn `MAX_*_PER_SYNC`), `cheer` (+1, đúng `CHEER_IDS`), `listClassQuizzes`, `getQuiz`, `submitResult`, `leaveClass` (xóa `students/{uid}` của chính mình);
   - ai cũng đọc được `publicClasses` (bảng xếp hạng) – chỉ có tên lớp + Điểm Xanh;
   - đọc lớp sau khi đã rời / lớp đã xóa → `permission` hoặc `not_found` (I hiển thị "Không tìm thấy lớp này" + nút xóa liên kết trên máy).
4. **Luồng H – Trang giáo viên**: lối tắt "Thư gửi phụ huynh" gọi `openParentLetter(ctx, back?)` (tham số `back` tùy chọn, có thể truyền hàm mở lại Trang giáo viên). Trang Quyền riêng tư có nút "Mở Trang giáo viên" gọi `openTeacherHub(ctx)`.

## Tùy chọn (không chặn)

5. **Cài đặt → "Xóa dữ liệu lưu"** (App/Settings): hiện chỉ xóa SaveData. Nên xóa thêm các khóa nhỏ của luồng I: `localStorage` `lan-sau-cheer-v1` (+ `_test`), `sessionStorage` `lan-sau-homework-v1`, `lan-sau-challenge-v1`. Nếu agent chính muốn gom vào SaveData (v4): trường `cheered?: Record<classId, number>` (mốc đã cổ vũ) – khi đó sửa `readCheerLog/writeCheerLog` trong `src/ui/class/state.ts`.
   Ngoài ra nên nhắc trong hộp xác nhận xóa: "Nếu đang ở trong lớp, hãy Rời lớp trước – xóa dữ liệu trên máy không xóa bản ghi trên máy chủ" (trang Quyền riêng tư đã ghi điều này).
6. **Màn tiêu đề**: có thể hiện chấm nhỏ trên nút "Lớp của em" khi có loài bí ẩn đang chờ (`mysteryHints` trong `src/core/class/mysteryHint.ts`). Không bắt buộc.
7. **Phông chữ**: trang Quyền riêng tư ghi thật là trang tải phông từ Google Fonts. Nếu agent chính chuyển sang tự lưu phông trong `public/`, sửa `trust.privacy.noTrack` và `trust.privacy.whereLogs` trong `src/data/i18n/vi/trust.json`.
8. **`docs/HUONG_DAN_KY_THUAT.md`**: chép nội dung `docs/luong/HDKT_I.md` vào mục lớp học / tin cậy.
