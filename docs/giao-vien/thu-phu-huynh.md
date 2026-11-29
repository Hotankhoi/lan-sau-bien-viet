BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT

# Thư gửi phụ huynh về game học tập "Lặn Sâu: Sổ tay Biển Việt"

> Bản in được có sẵn trong game: mở `?mode=parents` (hoặc Trang giáo viên → Thư gửi phụ huynh) rồi bấm **In thư** / chọn **Lưu thành PDF**. Nội dung dưới đây giống bản trong game (`src/data/i18n/vi/trust.json`, mục `parents`).

Trường: ……………………………………  Lớp: ……………  Giáo viên: ……………………………………

**THƯ GỬI PHỤ HUYNH VỀ GAME HỌC TẬP "LẶN SÂU: SỔ TAY BIỂN VIỆT"**

Kính gửi Quý phụ huynh,

Trong thời gian tới, lớp sẽ dùng game học tập "Lặn Sâu: Sổ tay Biển Việt" để các em tìm hiểu về sinh vật và môi trường biển Việt Nam. Game chạy trên trình duyệt (điện thoại, máy tính bảng hoặc máy tính), không cần cài đặt.

## Mục đích học tập

Các em lặn ở các vùng biển Việt Nam, chụp ảnh và ghi nhận sinh vật vào Sổ tay (tên loài, nơi sống, vai trò trong hệ sinh thái), nhặt rác dưới biển và làm các bài hỏi đáp ngắn giáo viên giao. Thông tin loài trong game được nhóm dự án tổng hợp từ nguồn công khai và ghi rõ nguồn trong game.

## Thời lượng chơi gợi ý

Nhóm dự án gợi ý mỗi lần chơi khoảng 15–20 phút, sau đó cho mắt nghỉ ngơi. Đây là gợi ý của nhóm, không phải khuyến nghị y khoa. Bài về nhà (nếu có) gồm 10 phút lặn và vài câu hỏi.

## An toàn cho các em

- Không có quảng cáo.
- Không có mua bán hay nạp tiền trong game.
- Không thu họ tên thật, email, số điện thoại, ảnh hay vị trí của các em. Không dùng công cụ theo dõi của bên thứ ba.
- Khi vào lớp, các em chỉ dùng biệt danh theo cách giáo viên dặn. Giáo viên xem được tiến độ và kết quả bài làm theo biệt danh.
- Không có chat hay nhắn tin tự do – các em chỉ bấm được các lời cổ vũ soạn sẵn.
- Nếu không vào lớp, game chạy hoàn toàn trên máy, không gửi dữ liệu chơi đi đâu.

## Xóa dữ liệu

Trong game có trang "Quyền riêng tư" giải thích rõ dữ liệu nào được gửi. Em có thể bấm "Rời lớp và xóa bản ghi của em" bất cứ lúc nào. Khi giáo viên xóa lớp, toàn bộ dữ liệu của lớp bị xóa.

## Liên hệ

Nếu có thắc mắc hoặc muốn con không tham gia phần lớp học trực tuyến, Quý phụ huynh vui lòng liên hệ giáo viên chủ nhiệm.

Trân trọng cảm ơn Quý phụ huynh đã đồng hành cùng các em.

Giáo viên (ký, ghi rõ họ tên): ……………………………………  Ngày: ……………

---

## Ghi chú cho giáo viên (không in)

- "15–20 phút" là **gợi ý của nhóm dự án**, không dựa trên nghiên cứu y khoa – thầy cô có thể sửa theo quy định của trường.
- "10 phút lặn" của bài về nhà là hằng số `HOMEWORK_MINUTES` trong `src/core/types.ts`; nếu đổi hằng số, bản trong game tự cập nhật, bản này cần sửa tay.
- Khi lớp dùng máy chủ lớp học: dữ liệu lưu trên Firebase (dịch vụ của Google) do nhóm dự án quản lý. Game **không tự xóa theo lịch** – bản ghi còn đến khi học sinh rời lớp hoặc giáo viên xóa lớp. Thư không ghi thời hạn lưu trữ cụ thể vì nhóm chưa đặt chính sách lưu trữ (xem `docs/luong/CAN_XAC_MINH_I.md`).
- Hướng dẫn học sinh đặt biệt danh **không phải tên thật**, ví dụ số thứ tự + tên con vật ("Số 7 Cá heo").
