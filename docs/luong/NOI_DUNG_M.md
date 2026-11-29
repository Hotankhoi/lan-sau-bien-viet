# Nội dung cần xác minh – luồng M (bản dịch tiếng Anh)

Để agent chính gộp vào `docs/NOI_DUNG_CAN_XAC_MINH.md`. Chi tiết, danh sách từng loài và cách duyệt: **`docs/BAN_DICH_CAN_DUYET.md`**.

- **Toàn bộ bản dịch nội dung khoa học tiếng Anh chưa được người duyệt** (do AI dịch): 46 loài (`src/themes/bien-viet/i18n/en/species.json`, 265 trường), 4 hệ sinh thái (`ecosystems.json`), 18 thành tựu, mô tả 4 vùng biển và 3 tầng (`theme.json`). Mỗi mục loài/hệ sinh thái/thành tựu có `"_reviewed": false`.
- Ưu tiên duyệt: 15 cảnh báo nguy hiểm (`dangerNote`) và chuỗi sơ cứu `controls.danger.realLife`; 20 thông điệp bảo tồn (`conservation`, có một câu khẳng định pháp lý về mua bán sản phẩm đồi mồi); bản tiếng Anh của trang Quyền riêng tư và Thư gửi phụ huynh.
- Bản dịch không thêm kiến thức và giữ nguyên mọi số liệu (test tự động so các con số). Mọi điểm chưa chắc của bản gốc (10 loài `needsVerification`, Sách Đỏ "dự kiến", "cần tra lại Sách Đỏ" của trai tai tượng) vẫn còn nguyên trong bản dịch.
- Câu gốc tiếng Việt nên xem lại (được dịch sát, chưa sửa): `ca_den_long.ecoRole` ("mang theo carbon xuống đáy biển"), `ca_map_vay_den.funFact` (khái quát cho mọi cá mập), `ca_song_cham_nau.funFact` (khái quát cho mọi cá song). Xem `docs/BAN_DICH_CAN_DUYET.md` mục 4.
