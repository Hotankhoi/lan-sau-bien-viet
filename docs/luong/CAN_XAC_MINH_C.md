# Cần xác minh – Luồng C

Không có chữ nào về loài do luồng C tự viết: Sổ tay, thẻ nhanh, manh mối và màn so sánh chỉ lấy từ `src/data/species.json`. Chỗ thiếu dữ liệu hiện **"Đang cập nhật"** (`t('common.updating')`).

## 1. Ảnh thật

| Loài (id) | Tên khoa học | Vấn đề | Cần làm |
|---|---|---|---|
| `muc_ong` | *Uroteuthis chinensis* | **Chưa có ảnh**: iNaturalist chỉ có ảnh CC BY-NC (bị loại); Commons chỉ có ảnh mực ở chợ/món ăn/mẫu vật. | Tìm ảnh CC0/CC BY/CC BY-SA mực sống, hoặc nhờ tác giả cấp phép; chạy lại `npx tsx scripts/images/fetch-species-images.ts --only muc_ong`. |
| `bach_tuoc_dom_xanh` | *Hapalochlaena sp.* | Tên chưa tới bậc loài → không tìm ảnh (không đoán loài). | Chuyên gia xác định loài cụ thể có ở Việt Nam rồi sửa `nameSci` (luồng sở hữu `species.json`); luồng C không đoán. |
| `sua_hop` | *Chironex sp.* | Như trên. | Như trên. |
| `ca_den_long` | Myctophidae (họ) | Tên cấp họ. | Nếu muốn có ảnh: chuyên gia chọn một loài đại diện có ở Biển Đông và sửa `nameSci`. |
| `ca_riu_bien` | Sternoptychidae (họ) | Tên cấp họ. | Như trên. |
| **41 loài có ảnh** | | `verifiedByHuman: false` – máy đã lọc giấy phép + tên loài, tôi đã xem bằng mắt, nhưng **chưa có người thật đối chiếu đúng loài**. | Mở `docs/DUYET_ANH.html`, đối chiếu từng ảnh, đổi `verifiedByHuman` thành `true` trong `src/data/image-credits.json` (chạy lại script sẽ giữ nguyên ảnh đã duyệt). |

### Ảnh nên được người duyệt xem kỹ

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

## 2. Thông tin loài hiển thị "Đang cập nhật"

| Phạm vi | Trường | Hiển thị | Lý do |
|---|---|---|---|
| 34 loài có `redBookVN: false` | Sách Đỏ VN | "Sách Đỏ VN: Đang cập nhật" | `docs/NOI_DUNG_CAN_XAC_MINH.md`: giá trị Sách Đỏ của mọi loài là "dự kiến"; chưa tra thì không khẳng định "không có trong Sách Đỏ". |
| 12 loài có `redBookVN: true` | Sách Đỏ VN | "Sách Đỏ VN · dự kiến" | Như trên – cần tra Sách Đỏ Việt Nam (2007), thêm `lastVerified` thì sẽ hiện "Có"/"Không". |
| Cả 46 loài | Nguồn riêng của loài | Nguồn chung của dự án (IUCN Red List, FishBase, WoRMS, Sách Đỏ Việt Nam) | `species.json` chưa có trường `sources`. |
| Cả 46 loài | Ngày kiểm chứng | "Ngày kiểm chứng: Đang cập nhật" | `species.json` chưa có `lastVerified`. |

Khi luồng sở hữu dữ liệu thêm `sources` / `lastVerified` (trường tùy chọn) vào `species.json`, `toSpeciesView` (`src/core/species.ts`) tự dùng – không cần sửa giao diện.
