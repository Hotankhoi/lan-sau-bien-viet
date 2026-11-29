# Yêu cầu tích hợp – Luồng H

Những thay đổi cần ở file không thuộc luồng H (agent chính / luồng khác quyết định).

## Agent chính

1. **`package.json`** – thêm script:
   ```json
   "questions": "tsx scripts/questions/build-questions.ts"
   ```
   (`npm run questions` = chạy thử, `npm run questions -- --write` = ghi `src/data/questions.json` + `docs/giao-vien/mau-cau-hoi.csv`, `npm run questions -- --list-vd` = in câu vận dụng.)
2. **`docs/HUONG_DAN_KY_THUAT.md`** – gộp nội dung `docs/luong/HDKT_H.md` (cấu trúc `src/core/quiz`, `src/ui/teacher`, `src/ui/quiz`; cách thêm/sinh lại/duyệt câu hỏi).
3. **`README.md` / danh mục tài liệu giáo viên** – thêm `docs/giao-vien/huong-dan-lop-hoc.md` và `docs/giao-vien/mau-cau-hoi.csv`.
4. (Gợi ý, không bắt buộc) `OPTION_COUNT = 4` và `CUSTOM_PREFIX = 'c_'` đang ở `src/core/quiz/model.ts`; nếu luồng G cần cùng hằng số cho `firestore.rules`/test rules thì chuyển sang `src/core/types.ts`.
5. Không cần sửa `App.ts`: `openTeacherHub` / `startTeacherMode` / `playQuiz` giữ đúng chữ ký khung. Không thêm gói npm (e2e dùng `jsqr`, `sharp` đã có).

## Luồng I (lớp học)

6. **Gọi `playQuiz`** (`src/ui/quiz`) cho bài trên lớp và bài về nhà:
   ```ts
   playQuiz(ctx, {
     quiz, uid: backend.studentUid()!, nickname: classLink.nickname,
     kind: 'quiz' | 'homework', newSpecies /* chỉ bài về nhà */, subtitle: tenLop,
     onSubmit: (r) => backend.submitResult(classId, r),   // PHẢI ném lỗi khi chưa lưu được → trình làm bài hiện "Thử lại"
     onExit: () => …,
   });
   ```
   `onSubmit` chỉ được trả về (resolve) khi kết quả đã lưu; trình làm bài tự giữ nháp và cho gửi lại.
7. Bài đang làm dở được giữ trong `localStorage` khóa `lan-sau-quiz-draft-v1:<quizId>:<uid>` (chế độ thử: `lan-sau-quiz-draft-v1_test:…`). Nếu "Rời lớp và xóa dữ liệu của em" (trang Quyền riêng tư) muốn xóa sạch cả dữ liệu trên máy, xóa thêm các khóa có tiền tố này.
8. Trang Quyền riêng tư: nút "giáo viên xóa lớp" dẫn tới `openTeacherHub(ctx)` (`src/ui/teacher`).
9. Khi "Lớp của em" xong, e2e của H có thể chuyển phần học sinh sang luồng thật; `window.__lanSauTeacherTest` (chỉ có với `?test=1&backend=fake`) có thể giữ hoặc bỏ.

## Luồng G (backend)

10. `firestore.rules` cần nhận đúng dạng dữ liệu luồng H ghi:
    - `quizzes/{id}.customQuestions[]`: `{ id ("c_…", ≤ 40), speciesId | topic (≤ 40), level, type, stem (≤ QUESTION_STEM_MAX), options (0 hoặc 4 chuỗi ≤ QUESTION_OPTION_MAX), answer (số 0–3 | 4 boolean | 1–4 chuỗi ≤ QUESTION_OPTION_MAX), explanation (≤ QUESTION_EXPLANATION_MAX, có thể rỗng), reviewed (bool), origin ('teacher' | 'csv') }`, tối đa `QUIZ_MAX_CUSTOM`.
    - `quizzes/{id}.settings`: `{ minutes (0–240), homework (bool), region?, tier?, filter: { regions[], levels[], types[], count } }`.
    - `results`: `answers[]` dài bằng số câu của đề (≤ `QUIZ_MAX_QUESTIONS`), `points` có thể lẻ (0,1 / 0,25 / 0,5), `score ≤ total`, `durationSec` số nguyên `0…RESULT_DURATION_MAX`, `newSpecies` chỉ có ở bài về nhà (không bao giờ ghi `undefined`).
11. `saveQuiz` khi sửa đề (có `id`): giao diện gửi lại toàn bộ đề; giữ `createdAt` cũ như bản giả `memory.ts` (`prev?.createdAt ?? now()`).

## Ghi chú kiểm thử

12. `tests/e2e/teacher.spec.ts` (test "chưa kết nối máy chủ lớp học") giả định bản build có `FIREBASE_CONFIG = null` và không bật `VITE_FIREBASE_EMULATOR`. Khi dán cấu hình Firebase thật, sửa test này (ví dụ chỉ kiểm tra khi không có cấu hình).
