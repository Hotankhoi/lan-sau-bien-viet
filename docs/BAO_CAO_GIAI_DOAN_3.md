# Báo cáo giai đoạn 3 – Lặn Sâu: Sổ tay Biển Việt

Nhánh `phase-3` (tách từ `phase-2`). **Đã gộp vào `main` trên máy (mục 10.5), chưa push, chưa deploy.** Phạm vi theo đề bài mục 7:

- HS1: cốt truyện theo chương và sự kiện theo lịch.
- TR5: tiếng Anh và khung dùng lại.
- Thêm loài chỉ bằng JSON + ảnh.

TR1 (định giá) **không làm**, vì nhóm chưa đưa bảng giá.

## 1. Bảng 19 mã sau giai đoạn 3

Đầy đủ (kèm các cột trước) ở `docs/KHAO_SAT_BAN_DAU.md` mục 3. **Xong trong giai đoạn này: HS1, TR5 (phần code).**

| Mã | Sau GĐ 3 (28/11/2026) |
|---|---|
| **HS1** | **Xong** – cốt truyện 2 chương trong JSON (chương 1 điều tra tẩy trắng san hô, chương 2 đồng cỏ biển), 2 nhân vật hư cấu, chuỗi nhiệm vụ, mở khóa chương, thưởng Điểm Xanh + danh hiệu. Sự kiện theo lịch: Tuần lễ Biển và Hải đảo Việt Nam 1–8/6, Ngày Đại dương Thế giới 8/6. Nội dung `CAN_XAC_MINH` |
| HS2 | Như GĐ 2 |
| HS3 | Như GĐ 2 + Sổ tay, thẻ loài có bản tiếng Anh |
| HS4 | Như GĐ 2 (vẫn chờ dự án Firebase thật) |
| HS5 | Như GĐ 2 |
| HS6 | Như GĐ 2. Dữ liệu lưu lên v4 (migrate có test, mã sao lưu `LSBV1–3.` cũ vẫn nhập được) |
| HS7 | Như GĐ 2 |
| GV1 | Như GĐ 2 (câu hỏi chỉ có tiếng Việt) |
| GV2–GV7 | Như GĐ 2 |
| TR1 | Như GĐ 2 – **chưa định giá**, chờ bảng giá của nhóm. Trang "Các gói": "Ngân hàng câu hỏi", "Giao diện tiếng Anh" chuyển từ "Dự kiến" sang "Đã có" |
| TR2 | Như GĐ 2 |
| TR3 | Như GĐ 2 (rules dùng danh sách vùng của chủ đề) |
| TR4 | Như GĐ 2, thêm: chương/sự kiện/bản dịch đánh dấu chờ duyệt |
| **TR5** | **Xong phần code** – xem chi tiết dưới bảng |

Chi tiết TR5:

- **Tiếng Anh:** 21 mảng chữ engine, khoảng 1.550 chuỗi.
  - Thêm chữ của chủ đề: loài, hệ sinh thái, vùng, thành tựu.
  - Nút đổi ngôn ngữ; số và ngày hiển thị theo ngôn ngữ.
- **Khung dùng lại:** nội dung tách khỏi engine, thêm loài bằng JSON + ảnh.
  - Có lệnh kiểm tra `check:theme`.
  - Chủ đề mẫu chạy được.
- **Còn lại:** người duyệt bản dịch; câu hỏi chưa dịch.

## 2. Đã làm gì (theo mục của đề bài)

### HS1 – Cốt truyện theo chương

- **Nơi chứa:** mỗi chương là một file `src/themes/bien-viet/story/chapters/<chương>.json`. File chương gồm:
  - nhân vật dẫn chuyện;
  - các bước, mỗi bước gồm lời thoại + một nhiệm vụ khi lặn;
  - phần thưởng: Điểm Xanh, danh hiệu;
  - `requires` – chương nào xong thì mở chương này;
  - `reviewed`, `scienceStatus`, `sources`.
- **Chương 1 – "Những mảng san hô trắng":** điều tra tẩy trắng san hô cùng Tiến sĩ Lam (nhà sinh học biển) và ông Tư (ngư dân về hưu). Cả hai đều là **nhân vật hư cấu**, có dòng ghi chú trên màn. Gồm 6 bước:
  - khảo sát rạn (chụp 3 loài);
  - "nghi phạm" sao biển gai;
  - manh mối từ trai tai tượng (tảo cộng sinh);
  - "người làm vườn" cá vẹt đầu gù ở tầng 2;
  - lặn 2 lượt không chạm san hô;
  - nhặt 5 món rác.
- **Chương 2 – "Đồng cỏ dưới nước":** 4 bước (cá ngựa đen ở Bắc Bộ, cư dân thảm cỏ biển, rùa xanh, ảnh 2★ ở miền Nam), mở khi xong chương 1.
- **Màn 📜 Nhật ký thám hiểm:** danh sách chương (khóa/đang làm/xong), hội thoại, tiến độ bước, nút "Lặn ngay" tới đúng vùng/tầng của nhiệm vụ, nhận thưởng một lần.
- **Tiến độ:** cộng sau mỗi lượt lặn, mỗi loài chỉ tính một lần.
- **Thêm chương:** chỉ cần thêm file JSON (hướng dẫn kỹ thuật mục 10).
- **Kiểm tra dữ liệu:** chương hỏng bị bỏ qua khi chạy. `npm run check:theme` và `validate:data` báo lỗi: loài/vùng/nhân vật không có, `requires` vòng lặp, nhân vật không hư cấu…

File chính: `src/core/story.ts` (+ test), `src/ui/story/`, `src/themes/bien-viet/story/`.

### HS1 – Sự kiện theo lịch

- **Nơi chứa:** `src/themes/bien-viet/events.json`, khoảng ngày dạng `"MM-DD"` (chạy được qua năm mới).
- **Hai sự kiện đầu:**
  - Tuần lễ Biển và Hải đảo Việt Nam (06-01 → 06-08): nhặt 10 món rác, +30 Điểm Xanh.
  - Ngày Đại dương Thế giới (06-08): chụp 5 loài khác nhau trong ngày, +25 Điểm Xanh.
- **Hiển thị:** dải sự kiện dưới menu trên màn tiêu đề (không che menu), thẻ sự kiện, thông báo lần đầu thấy.
- **Thưởng:** mỗi năm nhận một lần (khóa lưu `<id>:<năm>`). Nhiệm vụ xong mà quên nhận thì nhận sau được.
- **Thử trước ngày:** `?test=1&today=YYYYMMDD`, chỉ có tác dụng ở chế độ kiểm thử.

File chính: `src/core/events.ts` (+ test), `src/ui/story/event.ts`.

### TR5 – Tiếng Anh

**Chữ viết cứng → i18n:**

- Chuyển 215 chuỗi tiếng Việt viết cứng sang i18n. Chúng nằm ở tổng kết lượt lặn, tạm dừng, bản đồ, nâng cấp, Chế độ lớp học, bảng IUCN/độ hiếm/nguy hiểm, tên rác, công cụ kiểm thử…
- Chữ mới vào 6 mảng chữ mới: `app`, `meta`, `classroom`, `tools`, `info`, `gear`.
- Test quét mã nguồn để chặn chuỗi viết cứng quay lại.

**Bản dịch:**

- Có bản `en` cho cả 21 mảng chữ engine và chữ của chủ đề (tên + mô tả 46 loài, hệ sinh thái, vùng, tầng, thành tựu).
- Bản dịch do AI viết sát bản Việt, đánh dấu cần duyệt (`docs/BAN_DICH_CAN_DUYET.md`).
- Trong bảng thuật ngữ: Tầng = "Zone", Sổ tay = "Field Journal", Sách Đỏ = "Vietnam Red Data Book".

**Đổi ngôn ngữ:**

- Có hai chỗ đổi: nút **🌐 VI / EN** dưới logo và **Cài đặt → Ngôn ngữ (Language)**. Cũng dùng được `?lang=en`.
- Ngôn ngữ chỉ đọc một lần lúc mở trang, nên đổi ngôn ngữ = lưu lựa chọn + tải lại trang.
- Tiến trình chơi không đổi. Lựa chọn ngôn ngữ không nằm trong bộ lưu.
- Theo ngôn ngữ: `<html lang>`, tiêu đề tab, số và ngày.

File chính: `src/core/i18n.ts`, `src/core/lang.ts`, `src/data/i18n/en/`, `src/themes/bien-viet/i18n/en/`.

### TR5 – Khung dùng lại

- **Nơi chứa nội dung:** toàn bộ nội dung chủ đề nằm ở `src/themes/bien-viet/`:
  - các file JSON: loài, hệ sinh thái, câu hỏi, nhiệm vụ, huy hiệu, thành tựu, bài kiểm tra trước/sau, cốt truyện, sự kiện;
  - hình vẽ loài và môi trường;
  - chữ của chủ đề;
  - `theme.json`: vùng, tầng, màu nước, vị trí trên bản đồ, điều kiện mở khóa, vùng mặc định.
- **Cách engine đọc:** qua bí danh `@theme`. Đổi chủ đề khi build bằng `VITE_THEME=<id>`.
- **Chủ đề mẫu `src/themes/mau-chu-de/`:** 1 vùng, 3 loài mẫu (2 hình SVG, 1 hình PNG). Chạy được: màn tiêu đề, Sổ tay, bản đồ, Chế độ lớp học, cảnh lặn (`npm run e2e:theme`).
- **Lệnh `npm run check:theme`** kiểm: lược đồ, loài, hình, giấy phép ảnh, câu hỏi, chữ vi/en, cốt truyện, sự kiện, vùng trong `firestore.rules`.

File chính: `theme.config.ts`, `src/theme/`, `src/core/theme.ts`, `scripts/theme/`.

### Thêm loài chỉ bằng JSON + ảnh

Không cần sửa code. Các bước:

1. Thêm một mục vào `species.json`.
2. Đặt `art/<id>.svg`, `.png` hoặc `.webp` vào thư mục `art/`.
3. Tùy chọn: thêm trường `"art"` (dài bao nhiêu, cách bơi).
4. Chạy `npm run check:theme`.

Cảnh lặn dựng hình từ file: SVG có thể uốn thân, PNG là hình cứng. Hướng dẫn: `docs/HUONG_DAN_KY_THUAT.md` mục 12.

### Chỗ nối khi gộp (agent chính)

**Đọc từ `theme.json` thay vì viết cứng theo 4 vùng Biển Việt:**

- vị trí điểm lặn trên bản đồ;
- luật mở vùng/tầng (số loài, cấp nâng cấp);
- màu nước;
- vùng mặc định (bản đồ, Chế độ lớp học, bài về nhà, tạo đề, hướng dẫn lượt đầu);
- danh sách vùng trong câu hỏi và bài kiểm tra.

Trước đó chủ đề mẫu báo lỗi JS ở màn Bản đồ và Chế độ lớp học.

**Sửa khác:**

- Tên khoa học `CAN_XAC_MINH` hiện "Đang cập nhật" ở mọi thẻ.
- Test câu an toàn đọc `classroom.json`.
- Tên vùng/tầng tiếng Anh trong chương được thống nhất với giao diện.
- `check:theme` và `validate:data` kiểm cốt truyện + sự kiện.
- Công cụ `art:thumbs`, `art:preview`, `env-preview` đọc theo chủ đề.
- Ghi chú các luồng được gộp vào hướng dẫn kỹ thuật (mục 10–12), quyết định kỹ thuật, nội dung cần xác minh, bản dịch cần duyệt.

## 3. Chưa làm / làm khác đề bài

- **Ngân hàng câu hỏi (278 câu), bài kiểm tra trước/sau, câu hỏi Chế độ lớp học: chỉ tiếng Việt.** Ở chế độ tiếng Anh các câu này vẫn hiện tiếng Việt.
  - Lý do: câu đang chờ giáo viên duyệt bản Việt; dịch trước thì sẽ phải dịch lại.
  - Cơ chế đề xuất: `@theme/i18n/en/questions.json` phủ theo id câu, giống `localizeList`.
- **Còn tiếng Việt khi chọn tiếng Anh:**
  - tiêu đề cột CSV kết quả giáo viên tải về (giữ như file cũ cho Excel);
  - thông báo lỗi kiểm dữ liệu của máy chủ lớp học (chỉ hiện khi dữ liệu sai);
  - tên nguồn "Sách Đỏ Việt Nam" (đúng tên ấn phẩm).
- **Tên game / thương hiệu** ("Sổ tay Biển Việt", "Biển Đông cần chúng") vẫn nằm trong chữ engine và manifest PWA. Chủ đề khác phải sửa tay (`HUONG_DAN_KY_THUAT.md` mục 12, B6).
- **Phần chủ đề mới chưa tự khai báo được:**
  - luật thành tựu (`Achievement.ts`) vẫn theo id;
  - ảnh thật `public/species/` dùng chung mọi chủ đề;
  - `firestore.rules` → `C_REGION_IDS` phải sửa tay và deploy lại rules.
- **Hình loài từ file chỉ có một lớp:** không có vây quẫy hay mắt chớp riêng. Muốn có thì vẫn vẽ bằng mã (`art/<id>.ts`).
- **Chỉ có 2 chương.** Chương 2 kết bằng "sẽ sớm ra mắt".
- **Chữ tiếng Anh chưa hỗ trợ số nhiều.** Câu được viết để tránh lỗi số ít/nhiều.
- **Đổi một câu chữ:** dòng khóa vùng "Ghi nhận 14 loài để mở" giờ đọc "Ghi nhận 14 loài **bất kỳ** để mở", vì dùng một câu chung cho mọi vùng.

## 4. Kiểm thử (checklist mục 8)

Chạy trên nhánh `phase-3`, sau khi gộp đủ 4 luồng và sửa chỗ nối.

| Mục checklist | Kết quả | Bằng chứng |
|---|---|---|
| Build production, không lỗi TypeScript | ✅ | `npm run typecheck` 0 lỗi. `npm run build` thành công, PWA cache trước 101 mục ≈ 3,2 MB |
| Toàn bộ unit test Vitest | ✅ **795/795** (58 file) | `npm test` (GĐ 2: 642) |
| Playwright 1366×768 và 390×844 | ✅ **113 qua, 0 lỗi** (19 bỏ qua có chủ đích: chụp ảnh chỉ chạy khi `SCREENS=1`, đo FPS khi `PERF=1`, bài chủ đề mẫu chạy riêng bằng `e2e:theme`, bài chỉ dành cho điện thoại) – 29,5 phút | `npm run e2e` – mọi file spec × 2 khung màn hình. Sau lần sửa giao diện cuối (ô Điểm Xanh trên điện thoại, chú thích thẻ sự kiện) chạy lại `story.spec` + ảnh: 18/18 |
| Playwright chủ đề mẫu | ✅ **8/8** | `npm run e2e:theme` (build `VITE_THEME=mau-chu-de` riêng) |
| Kiểm tra chủ đề | ✅ 0 lỗi | `npm run check:theme -- --all` (bien-viet, mau-chu-de) + `npm run validate:data` |
| Test migrate dữ liệu lưu cũ | ✅ | `save.test.ts` khối "migrate – v3 → v4", `backup.test.ts` (mã `LSBV3.` cũ nhập được vào v4). E2E `progress.spec`: bộ lưu v1 → v4 khi mở game |
| Security Rules trên emulator | ✅ **92/92** | `npm run test:rules` (rules giờ dùng danh sách vùng của chủ đề) |
| Toàn luồng lớp học trên Firebase Emulator | ✅ **2/2** | `npm run e2e:emu` (giáo viên tạo lớp + đề → học sinh vào lớp, làm bài → kết quả + CSV → xóa lớp) |
| Chạy đúng dưới `/lan-sau-bien-viet/` | ✅ | Mọi e2e chạy trên `vite preview` cùng `base` |
| Không có chuỗi giao diện viết cứng | ✅ | `i18n.test.ts` quét mọi file giao diện. Đủ khóa `en` cho mọi khóa `vi`, cùng tham số `{x}` |
| Không bịa dữ liệu khoa học | ✅ | `species.json` không đổi. Câu chưa có nguồn trong chương/sự kiện để `CAN_XAC_MINH` (`NOI_DUNG_CAN_XAC_MINH.md`). Mọi chương/sự kiện `reviewed: false`. Bản dịch đánh dấu cần duyệt |
| Không thu dữ liệu định danh, không chat, không bên thứ ba | ✅ | Ngôn ngữ chỉ lưu trên máy (`lan-sau-lang-v1`). Không thêm dịch vụ mạng nào |
| Ảnh thật đúng giấy phép | ✅ | Không thêm ảnh thật. Hình chủ đề mẫu do AI vẽ đơn giản. `check:theme` báo lỗi khi ảnh thiếu giấy phép |
| Cập nhật `docs/KHAI_BAO_AI.md`, bảng 19 mã | ✅ | Mục "Giai đoạn 3"; `KHAO_SAT_BAN_DAU.md` cột "Sau GĐ 3" |

**Kiểm tra lặp lại được:**

```bash
npm run check && npm run build && npm run e2e && npm run e2e:theme && npm run test:rules
```

## 5. Ảnh chụp màn hình

Thư mục `docs/anh-giai-doan-3/`. Mỗi ảnh có hai bản: `desktop-…` (1366×768) và `mobile-…` (390×844).

| Ảnh | Màn |
|---|---|
| `01-tieu-de-su-kien` | Màn tiêu đề có dải sự kiện (giả ngày 3/6/2027 – Tuần lễ Biển và Hải đảo Việt Nam), nút 🌐 VI/EN |
| `02-the-su-kien` | Thẻ sự kiện: giới thiệu, nhiệm vụ nhặt rác 0/10, phần thưởng, nhãn "đang chờ chuyên gia" |
| `03-nhat-ky-danh-sach-chuong` | 📜 Nhật ký thám hiểm: chương 1 mở, chương 2 khóa, ghi chú nhân vật hư cấu |
| `04-chuong-1-nha-khoa-hoc` | Màn chương 1: Tiến sĩ Lam, hội thoại, nhiệm vụ đang làm, nút Lặn ngay |
| `05-en-tieu-de` | Màn tiêu đề tiếng Anh (8/6: cả hai sự kiện) |
| `06-en-cai-dat-ngon-ngu` | Cài đặt tiếng Anh, hàng "Ngôn ngữ (Language)" |
| `07-en-chuong-1` | Chương 1 bằng tiếng Anh |
| `08-en-ban-do` | Bản đồ tiếng Anh |
| `09-en-so-tay` | Sổ tay (Field Journal) tiếng Anh |
| `10-chu-de-mau-tieu-de` | Chủ đề mẫu (build `VITE_THEME=mau-chu-de`): màn tiêu đề |
| `11-chu-de-mau-so-tay` | Chủ đề mẫu: Sổ tay 3 loài, hình lấy từ file SVG/PNG |
| `12-chu-de-mau-ban-do` | Chủ đề mẫu: bản đồ một vùng, vị trí đọc từ `theme.json` |

Chụp lại:

- `SCREENS=1 npx playwright test tests/e2e/screens3.spec.ts`
- `SCREENS=1 npx playwright test -c playwright.theme.config.ts tests/e2e/theme-screens.spec.ts`

## 6. Cách thử nghiệm (5 phút)

Chạy trên máy (chưa deploy):

```bash
git checkout phase-3
npm install
npm run build
npx vite preview --port 4173
```

| Phút | Thử gì | Đúng là |
|---|---|---|
| 0–1 | Mở `http://127.0.0.1:4173/lan-sau-bien-viet/` bằng trình duyệt có tiến trình cũ | Tiến trình còn nguyên. Màn tiêu đề có nút **📜 Nhật ký thám hiểm** và **🌐 VI / EN** |
| 1–2 | 📜 Nhật ký → chương 1 → **Bắt đầu** → **Lặn ngay**, chụp 3 loài khác nhau ở rạn san hô miền Trung (tầng 1), nổi lên | Tiến độ bước 1 tăng. Xong bước thì sang bước sau, có lời thoại mới |
| 2–3 | Mở `…/?test=1&today=20270603` (chế độ kiểm thử – bộ lưu riêng, không đụng tiến trình thật) | Dải "Tuần lễ Biển và Hải đảo Việt Nam" dưới menu. Bấm vào: thẻ sự kiện + nhiệm vụ. Đổi `today=20270608`: thêm Ngày Đại dương Thế giới |
| 3–4 | Bấm **EN** dưới logo | Trang tải lại bằng tiếng Anh: menu, bản đồ, Sổ tay, thẻ loài, Nhật ký, Cài đặt. Bấm **VI** để về tiếng Việt |
| 4–5 | (Người làm kỹ thuật) `npm run check:theme -- --all`, rồi `npm run e2e:theme` | 0 lỗi; chủ đề mẫu 3 loài chạy được |

## 7. Việc nhóm phải tự làm

1. **Duyệt nội dung cốt truyện và sự kiện:**
   - 2 chương, 2 sự kiện (`reviewed: false`).
   - Ưu tiên 5 câu `CAN_XAC_MINH` trong `docs/NOI_DUNG_CAN_XAC_MINH.md` (luồng J): tảo cộng sinh và màu san hô, tẩy trắng khi nước nóng lên bất thường, san hô tẩy trắng chưa chết ngay, nguyên nhân tẩy trắng, cỏ biển hấp thụ CO₂. Đọc lại cả các câu suy ra từ dữ liệu loài (mục 2 của phần đó).
   - Xác nhận tên gọi chính thức và ngày của hai sự kiện.
   - Duyệt xong thì đặt `"reviewed": true` và ghi `sources`.
2. **Duyệt bản dịch tiếng Anh** (`docs/BAN_DICH_CAN_DUYET.md`):
   - ưu tiên tên loài tiếng Anh, IUCN, Sách Đỏ, lưu ý nguy hiểm, bảo tồn;
   - trang Quyền riêng tư và thư phụ huynh;
   - bảng thuật ngữ mục 5 của file đó.
3. **Duyệt bản tiếng Anh của ngân hàng câu hỏi** (đã sinh sau giai đoạn 3, mục 10): đọc cùng lúc với bản Việt; sửa bản Việt thì chạy lại `npm run questions:en -- --write`.
4. **TR1 – trang "Các gói":** nếu muốn có giá, gửi bảng giá. Agent không tự đặt giá.
5. **Việc còn từ GĐ 2:**
   - tạo dự án Firebase (`HUONG_DAN_KY_THUAT.md` mục 7.6);
   - duyệt 278 câu hỏi;
   - rà từ cấm;
   - duyệt thư phụ huynh;
   - mời chuyên gia thẩm định;
   - điền `credits.json`.
6. **Chơi thử** chương 1 với học sinh: độ dài, độ khó các bước, lời thoại có dễ hiểu không.
7. **Quyết định deploy** (mục 9).

## 8. Rủi ro còn lại

- **Bản dịch tiếng Anh chưa được người duyệt.** Lỗi thuật ngữ khoa học có thể lọt ra nếu bật tiếng Anh cho học sinh. Đề xuất: giữ tiếng Việt mặc định (đang vậy) cho tới khi duyệt. Bản `/en/` cho ban giám khảo/người chơi nước ngoài mở thẳng tiếng Anh, nên càng cần một người giỏi tiếng Anh và sinh học biển đọc `docs/BAN_DICH_CAN_DUYET.md` trước khi gửi link đi thi.
- **Lời thoại cốt truyện có câu khoa học chưa có nguồn.** Đã ghi nhãn "đang chờ chuyên gia" trên màn, nhưng học sinh vẫn đọc được.
- **Bộ lưu lên v4.** Có test migrate v1/v2/v3 → v4 và e2e mở game với bộ lưu v1. Bản cũ (GĐ 2) không đọc được bộ lưu v4 nếu phải quay lại bản cũ; sao lưu bằng mã vẫn khôi phục được.
- **Dung lượng tải đầu** tăng nhẹ (chữ tiếng Anh + cốt truyện): PWA cache trước ≈ 3,2 MB (GĐ 2: ≈ 3,0 MB). Sau khi thêm bản tiếng Anh riêng (ngân hàng câu hỏi tiếng Anh): 104 mục ≈ 3,4 MB.
- **Máy phát triển:** ổ C gần đầy. Worktree các luồng (`.claude/worktrees/` ≈ 2 GB trên C:, `D:/lan-sau-p3/{J,K,L,M}`) và các nhánh luồng chưa dọn – chờ nhóm đồng ý.

## 9. Cần nhóm duyệt

Giai đoạn 2 + 3 + bản tiếng Anh đã gộp vào `main` **trên máy** (mục 10.5), **chưa push** (push = deploy GitHub Pages ngay). Nhóm chọn:

1. **Deploy cả giai đoạn 2 + 3 + bản tiếng Anh:** `git push origin main` – bản **chưa có Firebase**.
   - Lớp học trực tuyến báo "Chưa kết nối máy chủ lớp học".
   - Cốt truyện, sự kiện, bản tiếng Việt và bản tiếng Anh `/en/` chạy được.
   - Bản dịch chưa có người duyệt (mục 8). Nếu muốn, có thể ẩn nút EN ở bản Việt cho tới khi duyệt xong (thay đổi nhỏ, làm khi nhóm yêu cầu).
2. **Hoặc chỉ deploy giai đoạn 2:** đưa `main` về commit gộp giai đoạn 2 (`git branch -f main main~1`) rồi push; giữ `phase-3` chờ duyệt nội dung.
3. Bản có backend thật (Firebase): như GĐ 2 – nhóm tạo dự án → gửi cấu hình → chạy lại toàn bộ test → **xin duyệt lần nữa** trước khi deploy.

## 10. Sau giai đoạn 3: bản tiếng Anh riêng (cho cuộc thi quốc tế) và gộp vào `main`

Yêu cầu: duyệt ảnh nhiều lần, chơi lại nhiều lần để tìm lỗi, gộp vào `main`, làm thêm một bản tiếng Anh cho người chơi/ban giám khảo nước ngoài.

### 10.1 Bản tiếng Anh `/en/`

- **Địa chỉ riêng:** `https://hotankhoi.github.io/lan-sau-bien-viet/en/` (sau khi deploy). Mở là tiếng Anh ngay: tiêu đề tab "Deep Dive: Vietnam Sea Field Journal", `<html lang="en">`, mô tả tiếng Anh, manifest riêng (cài như ứng dụng tên "Deep Dive"). Chơi được khi mất mạng như bản Việt.
- **Hai bản chung một bộ lưu.** Nút **VI** chuyển sang bản Việt, **EN** về `/en/`; tiến trình, ảnh, Sổ tay giữ nguyên (e2e `en-edition.spec` kiểm: điểm 1.234 hiện "1,234 points" ở bản Anh và "1.234 điểm" ở bản Việt). `?lang=vi` trên `/en/` vẫn mở tiếng Việt.
- **Đủ tiếng Anh:** giao diện, dữ liệu 46 loài, 2 chương cốt truyện, 2 sự kiện, ngân hàng 278 câu hỏi, 10 câu kiểm tra trước/sau, chế độ chiếu, tiết học, trang giáo viên/học sinh, chứng nhận, thẻ ảnh, file CSV (mẫu câu hỏi có cột tiếng Anh `type, level, question, A–D, answer, explanation, species_id`; kết quả bài làm), tên file tải về (`deep-dive-…`). Link lớp học, bài về nhà, thử thách tạo từ bản Anh trỏ về `/en/`.
- **Câu hỏi:** bản dịch sinh bằng `npm run questions:en` từ bản dịch loài/hệ sinh thái (không thêm kiến thức mới, đáp án đúng giữ như bản Việt – unit test kiểm). Câu trả lời ngắn nhận cả đáp án tiếng Anh lẫn tiếng Việt, chỉ hiện đáp án tiếng Anh. Mọi câu vẫn mang nhãn "Auto-generated question – awaiting teacher review".
- **Tiếng Việt giữ lại có chủ đích:** dòng nhỏ "Lặn Sâu" trên logo, nút "Tiếng Việt", nhãn "Language (Ngôn ngữ)", tàu "Hải Âu" (kèm "Seagull"), "Vietnam Red Data Book (Sách Đỏ Việt Nam)", file CSV thử nghiệm cho nhóm nghiên cứu. Bài rà `tests/e2e/en-audit.spec.ts` (chạy khi `EN_AUDIT=1`) đi qua mọi màn – người chơi mới, mọi menu/tab, cả 46 thẻ loài (thẻ nhanh, Đọc thêm, So sánh), lặn mọi vùng × tầng, giáo viên/học sinh/bài về nhà/thử thách/tiết học/chế độ chiếu/kiểm tra trước–sau – trên máy tính và điện thoại: **không còn chữ tiếng Việt nào ngoài danh sách trên**.
- Chi tiết chỗ cần người duyệt: `docs/BAN_DICH_CAN_DUYET.md` mục 9.

### 10.2 Lỗi tìm được khi duyệt ảnh, chơi lại – đã sửa

| Lỗi | Ở đâu | Sửa |
|---|---|---|
| Tên tiếng Anh lặp lại dưới tên loài (bản Anh tên hiển thị đã là tên tiếng Anh) | Thẻ loài đầy đủ | Ẩn dòng tên tiếng Anh khi trùng tên hiển thị |
| Mô tả huy hiệu tràn ra ngoài thẻ | Mục tiêu → Huy hiệu (cả hai ngôn ngữ) | Lớp CSS `.pg-badge` của trang Gói trùng tên lớp thẻ huy hiệu → đổi thành `.pg-flag` |
| Tên nhiệm vụ dài tràn ra ngoài khối "Nhiệm vụ hôm nay" | Màn tiêu đề, màn rộng | `.pg-chips` của trang Nguồn trùng tên → đổi `.pg-src-chips` |
| Dòng "Hôm nay đã giữ chuỗi ngày" bị bó còn 22 px | Mục tiêu → chuỗi ngày | `.pg-ok` của trang Gói trùng tên → đổi `.pg-avail` |
| Lớp chờ "dựng lại cảnh nền" che bảng tổng kết lượt lặn | Tổng kết | Lớp chờ khi cảnh nền dựng lại sau lượt lặn trong suốt, chỉ còn thanh nhỏ ở đáy |
| Tên "Field Journal" bị bẻ giữa chữ ("Journ / al") | Sổ tay trên điện thoại | Tên giữ một dòng; nút "Biển Đông cần chúng" xuống hàng khi không đủ chỗ |
| Bảng tổng kết hướng dẫn phím Space trên điện thoại; màn Tạm dừng **không mở được** trên điện thoại (chỉ có phím Esc/P) | Lặn, Tổng kết (cảm ứng, cả hai ngôn ngữ) | Thêm nút ⏸ dưới ô độ sâu; thêm câu hướng dẫn cảm ứng cho Tạm dừng và Tổng kết |
| Chữ của thẻ nhanh hiện xuyên qua thẻ "Đọc thêm", chồng lên tên loài | Sổ tay, rõ nhất trên điện thoại (cả hai ngôn ngữ, có từ GĐ 1) | Hiệu ứng mờ của nền kính không chạy trong khung lật 3D → nền thẻ "Đọc thêm" gần đặc |
| Chữ tiếng Việt sót trong bản Anh (tên giáo viên thử, nguồn "Sách Đỏ Việt Nam", địa danh có dấu, tên file, cột CSV…) | Nhiều màn | Đưa qua `t()`/bản dịch; test `i18n-en.test.ts` + `en-edition.spec` chặn tái phát |
| Hướng dẫn tạm dừng dùng chữ lệch với nút ("boost", "lamp" thay cho "Sprint", "Dive light") | Tạm dừng (bản Anh) | Thống nhất tên gọi |
| Chữ gợi ý trong ô mã lớp bị viết hoa hết ("E.G. 10A1", "VD: 10A1") | Tạo tiết học, Lớp của em | Ô vẫn tự viết hoa mã gõ vào, riêng chữ gợi ý giữ nguyên ("e.g. 10A1") |
| Dòng nhỏ trên logo bản Anh ("Lặn Sâu · Educational game") xuống 2 dòng, đè lên chữ "DEEP DIVE" | Màn tiêu đề, điện thoại | Bản Anh trên màn ≤ 600 px dùng cỡ chữ nhỏ hơn (bản Việt không đổi); e2e kiểm chiều cao dòng |
| Khung hướng dẫn đè đồng hồ tiết học/bài về nhà | Lặn: điện thoại nhỏ, xoay ngang, máy tính bảng | Đổi chỗ khung theo cỡ màn, đồng hồ gọn lại trên màn thấp |
| Gợi ý và nhãn khung ngắm bị cắt khi sinh vật sát mép | Lặn (điện thoại) | Tự dịch vào trong màn (`src/core/shiftInside.ts`) |
| Khung hướng dẫn, dải cập nhật, dải nhắc xoay trượt chéo từ ngoài vào | Mọi màn | Hiệu ứng riêng cho khối canh giữa |
| Đầu Sổ tay chiếm hết màn, không thấy danh sách loài | Sổ tay, điện thoại nhỏ (360×640) | Tab và bộ lọc thành hàng cuộn ngang |
| Màn rộng hơn điện thoại, trượt ngang được | Tiêu đề, Nâng cấp, Thành tựu, Rạn san hô (320–360 px) | Khối nhiệm vụ xuống dòng, lưới và nhãn co theo màn; tên phụ bản Anh thu theo bề ngang |
| Dải nhắc xoay máy đè tên trò chơi, bài kiểm tra, đồng hồ, nút bấm | Điện thoại dọc | Xuống sát đáy ở màn tiêu đề; chỉ hiện ở màn tiêu đề và lúc lặn tự do |

Các e2e mới chặn tái phát: `en-edition.spec.ts` (không lộ chữ Việt; mô tả huy hiệu, khối nhiệm vụ không tràn; dòng chuỗi ngày không bị bó; tên tiếng Anh không lặp; lớp chờ trong suốt ở tổng kết; dòng nhỏ trên logo không xuống dòng), `controls.spec.ts` (nút ⏸, hướng dẫn đúng thiết bị, dải nhắc xoay), `lesson.spec.ts` (khung hướng dẫn không đè gì ở 6 cỡ màn), `small-phone.spec.ts` (320 và 360 px, hai ngôn ngữ).

### 10.3 Kiểm thử sau cùng

Chạy trên bản cuối của nhánh `phase-3` (29/11/2026):

| Kiểm tra | Kết quả |
|---|---|
| `npm run typecheck`, `npm run format:check` | 0 lỗi |
| `npm run build` | thành công, PWA cache trước 104 mục ≈ 3,4 MB |
| `npm test` | **821/821** (62 file) |
| `npm run e2e` (1366×768 và 390×844) | **129 qua, 0 lỗi**, 35 bỏ qua có chủ đích (chụp ảnh, đo FPS, rà tiếng Anh, chủ đề mẫu, bài riêng cho một loại máy). Sau đó chỉ sửa CSS dải nhắc xoay (chỉ có trên máy cảm ứng) → chạy lại toàn bộ phần điện thoại: 67 qua, 0 lỗi |
| `npm run e2e:theme` | **8/8** |
| `npm run e2e:emu` (Firebase Emulator) | **2/2** |
| `npm run test:rules` | **92/92** |
| `npm run validate:data`, `npm run check:theme -- --all` | hợp lệ |
| `npm run questions:en` | khớp bản sinh lại: 278 câu + 10 câu kiểm tra trước/sau |
| Rà tiếng Anh `EN_AUDIT=1 … en-audit.spec.ts` | **8/8**; gặp chữ Việt ngoài danh sách cho phép (mục 10.1) là báo lỗi – không có |

Chơi tay bằng kịch bản: người mới trên điện thoại, chỉ chạm, không dùng chế độ kiểm thử (giới thiệu → bản đồ → lặn → chụp → so ảnh thật → nổi lên → Sổ tay). Dò tràn ngang với phông thật ở 6 cỡ màn × 2 ngôn ngữ: chỉ còn dải "Lặn nhanh" vốn để cuộn ngang. Trước đó các bài kiểm thử đều chặn phông Google nên không thấy lỗi này.

**Chưa kiểm:** máy thật (chỉ giả lập trong Edge); Safari/iOS và Firefox; lớp học trên dự án Firebase thật.

```bash
npm run check && npm run format:check && npm run build && npm run e2e && npm run e2e:theme && npm run e2e:emu && npm run test:rules
EN_AUDIT=1 npx playwright test tests/e2e/en-audit.spec.ts
```

### 10.4 Ảnh

`docs/anh-ban-tieng-anh/` – bản tiếng Anh trên máy tính (1366×768) và điện thoại (390×844), chụp sau khi sửa lỗi.

### 10.5 Gộp vào `main`

- Gộp **trên máy**, chưa push. `main` thêm hai commit gộp (squash), giống cách gộp giai đoạn 1:
  1. "Giai đoạn 2: …" – nội dung đúng bằng nhánh `phase-2` (36 commit).
  2. "Giai đoạn 3 + bản tiếng Anh: …" – nội dung đúng bằng nhánh `phase-3`.
- Kiểm: `git diff main phase-3` rỗng. Nhánh `phase-2`, `phase-3` vẫn giữ lịch sử từng commit.
- **Chưa push `main`:** push là GitHub Pages deploy ngay cả bản Việt `…/lan-sau-bien-viet/` lẫn bản Anh `…/lan-sau-bien-viet/en/`. Khi nhóm đồng ý: `git push origin main`.
- Muốn bỏ lần gộp (trước khi push): `git branch -f main ef6b6fa` – `main` về đúng bản giai đoạn 1 đang chạy trên mạng.
- Người chơi cũ không mất tiến trình: bộ lưu tự nâng v1/v2/v3 → v4 (unit test + e2e `progress.spec`); bản Anh dùng chung bộ lưu với bản Việt.
