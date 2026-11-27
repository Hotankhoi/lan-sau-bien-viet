# Yêu cầu tích hợp – Luồng A

Việc agent chính (hoặc luồng sở hữu file) cần làm khi gộp nhánh `phase-1-A-core`. Luồng A không sửa các file dưới đây.

## Bắt buộc / nên làm

1. **Màn tiêu đề trên điện thoại dọc tràn khỏi màn hình** – `src/ui/App.ts` (`title()`) + `src/ui/ui.css` (luồng B / agent chính).
   - Hiện trạng (có từ trước luồng A): ở 390×844, menu 11 nút một cột (`@media (max-width: 860px) .menu { grid-template-columns: 1fr }`) có đáy ở ~829 px → chân trang (`.title-foot`) và khối nhiệm vụ của luồng A (`Progress.titlePanel`, nằm ngay dưới menu) bị đẩy ra ngoài màn hình, không cuộn được (`html, body { overflow: hidden }`, `.screen` không có `overflow`). Điện thoại ngang 844×390 cũng vậy.
   - Đề xuất (chọn một):
     a. Cho màn tiêu đề cuộn được: thêm class (vd `title-screen`) vào `.screen` của màn tiêu đề và CSS `.title-screen { overflow-y: auto; touch-action: pan-y; } .title-screen .title-wrap { margin: auto; }` (hoặc `justify-content: safe center`).
     b. Hoặc giữ menu 2 cột trên điện thoại (nút ~48 px, chữ 15 px) – 11 nút còn 6 hàng (~360 px) thì logo + menu + khối nhiệm vụ (48 px) + chân trang vừa 844 px.
   - Khối nhiệm vụ của luồng A trên màn hẹp chỉ cao 48 px (một hàng) nên không cần sửa gì thêm ở phía A.

2. **`src/ui/controls.ts` (luồng B)** – `isTyping` chỉ bỏ qua `INPUT`/`SELECT`. Đề nghị thêm `TEXTAREA` (và `isContentEditable`):
   ```ts
   const isTyping = (e: KeyboardEvent) => { const el = e.target as HTMLElement | null; return !!el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.isContentEditable); };
   ```
   Lý do: ô dán mã sao lưu là `<textarea>`; luồng A đã tạm chặn bằng `stopPropagation` trên ô của mình, nhưng các luồng khác (vd ô ghi chú, câu trả lời tự luận) sẽ gặp cùng lỗi Space/mũi tên bị `preventDefault`.

3. **Luồng B áp dụng thiết bị phụ của Cửa hàng Xanh khi lặn** – `src/scenes/DiveScene.ts`:
   ```ts
   import shop from '../data/shop.json';
   import { gearBonus } from '../core/shop';
   const g = gearBonus(Save.data.shop, shop.items as ShopItem[]);
   // oxy: + g.oxygenSec giây (cộng sau phần bình oxy lớn cũ); tốc độ tối đa × g.speedMul; tầm đèn × g.lampMul
   ```
   Chữ ký `gearBonus` giữ nguyên như hợp đồng. Id món: `o2_reserve` (oxy), `fins_training` (tốc độ), `lamp_battery` (đèn).

## Gợi ý (không bắt buộc)

4. **Thông báo trong lượt lặn** – nếu muốn báo "nhiệm vụ hoàn thành" ngay trong lượt (không chờ nổi lên), có thể gọi `diveContribution` (`src/core/missions.ts`) với dữ liệu tạm của lượt. Hiện luồng A chỉ xử lý ở `onDiveEnd` theo hợp đồng.
5. **Tổng kết lượt lặn** (`App.summary`) có thể thêm nút "🎯 Mục tiêu" → `Progress.openGoals(ctx, 'missions')` để học sinh xem nhiệm vụ vừa xong.
6. **Màn Cài đặt** đã có nút "Sao lưu / Khôi phục" (agent chính đã gắn sẵn) – không cần sửa. Nút "← Quay lại" của màn sao lưu về lại màn Cài đặt (`ctx.settings()`).
7. **Prettier**: `src/core/save.ts` (agent chính viết) chưa định dạng theo Prettier; luồng A giữ nguyên để tránh diff lớn. Có thể chạy `npm run format` khi gộp.
