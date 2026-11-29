# Cần xác minh – luồng I (Lớp và tin cậy)

Những điều luồng I **không tự khẳng định** trong game; cần nhóm dự án / nhà trường / giáo viên bộ môn xác nhận trước khi dùng chính thức.

| # | Nội dung | Ở đâu trong game | Vì sao cần xác minh | Đề xuất |
|---|---|---|---|---|
| 1 | **Thời hạn lưu trữ** dữ liệu lớp trên Firebase | Trang Quyền riêng tư (`trust.privacy.keep`), thư phụ huynh | Nhóm chưa có chính sách lưu trữ; trang chỉ ghi "game không tự xóa theo lịch – còn đến khi em rời lớp hoặc giáo viên xóa lớp" | Nhóm quyết định (ví dụ xóa lớp sau mỗi năm học) rồi sửa `trust.json` |
| 2 | **Nhật ký kỹ thuật** của GitHub Pages / Firebase / Google Fonts (IP, thời điểm) | `trust.privacy.whereLogs`, `trust.privacy.noTrack` | Luồng không biết chính xác các dịch vụ này ghi gì, giữ bao lâu – chỉ ghi "có thể tự ghi nhật ký kỹ thuật, ví dụ địa chỉ IP" | Đọc điều khoản của từng dịch vụ; cân nhắc tự lưu phông chữ trong `public/` để bỏ Google Fonts |
| 3 | **Yêu cầu pháp lý về dữ liệu của trẻ em** (đồng ý của cha mẹ, thông báo xử lý dữ liệu) theo quy định bảo vệ dữ liệu cá nhân của Việt Nam | Thư phụ huynh, trang Quyền riêng tư | Biệt danh + mã ẩn danh + kết quả học tập có thể được coi là dữ liệu cá nhân; luồng không khẳng định game đã đáp ứng quy định | Nhà trường / người có chuyên môn pháp lý xem lại thư và trang trước khi dùng; nếu cần, thêm phiếu đồng ý của phụ huynh |
| 4 | **"15–20 phút mỗi lần chơi"** | Thư phụ huynh (`trust.parents.time`) | Đây là gợi ý của nhóm, không có nguồn khoa học – trong thư đã ghi rõ "không phải khuyến nghị y khoa" | Giáo viên/nhà trường sửa theo quy định của trường nếu có |
| 5 | **Tiêu chí chứng nhận 15 loài** (`CERT_MIN_SPECIES`) | Chứng nhận "Nhà nghiên cứu biển nhí" | Con số do luồng chọn (xem `QUYET_DINH_I.md` mục 24) | Giáo viên bộ môn duyệt, đổi hằng số nếu cần |
| 6 | **"Thông tin loài được tổng hợp từ nguồn công khai và ghi rõ nguồn trong game"** | Thư phụ huynh (`trust.parents.purpose`) | Đúng với trang Nguồn của giai đoạn 1, nhưng nhiều loài còn "Đang chờ thẩm định" | Giữ câu này; khi có người thẩm định, có thể thêm "đã được … thẩm định" |
| 7 | **Firebase Anonymous Auth trên máy dùng chung** (máy phòng tin học) | Vào lớp | Nhiều em dùng chung một trình duyệt → cùng một mã ẩn danh; em sau vào lớp sẽ ghi đè biệt danh của em trước trên máy đó | Hướng dẫn giáo viên: mỗi em một máy/trình duyệt, hoặc em trước bấm "Rời lớp" trước khi đổi người (ghi vào hướng dẫn lớp học của luồng H) |
