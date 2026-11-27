# Cần xác minh – Luồng A

Luồng A không thêm kiến thức khoa học mới. Mọi nội dung về loài đều lấy từ `src/data/species.json` / `ecosystems.json` sẵn có. Những chỗ **phụ thuộc** vào dữ liệu chưa xác minh:

| Chỗ dùng | Trường dữ liệu | Lý do cần xác minh |
|---|---|---|
| Huy hiệu "Bạn của loài cần bảo vệ" (5 loài), "Người đồng hành bảo tồn" (10 loài) | `redBookVN`, `iucn` (qua `isProtected` có sẵn: IUCN VU/EN/CR hoặc Sách Đỏ VN) – hiện 19/46 loài | Nhiều giá trị `redBookVN` đang là "dự kiến" (xem `DU_LIEU_BAO_TON.json`, rủi ro R4 trong `docs/KHAO_SAT_BAN_DAU.md`). Nếu danh sách đổi, số loài của nhóm đổi theo; mốc 5 và 10 vẫn đạt được khi nhóm còn ≥ 10 loài (có test kiểm tra). |
| 4 huy hiệu hệ sinh thái ("Ghi nhận cả N loài sống ở …") | `ecosystem` của từng loài (16 rạn san hô, 15 cỏ biển, 9 biển khơi, 6 biển sâu) | Việc xếp loài vào hệ sinh thái là của dữ liệu gốc; số N trong mô tả tự tính theo dữ liệu. |
| "Tin đồn hôm nay" (gợi ý vùng, tầng, hệ sinh thái của loài hiếm) | `region`, `tier`, `ecosystem`, `rarity = "hiem"` | Lấy nguyên từ dữ liệu; không thêm mô tả nào khác. |

Không gắn nhận định khoa học cho đồ trang trí rạn san hô (mô tả chỉ là "Đồ trang trí cho rạn của bạn."), cũng không cho hình vẽ rạn (cá, san hô vẽ cách điệu).
