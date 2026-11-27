# Quyết định của luồng B – Điều khiển & cảnh lặn

Đây là các quyết định luồng B tự đưa ra khi người dùng vắng mặt. Mỗi mục ghi: vấn đề → lựa chọn → lý do. Mọi ngưỡng số nằm trong `src/core/aim.ts`, có test kèm theo, nên chỉnh ở một chỗ.

## Điều khiển cảm ứng

### 1. Chạm vào sinh vật = ngắm nhanh
- **Vấn đề:** cần một cách ngắm bằng cảm ứng, nhưng không được làm thay đổi cách chơi bằng chuột và bàn phím.
- **Lựa chọn:**
  - Chỉ những lần chạm thật (`pointer.wasTouch`) mới khóa sinh vật. Khi đã khóa, khung ngắm bám theo sinh vật đó.
  - Chạm lần nữa vào chính sinh vật đó thì chụp. Chạm vào chỗ trống thì thôi ngắm.
  - Nút 📷 vẫn hoạt động như cũ: giữ để ngắm, thả để chụp.
  - Chuột giữ cách cũ: giữ chuột phải để ngắm, bấm chuột trái để chụp.
  - Khóa tự bỏ khi:
    - sinh vật ra khỏi màn hình (lề 40 px),
    - sinh vật không còn nhận diện được (ngụy trang hoặc vùi),
    - đã chụp xong,
    - hoặc đã khóa quá 12 giây.
- **Lý do:**
  - Chạm hai lần là thao tác quen với học sinh.
  - Nếu cũng khóa khi bấm chuột trái thì sẽ phá cách "bấm để chụp" của người chơi máy tính.
  - Giới hạn 12 giây giúp khung không bị kẹt khi người chơi quên.

### 2. Bắt sự kiện chạm bằng `pointerdown` + `currentlyOver`, không dùng `gameobjectdown`
- **Vấn đề:** `GAMEOBJECT_DOWN` vẫn bắn ra khi ngón tay chạm vào nút DOM đè lên canvas, ví dụ joystick. Khi đó người chơi vừa bơi vừa khóa nhầm sinh vật.
- **Lựa chọn:** nghe `this.input.on('pointerdown')`. Sự kiện này chỉ bắn khi `pointer.downElement` là canvas. Trong danh sách sinh vật dưới ngón tay, chọn con gần tâm nhất, tính theo bán kính thân. Thêm `setTopOnly(false)` để bắt được cả sinh vật bị con khác che.
- **Lý do:** đây là cách ít tác dụng phụ nhất, và không phải sửa lớp DOM.

### 3. Mở rộng vùng chạm của sinh vật
- **Lựa chọn:**
  - Hình chữ nhật thân được phóng to 1,35 lần (`HIT_SCALE`) quanh tâm.
  - Mỗi chiều tối thiểu 48 px CSS (`MIN_TOUCH_PX`).
  - Đổi từ px CSS sang đơn vị thế giới bằng `cam.zoom / View.dpr`.
  - Vùng chạm được tính lại khi đổi zoom (`applyZoom`).
  - Với đàn cá, mỗi con có vùng chạm riêng.
- **Lý do:** cá nhỏ như cá ngựa hay tôm chỉ rộng 20–30 px trên điện thoại, nên nếu chạm đúng hình thì gần như không trúng.

### 4. Khi nào hiện chữ hướng dẫn kiểu cảm ứng
- **Lựa chọn:** `preferTouchHints() = Input.usingTouch || (isTouchDevice() && !Input.keyboardUsed)`.
- **Lý do:** laptop có màn cảm ứng mà người chơi đang dùng phím thì phải thấy hướng dẫn phím. Ngược lại, điện thoại phải thấy hướng dẫn cảm ứng ngay từ đầu, trước khi người chơi chạm lần nào.

### 5. Joystick trên màn dọc
- **Lựa chọn:**
  - Hành trình của joystick là `R = max(30, rộng × 0,4)`, tức là theo cỡ thật của joystick (132 px ở màn dọc).
  - Bỏ qua sự kiện `mousedown` giả mà trình duyệt sinh ra sau một lần chạm (`sourceCapabilities.firesTouchEvents`).
- **Lý do:**
  - Nếu giữ R cố định thì joystick nhỏ không bao giờ đạt tốc độ tối đa.
  - Nếu không bỏ qua chuột giả thì một lần chạm bị tính hai lần.

## Ngắm, khung và chấm sao

### 6. Khung ngắm tự co giãn theo sinh vật
- **Vấn đề:**
  - `scorePhoto` cần độ phủ khung tối thiểu `MIN_FILL` (0,12) và cận cảnh `CLOSEUP_FILL` (0,3).
  - Với khung cố định 300×210, cá nhỏ không bao giờ đủ độ phủ, còn cá lớn thì bị cắt mất thân.
- **Lựa chọn:**
  - Khung giữ tỉ lệ 300:210. Chiều rộng tiến dần (lerp) tới cỡ vừa sinh vật, sao cho thân chiếm khoảng 78% (`FIT_MARGIN`).
  - Giới hạn dưới: 130 px CSS, hoặc 70 px khi có ống kính macro.
  - Giới hạn trên: vừa màn hình.
  - Khi không có sinh vật, khung về cỡ mặc định 300 px CSS.
  - Ảnh chụp lấy đúng vùng của khung.
- **Lý do:**
  - Giống chế độ tự lấy nét và khung của máy ảnh, nên dễ hiểu.
  - Nâng cấp macro vẫn có giá trị, vì khung nhỏ hơn giúp cá nhỏ đạt 3★.

### 7. Sinh vật trong khung chậm 50% khi đang ngắm
- **Lựa chọn:**
  - Một sinh vật được tính là "trong khung" khi tâm của nó nằm trong khung, hoặc khi phần giao chiếm ít nhất 30% thân (`IN_FRAME_MIN`).
  - Hệ số 0,5 nhân vào `dt` của cả hành vi lẫn hoạt ảnh của riêng con đó.
  - Đồng hồ oxy, thợ lặn và các sinh vật khác chạy bình thường.
- **Lý do:** đúng yêu cầu 5.2, và không làm chậm cả game.

### 8. Sao do `scorePhoto` quyết định
- **Lựa chọn:**
  - DiveScene dựng `PhotoScoreInput` bằng `photoInput()` trong `aim.ts`, rồi gọi `scorePhoto`.
  - Các ngưỡng sao cũ trong `CONFIG.photo` không còn được dùng (xem yêu cầu tích hợp).
  - Với các sinh vật cùng giao với khung, con được chọn là con nhiều sao nhất, sau đó đến con có chất lượng `q` cao nhất.
  - `PhotoResult.quality = sao + min(0,99, q)`. Màn tổng kết của App vẫn chọn ảnh đẹp nhất theo trường này.
- **Lý do:** dùng đúng hợp đồng chung, và vẫn giữ được thứ tự "ảnh đẹp nhất".

### 9. Ngưỡng cho điều kiện đặc biệt (3★)

Ngưỡng nằm trong `aim.ts`. Đây là ngưỡng chơi game, không phải dữ kiện khoa học.

| Điều kiện | Ngưỡng |
|---|---|
| calm | độ hoảng < 0,3 và không bỏ chạy |
| group | ≥ 3 con cùng loài trong khung |
| side | đang bơi ngang (\|vx\| ≥ 4, không quay đầu) |
| approach | sinh vật đang tự bơi lại gần thợ lặn (chế độ tò mò, hoặc vận tốc hướng về thợ lặn ≥ 8) |
| steady | thợ lặn gần như đứng yên (≤ 45) |
| closeup | độ phủ ≥ `CLOSEUP_FILL` |
| emerged | phần bị vùi ≤ 20% |
| lit | đèn chiếu ≥ 70% |

- **Lý do:** mỗi điều kiện đều phải làm được trong một lượt lặn bình thường. Hai điều kiện approach và emerged cần thêm một chỉnh nhỏ trong Behavior (mục 10).

### 10. Chỉnh nhỏ trong Behavior
- **Lựa chọn:**
  - Sinh vật vùi cát (`buried`) chui ra khi thợ lặn ở gần và đứng yên trên 0,8 giây.
  - Sinh vật tò mò bật `approachMode` khi thợ lặn đứng yên trên 1,2 giây, ở trong khoảng 800, và sinh vật không đang bỏ chạy.
- **Lý do:** không có hai chỉnh này thì gần như không chụp được 3★ "emerged" và "approach". Cách chơi được thưởng là "bơi chậm, kiên nhẫn", đúng thông điệp giáo dục.

### 11. Công thức điểm nghiên cứu và `bestStars`
- **Lựa chọn:**
  - Giữ nguyên công thức điểm cũ, với số sao lấy từ `scorePhoto`.
  - `bestStars` chỉ tăng, không bao giờ giảm.
  - Gợi ý 3★ hiện dưới khung ngắm, ví dụ "3★: tiến lại thật chậm, đừng để nó hoảng" hoặc "Đúng lúc rồi – chụp ngay!".
- **Lý do:** đúng yêu cầu, và không làm mất tiến trình của người chơi.

## Ngày, đêm, tin đồn, thiết bị

### 12. Hạt giống mỗi lượt lặn
- **Lựa chọn:**
  - Ở chế độ `dive`, hạt giống là `diveSeed(dayKey(), Save.data.stats.dives, region, tier)`.
  - Mỗi phần dùng một luồng con riêng qua `hashSeed(seed, 'species' | 'creatures' | 'trash')`.
  - Cảnh nền ở màn tiêu đề vẫn dùng `Date.now()`.
- **Lý do:**
  - Cùng ngày, cùng số lượt lặn, cùng vùng thì ra cùng một cảnh. Nhờ vậy cả lớp gặp cùng một biển.
  - Các luồng con độc lập nên thêm rác không làm đổi loài xuất hiện.

### 13. Ban đêm
- **Lựa chọn:**
  - Đêm được tính bằng `isNight(new Date(startedAt))` lúc bắt đầu lặn, và giữ nguyên suốt lượt.
  - Loài được lọc bằng `isActiveNow(sp.activeTime, night)`.
  - Màn hình tối đi và vệt nắng giảm.
  - `DiveSummary.night` lấy cùng giá trị này.
- **Lý do:** cảnh không nên đổi giữa chừng khi đồng hồ qua 18 giờ.

### 14. Tin đồn hôm nay
- **Lựa chọn:** `rumorOfDay(dayKey(), loài hiếm)` cho cùng kết quả với luồng A. Nếu loài tin đồn có trong vùng/tầng đang lặn, khả năng xuất hiện của nó là `RUMOR_SPAWN_CHANCE` thay vì `RARE_SPAWN_CHANCE`.

### 15. Thiết bị Điểm Xanh
- **Lựa chọn:**
  - Dùng `gearBonus(Save.data.shop ?? {}, shop.json.items)`.
  - `oxygenSec` được cộng vào oxy tối đa (không âm).
  - `lampMul` và `speedMul` nhân vào tầm đèn và tốc độ, với chặn dưới 0,5.
- **Lý do:**
  - Hàm và dữ liệu là của luồng A. Luồng B chỉ áp dụng.
  - Chặn dưới giúp dữ liệu sai không làm game không chơi được.
  - Hiện tại `shop.json` rỗng và `gearBonus` trả về giá trị trung tính, nên game không đổi gì cho tới khi luồng A điền dữ liệu.

## Hướng dẫn và giao diện

### 16. Hướng dẫn lần đầu (`maybeOnboarding`)
- **Lựa chọn:**
  - Có 5 trang: bơi, ngắm và chụp, bơi chậm, nhặt rác, không chạm san hô.
  - Mỗi trang tự chuyển sau 6 giây, tổng cộng khoảng 30 giây.
  - Nút "Tiếp" và "Bỏ qua" luôn hiện. Phím Esc để bỏ qua, phím ←/→ để lật trang.
  - Trang bơi và trang chụp có hai bản chữ, cho bàn phím và cho cảm ứng.
  - Xem xong hoặc bỏ qua đều ghi `onboardingDone = true`.
  - Hình minh họa dùng hình vẽ có sẵn (`artUrl`) và emoji, không cần ảnh mới.
- **Lý do:**
  - Chữ ngắn, đủ cho học sinh lần đầu chơi.
  - Thông điệp san hô dùng lại đúng câu đã có trong App ("cần hàng chục năm để phục hồi"), nên không thêm nội dung khoa học mới.
- **Hướng dẫn 6 bước trong lượt lặn đầu được giữ nguyên.** Chỉ có chữ được chuyển sang `controls.tutorial.*`, cũng có bản phím và bản cảm ứng.

### 17. Gợi ý xoay ngang
- **Lựa chọn:**
  - Chỉ hiện trên thiết bị cảm ứng ở màn dọc.
  - Là một dải nhỏ dưới HUD, có nút ✕ 48 px.
  - Tự ẩn sau 12 giây.
  - Đóng thì không hiện lại trong phiên đó. Việc này không lưu vào bộ lưu, nên không đổi cấu trúc save.
- **Lý do:** gợi ý không được chặn chơi, và người chơi vẫn có thể chơi màn dọc.

### 18. Bố cục màn dọc 390×844
- **Lựa chọn:** CSS `@media (max-width: 600px)`, nằm trong `ui.css`:
  - Khối HUD trái thu hẹp.
  - Joystick 132 px.
  - Nút cảm ứng 60 px, nút chụp 84 px.
  - Toast, thông báo nổi lên và ô hướng dẫn được dời để không đè lên joystick và các nút.
  - Màn tiêu đề cuộn được, menu xếp 2 cột.
  - Thêm `@media (max-height: 500px)` cho điện thoại xoay ngang.
- **Lý do:** test Playwright kiểm tra không tràn màn hình, không chồng nhau và mọi nút ≥ 48×48.

### 19. Nút ≥ 48 px ở mọi nơi
- **Lựa chọn:**
  - `.tab`, `.btn.sea-btn`, `.eco-chip`, `button.badge` và các nút trong bảng 🧰 kiểm thử đều có `min-height: 48px`.
  - Riêng nút 🧰 trên dải cam được mở rộng vùng bấm bằng `::after`, để không làm dải cam dày hơn.
- **Lý do:** đúng yêu cầu 5.2. Cách này chỉ sửa CSS, không cần sửa TestTools.ts.

### 20. Minimap
- **Lựa chọn:** không vẽ minimap khi nó đang ẩn (`offsetParent === null`).
- **Lý do:** tiết kiệm một lần vẽ canvas 2D ở mỗi khung hình trên màn nhỏ.

### 21. Không dùng texture atlas
Xem `docs/HIEU_NANG.md`. Tóm tắt:
- Đo được khoảng 120–135 lệnh vẽ mỗi khung. Khoảng 72 trong số đó vẫn còn khi bỏ hết sinh vật, nên phần lớn lệnh vẽ đến từ cảnh nền.
- Trong phần của sinh vật, 34/48 con vẽ thân bằng Rope (pipeline riêng). Việc đổi pipeline làm batch bị cắt, dù dùng atlas hay không.
- Texture được dựng lúc chạy từ SVG, theo cỡ hiển thị × DPR × chất lượng, và chỉ cho những loài có trong vùng/tầng đang lặn. Muốn dùng atlas thì phải xếp texture lúc chạy, hoặc mất khả năng chỉnh độ nét theo máy.
- Khi không có GPU, điểm nghẽn là số điểm ảnh phải tô (fill-rate). Chất lượng Thấp giúp được (×3 ở màn DPR 2), còn atlas thì không.
- Rủi ro cao (phải sửa art/rasterize.ts, không phải file của luồng B), lợi ích không chắc.

### 22. Test e2e dùng bộ lưu kiểm thử gieo sẵn
- **Vấn đề:** lần đầu mở `?test=1` sẽ dựng 46 ảnh mẫu bằng SVG. Việc này làm trễ sự kiện `load` hơn 2 phút trên trình duyệt headless.
- **Lựa chọn:**
  - Test gieo trước một bộ lưu kiểm thử (chỉ ở khóa riêng `lan-sau-save-v1_test`): đã xem hướng dẫn, nâng cấp tối đa, chưa có loài nào.
  - Test dùng `waitUntil: 'domcontentloaded'`.
- **Lý do:**
  - Test nhanh và ổn định.
  - Chụp được ảnh "loài mới" thật.
  - Không đụng tới tiến trình thật của người chơi.

### 23. Cấu trúc e2e: mỗi project chỉ tải cảnh lặn một lần
- **Vấn đề:** tải một lượt lặn trên Edge headless mất 20–90 giây, tùy độ bận của máy. Khi chạy cùng 4 luồng khác, một bài test đã vượt giới hạn 120 giây.
- **Lựa chọn:** `controls.spec.ts` có 3 bài:
  - hướng dẫn lần đầu;
  - gợi ý xoay ngang, chỉ chạy ở mobile và kiểm ngay ở màn tiêu đề, vì dải này tự ẩn sau 12 giây;
  - một lượt lặn, chia thành nhiều `test.step`: HUD, di chuyển, ngắm (sinh vật chậm lại), chụp, và ở mobile thêm bước xoay ngang 844×390.
- **Lý do:** test nhanh hơn khoảng 5 lần (khoảng 1,5–2,7 phút thay vì 13 phút), mà vẫn biết được bước nào hỏng.

### 24. Spec đo FPS không chạy mặc định
- **Lựa chọn:** `controls-perf.spec.ts` chỉ chạy khi đặt `PERF=1`. Thêm `PERF_NOGPU=1` để đo với `--disable-gpu`.
- **Lý do:** số đo phụ thuộc máy, không nên làm hỏng lần chạy e2e thường. Tuy vậy, cách đo vẫn lặp lại được, để so sánh về sau.
