# Yêu cầu tích hợp – luồng M (dịch tiếng Anh)

Luồng M chỉ sửa file `en/` và tài liệu của mình. Những việc dưới đây cần chủ file khác (agent chính hoặc luồng K) làm khi gộp.

1. **Đường dẫn cũ trong chuỗi tiếng Việt** – `src/data/i18n/vi/pages.json` → `sources.reviewNote` còn ghi `src/data/reviewers.json`; từ giai đoạn 3 file ở `src/themes/bien-viet/reviewers.json`. Sửa cả `vi/pages.json` và `en/pages.json` (bản tiếng Anh đang giữ nguyên như bản tiếng Việt).
2. **Tên bậc IUCN trong `src/data/types.ts`** (luồng K chuyển sang i18n): nên dùng đúng tên chuẩn đã dùng trong bản dịch – Least Concern, Near Threatened, Vulnerable, Endangered, Critically Endangered, Not Evaluated (bảng thuật ngữ: `docs/BAN_DICH_CAN_DUYET.md` mục 5). Tương tự "Vietnam Red Data Book", "Zone 1 – Sunlight"…, mức nguy hiểm nên khớp chữ "extremely dangerous" đang dùng trong `achievements.wise_fear`.
3. **Ngân hàng câu hỏi** (`src/themes/bien-viet/questions.json`, `prepost-questions.json`) chưa có bản tiếng Anh và hiện chưa có cơ chế phủ bản dịch (khác `localizeList`). Khi chơi bằng tiếng Anh, câu hỏi vẫn hiện tiếng Việt. Nếu muốn dịch: cần agent chính thêm cơ chế phủ (ví dụ `localizeList(questions, 'questions')`) rồi giao một luồng dịch + duyệt (nội dung khoa học).
4. **Số nhiều**: `src/core/i18n.ts` chưa hỗ trợ dạng số nhiều; luồng M đã viết câu tránh lỗi "1 times". Nếu agent chính thêm hỗ trợ (ví dụ khóa `…_one`/`…_other` + `Intl.PluralRules`), có thể viết lại tự nhiên hơn – danh sách chuỗi ở `docs/luong/QUYET_DINH_M.md` mục 7.
5. **Gộp `NOI_DUNG_M.md`** vào `docs/NOI_DUNG_CAN_XAC_MINH.md` (mục "Bản dịch tiếng Anh chưa duyệt").
