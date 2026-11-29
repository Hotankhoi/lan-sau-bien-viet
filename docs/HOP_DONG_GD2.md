# Hợp đồng cho các luồng làm song song (giai đoạn 2)

Đọc kỹ cả file này **và** `docs/HOP_DONG_LUONG.md` (hợp đồng giai đoạn 1: nguyên tắc, i18n, CSS, cách làm trong worktree – vẫn áp dụng). Đề bài gốc: MASTER PROMPT mục 6 (trích những gì cần ở mục 5 dưới đây). Hạn giai đoạn 2: 15/02/2027.

## 1. Nguyên tắc bất biến (vi phạm = thất bại)

Giữ nguyên 8 nguyên tắc của `docs/HOP_DONG_LUONG.md` mục 1, cộng thêm:

1. **Không thu dữ liệu định danh.** Lên máy chủ chỉ có: biệt danh (đã qua `checkNickname`), số liệu chơi (số loài, sao, Điểm Xanh, rác, id loài), kết quả bài làm, thời gian. Không họ tên, email, SĐT, ảnh, vị trí, không ghi email/tên Google của giáo viên vào Firestore. Không chat tự do (chỉ 8 biểu tượng `CHEER_IDS`). Không quảng cáo, không analytics bên thứ ba.
2. **Chưa có dự án Firebase thật.** Chỉ dùng **Emulator Suite** (dự án `demo-lan-sau`). Không tạo dự án, không đăng nhập `firebase login`, không deploy rules. **Không bao giờ commit khóa service account hay bí mật.** Cấu hình web Firebase được phép nằm trong code (bảo mật nằm ở `firestore.rules`).
3. **Giao diện chỉ nói chuyện với máy chủ qua `ClassBackend`** (`src/services/types.ts`), lấy bằng `getBackend()` (`src/services/index.ts`). Không import `firebase/*` ngoài `src/services/firebase*.ts`.
4. **Game một mình không đổi khi không có máy chủ:** `backend.available === false` → trang lớp học/giáo viên hiện `t('backend.notConfigured')`, không lỗi, không treo.
5. **Không làm mất tiến trình:** dữ liệu lưu là `SaveData` **v3** (đã có migrate + test). Thêm trường lưu mới → ghi yêu cầu tích hợp, không tự sửa `src/core/save.ts`.
6. Mọi số giới hạn (độ dài biệt danh, mức tăng điểm, số câu…) lấy từ hằng số trong `src/core/types.ts` – không viết số trần.

## 2. Sở hữu file

| Luồng | Nhánh | Sở hữu (chỉ luồng này được sửa) | Cổng Playwright |
|---|---|---|---|
| F – Thử thách khi lặn (6.1) | `phase-2-F-dive` | `src/scenes/DiveScene.ts`, `src/systems/{Behavior,World}.ts`, `src/entities/**`, `src/game/{input,view,flow}.ts`, `src/ui/{Hud,controls}.ts`, **`src/ui/ui.css`** (luồng duy nhất được sửa CSS chung), `src/ui/quickdive/**`, `src/config.ts`, `src/core/dive/**` (mới, hàm thuần + test), `src/core/aim.ts` + test, `src/data/i18n/vi/controls.json`, `docs/HIEU_NANG.md`, `tests/e2e/{controls,dive}*.spec.ts` | 4191 |
| G – Backend (6.2) | `phase-2-G-backend` | `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`, `scripts/firebase/**`, `tests/rules/**`, `vitest.rules.config.ts`, `src/services/firebase*.ts`, `src/core/filter.ts` + test, `src/data/blocked-words.json` | 4192 |
| H – Câu hỏi và giáo viên (6.5, 6.6) | `phase-2-H-teacher` | `src/data/questions.json`, `scripts/questions/**`, `src/core/quiz/**` (mới, hàm thuần + test), `src/core/csv.ts` + test (giữ các hàm cũ), `src/ui/teacher/**`, `src/ui/quiz/**`, `src/data/i18n/vi/teacher.json`, `docs/giao-vien/mau-cau-hoi.csv`, `docs/giao-vien/huong-dan-lop-hoc.md` (mới), `tests/e2e/teacher*.spec.ts` | 4193 |
| I – Lớp và tin cậy (6.3, 6.4, 6.7) | `phase-2-I-class` | `src/ui/class/**`, `src/ui/trust/**`, `src/ui/lesson/**`, `src/core/lesson.ts` + test, `src/core/class/**` (mới, hàm thuần + test), `src/data/i18n/vi/{class,trust,lesson}.json`, `docs/giao-vien/thu-phu-huynh.md`, `tests/e2e/{class,trust,lesson,projector,pwa}*.spec.ts` | 4194 |
| Agent chính | `phase-2` | `src/core/{types,save,appMode,classCode,mystery,rng,date,i18n}.ts`, `src/services/{types,index,memory,unavailable,config,errors}.ts`, `src/ui/{App,ctx,dom,Journal}.ts`, `src/main.ts`, `src/systems/**` trừ Behavior/World, `src/data/i18n/vi/{common,title,backend}.json`, `package.json`, `vite.config.ts`, `vitest.config.ts`, `playwright*.config.ts`, `tsconfig.json`, `index.html`, `README.md`, `docs/*.md` chung (kể cả `docs/HUONG_DAN_KY_THUAT.md`) | – |

- File của luồng khác: **chỉ đọc**. Được `import` hàm của luồng khác qua chữ ký đã có trong hợp đồng (khung rỗng đã có sẵn), không sửa file đó.
- Cần sửa file dùng chung / file luồng khác / thêm gói npm → ghi `docs/luong/YEU_CAU_TICH_HOP_<X>.md` (X = F, G, H, I).
- CSS mới đặt trong thư mục của luồng và `import './x.css'` từ module của luồng (giống giai đoạn 1).
- Đã cài sẵn: `firebase`, `firebase-tools`, `@firebase/rules-unit-testing` (+ mọi gói của giai đoạn 1). Java 21 có sẵn trên máy (`scripts/firebase/emu.mjs` tự tìm).

## 3. Điểm nối đã có sẵn (agent chính đã viết – dùng, đừng đổi chữ ký)

**Kiểu và hằng số** – `src/core/types.ts` mục "GIAI ĐOẠN 2": `JOIN_CODE_LEN`, `JOIN_CODE_ALPHABET`, `CLASS_ID_MIN_LEN`, `NICKNAME_MIN/MAX` (2/20), `CLASS_NAME_MIN/MAX`, `MAX_GREEN_PER_SYNC` (300), `MAX_TRASH_PER_SYNC` (60), `CLASS_GOAL_MAX`, `QUIZ_*`, `QUESTION_*_MAX`, `SPECIES_MAX`, `RESULT_DURATION_MAX`, `GUESS_SEC_PER_QUESTION` (3), `HOMEWORK_MINUTES` (10), `ClassGoal`, `CHEER_IDS` (8 biểu tượng), `CLASS_MILESTONES` (25/50/75/100 %), `ClassLink`, `MysteryState`, `BankQuestion`, `QuestionLevel`, `QuestionType`, `QuestionResponse`, `AnswerRecord`, `QuizSettings`; `AppMode` có thêm `join`, `homework`, `challenge`, `teacher`, `privacy`, `parents`.

**Dữ liệu lưu v3** – `Save.data.classLink` (null = chưa vào lớp), `Save.data.mystery`, `Save.data.stats.visitedTiers` (`"<vùng>:<tầng>"`).

**Hàm thuần có test** – `src/core/classCode.ts` (`normalizeJoinCode`, `isValidJoinCode`, `generateJoinCode`, `randomId`, `formatJoinCode`, `cryptoRand`); `src/core/appMode.ts` (`parseAppModeV2`, `joinLink`, `homeworkLink`, `challengeLink`, `clampChallengeStars`, `V2_URL_KEYS`); `src/core/mystery.ts` (`pickMystery`, `unlockMystery`, `activeMystery`, `markMysteryFound`, `pendingMysteries`, `MYSTERY_MAX_PENDING`); `src/core/filter.ts` (khung: `checkNickname`, `cleanNickname`, `foldForMatch` – luồng G làm đầy đủ).

**Backend** – `src/services/`:
- `types.ts`: `ClassBackend`, `ClassDoc`, `StudentDoc`, `ResultDoc`, `QuizDoc`, `PublicClass`, `AuthUser`, `ClassView`, `ProgressSync`, `BackendError` (`code`: `not_configured | offline | permission | not_found | invalid | join_code_not_found | nickname_rejected | not_signed_in | popup_closed | unknown`).
- `index.ts`: `getBackend()`, `backendConfigured()` (đồng bộ, không tải SDK).
- `memory.ts`: `createMemoryBackend()` (unit test) + `createBrowserFakeBackend()` (e2e: `?test=1&backend=fake`, dữ liệu "máy chủ" chung trong localStorage, danh tính riêng từng thẻ trong sessionStorage → **mở thẻ giáo viên và thẻ học sinh trong CÙNG một browser context**). Kiểm tra quyền giống rules – xem `memory.test.ts`.
- `errors.ts`: `backendErrorKey(e)` → `t(backendErrorKey(e))` ra câu thông báo (`src/data/i18n/vi/backend.json`).
- `firebase.ts`: khung của luồng G (hiện trả backend "unavailable").

**Khung giao diện (App.ts/Journal.ts đã gọi sẵn)**:
- `src/ui/teacher/index.ts` (H): `openTeacherHub(ctx)`, `startTeacherMode(ctx)`.
- `src/ui/quiz/index.ts` (H): `playQuiz(ctx, PlayQuizOptions)` – trình làm bài cho học sinh (I gọi).
- `src/ui/class/index.ts` (I): `openClassHub`, `startJoin`, `startHomework`, `startChallenge`, `onAppStart`, `onDiveEnd` (sau mỗi lượt lặn thường), `isHomeworkActive` + `homeworkSummary` (App thay màn tổng kết), `shareCardButton(speciesId)` (nút nhỏ trên thẻ nhanh Sổ tay).
- `src/ui/trust/index.ts` (I): `openPrivacy(ctx)`, `openParentLetter(ctx)`.
- `src/ui/quickdive/index.ts` (F): `quickDiveMenu(ctx)` – đặt dưới menu màn tiêu đề.
- `UiCtx` có thêm `classroom()` (Chế độ lớp học cũ, không cần máy chủ).
- Chế độ URL: App gọi hàm tương ứng khi mở `?join=`, `?mode=homework&join=&quiz=`, `?challenge=&stars=`, `?mode=teacher|privacy|parents`. **Hàm được gọi tự xóa tham số của mình khỏi thanh địa chỉ** (`history.replaceState`, giữ `?test=1` và `backend=fake`), để tải lại trang không chạy lại.

## 4. Mô hình dữ liệu Firestore và luật (luồng G viết, mọi luồng dựa vào)

```
classes/{classId}                 ownerUid, joinCode, name, createdAt, greenPointsTotal, trashTotal, goal{kind,target}, public, cheers{<cheerId>: n}
joinCodes/{joinCode}              classId
classes/{classId}/students/{uid}  nickname, speciesCount, stars, greenPoints, trash, found[], firstSeen, lastSeen
classes/{classId}/results/{auto}  uid, nickname, quizId, score, total, durationSec, answers[{qid,points,max,correct}], createdAt, kind, newSpecies?
classes/{classId}/quizzes/{id}    title, questionIds[], customQuestions[], settings{minutes,homework,region?,tier?,filter?}, createdAt
publicClasses/{classId}           name, greenPointsTotal        (chỉ khi lớp bật public)
```

Luật bắt buộc (`firestore.rules`):
- Chỉ `ownerUid` (giáo viên đăng nhập Google, không phải ẩn danh) được: tạo lớp (với `ownerUid == request.auth.uid`), sửa `name/goal/public`, xóa lớp và mọi thứ trong lớp, **đọc `students` và `results`**, tạo/sửa/xóa `quizzes`, tạo/xóa `joinCodes/{code}` trỏ tới lớp mình, tạo/sửa/xóa `publicClasses/{classId}` của lớp mình.
- Học sinh (ẩn danh): chỉ tạo/sửa/xóa `students/{uid}` **của chính mình** (`uid == request.auth.uid`); chỉ **tạo** `results` có `uid == request.auth.uid` và phải là thành viên lớp (`exists(students/{auth.uid})`); không sửa/xóa kết quả; đọc lớp mình (`classes/{id}`) và đề của lớp (`get` + `list`) khi là thành viên.
- `greenPointsTotal`, `trashTotal` (lớp và `publicClasses`) **chỉ tăng**, mỗi lần tối đa `MAX_GREEN_PER_SYNC` / `MAX_TRASH_PER_SYNC`, chỉ thành viên mới được tăng, và lần ghi đó chỉ được đụng các trường này (`diff().affectedKeys().hasOnly(...)`). Client dùng `increment()` trong một batch (lớp + học sinh + publicClasses nếu có). `cheers.<id>` tăng đúng 1, id thuộc `CHEER_IDS`.
- Kiểm tra **kiểu và độ dài mọi trường** (biệt danh 2–20 ký tự, tên lớp 2–40, mã lớp 6 ký tự đúng bảng chữ, classId ≥ 20 ký tự, số nguyên không âm trong giới hạn, mảng có giới hạn độ dài…). Không cho thêm trường lạ (`keys().hasOnly`).
- `joinCodes/{code}`: ai đã đăng nhập (kể cả ẩn danh) đều `get` được, **không ai `list` được**.
- `publicClasses`: ai cũng đọc/list được (chỉ có tên lớp + tổng Điểm Xanh).
- Mặc định: chặn hết.

TCHT của G (MASTER PROMPT 6.2): test rules bằng `@firebase/rules-unit-testing` trên emulator, đủ ca được phép và bị từ chối, **bắt buộc có**: học sinh A đọc kết quả của học sinh B → từ chối; giáo viên lớp X đọc lớp Y → từ chối; tăng điểm quá mức → từ chối; biệt danh quá dài → từ chối. Chạy: `npm run test:rules`.

## 5. Việc của từng luồng

### F – Thử thách khi lặn (6.1, HS2)
Đã có sẵn một phần từ trước (oxy giảm theo thời gian/nhanh hơn khi tăng tốc, tự nổi khi hết oxy, loài nhút nhát bỏ chạy, trừ Điểm Xanh khi chạm san hô, seed lượt lặn) → **khảo sát kỹ trước**, chỉ làm phần còn thiếu, tách logic ra hàm thuần trong `src/core/dive/` có test, DiveScene gọi các hàm đó.
- **Oxy:** giảm theo thời gian, nhanh hơn khi bơi nhanh; hết oxy → tự nổi, **giữ nguyên ảnh và rác** đã có; không "chết", không mất tiến trình. Test.
- **Loài nhút nhát** (`shy`): lại gần nhanh hơn ngưỡng trong bán kính R → bỏ chạy; lại gần chậm → không chạy. Ngưỡng + bán kính là hằng số (`src/config.ts`), test.
- **San hô:** va chạm → trừ Điểm Xanh **không xuống dưới 0**, lời nhắc ngắn (i18n), **thời gian chờ** giữa hai lần trừ. Test hình phạt + thời gian chờ.
- **Tầng 3:** tối, tầm nhìn là vòng sáng bán kính theo cấp đèn (kiểm tra cái đã có). **Vùng dòng chảy** đẩy thợ lặn (thấy được: hạt/vệt nước; có trong mọi tầng hay chỉ một số tầng – tự quyết, ghi lại). Vị trí dòng chảy theo seed. Test lực đẩy.
- **Seed:** vị trí sinh vật + rác (+ dòng chảy) theo seed của lượt lặn – tách thành hàm thuần, test "cùng seed → cùng vị trí, khác seed → khác".
- **Lặn nhanh:** ghi `stats.visitedTiers` khi bắt đầu một lượt; `quickDiveMenu(ctx)` liệt kê tầng đã khám phá (visitedTiers ∪ tầng có loài đã ghi nhận), bấm là lặn thẳng (`ctx.dive`), tôn trọng khóa vùng/tầng hiện tại.
- **Loài bí ẩn:** khi chơi thường (không phải tiết học `Lesson.isLessonActive()` hay bài về nhà `isHomeworkActive()` từ `src/ui/class`), nếu `activeMystery(Save.data.mystery, region, tier, …)` trả id → bảo đảm loài đó xuất hiện trong lượt (vị trí theo seed), có dấu hiệu nhẹ (ví dụ lấp lánh "?"); chụp được → lời chúc mừng ngắn. (Đánh dấu `foundAt` do luồng I làm trong `onDiveEnd`.)
- Hiệu năng: giữ mức của giai đoạn 1 (`docs/HIEU_NANG.md`), chất lượng Thấp vẫn mượt.
- e2e (`tests/e2e/dive*.spec.ts`, dùng `?test=1`): hết oxy nổi lên giữ ảnh; chạm san hô trừ điểm một lần trong thời gian chờ; nút lặn nhanh.

### G – Backend (6.2)
- `firestore.rules` đầy đủ theo mục 4; `firestore.indexes.json` nếu cần (bảng xếp hạng `orderBy greenPointsTotal desc`).
- `tests/rules/*.test.ts`: test rules (mục 4, đủ ca cho mọi collection; 4 ca bắt buộc).
- `src/services/firebase.ts`: `createFirebaseBackend()` hiện thực **toàn bộ** `ClassBackend` (lỗi → `BackendError` đúng mã). Học sinh: app tên `lan-sau-hs` + `signInAnonymously`; giáo viên: app `lan-sau-gv` + Google (`signInWithPopup`; emulator: `signInWithCredential(GoogleAuthProvider.credential('{"sub":"…","email":"…"}'))` – không cần popup). `deleteClass` xóa theo lô (≤ 500 thao tác/lô) mọi tài liệu con rồi tới mã, publicClasses, lớp. Không ghi email/tên Google vào Firestore.
- Test tích hợp `tests/rules/backend.test.ts`: chạy lại các kịch bản của `src/services/memory.test.ts` với FirebaseBackend thật trên emulator (SDK chạy được trong Node) → hai bản cư xử giống nhau.
- `src/core/filter.ts` đầy đủ: NFC, bỏ dấu để so khớp (`foldForMatch`), chặn từ trong `src/data/blocked-words.json` (từ tục/xúc phạm tiếng Việt + tiếng Anh phổ biến, cả dạng không dấu, dạng chèn ký tự/số thay chữ; tránh chặn nhầm tên loài/từ thường – có test các ca không bị chặn nhầm), ký tự cho phép, độ dài. Test.
- Ghi `docs/luong/HDKT_G.md`: cách bật emulator, chạy test rules, **các bước tạo dự án Firebase thật** cho người dùng (tạo project, bật Firestore, Anonymous Auth, Google Sign-In, thêm `hotankhoi.github.io` vào Authorized domains, dán cấu hình vào `src/services/config.ts`, deploy rules bằng `firebase deploy --only firestore:rules`), xin tăng giới hạn 100 tài khoản/giờ/IP.

### H – Câu hỏi và giáo viên (6.5, 6.6; GV1, GV5, GV2)
- `src/data/questions.json` (`{ "questions": BankQuestion[] }`) **sinh bằng script** `scripts/questions/` từ dữ liệu loài CÓ SẴN (`species.json`: tên, vùng, tầng, IUCN/Sách Đỏ đã xác minh, vai trò sinh thái, mức nguy hiểm, "Bạn có biết?", `details`…). Không viết kiến thức mới. Đủ 3 mức `nhan_biet | thong_hieu | van_dung` và 3 dạng `mcq4 | true_false_4 | short_answer`. Câu `van_dung` dạng tình huống dựa trên `details` sẵn có. **Mọi câu `reviewed: false`**; liệt kê câu `van_dung` (và câu dựa trên trường chưa xác minh – không được sinh câu từ trường `CAN_XAC_MINH`) vào `docs/luong/CAN_XAC_MINH_H.md`. Id câu ổn định (sinh lại không đổi id).
- Hàm thuần `src/core/quiz/` + test: chọn câu theo bộ lọc (số câu, vùng, mức độ, dạng), **xáo câu + xáo đáp án theo seed `uid + quizId`** (cùng uid+quiz → cùng đề; uid khác → thứ tự khác; test), **chấm** `mcq4`, `true_false_4` (chấm từng mệnh đề, thang 0 / 0,1 / 0,25 / 0,5 / 1 – xem `docs/QUYET_DINH_KY_THUAT.md`), `short_answer` (so khớp bỏ hoa/thường, khoảng trắng thừa; có thể chấp nhận không dấu – tự quyết, ghi lại); **nhập CSV** (báo lỗi đúng **số dòng trong file**, kể cả ô có xuống dòng trong ngoặc kép; test); thống kê kết quả: câu sai nhiều nhất, loài ít người tìm thấy nhất (từ `StudentDoc.found`), **"nghi bấm bừa"** khi `durationSec / số câu < GUESS_SEC_PER_QUESTION` (test); xuất CSV kết quả (UTF-8 có BOM, dùng `src/core/csv.ts`; chặn công thức).
- `src/ui/teacher/**` – Trang giáo viên: đăng nhập Google; **Lớp của tôi** (tạo lớp: tên, mục tiêu chung, bật/tắt bảng xếp hạng; mã lớp lớn + QR + link `joinLink`; danh sách học sinh với tiến độ; đổi mục tiêu; **Xóa lớp** – hộp xác nhận bắt gõ lại mã lớp, nói rõ không hoàn tác); **Tạo đề** (lọc vùng/mức độ/dạng/số câu, xem trước, câu tự soạn qua biểu mẫu, nhập CSV có báo lỗi từng dòng, đánh dấu bài về nhà + chọn vùng/tầng → link `homeworkLink` + QR); **Kết quả** (theo lớp/đề: bảng biệt danh, điểm, thời gian làm, ngày làm; câu sai nhiều nhất; loài ít người tìm thấy; cờ "nghi bấm bừa"; nút **Xuất CSV**); lối tắt: Tạo tiết học (`openLessonBuilder` từ `../lesson`), Chế độ lớp học nhanh (`ctx.classroom()`), Thư gửi phụ huynh (`openParentLetter` từ `../trust`). Nhắc giáo viên quy định cách đặt biệt danh (ví dụ số thứ tự) – game không lưu tên thật.
- `src/ui/quiz/**` – `playQuiz`: trình làm bài cho học sinh (đúng chữ ký khung). Nộp lỗi mạng → cho thử lại, không mất bài.
- `docs/giao-vien/mau-cau-hoi.csv` (file mẫu) + `docs/giao-vien/huong-dan-lop-hoc.md` (tạo lớp, giao bài, xem kết quả, xóa lớp).
- e2e `tests/e2e/teacher*.spec.ts` với `?test=1&backend=fake`: giáo viên tạo lớp → tạo đề → (thẻ thứ hai, cùng context) học sinh vào lớp bằng mã → làm bài (`playQuiz` có thể gọi bằng một trang thử tạm do H dựng nếu luồng I chưa xong – không commit trang thử vào luồng I) → giáo viên xem kết quả → tải CSV (kiểm tra BOM + nội dung).

### I – Lớp và tin cậy (6.3, 6.4, 6.7; HS4, HS5, GV7, TR3, TR4)
- **Vào lớp:** mã lớp (`normalizeJoinCode`) + biệt danh (`checkNickname`, nhắc "không dùng tên thật") → `backend.ensureStudent()` + `joinClass` → `Save.data.classLink`. `classLink.uid !== backend.studentUid()` → mời vào lại (đổi máy). Rời lớp (xóa bản ghi của em, hộp xác nhận).
- **Đồng bộ** (hàm thuần `src/core/class/` + test): sau lượt lặn thường và lúc mở game, gửi `ProgressSync` (số loài, tổng sao, `found`, phần Điểm Xanh/rác mới kể từ `syncedGreen/syncedTrash`, kẹp theo `MAX_*_PER_SYNC`, phần dư gửi sau); thành công mới cập nhật `synced*`; lỗi mạng → im lặng thử lại lần sau.
- **Lớp của em:** mục tiêu chung + thanh tiến độ cả lớp; **bảng xếp hạng giữa các lớp** (`leaderboard`, chỉ tên lớp + Điểm Xanh; không có bảng cá nhân); đạt mốc `CLASS_MILESTONES` → hiện 8 biểu tượng `CHEER_IDS` (chữ `class.cheer.<id>`) để bấm (`backend.cheer`), hiện số lần mỗi biểu tượng; **không có ô nhập chữ tự do**; danh sách bài của lớp (`listClassQuizzes`) → `playQuiz` → `submitResult` (`kind: 'quiz'`).
- **Bài về nhà 10 phút** (`startHomework`): vào lớp nếu chưa → giới thiệu → lặn `HOMEWORK_MINUTES` phút ở vùng/tầng của đề (dựa vào cơ chế đồng hồ của tiết học trong `src/ui/lesson/session.ts`) → `homeworkSummary` → `playQuiz` (`kind: 'homework'`, `newSpecies`) → kết quả vào `results`.
- **Loài bí ẩn:** hoàn thành nhiệm vụ tiết học (`src/ui/lesson/**`) → `pickMystery` + `unlockMystery` vào `Save.data.mystery`, màn tổng kết tiết học báo "đã mở khóa loài bí ẩn – tìm nó khi chơi ở nhà" (gợi ý vùng, không lộ tên); `onDiveEnd` gọi `markMysteryFound` khi ảnh có loài đó.
- **Thẻ ảnh PNG** (`shareCardButton`): ảnh tự chụp + khung "Lặn Sâu" (tên loài, số sao, không biệt danh) → tải file PNG (canvas). Không đăng lên mạng xã hội thay người dùng. Nút nhỏ, thẻ nhanh **không phải cuộn** trên 390×844 (test journal của giai đoạn 1 phải vẫn qua).
- **Thách đấu bằng link** `?challenge=<loài>&stars=<n>` (`challengeLink`): nút "Thách bạn" trên thẻ ảnh/thẻ nhanh (sao chép link); mở link → màn nhận thách đấu (loài chưa ghi nhận → không lộ ảnh, chỉ manh mối) → lặn → chụp đạt ≥ n sao → chúc mừng. Link chỉ có loài + số sao.
- **Chứng nhận "Nhà nghiên cứu biển nhí"** (tiêu chí là hằng số, ví dụ đủ N loài – tự quyết, ghi lại): PNG tải về + trang in được (in ra PDF bằng trình duyệt), chỉ ghi biệt danh (có ô trống để tự điền tên sau khi in). Có mặt ở "Lớp của em" (chưa vào lớp vẫn xem được, biệt danh nhập tại chỗ, không lưu lên máy chủ).
- **Quyền riêng tư** (`openPrivacy`): ngắn, dễ hiểu – thu gì (biệt danh, điểm, thời gian chơi, kết quả bài), lưu ở đâu (Firebase của nhóm dự án; tiến trình chơi lưu trên máy), ai xem (giáo viên của lớp), xóa thế nào (giáo viên xóa lớp – nút dẫn tới Trang giáo viên; học sinh rời lớp và xóa bản ghi của em – nút + hộp xác nhận). Không có quảng cáo, không bên thứ ba theo dõi.
- **Thư gửi phụ huynh**: `docs/giao-vien/thu-phu-huynh.md` + trang in được (`openParentLetter`, `?mode=parents`): mục đích học tập, thời lượng chơi gợi ý, không quảng cáo, không thu dữ liệu cá nhân, liên hệ giáo viên. Không bịa số liệu.
- e2e (`?test=1&backend=fake`): vào lớp → thanh tiến độ tăng sau lượt lặn; bảng xếp hạng; biểu tượng cảm xúc; bài về nhà; thẻ ảnh PNG tải về; link thách đấu; chứng nhận; quyền riêng tư (rời lớp có xác nhận).

## 6. Ghi chép của luồng

Như giai đoạn 1 (`docs/HOP_DONG_LUONG.md` mục 4), với X = F, G, H, I: `docs/luong/QUYET_DINH_X.md`, `CAN_XAC_MINH_X.md`, `YEU_CAU_TICH_HOP_X.md`, `BAO_CAO_X.md`, cộng thêm **`docs/luong/HDKT_X.md`** – phần của luồng trong `docs/HUONG_DAN_KY_THUAT.md` (cấu trúc code của mảng, cách thêm loài/câu hỏi/cập nhật rules…). Ghi thêm các dòng khai báo AI vào `BAO_CAO_X.md` (mục "Khai báo AI").

## 7. Cách làm việc trong worktree

```bash
git checkout -b phase-2-<X>-<tên>       # từ HEAD = commit hợp đồng của nhánh phase-2
npm ci                                   # node_modules không nằm trong git
npm run typecheck && npm test            # trước mỗi commit
npm run build                            # trước khi báo xong
PW_PORT=<cổng của luồng> npx playwright test tests/e2e/<file của luồng>
npm run test:rules                       # luồng G (cổng emulator 8080/9099 – chỉ G chạy emulator trong lúc làm song song)
```

- Commit nhỏ, tiếng Việt, kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Không `git push`, không merge, không sửa `main`/`phase-2`.
- Không để tiến trình chạy nền (dev server, emulator) sau khi xong.
- Hết lượt dùng giữa chừng (giới hạn API) → khi được gọi lại, đọc `git log` + `docs/luong/BAO_CAO_X.md` của mình để làm tiếp.
