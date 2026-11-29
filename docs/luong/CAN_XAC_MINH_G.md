# Cần xác minh – luồng G

Các điểm dưới đây luồng G chưa tự kiểm chứng được. Mục 1 là nội dung; các mục còn lại phải xem trên dự án Firebase thật, mà dự án đó chưa có (người dùng sẽ tạo).

| # | Nội dung | Vì sao chưa chắc | Ai xác minh, bằng cách nào |
|---|---|---|---|
| 1 | Danh sách từ cấm cho biệt danh (`src/data/blocked-words.json`) | Nhóm tự soạn từ những từ tục và xúc phạm phổ biến. Danh sách chưa đầy đủ: tiếng lóng của học sinh thay đổi nhanh. Một số từ chặn được hay không còn tùy cách hiểu (ví dụ "súc vật", "đái", "cc"). | Giáo viên chủ nhiệm hoặc Ngữ văn rà lại danh sách và thêm từ hay gặp ở trường, theo HDKT_G mục 5. Chạy `npx vitest run src/core/filter.test.ts` để chắc không chặn nhầm. |
| 2 | Hạn mức tạo tài khoản: 100 tài khoản/giờ/IP; mức tối đa và thời hạn khi xin tăng tạm thời ("Sign-up quota") | Tài liệu Firebase không nói rõ giới hạn này có tính tài khoản ẩn danh hay không. Mức tăng tối đa và số ngày thì chỉ thấy trong console. | Người tạo dự án mở Authentication → Settings → Sign-up quota và ghi lại số liệu vào `docs/QUYET_DINH_KY_THUAT.md`. |
| 3 | Hạn mức người dùng hoạt động của Authentication trên gói Spark (3000 DAU hay 50K MAU) | Hai trang tài liệu ghi khác nhau (agent chính đã ghi CAN_XAC_MINH). | Xem Authentication → Usage sau vài buổi dùng thử. |
| 4 | Giới hạn khóa API theo trang web (HDKT_G mục 6 bước 11) không làm hỏng đăng nhập Google | Chưa thử được trên dự án thật. | Làm bước 11 rồi thử đăng nhập giáo viên trên `hotankhoi.github.io`; hỏng thì bỏ giới hạn. |
| 5 | Ngân sách biểu thức của rules trên máy chủ thật | Giới hạn đã đo trên emulator (1000 biểu thức, chuỗi `&&` dài). Firebase ghi đúng giới hạn này cho bản thật, nhưng chưa thử trên máy chủ thật. | Sau khi deploy, nộp một bài 40 câu và lưu một đề 40 câu tự soạn dài nhất trên bản thật. Bị từ chối thì báo luồng G. |
| 6 | Thời gian luật mới có hiệu lực sau `firebase deploy` | Tài liệu Firebase nói có thể mất vài phút. | Deploy xong chờ vài phút rồi mới thử. |
