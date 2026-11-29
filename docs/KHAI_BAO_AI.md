# Khai báo sử dụng AI

Cuộc thi yêu cầu khai báo những phần do AI tạo. File này liệt kê theo từng giai đoạn.

## Trước giai đoạn 1 (đã có trong game)

- Mã nguồn và hình minh họa sinh vật/môi trường (vẽ bằng mã SVG/WebGL) được xây dựng với sự hỗ trợ của Claude (Anthropic). Ý tưởng, thiết kế lối chơi, lựa chọn và kiểm chứng dữ liệu khoa học do nhóm học sinh thực hiện (theo README và màn "Nguồn dữ liệu & Kê khai AI").

## Giai đoạn 1 (11–12/2026) – do Claude Code (mô hình Claude Opus) viết, nhóm duyệt

| Phần | AI tạo | Ghi chú |
|---|---|---|
| Mã nguồn mới trong `src/core/`, `src/ui/progress/`, `src/ui/compare/`, `src/ui/lesson/`, `src/ui/pages/`, `src/ui/onboarding/`, `scripts/`, `tests/` và các chỗ sửa trong mã cũ | Có | Xem lịch sử git nhánh `phase-1`. |
| Cấu hình Vitest, Playwright, Prettier, PWA, icon PWA (dựng lại từ favicon sẵn có) | Có | |
| Chuỗi giao diện tiếng Việt trong `src/data/i18n/vi/` | Có | Không chứa kiến thức khoa học mới. |
| Tài liệu `docs/` giai đoạn 1 (khảo sát, quyết định, báo cáo, tài liệu giáo viên **bản nháp**) | Có | Tài liệu giáo viên ghi "BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT". |
| Câu hỏi trắc nghiệm sinh tự động | Có (sinh bằng mã từ dữ liệu loài có sẵn) | Đánh dấu `reviewed: false` cho tới khi giáo viên duyệt. |
| Ảnh thật của loài (`public/species/`) | **Không** – ảnh chụp thật của tác giả trên iNaturalist / Wikimedia Commons, giấy phép CC0/PD/CC BY/CC BY-SA; AI chỉ viết script tải, thu nhỏ, ghi nguồn | Mỗi ảnh có tác giả, giấy phép, nguồn trong `src/data/image-credits.json`; nhóm đã duyệt đúng loài ngày 27/11/2026 (`docs/DUYET_ANH.html`). |
| Dữ liệu khoa học của loài | **Không tạo mới** | Chỉ dùng nội dung sẵn có; chỗ thiếu để `CAN_XAC_MINH`. |
| Chọn/loại ảnh thật | Một phần | Script lọc tự động theo giấy phép + khớp chính xác tên khoa học; AI xem từng ảnh và loại tay 12 ảnh không phù hợp học sinh (cá chết ở chợ, mẫu mổ, máu…) – danh sách `scripts/images/exclude.json`. Nhóm đã duyệt đúng loài ngày 27/11/2026 (`docs/DUYET_ANH.html`). |
| Mô tả nhiệm vụ ngày, huy hiệu, món cửa hàng, câu chữ hướng dẫn lần đầu | Có | Chỉ là luật chơi/chữ giao diện, không nêu kiến thức khoa học mới; số liệu loài lấy từ `species.json`. |
| Câu hỏi "Đây là loài gì?" ở chế độ chiếu chung | Có (sinh bằng mã từ dữ liệu loài) | `reviewed: false`. |
| Đo FPS, kiểm thử tự động (Vitest, Playwright) | Có | Số đo trong `docs/HIEU_NANG.md`; đo trên máy phát triển, không phải máy thật của trường. |

Cách làm giai đoạn 1: một agent chính (Claude Code) khảo sát và viết "hợp đồng" chung, 5 agent con làm song song 5 mảng trên 5 nhánh riêng (`phase-1-A-core` … `phase-1-E-pages`), agent chính gộp lần lượt vào nhánh `phase-1` và chạy lại toàn bộ test sau mỗi lần gộp. Ghi chép từng mảng: `docs/luong/`.

## Giai đoạn 2 (11/2026) – do Claude Code (mô hình Claude Opus) viết, nhóm duyệt

| Phần | AI tạo | Ghi chú |
|---|---|---|
| Mã nguồn mới: thử thách khi lặn (`src/core/dive/`, sửa `src/scenes/DiveScene.ts`), máy chủ lớp học (`src/services/`, `firestore.rules`), ngân hàng câu hỏi + trang giáo viên + trình làm bài (`src/core/quiz/`, `src/ui/teacher/`, `src/ui/quiz/`), lớp học + trang tin cậy (`src/core/class/`, `src/ui/class/`, `src/ui/trust/`), test (`tests/`) | Có | Xem lịch sử git nhánh `phase-2` (mỗi commit có dòng `Co-Authored-By`). |
| Security Rules Firestore và test rules trên Firebase Emulator | Có | Chạy trên dự án giả `demo-lan-sau`, chưa đưa lên Firebase thật. Nhóm nên nhờ người hiểu Firebase đọc lại `firestore.rules` trước khi dùng thật. |
| Ngân hàng 278 câu hỏi `src/data/questions.json` | Có (script ghép từ dữ liệu loài có sẵn) | Không thêm kiến thức khoa học mới; khuôn câu dẫn và đáp án nhiễu do AI viết. Tất cả `reviewed: false`; 44 câu vận dụng liệt kê trong `docs/NOI_DUNG_CAN_XAC_MINH.md`. |
| Danh sách từ cấm cho biệt danh `src/data/blocked-words.json` | Có | AI tự soạn, chưa đầy đủ – giáo viên rà lại. |
| Trang Quyền riêng tư, Thư gửi phụ huynh, hướng dẫn lớp học cho giáo viên, mẫu CSV câu hỏi | Có | Bản nháp. Thư phụ huynh và hướng dẫn lớp học ghi "BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT"; các câu về pháp lý / thời hạn lưu dữ liệu cần nhà trường xác minh. |
| Hướng dẫn tạo dự án Firebase (`docs/HUONG_DAN_KY_THUAT.md` mục 7.6) | Có | Viết theo hiểu biết của AI về giao diện Firebase console; tên nút có thể khác. |
| Số liệu cân bằng (ngưỡng bỏ chạy, lực dòng chảy, thời gian chờ san hô) | Có | Là luật chơi, không phải kiến thức khoa học; cần chơi thử với học sinh để chỉnh. |
| Dữ liệu khoa học của loài | **Không tạo mới** | Loài bí ẩn chọn trong các loài đã có. |

Cách làm giai đoạn 2: agent chính viết hợp đồng chung (`docs/HOP_DONG_GD2.md`: kiểu dữ liệu, SaveData v3, interface `ClassBackend` + bản giả), 4 agent con làm song song trên 4 nhánh (`phase-2-F-dive`, `phase-2-G-backend`, `phase-2-H-teacher`, `phase-2-I-class`), agent chính gộp lần lượt vào `phase-2`, sửa chỗ nối giữa các luồng và chạy lại toàn bộ test sau mỗi lần gộp.

## Giai đoạn 3 (11/2026) – do Claude Code (mô hình Claude Opus) viết, nhóm duyệt

| Phần | AI tạo | Ghi chú |
|---|---|---|
| Mã nguồn mới: cốt truyện + sự kiện theo lịch (`src/core/story.ts`, `src/core/events.ts`, `src/ui/story/`), đổi ngôn ngữ (`src/core/i18n.ts`, `src/core/lang.ts`), khung chủ đề (`src/theme/`, `src/core/theme.ts`, `scripts/theme/`, `theme.config.ts`), chuyển chữ viết cứng sang i18n, test (`tests/`) | Có | Xem lịch sử git nhánh `phase-3` (mỗi commit có dòng `Co-Authored-By`). |
| Nội dung 2 chương cốt truyện, 2 nhân vật, 2 sự kiện (`src/themes/bien-viet/story/`, `events.json`) | Có | Nhân vật **hư cấu** (trường `fictional: true`, có dòng ghi chú trên màn). Câu khoa học trong lời thoại chỉ dùng dữ liệu loài đã có; câu chưa có nguồn để `CAN_XAC_MINH`; mọi chương/sự kiện `reviewed: false` – liệt kê trong `docs/NOI_DUNG_CAN_XAC_MINH.md` (luồng J). Không ghi số liệu (nhiệt độ, tỉ lệ, năm). |
| Bản dịch tiếng Anh (`src/data/i18n/en/`, `src/themes/bien-viet/i18n/en/`, chữ `en` trong chương/sự kiện) | Có | Dịch sát bản Việt, **chưa có người duyệt**; nội dung khoa học (tên loài tiếng Anh, IUCN, Sách Đỏ, lưu ý nguy hiểm, bảo tồn) ưu tiên duyệt – `docs/BAN_DICH_CAN_DUYET.md`. |
| Chủ đề mẫu `src/themes/mau-chu-de/` (3 loài mẫu, hình SVG/PNG tự vẽ đơn giản) | Có | Chỉ để thử khung dùng lại; mọi trường khoa học là `CAN_XAC_MINH`, không phải loài thật. |
| Dữ liệu khoa học của loài Biển Việt | **Không tạo mới** | `species.json` không đổi nội dung (sau giai đoạn 3 chỉ viết hoa đầu mỗi từ của tên tiếng Anh `nameEn`, xem mục dưới). |

Cách làm giai đoạn 3: agent chính viết hợp đồng chung (`docs/HOP_DONG_GD3.md`: SaveData v4, bí danh `@theme`, i18n hai ngôn ngữ, khung màn Nhật ký), 4 agent con làm song song trên 4 nhánh (`phase-3-J-story`, `phase-3-K-lang`, `phase-3-L-theme`, `phase-3-M-en`), agent chính gộp lần lượt vào `phase-3`, làm các yêu cầu tích hợp (bản đồ, luật mở vùng, màu nước, vùng mặc định đọc từ `theme.json`; kiểm cốt truyện trong `check:theme`) và chạy lại toàn bộ test sau mỗi lần gộp.

## Sau giai đoạn 3 (11/2026): bản tiếng Anh riêng cho cuộc thi quốc tế – Claude Code (Claude Opus 5.5), chờ nhóm duyệt

| Phần | AI tạo | Ghi chú |
|---|---|---|
| Địa chỉ riêng `/en/` (`scripts/en-edition.ts`, nhận biết bản trong `src/core/lang.ts`), nút VI/EN chuyển giữa hai bản, link lớp học theo ngôn ngữ | Có | Hai bản chung một bộ lưu, không đổi dữ liệu người chơi. |
| Bản tiếng Anh của ngân hàng 278 câu hỏi và 10 câu kiểm tra trước/sau (`questions.en.json`, `prepost-questions.en.json`) | Có (script `scripts/questions/en*.ts` ghép từ bản dịch loài/hệ sinh thái/mẫu câu đã có) | Không thêm kiến thức mới; đáp án đúng giữ nguyên bản Việt (test kiểm). Một số tình huống, lựa chọn nhiễu viết tay trong script – cần người duyệt (`docs/BAN_DICH_CAN_DUYET.md` mục 9). |
| Tên game tiếng Anh "Deep Dive", địa danh không dấu, tên loài tiếng Anh viết hoa đầu từ, file CSV/tên file tải về tiếng Anh | Có | Lựa chọn trình bày, không phải kiến thức khoa học. |
| Duyệt ảnh màn hình và chơi thử bản tiếng Anh/tiếng Việt, sửa lỗi giao diện tìm được | Có (tự động bằng Playwright + AI xem ảnh) | Ảnh: `docs/anh-ban-tieng-anh/`. Nhóm nên tự chơi lại trên máy thật. |
