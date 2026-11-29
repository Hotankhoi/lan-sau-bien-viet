# Hướng dẫn kỹ thuật – Lớp và tin cậy (luồng I, giai đoạn 2)

Phần này để chép vào `docs/HUONG_DAN_KY_THUAT.md`. Mọi chữ hiển thị nằm trong `src/data/i18n/vi/class.json`, `trust.json`, `lesson.json` (gọi qua `t('class.…')`, `t('trust.…')`, `t('lesson.…')`); số giới hạn lấy từ hằng số trong `src/core/types.ts`.

## 1. Cấu trúc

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

## 2. Luồng dữ liệu

- **Vào lớp**: mã (`normalizeJoinCode`) + biệt danh (`checkNickname`) → `ensureStudent()` → `joinClass()` → `Save.data.classLink = newClassLink(view, nick, uid, now, save)` với `syncedGreen = greenTotal`, `syncedTrash = stats.trashTotal` (chỉ điểm kiếm SAU khi vào lớp mới cộng cho lớp) → `syncSoon()`.
- **Đồng bộ** (`state.ts`): `computeSync(save, link)` → `backend.syncProgress(classId, p)` → thành công mới `applySynced` (cộng phần đã gửi vào `synced*`). Phần vượt `MAX_GREEN_PER_SYNC` / `MAX_TRASH_PER_SYNC` gửi ở lần sau. Lỗi → im lặng. Gọi từ `onAppStart`, `onDiveEnd`, `homeworkSummary`, và trước khi "Lớp của em" đọc lớp (`syncIdle`).
- **Đổi máy**: `linkStatus(link, backend.studentUid())` = `'stale'` → hub mời vào lại.
- **Loài bí ẩn**: tiết học xong nhiệm vụ → `Save.data.mystery` (`unlockMystery`); lượt lặn thường có ảnh trúng loài đó → `markMysteryFound` (trong `onDiveEnd`).
- **Thách đấu**: `?challenge=<loài>&stars=<n>` → `startChallenge` (xóa tham số) → nhận → `sessionStorage` + nghe `bus.on('photo')` → `challengeMet`.
- **Bài về nhà**: `?mode=homework&join=&quiz=` → `startHomework` (xóa tham số) → vào lớp nếu cần → `getQuiz` → lặn `HOMEWORK_MINUTES` phút (`homeworkPlace`) → `homeworkSummary` (App gọi khi `isHomeworkActive()`) → `playQuiz({ kind: 'homework', newSpecies })` → `submitResult`.

## 3. Cách sửa thường gặp

- **Đổi tiêu chí chứng nhận**: `CERT_MIN_SPECIES` trong `src/core/class/certificate.ts` (test `misc.test.ts` chốt giá trị 15 – sửa test cùng lúc; e2e `class.spec.ts` kiểm "3/15").
- **Thêm/sửa lời cổ vũ**: danh sách id là `CHEER_IDS` trong `src/core/types.ts` (hợp đồng chung – agent chính sửa, kèm rules của G); chữ ở `class.json` → `cheer.<id>`; nhớ thêm nhánh `case` trong `cheerLabel` (`hub.ts`) để test i18n bắt khóa thiếu.
- **Sửa nội dung trang Quyền riêng tư / thư phụ huynh**: chỉ sửa `src/data/i18n/vi/trust.json` (và `docs/giao-vien/thu-phu-huynh.md` cho khớp). Thêm mục mới → thêm `t('trust.…')` trong `privacy.ts` / `parents.ts`.
- **Thời gian bài về nhà**: `HOMEWORK_MINUTES` (`src/core/types.ts`) – chữ trong game tự đổi theo hằng số.

## 4. Kiểm thử

- Unit: `npx vitest run src/core/class` (sync, tiến độ/mốc/bảng xếp hạng, chứng nhận, thách đấu, bài về nhà, loài bí ẩn, URL).
- E2E (bản giả máy chủ `?test=1&backend=fake`, dữ liệu "máy chủ" ghi sẵn vào `localStorage['lan-sau-fake-backend-v1']`):
  `PW_PORT=4194 npx playwright test tests/e2e/class.spec.ts tests/e2e/trust.spec.ts`
- Thử tay: `npm run dev`, mở `/?test=1&backend=fake`. Tạo lớp bằng Trang giáo viên (luồng H) ở một thẻ, vào lớp bằng mã ở thẻ khác cùng trình duyệt (danh tính giả riêng từng thẻ trong `sessionStorage`).
