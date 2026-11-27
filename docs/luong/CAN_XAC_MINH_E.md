# Cần xác minh – luồng E

Không ai tự điền nội dung khoa học/người thẩm định khi chưa có nguồn. Khi xác minh xong: sửa dữ liệu, xóa dòng ở đây.

## 1. Bộ 10 câu bài kiểm tra trước/sau – `src/data/prepost-questions.json` (tất cả `reviewed: false`)

Câu sinh tự động bằng mẫu câu của Chế độ lớp học (`src/systems/Quiz.ts`) từ `species.json`. Giáo viên bộ môn duyệt từng câu (bản dễ đọc + ô đánh dấu: `docs/giao-vien/bai-kiem-tra-truoc-sau.md`), sửa trực tiếp file JSON (giữ `id`, nên giữ số lựa chọn), đặt `"reviewed": true`, rồi chạy `npx tsx scripts/prepost/build-prepost.ts --doc`. **Duyệt xong trước đợt thử nghiệm, không sửa giữa chừng.**

| Mã câu | Cần xem lại |
|---|---|
| `pp-iucn-ca_map_vay_den`, `pp-iucn-rua_xanh` | (1) Câu dẫn "Theo **Sách Đỏ IUCN**…" là mẫu câu cũ – tên đúng là "Danh sách Đỏ IUCN" (IUCN Red List); dễ nhầm với Sách Đỏ Việt Nam. (2) Đối chiếu tình trạng IUCN hiện hành: cá mập vây đen = VU, rùa xanh = EN (theo `species.json`). |
| `pp-fact-ca_buom_chi` | 2 đáp án nhiễu nhắc tên loài khác ("Napoleon…", "…cá cần câu…") → học sinh loại trừ dễ. Nên thay bằng đáp án nhiễu không nêu tên loài. |
| `pp-habitat-sam_bien` | Hỏi "Trong game, … sống ở vùng biển nào?" – là thông tin **trong game** (vùng game xếp loài), giáo viên quyết định có dùng để đo kiến thức không. |
| `pp-behavior-ran_bien_khoanh` | Đáp án là gợi ý cách tìm **trong game** ("Bơi lượn quanh rạn – kiên nhẫn quan sát"), một số lựa chọn nhắc thiết bị trong game. Cân nhắc thay bằng câu khác. |
| `pp-danger-sua_ro`, `pp-danger-ca_mao_tien` | Mức "Cẩn thận" / "Nguy hiểm" là thang phân loại của game; đối chiếu với mô tả nguy hiểm thực tế (`dangerNote`). |
| `pp-name-rua_doi_moi`, `pp-name-ca_co` | Hình là hình **vẽ bằng mã** trong game – kiểm tra hình đủ đặc điểm nhận dạng. |
| `pp-safety` | Nội dung an toàn (không chạm, lên bờ, báo người lớn, gọi 115) – giáo viên xác nhận phù hợp. |

## 2. Người thẩm định – `src/data/reviewers.json`

| Mục | Trường | Lý do |
|---|---|---|
| Toàn bộ nội dung + 46 loài | `global`, `species` | Chưa có người thẩm định → trang "Nguồn và thẩm định" hiện "Đang chờ thẩm định". Chỉ điền khi người thẩm định thật đồng ý ghi tên. |

## 3. Tài liệu giáo viên – `docs/giao-vien/*`

| Mục | Lý do |
|---|---|
| Toàn bộ 7 file | Bản nháp do nhóm/AI soạn từ nội dung trong game – cần giáo viên bộ môn duyệt; các ô *(GV điền)* để trống có chủ đích (tên bài, yêu cầu cần đạt, câu hỏi đánh giá, nguồn số liệu rác thải). |
| `giao-an-mau-2.md` – cột tình trạng bảo tồn | Ghi "có trong Sách Đỏ Việt Nam" theo trường `redBookVN` – giá trị này còn "dự kiến" (`DU_LIEU_BAO_TON.json`), cần tra Sách Đỏ Việt Nam. |
| `huong-dan-nhanh.md` – mô tả màn "⏱️ Tạo tiết học", chế độ chiếu chung, offline | Viết theo kế hoạch giai đoạn 1 (luồng D làm song song) – kiểm lại đúng giao diện thật sau khi gộp. |
| Nhiệm vụ `khoi_xa_ran_vong` (chụp 3 loài, Vùng khơi xa – Tầng 1) | Dữ liệu hiện chỉ có **2 loài** ở Vùng khơi xa – Tầng 1 (cá bướm chỉ, cá Napoleon) → có thể không hoàn thành được. Đã ghi chú trong tài liệu; báo luồng D / agent chính. |

## 4. Trang "Các gói"

| Mục | Lý do |
|---|---|
| Các tính năng ghi "Đã có" của luồng A, C, D | Trang mô tả bản sau khi gộp giai đoạn 1; nếu tính năng nào không vào bản gộp thì đổi sang `planned` trong `src/ui/pages/model.ts`. |
