# Báo cáo giai đoạn 1 – Lặn Sâu: Sổ tay Biển Việt

Ngày: 27/11/2026 · Nhánh: `phase-1` (chưa gộp vào `main`, **chưa deploy**) · Người làm: Claude Code (mô hình Claude Opus), nhóm duyệt.

> **Đang chờ duyệt.** Theo đề bài, giai đoạn 1 dừng ở đây. Chưa merge vào `main`, chưa đưa lên GitHub Pages. Bản đang chạy trên mạng vẫn là bản cũ.

## 1. Bảng 19 mã sau giai đoạn 1

| Mã | Vấn đề | Trước | Sau GĐ 1 |
|---|---|---|---|
| HS1 | Hết mục tiêu sau khi chụp đủ 46 loài | Một phần | ✅ **Xong phần GĐ 1** – ảnh 3★ (x/138), ngày/đêm, tin đồn hôm nay, 3 nhiệm vụ ngày, chuỗi ngày, 20 huy hiệu, cửa hàng Điểm Xanh, "Rạn san hô của tôi". Cốt truyện/sự kiện: GĐ 3. |
| HS2 | Vòng chơi lặp lại | Một phần | GĐ 2 (giai đoạn 1 chỉ thêm bãi lặn đổi theo ngày và 2 hành vi phục vụ 3★). |
| HS3 | Sổ tay nhiều chữ | Một phần | ✅ **Xong** – Sổ tay 3 lớp (thẻ nhanh → Đọc thêm → Nguồn), manh mối loài chưa chụp. |
| HS4 | Không chơi cùng bạn | Chưa có | GĐ 2. |
| HS5 | Chỉ chơi khi GV giao | Chưa có | GĐ 2. |
| HS6 | Mất tiến trình khi đổi máy, khó điều khiển trên điện thoại | Một phần | ✅ **Xong** – mã sao lưu + khôi phục, chạm để ngắm, nút ≥ 48 px, vùng chạm mở rộng, chậm khi ngắm, hướng dẫn lần đầu, gợi ý xoay ngang, đo FPS. |
| HS7 | Chưa có hình ảnh chân thật | Chưa có | ✅ **Xong, chờ người duyệt** – 41/46 loài có ảnh thật hợp lệ, màn So sánh, trang Nguồn ảnh. |
| GV1 | 5 câu cố định | Một phần | GĐ 2 (có thêm 10 câu kiểm tra trước/sau cố định). |
| GV2 | GV không xem được kết quả | Chưa có | GĐ 2 (giai đoạn 1 chỉ có CSV từng máy). |
| GV3 | Không vừa tiết 45 phút / phòng máy | Một phần | ✅ **Xong** – tiết học theo link + QR, đồng hồ, chiếu chung, chơi khi mất mạng (PWA). |
| GV4 | Thiếu giáo án, nguồn, người thẩm định | Một phần | ✅ **Xong phần GĐ 1** – trang Nguồn và thẩm định, 7 tài liệu giáo viên (bản nháp). |
| GV5 | Câu hỏi chỉ mức nhận biết | Chưa có | GĐ 2. |
| GV6 | Hợp với ít bài học | Một phần | ✅ **Xong phần GĐ 1** – bản đồ bài học (cột tên bài để GV điền). |
| GV7 | GV quen công cụ khác, phụ huynh lo | Chưa có | GĐ 2. |
| TR1 | Không có bảng giá | Chưa có | ✅ **Xong phần GĐ 1** – trang Các gói (không ghi giá). |
| TR2 | Chưa có bằng chứng hiệu quả | Chưa có | ✅ **Xong phần GĐ 1** – đo lường cục bộ ẩn danh, CSV, kiểm tra trước/sau. |
| TR3 | Lo bảo mật dữ liệu học sinh | Một phần | Một phần (không backend, không dữ liệu định danh); trang tin cậy: GĐ 2. |
| TR4 | Chưa được thẩm định | Chưa có | Một phần (có chỗ ghi người thẩm định, đang trống); GĐ 2. |
| TR5 | Chỉ tiếng Việt | Chưa có | Một phần (khung i18n sẵn sàng); GĐ 3. |

Chi tiết bằng chứng từng mã: `docs/KHAO_SAT_BAN_DAU.md` mục 3.

## 2. Đã làm gì (theo mục của đề bài)

| Mục | Kết quả | Ở đâu |
|---|---|---|
| 5.1 Mã sao lưu | Mã `LSBV2.<base64url>.<crc32>` (UTF-8 qua `TextEncoder`, không `btoa`), sao chép, tải file `.txt` (giữ cả ảnh), khôi phục bằng mã hoặc file; mã sai báo lỗi dễ hiểu và **không ghi đè**; khôi phục cần xác nhận 2 bước. Bộ lưu v1 của người chơi hiện tại được `migrate` sang v2, giữ nguyên khóa `lan-sau-save-v1`. | Cài đặt → Sao lưu / Khôi phục · `src/core/backup.ts`, `src/core/save.ts` |
| 5.2 Điện thoại, hiệu năng | Chạm vào sinh vật để ngắm (vùng chạm mở rộng bằng `setInteractive`), chạm lần nữa để chụp; sinh vật trong khung chậm 50%; khung ngắm tự co giãn; mọi nút ≥ 48 px; HUD vừa màn dọc 390×844; hướng dẫn lần đầu 5 trang (~30 giây, có Bỏ qua, chỉ hiện một lần); dải gợi ý xoay ngang. FPS đo và ghi lại. | `src/scenes/DiveScene.ts`, `src/core/aim.ts`, `src/ui/onboarding/`, `docs/HIEU_NANG.md` |
| 5.3 Mục tiêu dài hạn | `scorePhoto` 1–3★ (3★ theo trạng thái trong game, mọi loài đều đạt được → 138★); đêm 18:00–5:59 (mọi loài `activeTime` = "both" vì chưa xác minh); tin đồn hôm nay (loài hiếm theo ngày, tỉ lệ xuất hiện tăng); 3 nhiệm vụ ngày từ 14 mẫu; chuỗi ngày; 20 huy hiệu; cửa hàng Điểm Xanh (3 thiết bị phụ + 7 đồ trang trí rạn, món rẻ nhất 50 điểm ≈ ngày 1–2); rạn san hô 6 mốc. | 🎯 Mục tiêu · `src/core/{photoScore,daily,missions,streak,badges,shop,reef}.ts`, `src/data/{missions,badges,shop}.json` |
| 5.4 Sổ tay 3 lớp | Thẻ nhanh (tên, ảnh mình chụp, tình trạng bảo tồn, 1 câu, số sao – không cần cuộn ở 390×844) → "Đọc thêm" (nội dung cũ) → Nguồn; tab "Chưa tìm thấy" hiện manh mối lấy từ dữ liệu sẵn có; đếm ẩn danh số lần mở "Đọc thêm"; tổng x/138★. | `src/ui/Journal.ts`, `src/core/species.ts` |
| 5.5 Tiết học, chiếu chung, PWA | `?mode=lesson&task=…&class=…&minutes=…` vào thẳng nhiệm vụ, đồng hồ đếm ngược, khóa bản đồ/cửa hàng, hết giờ tự nổi lên → tổng kết + 5 câu; trang tạo tiết học + mã QR; `?mode=projector` chữ to, "Đây là loài gì?" 4 lựa chọn; PWA (`base`/`scope` đúng `/lan-sau-bien-viet/`), chơi được khi mất mạng, thông báo "Có bản mới – tải lại". | ⏱️ Tạo tiết học · `src/ui/lesson/`, `src/core/lesson.ts` |
| 5.6 Tài liệu GV, trang nguồn | Trang "Nguồn và thẩm định" (nguồn theo loài, ngày cập nhật, người thẩm định: "Đang chờ thẩm định"); 7 file `docs/giao-vien/` đều ghi "BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT"; bản đồ bài học không ghi tên/số bài SGK. Nút "Báo lỗi nội dung" **ẩn** (không tìm thấy email nhóm). | 🔎 Nguồn và thẩm định · `docs/giao-vien/` |
| 5.7 Các gói | 4 gói Cơ bản / Lớp học / Trường học / Trưng bày, không ghi giá, "Miễn phí trong giai đoạn thí điểm – liên hệ để hợp tác". | 📦 Các gói |
| 5.8 Đo lường | Ghi cục bộ, ẩn danh: ngày chơi đầu, các ngày có chơi, số lượt, thời gian mỗi lượt, số loài/sao, số lần mở "Đọc thêm"; `?research=1` → xuất CSV UTF-8 có BOM; `?mode=pretest` / `?mode=posttest` 10 câu cố định, thứ tự xáo khác nhau. Không gửi dữ liệu đi đâu. | `src/core/{metrics,csv,prepost}.ts`, `src/ui/pages/` |
| 5.9 Ảnh thật | Script `scripts/images/fetch-species-images.ts` (iNaturalist → Commons, 1 request/giây, khớp chính xác tên loài, chỉ CC0/PD/CC BY/CC BY-SA). **41/46 loài có ảnh**: 22 iNaturalist (12 CC BY, 10 CC BY-SA), 19 Commons (13 CC BY-SA, 5 CC BY, 1 PD). Ảnh lớn ≈ 2,5 MB tổng (< 10 MB), mỗi ảnh nhỏ < 30 KB. 12 ảnh hợp lệ nhưng không phù hợp học sinh bị loại tay. Màn "So sánh: Trong game – Ngoài đời" (cạnh nhau trên máy tính, trên–dưới trên điện thoại), tự hiện sau khi ghi nhận loài mới (bật/tắt trong Cài đặt), trang "Nguồn ảnh". | Sổ tay → So sánh · `src/data/image-credits.json`, `docs/DUYET_ANH.html` |

**5 loài chưa có ảnh thật** (hiện "Chưa có ảnh thật – đang cập nhật"): `muc_ong` (chỉ có ảnh NC hoặc ảnh chợ/món ăn), `bach_tuoc_dom_xanh` và `sua_hop` (tên khoa học mới tới bậc giống), `ca_den_long` và `ca_riu_bien` (tên cấp họ). Không đoán tên loài.

## 3. Chưa làm / làm khác đề bài

- **Texture atlas: không làm.** Đo cho thấy lệnh vẽ chủ yếu do đổi pipeline (thân uốn ↔ ảnh thường) và cảnh nền; hình được vẽ từ SVG lúc chạy theo cỡ màn hình nên atlas không giảm được bao nhiêu (`docs/HIEU_NANG.md` mục 4). Tài nguyên đã tải theo vùng từ trước.
- **CSV chưa mở bằng Excel thật** (máy làm việc không có Excel). Đã kiểm byte BOM trong file tải về và trong unit test; cách kiểm tra tay: `docs/luong/BAO_CAO_E.md`.
- **Không đo trên điện thoại thật**, chỉ giả lập 390×844 của Playwright.
- **Chế độ đêm chưa có e2e** (phụ thuộc giờ thật); có unit test cho `isNight`.
- **Lượt lặn trong tiết học không cộng nhiệm vụ ngày/huy hiệu** (cố ý, xem `docs/QUYET_DINH_KY_THUAT.md`).
- **Chữ tiếng Anh**: chưa viết (GĐ 3). Một số chuỗi cũ trong `src/data/types.ts` và vài màn cũ chưa sửa vẫn viết cứng tiếng Việt.

## 4. Kiểm thử (checklist mục 8)

Chạy trên nhánh `phase-1` sau khi gộp đủ 5 luồng (commit cuối của báo cáo này).

| Mục checklist | Kết quả | Bằng chứng |
|---|---|---|
| Build production, không lỗi TypeScript | ✅ | `npm run typecheck` (tsc strict) 0 lỗi; `npm run build` thành công, PWA cache trước 99 mục ≈ 2,7 MB |
| Toàn bộ unit test Vitest | ✅ **400/400** (22 file) | `npm test` – chi tiết bảng dưới |
| Playwright 1366×768 và 390×844 | ✅ **57 qua, 0 lỗi**, 5 bỏ qua có chủ ý (24 phút) | `npm run e2e` – 10 file spec × 2 khung màn hình. Bỏ qua: 4 lượt đo FPS (chỉ chạy khi `PERF=1`) + gợi ý xoay ngang trên máy tính (chỉ áp dụng màn dọc) |
| Test migrate dữ liệu lưu cũ | ✅ | `src/core/save.test.ts` (15 test, có bộ lưu v1 thật của game), `backup.test.ts` (mã của bản cũ được migrate) |
| Security Rules (từ GĐ 2) | – | Không áp dụng ở GĐ 1 (không có backend) |
| Chạy đúng dưới `/lan-sau-bien-viet/` | ✅ | Mọi e2e chạy trên `vite preview` cùng `base`; test PWA kiểm `scope`/`start_url` và tải lại khi mất mạng |
| Không có chuỗi giao diện mới viết cứng | ✅ (chữ mới) | Chữ của các màn mới và các màn đã sửa nằm trong `src/data/i18n/vi/*.json`; `i18n.test.ts` quét mã nguồn bắt khóa thiếu. Màn cũ không sửa (bản đồ, nâng cấp, thành tựu…) vẫn viết cứng – để GĐ 3 |
| Không bịa dữ liệu khoa học | ✅ | Không sửa nội dung cũ của `species.json`; chỗ thiếu hiện "Đang cập nhật" và có trong `docs/NOI_DUNG_CAN_XAC_MINH.md`; câu hỏi sinh tự động `reviewed: false` |
| Không thu dữ liệu định danh, không chat, không bên thứ ba theo dõi | ✅ | Không có `fetch`/XHR/beacon nào trong `src/`; dữ liệu chỉ ở localStorage/sessionStorage của máy; không hỏi tên (test pretest kiểm); bên ngoài duy nhất là Google Fonts (có từ trước) và các link nguồn ảnh |
| Ảnh thật đúng giấy phép, ghi nguồn trong game | ✅ | 41 ảnh: 23 CC BY-SA, 17 CC BY, 1 PD, đều có ghi chú "Đã thu nhỏ và chuyển sang WebP"; `imageCredits.test.ts` kiểm file ↔ mục ghi nguồn hai chiều, dung lượng, không có email; trang "Nguồn ảnh" trong game |
| Cập nhật `docs/KHAI_BAO_AI.md` | ✅ | |
| Cập nhật bảng 19 mã trong `docs/KHAO_SAT_BAN_DAU.md` | ✅ | Cột "Sau GĐ 1" |

**Unit test theo file** (400): `license` 61 · `sciName` 52 · `lesson` 36 · `aim` 23 · `backup` 23 · `missions` 20 · `core-base` (rng, ngày, `scorePhoto`, tin đồn) 18 · `scripts/images/lib` 18 · `shop` 17 · `save` 15 · `csv` 14 · `metrics` 14 · `prepost` 14 · `species` 14 · `streak` 14 · `badges` 11 · `pages/model` 10 · `imageCredits` 7 · `prepost/doc` 6 · `qr` 5 (giải mã QR bằng `jsqr` ra đúng link) · `prepost/select` 5 · `i18n` 3.

**Playwright** (mỗi test chạy trên cả 2 khung màn hình): smoke · tiến trình (Mục tiêu, sao lưu bằng mã, sao lưu bằng file) · điều khiển (hướng dẫn lần đầu, gợi ý xoay ngang, lặn: HUD vừa màn hình, di chuyển, ngắm – sinh vật chậm lại – và chụp được) · Sổ tay (x/138, manh mối, thẻ nhanh không cuộn, "Đang cập nhật", hành vi cũ giữ nguyên) · So sánh (2 khung, nhãn, nguồn, loài chưa có ảnh, ảnh lỗi tải, trang nguồn ảnh) · tiết học (link → đồng hồ → nổi lên chỉ "Lặn tiếp"; hết giờ → tổng kết → trắc nghiệm; link sai; trang tạo tiết học + QR) · chiếu chung · PWA (manifest, mất mạng vẫn mở được) · trang (Nguồn và thẩm định, Các gói, CSV có BOM, pretest, posttest xáo khác).

**Kiểm tra lặp lại được:** `npm run typecheck && npm test && npm run build && npm run e2e`.

## 5. Ảnh chụp màn hình

Chụp tự động từ bản build production (`SCREENS=1 npx playwright test tests/e2e/screens.spec.ts`), bộ lưu mẫu 2 loài, trong thư mục `docs/anh-giai-doan-1/`: `desktop-*.jpg` (1366×768) và `mobile-*.jpg` (390×844).

| Màn | Máy tính | Điện thoại |
|---|---|---|
| Tiêu đề (khối nhiệm vụ hôm nay, menu mới) | ![](anh-giai-doan-1/desktop-01-tieu-de.jpg) | ![](anh-giai-doan-1/mobile-01-tieu-de.jpg) |
| 🎯 Mục tiêu | ![](anh-giai-doan-1/desktop-02-muc-tieu.jpg) | ![](anh-giai-doan-1/mobile-02-muc-tieu.jpg) |
| Sổ tay (x/138) | ![](anh-giai-doan-1/desktop-03-so-tay.jpg) | ![](anh-giai-doan-1/mobile-03-so-tay.jpg) |
| Thẻ nhanh | ![](anh-giai-doan-1/desktop-04-the-nhanh.jpg) | ![](anh-giai-doan-1/mobile-04-the-nhanh.jpg) |
| So sánh: Trong game – Ngoài đời | ![](anh-giai-doan-1/desktop-05-so-sanh.jpg) | ![](anh-giai-doan-1/mobile-05-so-sanh.jpg) |
| Tạo tiết học + QR | ![](anh-giai-doan-1/desktop-06-tao-tiet-hoc.jpg) | ![](anh-giai-doan-1/mobile-06-tao-tiet-hoc.jpg) |
| Nguồn và thẩm định | ![](anh-giai-doan-1/desktop-07-nguon-tham-dinh.jpg) | ![](anh-giai-doan-1/mobile-07-nguon-tham-dinh.jpg) |
| Các gói | ![](anh-giai-doan-1/desktop-08-cac-goi.jpg) | ![](anh-giai-doan-1/mobile-08-cac-goi.jpg) |
| Chiếu chung | ![](anh-giai-doan-1/desktop-09-chieu-chung.jpg) | ![](anh-giai-doan-1/mobile-09-chieu-chung.jpg) |
| Tiết học – giới thiệu | ![](anh-giai-doan-1/desktop-10-tiet-hoc-gioi-thieu.jpg) | ![](anh-giai-doan-1/mobile-10-tiet-hoc-gioi-thieu.jpg) |
| Tiết học – đang lặn (đồng hồ, nút cảm ứng) | ![](anh-giai-doan-1/desktop-11-tiet-hoc-dang-lan.jpg) | ![](anh-giai-doan-1/mobile-11-tiet-hoc-dang-lan.jpg) |

## 6. Cách thử nghiệm (5 phút)

Chạy bản thử trên máy (chưa deploy):

```bash
git checkout phase-1
npm install
npm run build
npx vite preview --port 4173
```

Mở `http://127.0.0.1:4173/lan-sau-bien-viet/` (điện thoại cùng mạng Wi-Fi: thêm `--host` rồi mở địa chỉ IP máy tính).

| Phút | Thử gì | Đúng là |
|---|---|---|
| 0–1 | Mở game bằng trình duyệt đang có tiến trình cũ (nếu có) | Số loài, sao, điểm vẫn còn nguyên. Màn tiêu đề có khối "nhiệm vụ hôm nay". |
| 1–2 | **🤿 Lặn ngay** → (người mới) hướng dẫn 5 trang → lặn. Trên điện thoại: chạm vào một con cá để ngắm, chạm lần nữa để chụp | Khung bám theo con cá, cá chậm lại; ảnh có 1–3★. Lần đầu gặp loài có ảnh thật → hiện màn **So sánh** |
| 2–3 | **📖 Sổ tay** → bấm một loài → thẻ nhanh → "So sánh với ảnh thật" → "Đọc thêm". Tab "Chưa tìm thấy" | Thẻ nhanh gọn trong một màn; dòng "Ảnh: tác giả · giấy phép"; manh mối cho loài chưa gặp |
| 3–4 | **🎯 Mục tiêu**: nhiệm vụ, chuỗi ngày, huy hiệu, cửa hàng, rạn san hô. **⚙️ Cài đặt → Sao lưu / Khôi phục**: sao chép mã, mở trình duyệt khác (hoặc cửa sổ ẩn danh), dán mã | Tiến trình chuyển sang được; sửa một ký tự của mã → báo lỗi, không mất gì |
| 4–5 | **⏱️ Tạo tiết học** → chọn nhiệm vụ, mã lớp → quét QR bằng điện thoại. Thêm `?mode=projector`, `?mode=pretest`, `?research=1` vào địa chỉ. **📦 Các gói**, **🔎 Nguồn và thẩm định** | Link mở thẳng tiết học có đồng hồ; chiếu chung chữ to; bài kiểm tra không hỏi tên; CSV mở được bằng Excel (kiểm tra chữ tiếng Việt) |

Thử mất mạng: mở game một lần, tắt Wi-Fi, tải lại trang → game vẫn mở.

## 7. Việc nhóm phải tự làm

1. **Duyệt giai đoạn 1** → khi đồng ý, báo để merge `phase-1` vào `main` và deploy (chưa làm).
2. **Duyệt 41 ảnh thật**: mở `docs/DUYET_ANH.html` bằng trình duyệt, đối chiếu đúng loài và phù hợp học sinh, đổi `verifiedByHuman` thành `true` trong `src/data/image-credits.json`. 9 ảnh nên xem kỹ được liệt kê trong `docs/NOI_DUNG_CAN_XAC_MINH.md` (Luồng C).
3. **Xác minh nội dung**: Sách Đỏ Việt Nam của từng loài (đang "dự kiến"), 10 loài `needsVerification`, `activeTime` ngày/đêm, nguồn riêng từng loài – xem `docs/NOI_DUNG_CAN_XAC_MINH.md`.
4. **Mời chuyên gia/giáo viên thẩm định** và ghi tên (khi họ đồng ý) vào `src/data/reviewers.json`.
5. **Giáo viên bộ môn duyệt** 10 câu kiểm tra trước/sau (`docs/giao-vien/bai-kiem-tra-truoc-sau.md`, sửa trong `src/data/prepost-questions.json`, đặt `reviewed: true`) và 7 tài liệu `docs/giao-vien/`.
6. **Email báo lỗi nội dung**: điền email nhóm/giáo viên (không dùng email học sinh) vào `contentReportEmail` trong `src/data/contact.json` → nút "Báo lỗi nội dung" tự hiện.
7. **Điền thông tin nhóm** vào `src/data/credits.json` (vẫn trống từ trước).
8. **Mở thử file CSV bằng Excel** (`?research=1` → Xuất) xem chữ tiếng Việt đúng chưa.
9. **Chơi thử trên điện thoại/máy tính bảng thật** và máy phòng máy của trường; nếu chậm, chọn Cài đặt → Chất lượng đồ họa: Thấp.
10. Tìm ảnh hợp lệ cho `muc_ong`, và quyết định tên loài cụ thể (nếu muốn có ảnh) cho 4 loài đang ghi tên giống/họ.
11. Firebase: **chưa cần** ở giai đoạn 1 (giai đoạn 2 mới cần).

## 8. Rủi ro còn lại và đề xuất cho giai đoạn 2

| Rủi ro | Mức | Đề xuất |
|---|---|---|
| Ảnh thật chưa có người duyệt – có thể sai loài | Cao (trước khi nộp) | Duyệt `docs/DUYET_ANH.html` trước khi deploy công khai; hoặc deploy nhưng ghi rõ "đang duyệt". |
| Máy phòng máy không có GPU: 9–10 FPS ở chất lượng Cao | Trung bình | Hướng dẫn GV chọn chất lượng Thấp (tài liệu GV có ghi); GĐ 2: tự gợi ý chuyển Thấp khi FPS < 30, tạm dừng cảnh nền Phaser khi mở các trang che kín màn hình. |
| Chưa thử trên điện thoại thật | Trung bình | Nhóm chơi thử 5 phút theo mục 6 trên 1–2 điện thoại thật. |
| Sách Đỏ VN, `activeTime` chưa xác minh → mọi loài xuất hiện cả ngày lẫn đêm | Trung bình | Xác minh rồi điền dữ liệu; game tự dùng, không phải sửa mã. |
| localStorage có thể bị trình duyệt xóa (chế độ ẩn danh, dọn dữ liệu) | Trung bình | Đã có mã sao lưu và xin `storage.persist()`; nhắc học sinh lưu mã. GĐ 2: lưu lên máy chủ. |
| Bộ lưu có ảnh chụp (dataURL) có thể chạm giới hạn ~5 MB | Thấp | Khi đầy, game bỏ ảnh để giữ tiến trình (có từ trước); mã sao lưu ngắn không kèm ảnh. |
| Google Fonts tải từ bên thứ ba (có từ trước) | Thấp | GĐ 2: tự lưu phông trong repo (giấy phép SIL OFL cho phép). |
| Chế độ kiểm thử `?test=1` lần đầu dựng 46 ảnh mẫu, chậm vài phút | Thấp (chỉ đội dự án) | Dựng ảnh sau khi trang tải xong (`docs/luong/YEU_CAU_TICH_HOP_B.md` mục 5). |
| Bundle JS ≈ 2 MB, lần đầu mở trên mạng yếu chậm | Thấp | Sau lần đầu đã có PWA; GĐ 2 có thể tách nhỏ mã theo màn. |

**Đề xuất cho giai đoạn 2** (theo đề bài): thử thách khi lặn (HS2), backend + đăng nhập ẩn danh (Firebase), chơi cùng lớp (HS4), nối lớp với ở nhà (HS5), ngân hàng câu hỏi có nhiều mức (GV1, GV5), trang kết quả cho giáo viên (GV2), trang tin cậy (GV7, TR3, TR4).
