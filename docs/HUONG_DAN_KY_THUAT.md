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
| `npm run validate:data` | Kiểm tra `src/themes/bien-viet/species.json` |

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
| `src/art/` | Engine vẽ: hợp đồng hình (`contract.ts`), bộ màu/công cụ vẽ (`style-bible.ts`), registry hình loài (`species/index.ts`) và môi trường (`environment/index.ts`, có hình dự phòng) |
| `src/themes/<chủ đề>/` | **Nội dung chủ đề** (giai đoạn 3, mục 12): `theme.json` (vùng, tầng), `species.json`, `ecosystems.json`, `questions.json`, `image-credits.json`, `prepost-questions.json`, `lesson-tasks.json`, `reviewers.json`, `missions.json`, `badges.json`, `achievements.json`, `story/` + `events.json` (cốt truyện, sự kiện – mục 10), `art/<id>.ts` (hình loài), `environment/<vùng>/` (hình môi trường), `i18n/<ngôn ngữ>/` (chữ + bản dịch nội dung của chủ đề). Chủ đề mặc định: `bien-viet`; engine đọc qua bí danh `@theme` (`theme.config.ts`, `VITE_THEME=<id>`) và `src/theme/index.ts` |
| `src/data/` | Dữ liệu của engine: `shop.json`, `blocked-words.json`, `credits.json`, `contact.json`, `types.ts` (kiểu + bảng dựng từ chủ đề), `i18n/<vi|en>/<mảng>.json` (chữ giao diện) |
| `scripts/` | Script sinh dữ liệu (ảnh thật, câu hỏi, bài kiểm tra trước/sau, emulator) |
| `tests/e2e/` | Playwright; `tests/rules/` test Security Rules |
| `docs/` | Tài liệu: quyết định kỹ thuật, nội dung cần xác minh, khai báo AI, tài liệu giáo viên (`docs/giao-vien/`) |

Nguyên tắc khi sửa:
- Mọi chữ hiển thị qua `t('<mảng>.<khóa>')` (`src/core/i18n.ts`); thêm khóa vào `src/data/i18n/vi/<mảng>.json` **và** bản tiếng Anh `src/data/i18n/en/<mảng>.json` (mục 11). Chữ riêng của chủ đề nằm ở `src/themes/<chủ đề>/i18n/`. Test `src/core/i18n.test.ts` báo khóa thiếu.
- Dữ liệu lưu của người chơi: khóa `lan-sau-save-v1` trong localStorage, bên trong ghi `version` (hiện là 4). Thêm trường → tăng `SAVE_VERSION`, viết nhánh chuyển đổi trong `migrate()` và test (`src/core/save.test.ts`). **Không bao giờ** đổi khóa hay xóa trường cũ.
- Không bịa kiến thức khoa học: trường chưa xác minh để `"CAN_XAC_MINH"` và ghi vào `docs/NOI_DUNG_CAN_XAC_MINH.md`.
- Không thu dữ liệu định danh của học sinh, không chat tự do, không quảng cáo/analytics bên thứ ba.

## 5. Thêm một loài mới

Cách nhanh nhất (không sửa code, chỉ JSON + ảnh): xem **mục 12**. Các bước đầy đủ (kể cả vẽ hình bằng mã):


1. Thêm một mục vào `src/themes/bien-viet/species.json` (các trường: `id` chữ thường không dấu, `nameVi`, `nameSci`, `nameEn`, `region`, `tier`, `rarity`, `danger`, `iucn`, `sizeCm`, `behavior`, `ecosystem`, `redBookVN`, `visual`, `appearance`, `description`, `funFact`, `ecoRole`; tùy chọn `activeTime`, `sources`, `lastVerified`, `needsVerification`). Mọi thông tin khoa học phải có nguồn; chưa chắc → `"needsVerification": true`.
2. Chạy `npm run validate:data`.
3. Vẽ hình: tạo `src/themes/bien-viet/art/<id>.ts` (xem `docs/ART_AGENT_GUIDE.md` và các file loài có sẵn); registry tự nạp. Chưa có hình thì game dùng hình tạm. Xem thử: `npm run art:preview -- <id>`; ảnh nhỏ: `npm run art:thumbs -- <id>`.
4. Ảnh thật (không bắt buộc): `npx tsx scripts/images/fetch-species-images.ts --only <id>` rồi một người duyệt đúng loài ở `docs/DUYET_ANH.html` và đặt `verifiedByHuman: true` trong `src/themes/bien-viet/image-credits.json`.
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
- `bank.ts`: `loadBank()` tải lười `src/themes/bien-viet/questions.json` (file JS riêng lúc build), `bankById`, `quizQuestions(quiz)`.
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
npx tsx scripts/questions/build-questions.ts --write    # ghi src/themes/bien-viet/questions.json + docs/giao-vien/mau-cau-hoi.csv
npx tsx scripts/questions/build-questions.ts --list-vd  # bảng câu vận dụng → dán vào docs/luong/CAN_XAC_MINH_H.md
npm test                                                # generate.test.ts phải qua
```
(Sau khi tích hợp: `npm run questions -- --write`.)

- Câu đã duyệt (`reviewed: true`) và câu thêm tay **được giữ nguyên** khi sinh lại; nếu dữ liệu loài đổi làm bản sinh mới khác câu đã duyệt, script in danh sách để kiểm tra lại.
- Loài đánh dấu `needsVerification: true` tự động bị loại.
- Thêm mẫu câu mới: viết trong `generate.ts`, chỉ dùng trường đã xác minh, id dạng `q_<mẫu>_<loài>`; thêm kiểm tra vào `generate.test.ts`.

#### Thêm câu bằng tay vào ngân hàng

Thêm vào mảng `questions` của `src/themes/bien-viet/questions.json` một câu theo kiểu `BankQuestion` với id bắt đầu bằng `m_` (hoặc `origin: "teacher"`), ví dụ:

```json
{ "id": "m_an_toan_1", "topic": "an_toan", "level": "thong_hieu", "type": "mcq4",
  "stem": "…", "options": ["…", "…", "…", "…"], "answer": 0,
  "explanation": "…", "reviewed": true, "origin": "teacher" }
```
Giới hạn: câu dẫn ≤ `QUESTION_STEM_MAX`, mỗi đáp án ≤ `QUESTION_OPTION_MAX`, giải thích ≤ `QUESTION_EXPLANATION_MAX`; `true_false_4`: `answer` là 4 boolean; `short_answer`: `options: []`, `answer` là 1–4 cách viết. Chạy `build-questions` (giữ câu `m_`) rồi `npm test`.

#### Duyệt câu

Giáo viên bộ môn đọc danh sách trong `docs/luong/CAN_XAC_MINH_H.md`; câu đạt → đổi `"reviewed": true` trong `src/themes/bien-viet/questions.json` (nhãn "chờ giáo viên duyệt" biến mất). Câu sai → sửa nội dung và đặt `reviewed: true` (sinh lại vẫn giữ bản sửa), hoặc xóa khỏi mẫu trong `generate.ts`.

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
| `src/services/index.ts` | `getBackend()` chọn bản: `?test=1&backend=fake` → bản giả; build có `VITE_FIREBASE_EMULATOR=1` → emulator; `?test=1` → không bao giờ chạm máy chủ thật ("chưa kết nối"); `FIREBASE_CONFIG` khác `null` → Firebase thật; còn lại → "chưa kết nối". SDK Firebase **tải lười** (import động), nên người chỉ chơi một mình không phải tải SDK. | agent chính |
| `src/services/config.ts` | `FIREBASE_CONFIG` (dự án `lansau-cc9d8`) + địa chỉ emulator | agent chính |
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
   - **Đã làm 30/11/2026:** cấu hình của dự án `lansau-cc9d8` nằm trong `src/services/config.ts`.
   - Kiểm thử không chạm máy chủ thật: `?test=1` luôn báo "chưa kết nối", và `playwright.config.ts` chặn các tên miền Firebase.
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

## 10. Cốt truyện theo chương và sự kiện theo lịch (giai đoạn 3)

<!-- BEGIN HDKT_J -->

_(gộp từ `docs/luong/HDKT_J.md`)_

Agent chính gộp vào `docs/HUONG_DAN_KY_THUAT.md`. Thêm chương hoặc sự kiện **chỉ cần sửa JSON**, không sửa code.

### 10.1. Bản đồ file

| File | Vai trò |
|---|---|
| `src/themes/<chủ đề>/story/chapters/*.json` | Mỗi file một chương (tên file tùy ý, ví dụ `ch3-bien-sau.json`) |
| `src/themes/<chủ đề>/story/characters.json` | Danh sách nhân vật (hư cấu) |
| `src/themes/<chủ đề>/events.json` | Danh sách sự kiện theo lịch |
| `src/core/story.ts` (+ test) | Kiểu dữ liệu, chấm mục tiêu, mở khóa, nhận thưởng, kiểm tra lược đồ |
| `src/core/events.ts` (+ test) | Lịch "MM-DD", khóa `<id>:<năm>`, nhiệm vụ sự kiện, kiểm tra lược đồ |
| `src/ui/story/` | `data.ts` (nạp JSON qua `@theme`), `state.ts` (nối với `Save`), `screen.ts` (Nhật ký), `event.ts` (dải + thẻ sự kiện), `index.ts` (App gọi), `story.css` |
| `src/data/i18n/{vi,en}/story.json` | Chữ giao diện (khóa `story.*`) |
| Bộ lưu (SaveData v4) | `story.chapters[<id chương>]` = `ChapterProgress`, `story.active`; `events.{seen,progress,counted,claimed}["<id sự kiện>:<năm>"]` |

Chữ **nội dung** (thoại, nhiệm vụ, tên chương…) viết thẳng trong JSON dạng `LocalText` `{ "vi": "…", "en": "…" }`; thiếu `en` → hiện tiếng Việt.

### 10.2. Thêm một chương

Tạo `src/themes/bien-viet/story/chapters/ch3-<tên>.json`:

```json
{
  "id": "ch3_bien_sau",
  "order": 3,
  "icon": "🌑",
  "character": "ts_lam",
  "requires": "ch2_dong_co_bien",
  "title": { "vi": "…", "en": "…" },
  "summary": { "vi": "…", "en": "…" },
  "reviewed": false,
  "scienceStatus": "CAN_XAC_MINH",
  "sources": [],
  "steps": [
    {
      "id": "buoc_1",
      "title": { "vi": "…", "en": "…" },
      "dialog": [
        { "speaker": "ts_lam", "text": { "vi": "…", "en": "…" }, "from": "species.json: ca_den_long.funFact" },
        { "speaker": "ts_lam", "text": { "vi": "…", "en": "…" }, "status": "CAN_XAC_MINH" }
      ],
      "task": { "vi": "Chụp ảnh cá đèn lồng ở tầng 3 Khơi xa.", "en": "…" },
      "goal": { "kind": "photo_list", "species": ["ca_den_long"], "region": "khoi_xa", "tier": 3 },
      "doneDialog": [{ "speaker": "ts_lam", "text": { "vi": "…", "en": "…" } }]
    }
  ],
  "reward": { "green": 50, "icon": "🏅", "title": { "vi": "…", "en": "…" }, "unlockText": { "vi": "…", "en": "…" } }
}
```

Luật:
- `id` (chương, bước, nhân vật, sự kiện): chữ thường, số, `_`, `-`, ≤ 50 ký tự. **Không đổi id đã phát hành** – tiến độ người chơi lưu theo id.
- `order` không trùng (thứ tự hiển thị). `requires`: id chương phải xong trước, `null` = mở sẵn. Không được tạo vòng lặp.
- 1–12 bước, id bước không trùng trong chương. Mỗi bước cần `dialog` (≥ 1 câu), `task`, `goal`; `doneDialog` tùy chọn (hiện trước lời giao bước sau, và ở cuối chương cho bước cuối).
- `speaker` phải có trong `characters.json`.
- Câu khoa học chưa có nguồn trong repo → `"status": "CAN_XAC_MINH"` (giao diện hiện 🔎) và liệt kê cho người duyệt. Không ghi số liệu không có nguồn. `"from"` ghi câu lấy từ dữ liệu nào (chỉ để người duyệt đọc).
- Khi đã được chuyên gia duyệt: `"reviewed": true`, `"scienceStatus": "DA_XAC_MINH"` (bất kỳ chuỗi nào khác `CAN_XAC_MINH`), điền `"sources": [{ "title": "…", "url": "…" }]` → dòng chú thích "đang chờ kiểm tra" biến mất.
- `reward.green`: số nguyên 0–500. Thưởng nhận **một lần** bằng nút "Nhận thưởng".

#### Các loại mục tiêu (`goal`)

Mọi loại đều nhận thêm `"region"` / `"tier"` (chỉ tính lượt lặn ở vùng/tầng đó).

| `kind` | Trường | Tính gì |
|---|---|---|
| `photo_list` | `species: [id…]`, `count?` (mặc định cả danh sách), `minStars?` (1–3) | chụp các loài trong danh sách (mỗi loài một lần) |
| `photo_ecosystem` | `ecosystem`, `count` | chụp `count` loài **khác nhau** thuộc hệ sinh thái (ecosystems.json) |
| `photo_species` | `count`, `newOnly?` | chụp `count` loài khác nhau (bất kỳ) |
| `photo_stars` | `count`, `minStars` (2/3) | số ảnh đạt ≥ `minStars` sao |
| `trash` | `count` | số rác nhặt |
| `dives` | `count` | số lượt lặn ≥ 20 giây |
| `no_coral_dive` | `count` | số lượt lặn ≥ 20 giây không chạm san hô |
| `night_dive` | `count` | số lượt lặn đêm ≥ 20 giây |

Nguyên tắc chấm: loài không đếm trùng trong một bước (kể cả qua nhiều lượt); mỗi lượt lặn hoàn thành tối đa một bước của một chương; chỉ chương đã bấm "Bắt đầu" mới nhận tiến độ. Gợi ý nơi lặn và nút "Lặn ngay" lấy từ `region`/`tier`, hoặc suy ra từ loài còn phải chụp.

**Kiểm tra trước khi phát hành** (bắt lỗi loài/vùng/tầng/hệ sinh thái không có, loài không sống ở vùng của bước, thiếu tiếng Việt, id trùng, vòng lặp `requires`…):

```bash
npx vitest run src/core/story.test.ts src/core/events.test.ts
```

Lúc chạy, chương hỏng bị bỏ qua (không làm hỏng game); `npm run dev` in cảnh báo `[story]` ở console.

### 10.3. Thêm nhân vật

Thêm vào `story/characters.json`: `{ "id", "avatar": "<emoji>", "name": LocalText, "role": LocalText, "fictional": true }`. **Chỉ nhân vật hư cấu** – không dùng tên/ảnh người thật (validator từ chối `fictional` khác `true`).

### 10.4. Thêm sự kiện theo lịch

Thêm vào `src/themes/bien-viet/events.json`:

```json
{
  "id": "ngay_moi_truong",
  "icon": "🌏",
  "start": "06-05",
  "end": "06-05",
  "title": { "vi": "…", "en": "…" },
  "summary": { "vi": "…", "en": "…" },
  "body": [{ "vi": "…", "en": "…" }],
  "mission": { "goal": { "kind": "trash", "count": 5 }, "reward": 20, "text": { "vi": "…", "en": "…" } },
  "reviewed": false,
  "scienceStatus": "CAN_XAC_MINH",
  "sources": []
}
```

- `start`/`end` dạng `"MM-DD"` theo giờ máy, **bao gồm cả hai đầu**, lặp lại mỗi năm. Khoảng vắt qua năm mới được (`"12-28"` → `"01-03"`). `"02-29"` chỉ bật năm nhuận.
- Sự kiện đang bật → dải trên màn tiêu đề (mỗi sự kiện một nút) + mục "Sự kiện theo mùa" trong Nhật ký; mở game lần đầu trong đợt → toast một lần.
- `mission` tùy chọn, `goal` như bảng trên. Tiến độ và thưởng tính riêng cho từng năm (khóa `"<id>:<năm>"`); quên bấm nhận → tự trả thưởng lần mở game sau khi đợt kết thúc.

### 10.5. Thử nhanh

- Nhật ký: màn tiêu đề → "📜 Nhật ký thám hiểm".
- Giả ngày (chỉ chế độ kiểm thử, bộ lưu kiểm thử riêng): `…/lan-sau-bien-viet/?test=1&today=20270603` (Tuần lễ Biển và Hải đảo), `?test=1&today=20270608` (cả hai sự kiện), `?test=1&today=20270115` (không có sự kiện).
- Tiếng Anh: thêm `&lang=en`.
- E2E: `PW_PORT=4311 npx playwright test tests/e2e/story.spec.ts`.

### 10.6. API (dùng lại)

`src/core/story.ts`: `localText`, `sortChapters`, `goalNeed`, `stepContribution`, `applyGoal`, `chapterUnlocked`, `chapterStatus`, `currentStep`, `nextChapters`, `startChapter`, `applyStoryDive(state, chapters, dive, { now?, ecosystemOf? })` → `{ state, stepsDone, chaptersDone, progressed }`, `claimChapter`, `earnedTitles`, `goalTarget`, `validateChapters(chs, refs)`, `validateCharacters`, `usableChapters`, `checkGoal`, `checkLocalText`.

`src/core/events.ts`: `isMonthDay`, `monthDayOf`, `isActiveOn`, `occurrenceYear`, `eventKey`, `parseEventKey`, `activeEvents`, `nextStart`, `endOf`, `upcomingEvents`, `eventProgress`, `applyEventDive(state, events, dive, day, ecosystemOf?)`, `claimEvent`, `claimEventKey`, `unclaimedPastRewards`, `unseenActive`, `markSeen`, `parseTodayParam(search, testMode)`, `validateEvents(events, refs)`.

<!-- END HDKT_J -->

## 11. Ngôn ngữ (tiếng Việt / tiếng Anh)

<!-- BEGIN HDKT_K -->

_(gộp từ `docs/luong/HDKT_K.md`)_

### 11.1. Chữ nằm ở đâu

- **Chữ của engine**: `src/data/i18n/<ngôn ngữ>/<mảng>.json` (`vi/` là gốc, `en/` là bản dịch). Khóa `t('<mảng>.<khóa con>')`, ví dụ `t('app.summary.title')`. Tham số: `t('app.points', { n: 12 })` thay `{n}`.
- **Chữ của chủ đề** (tên vùng, tầng, bản dịch loài…): `src/themes/<chủ đề>/i18n/<ngôn ngữ>/<mảng>.json`. Engine và chủ đề không được trùng tên mảng (`namespaceClashes()` có test).
- Thiếu khóa ở tiếng Anh → tự dùng tiếng Việt; thiếu cả hai → hiện chính khóa (dễ thấy khi thử).

Namespace luồng K tạo (đều có `vi/` + `en/`):

| Mảng | Dùng cho |
|---|---|
| `app` | `src/ui/App.ts`: mẹo khi tải, tạm dừng, bản đồ, tổng kết lượt lặn, nâng cấp, thành tựu, lỗi/thông báo; `app.vnmap.*` = nhãn bản đồ SVG (`src/ui/vnmap.ts`) |
| `meta` | tiêu đề tab, mô tả trang (`src/main.ts`), nút đổi ngôn ngữ (`meta.lang.*`) |
| `classroom` | Chế độ lớp học (`src/ui/Classroom.ts`) + câu hỏi sinh tự động (`src/systems/Quiz.ts`, `classroom.q.*`) |
| `tools` | bảng công cụ kiểm thử `?test=1` (`src/ui/TestTools.ts`) |
| `info` | bảng chữ trong `src/data/types.ts` (`RARITY_INFO`, `DANGER_INFO`, `IUCN_INFO`, `BEHAVIOR_HINT`, `REDBOOK_INFO`, `CONSERVATION_FALLBACK`) + tên rác `info.trash.<id>` (`src/art/trash.ts`) |
| `gear` | thiết bị nâng cấp `gear.<id>.{name,desc,science}` (`src/config.ts` → `UPGRADES`) + lý do khóa vùng/tầng `gear.lock.*` (`src/systems/Progress.ts`) |

### 11.2. Thêm một chuỗi mới

1. Thêm khóa vào `src/data/i18n/vi/<mảng>.json` **và** `src/data/i18n/en/<mảng>.json` (cùng tên khóa, cùng tham số `{x}`).
2. Trong code: `t('<mảng>.<khóa>', { … })`. Không viết chữ tiếng Việt trong chuỗi của code (chú thích thì được).
3. Câu có ghép danh sách / số lượng: làm mẫu riêng cho từng trường hợp (ví dụ `gear.lock.needOne`, `needAnd`) thay vì nối chuỗi trong code – tiếng Anh đặt từ khác vị trí.
4. Không để khoảng trắng đầu/cuối trong giá trị JSON; cần khoảng cách giữa hai phần thì thêm `' '` trong code.
5. Chuỗi cố định lúc nạp module (bảng hằng số) gọi `t()` ngay lúc nạp được: ngôn ngữ cố định trong một lần tải trang.

Quy tắc namespace (hợp đồng GĐ 3): luồng nào tạo mảng thì luồng đó sở hữu cả `vi/` lẫn `en/` của mảng ấy; không thêm khóa vào mảng của luồng khác – dùng lại khóa sẵn có (đọc) hoặc tạo mảng mới.

**Test tự động** (`src/core/i18n.test.ts`): mọi `t('…')` trong `src/` có khóa tiếng Việt; mọi khóa `vi` của mảng luồng K có bản `en` không rỗng, cùng tham số, không khóa thừa; các file luồng K sở hữu (danh sách `K_FILES`, `K_DIRS`) không còn chuỗi tiếng Việt trong mã. Thêm file mới vào phạm vi quét: thêm vào `K_FILES`/`K_DIRS`; thêm mảng mới của K: thêm vào `K_NAMESPACES`.

### 11.3. Đổi ngôn ngữ

- Ngôn ngữ đọc **một lần** khi mở trang (`src/core/i18n.ts`): `?lang=en|vi` trên URL → localStorage `lan-sau-lang-v1` → mặc định `vi`. Không nằm trong SaveData.
- Nút: Cài đặt → hàng "🌐 Ngôn ngữ (Language)" (`langButtons()`), và "🌐 VI / EN" dưới logo màn tiêu đề (`titleLangSwitch()`), cả hai trong `src/ui/lang/index.ts`. Bấm → `switchLang(l)`: `saveLang(l)`; lưu được → bỏ `?lang=` khỏi URL (giữ tham số khác) rồi tải lại; trình duyệt chặn localStorage → đặt `?lang=<l>`. Logic URL thuần: `langSwitchUrl()` trong `src/core/lang.ts` (có test).
- `src/main.ts` đặt `<html lang>`, `document.title` (`meta.title`), mô tả (`meta.description`) theo `getLang()`. `index.html` giữ bản tiếng Việt làm mặc định trước khi JS chạy.
- Ngày/số: dùng `localeOf(getLang())` (`vi-VN` / `en-GB`) thay vì viết cứng `'vi-VN'`.

### 11.4. Thêm một ngôn ngữ mới (ví dụ `ko`)

1. `src/core/i18n.ts` (agent chính): thêm vào `Lang`, `LANGS`, `initialLang()` (nhận `?lang=ko` và giá trị lưu `ko`), thêm `import.meta.glob('../data/i18n/ko/*.json')` + `@theme/i18n/ko/*.json` vào `DICTS`.
2. Tạo `src/data/i18n/ko/*.json` (chép cấu trúc `vi/`), `src/themes/<chủ đề>/i18n/ko/*.json` nếu dịch nội dung chủ đề.
3. Thêm `meta.lang.name.ko` + `meta.lang.short.ko` vào **mọi** `meta.json` (tên ngôn ngữ viết bằng chính ngôn ngữ đó). Nút tự hiện thêm vì lặp theo `LANGS`.
4. `src/core/lang.ts`: thêm mã vùng trong `localeOf()`.
5. Test: mở rộng test "en không rỗng" của `i18n.test.ts` cho ngôn ngữ mới nếu cần đủ 100%.

### 11.5. Thử nhanh

- `npm run build && npx vite preview` → mở `/lan-sau-bien-viet/?lang=en` (không ghi nhớ) hoặc bấm EN trên màn tiêu đề (ghi nhớ).
- `PW_PORT=4312 npx playwright test tests/e2e/lang.spec.ts` (desktop 1366×768 + mobile 390×844).

<!-- END HDKT_K -->

## 12. Khung chủ đề dùng lại, thêm loài chỉ bằng JSON + ảnh (giai đoạn 3)

<!-- BEGIN HDKT_L -->

_(gộp từ `docs/luong/HDKT_L.md`)_

_Agent chính gộp vào `docs/HUONG_DAN_KY_THUAT.md` (thay mục 5 "Thêm một loài mới" và thêm mục "Tạo chủ đề mới")._

Nội dung của game (loài, vùng, hệ sinh thái, câu hỏi, nhiệm vụ, huy hiệu, thành tựu, hình vẽ, chữ của chủ đề) nằm trong **một thư mục chủ đề** `src/themes/<id>/`. Engine đọc qua bí danh `@theme` (`theme.config.ts`); chủ đề mặc định là `bien-viet`, đổi khi build bằng `VITE_THEME=<id>`.

Lệnh dùng trong hai mục dưới đây:

| Lệnh | Việc |
|---|---|
| `npx tsx scripts/theme/check-theme.ts` | Kiểm tra chủ đề đang chọn (mặc định `bien-viet`). Sau tích hợp: `npm run check:theme` |
| `npx tsx scripts/theme/check-theme.ts <id>` / `--all` | Kiểm tra một chủ đề / mọi chủ đề. `--quiet` bỏ dòng ghi chú ℹ |
| `npx tsx scripts/theme/with-theme.ts <id> <script.ts> [tham số]` | Chạy một script tsx (sinh câu hỏi, sinh bài kiểm tra…) với chủ đề `<id>` |
| `npx playwright test -c playwright.theme.config.ts` | Build chủ đề mẫu vào `dist/_theme-mau-chu-de/` và chạy `tests/e2e/theme.spec.ts` (cổng 4313; chủ đề khác: `PW_THEME=<id>`) |

Kết quả kiểm tra: `✗` lỗi (phải sửa – game hỏng/hiện sai, hoặc ảnh không rõ giấy phép), `⚠` cảnh báo (chạy được nhưng nên xem lại), `ℹ` ghi chú. Mã thoát 1 khi có lỗi → dùng được trong CI.

---

### A. Thêm một loài chỉ bằng JSON + ảnh (không sửa code)

#### A1. Thêm mục vào `species.json`

Mở `src/themes/<chủ đề>/species.json` (chủ đề mặc định: `src/themes/bien-viet/species.json`) và thêm một object vào mảng.

**Trường bắt buộc**

| Trường | Kiểu / giá trị | Ghi chú |
|---|---|---|
| `id` | chữ thường không dấu `a-z 0-9 _`, ≤ 40 ký tự, không trùng | trùng tên file hình (`art/<id>.svg`…) |
| `nameVi` | chuỗi | tên hiển thị – **không** để `CAN_XAC_MINH` |
| `nameSci`, `nameEn` | chuỗi | chưa chắc → `"CAN_XAC_MINH"` |
| `region` | id vùng trong `theme.json` | ví dụ `mien_trung` |
| `tier` | `1` \| `2` \| `3` | vùng phải có tầng này (`theme.json` → `regions[].tiers`) |
| `rarity` | `thuong_gap` \| `it_gap` \| `hiem` \| `huyen_thoai` | tỉ lệ xuất hiện + điểm |
| `danger` | `an_toan` \| `can_than` \| `nguy_hiem` \| `cuc_ky_nguy_hiem` | `nguy_hiem`/`cuc_ky_nguy_hiem` **bắt buộc** có `dangerNote` |
| `iucn` | `LC` \| `NT` \| `VU` \| `EN` \| `CR` \| `NE` | chưa rõ → `NE` |
| `sizeCm` | số > 0 | kích thước hiển thị trong game tính theo số này |
| `behavior` | `static` `buried` `drift` `shy` `school` `wander` `fast_pass` `camouflage` `curious` `deep_glow` | tầng 3 nên dùng `deep_glow` |
| `ecosystem` | id trong `ecosystems.json` | |
| `redBookVN` | `true` \| `false` | |
| `visual` | chuỗi | mô tả để vẽ hình (không hiện cho người chơi) |
| `appearance`, `description`, `funFact`, `ecoRole` | chuỗi | nội dung khoa học: chưa có nguồn → `"CAN_XAC_MINH"` (giao diện hiện "Đang cập nhật") |

**Trường tùy chọn:** `dangerNote`, `conservation` (nên có với loài VU/EN/CR hoặc Sách Đỏ), `needsVerification: true` (loài bị loại khỏi câu hỏi tự sinh), `activeTime` (`day` \| `night` \| `both`), `sources` (`[{ "title": "…", "url": "https://…" }]`), `lastVerified` (`"YYYY-MM-DD"` hoặc `null`), và **`art`** (mục A3).

Không bịa kiến thức khoa học: mọi trường chưa có nguồn đã kiểm chứng để `"CAN_XAC_MINH"`, đặt `"needsVerification": true` và ghi loài vào `docs/NOI_DUNG_CAN_XAC_MINH.md`.

#### A2. Thêm hình vẽ: `art/<id>.svg` hoặc `art/<id>.webp` / `art/<id>.png`

Đặt **một** file vào `src/themes/<chủ đề>/art/`, tên đúng bằng `id` của loài. Engine chọn theo thứ tự: `<id>.ts` (hình vẽ bằng code nhiều lớp – `docs/ART_AGENT_GUIDE.md`) → `<id>.svg` → `<id>.webp` → `<id>.png` → hình tạm. Không có file nào thì game vẫn chạy với hình tạm (cá xám).

Quy ước chung:
- **Đầu con vật quay sang PHẢI** (engine tự lật khi bơi sang trái). Hình quay trái → thêm `"art": { "facing": "left" }`.
- Con vật **kín chiều ngang khung** (đầu chạm mép phải, đuôi chạm mép trái, chừa lề nhỏ). Nếu không, đặt `"art": { "lengthUnits": <chiều dài con vật theo đơn vị của khung> }` để so sánh kích thước trong Sổ tay và kích thước trong game đúng.
- Nền **trong suốt**. Không chữ (game không nhúng phông).

**SVG** (khuyên dùng – nét, nhẹ):
- Cần `viewBox` (hoặc `width` + `height` bằng số). Khung gợi ý 512×256 với cá, tối đa ~6:1.
- Chỉ dùng hình (`path`, `rect`, `circle`, `ellipse`, `polygon`, gradient, `clipPath`…). **Không** `<script>`, thuộc tính `on…`, `<foreignObject>`, link tới file/ảnh ngoài (`href="anh.png"`, `url(http…)`) – engine tự bỏ đi và `check:theme` báo lỗi. Ảnh nhúng dạng `data:image/png;base64,…` thì được.
- Nên xuất SVG dùng thuộc tính (`fill="…"`), không dùng `<style>`/CSS (Illustrator: *Styling: Presentation Attributes*; Inkscape: *Plain SVG*). Nên ≤ 300 KB.
- id bên trong file (`<linearGradient id="than">`) được engine tự thêm tiền tố `<id loài>__` nên không trùng giữa các loài.
- Cả file thành **một lớp thân**: kiểu chuyển động uốn được (`fish`, `eel`, `mammal`) thì engine uốn lượn cả hình như thân cá; kiểu khác hiện hình cứng (vẫn bơi/trôi theo `behavior`). Cần vây quẫy, xúc tu, đèn nhấp nháy riêng → vẽ bằng code (`art/<id>.ts`).

**WebP / PNG** (ảnh vẽ tay hoặc ảnh đã tách nền):
- Nền trong suốt (PNG RGBA hoặc WebP có alpha). Không nhận `.jpg/.jpeg/.gif` (không có nền trong suốt).
- Cạnh dài ≤ 1024 px, file nên ≤ 300 KB (tối đa 1 MB): ảnh được **nhúng vào mã game** (data URL) để thẻ Sổ tay và texture trong cảnh lặn vẽ được ngay, không tải thêm.
- Kích thước khung = kích thước ảnh (px).

Ảnh **hình vẽ** ở đây là hình minh họa của game – khác **ảnh thật** ngoài đời (mục A4).

#### A3. Thông số hình tùy chọn: trường `"art"` trong species.json

```json
"art": { "animation": "eel", "lengthUnits": 460, "spineY": 120, "cycleHz": 1.2, "bendAmp": 18, "displayLengthPx": 140, "facing": "left" }
```

| Trường | Mặc định | Ý nghĩa |
|---|---|---|
| `animation` | `static` nếu `behavior` là `static`/`buried`/`camouflage`, còn lại `fish` | `fish`, `eel`, `mammal` uốn thân; `jelly`, `ray`, `cephalopod`, `turtle`, `static`, `seahorse` hình cứng |
| `lengthUnits` | chiều rộng khung | chiều dài con vật (đầu → đuôi) theo đơn vị của khung |
| `spineY` | giữa khung | đường sống lưng (toạ độ y) để uốn thân |
| `cycleHz`, `bendAmp` | theo `animation` | nhịp và biên độ uốn (`bendAmp: 0` = không uốn) |
| `displayLengthPx` | tính theo `sizeCm` | ép chiều dài hiển thị trong game (px) |
| `facing` | `right` | `left` = hình trong file quay đầu sang trái, engine lật lại |

Trường sai kiểu bị bỏ qua (game dùng mặc định) và `check:theme` báo lỗi.

#### A4. Ảnh thật (không bắt buộc) + giấy phép

Màn "So sánh: Trong game – Ngoài đời" và trang Nguồn ảnh dùng `image-credits.json` + file trong `public/species/`.
1. Chỉ nhận **CC0, Public Domain, CC BY, CC BY-SA** (không NC, không ND, không "All rights reserved"). Script có sẵn: `npx tsx scripts/images/fetch-species-images.ts --only <id>` (tự lọc giấy phép, thu nhỏ, ghi nguồn).
2. Ảnh tự thêm tay: đặt `public/species/<id>.webp` và `public/species/<id>-thumb.webp`, thêm vào `src/themes/<chủ đề>/image-credits.json`:
   ```json
   { "speciesId": "<id>", "file": "species/<id>.webp", "thumb": "species/<id>-thumb.webp",
     "author": "<tác giả>", "license": "CC BY 4.0", "licenseCode": "cc-by",
     "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "sourceUrl": "https://…",
     "source": "wikimedia", "changes": "Đã thu nhỏ và chuyển sang WebP",
     "retrievedAt": "2026-11-28T00:00:00Z", "verifiedByHuman": false }
   ```
   `license` phải khớp `licenseCode`; CC BY/CC BY-SA bắt buộc ghi `author`; link phải `https://`.
3. Một người duyệt đúng loài ở `docs/DUYET_ANH.html` rồi đổi `"verifiedByHuman": true` (trước đó giao diện ghi "đang chờ duyệt").

#### A5. Kiểm tra, sinh lại câu hỏi, chạy thử

```bash
npx tsx scripts/theme/check-theme.ts                 # (sau tích hợp: npm run check:theme) – phải không còn ✗
npm run questions                                    # chạy thử sinh lại ngân hàng câu hỏi (chủ đề mặc định)
npm run questions -- --write                         # ghi questions.json (giữ câu đã duyệt, câu thêm tay)
npm run art:thumbs -- <id>                           # ảnh nhỏ public/thumbs/<id>.webp (sau tích hợp mới đọc được .svg/.png – xem YEU_CAU_TICH_HOP_L)
npm test && npm run build
```
- Loài có `needsVerification: true` không được sinh câu hỏi. Câu sinh tự động luôn `reviewed: false` cho tới khi giáo viên duyệt.
- Trường `CAN_XAC_MINH` và loài cần xác minh: ghi vào `docs/NOI_DUNG_CAN_XAC_MINH.md`.
- Loài thuộc chủ đề khác chủ đề mặc định: thay `npm run questions` bằng `npx tsx scripts/theme/with-theme.ts <id> scripts/questions/build-questions.ts` (xem lưu ý ở B4).
- Nhiều loài hơn `SPECIES_MAX` (200) thì máy chủ lớp học từ chối – `check:theme` báo lỗi.

---

### B. Tạo một chủ đề mới (ví dụ "Rừng ngập mặn")

#### B1. Chép khuôn

```bash
cp -r src/themes/mau-chu-de src/themes/rung-ngap-man      # id: a-z, 0-9, dấu gạch nối
```
Đổi `"id"` trong `theme.json` thành tên thư mục. Khuôn `mau-chu-de` có đủ mọi file engine cần (1 vùng, 2 tầng, 3 loài mẫu – A, B chỉ có JSON + SVG, C chỉ có JSON + PNG; mọi trường khoa học `CAN_XAC_MINH`). Xóa 3 loài mẫu và hình của chúng khi có loài thật.

#### B2. Các file của một chủ đề

| File | Bắt buộc | Nội dung |
|---|---|---|
| `theme.json` | ✓ | `id`, `schema: 1`, `defaultRegion`, `regions[]`, `tiers` (đủ "1","2","3"), `ecosystemIcons` – chi tiết B3 |
| `species.json` | ✓ (≥ 1 loài) | mục A1 |
| `ecosystems.json` | ✓ (≥ 1) | `[{ "id", "name", "summary", "threats" }]` |
| `art/` | | hình loài: `<id>.ts` / `.svg` / `.webp` / `.png` (mục A2) |
| `environment/<vùng>/index.ts` | | hình môi trường vẽ bằng code (`src/art/environment/contract-env.ts`). Không có → môi trường dự phòng tô theo `water`/`seabed` |
| `questions.json` | ✓ | `{ "questions": [] }` – sinh bằng `with-theme.ts … build-questions.ts` |
| `prepost-questions.json` | ✓ | `[]` hoặc 10 câu (`scripts/prepost/build-prepost.ts`) |
| `image-credits.json` | ✓ | `[]` hoặc ảnh thật (mục A4) |
| `lesson-tasks.json` | ✓ (≥ 1) | nhiệm vụ tiết học `{ id, region, tier, titleKey, descKey, goal, minutes }` |
| `missions.json` | ✓ | nhiệm vụ hằng ngày `{ id, titleKey, goal, reward, weight? }` |
| `badges.json` | ✓ | huy hiệu `{ id, icon, nameKey, descKey, rule }` |
| `achievements.json` | ✓ | thành tựu `{ id, name, desc, icon }` – chỉ id có luật trong `src/systems/Achievement.ts` mới đạt được (`check:theme` cảnh báo id lạ) |
| `reviewers.json` | ✓ | `{ "global": null, "species": {} }` |
| `i18n/vi/theme.json` | ✓ | chữ của chủ đề (B5) |
| `i18n/en/theme.json` | | bản tiếng Anh; thiếu thì dùng tiếng Việt |
| `i18n/<ngôn ngữ>/{species,ecosystems,achievements}.json` | | bản dịch nội dung `{ "<id>": { "<trường>": "…" } }` |

#### B3. `theme.json`

```json
{
  "id": "rung-ngap-man", "schema": 1, "defaultRegion": "can_gio",
  "regions": [
    { "id": "can_gio", "tiers": [1, 2],
      "water":  { "shallow": "#5E9C8A", "deep": "#24483F", "haze": "#cfe8d8" },
      "seabed": { "sandTop": "#8d7f5c", "sandBot": "#4a4636", "rock": "#6b6a5a", "plant": "#4f7d3a", "coral": ["#8aa06a"] },
      "map": { "lon": 106.9, "lat": 10.4, "label": "above" },
      "unlock": { "species": 6, "upgrades": { "tank": 2 } } }
  ],
  "tiers": { "1": { "depthTop": 0, "depthBottom": 30 }, "2": { "depthTop": 30, "depthBottom": 200 },
             "3": { "depthTop": 200, "depthBottom": 900, "unlock": { "upgrades": { "sub": 1, "lamp": 1 } } } },
  "ecosystemIcons": { "rung_ngap_man": "🌳" }
}
```
_(Giá trị trên chỉ minh họa cú pháp, không phải số liệu khoa học.)_

| Trường của vùng | Bắt buộc | Ý nghĩa |
|---|---|---|
| `id` | ✓ | `a-z 0-9 _` |
| `tiers` | ✓ | tầng có trong vùng (1–3) |
| `water` | | màu nước (hex): `shallow`, `deep`, `haze`, `abyss?`. Mặc định nước trong xanh |
| `seabed` | | màu đáy + vật thể của môi trường dự phòng: `sandTop`, `sandBot`, `rock`, `plant`, `coral` (1–6 màu) |
| `map` | | vị trí chấm vùng trên bản đồ (kinh độ, vĩ độ); `label`: nhãn tên vùng `above` (mặc định) / `below` |
| `unlock` | | điều kiện mở vùng: `species` (số loài đã ghi nhận), `upgrades` (`{ "<id nâng cấp>": cấp }`, id trong `src/config.ts` UPGRADES). Vùng `defaultRegion` luôn mở |

`tiers."<n>".unlock`: điều kiện mở tầng đó ở mọi vùng (chủ đề mặc định: tầng 3 cần tàu lặn + đèn).
`water`, `map`, `unlock` hiện **đã có trong dữ liệu**, engine chỉ dùng hết sau khi agent chính tích hợp (`YEU_CAU_TICH_HOP_L.md` mục 1–3); hiện môi trường dự phòng đã dùng `water` + `seabed`.

#### B4. Chữ, hình, câu hỏi

- **Chữ của chủ đề** (`i18n/vi/theme.json`, mảng `theme`): bắt buộc `region.<id>.{name, short, label, mood, blurb}` và `tier.<1|2|3>.{name, range}`. Chữ của nhiệm vụ/huy hiệu/tiết học của chủ đề cũng đặt ở đây và trỏ bằng khóa đầy đủ, ví dụ `"titleKey": "theme.mission.photo_any_2"`, `"nameKey": "theme.badge.trash_25.name"`, `"descKey": "theme.lessonTask.<id>.desc"` (khuôn mẫu làm sẵn). Tên file i18n của chủ đề không được trùng mảng chữ của engine (`src/data/i18n/vi/*.json`).
- **Câu hỏi:** `npx tsx scripts/theme/with-theme.ts <id> scripts/questions/build-questions.ts --write`. **Lưu ý (trước tích hợp):** lệnh `--write` còn ghi đè `docs/giao-vien/mau-cau-hoi.csv` của chủ đề mặc định → chạy `git checkout docs/giao-vien/mau-cau-hoi.csv` sau đó.
- **Bài kiểm tra trước/sau:** `npx tsx scripts/theme/with-theme.ts <id> scripts/prepost/build-prepost.ts` (cần ≥ 10 câu; trước tích hợp script chỉ coi loài có `art/<id>.ts` là có hình).
- **Ảnh thật:** file nằm trong `public/species/` (dùng chung cho mọi chủ đề, chưa tách theo chủ đề).

#### B5. Build, chạy thử, kiểm tra

```bash
npx tsx scripts/theme/check-theme.ts rung-ngap-man                  # không còn ✗
VITE_THEME=rung-ngap-man npm run build                              # PowerShell: $env:VITE_THEME='rung-ngap-man'; npm run build
PW_THEME=rung-ngap-man npx playwright test -c playwright.theme.config.ts
```
Kiểu TypeScript (`tsconfig.json` → `paths`) luôn trỏ chủ đề mặc định; chủ đề khác đúng lược đồ là đủ (`check:theme` kiểm tra). Unit test (`npm test`) chạy với chủ đề mặc định.

#### B6. Những chỗ còn phụ thuộc chủ đề Biển Việt

**Đã chuyển sang đọc `theme.json` khi gộp giai đoạn 3** (chủ đề mặc định không đổi hành vi):

| Chỗ | Nay đọc từ |
|---|---|
| Bản đồ (`src/ui/vnmap.ts` SPOTS, nhãn trên/dưới chấm trong `App.ts`) | `regions[].map` (`lon`, `lat`, `label`); vùng chưa có `map` → giữa bản đồ + cảnh báo console. Bản đồ nền vẫn là Việt Nam |
| Mở khóa vùng/tầng (`src/systems/Progress.ts`) | `regions[].unlock`, `tiers.<n>.unlock` qua `unlockGap()`; vùng `defaultRegion` luôn mở. Chữ: `gear.lock.species`, `gear.lock.speciesPart`, `gear.lock.level`, tên nâng cấp `gear.<id>.name` |
| Màu nước (`World.ts`, `TestData.ts`, `tools/art-preview.ts`, `tools/env-preview.ts`; `REGION_WATER` trong `style-bible.ts` giờ là bí danh của `THEME_WATER`) | `regions[].water` qua `regionWater(id)` |
| Vùng mặc định (`App.ts`, `Classroom.ts`, `flow.ts`, `homework.ts`, `quizBuilder.ts`, hướng dẫn lượt đầu `DiveScene.ts`) | `THEME_DEFAULT_REGION` |
| Mô tả nhiệm vụ tiết học (`lesson.ts`), danh sách vùng (`quiz/select.ts`, `scripts/questions/generate.ts`, `scripts/prepost/*`, `tools/validate-data.ts`) | `descKey`, `THEME_REGION_IDS`, `REGION_LABEL` |
| Tên khoa học `CAN_XAC_MINH` trên thẻ (Sổ tay, HUD, so sánh, thách đấu, thẻ chia sẻ, tiết học, trang nguồn) | hàm `sciName(sp)` (`src/data/types.ts`) → "Đang cập nhật" |

**Vẫn còn (sửa tay khi làm chủ đề khác):**

| Chỗ | Hiện trạng | Cách làm |
|---|---|---|
| `firestore.rules` → `C_REGION_IDS` | chỉ 4 vùng Biển Việt | thêm id vùng mới + test rules (`npm run test:rules`), deploy rules (cần người dùng đồng ý) |
| Khóa chữ trong mảng của engine: `lesson.task.*`, `lesson.taskDesc.*`, `progress.mission.*`, `progress.badge.*` | chữ của Biển Việt nằm trong file chữ engine | chủ đề mới dùng khóa riêng `theme.*` (như khuôn) |
| Luật thành tựu (`src/systems/Achievement.ts` CHECKS) | luật cứng theo id thành tựu/loài | chủ đề mới chỉ dùng id chung (`first_dive`, `photo_3star`, `reef_keeper`, `clean_sea`, `abyss`, `notebook`…); `check:theme` cảnh báo |
| Địa hình riêng vùng `khoi_xa` (`World.ts`: thềm dốc ở tầng 2) | theo id vùng | vô hại với chủ đề khác (không có id này) |
| Tên game / thương hiệu ("Lặn Sâu: Sổ tay Biển Việt", "Biển Đông cần chúng") | `index.html`, `vite.config.ts` (PWA), `src/data/i18n/*/{journal,class,meta}.json` | sửa tay khi làm sản phẩm chủ đề khác |
| Ảnh thật `public/species/`, ảnh nhỏ `public/thumbs/` | dùng chung mọi chủ đề | đặt ảnh của chủ đề mới vào đó (không trùng tên) |
| Ngân hàng câu hỏi, bài kiểm tra trước/sau | chỉ tiếng Việt | chủ đề mới sinh lại bằng `npm run theme:run -- <id> scripts/questions/build-questions.ts --write` |

<!-- END HDKT_L -->
