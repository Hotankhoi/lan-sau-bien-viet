# Yêu cầu tích hợp – luồng J

Luồng J **không sửa file ngoài phần sở hữu**. Không cần trường lưu mới (dùng `Save.data.story`, `Save.data.events` của v4 như hợp đồng). Việc nhờ agent chính / luồng khác khi gộp:

| # | Ai | File | Việc | Vì sao |
|---|---|---|---|---|
| 1 | Agent chính | `docs/NOI_DUNG_CAN_XAC_MINH.md` | Gộp `docs/luong/NOI_DUNG_J.md` (5 câu CAN_XAC_MINH, câu suy luận, sự kiện, bản tiếng Anh) | Nguyên tắc "không bịa kiến thức" |
| 2 | Agent chính | `docs/HUONG_DAN_KY_THUAT.md` | Gộp `docs/luong/HDKT_J.md` (thêm chương / sự kiện chỉ bằng JSON) | Tài liệu chung |
| 3 | Agent chính | `tools/validate-data.ts` (`npm run validate:data`) – tùy chọn | Gọi `validateChapters` / `validateCharacters` (src/core/story.ts) và `validateEvents` (src/core/events.ts) trên dữ liệu chủ đề | Người thêm chương thấy lỗi bằng lệnh kiểm dữ liệu quen thuộc (hiện đã được Vitest kiểm) |
| 4 | Luồng L | `src/core/theme.ts` / `npm run check:theme` – tùy chọn | Coi `story/chapters/*.json`, `story/characters.json`, `events.json` là phần **tùy chọn** của lược đồ chủ đề; nếu có thì chạy các hàm kiểm tra ở mục 3 | Chủ đề mới (ví dụ rừng ngập mặn) có thể kèm cốt truyện riêng |
| 5 | Luồng K | `src/systems/Progress.ts` | Chuỗi `regionLock` / `tierLock` ("Ghi nhận 6 loài bất kỳ để mở…") hiện viết cứng tiếng Việt – Nhật ký hiện nguyên chuỗi này khi nơi lặn của bước bị khóa | Bản tiếng Anh của Nhật ký còn lẫn câu tiếng Việt ở dòng "🔒 …" |
| 6 | Luồng K | `src/ui/App.ts` (`topbar`) | Nút ← có `title: 'Quay lại'` viết cứng | Như trên (dùng chung cho mọi màn) |
| 7 | Luồng M | `src/themes/bien-viet/i18n/en/theme.json` | Tên vùng tiếng Anh nên khớp cách luồng J viết trong nội dung chương: "Central Vietnam", "Northern Vietnam waters", "Southern Vietnam" (hoặc báo lại để J sửa JSON chương) | Thống nhất thuật ngữ |
| 8 | Agent chính | `README.md` – tùy chọn | Một dòng: "Nhật ký thám hiểm (cốt truyện theo chương) và sự kiện theo mùa (1–8/6, 8/6)" | Giới thiệu tính năng |

Ghi chú gộp nhánh: `tests/e2e/story.spec.ts` bấm nút tiêu đề bằng biểu tượng 📜 (không theo chữ) nên vẫn chạy khi luồng K/M đổi chữ nút "Nhật ký thám hiểm"; các bước khác đọc chữ trong `src/data/i18n/vi/story.json` của J.
