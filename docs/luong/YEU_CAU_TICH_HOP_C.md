# Yêu cầu tích hợp – Luồng C

Các file dưới đây không thuộc luồng C nên tôi không sửa. Agent chính làm khi gộp nhánh `phase-1-C-journal`.

## Bắt buộc (nếu không sẽ sai sự thật về bản quyền)

1. **`src/ui/App.ts` – màn "Nguồn dữ liệu & Kê khai AI" (`credits()`, khoảng dòng 542)**
   Câu hiện tại: *"Toàn bộ hình minh họa sinh vật và môi trường được vẽ bằng mã (SVG/WebGL), không sử dụng ảnh chụp hay hình vẽ của bên thứ ba."* – **không còn đúng**: game nay có 41 ảnh chụp thật của bên thứ ba.
   Đề xuất (đưa vào i18n của luồng sở hữu App):
   > Sinh vật và môi trường trong lúc chơi được vẽ bằng mã (SVG/WebGL). Màn "So sánh: Trong game – Ngoài đời" dùng ảnh chụp thật của các tác giả trên iNaturalist và Wikimedia Commons, chỉ với giấy phép CC0, Public Domain, CC BY hoặc CC BY-SA; mỗi ảnh đã được thu nhỏ và chuyển sang WebP. Danh sách tác giả và giấy phép: nút "📷 Nguồn ảnh".

   Thêm nút trong màn đó:
   ```ts
   import { openImageCredits } from './compare';
   h('button', { class: 'btn', onclick: () => openImageCredits(this.ctx(), () => this.credits()) }, '📷 Nguồn ảnh')
   ```
   (`openImageCredits(ctx, back?)` – tham số `back` tùy chọn, mặc định về màn tiêu đề.)

2. **`README.md` dòng 98** – cùng câu "không dùng ảnh chụp hay hình vẽ của bên thứ ba" → sửa như trên, trỏ tới `src/data/image-credits.json`, `docs/DUYET_ANH.html`, và cách chạy lại `npx tsx scripts/images/fetch-species-images.ts [--only id1,id2] [--html-only]`.

3. **Duyệt ảnh bởi người thật trước khi nộp**: 41 mục trong `src/data/image-credits.json` đang `verifiedByHuman: false`. Một thành viên nhóm mở `docs/DUYET_ANH.html` (mở trực tiếp bằng trình duyệt, đường dẫn tương đối `../public/species/`), đối chiếu đúng loài rồi đổi thành `true`. Xem `docs/luong/CAN_XAC_MINH_C.md` mục 1.

## Nên làm

4. **Cài đặt "Tự hiện so sánh ảnh thật"** (`src/ui/App.ts` → `settings()`): thêm công tắc cho `Save.data.settings.compareAutoShow` (đã có trong `save.ts`, mặc định `true`). Hiện người chơi chỉ tắt được qua ô "Không tự hiện nữa" trên màn so sánh, chưa bật lại được.
5. **`tools/playtest-conservation.ts`** (dòng ~98–146) dùng bộ chọn của thẻ chi tiết cũ (`.detail .sheet`, `.detail .right .btn.icon`, `.detail h4` "🔎 Nhận dạng" ngay sau khi bấm ô loài). Nay bấm ô loài mở **thẻ nhanh** `.qcard`; nội dung cũ nằm ở lớp "Đọc thêm" `.detail.full .sheet` (bấm `.qc-more`). Cần sửa script nếu còn dùng: bấm `.scard` → `.qcard .qc-more` → kiểm tra trong `.detail.full`.
6. **`src/data/types.ts`** – các chuỗi hiển thị `BEHAVIOR_HINT`, `IUCN_INFO`, `REDBOOK_INFO`, nhãn tầng/vùng/độ hiếm vẫn là tiếng Việt viết cứng (Sổ tay dùng lại). Khi làm đa ngôn ngữ, chuyển sang i18n.
7. **`docs/NOI_DUNG_CAN_XAC_MINH.md`** – gộp `docs/luong/CAN_XAC_MINH_C.md` (ảnh thiếu/chưa duyệt, 4 tên chưa tới bậc loài, Sách Đỏ "dự kiến").
8. **`docs/KHAI_BAO_AI.md`** đã có dòng "Ảnh thật của loài" – khớp với cách làm (AI chỉ viết script tải/thu nhỏ/ghi nguồn, không tạo ảnh). Không cần sửa; có thể thêm: "Danh sách loại tay ảnh không phù hợp học sinh: `scripts/images/exclude.json`".
9. **PWA** (`vite.config.ts`): đã precache `species/*-thumb.webp` (≈ 220 KB) và cache lúc chạy ảnh lớn `species/*.webp` – khớp với cách màn so sánh tải ảnh lười. Không cần sửa.
10. **`.gitignore`** đã có `scripts/images/.cache/` – giữ nguyên (ảnh tải về là dữ liệu không tin cậy, không đưa lên repo).

## Giao diện luồng C cung cấp (để các luồng khác gọi)

- `openCompare(root, speciesId, { auto? })`, `maybeAutoCompare(root, speciesId)` (Hud đã gọi), `openImageCredits(ctx, back?)`, `openCreditsOverlay(root)`, `closeTopCompare()`, `closeAllCompare()`, `creditFor(id)` – `src/ui/compare/index.ts`.
- `Journal.back()` đóng lần lượt: so sánh/nguồn ảnh → hệ sinh thái → Đọc thêm → thẻ nhanh → "Biển Đông cần chúng"; trả `false` khi không còn lớp nào (App đóng Sổ tay) – giữ nguyên hợp đồng cũ.
- `toSpeciesView`, `starTotals`, `buildClue`, `redBookValue` – `src/core/species.ts` (thuần, có test).
