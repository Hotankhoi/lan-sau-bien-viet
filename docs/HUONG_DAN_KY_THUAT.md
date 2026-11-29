# Hướng dẫn kỹ thuật cho đội kế thừa (MASTER PROMPT mục 6.7)

Tài liệu cho người tiếp quản mã nguồn "Lặn Sâu: Sổ tay Biển Việt": cài đặt, build, deploy, cấu trúc mã, cách thêm loài, thêm câu hỏi, cập nhật Security Rules. Viết cho học sinh THPT đã biết dùng dòng lệnh cơ bản.

## 1. Cài đặt

1. Cài [Node.js](https://nodejs.org) bản 20 trở lên (máy phát triển hiện dùng Node 24; GitHub Actions dùng Node 22).
2. Tải mã: `git clone https://github.com/Hotankhoi/lan-sau-bien-viet.git` rồi `cd lan-sau-bien-viet`.
3. `npm install` (hoặc `npm ci` để cài đúng phiên bản trong `package-lock.json`).
4. Chạy thử: `npm run dev` → mở `http://127.0.0.1:5173/lan-sau-bien-viet/`.
5. Chỉ khi làm phần máy chủ lớp học (Firebase Emulator): cài **Java 11 trở lên** (máy hiện dùng Microsoft OpenJDK 21: `winget install Microsoft.OpenJDK.21`). Script `scripts/firebase/emu.mjs` tự tìm Java, không cần sửa PATH.

## 2. Lệnh thường dùng

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy bản phát triển (tự tải lại khi sửa mã) |
| `npm run build` | Kiểm tra kiểu (`tsc --noEmit`) rồi build bản production vào `dist/` |
| `npm run preview` | Xem thử bản build ở `http://127.0.0.1:4173/lan-sau-bien-viet/` |
| `npm test` | Unit test (Vitest) – logic thuần trong `src/core/`, `src/services/`, `scripts/` |
| `npm run test:rules` | Bật Firebase Emulator rồi chạy test Security Rules + test backend (`tests/rules/`) |
| `npm run emu` | Bật Emulator Auth + Firestore và giữ chạy (Ctrl+C để tắt) |
| `npm run e2e` | Kiểm thử giao diện (Playwright, trình duyệt Edge có sẵn) trên 1366×768 và 390×844 |
| `npm run check` | typecheck + unit test + kiểm tra dữ liệu loài |
| `npm run format` / `format:check` | Định dạng Prettier cho `src/core`, `scripts`, `tests` |
| `npm run validate:data` | Kiểm tra `src/data/species.json` |

Chạy nhiều bộ Playwright cùng lúc: đặt cổng khác nhau, ví dụ `PW_PORT=4191 npx playwright test tests/e2e/dive.spec.ts`. Không có Edge: `PW_CHANNEL=chrome`.

## 3. Deploy

- **Game (GitHub Pages):** mỗi lần push lên nhánh `main`, `.github/workflows/deploy.yml` chạy `npm ci` + `npm run build` và đưa `dist/` lên GitHub Pages. Đường dẫn con `/lan-sau-bien-viet/` cấu hình ở `vite.config.ts` (`base`). Đổi tên repo thì sửa dòng này.
- **Quy ước của nhóm:** làm trên nhánh riêng (`phase-2`, …), chạy đủ `npm run check`, `npm run test:rules`, `npm run e2e` trước khi gộp vào `main` – vì gộp vào `main` là đưa lên mạng ngay.
- **Security Rules** không tự deploy theo game: xem mục 7.
- Bản build có `VITE_FIREBASE_EMULATOR=1` chỉ để kiểm thử trên máy, **không bao giờ** deploy (GitHub Actions không đặt biến này).

## 4. Cấu trúc mã

| Thư mục | Nội dung |
|---|---|
| `src/core/` | **Logic thuần** (không Phaser, không DOM), có test `*.test.ts` cạnh file: lưu + chuyển đổi dữ liệu (`save.ts`), mã sao lưu, nhiệm vụ, huy hiệu, cửa hàng, chấm ảnh, i18n, chế độ URL (`appMode.ts`), mã lớp (`classCode.ts`), loài bí ẩn (`mystery.ts`), bộ lọc biệt danh (`filter.ts`), thử thách khi lặn (`dive/`), câu hỏi (`quiz/`), lớp học (`class/`) |
| `src/core/types.ts` | Kiểu dữ liệu và hằng số dùng chung (giới hạn độ dài, mức tăng điểm…). Đổi số ở đây phải đổi cả `firestore.rules` |
| `src/services/` | Backend lớp học: `types.ts` (interface `ClassBackend`), `index.ts` (`getBackend()`), `firebase.ts` (Firestore + Auth), `memory.ts` (bản giả cho test), `config.ts` (cấu hình Firebase) |
| `src/scenes/DiveScene.ts` | Cảnh lặn Phaser (một cảnh duy nhất) |
| `src/systems/` | Thế giới, hành vi sinh vật, lưu trữ (`Save.ts`), âm thanh, thành tựu |
| `src/ui/` | Giao diện DOM đè lên canvas: `App.ts` điều phối màn hình; mỗi mảng một thư mục (`progress`, `compare`, `lesson`, `pages`, `onboarding`, `teacher`, `quiz`, `class`, `trust`, `quickdive`) |
| `src/art/` | Hình vẽ bằng mã (SVG) của sinh vật, môi trường |
| `src/data/` | Dữ liệu: `species.json`, `questions.json`, `lesson-tasks.json`, `missions.json`, `badges.json`, `shop.json`, `image-credits.json`, `reviewers.json`, `i18n/vi/<mảng>.json` |
| `scripts/` | Script sinh dữ liệu (ảnh thật, câu hỏi, bài kiểm tra trước/sau, emulator) |
| `tests/e2e/` | Playwright; `tests/rules/` test Security Rules |
| `docs/` | Tài liệu: quyết định kỹ thuật, nội dung cần xác minh, khai báo AI, tài liệu giáo viên (`docs/giao-vien/`) |

Nguyên tắc khi sửa:
- Mọi chữ hiển thị qua `t('<mảng>.<khóa>')` (`src/core/i18n.ts`); thêm khóa vào `src/data/i18n/vi/<mảng>.json`. Test `src/core/i18n.test.ts` báo khóa thiếu.
- Dữ liệu lưu của người chơi: khóa `lan-sau-save-v1` trong localStorage, bên trong ghi `version` (hiện là 3). Thêm trường → tăng `SAVE_VERSION`, viết nhánh chuyển đổi trong `migrate()` và test (`src/core/save.test.ts`). **Không bao giờ** đổi khóa hay xóa trường cũ.
- Không bịa kiến thức khoa học: trường chưa xác minh để `"CAN_XAC_MINH"` và ghi vào `docs/NOI_DUNG_CAN_XAC_MINH.md`.
- Không thu dữ liệu định danh của học sinh, không chat tự do, không quảng cáo/analytics bên thứ ba.

## 5. Thêm một loài mới

1. Thêm một mục vào `src/data/species.json` (các trường: `id` chữ thường không dấu, `nameVi`, `nameSci`, `nameEn`, `region`, `tier`, `rarity`, `danger`, `iucn`, `sizeCm`, `behavior`, `ecosystem`, `redBookVN`, `visual`, `appearance`, `description`, `funFact`, `ecoRole`; tùy chọn `activeTime`, `sources`, `lastVerified`, `needsVerification`). Mọi thông tin khoa học phải có nguồn; chưa chắc → `"needsVerification": true`.
2. Chạy `npm run validate:data`.
3. Vẽ hình: tạo `src/art/species/<id>.ts` (xem `docs/ART_AGENT_GUIDE.md` và các file loài có sẵn); registry tự nạp. Chưa có hình thì game dùng hình tạm. Xem thử: `npm run art:preview -- <id>`; ảnh nhỏ: `npm run art:thumbs -- <id>`.
4. Ảnh thật (không bắt buộc): `npx tsx scripts/images/fetch-species-images.ts --only <id>` rồi một người duyệt đúng loài ở `docs/DUYET_ANH.html` và đặt `verifiedByHuman: true` trong `src/data/image-credits.json`.
5. Câu hỏi về loài mới: sinh lại ngân hàng câu hỏi (mục 6).
6. Chạy `npm run check` và `npm run e2e`.

## 6. Thêm câu hỏi

<!-- BEGIN HDKT_H -->

_(gộp từ `docs/luong/HDKT_H.md`)_

Phần này gộp vào `docs/HUONG_DAN_KY_THUAT.md`.

### 6.1. Cấu trúc code

#### `src/core/quiz/` – hàm thuần (không DOM), test cạnh từng file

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

#### `scripts/questions/` – sinh ngân hàng câu hỏi

- `generate.ts`: các mẫu câu (`q_look_`, `q_iucn_`, `q_iucncode_`, `q_sci_`, `q_eco_`, `q_danger_`, `q_fact_`, `q_role_`, `q_tf_<loài>`, `q_tf_iucn_<vùng>`, `q_tf_danger_<vùng>`, `q_ecosum_`, `q_threat_`, `q_sting_`, `q_buy_`, `q_help_`, `q_helpshort_`, `q_tf_an_toan_n`, `q_sos_115`, `q_safety_sting`), `generateBank`, `mergeWithExisting`, `countBy`.
- `build-questions.ts`: CLI (chạy thử / `--write` / `--list-vd`), kiểm tra mọi câu bằng `validateQuestion`.
- `generate.test.ts`: sinh lại khớp file, hợp lệ, đủ 3 mức × 3 dạng, không dùng dữ liệu chưa xác minh, đáp án đúng trích nguyên văn, nhiễu khác nhóm, câu trích tình huống có thật, file mẫu CSV khớp.

#### `src/ui/quiz/` – trình làm bài (`playQuiz`, luồng I gọi)

- `index.ts`: `PlayQuizOptions` + `playQuiz(ctx, opts)` (chữ ký khung).
- `player.ts`: `runQuiz(ctx, opts, {preview})` – tải câu, xáo theo uid + quizId, 3 dạng câu, đồng hồ gợi ý, nháp `localStorage` (`lan-sau-quiz-draft-v1[_test]:<quizId>:<uid>`), nộp → `opts.onSubmit` (lỗi → Thử lại), xem đáp án + giải thích.
- `bank.ts`: `loadBank()` tải lười `src/data/questions.json` (file JS riêng lúc build), `bankById`, `quizQuestions(quiz)`.
- `ui.ts`: `confirmBox` (có chế độ bắt gõ lại chuỗi), `downloadText`, `reviewLabel`, `mmss`, `fmtScore`. `quiz.css`: lớp `tq-*` dùng chung với trang giáo viên.

#### `src/ui/teacher/` – trang giáo viên

- `index.ts`: `openTeacherHub(ctx)`, `startTeacherMode(ctx)` (xóa `?mode=teacher` khỏi địa chỉ).
- `hub.ts`: khung – `getBackend()`; `available = false` → `t('backend.notConfigured')` + công cụ không cần máy chủ; đăng nhập; các thẻ. Trạng thái chung kiểu `Hub` (`common.ts`).
- `classes.ts` (Lớp của tôi), `quizBuilder.ts` (Tạo đề), `results.ts` (Kết quả).
- `common.ts`: bảng có cuộn ngang riêng, ảnh QR (`qrDataUrl` của luồng lesson), ô link + Sao chép, chiếu mã lên bảng, hiển thị câu hỏi cho giáo viên.
- `testHook.ts`: chỉ khi `?test=1&backend=fake` – `window.__lanSauTeacherTest.playAsStudent(...)` cho e2e.
- Chữ hiển thị: `src/data/i18n/vi/teacher.json` (cả chữ của trình làm bài: `teacher.play.*`). Khóa ghép động (`teacher.err.<code>`, `teacher.csvErr.<code>`, `teacher.level.*`…) được `src/ui/teacher/keys.test.ts` kiểm tra.

### 6.2. Thêm / sửa câu hỏi

#### Sinh lại từ dữ liệu loài (sau khi sửa `species.json`)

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

#### Thêm câu bằng tay vào ngân hàng

Thêm vào mảng `questions` của `src/data/questions.json` một câu theo kiểu `BankQuestion` với id bắt đầu bằng `m_` (hoặc `origin: "teacher"`), ví dụ:

```json
{ "id": "m_an_toan_1", "topic": "an_toan", "level": "thong_hieu", "type": "mcq4",
  "stem": "…", "options": ["…", "…", "…", "…"], "answer": 0,
  "explanation": "…", "reviewed": true, "origin": "teacher" }
```
Giới hạn: câu dẫn ≤ `QUESTION_STEM_MAX`, mỗi đáp án ≤ `QUESTION_OPTION_MAX`, giải thích ≤ `QUESTION_EXPLANATION_MAX`; `true_false_4`: `answer` là 4 boolean; `short_answer`: `options: []`, `answer` là 1–4 cách viết. Chạy `build-questions` (giữ câu `m_`) rồi `npm test`.

#### Duyệt câu

Giáo viên bộ môn đọc danh sách trong `docs/luong/CAN_XAC_MINH_H.md`; câu đạt → đổi `"reviewed": true` trong `src/data/questions.json` (nhãn "chờ giáo viên duyệt" biến mất). Câu sai → sửa nội dung và đặt `reviewed: true` (sinh lại vẫn giữ bản sửa), hoặc xóa khỏi mẫu trong `generate.ts`.

Giáo viên dùng game không sửa ngân hàng chung: câu tự soạn / nhập CSV chỉ nằm trong đề của lớp (`QuizDoc.customQuestions`, id `c_…`).

### 6.3. Kiểm thử

```bash
npm run typecheck && npm test
PW_PORT=4193 npx playwright test tests/e2e/teacher.spec.ts
```
e2e dùng `?test=1&backend=fake` (MemoryBackend, dữ liệu chung trong `localStorage['lan-sau-fake-backend-v1']`, danh tính từng thẻ trong `sessionStorage`), thẻ giáo viên và thẻ học sinh trong cùng một browser context.

<!-- END HDKT_H -->

## 7. Máy chủ lớp học (Firebase) và Security Rules

<!-- BEGIN HDKT_G -->

_(gộp từ `docs/luong/HDKT_G.md`)_

Đây là phần của luồng G trong `docs/HUONG_DAN_KY_THUAT.md`; agent chính gộp vào file đó. Gồm 7 mục: cấu trúc mã, chạy emulator, chạy test, sửa luật, sửa danh sách từ cấm biệt danh, **tạo dự án Firebase thật** và giới hạn đã biết.

### 7.1. Cấu trúc mã

| File | Vai trò | Ai sở hữu |
|---|---|---|
| `src/services/types.ts` | Hợp đồng `ClassBackend`, kiểu tài liệu Firestore, `BackendError` | agent chính |
| `src/services/index.ts` | `getBackend()` chọn bản: `?test=1&backend=fake` → bản giả; build có `VITE_FIREBASE_EMULATOR=1` → emulator; `FIREBASE_CONFIG` khác `null` → Firebase thật; còn lại → "chưa kết nối". SDK Firebase **tải lười** (import động), nên người chỉ chơi một mình không phải tải SDK. | agent chính |
| `src/services/config.ts` | `FIREBASE_CONFIG` (đang `null`) + địa chỉ emulator | agent chính |
| `src/services/memory.ts` | Bản giả (unit test + e2e), kiểm quyền giống rules | agent chính |
| `src/services/firebase.ts` | `createFirebaseBackend(opts)`: hiện thực toàn bộ `ClassBackend` bằng `firebase/app`, `firebase/auth`, `firebase/firestore`. Có hai app riêng: `lan-sau-hs` cho học sinh (ẩn danh) và `lan-sau-gv` cho giáo viên (Google). | G |
| `src/services/firebase-validate.ts` | Hàm thuần: kiểm dữ liệu trước khi gửi (phần rules không kiểm được) + `toBackendError` (đổi lỗi Firebase sang mã của hợp đồng) | G |
| `src/services/firebase-limits.ts` | Các giới hạn mà `types.ts` chưa có (id ≤ 40 ký tự, 3 sao/loài, bảng xếp hạng ≤ 50 lớp, trang xóa 100 tài liệu, hạn chờ đọc 15 giây…) | G |
| `firestore.rules` | Luật bảo mật; hằng số ở đầu file (`function C_…()`) | G |
| `firestore.indexes.json` | Chỉ mục ghép. Hiện **trống** vì mọi truy vấn chỉ dùng một trường. | G |
| `firebase.json`, `.firebaserc` | Cấu hình CLI + emulator (Auth 9099, Firestore 8080); dự án mặc định `demo-lan-sau` | G |
| `scripts/firebase/emu.mjs` | Chạy Firebase CLI với Java đã cài, không cần sửa PATH | G |
| `tests/rules/firestore.rules.test.ts` | 72 test luật (`@firebase/rules-unit-testing`), có 4 ca bắt buộc | G |
| `tests/rules/backend.test.ts` | 20 test FirebaseBackend thật trên emulator: 10 kịch bản giống hệt `memory.test.ts` + 10 ca riêng | G |
| `src/services/firebase-rules.test.ts` | Chạy trong `npm test`, không cần emulator: hằng số trong rules phải bằng hằng số TypeScript | G |
| `src/core/filter.ts`, `src/data/blocked-words.json` | Bộ lọc biệt danh (`checkNickname`) + danh sách từ cấm | G |

Mô hình dữ liệu: `docs/HOP_DONG_GD2.md` mục 4. Lý do của từng lựa chọn: `docs/luong/QUYET_DINH_G.md`.

### 7.2. Emulator (chạy trên máy, không cần dự án Firebase thật)

Cần có **Java ≥ 11**. Script tự tìm JDK trong `JAVA_HOME`, `C:\Program Files\Microsoft`, `C:\Program Files\Java`, `C:\Program Files\Eclipse Adoptium` hoặc `/usr/lib/jvm`. Firebase CLI có sẵn trong `devDependencies` (`firebase-tools`), nên chỉ cần `npm ci`.

Dự án `demo-lan-sau`: tiền tố `demo-` nghĩa là chỉ chạy trên máy. Không cần đăng nhập, không cần khóa, và không chạm tới Firebase thật.

```bash
npm run emu          # bật emulator Auth (127.0.0.1:9099) + Firestore (127.0.0.1:8080), giữ chạy; Ctrl+C để tắt
npm run test:rules   # tự bật emulator → chạy tests/rules/** → tự tắt (khoảng 1–1,5 phút)
```

Muốn chạy riêng một file test:

```bash
node scripts/firebase/emu.mjs exec "npx vitest run -c vitest.rules.config.ts tests/rules/backend.test.ts"
```

Muốn **chơi thử game nối với emulator**:

1. Cửa sổ dòng lệnh 1: `npm run emu`.
2. Cửa sổ dòng lệnh 2: PowerShell `$env:VITE_FIREBASE_EMULATOR='1'; npm run dev`, hoặc bash `VITE_FIREBASE_EMULATOR=1 npm run dev`.
3. Mở http://127.0.0.1:5173.

Khi đó:
- Giáo viên "đăng nhập Google" bằng một tài khoản giả, không có cửa sổ popup. Mã tài khoản giả được giữ trong `localStorage['lan-sau-emu-teacher-v1']`, nên đăng nhập lại vẫn là cùng một giáo viên. Muốn đóng vai giáo viên khác: xóa khóa đó, hoặc mở cửa sổ ẩn danh.
- Học sinh đăng nhập ẩn danh như bản thật.
- Dữ liệu mất khi tắt emulator.

**Tắt xong phải kiểm tra cổng đã đóng.** PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 8080,9099,4400,4500 -State Listen -ErrorAction SilentlyContinue
```

Lệnh không in gì nghĩa là đã tắt hết. Nếu còn, dừng tiến trình theo cột `OwningProcess`: `Stop-Process -Id <số>`.

Lưu ý về emulator:
- Giao diện Emulator UI đang tắt (`"ui": { "enabled": false }` trong `firebase.json`) cho đỡ tốn bộ nhớ. Muốn xem dữ liệu thì tạm bật lại.
- Emulator **không báo thiếu chỉ mục ghép**. Bản thật thì báo lỗi `failed-precondition` khi thiếu chỉ mục (xem mục 4).

### 7.3. Kiểm thử

| Lệnh | Gồm | Cần emulator |
|---|---|---|
| `npm test` | Toàn bộ unit test. Phần của G: `src/core/filter.test.ts` (13), `src/services/firebase-validate.test.ts` (10), `src/services/firebase-rules.test.ts` (5) | không |
| `npm run test:rules` | `tests/rules/firestore.rules.test.ts` (72) + `tests/rules/backend.test.ts` (20) | tự bật |

Test luật dùng `@firebase/rules-unit-testing`:
- `asTeacher(uid)` đăng nhập với `sign_in_provider: 'google.com'`, `asStudent(uid)` với `'anonymous'` (xem `tests/rules/helpers.ts`).
- Dựng dữ liệu bằng `seedRaw` (bỏ qua rules).
- Ca bị từ chối dùng `mustFail(promise, 'nhãn')`, để biết ngay ca nào hỏng.
- Bốn ca bắt buộc của mục 6.2 đánh dấu `[BẮT BUỘC]`.

Test backend tạo nhiều "máy" bằng `createFirebaseBackend({ emulator: true, appSuffix: '-mayN' })`: mỗi app Firebase tên riêng là một danh tính riêng. Dữ liệu được xóa (`clearFirestore`) trước mỗi test.

### 7.4. Sửa luật (`firestore.rules`)

1. Sửa luật. Cần số mới thì thêm hàm `function C_TEN() { return …; }` ở đầu file, cùng số đó trong `src/core/types.ts` (hoặc `firebase-limits.ts`), rồi thêm cặp tên vào bảng so sánh trong `src/services/firebase-rules.test.ts`. Thân luật **không được có số trần** (ngoài 0 và 1); test sẽ báo nếu có.
2. Nhớ giới hạn của engine (đo trên emulator, xem QUYET_DINH_G):
   - tối đa 10 lệnh `get()`/`exists()` cho một yêu cầu đọc/ghi một tài liệu, 20 cho lô/transaction;
   - khoảng 1000 biểu thức mỗi yêu cầu, và tham số hàm bị tính lại mỗi lần dùng;
   - chuỗi `&&` quá dài không biên dịch được;
   - `size()` của chuỗi đếm UTF-16;
   - không có vòng lặp, nên đừng kiểm từng phần tử của danh sách dài.
3. Thêm test cho cả ca được phép lẫn ca bị từ chối vào `tests/rules/firestore.rules.test.ts`.
4. Chạy `npm test` (so hằng số) và `npm run test:rules`.
5. Đổi mô hình dữ liệu thì phải sửa cùng lúc `types.ts`, `memory.ts`, `firebase.ts`, `firebase-validate.ts`, rules và cả hai bộ test.
6. Thêm truy vấn lọc/sắp xếp theo **từ hai trường trở lên** thì phải thêm chỉ mục vào `firestore.indexes.json`, vì emulator không nhắc.
7. Đưa lên dự án thật: `npx firebase deploy --only firestore:rules,firestore:indexes --project <id-dự-án>` (mục 6, bước 8). Luật mới có thể mất vài phút mới áp dụng hết.

### 7.5. Danh sách từ cấm cho biệt danh (`src/data/blocked-words.json`)

`checkNickname(raw)` chạy các bước theo thứ tự, dừng ở bước đầu tiên không qua:

1. **Chuẩn hóa:** NFC, gộp khoảng trắng.
2. **Độ dài:** 2–20 ký tự.
3. **Ký tự:** chỉ chữ Latin (có dấu tiếng Việt), số, dấu cách, `.` `_` `-`.
4. **Từ cấm:** so với danh sách.

Kết quả là `{ ok: true, nickname }` hoặc `{ ok: false, reason }`.

Danh sách có 3 nhóm. Ghi chú cũng có ngay trong `_ghiChu` của file.

| Nhóm | So khớp | Khi nào dùng |
|---|---|---|
| `words` | Nguyên từ hoặc cụm từ, **sau khi bỏ dấu** (chữ thường a-z, 0-9) | Từ mà khi bỏ dấu **không** trùng từ thường |
| `accented` | Nguyên từ hoặc cụm từ, **giữ dấu** (NFC, chữ thường) | Từ tục tiếng Việt mà khi bỏ dấu lại trùng từ thường: `lồn` (lồng, lon), `cặc` (các), `điếm` (điểm)… |
| `embedded` | **Ở bất kỳ đâu** sau khi bỏ dấu và bỏ dấu cách/chấm/gạch | Chỉ cho tổ hợp chữ không thể ghép tình cờ từ âm tiết tiếng Việt (có f, w, z, sh, ss…) |

Bộ lọc tự xử lý các kiểu lách sau, nên **không cần** thêm biến thể vào danh sách:
- chữ toàn khổ;
- số thay chữ (0→o 1→i 3→e 4→a 5→s 7→t), chỉ áp dụng trong từ có cả chữ lẫn số;
- lặp chữ (`fuuuck`);
- chèn dấu chấm hoặc dấu cách giữa các chữ (`f.u.c.k`).

Biệt danh có từ 8 chữ số liền nhau trở lên (giống số điện thoại) cũng bị chặn.

Thêm từ:
1. Chọn đúng nhóm.
2. Thêm một ví dụ vào mảng `BAD` của `src/core/filter.test.ts`.
3. Chạy `npx vitest run src/core/filter.test.ts`. Test kiểm định dạng file, kiểm mỗi từ trong danh sách tự bị chặn, và kiểm **không chặn nhầm** tên 46 loài (có dấu, không dấu, tiếng Anh, tên khoa học) cùng ~65 biệt danh thường như "Cá Heo 07", "Rùa Xanh", "Ốc Anh Vũ", "Cá Đèn Lồng", "Điểm Cao", "Phúc Khang".

Thêm loài mới thì test tự quét tên loài đó.

Bộ lọc chỉ chạy ở trình duyệt: ở giao diện và trong `FirebaseBackend.joinClass`. Rules chỉ kiểm độ dài và ký tự, vì không đủ ngân sách để duyệt danh sách. Giáo viên vẫn là người giám sát cuối: biệt danh chỉ giáo viên của lớp đó xem được.

### 7.6. Tạo dự án Firebase thật (gói Spark – miễn phí)

Do **người của nhóm** tự làm, bằng tài khoản Google của nhóm hoặc trường, không dùng tài khoản của học sinh. Agent không tạo dự án và không đăng nhập thay. Tên nút trên Firebase console có thể khác đôi chút theo thời gian.

1. **Tạo dự án.**
   - Vào https://console.firebase.google.com → **Create a project / Tạo dự án** → đặt tên (ví dụ `lan-sau-so-tay-bien-viet`).
   - Ở bước Google Analytics, **tắt** Analytics: game không dùng analytics.
   - Dự án mới ở gói **Spark** (miễn phí, không cần thẻ). **Không** nâng lên Blaze.
2. **Bật Firestore.**
   - Build → **Firestore Database** → **Create database** → giữ cơ sở dữ liệu `(default)`.
   - Vị trí: **`asia-southeast1` (Singapore)**, gần Việt Nam nhất. **Không đổi được sau này.**
   - Chọn **Start in production mode** (chặn hết; luật thật sẽ deploy ở bước 8) → Create.
3. **Bật đăng nhập ẩn danh.** Build → **Authentication** → Get started → thẻ **Sign-in method** → **Anonymous** → Enable → Save.
4. **Bật đăng nhập Google.**
   - Cũng ở thẻ đó: **Google** → Enable.
   - "Project public-facing name": tên game.
   - "Project support email": email của nhóm hoặc trường.
   - Save.
5. **Thêm tên miền được phép đăng nhập.** Authentication → thẻ **Settings** → **Authorized domains** → **Add domain** → `hotankhoi.github.io`. `localhost` và `<id-dự-án>.firebaseapp.com` đã có sẵn.
6. **Đăng ký Web app.**
   - Project Overview → **Add app** → biểu tượng **Web (`</>`)** → đặt tên (ví dụ `lan-sau-web`).
   - **Không** tích Firebase Hosting (game chạy trên GitHub Pages) → Register app.
   - Chép đối tượng `firebaseConfig` hiện ra.
7. **Dán cấu hình vào `src/services/config.ts`:**

   ```ts
   export const FIREBASE_CONFIG: FirebaseWebConfig | null = {
     apiKey: '…',
     authDomain: '<id-dự-án>.firebaseapp.com',
     projectId: '<id-dự-án>',
     storageBucket: '<id-dự-án>.firebasestorage.app',
     messagingSenderId: '…',
     appId: '…',
   };
   ```

   - Nếu có dòng `measurementId` (chỉ có khi bật Analytics) thì bỏ đi.
   - Cấu hình web **không phải bí mật**: bảo mật dựa vào `firestore.rules`.
   - **Tuyệt đối không** đưa vào kho mã: file khóa service account (`*-firebase-adminsdk-*.json`), mật khẩu, hay token đăng nhập.
   - Sau khi dán, hai e2e đang giả định *chưa có cấu hình* phải sửa (ví dụ chỉ chạy khi `FIREBASE_CONFIG` là `null`): `tests/e2e/teacher.spec.ts` ("chưa kết nối máy chủ lớp học") và `tests/e2e/class.spec.ts` ("chưa có máy chủ lớp học").
8. **Đưa luật + chỉ mục lên dự án**, trên máy của người trong nhóm:

   ```bash
   npm ci                      # cài cả firebase-tools (có sẵn trong devDependencies)
   npx firebase login          # mở trình duyệt để đăng nhập; token ở lại trên máy, không vào kho mã
   npx firebase deploy --only firestore:rules,firestore:indexes --project <id-dự-án>
   ```

   - Không muốn dùng `npx` thì cài CLI toàn máy: `npm install -g firebase-tools`.
   - Muốn gõ ngắn hơn: thêm bí danh vào `.firebaserc` (`"projects": { "default": "demo-lan-sau", "prod": "<id-dự-án>" }`), rồi dùng `--project prod`.
   - **Giữ `default` là `demo-lan-sau`**, để lỡ quên `--project` thì lệnh không đụng dự án thật.
   - Kiểm tra: Firestore Database → thẻ **Rules** phải hiện đúng nội dung `firestore.rules` với giờ vừa deploy.
9. **Trước buổi dùng thử đông người, xin tăng hạn mức tạo tài khoản.**
   - Firebase giới hạn **100 tài khoản mới mỗi giờ cho mỗi địa chỉ IP**.
   - Cả trường dùng chung một mạng Wi-Fi thường chỉ có một IP. Mỗi học sinh tạo một tài khoản ẩn danh ở lần đầu vào lớp, nên quá khoảng 100 em trong một giờ sẽ bị từ chối.
   - Cách xin tăng: Authentication → **Settings** → mục **Sign-up quota** → đặt số tài khoản mỗi giờ cao hơn, kèm ngày bắt đầu và kết thúc trùng đợt dùng thử. Mức tăng chỉ là **tạm thời**; xem giới hạn tối đa ngay trên trang.
10. **Build và đưa lên GitHub Pages** như giai đoạn 1 (agent chính hoặc người dùng đẩy lên `main`). Sau đó thử một vòng trên `https://hotankhoi.github.io/…`:
    - Giáo viên đăng nhập Google → tạo lớp thử.
    - Một máy hoặc cửa sổ ẩn danh khác nhập mã lớp + biệt danh → lặn một lượt → giáo viên thấy tiến độ.
    - Xóa lớp thử.
11. **Không bắt buộc – giới hạn khóa API theo trang web.**
    - Vào Google Cloud console → APIs & Services → Credentials → khóa "Browser key (auto created by Firebase)" → Application restrictions → **Websites**.
    - Thêm `https://hotankhoi.github.io/*` **và** `https://<id-dự-án>.firebaseapp.com/*`. Thiếu địa chỉ thứ hai thì cửa sổ đăng nhập Google không chạy.
    - Thêm cả địa chỉ localhost nếu chạy thử bằng `npm run dev`.
    - Sau khi giới hạn, thử lại bước 10; hỏng thì bỏ giới hạn.
12. **Theo dõi hạn mức miễn phí:** Firestore → **Usage**, Authentication → **Usage**. Bảng hạn mức Spark có trong `docs/QUYET_DINH_KY_THUAT.md`, mục "Giai đoạn 2 – chung".

Không dùng App Check (cần reCAPTCHA, là dịch vụ bên thứ ba) và không dùng Cloud Functions (gói Spark không có).

### 7.7. Giới hạn đã biết (chấp nhận ở giai đoạn này)

- **Nội dung câu trả lời và câu tự soạn** chỉ được client kiểm. Rules chỉ kiểm số phần tử, vì không đủ ngân sách. Một học sinh cố ý sửa mã client có thể ghi câu trả lời sai dạng vào bài làm của chính mình; giao diện giáo viên phải hiển thị phòng thủ.
- **Không giới hạn tần suất:** thành viên lớp có thể đồng bộ liên tục, mỗi lần tối đa 300 Điểm Xanh / 60 rác. Rules không đếm thời gian, và gói Spark không có Cloud Functions. Mức tăng của lớp luôn bằng mức tăng trên bản ghi của chính em đó, nên giáo viên nhìn danh sách học sinh là thấy.
- **Xóa lớp chạy ở trình duyệt giáo viên.** Nếu học sinh vào lớp đúng lúc đang xóa, có thể còn sót bản ghi học sinh mồ côi. Lớp đã bị xóa nên không ai đọc được bản ghi đó, nhưng nó vẫn chiếm chỗ.
- **Mất kết nối đúng lúc máy chủ vừa nhận lệnh ghi** (rất hiếm): lệnh ghi một lần (cộng điểm, nộp bài) có thể báo `offline` dù đã ghi. Lần đồng bộ sau gửi lại phần đó, nên lớp có thể bị cộng 2 lần, tối đa một mức 300 / 60.
- **Bảng xếp hạng công khai** chỉ có tên lớp + tổng Điểm Xanh, ai cũng đọc được: nhắc giáo viên không ghi tên người vào tên lớp.

<!-- END HDKT_G -->

## 8. Cảnh lặn và thử thách

<!-- BEGIN HDKT_F -->

_(gộp từ `docs/luong/HDKT_F.md`)_

Tài liệu cho người bảo trì cảnh lặn: code nằm ở đâu, hằng số thử thách là gì, chỉnh thế nào, thêm thử thách mới ra sao. Sẽ được gộp vào `docs/HUONG_DAN_KY_THUAT.md` (xem `YEU_CAU_TICH_HOP_F.md` mục 4).

### 8.1. Cấu trúc code

Nguyên tắc: **luật chơi là hàm thuần** trong `src/core/dive/` (không import Phaser hay DOM, có test Vitest). `DiveScene` chỉ đọc trạng thái, gọi các hàm này, rồi vẽ.

```
src/config.ts                 hằng số cân bằng (mục 2)
src/core/dive/                hàm thuần + test (*.test.ts cùng thư mục)
  oxygen.ts                   dung tích, tốc độ tốn oxy, bước oxy, hết oxy, finishDive (giữ ảnh + rác)
  shy.ts                      loài nhút nhát: tốc độ lại gần, có bỏ chạy hay không
  coral.ts                    chạm san hô: hình va chạm, trừ Điểm Xanh có thời gian chờ, không âm
  current.ts                  vùng dòng chảy: đặt theo seed, lực đẩy tại một điểm
  spawn.ts                    chọn loài + đặt sinh vật + đặt rác theo seed (kể cả loài bí ẩn)
  light.ts                    tầm/chùm/vòng sáng của đèn theo cấp đèn (Tầng 3 tối)
  explored.ts                 khóa "vùng:tầng", visitedTiers, danh sách tầng cho Lặn nhanh
  mystery.ts                  loài bí ẩn: chỉ chế độ thường, nhận biết lúc chụp được
src/scenes/DiveScene.ts       cảnh lặn Phaser (dựng lượt, vòng lặp, chụp ảnh, kết thúc)
src/systems/Behavior.ts       hành vi sinh vật (dùng shy.ts cho loài "shy")
src/systems/World.ts          địa hình, san hô, đá (không đổi ở luồng F)
src/ui/Hud.ts                 HUD DOM: thêm dấu "?" (marker "new") cho loài bí ẩn
src/ui/quickdive/             hàng "⚡ Lặn nhanh" dưới menu tiêu đề (quickDiveMenu(ctx))
src/game/flow.ts              Flow.dive(region, tier, { classroom })
src/data/i18n/vi/controls.json  mọi chữ mới: controls.coral.*, controls.current.*, controls.mystery.*, controls.quickdive.*
```

#### Một lượt lặn trong `DiveScene`

1. `init(p)`: đặt lại mọi trạng thái của lượt (oxy, `coralGuard`, `currents`, `streaks`, `mysteryId`…).
2. `setup()`:
   - Tính seed: `diveSeed(ngày, số lượt đã lặn, vùng, tầng)`.
   - Tạo `World`, rồi tính `light = lampLight(...)`.
   - Với `mode === 'dive'`: `markVisited()` ghi `stats.visitedTiers`, sau đó chọn loài bí ẩn qua `mysteryForDive` và `diveModeOf`.
   - Tạo sinh vật (`spawnCreatures` → `pickSpawns` + `placeCreatures`), rác (`spawnTrash` → `placeTrash`), dòng chảy (`makeCurrents` → `planCurrents`), rồi thợ lặn.
3. `update()` → `updateDiver(dt)`:
   - Lực dòng chảy `currentAt` được cộng thẳng vào vị trí, không vào vận tốc. Nhờ vậy giới hạn tốc độ bơi không xóa mất nó, và nó không tốn oxy, không làm loài nhút nhát sợ.
   - Va san hô: `touchesCoral` + `coralHit`.
   - Oxy: `oxygenDrainRate` → `stepOxygen` → `mustSurface` → `endDive('oxygen')`.
4. `Behavior.update`: loài `shy` dùng `shyReaction` (bỏ chạy hay chỉ "căng thẳng").
5. `takePhoto()`: nếu `isMysteryCatch` thì hiện lời chúc mừng một lần. Cảnh lặn **không** ghi `foundAt`; việc đó do luồng I làm ở `onDiveEnd`.
6. `endDive(reason)`: sau hiệu ứng nổi lên 1,45 s, tạo tổng kết bằng `finishDive(session, reason)`. Ảnh, rác, nghiên cứu và loài mới được giữ nguyên cả khi hết oxy.

#### Seed và bố cục

Mỗi phần dùng một luồng số ngẫu nhiên riêng: `mulberry32(hashSeed(seed, '<nhãn>', ...))`, với nhãn `'species'`, `'creatures'`, `'trash'`, `'currents'`. Vì thế:

- cùng seed → cùng bố cục (có test);
- thêm một loại đối tượng mới không làm xê dịch các loại cũ;
- địa hình (`World`) vẫn dùng seed như giai đoạn 1.

### 8.2. Hằng số thử thách (`src/config.ts`)

Mọi số dưới đây là **số cân bằng trò chơi** (giây, px, px/s), không phải dữ kiện khoa học.

| Nhóm | Hằng số | Giá trị | Ý nghĩa | Chỉnh thế nào |
|---|---|---|---|---|
| `oxygen` | `baseSeconds` | 200 | giây oxy khi chưa nâng cấp, bơi chậm | tăng → lượt dài hơn |
| | `perTankLevel` | 50 | +giây mỗi cấp "Bình oxy lớn" | phải khớp mô tả nâng cấp trong `UPGRADES` |
| | `sprintMul` | 2,2 | tăng tốc tốn gấp bấy nhiêu lần | giảm nếu học sinh hết oxy quá nhanh |
| | `finsSprintSave` | 0,12 | mỗi cấp chân vịt giảm 12 % phần tốn thêm khi tăng tốc | giữ ≤ 0,3 (hàm chặn ở 90 %) |
| | `fastSwimExtra` | 0,35 | bơi ở tốc độ tối đa tốn thêm 35 % (dưới `diver.calmSpeed` không tốn thêm) | 0 = tắt luật "bơi nhanh tốn oxy" |
| | `tierMul` | 1 / 1,25 / 1 | hệ số theo tầng (Tầng 3 có tàu lặn) | |
| | `lowThreshold` | 0,25 | dưới mức này HUD báo oxy thấp | |
| `diver` | `calmSpeed` | 70 | tốc độ "bơi chậm" (px/s) | dùng chung cho oxy và loài nhút nhát |
| `shy` | `radius` | 320 | bán kính R (px) | tăng → loài nhút nhát cảnh giác từ xa hơn |
| | `fleeSpeed` | 160 | tiếp cận nhanh hơn ngưỡng này (px/s, thành phần hướng về sinh vật) thì bỏ chạy | phải nằm giữa tốc độ khi ngắm (~155) và tốc độ bơi tối đa (205), nếu không test `shy.test.ts` báo lỗi |
| `coral` | `cooldownSec` | 3 | thời gian chờ giữa hai lần trừ (dùng chung cho mọi khóm san hô) | |
| `green` | `coralHit` | −3 | Điểm Xanh bị trừ mỗi lần (không xuống dưới 0) | |
| `current` | `perTier` | 2 / 3 / 2 | số vùng dòng chảy mỗi tầng | 0 = tắt dòng chảy ở tầng đó |
| | `strength` | 55–95 | lực đẩy ở tâm vùng (px/s) | luôn giữ < `diver.maxSpeed` (205) để còn bơi ngược dòng được |
| | `rx`, `ry` | 380–620, 130–200 | bán trục vùng (px) | |
| | `safeR` | 650 | không có vùng nào quanh điểm xuất phát | |
| | `groundGap` | 180 | mép dưới vùng cách đáy ít nhất (px) | giảm → dòng chảy dễ đẩy vào san hô hơn |
| `lamp` | `halo`, `haloSub` | 170, 250 | vòng sáng quanh thợ lặn / tàu lặn ở cấp đèn 0 (px) | Tầng 3 chỉ thấy trong vòng sáng + chùm đèn |
| | `haloPerLevel` | 0,3 | mỗi cấp đèn mở rộng vòng sáng 30 % | |
| | `range`/`cone`, `rangeHi`/`coneHi` | 560/0,5, 800/0,62 | tầm và độ mở chùm đèn khi chưa có / đã có đèn công suất cao | |

Sau khi chỉnh, chạy `npm test`. Các test trong `src/core/dive/*.test.ts` kiểm tra các ràng buộc quan trọng: ngưỡng bỏ chạy so với tốc độ ngắm, dòng chảy yếu hơn tốc độ bơi, vùng dòng chảy không đè lên điểm xuất phát.

### 8.3. Thêm một thử thách mới

1. Viết hàm thuần trong `src/core/dive/<ten>.ts`. Nhận cấu hình làm tham số (không đọc `CONFIG` bên trong) để test được với số giả.
2. Viết `src/core/dive/<ten>.test.ts`: các trường hợp biên, và cùng seed → cùng kết quả nếu có ngẫu nhiên. Mọi số ngẫu nhiên lấy từ `mulberry32(hashSeed(seed, '<nhãn mới>', ...))`.
3. Thêm hằng số vào `CONFIG` trong `src/config.ts`, có chú thích đơn vị.
4. Trong `DiveScene`:
   - thêm trường trạng thái và đặt lại trong `init()`;
   - dựng trong `setup()`;
   - cập nhật trong `updateDiver()` hoặc `update()`.
   Chỉ cập nhật đối tượng gần camera (xem `updateCurrents`) để giữ hiệu năng.
5. Chữ hiển thị đặt trong `controls.json`, gọi bằng `t('controls.<nhóm>.<khóa>')`. Test `i18n.test` báo lỗi nếu thiếu khóa.
6. Nếu thử thách cần lưu dữ liệu mới, **không** tự thêm trường lưu: ghi yêu cầu tích hợp (SaveData do agent chính quản lý).

### 8.4. Lặn nhanh và loài bí ẩn

- **Lặn nhanh** (`quickDiveMenu(ctx)`):
  - Danh sách = `visitedTiers` ∪ các tầng có loài đã ghi nhận (`exploredTiers`), trừ tầng đang khóa (`regionLock`/`tierLock`). Rỗng thì trả `null` và không hiện gì.
  - Bấm nút sẽ gọi `ctx.dive(region, tier)`, đi thẳng vào lượt lặn, không qua bản đồ.
  - Hàng này đóng góp chiều rộng 0 cho `.title-wrap` (`width: 0; min-width: 100%`). Danh sách dài thì tự cuộn ngang, nên không đẩy menu tràn ra ngoài màn 390 px.
- **Loài bí ẩn**: chỉ ở chế độ thường. Không có trong tiết học (`isLessonActive()`), bài về nhà (`isHomeworkActive()`) hay "Chế độ lớp học" cũ (`DiveParams.classroom`).
  - `activeMystery(...)` trả về id nào thì `pickSpawns` bảo đảm loài đó có mặt, ở vị trí theo seed.
  - HUD hiện dấu "?" lấp lánh tới khi chụp được.

### 8.5. Lệnh kiểm tra

```bash
npm run typecheck && npm test                                         # gồm 8 file test của src/core/dive
npx vitest run src/core/dive                                          # chỉ phần luồng F
npm run build
PW_PORT=4191 npx playwright test tests/e2e/dive.spec.ts               # e2e thử thách khi lặn (desktop + mobile)
PW_PORT=4191 npx playwright test tests/e2e/controls.spec.ts tests/e2e/smoke.spec.ts
PERF=1 PW_PORT=4191 npx playwright test tests/e2e/controls-perf.spec.ts   # đo FPS (docs/HIEU_NANG.md)
PERF=1 PERF_CURRENT=1 PW_PORT=4191 npx playwright test tests/e2e/controls-perf.spec.ts   # đo khi đang ở trong vùng dòng chảy
```

Thử bằng tay:

1. Mở `?test=1`, vào bảng 🧰 → "Lượt lặn".
2. Trong DevTools, `__game.scene.getScene('Dive')` cho phép đặt `oxygen`, `dx`/`dy`; `currents` là danh sách vùng dòng chảy.

<!-- END HDKT_F -->

## 9. Lớp của em, chứng nhận, thách đấu, trang tin cậy

<!-- BEGIN HDKT_I -->

_(gộp từ `docs/luong/HDKT_I.md`)_

Phần này để chép vào `docs/HUONG_DAN_KY_THUAT.md`. Mọi chữ hiển thị nằm trong `src/data/i18n/vi/class.json`, `trust.json`, `lesson.json` (gọi qua `t('class.…')`, `t('trust.…')`, `t('lesson.…')`); số giới hạn lấy từ hằng số trong `src/core/types.ts`.

### 9.1. Cấu trúc

```
src/core/class/            hàm thuần, KHÔNG đụng DOM / backend – có unit test (*.test.ts)
  sync.ts                  computeSync (ProgressSync từ SaveData + classLink, kẹp MAX_*_PER_SYNC), applySynced,
                           pendingDeltas, newClassLink, linkStatus ('none' | 'stale' | 'ok')
  progress.ts              classGoalProgress, reachedMilestones, currentMilestone, canCheer, cheerCounts,
                           parseCheerLog, rankBoard (bảng xếp hạng giữa các lớp, cùng điểm cùng hạng)
  certificate.ts           CERT_MIN_SPECIES (= 15), certificateProgress, viDate, certificateFileName
  challenge.ts             challengeTarget, challengeMet, parseChallenge
  homework.ts              homeworkPlace, homeworkKey, parseHomeworkStored, addNewSpecies, HOMEWORK_KEEP_MS
  mysteryHint.ts           mysteryHints (vùng/tầng loài bí ẩn đang chờ), foundMysteries (ảnh vừa chụp trúng loài bí ẩn)
  url.ts                   stripParams (xóa tham số chế độ, giữ test/backend), baseOf

src/ui/class/              giao diện học sinh – chỉ dùng ClassBackend qua getBackend() (không import firebase)
  index.ts                 API cho App/Journal: openClassHub, startJoin, startHomework, startChallenge,
                           onAppStart, onDiveEnd, isHomeworkActive, homeworkSummary, shareCardButton
  state.ts                 usableBackend, studentUid, currentLinkStatus, syncSoon / syncIdle (đồng bộ im lặng),
                           nhật ký cổ vũ (localStorage lan-sau-cheer-v1)
  hub.ts                   "Lớp của em": vào lớp, mục tiêu + thanh tiến độ, cổ vũ, bài của lớp, bảng xếp hạng,
                           loài bí ẩn đang chờ, lối tới chứng nhận + Quyền riêng tư, rời lớp
  leave.ts                 leaveClassFlow (hộp xác nhận → backend.leaveClass → xóa classLink)
  homework.ts              bài về nhà (đồng hồ dùng TimedSurface/Ticker của src/ui/lesson/clock.ts)
  shareCard.ts             2 nút nhỏ trên thẻ nhanh Sổ tay: thẻ ảnh PNG (canvas 1080×1350) + "Thách bạn"
  challenge.ts             màn nhận thách đấu, nghe bus 'photo', hộp chúc mừng sau lượt lặn
  certificate.ts           chứng nhận: PNG (canvas 1600×1131) + tờ in (.print-sheet)
  common.ts                clearOwnParams, copyText (+ hộp chép tay), downloadCanvas, confirmDialog, nickMsg, present…
  class.css                CSS riêng (.cls-*, .cert-*); dùng lại class chung của ui.css và lesson.css

src/ui/trust/
  index.ts                 openPrivacy(ctx, back?), openParentLetter(ctx, back?)
  privacy.ts               trang Quyền riêng tư (?mode=privacy)
  parents.ts               thư gửi phụ huynh in được (?mode=parents)
  print.css                @media print: chỉ in .print-sheet (dùng chung cho chứng nhận + thư)
  trust.css

src/ui/lesson/clock.ts     Ticker (đếm theo giờ thật + visibilitychange), TimedSurface (hết giờ → ép nổi lên,
                           chống kẹt STUCK_MS) – dùng chung cho tiết học và bài về nhà
src/ui/lesson/mystery.ts   unlockLessonMystery (hoàn thành nhiệm vụ tiết học → pickMystery + unlockMystery), mysteryNote
```

### 9.2. Luồng dữ liệu

- **Vào lớp**: mã (`normalizeJoinCode`) + biệt danh (`checkNickname`) → `ensureStudent()` → `joinClass()` → `Save.data.classLink = newClassLink(view, nick, uid, now, save)` với `syncedGreen = greenTotal`, `syncedTrash = stats.trashTotal` (chỉ điểm kiếm SAU khi vào lớp mới cộng cho lớp) → `syncSoon()`.
- **Đồng bộ** (`state.ts`): `computeSync(save, link)` → `backend.syncProgress(classId, p)` → thành công mới `applySynced` (cộng phần đã gửi vào `synced*`). Phần vượt `MAX_GREEN_PER_SYNC` / `MAX_TRASH_PER_SYNC` gửi ở lần sau. Lỗi → im lặng. Gọi từ `onAppStart`, `onDiveEnd`, `homeworkSummary`, và trước khi "Lớp của em" đọc lớp (`syncIdle`).
- **Đổi máy**: `linkStatus(link, backend.studentUid())` = `'stale'` → hub mời vào lại.
- **Loài bí ẩn**: tiết học xong nhiệm vụ → `Save.data.mystery` (`unlockMystery`); lượt lặn thường có ảnh trúng loài đó → `markMysteryFound` (trong `onDiveEnd`).
- **Thách đấu**: `?challenge=<loài>&stars=<n>` → `startChallenge` (xóa tham số) → nhận → `sessionStorage` + nghe `bus.on('photo')` → `challengeMet`.
- **Bài về nhà**: `?mode=homework&join=&quiz=` → `startHomework` (xóa tham số) → vào lớp nếu cần → `getQuiz` → lặn `HOMEWORK_MINUTES` phút (`homeworkPlace`) → `homeworkSummary` (App gọi khi `isHomeworkActive()`) → `playQuiz({ kind: 'homework', newSpecies })` → `submitResult`.

### 9.3. Cách sửa thường gặp

- **Đổi tiêu chí chứng nhận**: `CERT_MIN_SPECIES` trong `src/core/class/certificate.ts` (test `misc.test.ts` chốt giá trị 15 – sửa test cùng lúc; e2e `class.spec.ts` kiểm "3/15").
- **Thêm/sửa lời cổ vũ**: danh sách id là `CHEER_IDS` trong `src/core/types.ts` (hợp đồng chung – agent chính sửa, kèm rules của G); chữ ở `class.json` → `cheer.<id>`; nhớ thêm nhánh `case` trong `cheerLabel` (`hub.ts`) để test i18n bắt khóa thiếu.
- **Sửa nội dung trang Quyền riêng tư / thư phụ huynh**: chỉ sửa `src/data/i18n/vi/trust.json` (và `docs/giao-vien/thu-phu-huynh.md` cho khớp). Thêm mục mới → thêm `t('trust.…')` trong `privacy.ts` / `parents.ts`.
- **Thời gian bài về nhà**: `HOMEWORK_MINUTES` (`src/core/types.ts`) – chữ trong game tự đổi theo hằng số.

### 9.4. Kiểm thử

- Unit: `npx vitest run src/core/class` (sync, tiến độ/mốc/bảng xếp hạng, chứng nhận, thách đấu, bài về nhà, loài bí ẩn, URL).
- E2E (bản giả máy chủ `?test=1&backend=fake`, dữ liệu "máy chủ" ghi sẵn vào `localStorage['lan-sau-fake-backend-v1']`):
  `PW_PORT=4194 npx playwright test tests/e2e/class.spec.ts tests/e2e/trust.spec.ts`
- Thử tay: `npm run dev`, mở `/?test=1&backend=fake`. Tạo lớp bằng Trang giáo viên (luồng H) ở một thẻ, vào lớp bằng mã ở thẻ khác cùng trình duyệt (danh tính giả riêng từng thẻ trong `sessionStorage`).

<!-- END HDKT_I -->
