# Báo cáo – Luồng C (Sổ tay & ảnh thật)

Nhánh `phase-1-C-journal` (tách từ `fe9afc3`). Không đẩy lên, không gộp vào `main`.

## 1. Đã làm

### 5.9 – Ảnh thật có giấy phép
- `src/core/license.ts` – chuẩn hóa giấy phép: chỉ nhận CC0, Public Domain, CC BY, CC BY-SA (mọi phiên bản/biến thể quốc gia); từ chối NC, ND, "All rights reserved", ©, GFDL, không rõ. `src/core/sciName.ts` – khớp tên khoa học đúng bậc loài (từ chối `sp.`, `cf.`, họ, phân loài).
- `scripts/images/fetch-species-images.ts` (+ `lib.ts`): iNaturalist `taxa` → `taxon_photos` → `default_photo`, bổ sung Wikimedia Commons (thể loại đúng tên loài, rồi tìm theo tên); tối đa 3 ứng viên; ≤ 1 request/giây mỗi máy chủ, thử lại khi 429/5xx; ảnh tải về để trong `scripts/images/.cache/` và chỉ xử lý bằng sharp; ra `public/species/<id>.webp` (800 px) + `<id>-thumb.webp` (240 px, < 30 KB); `src/data/image-credits.json` (đủ tác giả, giấy phép, link giấy phép, nguồn, "Đã thu nhỏ và chuyển sang WebP", `retrievedAt`, `verifiedByHuman: false`); `scripts/images/report.json`; `docs/DUYET_ANH.html`. Tham số `--only id1,id2`, `--html-only`; chạy lại an toàn (giữ ảnh đã duyệt, giữ ảnh cũ khi lỗi mạng, dọn ảnh mồ côi).
- `scripts/images/exclude.json` – loại tay 12 ảnh đạt giấy phép nhưng không hợp học sinh (xác chết ở chợ, máu, mẫu vật) hoặc không thấy con vật.
- Màn **"So sánh: Trong game – Ngoài đời"** (`src/ui/compare/`): `openCompare`, `maybeAutoCompare` (ô "Không tự hiện nữa"), `openImageCredits(ctx, back?)`, lớp phủ "Nguồn ảnh".

### 5.4 – Sổ tay 3 lớp
- `src/core/species.ts` – `toSpeciesView` đầy đủ (Sách Đỏ thận trọng, nguồn, manh mối, sao), `starTotals` (x/138), `buildClue`.
- `src/ui/Journal.ts` – lớp 1 thẻ nhanh (không cuộn ở 390×844), lớp 2 "Đọc thêm" (nội dung cũ + mục "Nguồn", gọi `LocalLog.readMore`), lớp 3 so sánh ảnh thật; tab "🔍 Chưa tìm thấy" + thẻ manh mối; tổng sao ở đầu Sổ tay; sao cao nhất trên thẻ lưới; nút "Báo lỗi nội dung" theo `src/data/contact.json` (đang trống → ẩn).
- i18n: `src/data/i18n/vi/journal.json`, `compare.json`; `SeaNeeds.ts`, `Ecosystem.ts` dùng `t()`.

## 2. Ảnh thật theo loài (41/46 có ảnh)

Nguồn: iNaturalist 22 ảnh (CC BY 12, CC BY-SA 10) · Wikimedia Commons 19 ảnh (CC BY-SA 13, CC BY 5, Public Domain 1). Không ảnh NC/ND/không rõ giấy phép.
Dung lượng: ảnh lớn tổng ≈ 2,38 MB (giới hạn 10 MB), ảnh nhỏ tổng ≈ 220 KB (mỗi ảnh < 30 KB). Tất cả `verifiedByHuman: false`.

| id | Tên khoa học | Nguồn | Giấy phép | Ảnh lớn | Ảnh nhỏ | Ứng viên |
|---|---|---|---|---|---|---|
| sa_sung | Sipunculus nudus | Commons | CC BY-SA 4.0 | 188 KB | 10 KB | 3 |
| sua_ro | Rhopilema esculentum | iNat | CC BY-SA 4.0 | 30 KB | 5 KB | 3 |
| ca_ngua_den | Hippocampus kuda | Commons | CC BY-SA 2.0 | 53 KB | 6 KB | 3 |
| sam_bien | Tachypleus tridentatus | iNat | CC BY 4.0 | 54 KB | 6 KB | 3 |
| bao_ngu_chin_lo | Haliotis diversicolor | Commons | CC BY-SA 3.0 | 74 KB | 6 KB | 3 |
| ca_heo_trang | Sousa chinensis | Commons | CC BY-SA 4.0 | 61 KB | 5 KB | 3 |
| **muc_ong** | Uroteuthis chinensis | — | **chưa có ảnh** | | | 0 |
| ca_duoi_bong | Hemitrygon akajei | iNat | CC BY-SA 4.0 | 64 KB | 5 KB | 3 |
| ca_song_cham_nau | Epinephelus coioides | iNat | CC BY-SA 4.0 | 93 KB | 7 KB | 3 |
| ca_khoang_co | Amphiprion ocellaris | Commons | CC BY-SA 3.0 | 42 KB | 7 KB | 3 |
| sao_bien_gai | Acanthaster planci | Commons | CC BY-SA 2.5 | 148 KB | 12 KB | 3 |
| ca_mao_tien | Pterois volitans | iNat | CC BY 4.0 | 30 KB | 5 KB | 3 |
| ca_mat_quy | Synanceia verrucosa | iNat | CC BY-SA 4.0 | 70 KB | 6 KB | 3 |
| oc_coi_dia_ly | Conus geographus | iNat | CC BY 4.0 | 27 KB | 4 KB | 3 |
| trai_tai_tuong | Tridacna squamosa | iNat | CC BY 4.0 | 109 KB | 12 KB | 3 |
| **bach_tuoc_dom_xanh** | Hapalochlaena sp. | — | **bỏ qua (chưa tới bậc loài)** | | | |
| ca_map_vay_den | Carcharhinus melanopterus | iNat | CC BY 4.0 | 28 KB | 3 KB | 3 |
| rua_doi_moi | Eretmochelys imbricata | iNat | CC BY-SA 4.0 | 81 KB | 9 KB | 3 |
| muc_nang | Sepia pharaonis | Commons | CC BY-SA 4.0 | 71 KB | 8 KB | 3 |
| ca_vet_dau_gu | Bolbometopon muricatum | iNat | CC BY 4.0 | 16 KB | 2 KB | 3 |
| duoi_o_dom | Aetobatus ocellatus | Commons | CC BY 4.0 | 20 KB | 2 KB | 3 |
| sao_bien_goi | Protoreaster nodosus | Commons | CC BY-SA 3.0 | 33 KB | 2 KB | 3 |
| hai_sam_den | Holothuria atra | Commons | CC BY-SA 4.0 | 127 KB | 8 KB | 3 |
| ca_dia | Siganus guttatus | Commons | CC BY 4.0 | 36 KB | 5 KB | 3 |
| ran_bien_khoanh | Hydrophis cyanocinctus | Commons | CC BY 4.0 | 134 KB | 2 KB | 1 |
| **sua_hop** | Chironex sp. | — | **bỏ qua (chưa tới bậc loài)** | | | |
| rua_xanh | Chelonia mydas | iNat | CC BY 4.0 | 110 KB | 10 KB | 3 |
| ca_heo_irrawaddy | Orcaella brevirostris | iNat | CC BY 4.0 | 52 KB | 6 KB | 3 |
| bo_bien | Dugong dugon | iNat | CC BY-SA 4.0 | 26 KB | 3 KB | 3 |
| muc_la | Sepioteuthis lessoniana | Commons | CC BY-SA 4.0 | 23 KB | 3 KB | 3 |
| ca_thu_vach | Scomberomorus commerson | Commons | CC BY 2.0 | 11 KB | 1 KB | 3 |
| ca_buom_chi | Chaetodon auriga | iNat | CC BY-SA 4.0 | 28 KB | 4 KB | 3 |
| ca_napoleon | Cheilinus undulatus | Commons | CC BY-SA 3.0 | 77 KB | 7 KB | 3 |
| ca_ngu_vay_vang | Thunnus albacares | iNat | CC BY-SA 4.0 | 20 KB | 3 KB | 3 |
| ca_co | Istiophorus platypterus | Commons | CC BY-SA 4.0 | 53 KB | 4 KB | 3 |
| duoi_manta | Mobula birostris | iNat | CC BY-SA 4.0 | 17 KB | 2 KB | 3 |
| ca_map_dau_bua | Sphyrna lewini | iNat | CC BY 4.0 | 18 KB | 3 KB | 3 |
| ca_nham_voi | Rhincodon typus | iNat | CC BY 4.0 | 26 KB | 3 KB | 3 |
| **ca_den_long** | Myctophidae | — | **bỏ qua (tên cấp họ)** | | | |
| **ca_riu_bien** | Sternoptychidae | — | **bỏ qua (tên cấp họ)** | | | |
| ca_can_cau | Melanocetus johnsonii | iNat | CC BY-SA 4.0 | 16 KB | 2 KB | 2 |
| bo_bien_khong_lo | Bathynomus jamesi | Commons | CC BY-SA 4.0 | 78 KB | 5 KB | 1 |
| ca_map_sau_mang | Hexanchus griseus | Commons | Public Domain | 21 KB | 4 KB | 3 |
| rua_da | Dermochelys coriacea | iNat | CC BY 4.0 | 96 KB | 9 KB | 3 |
| oc_anh_vu | Nautilus pompilius | Commons | CC BY 2.0 | 43 KB | 6 KB | 3 |
| hai_sam_vu | Holothuria whitmaei | iNat | CC BY 4.0 | 133 KB | 9 KB | 3 |

**Chưa có ảnh (5):** `muc_ong` (không có ảnh giấy phép phù hợp), `bach_tuoc_dom_xanh`, `sua_hop`, `ca_den_long`, `ca_riu_bien` (tên khoa học chưa tới bậc loài – không đoán). Màn so sánh hiện "Chưa có ảnh thật – đang cập nhật".

## 3. Kiểm tra

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | đạt |
| `npm test` (Vitest) | **178/178 đạt** (8 file). Của luồng C: `license.test.ts`, `sciName.test.ts`, `species.test.ts` (14), `scripts/images/lib.test.ts` (18), `scripts/images/imageCredits.test.ts` (7: ảnh ↔ ghi nguồn, chỉ WebP, ảnh lớn < 10 MB, ảnh nhỏ < 30 KB, đủ trường, giấy phép hợp lệ, không email, đúng loài bậc loài) |
| `npm run validate:data` | đạt ("✓ Dữ liệu hợp lệ"; các cảnh báo "cần kiểm chứng" có sẵn từ trước) |
| `npm run build` | đạt |
| `PW_PORT=4183 npx playwright test tests/e2e/journal.spec.ts tests/e2e/compare.spec.ts` | **18/18 đạt** (9 test × desktop 1366×768 + mobile 390×844) |
| `prettier --check` (file của luồng C) | đạt (`src/core/i18n.ts`, `save.ts`, `types.ts` lệch định dạng từ trước, không thuộc luồng C) |

Lần chạy e2e đầu có 2 test desktop quá 120 s vì máy đang chạy e2e của nhánh khác (cùng test đạt ở mobile) → đặt thời gian mỗi test 240 s; lần chạy cuối đạt hết.

## 4. Cách tự kiểm tra

1. `npm run typecheck && npm test && npm run validate:data && npm run build`
2. `PW_PORT=4183 npx playwright test tests/e2e/journal.spec.ts tests/e2e/compare.spec.ts` (Edge; đặt `PW_CHANNEL=chrome` nếu không có Edge).
3. Mở `docs/DUYET_ANH.html` bằng trình duyệt: mỗi loài một ô, ảnh chính + tối đa 2 ảnh thay thế, tác giả/giấy phép/nguồn, lý do loại.
4. Trong game: Sổ tay → bấm loài đã gặp → thẻ nhanh → "So sánh với ảnh thật"; tab "🔍 Chưa tìm thấy"; tổng sao ở đầu Sổ tay.
5. Lấy lại ảnh một loài: `npx tsx scripts/images/fetch-species-images.ts --only <id>` (cần mạng). Chỉ dựng lại trang duyệt: `--html-only`.

## 5. Chưa làm / giới hạn

- **Chưa có người thật duyệt ảnh** (`verifiedByHuman` đều `false`) – việc của nhóm trước khi nộp.
- `maybeAutoCompare` (tự hiện sau thẻ loài mới trong lượt lặn) chưa có e2e riêng: cần chụp được loài trong lượt lặn; đã kiểm tra bằng kiểu và đọc mã. Màn so sánh dùng chung đã có e2e.
- `openImageCredits(ctx)` chưa được App gọi (xem `YEU_CAU_TICH_HOP_C.md`); nội dung danh sách nguồn ảnh đã có e2e qua lớp phủ.
- Câu "không sử dụng ảnh chụp" ở màn "Nguồn dữ liệu & Kê khai AI" và README cần agent chính sửa.
- `tools/playtest-conservation.ts` dùng bộ chọn của thẻ chi tiết cũ – cần cập nhật khi tích hợp.
