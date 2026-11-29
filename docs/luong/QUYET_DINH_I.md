# Quyết định của luồng I – Lớp và tin cậy (giai đoạn 2)

Nhánh `phase-2-I-class`, tách từ commit hợp đồng `ff0e752`. Người dùng vắng mặt → chỗ nào hợp đồng chưa nói rõ, luồng chọn phương án **đơn giản và an toàn nhất cho quyền riêng tư trẻ em**, ghi lại dưới đây.

## Môi trường

1. **`node_modules` nằm ở ổ D:** – `npm ci` trên ổ C: báo `ENOSPC` (hết chỗ). Đã cài vào `D:\lan-sau-luong-I` (chép `package.json` + `package-lock.json`) rồi tạo junction `node_modules` → `D:\lan-sau-luong-I\node_modules`. Junction không vào git; không ảnh hưởng mã nguồn. Khi gộp nhánh không cần làm gì.

## Vào lớp, đồng bộ

2. **Chỉ tạo danh tính ẩn danh khi cần**: `ensureStudent()` chỉ được gọi khi em bấm "Vào lớp" hoặc khi máy đã có `classLink`. Người chơi một mình không bao giờ bị tạo tài khoản ẩn danh / gửi gì lên máy chủ.
3. **Đổi máy / xóa dữ liệu trình duyệt** (`classLink.uid !== studentUid()`): coi là "chưa nhận ra em" → hiện lại ô mã lớp (điền sẵn) + biệt danh kèm lời giải thích; vào lại tạo bản ghi mới (bản ghi cũ do giáo viên xóa khi xóa lớp). Không cố "gộp" hai bản ghi (không có cách nào an toàn để chứng minh là cùng một em).
4. **Vào lớp khác khi đang ở một lớp**: được, có dòng báo "vào lớp mới sẽ thay lớp cũ trên máy này". Không tự rời lớp cũ trên máy chủ (để em tự chọn "Rời lớp" nếu muốn xóa bản ghi cũ) – tránh xóa dữ liệu ngoài ý muốn.
5. **Đồng bộ im lặng**: sau lượt lặn thường (`onDiveEnd`), sau lượt lặn bài về nhà, và lúc mở game (`onAppStart`). Các lệnh đồng bộ gộp lại (đang gửi thì không gửi chồng). Lỗi mạng / quyền → không báo gì, lần sau gửi lại (phần chưa gửi được tính từ `syncedGreen/syncedTrash`). Lượt lặn của **tiết học** không gọi `onDiveEnd` (App trả về màn tổng kết tiết học trước) → phần điểm đó được gửi ở lần đồng bộ sau; không mất vì tính theo tổng.
6. **Màn "Lớp của em" chờ đồng bộ đang chạy xong rồi mới đọc lớp** (`syncIdle()`), để thanh tiến độ phản ánh lượt lặn vừa xong.
7. **Lớp không còn** (`not_found` / `permission` khi đọc lớp): báo "Không tìm thấy lớp này…" + nút "Xóa liên kết lớp trên máy này". Lỗi khác (mạng): nút "Thử lại".

## Rời lớp

8. **Rời lớp** luôn qua hộp xác nhận (nói rõ: bản ghi trong lớp bị xóa; tiến trình trên máy KHÔNG mất; kết quả bài đã nộp do giáo viên quản lý). Máy chủ trả `not_found`/`permission` (lớp đã bị xóa, em đã không còn trong lớp) → coi như đã rời, vẫn xóa liên kết trên máy. Lỗi mạng → báo lỗi, giữ nguyên liên kết (để thử lại – không để em tưởng đã xóa mà máy chủ còn).

## Mục tiêu chung, cổ vũ, bảng xếp hạng

9. **Cổ vũ: mỗi máy gửi được một lần ở mỗi mốc** (`CLASS_MILESTONES` 25/50/75/100 %). Lưu mốc đã cổ vũ theo lớp trong `localStorage` khóa `lan-sau-cheer-v1` (chế độ kiểm thử: `lan-sau-cheer-v1_test`) – **không thêm trường vào SaveData** (hợp đồng: thêm trường lưu → yêu cầu tích hợp). Giới hạn này chống bấm liên tục (spam) trên máy, không phải chốt bảo mật – máy chủ (rules của G) mới là nơi giới hạn thật.
10. Chưa đạt mốc đầu → chỉ hiện dòng "Khi lớp đạt 25 % mục tiêu, em sẽ gửi được lời cổ vũ". Không có ô nhập chữ nào trong lớp ngoài mã lớp + biệt danh.
11. **Bảng xếp hạng** chỉ hiện khi em đã vào lớp (đọc `leaderboard(10)`): tên lớp + Điểm Xanh, cùng điểm → cùng hạng, đánh dấu "(lớp em)". Lớp em chưa được giáo viên bật → dòng "Lớp em chưa hiện trên bảng". Không có bảng cá nhân ở bất cứ đâu.
12. Mục tiêu kiểu rác dùng `trashTotal`, kiểu Điểm Xanh dùng `greenPointsTotal`; phần trăm làm tròn, kẹp 0–100.

## Bài về nhà

13. **Vùng/tầng lặn**: theo `settings.region/tier` của đề; trống/sai → Biển miền Trung tầng 1. Bỏ qua khóa vùng (như tiết học – giáo viên đã chọn).
14. **"Làm bài ngay"** khi nổi lên giữa giờ: được (em không bị ép lặn đủ 10 phút). Hết giờ → tự nổi lên và chuyển sang phần làm bài.
15. **Tải lại trang giữa chừng**: trạng thái lưu trong `sessionStorage` (`lan-sau-homework-v1`, chỉ thẻ đó); mở lại đúng link → đồng hồ chạy tiếp theo giờ thật (không bắt đầu lại). Quá 6 giờ sau khi hết giờ (`HOMEWORK_KEEP_MS`) → coi là bài mới. Trạng thái bài về nhà không vào SaveData.
16. `newSpecies` = số loài **lần đầu ghi nhận** trong các lượt lặn của bài về nhà (đếm theo id, không trùng).
17. Màn kết quả do `playQuiz` (luồng H) hiện; thoát → về "Lớp của em".

## Loài bí ẩn

18. Hoàn thành nhiệm vụ tiết học → `pickMystery` chọn loài **chưa ghi nhận**, ưu tiên vùng của nhiệm vụ, chỉ chọn nơi em vào được (`!tierLock`). Chọn một lần cho mỗi tiết (lưu vào trạng thái tiết học → tải lại trang không chọn thêm). Màn tổng kết chỉ ghi vùng + tầng, **không tên, không ảnh**.
19. "Lớp của em" có mục "Loài bí ẩn đang chờ em" (hiện cả khi chưa vào lớp): vùng/tầng + nút "Lặn tới đó" (tôn trọng khóa vùng).

## Thẻ ảnh, thách đấu

20. **Thẻ ảnh PNG** 1080×1350: ảnh em tự chụp, khung "LẶN SÂU", tên loài (Việt + khoa học), số sao. Không biệt danh, không mã/tên lớp, không ngày giờ. Chỉ tải file về máy (`<a download>`), không chia sẻ lên mạng thay em. Loài chưa có ảnh tự chụp → không có nút.
21. **"Thách bạn"** chép link `challengeLink(gốc trang, loài, sao cao nhất của em)` (kẹp theo số sao tối đa của loài). Clipboard bị chặn → hộp có ô link để chép tay. Link không mang `test`/`backend` hay bất cứ gì khác.
22. **Màn thách đấu**: loài chưa ghi nhận → chỉ "?" + manh mối (`speciesView(sp).clue`, trường chưa xác minh → "Đang cập nhật") + vùng/tầng; không tên, không ảnh. Vùng còn khóa → báo lý do, nút "Nhận thách đấu" tắt. Loài không tồn tại → về màn chính + thông báo nhẹ.
23. Thách đấu đang chạy lưu `sessionStorage` (`lan-sau-challenge-v1`), nghe sự kiện `photo` trên `bus`: đúng loài và ≥ n sao → thông báo + hộp chúc mừng ở màn tổng kết với nút "Thách lại bạn". Không giới hạn thời gian.

## Chứng nhận

24. **Tiêu chí: ghi nhận ≥ `CERT_MIN_SPECIES` = 15 loài** (`src/core/class/certificate.ts`). Lý do: đủ để phải lặn ở hơn một vùng (miền Trung + Bắc Bộ mở ở 6 loài; miền Nam mở ở 14), vẫn đạt được trong vài buổi. Giáo viên bộ môn có thể đổi hằng số.
25. Chứng nhận chỉ in **biệt danh** (nhập tại chỗ, kiểm tra bằng `checkNickname`, điền sẵn biệt danh lớp nếu có) + dòng trống "Họ tên: ……" để viết tay sau khi in + số loài + ngày (dd/mm/yyyy). Biệt danh nhập ở đây **không lưu** ở đâu cả (không vào SaveData, không lên máy chủ). Có dòng "Chứng nhận trong game học tập – không phải văn bằng".
26. In: `window.print()` + `@media print` (`src/ui/trust/print.css`) chỉ giữ tờ `.print-sheet`; "Lưu thành PDF" của trình duyệt thay cho thư viện PDF (không thêm phụ thuộc).

## Trang tin cậy

27. **Quyền riêng tư** viết cho học sinh đọc, liệt kê đúng các trường `StudentDoc` / `ResultDoc` được gửi. Không khẳng định điều chưa chắc: không nêu thời hạn lưu trữ, vị trí máy chủ hay chứng nhận tuân thủ; nói rõ "game không tự xóa theo lịch". Nêu thật: trang có tải phông Google Fonts, và các máy chủ phục vụ trang có thể ghi nhật ký kỹ thuật (IP).
28. `openPrivacy(ctx, back?)` / `openParentLetter(ctx, back?)`: thêm tham số **tùy chọn** `back` (tương thích lời gọi sẵn có trong App.ts) để quay về đúng màn đã mở trang.
29. **Thư phụ huynh**: "15–20 phút mỗi lần" ghi rõ là **gợi ý của nhóm, không phải khuyến nghị y khoa**; số phút bài về nhà lấy từ `HOMEWORK_MINUTES`. Ô trống tên trường/lớp/giáo viên, chữ ký, ngày. Liên hệ qua giáo viên chủ nhiệm (không bịa email/số điện thoại).

## Kiểm thử

30. `playQuiz` của luồng H trên nhánh này còn là khung rỗng (gọi `onExit` ngay) → e2e bài về nhà kiểm tra tới bước gọi trình làm bài và quay về "Lớp của em"; việc nộp kết quả (`submitResult` với `kind: 'homework'`, `newSpecies`) cần kiểm lại sau khi gộp H.
31. E2E hoàn thành thách đấu (chụp đúng loài ≥ n sao) không làm (cần ngắm + chụp thật trong Phaser); logic `challengeMet` có unit test; e2e kiểm tra nhận thách đấu → lặn đúng vùng/tầng + lưu trạng thái.
32. E2E "thanh tiến độ tăng" dùng mục tiêu kiểu rác (đếm chính xác) và dịch thợ lặn tới rác qua `window.__game` (chỉ có ở `?test=1`).
