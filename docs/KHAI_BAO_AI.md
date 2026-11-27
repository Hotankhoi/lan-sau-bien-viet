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
