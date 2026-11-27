# Quyết định của luồng E (Tài liệu & trang)

Mỗi dòng: vấn đề → lựa chọn → lý do. Ngày 26–27/11/2026.

## Bài kiểm tra trước/sau (5.8)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Lấy 10 câu bằng cách nào | Script `scripts/prepost/build-prepost.ts` gọi `makeQuiz` (mẫu câu của Chế độ lớp học) **một lần** với seed cố định `20261126` → **đóng băng** vào `src/data/prepost-questions.json` (`Question[]`, `reviewed: false`, giải thích lấy nguyên từ dữ liệu). Không gọi `makeQuiz` lúc chạy game. | Pretest và posttest phải dùng **cùng một bộ câu** suốt đợt thử nghiệm; nếu sinh lúc chạy, sửa `species.json` về sau sẽ đổi câu hỏi và làm hỏng so sánh. File JSON cũng là chỗ giáo viên sửa/duyệt. |
| Ghi đè file câu đã duyệt | Script mặc định chỉ chạy thử; `--write` từ chối ghi nếu file có câu `reviewed: true` (trừ khi thêm `--force`). | Không xóa mất công duyệt của giáo viên. |
| Phân bổ 10 câu | 9 câu gắn loài + 1 câu an toàn. Dạng câu: tên loài qua hình ×2, mức nguy hiểm ×2, IUCN ×2, "Bạn có biết?" ×1, cách tìm ×1, vùng sống ×1, an toàn ×1. Mỗi loài tối đa 1 câu; mỗi vùng 2–3 câu (kết quả: Bắc Bộ 2, miền Trung 3, miền Nam 2, khơi xa 2). | Đủ 7 dạng câu có sẵn, trộn đủ 4 vùng, không chỉ loài học sinh đã gặp. |
| Loài dùng để hỏi | **Bỏ 10 loài `needsVerification: true`**. Câu nguy hiểm chỉ hỏi loài không "An toàn"; câu IUCN chỉ hỏi loài VU/EN/CR. | Không đo kiến thức bằng dữ liệu chưa kiểm chứng; câu nguy hiểm/bảo tồn mang thông điệp giáo dục. |
| Câu "Bạn có biết?" dễ lộ đáp án | Hầu hết câu "Bạn có biết?" nhắc tên loài của chính nó → bỏ câu có **đáp án đúng nhắc tên loài được hỏi**; trong số còn lại chọn câu **ít lựa chọn nhắc tên loài nhất** (vẫn còn 2 lựa chọn nhiễu nhắc tên loài khác – ghi vào cần xác minh). | Chỉ dùng mẫu câu sẵn có (không tự viết đáp án nhiễu mới = không bịa nội dung); để giáo viên sửa. |
| Thứ tự câu/đáp án | `buildTestForm`: seed `hashSeed('prepost','order',mode)` cho thứ tự câu, `hashSeed('prepost','options',mode,id)` cho thứ tự đáp án. Posttest nếu trùng hoán vị của pretest thì xoay vòng 1 bước → **luôn khác**. | Mọi học sinh cùng mode thấy cùng thứ tự (so sánh được giữa các máy); hai bài khác nhau để giảm nhớ vị trí đáp án. |
| Hiện đáp án | Trong lúc làm: **không** báo đúng/sai. Cuối bài: **chỉ hiện điểm + thời gian**, không hiện đáp án (cả pretest lẫn posttest). Đáp án nằm trong `docs/giao-vien/bai-kiem-tra-truoc-sau.md` cho giáo viên. | Đo khách quan; hiện đáp án sau pretest sẽ "dạy trước" đúng 10 câu của posttest; bạn ngồi cạnh nhìn thấy đáp án. |
| Ô "Số thứ tự do giáo viên quy định" | **Bỏ hẳn**. Không có ô nhập nào trên màn bài kiểm tra. | Số thứ tự + danh sách lớp = định danh được học sinh (trẻ vị thành niên). Ghép cặp pretest–posttest đã có sẵn nhờ cùng một máy (cùng bộ lưu). `TestScore` cũng không có trường này. |
| Bỏ trống câu | Cho phép (lựa chọn = -1); có nút "◀ Câu trước" để sửa; nộp khi còn câu trống thì hỏi xác nhận. Thoát giữa chừng hỏi xác nhận, **không lưu** bài dở. | Không ép đoán bừa; tránh mất bài do bấm nhầm. |
| Làm lại | Đã có kết quả → nút "Làm lại bài", bấm thì hiện hộp xác nhận ghi đè ngay trong màn (không dùng `window.confirm`). | Theo yêu cầu; hộp xác nhận trong trang chạy được trên mọi thiết bị. |
| Ảnh câu hỏi | Hiện hình vẽ loài (`artUrl`) cho mọi câu gắn loài khi `hasRealArt(id)`; câu "Đây là loài nào?" chỉ chọn loài có hình riêng. | Giống Chế độ lớp học; câu nhận biết cần hình. |

## Đo lường + CSV (5.8)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Định dạng CSV để gộp nhiều máy | **Một file / máy**. Dòng 1 = tiêu đề, **dòng 2 = toàn bộ số liệu tổng hợp của máy (1 dòng = 1 máy)**. Sau một dòng trống là các bảng chi tiết (mỗi bảng có dòng tên + dòng tiêu đề): "Bảng: Lượt lặn", "Bảng: Đọc thêm theo loài", "Bảng: Câu trả lời bài kiểm tra". | Gộp bằng Excel dễ nhất: chép dòng 2 của từng file xuống một bảng chung (cùng cột) – mỗi hàng là một máy, có cả điểm trước và sau để so sánh cặp. Dạng "khóa,giá trị" dọc phải chuyển vị (TRANSPOSE) khi gộp, khó hơn cho học sinh. Bảng chi tiết để ai cần phân tích sâu. |
| Phân biệt file các máy | **Không** có mã máy/ID trong file. Hướng dẫn trên màn và trong tài liệu: nhóm tự đặt tên file khi gom (ví dụ `may-01.csv`), không đặt theo tên học sinh. | Không thu dữ liệu định danh. |
| Tiêu đề cột | Tiếng Việt có dấu, **cố định trong mã** (`CSV_SUMMARY_HEADER`…), không đi qua i18n; có cột "Phiên bản bảng" (= 1). | Đây là định dạng file, không phải chữ giao diện: đổi ngôn ngữ giao diện không được làm lệch cột khi gộp file của nhiều máy. |
| Số và ngày | Mọi số là **số nguyên** (giây, điểm); ngày dạng `YYYY-MM-DD`, thời điểm làm bài `YYYY-MM-DD HH:MM` theo giờ máy; danh sách ngày nối bằng `; `. Vùng biển ghi mã (`mien_trung`…). | Excel tiếng Việt dùng dấu phẩy thập phân → số lẻ "12.5" dễ bị đọc sai; ISO ngày Excel nhận đúng ở mọi vùng. |
| Đúng/sai từng câu | `metricsCsvRows(save, totalSpecies, bank?)` – thêm tham số **tùy chọn** `bank`; có thì điền cột "Đúng (1/0)" bằng cách dựng lại bộ câu của mode đó (`answerCorrectness`). | Phân tích từng câu (câu nào tiến bộ). Tham số tùy chọn nên không phá chữ ký cũ. |
| CSV injection | Ô chữ bắt đầu bằng `= + - @` **và cả Tab, CR**, hoặc các ký tự đó sau khoảng trắng đầu → thêm `'`. Số âm thuần (`-3`, `-2.5`) giữ nguyên. Bọc `"…"` khi có `,` `;` `"` Tab CR LF hoặc khoảng trắng đầu/cuối. Cuối file có CRLF. | Theo khuyến nghị OWASP; bọc cả `;` để file vẫn đúng khi Excel dùng `;` làm dấu phân cách. |
| `recordDive` | Cũng ghi ngày lặn vào `days` (gọi `recordPlayDay`). `photos` = số ảnh **có sinh vật** (bỏ ảnh chụp trượt), giống màn tổng kết của Chế độ lớp học. `seconds` làm tròn. | Máy mở qua nửa đêm vẫn tính đúng ngày chơi. |
| `firstDay` | Ngày sớm nhất từng thấy (kể cả khi đồng hồ máy bị lùi). | Ổn định, không phụ thuộc thứ tự gọi. |
| Tải file | `Blob([csv], {type:'text/csv;charset=utf-8'})` + thẻ `<a download>`; tên `lan-sau-thu-nghiem-YYYYMMDD.csv`. Không mạng. | Đúng yêu cầu; không gửi dữ liệu đi đâu. |
| Chế độ kiểm thử | Màn xuất dữ liệu hiện cảnh báo khi `?test=1` (số liệu là của bộ lưu kiểm thử). | Tránh nhóm gom nhầm dữ liệu kiểm thử. |
| Link bài kiểm tra | Màn xuất dữ liệu hiện link `?mode=pretest` / `?mode=posttest` dựng từ địa chỉ hiện tại. | Giáo viên không phải nhớ tham số. |

## Trang Nguồn và thẩm định (5.6)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Định dạng `src/data/reviewers.json` | `{ "global": null, "species": {} }`; mỗi mục là chuỗi tên hoặc `{ "name", "role"?, "date"? }`. Loài riêng ưu tiên hơn `global`. Rỗng/sai kiểu → **"Đang chờ thẩm định"** (`t('common.pendingReview')`). | Không bịa tên người thẩm định; nhóm điền khi người thẩm định thật đồng ý. |
| Nguồn từng loài | `sources` riêng nếu có (liên kết chỉ nhận http/https), không thì `PROJECT_SOURCES` kèm nhãn "nguồn chung" (liệt kê tên, liên kết đầy đủ ở mục "Nguồn chung của dự án" phía trên). Ngày cập nhật = `lastVerified` hoặc "Chưa thẩm định". | Đúng yêu cầu; tránh lặp 4 liên kết × 46 loài. |
| Hiển thị | Thẻ theo từng vùng (không dùng bảng rộng) → không cuộn ngang trên 390 px. | Điện thoại. |

## Trang Các gói (5.7)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Nội dung gói | Mỗi tính năng gắn trạng thái `available` / `planned` trong `src/ui/pages/model.ts`; `planned` hiện "🕒 Dự kiến". "available" gồm cả tính năng giai đoạn 1 của các luồng khác (nhiệm vụ/huy hiệu/cửa hàng/sao lưu – A; tiết học/chiếu chung/offline – D). | Trang mô tả bản game sau khi gộp giai đoạn 1; agent chính kiểm lại khi tích hợp (YEU_CAU_TICH_HOP_E). |
| Giá, liên hệ | Không ghi giá. "Miễn phí trong giai đoạn thí điểm – liên hệ để hợp tác." + "Liên hệ nhóm dự án qua giáo viên hướng dẫn hoặc trang giới thiệu dự án." – không ghi email, không ghi URL. | Không bịa giá/email; repo không có email nhóm. |

## Tài liệu giáo viên (5.6)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Ô họ tên trên phiếu học tập | Phiếu **giấy** có dòng "Họ tên / Lớp / Nhóm" (giấy của lớp để giáo viên thu bài); ghi rõ game không hỏi, không lưu tên. | Phiếu giấy do giáo viên quản lý như mọi bài làm trên lớp; game vẫn không thu dữ liệu định danh. |
| Nội dung giáo án | Chỉ trích/diễn đạt lại nội dung có trong `species.json`, `ecosystems.json`, mô tả vùng, câu gợi ý trong game; chỗ cần kiến thức ngoài game ghi *(GV điền)*. Không ghi số bài/tên bài SGK; "Tên bài (GV điền)", "Yêu cầu cần đạt (GV điền)" để trống. | Không bịa kiến thức, không bịa chương trình. |
| Đáp án bài kiểm tra | `docs/giao-vien/bai-kiem-tra-truoc-sau.md` sinh từ JSON (`build-prepost --doc`), có test kiểm tra khớp. | Giáo viên duyệt câu ở dạng dễ đọc; không lệch với dữ liệu. |
| Kiểm tra tự động | `scripts/prepost/doc.test.ts`: đủ file, dòng đầu đúng "BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT", không có "Bài/tiết + số" (trừ "tiết 45 phút"), không "SGK/sách giáo khoa", không email; giáo án đủ 4 hoạt động. | TCHT 5.6. |

## Kiểm thử e2e

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Lớp "đang tải" che màn hình | `open()` chờ `.loading` xuất hiện (tối đa 5 s) rồi chờ nó biến mất. | Lớp này (z-index 70) chặn cú bấm. |
| So sánh thứ tự pretest/posttest | Tách 2 test; mỗi test so thứ tự hiện trên màn với `buildTestForm(bank, mode)`; posttest khác pretest. Thời gian chờ 240 s/test. | Lần chạy đầu, bản gộp chung (2 bài + làm lại) trên mobile vượt 120 s. |
| Cú bấm "chờ ổn định" treo ở màn bài kiểm tra | Không dùng `force`. Sửa gốc trong `pages.css`: màn bài kiểm tra bỏ `backdrop-filter` (nền đặc như `.seaneeds`) và ẩn canvas Phaser (`body:has(.pp-screen) #game { visibility: hidden }`) khi màn che kín đang mở; e2e kiểm canvas ẩn lúc làm bài, hiện lại khi về màn tiêu đề. | Đo trên máy thử (nhiều trình duyệt chạy song song): 1–38 khung hình/giây khi canvas hiện (có câu chỉ 1 khung/giây → Playwright chờ "ổn định" quá 4 phút), 66–123 khi ẩn. Máy yếu của trường cũng được lợi. Không đụng file của agent chính; cách tổng quát cho mọi màn che kín vẫn là đề xuất ở YEU_CAU_TICH_HOP_E mục 5. |
