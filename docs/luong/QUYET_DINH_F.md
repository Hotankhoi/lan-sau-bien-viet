# Quyết định của luồng F – Thử thách khi lặn (giai đoạn 2, mục 6.1)

Người dùng vắng mặt nên luồng F tự quyết các điểm dưới đây. Mỗi mục: vấn đề → lựa chọn → lý do. Mọi số là **số cân bằng trò chơi** (giây, px, px/s), nằm trong `src/config.ts`, không phải dữ kiện khoa học.

## Khảo sát ban đầu (đã có gì từ giai đoạn 1)

| Phần | Đã có ở giai đoạn 1 | Còn thiếu (luồng F làm) |
|---|---|---|
| Oxy | giảm theo thời gian, ×2,2 khi tăng tốc, theo tầng, cấp bình; hết oxy → `endDive('oxygen')` | bơi nhanh (không tăng tốc) chưa tốn thêm; logic nằm trong DiveScene, chưa có test; tổng kết chụp lại lúc `endDive` nên ảnh chụp ngay trước khi nổi có thể thiếu điểm/loài mới |
| Loài nhút nhát | thanh "độ hoảng" tăng dần cho mọi loài, `shy` ×1,5 | chưa có luật "ngưỡng tốc độ + bán kính R" rõ ràng, chưa có hằng số, chưa có test |
| San hô | trừ 3 Điểm Xanh, chờ 2,5 giây **theo từng khóm** | lướt qua nhiều khóm liền nhau bị trừ dồn dập; phần ghi vào lượt (`session.green`) có thể âm hơn số thật bị trừ; chưa có test |
| Tầng 3 | tối (`dark` 0,86), chùm đèn theo cấp đèn | vòng sáng quanh thân cố định 170/250 px, không theo cấp đèn |
| Dòng chảy | không có | làm mới |
| Seed | `diveSeed(...)` + luồng con `hashSeed(seed,'species'|'creatures'|'trash')` | logic nằm trong DiveScene, chưa có test "cùng seed → cùng vị trí" |
| Lặn nhanh, loài bí ẩn | khung rỗng | làm mới |

## 1. Tách logic thành hàm thuần `src/core/dive/`
- **Lựa chọn:** 8 module (`oxygen`, `shy`, `coral`, `current`, `spawn`, `explored`, `light`, `mystery`), mỗi module một file test. Hàm nhận cấu hình làm tham số; DiveScene/Behavior truyền `CONFIG.*` vào. Test dùng chính `CONFIG` để kiểm hằng số thật.
- **Lý do:** đúng nguyên tắc "logic tách khỏi Phaser"; đổi số cân bằng ở một chỗ, test vẫn kiểm đúng số đang dùng.

## 2. Oxy
- **Lựa chọn:**
  - Tốc độ tiêu (giây oxy / giây chơi) = hệ số tầng × (tăng tốc ? `sprintMul`×(1 − 0,12×cấp chân vịt), không dưới 1 : 1 + `fastSwimExtra`×mức nhanh).
  - "Mức nhanh" tăng tuyến tính từ 0 ở `diver.calmSpeed` (70 px/s) tới 1 ở `diver.maxSpeed` (205 px/s); `fastSwimExtra` = 0,35.
  - Dung tích = `baseSeconds` + cấp bình × `perTankLevel` + giây từ thiết bị Điểm Xanh (giữ nguyên số của giai đoạn 1).
  - Chạm sinh vật nguy hiểm vẫn không bao giờ làm oxy về 0 (giữ như cũ, tối thiểu 0,001).
- **Lý do:** đề yêu cầu "nhanh hơn khi bơi nhanh"; bơi chậm để quan sát được thưởng bằng thời gian lặn dài hơn, khớp thông điệp "bơi chậm".

## 3. Hết oxy: không "chết", giữ ảnh và rác
- **Lựa chọn:** hết oxy → `endDive('oxygen')` như cũ (thợ lặn nổi lên, màn tổng kết ghi "Hết oxy – bạn đã tự động nổi lên an toàn…"). Bản tổng kết giờ được dựng bằng `finishDive(session, reason)` **lúc phát `dive:end`** (sau 1,45 giây), không phải lúc bắt đầu nổi.
- **Lý do:** ảnh được chấm và lưu trong callback chụp màn hình (khung hình kế tiếp). Trước đây tổng kết sao chép `research` ngay lúc `endDive` nên điểm của ảnh chụp sát lúc hết oxy bị thiếu. Ảnh, loài mới và rác đều đã được ghi vào bộ lưu ngay khi xảy ra nên tiến trình không bao giờ mất.

## 4. Loài nhút nhát: luật ngưỡng + bán kính
- **Lựa chọn:** `CONFIG.shy = { radius: 320, fleeSpeed: 160 }`.
  - "Tốc độ lại gần" = thành phần vận tốc **bơi** của thợ lặn hướng về sinh vật (bơi ngang qua, bơi ra xa → ≤ 0).
  - Trong bán kính R và tốc độ lại gần > 160 px/s → bỏ chạy ngay. Ngược lại không chạy, kể cả khi ở sát bên.
  - Độ "lo lắng" 0..1 (tăng từ `calmSpeed` tới ngưỡng, tối đa 0,9 trên thanh hoảng) chỉ để hiện thanh hoảng và cho điều kiện ảnh 3★ "calm"; tự nó không làm bỏ chạy.
  - Bỏ hai luật cũ cho riêng loài `shy` (hoảng khi ở gần < 70 px, hoảng vì đèn ở tầng > 1) vì trái với "lại gần chậm thì không chạy". Mọi loài `shy` hiện ở Tầng 1 nên luật đèn vốn không áp dụng. Các hành vi khác giữ nguyên.
- **Vì sao 160:** bơi thường tối đa 205 px/s (> ngưỡng → lao tới là cá chạy); vừa ngắm vừa bơi tốc độ ×0,55, kể cả chân vịt cấp 2 và thiết bị "tập bơi" cấp 2 chỉ ≈ 154 px/s (< ngưỡng). Người chơi bàn phím (không có cần analog) vẫn có cách lại gần chậm: giữ ngắm. Có test kiểm bất đẳng thức này.
- **Không tính phần trôi theo dòng chảy** vào tốc độ lại gần (sinh vật cũng trôi theo dòng).

## 5. San hô: thời gian chờ chung
- **Lựa chọn:** `CONFIG.coral.cooldownSec = 3`, tính **chung cho mọi khóm** (trước đây 2,5 giây theo từng khóm). Thời gian theo giờ trong game (`elapsed`), nên lúc tạm dừng không trôi.
  - Lần chạm được tính: trừ `|green.coralHit|` = 3 Điểm Xanh nhưng không để tổng xuống dưới 0; đếm `coralHits`; hiện lời nhắc `controls.coral.hit`; nảy ra như cũ.
  - Hết Điểm Xanh: vẫn đếm va chạm và hiện lời nhắc (không kèm số điểm).
  - Trong thời gian chờ: không trừ, không đếm, không nảy (giống giai đoạn 1 trong lúc khóm đang chờ).
  - `session.green` ghi **phần thật sự bị trừ** (hàm `applyGreen`) – áp dụng cho mọi lần cộng/trừ Điểm Xanh, kể cả "làm loài hiếm hoảng sợ".
- **Lý do:** đề yêu cầu "thời gian chờ giữa hai lần trừ"; tính chung thì cọ dọc một rạn dày không bị trừ dồn dập; màn tổng kết không hiện số âm lớn hơn số thật.

## 6. Vùng dòng chảy
- **Có trong mọi tầng:** Tầng 1: 2 vùng, Tầng 2: 3 vùng, Tầng 3: 2 vùng (`CONFIG.current.perTier`). Lý do: thử thách đều ở mọi nơi; Tầng 2 rộng nhất về chiều cao nên nhiều hơn.
- **Hình dạng:** ellipse ở giữa nước, bán trục 380–620 × 130–200 px, mép dưới cách đáy ≥ 180 px (ít đẩy vào san hô), không đặt trong 650 px + bán trục quanh điểm xuất phát (x = 700), không chồng nhau. Hướng gần như nằm ngang (nghiêng tối đa ±0,25 rad), sang trái hoặc phải.
- **Lực đẩy:** 55–95 px/s ở tâm, giảm mượt (smoothstep) ra mép. Cộng thẳng vào **vị trí** (không cộng vào vận tốc bơi) → không bị giới hạn tốc độ bơi "nuốt" mất, đứng yên thì trôi rõ, bơi ngược dòng chậm hơn, nhưng luôn bơi ngược được (sức đẩy < 205 px/s). Không làm tốn thêm oxy, không làm loài nhút nhát hoảng.
- **Nhìn thấy được:** vệt nước sáng (texture `streak`, hòa trộn ADD) chạy theo hướng dòng: 26 vệt/vùng ở chất lượng Cao, 14 ở Thấp; chỉ cập nhật vùng gần camera. Tầng 3 dùng màu xanh lam sáng ít đỏ để còn thấy qua bóng tối của shader. Lần đầu trôi vào mỗi vùng: lời nhắc `controls.current.enter`.
- **Không áp dụng cho sinh vật và rác**, không có ở nền màn tiêu đề. Lý do: đơn giản, không đổi hành vi đã cân bằng ở giai đoạn 1.
- Đây là **cơ chế trò chơi**, không mô phỏng hải lưu thật; chữ hiển thị không nêu dữ kiện khoa học nào.

## 7. Seed: vị trí sinh vật + rác (+ dòng chảy)
- **Lựa chọn:** `pickSpawns` / `placeCreatures` / `placeTrash` / `planCurrents` nhận `seed` của lượt và tự tách luồng con `hashSeed(seed, 'species' | 'creatures' | 'trash' | 'currents')`, dùng `mulberry32` của `src/core/rng.ts` (thay cho `rng` xorshift của `art/style-bible.ts`).
- **Hệ quả:** cùng một seed cho bố cục khác với bản giai đoạn 1 (chỉ đổi bộ sinh số), nhưng vẫn "cả lớp cùng ngày, cùng lượt thứ n thấy cùng một biển" khi dùng cùng phiên bản. Địa hình (`World`) giữ nguyên bộ sinh số cũ nên đáy biển không đổi.
- Sau khi sinh ra, sinh vật bơi theo AI dùng `Math.random` (không theo seed) – đề chỉ yêu cầu vị trí.

## 8. Tầng 3: vòng sáng theo cấp đèn
- **Lựa chọn:** `lampLight()` – bán kính vòng sáng quanh thân = 170 px (thợ lặn) / 250 px (tàu lặn) × (1 + 0,3 × cấp đèn) × hệ số pin đèn; tầm và nón chùm đèn giữ số cũ. Độ tối Tầng 3 (`dark` 0,86) giữ nguyên.
- **Lý do:** đề yêu cầu "tầm nhìn là vòng sáng bán kính theo cấp đèn"; trước đây chỉ chùm đèn theo cấp, vòng sáng cố định. Tầng 3 vốn cần đèn cấp 1 (`tierLock`), chỉ tiết học mới vào được Tầng 3 với đèn cấp 0 – khi đó vòng sáng nhỏ hơn.

## 9. Lặn nhanh
- **Ghi `stats.visitedTiers`** ngay đầu mỗi lượt lặn (`mode === 'dive'`), mọi chế độ (thường, tiết học, bài về nhà, Chế độ lớp học), chỉ ghi khi chưa có.
- **`quickDiveMenu(ctx)`:** một hàng dưới menu màn tiêu đề: "⚡ Lặn nhanh" + theo từng vùng: tên ngắn + nút "T1", "T2"… (≥ 48×48 px). Tầng = `exploredTiers(visitedTiers, loài đã ghi nhận, REGIONS)`.
- **Tôn trọng khóa:** tầng đang bị `regionLock`/`tierLock` **không hiện nút** (thay vì hiện nút mờ) để hàng luôn gọn; còn lại không tầng nào → `null`. Ví dụ: tiết học từng đưa học sinh xuống vùng chưa mở → vùng đó không có nút cho tới khi mở khóa.
- Màn hẹp (≤ 600 px): hàng không xuống dòng, cuộn ngang trong hàng (không làm trang tràn ngang, không làm màn tiêu đề cao thêm quá ~56 px).
- Bấm nút → `maybeOnboarding(ctx)` (thường bỏ qua ngay) → `ctx.dive(vùng, tầng)`.

## 10. Loài bí ẩn trong lượt lặn
- **Lựa chọn:** chỉ chế độ thường: `diveModeOf({ lesson: isLessonActive(), homework: isHomeworkActive() })` → `activeMystery(...)`. Loài được thêm vào danh sách chọn loài nếu chưa có (không phụ thuộc tỉ lệ hiếm/huyền thoại, không lọc ngày/đêm – mọi loài hiện đều chưa xác minh `activeTime` nên vốn luôn có mặt), vị trí theo seed như loài khác.
- **Dấu hiệu nhẹ:** chấm vàng "?" lấp lánh (CSS, tắt hiệu ứng khi `prefers-reduced-motion`) trên đầu loài đó cho tới khi chụp được; dùng loại marker `'new'` đã có trong `HudState` nên không phải sửa `bus.ts`. Đầu lượt có lời nhắc "Có một loài bí ẩn ở quanh đây…" (không lộ tên).
- **Chụp được (≥ 1★)** → lời chúc `controls.mystery.found` (lúc này mới hiện tên – thẻ ghi nhận cũng hiện tên). Không ghi `foundAt` (luồng I làm ở `onDiveEnd`).
- **"Chế độ lớp học" cũ** (cờ riêng `classMode` trong App.ts): đã thêm `DiveParams.classroom` + `Flow.dive(region, tier, { classroom })`, cảnh lặn coi như tiết học. App.ts chưa truyền cờ này (không thuộc luồng F) → cho tới khi tích hợp, loài bí ẩn vẫn có thể xuất hiện ở chế độ đó. Yêu cầu tích hợp số 2.

## 11. Chữ hiển thị
- Chữ mới: `controls.coral.hit`, `controls.current.enter`, `controls.mystery.{hint,found,marker}`, `controls.quickdive.{title,hint,tier,aria}`. Bỏ `controls.dive.coral` (không còn ai dùng). Lời nhắc san hô dùng lại câu đã có trong repo ("San hô cần hàng chục năm để phục hồi").

## 12. E2E
- `tests/e2e/dive.spec.ts`: 4 bài, mỗi bài tải tối đa một lượt lặn (tải cảnh lặn là phần chậm nhất).
  1. Một lượt Miền Trung T1: ghi `visitedTiers` → giữ thợ lặn trong một khóm san hô (xa sinh vật nguy hiểm, không sát đá) cho tới lần trừ thứ hai, kiểm tra lần 1 trừ đúng 3, lần 2 cách lần 1 ≥ 3 giây giờ trong game → chụp ảnh → nhặt rác → đặt oxy ≈ 0 → tổng kết "Hết oxy", đủ ảnh, đủ rác, bộ lưu còn loài + `stats.dives` tăng.
  2. Lặn nhanh: bộ lưu có `visitedTiers` + một loài + một loài bí ẩn; chỉ hiện các tầng không khóa; bấm → lặn thẳng; loài bí ẩn có mặt + dấu "?".
  3. Mở hết 9 tầng: hàng dài hơn màn hình dọc vẫn nằm gọn trong khung, menu không bị đẩy tràn ra ngoài, nút cuối tới được bằng cách cuộn ngang trong hàng.
  4. Chưa khám phá gì → không có hàng Lặn nhanh.
- Điều khiển thợ lặn trong test bằng cách đặt toạ độ qua `window.__game` (không lái bằng phím) để test ổn định; phần chạm/joystick đã có `controls.spec.ts` kiểm.

## 13. Kiểu xuống dòng
- Giữ nguyên kiểu xuống dòng của từng file (DiveScene/Behavior/Hud dùng CRLF, các file khác LF) để khi gộp không bị diff cả file.

## 14. Bố cục màn tiêu đề khi hàng Lặn nhanh dài
- **Lỗi tìm thấy khi chụp ảnh kiểm tra:** khi đã khám phá nhiều tầng, chiều rộng tự nhiên của hàng Lặn nhanh làm `.title-wrap` rộng hơn 390 px. Kết quả là cả menu bị đẩy tràn ra mép phải trên điện thoại. Bài e2e số 2 không bắt được vì chỉ có 2 nút.
- **Cách sửa (chỉ trong CSS luồng F):** `.quickdive { width: 0; min-width: 100% }`. Hàng góp chiều rộng 0 vào khung cha, rồi giãn bằng khung cha; danh sách bên trong tự cuộn ngang. Chọn cách này thay vì `contain: inline-size` vì chạy được cả trên Safari cũ (máy tính bảng trường học).
- Desktop: các nội dung căn giữa hàng; điện thoại: căn trái để cuộn tự nhiên.
- Thêm bài e2e số 3 (mở hết 9 tầng). Đã thử bài này với CSS cũ: nó báo lỗi (menu tràn tới x ≈ 866 px trên màn 390 px).

## 15. Màn tiêu đề cuộn dọc được ở mọi cỡ màn hình
- Ở 1366×768, màn tiêu đề **đã** cao hơn màn hình từ trước khi có Lặn nhanh: các nút giai đoạn 2 đẩy bảng nhiệm vụ và các ô cuối xuống dưới mép, mà trước đây chỉ bản điện thoại cuộn được.
- Hàng Lặn nhanh nằm ngay dưới menu nên cũng bị khuất. Vì `ui.css` thuộc luồng F, đã cho `.screen:has(> .title-wrap)` cuộn dọc ở mọi cỡ màn hình (thanh cuộn mảnh). Khi nội dung vừa màn hình thì không có gì thay đổi.
- Bài e2e số 2 kiểm tra cuộn tới hàng Lặn nhanh trên cả desktop lẫn mobile.
