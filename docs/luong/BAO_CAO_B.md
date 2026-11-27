# Báo cáo luồng B – Điều khiển & cảnh lặn

Nhánh `phase-1-B-controls`, tách từ commit hợp đồng `fe9afc3`. Không push, không merge.

## Đã làm

### 5.2 Điều khiển & hiệu năng

- **Hàm thuần `src/core/aim.ts` + 23 test** (`aim.test.ts`). Gồm:
  - hình chữ nhật và vùng giao;
  - `expandHitArea` (×1,35, tối thiểu 48 px CSS);
  - `creatureSpeedFactor` (0,5 khi sinh vật nằm trong khung lúc ngắm);
  - `fitFrameWidth` (khung tự co giãn theo sinh vật);
  - `photoInput()` → `PhotoScoreInput`;
  - 8 điều kiện đặc biệt cho 3★ (`specialActive`).
- **Chạm để ngắm (cảm ứng):**
  - Chạm vào sinh vật thì khung ngắm bám theo nó. Chạm lần nữa thì chụp. Chạm chỗ trống thì thôi ngắm.
  - Chuột và bàn phím vẫn dùng như cũ.
  - Vùng chạm của mỗi sinh vật đặt bằng `setInteractive` theo `expandHitArea`, và được cập nhật khi zoom.
- **Sinh vật trong khung bơi chậm 50%** trong lúc ngắm. Chỉ con đó chậm lại, đồng hồ oxy và phần còn lại vẫn chạy bình thường.
- **Mọi nút ≥ 48×48 px CSS:** HUD, nút cảm ứng, hướng dẫn, gợi ý xoay, `.tab`, thẻ, bảng 🧰. Playwright kiểm tra ở 1366×768, 390×844 và 844×390.
- **Màn dọc 390×844:**
  - Joystick 132 px, hành trình theo cỡ thật.
  - HUD không tràn ra ngoài và các khối không chồng lên nhau.
  - Màn tiêu đề cuộn được, menu xếp 2 cột.
- **Gợi ý xoay ngang** (`installRotateHint`): dải nhỏ có nút ✕, tự ẩn sau 12 giây, không chặn chơi.
- **Hướng dẫn lần đầu** (`maybeOnboarding`):
  - 5 trang, mỗi trang 6 giây (khoảng 30 giây), tự chuyển trang.
  - Có nút Tiếp, nút Bỏ qua luôn hiện, phím Esc và ←/→.
  - Chữ theo thiết bị (bàn phím hoặc cảm ứng).
  - Chỉ hiện một lần (`onboardingDone`).
- **Hướng dẫn 6 bước trong lượt lặn đầu** được giữ nguyên, chữ chuyển sang i18n.
- **i18n:** mọi chữ của HUD, nút cảm ứng, thông báo nổi khi chụp, thẻ ghi nhận, thẻ cảnh báo, hướng dẫn và gợi ý xoay đều nằm trong `src/data/i18n/vi/controls.json`.
- **Đo FPS** (`tests/e2e/controls-perf.spec.ts`, chạy khi `PERF=1`) và đánh giá texture atlas: kết luận không làm. Chi tiết trong `docs/HIEU_NANG.md`.

### 5.3 Cảnh lặn

- **Chấm sao bằng `scorePhoto`:**
  - DiveScene dựng `PhotoScoreInput`, gồm tâm, độ phủ, phần thấy được và điều kiện đặc biệt.
  - Với các sinh vật trong khung, con được chọn là con nhiều sao nhất.
  - Gợi ý 3★ hiện dưới khung ngắm.
  - Công thức điểm nghiên cứu giữ nguyên. `bestStars` không bao giờ giảm.
- **Điều kiện đặc biệt:** calm, group, side, approach, steady, closeup, emerged, lit.
  - Behavior được chỉnh nhẹ để "emerged" và "approach" làm được khi người chơi đứng yên chờ.
- **Hạt giống theo ngày:** `diveSeed(dayKey(), stats.dives, region, tier)`, chia luồng con cho loài, sinh vật và rác.
- **Ban đêm:** lọc loài bằng `isActiveNow`, màn hình tối đi, `DiveSummary.night`.
- **Tin đồn hôm nay:** loài tin đồn xuất hiện với tỉ lệ `RUMOR_SPAWN_CHANCE`.
- **Thiết bị Điểm Xanh:** `gearBonus(Save.data.shop, shop.json.items)` → oxy cộng thêm, tầm đèn, tốc độ bơi.

## Commit

| Hash | Nội dung |
|---|---|
| `e39a0e7` | Hàm thuần ngắm/chạm/chấm ảnh + test |
| `fa5e81f` | Tích hợp vào DiveScene/Behavior/Hud/controls/CSS/i18n |
| `470e4c6` | Hướng dẫn lần đầu + gợi ý xoay ngang |
| `235afcd` | E2E điều khiển + spec đo FPS |
| `82b381e` | E2E thêm bước xoay ngang 844×390; spec FPS đếm lệnh vẽ có/không có sinh vật |
| `0f3de54` + commit cuối | Tài liệu luồng B: HIEU_NANG, QUYET_DINH_B, YEU_CAU_TICH_HOP_B, BAO_CAO_B |

## Kiểm tra

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | qua |
| `npm test` | 4 file, 49 test qua (23 test mới trong `aim.test.ts`) |
| `npm run build` | qua |
| `PW_PORT=4182 npx playwright test tests/e2e/controls.spec.ts` | 5 qua, 1 bỏ qua có chủ ý (gợi ý xoay ngang không áp dụng cho desktop). Không có console error hay pageerror. |
| `PERF=1 PW_PORT=4182 npx playwright test tests/e2e/controls-perf.spec.ts` | 4 qua. FPS xem `docs/HIEU_NANG.md`. |

Nội dung `controls.spec.ts`, chạy ở cả project desktop (1366×768) và mobile (390×844):
1. **Hướng dẫn lần đầu:**
   - Bấm "Lặn ngay" thì hướng dẫn hiện ra, với chữ theo thiết bị.
   - Nút Tiếp/Bỏ qua ≥ 48 px. Bấm Tiếp thì sang trang 2. Bấm Bỏ qua thì tới bản đồ.
   - Tải lại trang thì hướng dẫn không hiện nữa.
2. **Gợi ý xoay ngang** (chỉ mobile): dải cao dưới 80 px, nằm trong màn hình, không phủ lên nút "Lặn ngay"; nút ✕ ≥ 48 px và đóng được.
3. **Lượt lặn:**
   - HUD: mọi nút ≥ 48×48, các khối HUD không tràn và không chồng lên nhau, không có thanh cuộn ngang.
   - Di chuyển: mobile kéo joystick bằng sự kiện chạm thật (CDP), desktop giữ phím D; thợ lặn bơi sang phải.
   - Gọi cá mập vây đen ra trước mặt.
   - Ngắm: mobile chạm vào nó (khung khóa vào con đó), desktop giữ chuột phải trên nó. Khung hiện ra, và tâm con vật nằm trong khung lúc ngắm, tức là đang bị làm chậm.
   - Chụp: mobile chạm lần nữa, desktop bấm chuột trái. Thông báo nổi có tên loài và ≥ 1★.
   - Mobile xoay ngang 844×390: HUD vẫn vừa màn hình, nút ≥ 48 px, gợi ý xoay tự ẩn.
   - Không có console error hay pageerror.

## FPS (Edge headless, Intel UHD, 12 giây/lượt; chi tiết trong `docs/HIEU_NANG.md`)

| | 1366×768 Cao | 1366×768 Thấp | 390×844 Cao | 390×844 Thấp |
|---|---|---|---|---|
| Có GPU | 32–38 | 40–50 | 34–44 | 46–53 |
| `--disable-gpu` (SwiftShader) | 9,2 | 10,1 | 8,7 | 25,2 |

Khoảng 120–135 lệnh vẽ mỗi khung, trong đó khoảng 72 đến từ cảnh nền. Số đo lấy trong lúc 4 luồng khác cũng chạy Playwright trên cùng máy, nên đây là số thấp.

## Chưa làm / chưa kiểm được

- **Thiết bị Điểm Xanh:** `shop.json` của luồng A còn rỗng và `gearBonus` còn là khung, nên chưa thấy được tác dụng thật. Code chỉ đọc kết quả và có chặn dưới.
- **Ban đêm:** chưa có e2e, vì phụ thuộc đồng hồ thật (`isNight`). Phần lọc loài dùng hàm của hợp đồng và đã được typecheck.
- **Điện thoại thật** (iOS Safari, Android Chrome): chưa thử. Mới chỉ giả lập bằng Playwright (hasTouch, isMobile, DPR 2).
- **Texture atlas:** không làm, theo đánh giá trong `docs/HIEU_NANG.md`. Đã ghi các hướng tối ưu khác để làm sau.
- **Xem lại hướng dẫn nhanh từ Cài đặt:** cần sửa App.ts, xem yêu cầu tích hợp số 4.

## Cách tự kiểm tra

```bash
npm ci
npm run typecheck && npm test && npm run build
PW_PORT=4182 npx playwright test tests/e2e/controls.spec.ts           # e2e desktop + mobile
PERF=1 PW_PORT=4182 npx playwright test tests/e2e/controls-perf.spec.ts  # đo FPS (thêm PERF_NOGPU=1 để tắt GPU)
```

Thử bằng tay:
- Mở `/?test=1` trên điện thoại hoặc trong DevTools với chế độ cảm ứng.
- Bấm 🧰 rồi chọn "Tầng 1" của Miền Trung.
- Chạm vào một con cá: khung bám theo nó và có gợi ý 3★. Chạm lần nữa để chụp.
- Muốn xem lại hướng dẫn lần đầu: dùng cửa sổ ẩn danh, mở `/` (không có `?test=1`) rồi bấm "Lặn ngay".
