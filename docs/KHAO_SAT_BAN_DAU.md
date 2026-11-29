# Khảo sát ban đầu (Bước 0) – 26/11/2026

Khảo sát trên nhánh `main` tại commit `bfb4f7f` ("Thêm chế độ kiểm thử"), trước khi sửa gì.

## 1. Công cụ và cách deploy

| Mục | Hiện trạng |
|---|---|
| Phaser | **3.90** (`package.json`: `^3.90.0`). Mọi API trong giai đoạn 1 viết theo Phaser 3. |
| Build tool | **Vite 8** (rolldown), `vite.config.ts`; `base: '/lan-sau-bien-viet/'` |
| TypeScript | **7.0.2** (bản biên dịch native): `tsc --noEmit` chạy được, nhưng gói không có JS API → không dùng được typescript-eslint (xem rủi ro R1) |
| Deploy | GitHub Actions `.github/workflows/deploy.yml`: push lên `main` → `npm ci` → `npm run build` → đưa `dist/` lên GitHub Pages |
| Kiểm thử có sẵn | Không có unit test. Có các script chơi thử tự động bằng `playwright-core` + Edge (`tools/playtest*.ts`, cần dev server). |
| Build | `npm install` + `npm run build` chạy được ngay, không phải sửa gì. Bản dev chạy ở `http://127.0.0.1:5173/lan-sau-bien-viet/`. |

## 2. Dữ liệu và luồng chơi hiện có

- **46 loài** trong `src/data/species.json` (Bắc Bộ 9, miền Trung 13, miền Nam 10, khơi xa 14). Trường: `id, nameVi, nameSci, nameEn, region, tier, rarity (thuong_gap|it_gap|hiem|huyen_thoai), danger, iucn, sizeCm, behavior, ecosystem, redBookVN, visual, appearance, description, funFact, ecoRole`; tùy chọn `dangerNote` (16 loài), `conservation` (20 loài), `needsVerification` (10 loài). Kiểu TS ở `src/data/types.ts`. Không có nguồn tham khảo riêng từng loài – nguồn chung ghi ở README và màn "Nguồn dữ liệu & Kê khai AI" (IUCN Red List, FishBase, WoRMS, Sách Đỏ Việt Nam).
- 4 tên khoa học không ở bậc loài: `Hapalochlaena sp.` (bạch tuộc đốm xanh), `Chironex sp.` (sứa hộp), `Myctophidae` (cá đèn lồng – họ), `Sternoptychidae` (cá rìu biển – họ).
- **Lưu tiến trình:** `src/systems/Save.ts`, khóa localStorage `lan-sau-save-v1` (chế độ `?test=1` dùng `lan-sau-save-v1_test`). Dữ liệu `{ version: 1, research, researchTotal, green, species{id:{count,bestStars,photo(dataURL JPEG 300×210),firstSeen}}, upgrades, achievements, stats{…}, settings{…}, tutorialDone }`. Có try/catch; khi đầy bộ nhớ thì bỏ ảnh. Không có hàm migrate thật (chỉ trộn với giá trị mặc định).
- **Chế độ lớp học:** `src/ui/Classroom.ts` + `src/systems/Quiz.ts`. Giáo viên chọn vùng/tầng → học sinh lặn 1 lượt → 5 câu trắc nghiệm sinh tự động từ `species.json` (tên loài qua hình, mức nguy hiểm, IUCN, "Bạn có biết?", cách tìm, vùng sống) + 1 câu kỹ năng an toàn cố định. Không có hẹn giờ, link, QR.
- **Điểm Xanh:** cộng khi nhặt rác (+5), trừ khi va san hô (−3, chờ 2,5 giây giữa hai lần) và khi làm loài hiếm hoảng (−5). **Chỉ được hiển thị, chưa tiêu vào đâu.** Nâng cấp thiết bị (bình oxy, chân vịt, ống kính macro, máy quét, đèn, tàu lặn) trả bằng **Điểm Nghiên cứu** (`src/config.ts` → `UPGRADES`, màn `App.upgrades()`).
- **Màn hình (DOM trên canvas Phaser):** tiêu đề, bản đồ, lặn (HUD), Sổ tay + thẻ chi tiết + "Biển Đông cần chúng", tổng kết, nâng cấp, thành tựu, nguồn & kê khai AI, cài đặt, lớp học, trắc nghiệm. Một scene Phaser duy nhất `DiveScene` (cũng làm nền động cho màn tiêu đề).
- **Điều khiển:** bàn phím/chuột (`src/ui/controls.ts`); cảm ứng: joystick ảo + 6 nút (Đèn, Quét, Tăng tốc, Nổi lên, Sổ tay, Chụp) chỉ hiện trên thiết bị cảm ứng. Chụp ảnh bằng **khung ngắm** đặt trước mặt thợ lặn (chuột: theo con trỏ). Không dùng `setInteractive` cho sinh vật. Có hướng dẫn 6 bước trong lượt lặn đầu (`DiveScene` `TUTORIAL`). Chưa có gợi ý xoay ngang.
- **Hiệu năng:** hình SVG được "nướng" thành texture khi vào lượt lặn, chỉ các loài của vùng/tầng đó (`src/art/rasterize.ts`) → đã tải theo vùng. Ảnh nhỏ màn "Biển Đông cần chúng" đã vẽ sẵn WebP (`public/thumbs/`, 268 KB). Bundle: `index` 825 KB + `phaser` 1,2 MB (chưa nén).
- **Số ngẫu nhiên:** `rng()` xorshift trong `src/art/style-bible.ts`; seed lượt lặn = `Date.now() & 0xffff` (không theo ngày).

## 3. Trạng thái 19 mã vấn đề

Cột "Sau GĐ 1" cập nhật ngày 27/11/2026, sau khi gộp 5 luồng vào nhánh `phase-1` (chi tiết: `docs/BAO_CAO_GIAI_DOAN_1.md`). Cột "Sau GĐ 2" cập nhật ngày 28/11/2026, sau khi gộp 4 luồng F–I vào nhánh `phase-2` (chi tiết: `docs/BAO_CAO_GIAI_DOAN_2.md`).

| Mã | Ban đầu | Bằng chứng (file) | Sau GĐ 1 (27/11/2026) | Sau GĐ 2 (28/11/2026) |
|---|---|---|---|---|
| HS1 | Một phần | Có 18 thành tựu (`src/data/achievements.json`), chấm 1–3★ theo chất lượng (`DiveScene.grade`). Không có nhiệm vụ ngày, chuỗi ngày, cửa hàng; Điểm Xanh chưa dùng (`src/ui/App.ts` chỉ hiển thị). | **Xong phần GĐ 1** – ảnh 3★ `scorePhoto` (tổng x/138), ngày/đêm theo giờ máy, "tin đồn hôm nay", 3 nhiệm vụ ngày + chuỗi ngày, 20 huy hiệu JSON, cửa hàng Điểm Xanh (oxy, đèn, chân vịt) + "Rạn san hô của tôi". Cốt truyện, sự kiện: GĐ 3. | Như GĐ 1 (cốt truyện, sự kiện: GĐ 3). |
| HS2 | Một phần | Oxy giảm theo thời gian, nhanh hơn khi tăng tốc; hết oxy tự nổi giữ ảnh (`DiveScene.updateDiver/endDive`); loài nhút nhát hoảng khi lao tới (`src/systems/Behavior.ts`); va san hô trừ điểm có thời gian chờ; Tầng 3 tối + đèn (`src/shaders/WaterFX.ts`). Thiếu: test, dòng chảy, lặn nhanh, seed theo lượt. | Như cũ (GĐ 2). GĐ 1 chỉ thêm: sinh vật vùi cát nhô lên, sinh vật tò mò bơi lại gần khi thợ lặn đứng yên (để đạt 3★); bãi lặn đổi theo ngày + số lượt. | **Xong** – oxy giảm nhanh hơn khi bơi nhanh, hết oxy tự nổi giữ ảnh + rác; loài nhút nhát bỏ chạy theo ngưỡng tốc độ + bán kính; va san hô trừ Điểm Xanh (không âm) có thời gian chờ; tầng 3 vòng sáng theo cấp đèn; vùng dòng chảy; vị trí sinh vật/rác theo seed lượt lặn; Lặn nhanh tới tầng đã khám phá. 69 unit test `src/core/dive/`. |
| HS3 | Một phần | Thẻ chi tiết dài nhiều mục (`src/ui/Journal.ts` `detail()`); loài chưa gặp có gợi ý hệ sinh thái + hành vi. Chưa có thẻ nhanh / "Đọc thêm" / màn manh mối. | **Xong** – thẻ nhanh (không cần cuộn ở 390×844) → "Đọc thêm" → Nguồn; màn manh mối cho loài chưa chụp; đếm ẩn danh số lần mở "Đọc thêm". | Như GĐ 1 (thêm nút thẻ ảnh + "Thách bạn" trên thẻ nhanh). |
| HS4 | Chưa có | Không có lớp, bạn bè, xếp hạng. | Chưa có (GĐ 2). | **Xong (chạy trên emulator – chưa có dự án Firebase thật)** – vào lớp bằng mã + biệt danh (bộ lọc `src/core/filter.ts`), mục tiêu chung + thanh tiến độ cả lớp, bảng xếp hạng giữa các lớp (giáo viên bật, mặc định tắt), thẻ ảnh PNG, link `?challenge=`, 8 biểu tượng cổ vũ ở mốc, không chat. |
| HS5 | Chưa có | — | Chưa có (GĐ 2). | **Xong** – loài bí ẩn (mở khi xong nhiệm vụ tiết học, chỉ hiện khi chơi thường), bài về nhà 10 phút ghi vào `results`, chứng nhận "Nhà nghiên cứu biển nhí" PNG + trang in (chỉ biệt danh). |
| HS6 | Một phần | Lưu có try/catch nhưng không migrate, không sao lưu (`src/systems/Save.ts`); có joystick + nút cảm ứng (`src/ui/controls.ts`), chưa có vùng chạm mở rộng, chậm khi ngắm, hướng dẫn lần đầu riêng, gợi ý xoay ngang. | **Xong** – mã sao lưu (CRC32, base64url UTF-8, migrate v1→v2) + file .txt; nút ≥ 48 px, vùng chạm mở rộng (`setInteractive`), chạm để ngắm, chậm 50% khi ngắm, hướng dẫn lần đầu ~30 giây, gợi ý xoay ngang, FPS trong `docs/HIEU_NANG.md`. Không làm texture atlas (lý do trong `HIEU_NANG.md`). | Như GĐ 1; dữ liệu lưu lên v3 (migrate v2 → v3 có test, mã sao lưu `LSBV2.` cũ vẫn nhập được). |
| HS7 | Chưa có | Toàn bộ hình vẽ bằng mã; ảnh Wikimedia chỉ dùng tham khảo khi vẽ (`docs/THAM_KHAO_ANH.md`, `references/` không commit). | **Xong** – 41/46 loài có ảnh thật CC BY/CC BY-SA/PD (iNaturalist, Commons), màn "So sánh: Trong game – Ngoài đời", trang "Nguồn ảnh". 5 loài chưa có ảnh (lý do trong `NOI_DUNG_CAN_XAC_MINH.md`). Nhóm đã duyệt đúng loài cả 41 ảnh ngày 27/11/2026. | Như GĐ 1. |
| GV1 | Một phần | 5 câu sinh tự động (`src/systems/Quiz.ts`), không sửa được, không có ngân hàng. | Như cũ (GĐ 2). GĐ 1 có thêm bộ 10 câu kiểm tra trước/sau cố định (`reviewed: false`). | **Xong** – ngân hàng 278 câu sinh từ dữ liệu loài có sẵn (`reviewed: false`), trang tạo đề (lọc vùng/mức độ/dạng câu, câu tự soạn, nhập CSV báo lỗi đúng số dòng), xáo câu + đáp án theo `uid + quizId`. |
| GV2 | Chưa có | — | Chưa có (GĐ 2). GĐ 1 chỉ có CSV của từng máy (mục 5.8), chưa phải trang kết quả cho giáo viên. | **Xong** – trang kết quả theo lớp (biệt danh, điểm, thời gian, ngày), câu sai nhiều nhất, loài ít người tìm thấy, cờ "nghi bấm bừa" (< 3 giây/câu), xuất CSV UTF-8 có BOM. |
| GV3 | Một phần | Chế độ lớp học (`src/ui/Classroom.ts`) nhưng không hẹn giờ, không link/QR, không chiếu chung, không chạy offline. | **Xong** – `?mode=lesson` (đồng hồ, khóa vùng/cửa hàng, tổng kết + 5 câu), trang tạo tiết học + mã QR, `?mode=projector`, PWA chơi khi mất mạng + "Có bản mới – tải lại". | Như GĐ 1. |
| GV4 | Một phần | Màn "Nguồn dữ liệu & Kê khai AI" có nguồn chung; `src/data/credits.json` còn trống; không có giáo án, người thẩm định. | **Xong phần GĐ 1** – trang "Nguồn và thẩm định" (người thẩm định: "Đang chờ thẩm định"), 7 tài liệu `docs/giao-vien/` (bản nháp). Nút "Báo lỗi nội dung" **ẩn** vì chưa có email nhóm. | Như GĐ 1, thêm `docs/giao-vien/huong-dan-lop-hoc.md` và `mau-cau-hoi.csv`. |
| GV5 | Chưa có | Câu hỏi chỉ mức nhận biết. | Chưa có (GĐ 2). | **Xong** – 3 mức (nhận biết 164, thông hiểu 70, vận dụng 44 câu) × 3 dạng (`mcq4`, `true_false_4` chấm từng mệnh đề, `short_answer`). Câu vận dụng liệt kê trong `NOI_DUNG_CAN_XAC_MINH.md`. |
| GV6 | Một phần | Có 4 hệ sinh thái + mối đe dọa (`src/data/ecosystems.json`, `src/ui/SeaNeeds.ts`) – nối được với đa dạng sinh học, môi trường; chưa có bản đồ bài học. | **Xong phần GĐ 1** – `docs/giao-vien/ban-do-bai-hoc.md` nối nhiệm vụ với đa dạng sinh học, hệ sinh thái, bảo vệ môi trường (cột tên bài để GV điền). | Như GĐ 1. |
| GV7 | Chưa có | — | Chưa có (GĐ 2). | **Xong phần code** – thư gửi phụ huynh (trang in được `?mode=parents` + `docs/giao-vien/thu-phu-huynh.md`, bản nháp cần giáo viên duyệt). |
| TR1 | Chưa có | — | **Xong phần GĐ 1** – trang "Các gói" (Cơ bản, Lớp học, Trường học, Trưng bày), không ghi giá. Định giá: GĐ 3. | Như GĐ 1 (định giá: GĐ 3, chỉ khi nhóm đưa bảng giá). |
| TR2 | Chưa có | — | **Xong phần GĐ 1** – đo lường cục bộ ẩn danh, CSV UTF-8 có BOM (`?research=1`), `?mode=pretest`/`posttest`. Chưa mở thử bằng Excel thật (máy không có Excel; cách kiểm tra tay trong `docs/luong/BAO_CAO_E.md`). | Như GĐ 1. |
| TR3 | Một phần | Không có backend, không thu dữ liệu cá nhân; chưa có trang quyền riêng tư. | Một phần – không backend, không thu dữ liệu định danh, ghi chú khóa lưu cục bộ trong tài liệu GV. Trang quyền riêng tư đầy đủ: GĐ 2. | **Xong phần code** – Firestore Security Rules (72 test trên emulator), trang Quyền riêng tư, rời lớp / xóa lớp có xác nhận, `docs/HUONG_DAN_KY_THUAT.md` cho đội kế thừa. Còn: nhóm tạo dự án Firebase thật. |
| TR4 | Chưa có | 10 loài `needsVerification: true`. | Một phần – có chỗ ghi người thẩm định (`src/data/reviewers.json`, đang trống). Thẩm định thật là việc ngoài code (GĐ 2). | Một phần – chỗ ghi tên chuyên gia đã có; vẫn chờ thẩm định thật (việc ngoài code). |
| TR5 | Chưa có | Chỉ tiếng Việt, chuỗi viết cứng trong mã. | Một phần – khung i18n (`src/data/i18n/vi/*.json`), chữ mới đi qua i18n; vẫn chỉ tiếng Việt (GĐ 3). | Như GĐ 1 (GĐ 3). |

## 4. Rủi ro kỹ thuật

- **R1 – TypeScript 7 không có JS API:** typescript-eslint chỉ hỗ trợ TS < 6.1 → không cài ESLint; kiểm tra tĩnh bằng `tsc --noEmit` (strict, noUnusedLocals) + Prettier cho mã mới.
- **R2 – Ảnh chụp lưu dạng dataURL trong localStorage** (~10–20 KB/ảnh): đủ 46 loài ~0,5–1 MB, gần giới hạn 5 MB trên một số trình duyệt; mã sao lưu có ảnh sẽ rất dài → mã dán tay bỏ ảnh, file .txt giữ ảnh.
- **R3 – 4 tên khoa học không ở bậc loài** → không tìm ảnh thật đúng loài, phải để người duyệt.
- **R4 – 10 loài cần kiểm chứng** + `redBookVN` của nhiều loài là "dự kiến" (theo `DU_LIEU_BAO_TON.json`).
- **R5 – Đổi luật chấm sao** (mục 5.3) có thể làm điểm sao khác bản cũ: ảnh/sao đã có của người chơi giữ nguyên, không hạ.
- **R6 – Không tìm thấy email của nhóm** trong mã, README, dữ liệu, màn giới thiệu → nút "Báo lỗi nội dung" phải ẩn.
- **R7 – Google Fonts tải từ bên thứ ba** (có từ trước): khi offline chưa cache thì dùng phông dự phòng.
- **R8 – Màn hình điện thoại dọc 390×844:** HUD và nút cảm ứng thiết kế cho màn ngang.
- **R9 – Bundle lớn** (≈2 MB JS chưa nén) → PWA precache ≈2,2 MB; lần đầu mở trên mạng yếu vẫn chậm.

## 5. Kế hoạch giai đoạn 1 (đã điều chỉnh theo hiện trạng)

- **Không làm lại:** oxy, loài nhút nhát, phạt va san hô, joystick/nút cảm ứng, chế độ lớp học 5 câu, nâng cấp bằng Điểm Nghiên cứu, thành tựu cũ, hướng dẫn trong lượt đầu.
- **5.1** Mã sao lưu + migrate v1→v2 (giữ khóa `lan-sau-save-v1`).
- **5.2** Sửa kích thước nút ≥ 48 px, vùng chạm mở rộng cho sinh vật (bấm để ngắm nhanh), sinh vật trong khung chậm 50% khi ngắm, gợi ý xoay ngang, màn hướng dẫn lần đầu ~30 giây, đo FPS.
- **5.3** Luật sao mới `scorePhoto`, ngày/đêm, "tin đồn hôm nay", nhiệm vụ ngày + streak, huy hiệu JSON, **cửa hàng Điểm Xanh** (món mới + "Rạn san hô của tôi"), seed vị trí theo ngày + số lượt.
- **5.4** Sổ tay 3 lớp (thẻ nhanh → Đọc thêm → Nguồn) + màn manh mối.
- **5.5** `?mode=lesson`, trang tạo tiết học + QR, `?mode=projector`, PWA.
- **5.6–5.8** Trang Nguồn và thẩm định, tài liệu giáo viên (bản nháp), trang Các gói, đo lường cục bộ + CSV + pretest/posttest.
- **5.9** Script tải ảnh thật có giấy phép (iNaturalist → Wikimedia Commons), màn So sánh, trang Nguồn ảnh.
