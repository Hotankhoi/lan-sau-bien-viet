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

Nhóm dự án đã duyệt 41 ảnh chính ngày 27/11/2026 qua `docs/DUYET_ANH.html` (đúng loài, phù hợp học sinh) → `verifiedByHuman: true` trong `src/data/image-credits.json`.

## 2. Thông tin loài hiển thị "Đang cập nhật"

| Phạm vi | Trường | Hiển thị | Lý do |
|---|---|---|---|
| 34 loài có `redBookVN: false` | Sách Đỏ VN | "Sách Đỏ VN: Đang cập nhật" | `docs/NOI_DUNG_CAN_XAC_MINH.md`: giá trị Sách Đỏ của mọi loài là "dự kiến"; chưa tra thì không khẳng định "không có trong Sách Đỏ". |
| 12 loài có `redBookVN: true` | Sách Đỏ VN | "Sách Đỏ VN · dự kiến" | Như trên – cần tra Sách Đỏ Việt Nam (2007), thêm `lastVerified` thì sẽ hiện "Có"/"Không". |
| Cả 46 loài | Nguồn riêng của loài | Nguồn chung của dự án (IUCN Red List, FishBase, WoRMS, Sách Đỏ Việt Nam) | `species.json` chưa có trường `sources`. |
| Cả 46 loài | Ngày kiểm chứng | "Ngày kiểm chứng: Đang cập nhật" | `species.json` chưa có `lastVerified`. |

Khi luồng sở hữu dữ liệu thêm `sources` / `lastVerified` (trường tùy chọn) vào `species.json`, `toSpeciesView` (`src/core/species.ts`) tự dùng – không cần sửa giao diện.
