# Hướng dẫn kỹ thuật – Luồng H (ngân hàng câu hỏi, trang giáo viên, trình làm bài)

Phần này gộp vào `docs/HUONG_DAN_KY_THUAT.md`.

## 1. Cấu trúc code

### `src/core/quiz/` – hàm thuần (không DOM), test cạnh từng file

| File | Nội dung |
|---|---|
| `model.ts` | `LEVELS`, `TYPES`, `OPTION_COUNT` (4), `CUSTOM_PREFIX` (`c_`), `validateQuestion(q, {speciesIds, custom, allowEmptyExplanation})` → danh sách `{field, code, params}` (giao diện dịch bằng `teacher.err.<code>`) |
| `text.ts` | chuẩn hóa câu trả lời ngắn (`normalizeAnswer`, `shortAnswerMatches` – chấp nhận gõ không dấu), `charLen` (đếm ký tự Unicode) |
| `grade.ts` | `gradeQuestion`, `gradeQuiz` (câu trả lời theo thứ tự GỐC), `TF_SCALE` = 0 / 0,1 / 0,25 / 0,5 / 1, `isAnswered` |
| `prepare.ts` | `prepareQuiz(questions, uid, quizId)` xáo câu + đáp án theo seed; `toOriginalResponse` / `toDisplayedResponse` đổi qua lại thứ tự hiển thị ↔ gốc |
| `select.ts` | `filterBank`, `pickQuestions` (chọn đa dạng loài/dạng/mức độ), `replaceQuestion`, `resolveQuiz` (đề → danh sách câu), `questionRegion` |
| `csvImport.ts` | `importQuestionsCsv(text, {speciesIds, existingIds, room})` → `{questions, errors[{line, code, params}], rows}` (số dòng thật trong file), `questionToCsvRow`, `QUESTION_CSV_HEADER`, `SAMPLE_QUESTION_IDS`, `sampleQuestionsCsv` |
| `stats.ts` | `isSuspectedGuess` (`durationSec / số câu < GUESS_SEC_PER_QUESTION`), `questionStats`, `mostMissed`, `rareSpecies`, `scoreSummary` |
| `exportCsv.ts` | `resultsToCsv` (UTF-8 BOM, chặn công thức qua `src/core/csv.ts`), `resultsFileName` |

`src/core/csv.ts` có thêm `detectDelimiter` và `parseCsvRecords` (giữ số dòng vật lý, ô nhiều dòng, ngoặc kép không đóng); các hàm cũ giữ nguyên.

### `scripts/questions/` – sinh ngân hàng câu hỏi

- `generate.ts`: các mẫu câu (`q_look_`, `q_iucn_`, `q_iucncode_`, `q_sci_`, `q_eco_`, `q_danger_`, `q_fact_`, `q_role_`, `q_tf_<loài>`, `q_tf_iucn_<vùng>`, `q_tf_danger_<vùng>`, `q_ecosum_`, `q_threat_`, `q_sting_`, `q_buy_`, `q_help_`, `q_helpshort_`, `q_tf_an_toan_n`, `q_sos_115`, `q_safety_sting`), `generateBank`, `mergeWithExisting`, `countBy`.
- `build-questions.ts`: CLI (chạy thử / `--write` / `--list-vd`), kiểm tra mọi câu bằng `validateQuestion`.
- `generate.test.ts`: sinh lại khớp file, hợp lệ, đủ 3 mức × 3 dạng, không dùng dữ liệu chưa xác minh, đáp án đúng trích nguyên văn, nhiễu khác nhóm, câu trích tình huống có thật, file mẫu CSV khớp.

### `src/ui/quiz/` – trình làm bài (`playQuiz`, luồng I gọi)

- `index.ts`: `PlayQuizOptions` + `playQuiz(ctx, opts)` (chữ ký khung).
- `player.ts`: `runQuiz(ctx, opts, {preview})` – tải câu, xáo theo uid + quizId, 3 dạng câu, đồng hồ gợi ý, nháp `localStorage` (`lan-sau-quiz-draft-v1[_test]:<quizId>:<uid>`), nộp → `opts.onSubmit` (lỗi → Thử lại), xem đáp án + giải thích.
- `bank.ts`: `loadBank()` tải lười `src/data/questions.json` (file JS riêng lúc build), `bankById`, `quizQuestions(quiz)`.
- `ui.ts`: `confirmBox` (có chế độ bắt gõ lại chuỗi), `downloadText`, `reviewLabel`, `mmss`, `fmtScore`. `quiz.css`: lớp `tq-*` dùng chung với trang giáo viên.

### `src/ui/teacher/` – trang giáo viên

- `index.ts`: `openTeacherHub(ctx)`, `startTeacherMode(ctx)` (xóa `?mode=teacher` khỏi địa chỉ).
- `hub.ts`: khung – `getBackend()`; `available = false` → `t('backend.notConfigured')` + công cụ không cần máy chủ; đăng nhập; các thẻ. Trạng thái chung kiểu `Hub` (`common.ts`).
- `classes.ts` (Lớp của tôi), `quizBuilder.ts` (Tạo đề), `results.ts` (Kết quả).
- `common.ts`: bảng có cuộn ngang riêng, ảnh QR (`qrDataUrl` của luồng lesson), ô link + Sao chép, chiếu mã lên bảng, hiển thị câu hỏi cho giáo viên.
- `testHook.ts`: chỉ khi `?test=1&backend=fake` – `window.__lanSauTeacherTest.playAsStudent(...)` cho e2e.
- Chữ hiển thị: `src/data/i18n/vi/teacher.json` (cả chữ của trình làm bài: `teacher.play.*`). Khóa ghép động (`teacher.err.<code>`, `teacher.csvErr.<code>`, `teacher.level.*`…) được `src/ui/teacher/keys.test.ts` kiểm tra.

## 2. Thêm / sửa câu hỏi

### Sinh lại từ dữ liệu loài (sau khi sửa `species.json`)

```bash
npx tsx scripts/questions/build-questions.ts            # chạy thử: số câu theo mức × dạng, có khác file không
npx tsx scripts/questions/build-questions.ts --write    # ghi src/data/questions.json + docs/giao-vien/mau-cau-hoi.csv
npx tsx scripts/questions/build-questions.ts --list-vd  # bảng câu vận dụng → dán vào docs/luong/CAN_XAC_MINH_H.md
npm test                                                # generate.test.ts phải qua
```
(Sau khi tích hợp: `npm run questions -- --write`.)

- Câu đã duyệt (`reviewed: true`) và câu thêm tay **được giữ nguyên** khi sinh lại; nếu dữ liệu loài đổi làm bản sinh mới khác câu đã duyệt, script in danh sách để kiểm tra lại.
- Loài đánh dấu `needsVerification: true` tự động bị loại.
- Thêm mẫu câu mới: viết trong `generate.ts`, chỉ dùng trường đã xác minh, id dạng `q_<mẫu>_<loài>`; thêm kiểm tra vào `generate.test.ts`.

### Thêm câu bằng tay vào ngân hàng

Thêm vào mảng `questions` của `src/data/questions.json` một câu theo kiểu `BankQuestion` với id bắt đầu bằng `m_` (hoặc `origin: "teacher"`), ví dụ:

```json
{ "id": "m_an_toan_1", "topic": "an_toan", "level": "thong_hieu", "type": "mcq4",
  "stem": "…", "options": ["…", "…", "…", "…"], "answer": 0,
  "explanation": "…", "reviewed": true, "origin": "teacher" }
```
Giới hạn: câu dẫn ≤ `QUESTION_STEM_MAX`, mỗi đáp án ≤ `QUESTION_OPTION_MAX`, giải thích ≤ `QUESTION_EXPLANATION_MAX`; `true_false_4`: `answer` là 4 boolean; `short_answer`: `options: []`, `answer` là 1–4 cách viết. Chạy `build-questions` (giữ câu `m_`) rồi `npm test`.

### Duyệt câu

Giáo viên bộ môn đọc danh sách trong `docs/luong/CAN_XAC_MINH_H.md`; câu đạt → đổi `"reviewed": true` trong `src/data/questions.json` (nhãn "chờ giáo viên duyệt" biến mất). Câu sai → sửa nội dung và đặt `reviewed: true` (sinh lại vẫn giữ bản sửa), hoặc xóa khỏi mẫu trong `generate.ts`.

Giáo viên dùng game không sửa ngân hàng chung: câu tự soạn / nhập CSV chỉ nằm trong đề của lớp (`QuizDoc.customQuestions`, id `c_…`).

## 3. Kiểm thử

```bash
npm run typecheck && npm test
PW_PORT=4193 npx playwright test tests/e2e/teacher.spec.ts
```
e2e dùng `?test=1&backend=fake` (MemoryBackend, dữ liệu chung trong `localStorage['lan-sau-fake-backend-v1']`, danh tính từng thẻ trong `sessionStorage`), thẻ giáo viên và thẻ học sinh trong cùng một browser context.
