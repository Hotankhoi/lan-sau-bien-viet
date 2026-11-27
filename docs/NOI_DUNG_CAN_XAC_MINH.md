# Nội dung cần xác minh

Danh sách các chỗ đang để `CAN_XAC_MINH`, hiện "Đang cập nhật" trên giao diện, hoặc nội dung sinh tự động chưa được người có chuyên môn duyệt.
Không ai được tự điền số liệu/khoa học khi chưa có nguồn. Khi xác minh xong: sửa dữ liệu, ghi ngày vào `lastVerified`, xóa dòng ở đây.

## 1. Có từ trước giai đoạn 1

| Loài / mục | Trường | Lý do |
|---|---|---|
| 10 loài có `needsVerification: true` trong `src/data/species.json` (xem `npm run validate:data`) | nhiều trường | Đội dự án đã đánh dấu cần kiểm chứng từ trước. |
| Mọi loài | `redBookVN` | `DU_LIEU_BAO_TON.json` ghi rõ giá trị là "dự kiến", phải tra Sách Đỏ Việt Nam (2007). |
| Rùa da, ốc anh vũ, hải sâm vú | `iucn`, `redBookVN` | Loài thêm sau, chưa tra lại (REPORT.md). |
| Mọi loài | `activeTime` (ngày/đêm) | Chưa có dữ liệu → để mặc định `"both"` (xuất hiện cả ngày lẫn đêm). |
| Mọi loài | `sources` riêng, `lastVerified` | Chưa có nguồn riêng từng loài → hiện danh sách nguồn chung của dự án; ngày thẩm định = chưa có. |

## 2. Phát sinh trong giai đoạn 1

Gộp từ ghi chép của từng luồng (`docs/luong/CAN_XAC_MINH_<X>.md`). Tóm tắt việc lớn nhất:
- **41 ảnh thật** chưa có người thật xác nhận đúng loài (`verifiedByHuman: false`) → `docs/DUYET_ANH.html`.
- **5 loài chưa có ảnh thật** (mực ống; 2 tên mới tới bậc giống; 2 tên cấp họ) → hiện "Chưa có ảnh thật – đang cập nhật".
- **10 câu kiểm tra trước/sau** và câu hỏi chiếu chung `reviewed: false` → giáo viên duyệt.
- **Tài liệu giáo viên** `docs/giao-vien/` là bản nháp → giáo viên bộ môn duyệt.
- **Người thẩm định** `src/data/reviewers.json` trống → mọi loài hiện "Đang chờ thẩm định".

<!-- BEGIN CAC_LUONG -->

### Luồng A – Lõi (sao lưu, nhiệm vụ, chuỗi ngày, huy hiệu, cửa hàng Xanh)

_(gộp từ `docs/luong/CAN_XAC_MINH_A.md`)_

Luồng A không thêm kiến thức khoa học mới. Mọi nội dung về loài đều lấy từ `src/data/species.json` / `ecosystems.json` sẵn có. Những chỗ **phụ thuộc** vào dữ liệu chưa xác minh:

| Chỗ dùng | Trường dữ liệu | Lý do cần xác minh |
|---|---|---|
| Huy hiệu "Bạn của loài cần bảo vệ" (5 loài), "Người đồng hành bảo tồn" (10 loài) | `redBookVN`, `iucn` (qua `isProtected` có sẵn: IUCN VU/EN/CR hoặc Sách Đỏ VN) – hiện 19/46 loài | Nhiều giá trị `redBookVN` đang là "dự kiến" (xem `DU_LIEU_BAO_TON.json`, rủi ro R4 trong `docs/KHAO_SAT_BAN_DAU.md`). Nếu danh sách đổi, số loài của nhóm đổi theo; mốc 5 và 10 vẫn đạt được khi nhóm còn ≥ 10 loài (có test kiểm tra). |
| 4 huy hiệu hệ sinh thái ("Ghi nhận cả N loài sống ở …") | `ecosystem` của từng loài (16 rạn san hô, 15 cỏ biển, 9 biển khơi, 6 biển sâu) | Việc xếp loài vào hệ sinh thái là của dữ liệu gốc; số N trong mô tả tự tính theo dữ liệu. |
| "Tin đồn hôm nay" (gợi ý vùng, tầng, hệ sinh thái của loài hiếm) | `region`, `tier`, `ecosystem`, `rarity = "hiem"` | Lấy nguyên từ dữ liệu; không thêm mô tả nào khác. |

Không gắn nhận định khoa học cho đồ trang trí rạn san hô (mô tả chỉ là "Đồ trang trí cho rạn của bạn."), cũng không cho hình vẽ rạn (cá, san hô vẽ cách điệu).

### Luồng C – Sổ tay 3 lớp, ảnh thật

_(gộp từ `docs/luong/CAN_XAC_MINH_C.md`)_

Không có chữ nào về loài do luồng C tự viết: Sổ tay, thẻ nhanh, manh mối và màn so sánh chỉ lấy từ `src/data/species.json`. Chỗ thiếu dữ liệu hiện **"Đang cập nhật"** (`t('common.updating')`).

#### 1. Ảnh thật

| Loài (id) | Tên khoa học | Vấn đề | Cần làm |
|---|---|---|---|
| `muc_ong` | *Uroteuthis chinensis* | **Chưa có ảnh**: iNaturalist chỉ có ảnh CC BY-NC (bị loại); Commons chỉ có ảnh mực ở chợ/món ăn/mẫu vật. | Tìm ảnh CC0/CC BY/CC BY-SA mực sống, hoặc nhờ tác giả cấp phép; chạy lại `npx tsx scripts/images/fetch-species-images.ts --only muc_ong`. |
| `bach_tuoc_dom_xanh` | *Hapalochlaena sp.* | Tên chưa tới bậc loài → không tìm ảnh (không đoán loài). | Chuyên gia xác định loài cụ thể có ở Việt Nam rồi sửa `nameSci` (luồng sở hữu `species.json`); luồng C không đoán. |
| `sua_hop` | *Chironex sp.* | Như trên. | Như trên. |
| `ca_den_long` | Myctophidae (họ) | Tên cấp họ. | Nếu muốn có ảnh: chuyên gia chọn một loài đại diện có ở Biển Đông và sửa `nameSci`. |
| `ca_riu_bien` | Sternoptychidae (họ) | Tên cấp họ. | Như trên. |
| **41 loài có ảnh** | | `verifiedByHuman: false` – máy đã lọc giấy phép + tên loài, tôi đã xem bằng mắt, nhưng **chưa có người thật đối chiếu đúng loài**. | Mở `docs/DUYET_ANH.html`, đối chiếu từng ảnh, đổi `verifiedByHuman` thành `true` trong `src/data/image-credits.json` (chạy lại script sẽ giữ nguyên ảnh đã duyệt). |

##### Ảnh nên được người duyệt xem kỹ

| Loài | Lý do |
|---|---|
| `ran_bien_khoanh` (*Hydrophis cyanocinctus*) | Chỉ 1 ứng viên; rắn nằm trên bãi cát cạnh một con cá – kiểm tra đúng loài và có phù hợp không. |
| `bo_bien_khong_lo` (*Bathynomus jamesi*) | Chỉ 1 ứng viên; mẫu vật trong bể. |
| `ca_can_cau` (*Melanocetus johnsonii*) | Ảnh chính (iNat) là mẫu vật bảo tàng; ứng viên 2 (Commons) thấy rõ "cần câu" hơn – có thể đổi bằng cách thêm ảnh 1 vào `exclude.json`. |
| `oc_coi_dia_ly` (*Conus geographus*) | Ảnh vỏ ốc – kiểm tra có thấy con vật sống không. |
| `sao_bien_goi` (*Protoreaster nodosus*) | Mẫu vật nền trắng. |
| `trai_tai_tuong` (*Tridacna squamosa*) | Có chữ ký "© Dan Schofield" in trên ảnh; giấy phép CC BY 4.0 vẫn cho dùng, ghi nguồn đầy đủ. |
| `ca_heo_trang` (*Sousa chinensis*) | Kiểm tra đúng loài (ảnh lần chạy 2 khác lần chạy 1). |
| `duoi_o_dom` (*Aetobatus ocellatus*) | Ảnh Ifremer (tên file ghi *Aetobatus ocellatus*) – kiểm tra đúng loài; các ảnh mẫu vật đã bị loại tay. |
| `ca_thu_vach` (*Scomberomorus commerson*) | Ảnh gốc nhỏ (11 KB sau nén) – xem có đủ rõ không. |

#### 2. Thông tin loài hiển thị "Đang cập nhật"

| Phạm vi | Trường | Hiển thị | Lý do |
|---|---|---|---|
| 34 loài có `redBookVN: false` | Sách Đỏ VN | "Sách Đỏ VN: Đang cập nhật" | `docs/NOI_DUNG_CAN_XAC_MINH.md`: giá trị Sách Đỏ của mọi loài là "dự kiến"; chưa tra thì không khẳng định "không có trong Sách Đỏ". |
| 12 loài có `redBookVN: true` | Sách Đỏ VN | "Sách Đỏ VN · dự kiến" | Như trên – cần tra Sách Đỏ Việt Nam (2007), thêm `lastVerified` thì sẽ hiện "Có"/"Không". |
| Cả 46 loài | Nguồn riêng của loài | Nguồn chung của dự án (IUCN Red List, FishBase, WoRMS, Sách Đỏ Việt Nam) | `species.json` chưa có trường `sources`. |
| Cả 46 loài | Ngày kiểm chứng | "Ngày kiểm chứng: Đang cập nhật" | `species.json` chưa có `lastVerified`. |

Khi luồng sở hữu dữ liệu thêm `sources` / `lastVerified` (trường tùy chọn) vào `species.json`, `toSpeciesView` (`src/core/species.ts`) tự dùng – không cần sửa giao diện.

### Luồng E – Đo lường, trang Nguồn/Các gói, tài liệu giáo viên

_(gộp từ `docs/luong/CAN_XAC_MINH_E.md`)_

Không ai tự điền nội dung khoa học/người thẩm định khi chưa có nguồn. Khi xác minh xong: sửa dữ liệu, xóa dòng ở đây.

#### 1. Bộ 10 câu bài kiểm tra trước/sau – `src/data/prepost-questions.json` (tất cả `reviewed: false`)

Câu sinh tự động bằng mẫu câu của Chế độ lớp học (`src/systems/Quiz.ts`) từ `species.json`. Giáo viên bộ môn duyệt từng câu (bản dễ đọc + ô đánh dấu: `docs/giao-vien/bai-kiem-tra-truoc-sau.md`), sửa trực tiếp file JSON (giữ `id`, nên giữ số lựa chọn), đặt `"reviewed": true`, rồi chạy `npx tsx scripts/prepost/build-prepost.ts --doc`. **Duyệt xong trước đợt thử nghiệm, không sửa giữa chừng.**

| Mã câu | Cần xem lại |
|---|---|
| `pp-iucn-ca_map_vay_den`, `pp-iucn-rua_xanh` | (1) Câu dẫn "Theo **Sách Đỏ IUCN**…" là mẫu câu cũ – tên đúng là "Danh sách Đỏ IUCN" (IUCN Red List); dễ nhầm với Sách Đỏ Việt Nam. (2) Đối chiếu tình trạng IUCN hiện hành: cá mập vây đen = VU, rùa xanh = EN (theo `species.json`). |
| `pp-fact-ca_buom_chi` | 2 đáp án nhiễu nhắc tên loài khác ("Napoleon…", "…cá cần câu…") → học sinh loại trừ dễ. Nên thay bằng đáp án nhiễu không nêu tên loài. |
| `pp-habitat-sam_bien` | Hỏi "Trong game, … sống ở vùng biển nào?" – là thông tin **trong game** (vùng game xếp loài), giáo viên quyết định có dùng để đo kiến thức không. |
| `pp-behavior-ran_bien_khoanh` | Đáp án là gợi ý cách tìm **trong game** ("Bơi lượn quanh rạn – kiên nhẫn quan sát"), một số lựa chọn nhắc thiết bị trong game. Cân nhắc thay bằng câu khác. |
| `pp-danger-sua_ro`, `pp-danger-ca_mao_tien` | Mức "Cẩn thận" / "Nguy hiểm" là thang phân loại của game; đối chiếu với mô tả nguy hiểm thực tế (`dangerNote`). |
| `pp-name-rua_doi_moi`, `pp-name-ca_co` | Hình là hình **vẽ bằng mã** trong game – kiểm tra hình đủ đặc điểm nhận dạng. |
| `pp-safety` | Nội dung an toàn (không chạm, lên bờ, báo người lớn, gọi 115) – giáo viên xác nhận phù hợp. |

#### 2. Người thẩm định – `src/data/reviewers.json`

| Mục | Trường | Lý do |
|---|---|---|
| Toàn bộ nội dung + 46 loài | `global`, `species` | Chưa có người thẩm định → trang "Nguồn và thẩm định" hiện "Đang chờ thẩm định". Chỉ điền khi người thẩm định thật đồng ý ghi tên. |

#### 3. Tài liệu giáo viên – `docs/giao-vien/*`

| Mục | Lý do |
|---|---|
| Toàn bộ 7 file | Bản nháp do nhóm/AI soạn từ nội dung trong game – cần giáo viên bộ môn duyệt; các ô *(GV điền)* để trống có chủ đích (tên bài, yêu cầu cần đạt, câu hỏi đánh giá, nguồn số liệu rác thải). |
| `giao-an-mau-2.md` – cột tình trạng bảo tồn | Ghi "có trong Sách Đỏ Việt Nam" theo trường `redBookVN` – giá trị này còn "dự kiến" (`DU_LIEU_BAO_TON.json`), cần tra Sách Đỏ Việt Nam. |
| `huong-dan-nhanh.md` – mô tả màn "⏱️ Tạo tiết học", chế độ chiếu chung, offline | Viết theo kế hoạch giai đoạn 1 (luồng D làm song song) – kiểm lại đúng giao diện thật sau khi gộp. |
| Nhiệm vụ `khoi_xa_ran_vong` (chụp 3 loài, Vùng khơi xa – Tầng 1) | Dữ liệu hiện chỉ có **2 loài** ở Vùng khơi xa – Tầng 1 (cá bướm chỉ, cá Napoleon) → có thể không hoàn thành được. Đã ghi chú trong tài liệu; báo luồng D / agent chính. |

#### 4. Trang "Các gói"

| Mục | Lý do |
|---|---|
| Các tính năng ghi "Đã có" của luồng A, C, D | Trang mô tả bản sau khi gộp giai đoạn 1; nếu tính năng nào không vào bản gộp thì đổi sang `planned` trong `src/ui/pages/model.ts`. |

<!-- END CAC_LUONG -->
