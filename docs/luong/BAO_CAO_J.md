# Báo cáo luồng J – Cốt truyện theo chương + sự kiện theo lịch (giai đoạn 3, HS1)

Nhánh `phase-3-J-story` (worktree `D:/lan-sau-p3/J`), tách từ commit hợp đồng `fe593ed`. MASTER PROMPT mục 7: "Cốt truyện theo chương…" + "Sự kiện theo lịch…". Quyết định: `QUYET_DINH_J.md`; nội dung cần xác minh: `NOI_DUNG_J.md`; hướng dẫn kỹ thuật: `HDKT_J.md`; yêu cầu tích hợp: `YEU_CAU_TICH_HOP_J.md`.

## 1. Đã làm

### Lõi thuần (`src/core/`, + 34 unit test)
- **`story.ts`** – kiểu chương / bước / nhân vật / câu thoại (`LocalText`, `status`, `from`); mục tiêu bước = `MissionGoal` (chấm bằng `diveContribution` của nhiệm vụ hằng ngày) + lọc vùng/tầng cho mọi loại + `photo_list` (chụp các loài trong danh sách) + `photo_ecosystem` (chụp N loài của một hệ sinh thái). Không đếm trùng loài (`counted`), gọi lại cùng lượt không cộng (dấu `#<startedAt>`), mỗi lượt xong tối đa một bước/chương, chương đã xong không đổi. `startChapter`, `chapterUnlocked` (theo `requires`), `chapterStatus`, `applyStoryDive`, `claimChapter` (một lần), `earnedTitles`, `goalTarget` (gợi ý vùng/tầng cho "Lặn ngay"), `validateChapters` / `validateCharacters` / `usableChapters` (loài/vùng/tầng/hệ sinh thái có thật, loài sống đúng vùng của bước, đủ loài, id/order không trùng, `requires` có thật, không vòng lặp, nhân vật phải hư cấu).
- **`events.ts`** – lịch "MM-DD" bao gồm hai đầu, lặp mỗi năm, vắt qua năm mới, "02-29" chỉ năm nhuận; khóa `"<id>:<năm>"`; `activeEvents`, `nextStart`, `upcomingEvents`, nhiệm vụ sự kiện (`applyEventDive`, không đếm trùng loài), `claimEvent` (mỗi năm một lần), `unclaimedPastRewards` (tự trả thưởng đợt đã kết thúc), `unseenActive` / `markSeen` (báo một lần mỗi đợt), `parseTodayParam` (giả ngày chỉ khi `?test=1`), `validateEvents`.

### Nội dung (`src/themes/bien-viet/`)
- **Chương 1 "Những mảng san hô trắng"** (điều tra tẩy trắng san hô, 6 bước, toàn bộ ở miền Trung – vùng mở sẵn): khảo sát 3 loài rạn → sao biển gai (nghi phạm) → trai tai tượng (manh mối tảo cộng sinh) → cá vẹt đầu gù tầng 2 ("người làm vườn") → **lặn 2 lượt không chạm san hô** → **nhặt 5 rác**. Thưởng 60 Điểm Xanh + danh hiệu "Thám tử rạn san hô", mở chương 2.
- **Chương 2 "Đồng cỏ dưới nước"** (thảm cỏ biển, 4 bước, cần xong chương 1) – để có chuỗi mở khóa thật.
- **Nhân vật hư cấu** `story/characters.json`: Tiến sĩ Lam (nhà sinh học biển, 👩‍🔬), Ông Tư (ngư dân về hưu, 👴).
- **Sự kiện** `events.json`: Tuần lễ Biển và Hải đảo Việt Nam (06-01 → 06-08, nhiệm vụ nhặt 10 rác, +30) và Ngày Đại dương Thế giới (06-08, chụp 5 loài khác nhau, +25) – ngày 8/6 cả hai cùng bật.
- Chỉ dùng loài/kiến thức có trong `species.json`, `ecosystems.json`; 5 câu khoa học mới (cơ chế tẩy trắng, tảo cộng sinh ở san hô…) ghi `"status": "CAN_XAC_MINH"`, không số liệu; mọi chương/sự kiện `reviewed: false`, `scienceStatus: "CAN_XAC_MINH"`, `sources: []`. Bản tiếng Anh do J viết, cần duyệt.

### Giao diện (`src/ui/story/`, CSS riêng `story.css`, chuỗi `src/data/i18n/{vi,en}/story.json`)
- **Nhật ký thám hiểm** (nút 📜 trên màn tiêu đề): danh sách chương (khóa – có lý do / chưa bắt đầu / đang làm + bước hiện tại + thanh tiến độ / chờ nhận thưởng / hoàn thành), danh hiệu đã nhận, mục "Sự kiện theo mùa" (đang diễn ra + sắp tới), chú thích nhân vật hư cấu.
- **Màn chương:** nhà khoa học (avatar, tên, vai), dòng "nội dung khoa học đang chờ chuyên gia kiểm tra", thanh các bước, bong bóng hội thoại (nhân vật phụ bên phải), "Kết quả bước trước" rồi lời giao bước mới, ô nhiệm vụ (câu nhiệm vụ, thanh + số `có/cần`, chip loài đã/chưa chụp, hệ sinh thái, gợi ý vùng · tầng, lưu ý ≥ 20 giây), nút **Lặn ngay** (đúng vùng/tầng; bị khóa → lý do + "Mở bản đồ"), đọc lại các bước đã xong, khung phần thưởng + **Nhận thưởng** (một lần) + "Sang chương tiếp".
- **Dải sự kiện** dưới hàng Lặn nhanh (chỉ khi có sự kiện; mỗi sự kiện một nút, có tiến độ) → **thẻ sự kiện** (ngày theo ngôn ngữ, giới thiệu, nhiệm vụ + tiến độ + thưởng, Nhận thưởng / Đã nhận / Đã kết thúc).
- **`onDiveEnd`**: cộng tiến độ mọi chương đang làm + nhiệm vụ sự kiện đang bật; toast xong chương / xong bước / tiến độ. **`onAppStart`**: tự trả thưởng đợt sự kiện đã kết thúc, báo sự kiện đang diễn ra một lần mỗi đợt (khi màn tiêu đề đã hiện).
- Nút ≥ 48×48 px, vừa 390×844 và 1366×768, nội dung theo `getLang()` (thiếu `en` → `vi`), mọi chuỗi giao diện qua `t()`.

## 2. Kiểm thử

| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit -p .` | 0 lỗi |
| `npx vitest run` | 52 file, 684 test qua (luồng J thêm 34: `story.test.ts` 19, `events.test.ts` 15 – kể cả kiểm tra dữ liệu thật và test i18n quét khóa `t('…')`) |
| `npx prettier --check src/core scripts tests` | Đạt |
| `npm run build` | Đạt |
| `PW_PORT=4311 npx playwright test tests/e2e/story.spec.ts` | 16/16 qua (8 test × desktop + mobile, 11,8 phút, 1 worker) |
| `PW_PORT=4311 npx playwright test tests/e2e/smoke.spec.ts tests/e2e/progress.spec.ts` | 8/8 qua (desktop + mobile) |

Ghi chú: khi chạy Vitest **cùng lúc** với Playwright (máy quá tải), vài test không thuộc luồng J (`backup.test.ts`, `ui/lesson/qr.test.ts`, `i18n.test.ts`) có lúc quá thời gian; chạy riêng thì 684/684 qua. Test "nhận thưởng chương" của J từng quá 120 giây lúc tải lại trang khi máy bận → đã đánh dấu `test.slow()` và tải lại chờ `domcontentloaded` (commit `4d8050a`).

`story.spec.ts` (8 test × desktop + mobile): mở Nhật ký từ màn tiêu đề, thấy chương 1 + Tiến sĩ Lam, chương 2 khóa, bắt đầu chương (bộ lưu ghi đúng); tiến độ hiển thị đúng khi gieo sẵn bộ lưu (bước 5/6, 1/2, 4 bước đã xong đọc lại được); chip loài + nơi lặn bị khóa; nhận thưởng chương (+60, một lần, tải lại không nhận lại) và sang chương 2; dải sự kiện với `?test=1&today=20270603` (1 nút, không chồng menu, toast báo sự kiện, thẻ sự kiện); 8/6 hai sự kiện + nhận thưởng sự kiện; ngày thường (`today=20270115`) không có dải; tiếng Anh `?lang=en`. Mọi test kiểm tra không có lỗi trang/console.

## 3. Chưa làm / giới hạn

- Chưa có người duyệt nội dung khoa học và bản tiếng Anh (xem `NOI_DUNG_J.md`).
- Dòng lý do khóa vùng ("Ghi nhận 6 loài…") và nút ← vẫn là chuỗi viết cứng tiếng Việt của file khác (luồng K – `YEU_CAU_TICH_HOP_J.md`).
- Chưa thêm kiểm tra cốt truyện vào `npm run validate:data` / `check:theme` (file của agent chính / luồng L – đề xuất trong yêu cầu tích hợp); hiện Vitest kiểm dữ liệu thật.
- Chỉ 2 chương; chương 2 không có chương sau ("sẽ sớm ra mắt").

## 4. Cách thử (5 phút)

1. `npm run build && npx vite preview` → mở `/lan-sau-bien-viet/` → **📜 Nhật ký thám hiểm** → "Bắt đầu chương" ở Chương 1 → đọc thoại, thấy nhiệm vụ 0/3 → **Lặn ngay** (miền Trung tầng 1) → chụp 3 loài → nổi lên: toast "Xong bước…"; mở lại Nhật ký thấy bước 2.
2. Sự kiện: `/lan-sau-bien-viet/?test=1&today=20270603` → dải "Tuần lễ Biển và Hải đảo Việt Nam" dưới menu → bấm xem thẻ; `today=20270608` → 2 sự kiện; `today=20270115` → không có dải.
3. Tiếng Anh: thêm `?lang=en`.
