# Báo cáo – Luồng A (Lõi)

Nhánh `phase-1-A-core`, tách từ commit hợp đồng `fe9afc3`. Chỉ sửa file thuộc luồng A.

## Đã làm

### 5.1 Mã sao lưu tiến trình
- `src/core/backup.ts`: `crc32` (IEEE) + `crc32Hex`, `bytesToBase64url`/`base64urlToBytes` (bảng mã tự viết), `utf8ToBase64url`/`base64urlToUtf8` (TextEncoder/TextDecoder `fatal`), `encodeBackup(data, { stripPhotos })` → `LSBV2.<payload>.<crc32 8 hex>`, `decodeBackup(code)` (bỏ khoảng trắng/xuống dòng, kiểm tra tiền tố, phiên bản, checksum, JSON, phiên bản bên trong, `migrate`; mọi lỗi trả `{ ok:false, error }`, không ném), `withoutPhotos`, `summarize`, `backupFileName`.
- `src/core/save.ts`: giữ nguyên (đã đúng); bổ sung 10 test migrate (dữ liệu lỗi/sai kiểu, idempotent, không sửa đầu vào, đọc đúng chuỗi JSON trong `lan-sau-save-v1`, nhiệm vụ/chuỗi ngày hỏng, `greenTotal ≥ green`, bản mới hơn).
- Màn `openBackup(ctx)` (`src/ui/progress/backup.ts`): giải thích quyền riêng tư; "Tạo mã sao lưu" (mã bỏ ảnh) + "📋 Sao chép mã" (clipboard, dự phòng `execCommand('copy')`) + "⬇️ Tải file .txt (giữ cả ảnh)"; "Khôi phục": dán mã hoặc chọn file .txt → lỗi dễ hiểu theo loại (không ghi đè) hoặc tóm tắt + so với tiến trình hiện có → xác nhận 2 bước → `Save.replace` → toast → màn tiêu đề.

### 5.3 Mục tiêu dài hạn
- `src/core/missions.ts`: `generateDaily` (seed ngày + `pickDistinct`, không trùng loại mục tiêu), `ensureDaily`, `diveContribution`, `applyDive`, `claimReward`, `claimAll`, `MIN_DIVE_SECONDS = 20`.
- `src/core/streak.ts`: `recordPlay`, `currentStreak`, `playedToday`.
- `src/core/badges.ts`: `toSpeciesLite`, `groupMembers`, `ruleProgress`, `isEarned`, `newlyEarned`.
- `src/core/shop.ts`: `nextCost`, `maxLevel`, `buy`, `gearBonus` (chữ ký giữ nguyên), `ownedReefPieces`. `src/core/reef.ts`: `reefStage`.
- Dữ liệu: `src/data/missions.json` (14 nhiệm vụ, đủ 6 loại mục tiêu), `src/data/badges.json` (20 huy hiệu), `src/data/shop.json` (3 thiết bị phụ + 7 đồ trang trí, 6 giai đoạn rạn), `src/data/i18n/vi/progress.json` (mọi chữ của mảng).
- Giao diện `src/ui/progress/`: `openGoals(ctx, tab)` 4 tab – **Nhiệm vụ hôm nay** (3 nhiệm vụ, thanh tiến độ, thưởng, trạng thái; 🔥 chuỗi hiện tại/kỷ lục; "Tin đồn hôm nay" không lộ tên loài chưa ghi nhận), **Huy hiệu** (lưới, khóa/mở, tiến độ, ngày đạt), **Cửa hàng Xanh** (số Điểm Xanh, cấp, giá, nút mua vô hiệu khi không đủ + "Cần thêm N"), **Rạn san hô của tôi** (SVG vẽ bằng mã lớn dần theo giai đoạn + đồ đã mua, thanh tới mốc kế); `titlePanel(ctx)` (thẻ nổi góc phải trên màn ≥ 1000 px, một hàng gọn trên màn hẹp); `onAppStart` (sinh nhiệm vụ hôm nay, trao huy hiệu người chơi cũ đủ điều kiện); `onDiveEnd` (nhiệm vụ → tự cộng thưởng vào `green` + `greenTotal` + toast, `recordPlay`, huy hiệu mới + toast). CSS riêng `progress.css`.

## Kiểm thử

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | qua |
| `npm test` | **8 file, 121 test** qua (luồng A: `backup` 23, `save` 15 (10 mới), `missions` 20, `streak` 14, `badges` 11, `shop` 17 = 100 test; còn lại `core-base` 18 + `i18n` 3 là test chung có sẵn) |
| `npm run build` | qua |
| `PW_PORT=4181 npx playwright test tests/e2e/progress.spec.ts` | **6/6** qua (3 test × desktop 1366×768 + mobile 390×844). Lần chạy cuối trên commit đã định dạng: desktop 3/3; mobile có 1 lần trình duyệt Edge treo lúc khởi động game (không hiện màn tiêu đề trong 60 giây, đóng context cũng quá hạn – máy đang tải nặng, cả lượt chạy mất 9,5 phút); chạy lại `--project=mobile` → 3/3 qua. Lần chạy trước đó 6/6 qua ngay. |

Test bắt buộc theo đề:
- Xuất mã rồi nhập lại → giống hệt (có ảnh và bỏ ảnh); sửa 1 ký tự bất kỳ ở payload/checksum (thử mọi vị trí, 2 kiểu thay) → bị từ chối; mã `LSBV1` + JSON v1 → migrate đúng; tiếng Việt có dấu + emoji (kể cả ký tự ngoài BMP) đi qua; migrate từ định dạng lưu hiện tại.
- `generateDaily` cùng ngày cùng nhiệm vụ (120 ngày, đảo thứ tự file), khác ngày khác nhiệm vụ (60 ngày), không trùng loại mục tiêu (365 ngày); `applyDive` cộng đúng từng loại; streak qua nửa đêm, lỡ một ngày, qua tháng, qua năm mới, năm nhuận; cửa hàng không đủ điểm không mua (state không đổi), đủ cấp thì từ chối; `gearBonus` cộng dồn; `newlyEarned` không trả huy hiệu đã có; mọi JSON hợp lệ (id duy nhất, `titleKey/nameKey/descKey` có trong i18n bằng `hasKey`, giá tăng dần, món rẻ nhất 50–70, mốc rạn tăng dần).
- E2E: mở game → "🎯 Mục tiêu" → 3 nhiệm vụ + mọi nút ≥ 48×48 + 4 tab; Cài đặt → Sao lưu/Khôi phục → tạo mã → đổi tiến trình (mua đồ) → dán mã hỏng/ngẫu nhiên/rỗng → báo lỗi, bộ lưu không đổi → dán mã đúng (có xuống dòng thừa) → tóm tắt → xác nhận 2 bước → khôi phục đúng; tải file .txt (giữ ảnh) → khôi phục từ file.

## Chưa làm / giới hạn
- Áp dụng hiệu ứng thiết bị phụ khi lặn: thuộc luồng B (`DiveScene`), xem `YEU_CAU_TICH_HOP_A.md` mục 3.
- Màn tiêu đề trên điện thoại dọc tràn khỏi màn hình từ trước (menu 11 nút một cột) → khối nhiệm vụ trên màn tiêu đề chưa thấy được trên 390×844 cho tới khi App/ui.css sửa (yêu cầu tích hợp mục 1). Màn Mục tiêu vẫn vào được bằng nút "🎯 Mục tiêu".
- Mã sao lưu không nén (đúng định dạng đề bài); mã ngắn ~1,8 KB với người chơi vài loài, lớn hơn khi nhật ký đo lường dài.
- Tiếng Anh (`en/progress.json`) chưa có (giai đoạn 3).

## Cách tự kiểm tra
1. `npm ci && npm run typecheck && npm test && npm run build`.
2. `PW_PORT=4181 npx playwright test tests/e2e/progress.spec.ts` (cần Edge; đổi `PW_CHANNEL=chrome` nếu không có).
3. Chơi tay: `npm run dev` → màn tiêu đề (thẻ "Nhiệm vụ hôm nay" góc phải trên) → "🎯 Mục tiêu" xem 4 tab → lặn một lượt, nhặt rác → nổi lên: toast hoàn thành nhiệm vụ/huy hiệu, chuỗi ngày 🔥 1 → Cửa hàng Xanh mua "San hô nhánh" → tab Rạn thấy món mới → Cài đặt → "Sao lưu / Khôi phục" → tạo mã, sửa một ký tự rồi "Kiểm tra mã" (báo lỗi), dán lại mã đúng → khôi phục.
4. Chế độ `?test=1` (bộ lưu riêng "đã có tất cả"): mở game thấy toast "Bạn có N huy hiệu mới", tab Huy hiệu mở gần hết.
