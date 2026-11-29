# Cần xác minh – Luồng F: Thử thách khi lặn

**Kết luận: luồng F không thêm nội dung khoa học mới.** Không có chỗ nào phải đánh dấu `CAN_XAC_MINH` trong code hay dữ liệu.

Danh sách dưới đây ghi lại những chỗ có dính tới kiến thức, để nhóm nội dung biết nguồn gốc và tự quyết định có cần soát lại không.

| Chỗ | Nội dung | Nguồn gốc | Cần làm |
|---|---|---|---|
| `controls.coral.hit` | "Đừng chạm san hô – san hô cần hàng chục năm để phục hồi" | Dùng lại câu đã có: MASTER_PROMPT dòng 148, màn tổng kết trong `App.ts`, `lesson.json` (`coralSome`) | Không. Nếu nhóm nội dung sửa câu gốc thì sửa luôn khóa này cho khớp |
| Vùng dòng chảy (`controls.current.enter`) | "Nước đang đẩy bạn trôi theo hướng các vệt sáng – bơi ngược dòng sẽ chậm hơn" | **Cơ chế trò chơi.** Vị trí và lực đẩy sinh ngẫu nhiên theo seed, không mô tả dòng hải lưu thật của vùng biển nào | Không. Đừng gắn tên hải lưu thật vào câu này khi chưa có nguồn |
| Oxy tốn hơn khi bơi nhanh / tăng tốc | Chỉ là số cân bằng trong `src/config.ts`. Không có câu chữ nào trong game nói tới con số cụ thể | Ý chung "gắng sức thì tốn khí hơn". Các hệ số 2,2 / 35 % là số chơi, không phải số đo | Không. Nếu sau này muốn đưa thành kiến thức (vd. "lượng khí tiêu thụ tăng X lần") thì phải có nguồn rồi mới viết |
| Loài nhút nhát bỏ chạy khi lại gần nhanh | Áp dụng cho loài có `behavior: "shy"` trong `species.json` (dữ liệu sẵn có, luồng F không sửa) | Bán kính 320 px và ngưỡng 160 px/s là số chơi | Không |
| Tầng 3 tối, vòng sáng theo cấp đèn | Giữ nguyên ý của giai đoạn 1 ("Tầng 3 tối"). Chỉ thêm bán kính vòng sáng tăng theo cấp đèn | Cơ chế trò chơi | Không |
| Loài bí ẩn | Chỉ hiện tên loài (từ `species.json`) trong lời chúc mừng. Không thêm mô tả | Dữ liệu sẵn có | Không |
