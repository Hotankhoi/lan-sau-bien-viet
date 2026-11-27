# Yêu cầu tích hợp của luồng B – Điều khiển & cảnh lặn

Đây là những việc agent chính (hoặc luồng sở hữu file) cần làm khi gộp nhánh `phase-1-B-controls`. Luồng B **không** sửa file nào ngoài danh sách sở hữu. Mức độ:
- **Cần:** phải làm khi gộp.
- **Nên:** làm thì tốt hơn.
- **Tùy:** có thể bỏ qua.

## Agent chính

1. **`README.md`, bảng điều khiển (dòng 30–42)** – *Nên.* Thêm các dòng sau:
   - Cảm ứng: "Chạm vào sinh vật = ngắm (khung bám theo) · chạm lần nữa = chụp · chạm chỗ trống = thôi ngắm". Nút 📷 vẫn giữ để ngắm, thả để chụp.
   - "Khung ngắm tự co giãn theo cỡ sinh vật; ống kính macro cho khung nhỏ hơn (cá nhỏ dễ 3★)".
   - "Lúc đang ngắm, sinh vật trong khung bơi chậm lại một nửa".
   - Lần đầu bấm "Lặn ngay" sẽ hiện hướng dẫn nhanh 5 trang (có nút Bỏ qua).
   Lý do: hành vi mới của luồng B, và README là của agent chính.

2. **`src/config.ts` → `CONFIG.photo.star3`, `CONFIG.photo.star2`** – *Nên.* Hai ngưỡng này không còn được dùng, vì sao giờ do `scorePhoto` (core/photoScore.ts) quyết định. Đề nghị xóa, hoặc ghi chú "không dùng – xem core/photoScore.ts", để không ai chỉnh nhầm.
   - Vẫn đang dùng: `frameW` (cỡ khung mặc định), `starMul`, `repeatFactor`, `cooldown`.
   - Đã kiểm bằng `grep`: không còn chỗ nào đọc `star3`/`star2`.

3. **`src/game/bus.ts`** – *Tùy.* Sự kiện mới `'aim:hud'` (DiveScene → Hud) đang dùng kiểu `AimHud`, khai báo trong `src/scenes/DiveScene.ts`. Hud nhập kiểu này qua `import type`. Nếu muốn mọi kiểu sự kiện nằm chung một chỗ thì chuyển `AimHud` sang `bus.ts`, cạnh `HudState`.

4. **`src/ui/App.ts`, màn Cài đặt** – *Tùy.* Thêm nút "Xem lại hướng dẫn nhanh":
   - Đặt `Save.update(d => d.onboardingDone = false)` rồi gọi `maybeOnboarding(ctx)`.
   - Hiện chưa có cách xem lại sau lần đầu.
   - Chữ cho nút có thể thêm khóa `controls.onboarding.replay`. Luồng B chưa thêm vì không có chỗ dùng.

5. **`src/systems/TestData.ts` / `src/ui/TestTools.ts`, chế độ kiểm thử** – *Nên.*
   - **Vấn đề:** lần đầu mở `?test=1`, `fillTestPhotos` dựng 46 ảnh SVG ngay khi tải trang. Trên Edge headless mất hơn 2 phút: khoảng 11 ảnh sau 120 giây, và sự kiện `load` của trang bị trễ đến hết thời gian đó.
   - **Đề nghị:** bắt đầu dựng sau `load`, bằng `requestIdleCallback` hoặc `setTimeout` sau `window.onload`. Hoặc tạo `Image` dưới dạng `decode()` ngoài document.
   - Test của luồng B đã tránh vấn đề này bằng cách gieo sẵn bộ lưu kiểm thử.
   - Câu hướng dẫn trong bảng 🧰 ("giữ Space/chuột phải để ngắm, bấm để chụp") nên thêm "hoặc chạm vào sinh vật (cảm ứng)".

6. **`index.html`** – *Tùy.* Thẻ viewport chưa có `viewport-fit=cover`, nên trên iPhone có tai thỏ giá trị `env(safe-area-inset-*)` bằng 0. CSS của luồng B đã có giá trị dự phòng, nên không lỗi; chỉ là chưa tránh được tai thỏ khi xoay ngang.

7. **Gợi ý chất lượng Thấp cho máy yếu** – *Tùy.*
   - Khi không có GPU (SwiftShader), cảnh lặn chỉ đạt 9–10 FPS ở chất lượng Cao. Ở màn 390×844, chất lượng Thấp đạt 25 FPS (xem `docs/HIEU_NANG.md`).
   - Có thể thêm: nếu `game.loop.actualFps` dưới 30 trong khoảng 5 giây thì hiện toast "Máy hơi chậm – chuyển sang chất lượng Thấp?".
   - Việc đổi chất lượng hiện nằm ở App.ts, và cần tải lại trang, nên đây là việc của agent chính.
   - Luồng B có thể cung cấp sự kiện `'perf:slow'` từ DiveScene nếu cần.

## Luồng A – Lõi (`core/shop.ts`, `data/shop.json`)

8. **`gearBonus`** – *Cần (khi luồng A điền dữ liệu).*
   - DiveScene đã gọi `gearBonus(Save.data.shop ?? {}, shop.json.items)` mỗi lượt lặn và áp ba trường:
     - `oxygenSec`: cộng vào oxy tối đa, chặn ≥ 0;
     - `lampMul`: nhân vào tầm đèn;
     - `speedMul`: nhân vào tốc độ bơi.
   - Hai hệ số nhân có chặn dưới 0,5.
   - Luồng A chỉ cần giữ đúng chữ ký và ý nghĩa; mặc định trung tính là `{ oxygenSec: 0, lampMul: 1, speedMul: 1 }`.
   - Chưa test được tác dụng thật, vì hiện `items` rỗng và hàm còn là khung.

9. **Tin đồn hôm nay** – *Kiểm khi gộp.*
   - Luồng B tăng tỉ lệ xuất hiện cho `rumorOfDay(dayKey(), SPECIES.filter(s => s.rarity === 'hiem'))`.
   - Luồng A hiển thị kết quả của đúng lời gọi đó.
   - Khi gộp, nên mở cả hai để chắc là chúng chỉ cùng một loài.

## Luồng C – Sổ tay & ảnh

10. **`src/ui/Hud.ts`** – *Thông báo.* Hai chỗ gọi `maybeAutoCompare(this.root, sp.id).then(() => this.closeModal());` được giữ nguyên từng ký tự. Phần còn lại của Hud đã chuyển chữ sang `controls.*` và đổi một số class:
   - `.warn-loss`, `.warn-actions` trong thẻ cảnh báo nguy hiểm;
   - `.pp-new`, `.pp-none` trong thông báo nổi khi chụp;
   - `.vf-name`, `.vf-stars`, `.vf-hint` trong khung ngắm.
   Nếu luồng C có CSS bám vào cấu trúc cũ của thẻ ghi nhận thì cần kiểm lại.

## Mọi luồng (CSS chung `ui.css`)

11. **Kích thước tối thiểu 48 px** – *Kiểm khi gộp.* Luồng B đã đặt `min-height: 48px` cho:
     - `.tab` (thêm cả `min-width: 48px` và `display: inline-flex`),
     - `.btn.sea-btn`, `.eco-chip`, `button.badge`,
     - các nút trong bảng 🧰.
     Màn hình của luồng khác dùng `.tab`, như tiến trình, sổ tay và lớp học, sẽ cao hơn một chút. Khi gộp nên nhìn qua các màn đó ở 390×844.

12. **Màn tiêu đề ở màn dọc** – *Thông báo.* `.screen:has(> .title-wrap)` giờ cuộn dọc được (`overflow-y: auto`), và `.menu` xếp 2 cột khi rộng ≤ 600 px. Nếu luồng nào thêm nút vào menu tiêu đề, nút đó sẽ tự vào lưới 2 cột này.
