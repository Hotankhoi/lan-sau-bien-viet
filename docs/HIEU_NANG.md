# Hiệu năng cảnh lặn (luồng B, mục 5.2)

Kết quả đo khung hình (FPS) khi lặn ở hai cỡ màn hình và hai mức chất lượng đồ họa, có và không có GPU, cùng phần đánh giá có nên dùng texture atlas hay không.

## Kết luận nhanh

- **Có GPU (Edge headless, GPU tích hợp Intel UHD):** 32–50 FPS trên màn 1366×768 và 34–53 FPS trên màn 390×844. Chất lượng Thấp nhanh hơn Cao khoảng 25–35%. Game chơi được ở cả hai mức.
- **Không có GPU (`--disable-gpu`, WebGL chạy bằng phần mềm SwiftShader):** 9–10 FPS ở hầu hết các trường hợp. Riêng màn 390×844 chất lượng Thấp đạt 25 FPS. Máy trường học không có tăng tốc đồ họa nên chọn **chất lượng Thấp**.
- **Không làm texture atlas** (xem mục 4). Phần lớn lệnh vẽ đến từ việc đổi pipeline (Rope ↔ ảnh thường) và từ cảnh nền, không phải từ việc có quá nhiều texture.

## 1. Cách đo

- **Spec:** `tests/e2e/controls-perf.spec.ts`. Spec này không chạy mặc định, chỉ chạy khi đặt `PERF=1`.

  ```bash
  PERF=1 PW_PORT=4182 npx playwright test tests/e2e/controls-perf.spec.ts               # có GPU (cờ trong playwright.config.ts)
  PERF=1 PERF_NOGPU=1 PW_PORT=4182 npx playwright test tests/e2e/controls-perf.spec.ts  # --disable-gpu
  ```

  Kết quả JSON của mỗi lượt đo nằm ở `test-results/perf/<project>-<quality>[-nogpu].json`. Thư mục này không nằm trong git.

- **Mỗi lượt đo:**
  1. Bộ lưu kiểm thử được gieo sẵn với chất lượng Cao hoặc Thấp. Đây là khóa riêng `lan-sau-save-v1_test`, không đụng tới tiến trình thật.
  2. Vào `?test=1`, rồi lặn Miền Trung tầng 1 qua bảng 🧰.
  3. Bỏ qua 1,5 giây đầu.
  4. Bơi vòng D → S → A → W, mỗi hướng 1,5 giây, trong **12 giây**.
  5. Đếm khung hình bằng `requestAnimationFrame` để có FPS trung bình và thời gian khung p95/p99/tệ nhất. Mỗi giây cũng lấy mẫu `game.loop.actualFps` của Phaser.
  6. Sau đó, trong 60 khung, đếm số lệnh vẽ WebGL (`drawElements` + `drawArrays`) mỗi khung.
  7. Thêm 60 khung nữa trong lúc camera bỏ qua mọi sinh vật (`cameraFilter`). Chênh lệch giữa hai lần đếm là phần lệnh vẽ do sinh vật gây ra.

- **Hai project:**
  - `desktop`: 1366×768, DPR 1.
  - `mobile`: 390×844, DPR 2, cảm ứng. Ở chất lượng Cao, canvas lớn 780×1688 px.

- **Máy đo:**
  - CPU Intel Core i5-12500H, RAM 7,7 GB, Windows 11.
  - GPU: ANGLE chọn **Intel UHD Graphics (D3D11)**, không chọn RTX 3050 rời.
  - Trình duyệt: Microsoft Edge 158, headless, do Playwright điều khiển.
  - Cờ khi có GPU: `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`.
  - Ngày đo: 27/11/2026.

- **Giới hạn của phép đo:**
  - Trong lúc đo, các luồng khác (A, C, D, E) cũng chạy Playwright và Edge trên cùng máy. Có lúc máy chỉ còn khoảng 200 MB RAM trống.
  - Vì vậy số đo **thấp hơn so với máy rảnh**, và hai lần đo cùng cấu hình lệch nhau tới khoảng ±20%.
  - Headless không phải điện thoại thật: màn 390×844 ở đây chỉ là giả lập cỡ màn hình và DPR, còn CPU/GPU vẫn là của laptop.
  - FPS trung bình có tính cả giai đoạn "khởi động" vài giây đầu (xem mục 3).

## 2. Kết quả

### Có GPU (Intel UHD, D3D11), 12 giây mỗi lượt, đo 2 lần

| Màn hình | Chất lượng | FPS TB (lần 1 / lần 2) | p95 khung (ms) | p99 (ms) | Lệnh vẽ/khung | …không có sinh vật |
|---|---|---|---|---|---|---|
| 1366×768 | Cao | 32,0 / 38,1 | 48,8 / 56,0 | 104 / 90 | 127 / 133 | 73 |
| 1366×768 | Thấp | 40,2 / 50,0 | 42,3 / 34,9 | 63 / 55 | 113 / 131 | 71 |
| 390×844 (DPR 2) | Cao | 44,2 / 34,4 | 35,3 / 48,6 | 49 / 63 | 121 / 120 | 72 |
| 390×844 (DPR 2) | Thấp | 52,8 / 45,6 | 34,9 / 41,9 | 56 / 83 | 103 / 87 | 71 |

FPS của Phaser (`actualFps`) lấy mẫu mỗi giây ở lần 2:
- 1366×768, Cao: tăng từ 17 lên 46.
- 1366×768, Thấp: từ 33 lên 52.
- 390×844, Cao: từ 25 lên khoảng 35.
- 390×844, Thấp: từ 36 lên 45.

### Không có GPU (`--disable-gpu` → WebGL chạy bằng SwiftShader trên CPU)

| Màn hình | Chất lượng | FPS TB | p95 (ms) | Lệnh vẽ/khung | …không có sinh vật |
|---|---|---|---|---|---|
| 1366×768 | Cao | 9,2 | 133 | 132 | 72 |
| 1366×768 | Thấp | 10,1 | 117 | 130 | 73 |
| 390×844 (DPR 2) | Cao | 8,7 | 150 | 135 | 78 |
| 390×844 (DPR 2) | Thấp | 25,2 | 50 | 123 | 75 |

Mọi lượt đo đều có:
- 48 sinh vật trong cảnh, trong đó 34 con có thân uốn bằng `Rope` (pipeline `RopePipeline`);
- khoảng 98–103 texture;
- `maxTextures` = 16 texture mỗi batch.

## 3. Nhận xét

1. **Giai đoạn khởi động.** FPS thấp trong 3–6 giây đầu rồi tăng dần. Thời gian này trùng với lúc texture sinh vật được dựng từ SVG (`art/rasterize.ts` → canvas), shader được biên dịch và trình duyệt dọn bộ nhớ. Đây là chi phí một lần cho mỗi lượt lặn. Hướng cải thiện có thể làm sau: dựng trước texture của các loài trong vùng ngay lúc đang ở màn chọn vùng.
2. **Chất lượng Thấp giúp rõ nhất khi không có GPU ở màn DPR 2.** Từ 8,7 lên 25,2 FPS, vì canvas còn 1/4 số điểm ảnh và tắt vệt nắng/gợn nước. Khi có GPU, mức tăng là khoảng 25–35%.
3. **Lệnh vẽ: khoảng 120–135 mỗi khung, trong đó khoảng 72 đến từ cảnh nền.** Cảnh nền gồm các lớp World, hạt nước, vệt nắng, rác, bóng đổ, thợ lặn và hiệu ứng nước. Sinh vật chỉ thêm khoảng 50–60 lệnh vẽ cho 48 con, mà chỉ một phần trong số đó đang ở trên màn hình. Số lệnh vẽ gần như không đổi giữa Cao và Thấp, và giữa có hay không có GPU. Như vậy điểm nghẽn khi không có GPU là **số điểm ảnh phải tô** (fill-rate), không phải số lệnh vẽ.
4. **Không đo được mức tăng thời gian khung do các tính năng mới của luồng B** (vùng chạm mở rộng, kiểm tra trong khung, chấm sao mỗi khung), vì nó nhỏ hơn độ dao động của máy. Các tính năng này là phép tính hình chữ nhật trên khoảng 50 sinh vật mỗi khung, chỉ chạy khi đang ngắm. Riêng minimap giờ không vẽ khi bị ẩn (màn hẹp), nên bớt một lần vẽ canvas 2D mỗi khung trên điện thoại.

## 4. Đánh giá texture atlas → **không làm** ở giai đoạn này

Một texture atlas sẽ gộp các texture nhỏ vào vài tấm lớn, để batch không bị cắt mỗi khi số texture vượt `maxTextures` (16). Có bốn lý do không làm:

1. **Phần lớn lệnh vẽ không do đổi texture.**
   - Khoảng 72 trên 130 lệnh vẽ vẫn còn khi bỏ hết sinh vật.
   - Với sinh vật, 34/48 con vẽ thân bằng `Rope` (`RopePipeline`), xen giữa các lớp ảnh trước/sau (`MultiPipeline`). Mỗi lần đổi pipeline đều làm batch bị cắt, dù dùng atlas hay không. Xúc tu vẽ bằng `Graphics` cũng vậy.
   - Atlas chỉ bớt được một phần nhỏ trong khoảng 50–60 lệnh vẽ của sinh vật.
2. **Texture được dựng lúc chạy, theo cỡ hiển thị.**
   - Mỗi loài được dựng từ SVG theo đúng cỡ hiển thị × DPR × chất lượng (`RasterSettings.res`), cắt theo từng lớp, và chỉ dựng những loài có trong vùng/tầng đang lặn.
   - Muốn dùng atlas thì phải xếp texture vào atlas ngay lúc chạy (DynamicTexture/RenderTexture). Việc này thêm một lần vẽ lại, tốn bộ nhớ, và dễ làm hỏng phần uốn thân của Rope (Rope dùng UV của cả texture).
   - Atlas dựng sẵn lúc build thì mất khả năng chỉnh độ nét theo máy, và tăng dung lượng tải về.
3. **Điểm nghẽn khi không có GPU là fill-rate** (mục 3.3). Atlas không giúp được, còn chất lượng Thấp thì giúp (×3 ở màn DPR 2).
4. **Rủi ro cao, lợi ích không chắc.** Phải sửa `art/rasterize.ts` (không phải file của luồng B) và `entities/CreatureView.ts`, ngay trước đợt tích hợp nhiều luồng.

**Những hướng đáng làm hơn, nếu sau này cần:**
- Gom các thân Rope cạnh nhau theo thứ tự vẽ để bớt việc đổi pipeline.
- Tìm hiểu khoảng 72 lệnh vẽ của cảnh nền trong `systems/World.ts`, ví dụ gộp các lớp tĩnh thành ít texture hơn.
- Nếu FPS dưới 30 trong khoảng 5 giây, hiện gợi ý "Chuyển sang chất lượng Thấp". Việc đổi chất lượng hiện cần tải lại trang (App.ts), nên đó là yêu cầu tích hợp, chưa làm.
- Dựng trước texture của vùng ở màn chọn vùng, để bớt giật trong vài giây đầu lượt lặn.

## 5. Giai đoạn 2 – luồng F (thử thách khi lặn)

### Thêm gì vào mỗi khung

- **Vệt nước của vùng dòng chảy:**
  - Mỗi vùng có 26 ảnh nhỏ ở chất lượng Cao, 14 ở chất lượng Thấp. Tối đa 3 vùng mỗi tầng, tức ≤ 78 ảnh (Thấp: ≤ 42).
  - Tất cả dùng chung **một** texture 128×16 (`streak`), cùng blend ADD, cùng depth. Vì thế chúng gộp chung một batch.
  - Chỉ những vùng gần camera mới được bật hiển thị và cập nhật vị trí (`updateCurrents`); vùng xa thì ẩn hẳn, không tốn gì.
- **Luật chơi mới là phép tính số học nhỏ mỗi khung**, không vẽ thêm gì:
  - lực dòng chảy: tối đa 3 hình elip;
  - loài nhút nhát: một phép chiếu vận tốc cho mỗi con;
  - san hô: dùng lại vòng lặp va chạm sẵn có;
  - oxy: vài phép nhân.
- **Tầng 3:** chỉ đổi bán kính vòng sáng (một uniform của shader), không thêm lớp vẽ.
- **Dấu "?" của loài bí ẩn:** là phần tử DOM của HUD, dùng chung cơ chế marker sẵn có, chỉ có 1 dấu.

### Đo lại (28/11/2026, cùng máy và cùng cách đo như mục 1, có GPU)

Thêm tùy chọn `PERF_CURRENT=1` cho `tests/e2e/controls-perf.spec.ts`: đặt thợ lặn vào giữa một vùng dòng chảy trước khi đo, nên vệt nước luôn ở trên màn hình. Đây là trường hợp nặng nhất.

```bash
PERF=1 PW_PORT=4191 npx playwright test tests/e2e/controls-perf.spec.ts                   # bơi bình thường
PERF=1 PERF_CURRENT=1 PW_PORT=4191 npx playwright test tests/e2e/controls-perf.spec.ts    # trong vùng dòng chảy
```

| Màn hình | Chất lượng | Bơi bình thường: FPS TB / p95 (ms) / lệnh vẽ (không sinh vật) | Trong vùng dòng chảy: FPS TB / p95 (ms) / lệnh vẽ (không sinh vật) |
|---|---|---|---|
| 1366×768 | Cao | 73,8 / 21,4 / 111 (64) | 51,3 / 34,8 / 92 (74) |
| 1366×768 | Thấp | 80,6 / 27,4 / 121 (74) | 49,7 / 34,3 / 76 (62) |
| 390×844 (DPR 2) | Cao | 80,6 / 20,9 / 105 (69) | 42,8 / 41,8 / 81 (69) |
| 390×844 (DPR 2) | Thấp | 41,2 / 48,7 / 117 (71) | 78,1 / 27,7 / 73 (64) |

Nhận xét:

1. **Mọi lượt đều ≥ 41 FPS trung bình.** Giai đoạn 1 đo được 32–53 FPS trên cùng máy. Không thấy hiệu năng tụt.
2. **Vệt nước gần như không thêm lệnh vẽ.**
   - Phần lệnh vẽ của cảnh nền (cột "không sinh vật") khi ở trong vùng dòng chảy là 62–74, nằm trong cùng khoảng với lúc bơi bình thường (64–74).
   - Tổng lệnh vẽ trong vùng dòng chảy còn thấp hơn, vì vùng nằm giữa nước (cách đáy ≥ 180 px) nên ít sinh vật trên màn hình hơn.
3. **FPS dao động rất mạnh giữa các lượt.** Ví dụ 390×844 Thấp được 41 rồi 78, 1366×768 Cao được 74 rồi 51, không theo chiều nào cố định.
   - Nguyên nhân là máy đang chạy các luồng khác cùng lúc (giới hạn đã nêu ở mục 1).
   - Vì vậy **không kết luận được** chênh lệch FPS do riêng vệt nước gây ra. Con số đáng tin hơn là lệnh vẽ (ý 2).
4. **Chưa đo khi không có GPU** (`PERF_NOGPU=1`). Phép đo đó không cho thấy được phần thêm của luồng F, vì điểm nghẽn ở đó là fill-rate. Vệt nước là ảnh nhỏ 6 px, nên nếu có tốn thì cũng rất ít.
   - Cách giảm nếu cần: hạ số vệt ở chất lượng Thấp (`per` trong `DiveScene.makeCurrents`), hoặc đặt `CONFIG.current.perTier` của tầng đó về 0.
5. **Chưa thử trên điện thoại thật.** 390×844 ở đây vẫn là giả lập trên laptop.
