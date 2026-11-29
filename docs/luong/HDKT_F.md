# Hướng dẫn kỹ thuật – Luồng F: Thử thách khi lặn

Tài liệu cho người bảo trì cảnh lặn: code nằm ở đâu, hằng số thử thách là gì, chỉnh thế nào, thêm thử thách mới ra sao. Sẽ được gộp vào `docs/HUONG_DAN_KY_THUAT.md` (xem `YEU_CAU_TICH_HOP_F.md` mục 4).

## 1. Cấu trúc code

Nguyên tắc: **luật chơi là hàm thuần** trong `src/core/dive/` (không import Phaser hay DOM, có test Vitest). `DiveScene` chỉ đọc trạng thái, gọi các hàm này, rồi vẽ.

```
src/config.ts                 hằng số cân bằng (mục 2)
src/core/dive/                hàm thuần + test (*.test.ts cùng thư mục)
  oxygen.ts                   dung tích, tốc độ tốn oxy, bước oxy, hết oxy, finishDive (giữ ảnh + rác)
  shy.ts                      loài nhút nhát: tốc độ lại gần, có bỏ chạy hay không
  coral.ts                    chạm san hô: hình va chạm, trừ Điểm Xanh có thời gian chờ, không âm
  current.ts                  vùng dòng chảy: đặt theo seed, lực đẩy tại một điểm
  spawn.ts                    chọn loài + đặt sinh vật + đặt rác theo seed (kể cả loài bí ẩn)
  light.ts                    tầm/chùm/vòng sáng của đèn theo cấp đèn (Tầng 3 tối)
  explored.ts                 khóa "vùng:tầng", visitedTiers, danh sách tầng cho Lặn nhanh
  mystery.ts                  loài bí ẩn: chỉ chế độ thường, nhận biết lúc chụp được
src/scenes/DiveScene.ts       cảnh lặn Phaser (dựng lượt, vòng lặp, chụp ảnh, kết thúc)
src/systems/Behavior.ts       hành vi sinh vật (dùng shy.ts cho loài "shy")
src/systems/World.ts          địa hình, san hô, đá (không đổi ở luồng F)
src/ui/Hud.ts                 HUD DOM: thêm dấu "?" (marker "new") cho loài bí ẩn
src/ui/quickdive/             hàng "⚡ Lặn nhanh" dưới menu tiêu đề (quickDiveMenu(ctx))
src/game/flow.ts              Flow.dive(region, tier, { classroom })
src/data/i18n/vi/controls.json  mọi chữ mới: controls.coral.*, controls.current.*, controls.mystery.*, controls.quickdive.*
```

### Một lượt lặn trong `DiveScene`

1. `init(p)`: đặt lại mọi trạng thái của lượt (oxy, `coralGuard`, `currents`, `streaks`, `mysteryId`…).
2. `setup()`:
   - Tính seed: `diveSeed(ngày, số lượt đã lặn, vùng, tầng)`.
   - Tạo `World`, rồi tính `light = lampLight(...)`.
   - Với `mode === 'dive'`: `markVisited()` ghi `stats.visitedTiers`, sau đó chọn loài bí ẩn qua `mysteryForDive` và `diveModeOf`.
   - Tạo sinh vật (`spawnCreatures` → `pickSpawns` + `placeCreatures`), rác (`spawnTrash` → `placeTrash`), dòng chảy (`makeCurrents` → `planCurrents`), rồi thợ lặn.
3. `update()` → `updateDiver(dt)`:
   - Lực dòng chảy `currentAt` được cộng thẳng vào vị trí, không vào vận tốc. Nhờ vậy giới hạn tốc độ bơi không xóa mất nó, và nó không tốn oxy, không làm loài nhút nhát sợ.
   - Va san hô: `touchesCoral` + `coralHit`.
   - Oxy: `oxygenDrainRate` → `stepOxygen` → `mustSurface` → `endDive('oxygen')`.
4. `Behavior.update`: loài `shy` dùng `shyReaction` (bỏ chạy hay chỉ "căng thẳng").
5. `takePhoto()`: nếu `isMysteryCatch` thì hiện lời chúc mừng một lần. Cảnh lặn **không** ghi `foundAt`; việc đó do luồng I làm ở `onDiveEnd`.
6. `endDive(reason)`: sau hiệu ứng nổi lên 1,45 s, tạo tổng kết bằng `finishDive(session, reason)`. Ảnh, rác, nghiên cứu và loài mới được giữ nguyên cả khi hết oxy.

### Seed và bố cục

Mỗi phần dùng một luồng số ngẫu nhiên riêng: `mulberry32(hashSeed(seed, '<nhãn>', ...))`, với nhãn `'species'`, `'creatures'`, `'trash'`, `'currents'`. Vì thế:

- cùng seed → cùng bố cục (có test);
- thêm một loại đối tượng mới không làm xê dịch các loại cũ;
- địa hình (`World`) vẫn dùng seed như giai đoạn 1.

## 2. Hằng số thử thách (`src/config.ts`)

Mọi số dưới đây là **số cân bằng trò chơi** (giây, px, px/s), không phải dữ kiện khoa học.

| Nhóm | Hằng số | Giá trị | Ý nghĩa | Chỉnh thế nào |
|---|---|---|---|---|
| `oxygen` | `baseSeconds` | 200 | giây oxy khi chưa nâng cấp, bơi chậm | tăng → lượt dài hơn |
| | `perTankLevel` | 50 | +giây mỗi cấp "Bình oxy lớn" | phải khớp mô tả nâng cấp trong `UPGRADES` |
| | `sprintMul` | 2,2 | tăng tốc tốn gấp bấy nhiêu lần | giảm nếu học sinh hết oxy quá nhanh |
| | `finsSprintSave` | 0,12 | mỗi cấp chân vịt giảm 12 % phần tốn thêm khi tăng tốc | giữ ≤ 0,3 (hàm chặn ở 90 %) |
| | `fastSwimExtra` | 0,35 | bơi ở tốc độ tối đa tốn thêm 35 % (dưới `diver.calmSpeed` không tốn thêm) | 0 = tắt luật "bơi nhanh tốn oxy" |
| | `tierMul` | 1 / 1,25 / 1 | hệ số theo tầng (Tầng 3 có tàu lặn) | |
| | `lowThreshold` | 0,25 | dưới mức này HUD báo oxy thấp | |
| `diver` | `calmSpeed` | 70 | tốc độ "bơi chậm" (px/s) | dùng chung cho oxy và loài nhút nhát |
| `shy` | `radius` | 320 | bán kính R (px) | tăng → loài nhút nhát cảnh giác từ xa hơn |
| | `fleeSpeed` | 160 | tiếp cận nhanh hơn ngưỡng này (px/s, thành phần hướng về sinh vật) thì bỏ chạy | phải nằm giữa tốc độ khi ngắm (~155) và tốc độ bơi tối đa (205), nếu không test `shy.test.ts` báo lỗi |
| `coral` | `cooldownSec` | 3 | thời gian chờ giữa hai lần trừ (dùng chung cho mọi khóm san hô) | |
| `green` | `coralHit` | −3 | Điểm Xanh bị trừ mỗi lần (không xuống dưới 0) | |
| `current` | `perTier` | 2 / 3 / 2 | số vùng dòng chảy mỗi tầng | 0 = tắt dòng chảy ở tầng đó |
| | `strength` | 55–95 | lực đẩy ở tâm vùng (px/s) | luôn giữ < `diver.maxSpeed` (205) để còn bơi ngược dòng được |
| | `rx`, `ry` | 380–620, 130–200 | bán trục vùng (px) | |
| | `safeR` | 650 | không có vùng nào quanh điểm xuất phát | |
| | `groundGap` | 180 | mép dưới vùng cách đáy ít nhất (px) | giảm → dòng chảy dễ đẩy vào san hô hơn |
| `lamp` | `halo`, `haloSub` | 170, 250 | vòng sáng quanh thợ lặn / tàu lặn ở cấp đèn 0 (px) | Tầng 3 chỉ thấy trong vòng sáng + chùm đèn |
| | `haloPerLevel` | 0,3 | mỗi cấp đèn mở rộng vòng sáng 30 % | |
| | `range`/`cone`, `rangeHi`/`coneHi` | 560/0,5, 800/0,62 | tầm và độ mở chùm đèn khi chưa có / đã có đèn công suất cao | |

Sau khi chỉnh, chạy `npm test`. Các test trong `src/core/dive/*.test.ts` kiểm tra các ràng buộc quan trọng: ngưỡng bỏ chạy so với tốc độ ngắm, dòng chảy yếu hơn tốc độ bơi, vùng dòng chảy không đè lên điểm xuất phát.

## 3. Thêm một thử thách mới

1. Viết hàm thuần trong `src/core/dive/<ten>.ts`. Nhận cấu hình làm tham số (không đọc `CONFIG` bên trong) để test được với số giả.
2. Viết `src/core/dive/<ten>.test.ts`: các trường hợp biên, và cùng seed → cùng kết quả nếu có ngẫu nhiên. Mọi số ngẫu nhiên lấy từ `mulberry32(hashSeed(seed, '<nhãn mới>', ...))`.
3. Thêm hằng số vào `CONFIG` trong `src/config.ts`, có chú thích đơn vị.
4. Trong `DiveScene`:
   - thêm trường trạng thái và đặt lại trong `init()`;
   - dựng trong `setup()`;
   - cập nhật trong `updateDiver()` hoặc `update()`.
   Chỉ cập nhật đối tượng gần camera (xem `updateCurrents`) để giữ hiệu năng.
5. Chữ hiển thị đặt trong `controls.json`, gọi bằng `t('controls.<nhóm>.<khóa>')`. Test `i18n.test` báo lỗi nếu thiếu khóa.
6. Nếu thử thách cần lưu dữ liệu mới, **không** tự thêm trường lưu: ghi yêu cầu tích hợp (SaveData do agent chính quản lý).

## 4. Lặn nhanh và loài bí ẩn

- **Lặn nhanh** (`quickDiveMenu(ctx)`):
  - Danh sách = `visitedTiers` ∪ các tầng có loài đã ghi nhận (`exploredTiers`), trừ tầng đang khóa (`regionLock`/`tierLock`). Rỗng thì trả `null` và không hiện gì.
  - Bấm nút sẽ gọi `ctx.dive(region, tier)`, đi thẳng vào lượt lặn, không qua bản đồ.
  - Hàng này đóng góp chiều rộng 0 cho `.title-wrap` (`width: 0; min-width: 100%`). Danh sách dài thì tự cuộn ngang, nên không đẩy menu tràn ra ngoài màn 390 px.
- **Loài bí ẩn**: chỉ ở chế độ thường. Không có trong tiết học (`isLessonActive()`), bài về nhà (`isHomeworkActive()`) hay "Chế độ lớp học" cũ (`DiveParams.classroom`).
  - `activeMystery(...)` trả về id nào thì `pickSpawns` bảo đảm loài đó có mặt, ở vị trí theo seed.
  - HUD hiện dấu "?" lấp lánh tới khi chụp được.

## 5. Lệnh kiểm tra

```bash
npm run typecheck && npm test                                         # gồm 8 file test của src/core/dive
npx vitest run src/core/dive                                          # chỉ phần luồng F
npm run build
PW_PORT=4191 npx playwright test tests/e2e/dive.spec.ts               # e2e thử thách khi lặn (desktop + mobile)
PW_PORT=4191 npx playwright test tests/e2e/controls.spec.ts tests/e2e/smoke.spec.ts
PERF=1 PW_PORT=4191 npx playwright test tests/e2e/controls-perf.spec.ts   # đo FPS (docs/HIEU_NANG.md)
PERF=1 PERF_CURRENT=1 PW_PORT=4191 npx playwright test tests/e2e/controls-perf.spec.ts   # đo khi đang ở trong vùng dòng chảy
```

Thử bằng tay:

1. Mở `?test=1`, vào bảng 🧰 → "Lượt lặn".
2. Trong DevTools, `__game.scene.getScene('Dive')` cho phép đặt `oxygen`, `dx`/`dy`; `currents` là danh sách vùng dòng chảy.
