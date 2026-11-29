# Báo cáo luồng L – Khung chủ đề dùng lại, thêm loài bằng JSON + ảnh (giai đoạn 3)

Nhánh `phase-3-L-theme`, tách từ commit hợp đồng `fe593ed` (nhánh `phase-3`). Mục MASTER PROMPT 7 ("Thêm loài chỉ bằng JSON + ảnh, không sửa code" và "Khung dùng lại: chủ đề mới chỉ cần một thư mục dữ liệu").

Tài liệu đi kèm:
- Quyết định: `QUYET_DINH_L.md`
- Hướng dẫn kỹ thuật (để gộp vào `docs/HUONG_DAN_KY_THUAT.md`): `HDKT_L.md`
- Yêu cầu tích hợp cho file không thuộc L: `YEU_CAU_TICH_HOP_L.md`

## 1. Đã làm

### 1.1 Kiểm tra lược đồ chủ đề: `src/core/theme.ts` + `scripts/theme/check-theme.ts`

- `validateTheme(files)` là hàm thuần. Nó trả danh sách `{ level: error | warning | info, where, message }` bằng tiếng Việt, kèm cách sửa. Phạm vi kiểm:
  - `theme.json`: id, vùng, tầng, độ sâu, màu nước/đáy, bản đồ, luật mở khóa, biểu tượng hệ sinh thái
  - `species.json`: enum, trường bắt buộc, vùng/tầng/hệ sinh thái có thật, `dangerNote` khi nguy hiểm, nguồn `https`, ngày kiểm chứng, `CAN_XAC_MINH`, `needsVerification`, trường `"art"`, `SPECIES_MAX`
  - `ecosystems.json`
  - file hình `art/`: đuôi được nhận, trùng, mồ côi, SVG không an toàn hoặc không có viewBox, ảnh hỏng/nặng/không trong suốt/quá lớn, `environment/` của vùng lạ
  - ảnh thật `image-credits.json`: giấy phép qua `normalizeLicense`, tác giả, link, file có trong `public/`
  - câu hỏi (`validateQuestion`, dùng lại bảng lỗi của Trang giáo viên)
  - kiểm tra trước/sau (`validateBank`)
  - nhiệm vụ, tiết học, huy hiệu, thành tựu (đối chiếu luật trong `Achievement.ts`), người duyệt
  - chữ của chủ đề vi/en: khóa bắt buộc, khóa được nhiệm vụ/huy hiệu trỏ tới, tên mảng không trùng engine
  - `C_REGION_IDS` của `firestore.rules`
- `unlockGap()` tính phần còn thiếu của luật mở vùng/tầng (dùng khi tích hợp `Progress.ts`).
- CLI `npx tsx scripts/theme/check-theme.ts [id…|--all] [--quiet]`, đọc đĩa qua `scripts/theme/load.ts`. Mã thoát 1 khi có lỗi.
  - `bien-viet`: **hợp lệ** (0 lỗi, 5 cảnh báo, 1 ghi chú)
  - `mau-chu-de`: **hợp lệ** (0 lỗi, 5 cảnh báo, 1 ghi chú)

### 1.2 Thêm loài chỉ bằng JSON + ảnh: `src/theme/art-file.ts`, `src/art/species/index.ts`

- Registry chọn hình theo thứ tự `art/<id>.ts` → `.svg` → `.webp` → `.png` → hình tạm. Hình vẽ bằng code của 46 loài Biển Việt không đổi.
- **SVG:**
  - Đọc `viewBox` (hoặc `width`/`height`).
  - Làm sạch: bỏ script, `on…`, `foreignObject`, link ngoài.
  - Thêm tiền tố id theo loài để các loài không trùng nhau khi rasterize.
  - Dựng thành một lớp thân, nên uốn lượn được (Rope) với kiểu `fish`/`eel`/`mammal`.
- **PNG/WebP:**
  - Nhúng data URL (`?inline`), đọc kích thước + kênh alpha từ header.
  - Chạy được cả ở thẻ Sổ tay (data URL SVG) lẫn texture cảnh lặn.
- Trường tùy chọn `"art"` trong species.json: `animation`, `lengthUnits`, `spineY`, `cycleHz`, `bendAmp`, `displayLengthPx`, `facing`. `facing: "left"` để lật hình quay trái. Thiếu trường nào thì dùng mặc định theo `behavior`.
- Bộ đọc Node `scripts/theme/node-art.ts` (`findArtFile`/`hasArtFile`/`loadArtNode`) giữ cùng thứ tự, cho các công cụ ngoài Vite (ảnh nhỏ, xem trước, bài kiểm tra trước/sau).

### 1.3 Chủ đề mẫu `src/themes/mau-chu-de/`

- Có 1 vùng, 2 tầng và 3 loài mẫu:
  - A: wander, chỉ có JSON + SVG
  - B: static, JSON + SVG
  - C: JSON + PNG với `"art": { "animation": "fish", "facing": "left" }`
- Mọi trường khoa học để `CAN_XAC_MINH`, kèm `needsVerification: true`.
- Có đủ file engine cần: hệ sinh thái, nhiệm vụ, huy hiệu, thành tựu, tiết học, ngân hàng rỗng, chữ vi + en trong mảng `theme`.
- Build bằng `VITE_THEME=mau-chu-de`.
- `playwright.theme.config.ts` (cổng 4313, build vào `dist/_theme-<id>`) + `tests/e2e/theme.spec.ts` kiểm:
  - màn tiêu đề "3/3", không lỗi JS
  - Sổ tay hiện 3 thẻ với hình từ file (id có tiền tố, PNG đã lật, ảnh giải mã được)
  - cảnh lặn dựng texture đúng kiểu: A, C uốn bằng Rope; B là ảnh tĩnh; phần đục > 25 %
- Với config mặc định, spec này tự bỏ qua.

### 1.4 Màu nước/đáy, bản đồ, luật mở khóa trong `theme.json`

- Kiểu `src/theme/manifest.ts`. Hàm trong `src/theme/index.ts`: `regionWater`, `regionSeabed`, `THEME_WATER`, `regionMapPoint`, `regionUnlock`, `tierUnlock`, `THEME_REGION_IDS`, `THEME_DEFAULT_REGION`. Mọi trường đều tùy chọn và có mặc định.
- `bien-viet/theme.json` chép đúng giá trị đang cứng trong `style-bible.ts` (`REGION_WATER`), `environment/index.ts` (`FALLBACK_COLORS`), `vnmap.ts` (`SPOTS`) và `Progress.ts` (luật mở khóa).
- Môi trường dự phòng (`src/art/environment/index.ts`) đã tô theo màu của chủ đề. Bản đồ, màu nước cảnh lặn và luật mở khóa chờ tích hợp.

### 1.5 Công cụ chạy script với chủ đề khác: `scripts/theme/with-theme.ts`

Script tạo tsconfig tạm trỏ `@theme` sang `src/themes/<id>/`, đặt `VITE_THEME` rồi chạy `tsx`. Đã kiểm: `SPECIES` đọc đúng từ `mau-chu-de`.

### 1.6 Tài liệu

- `HDKT_L.md`
  - A: thêm loài bằng JSON + ảnh (trường bắt buộc/tùy chọn, quy ước hình, `"art"`, ảnh thật + giấy phép, kiểm tra/sinh câu hỏi)
  - B: tạo chủ đề mới (chép khuôn, danh sách file, `theme.json`, chữ, build, e2e, bảng các phần còn phụ thuộc Biển Việt)
- `QUYET_DINH_L.md`: 14 quyết định.
- `YEU_CAU_TICH_HOP_L.md`: 20 mục, có file:dòng và cách sửa.

## 2. Kiểm thử

| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit -p .` | Đạt (kèm `playwright.theme.config.ts` + `theme.spec.ts` kiểm bằng tsconfig tạm, vì file chưa nằm trong `include`) |
| `npx vitest run` | Đạt: 54 file, 692 test. Luồng L thêm 42 test: `src/theme/art-file.test.ts` 19, `src/core/theme.test.ts` 13, `scripts/theme/check-theme.test.ts` 6, `scripts/theme/node-art.test.ts` 4 |
| `npx prettier --check src/core scripts tests` | Đạt |
| `npm run build` (chủ đề mặc định) | Đạt (304 module, precache 101 mục) |
| Build chủ đề mẫu `VITE_THEME=mau-chu-de` | Đạt (bước webServer của `playwright.theme.config.ts`) |
| `npx tsx scripts/theme/check-theme.ts --all` | Đạt: 2 chủ đề, 0 lỗi |
| `PW_PORT=4313 npx playwright test smoke journal compare controls theme` (chủ đề mặc định, desktop + mobile) | Lần chạy chung (18,7 phút): 24 qua, 7 bỏ qua (gồm `theme.spec.ts` 3 × 2 tự bỏ qua với config mặc định), 1 lỗi ở `controls.spec.ts` mobile "chạm vào sinh vật = ngắm nhanh": chờ khóa ngắm quá 15 s, lúc máy đang chạy e2e của 3 nhánh song song. Hình Biển Việt đều là `.ts` nên không đi qua code mới. Chạy lại riêng `controls.spec.ts --project=mobile` (tự build rồi `PW_REUSE=1`, vì lần chạy lại đầu bị hết 240 s chờ webServer khi bước PWA mất 185 s): **3/3 qua** |
| `PW_PORT=4313 npx playwright test -c playwright.theme.config.ts` (chủ đề mẫu, desktop + mobile) | **6/6 qua** (3 test × desktop + mobile, 4,2 phút, gồm cả bước build `VITE_THEME=mau-chu-de`) |

## 3. Chưa làm / giới hạn

- **Các phần cần sửa file không thuộc L** (`YEU_CAU_TICH_HOP_L.md`). Cho tới khi tích hợp, chủ đề mẫu vẫn còn các lỗi sau:
  - **Bản đồ** (`SPOTS`) và **Chế độ lớp học** (vùng mặc định `mien_trung`) báo lỗi JS (mục 1, 4).
  - Tiết học hiện khóa thô `lesson.taskDesc.<id>` (mục 5).
  - Cảnh lặn dùng màu nước miền Trung (mục 2).
  - Luật mở vùng vẫn cứng (mục 3).
  - Tên khoa học `CAN_XAC_MINH` hiện nguyên chữ (mục 16).
  - Còn chữ thương hiệu "Sổ tay Biển Việt" / "Biển Đông cần chúng" (mục 15).
  - Công cụ `make-thumbs`, `build-prepost`, `build-questions`, `validate-data` còn giả định Biển Việt. Riêng `build-questions --write` ghi đè `docs/giao-vien/mau-cau-hoi.csv` khi chạy với chủ đề khác (mục 7–12).
  - `package.json` chưa có lệnh `check:theme` / `e2e:theme` (mục 13).
  - E2E chủ đề mẫu vì thế không đi qua bản đồ / lớp học / tiết học.
- **Hình từ file chỉ có một lớp:** không có vây quẫy, mắt chớp, đèn nhấp nháy riêng. Muốn có những thứ đó vẫn phải vẽ bằng code (`art/<id>.ts`).
- **Ảnh thật** `public/species/` vẫn dùng chung mọi chủ đề (mục 18).
- **Cốt truyện/sự kiện** của luồng J chưa có trong lược đồ validator (mục 19).
- Luật thành tựu chưa khai báo được bằng dữ liệu (mục 20).
- **Không thêm kiến thức khoa học nào:** chủ đề mẫu chỉ có `CAN_XAC_MINH`; `species.json` của bien-viet không đổi.
