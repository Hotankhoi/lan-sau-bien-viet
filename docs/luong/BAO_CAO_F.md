# Báo cáo luồng F – Thử thách khi lặn (giai đoạn 2, mục 6.1 HS2)

Nhánh `phase-2-F-dive`, tách từ `ff0e752` (hợp đồng chung giai đoạn 2). Chưa push, chưa merge.

## 1. Đã làm

Luật chơi nằm trong hàm thuần `src/core/dive/` (không import Phaser hay DOM, có test). `DiveScene` gọi các hàm này. Cấu trúc và cách chỉnh: `docs/luong/HDKT_F.md`. Các lựa chọn: `docs/luong/QUYET_DINH_F.md`.

| Yêu cầu | Đã làm | Ở đâu |
|---|---|---|
| Oxy giảm theo thời gian | Tốn thêm khi bơi nhanh (tối đa +35 %) và khi tăng tốc (×2,2, chân vịt giảm bớt). Phụ thuộc tầng và cấp bình oxy | `core/dive/oxygen.ts`, `config.oxygen` |
| Hết oxy | Tự nổi lên, **giữ ảnh, rác, nghiên cứu, loài mới**. Không "chết", không mất tiến trình. Đã sửa lỗi cũ: tổng kết trước đây tạo sớm nên có thể thiếu ảnh chụp ngay trước lúc nổi | `finishDive`, `DiveScene.endDive` |
| Loài nhút nhát | Bỏ chạy khi thợ lặn **lại gần** nhanh hơn 160 px/s trong bán kính 320 px; lại gần chậm thì không chạy. Ngắm (chậm lại) là đủ để không làm chúng sợ | `core/dive/shy.ts`, `config.shy`, `Behavior.ts` |
| Va chạm san hô | Trừ 3 Điểm Xanh, không xuống dưới 0. Có lời nhắc ngắn (i18n). Thời gian chờ 3 giây dùng chung cho mọi khóm san hô | `core/dive/coral.ts`, `config.coral` |
| Tầng 3 tối | Vòng sáng quanh thợ lặn / tàu lặn rộng thêm 30 % mỗi cấp đèn, cộng chùm đèn như cũ | `core/dive/light.ts`, `config.lamp` |
| Vùng dòng chảy | 2–3 vùng mỗi tầng, đặt theo seed. Thấy được qua các vệt sáng chạy theo dòng. Đẩy thợ lặn trôi, luôn yếu hơn tốc độ bơi. Có lời nhắc lần đầu vào mỗi vùng | `core/dive/current.ts`, `config.current` |
| Vị trí theo seed | Sinh vật, rác, dòng chảy đều lấy từ seed lượt lặn: cùng seed → cùng bố cục, khác seed → khác | `core/dive/spawn.ts`, `current.ts` |
| Lặn nhanh | Ghi `stats.visitedTiers` lúc bắt đầu lặn. Hàng nút gọn dưới menu tiêu đề, hiện các tầng đã lặn hoặc đã có loài ghi nhận. Không hiện tầng đang khóa; chưa khám phá gì thì không hiện. Bấm là lặn thẳng | `src/ui/quickdive/`, `core/dive/explored.ts` |
| Loài bí ẩn | Chỉ ở chế độ thường. Có mặt chắc chắn (vị trí theo seed), dấu "?" lấp lánh, lời chúc mừng khi chụp được. **Không** ghi `foundAt` | `core/dive/mystery.ts`, `DiveScene`, `Hud.ts` |
| Chữ mới qua i18n | `controls.coral.*`, `controls.current.*`, `controls.mystery.*`, `controls.quickdive.*` | `src/data/i18n/vi/controls.json` |

Sửa thêm trong lúc kiểm tra bằng ảnh chụp:

- Hàng Lặn nhanh dài (nhiều tầng) đã từng đẩy menu tiêu đề tràn ra mép phải màn 390 px. Đã sửa, và có e2e chặn lỗi này.
- Màn tiêu đề ở 1366×768 vốn đã cao hơn màn hình mà không cuộn được. Nay cuộn dọc được ở mọi cỡ.

### Commit

1. `02ed9bb` – hàm thuần `src/core/dive` + test.
2. `a707e91` – `DiveScene` dùng `src/core/dive`; dòng chảy, loài bí ẩn, Lặn nhanh.
3. `7b732ea` – e2e `dive.spec.ts`; cờ `classroom` cho "Chế độ lớp học" cũ.
4. `816dad1` – sửa bố cục Lặn nhanh/màn tiêu đề, thêm tùy chọn đo hiệu năng `PERF_CURRENT`, tài liệu luồng F.

## 2. Kiểm thử

- **Unit (Vitest):** `npm test` → **504 test / 34 file, tất cả qua**. Trong đó **69 test mới trong 8 file** `src/core/dive/*.test.ts`:
  - oxy (dung tích, bơi nhanh/tăng tốc, theo tầng, hết oxy giữ đồ);
  - loài nhút nhát (nhanh thì chạy, chậm hoặc lùi ra thì không, ngoài bán kính thì không);
  - san hô (đúng 1 lần trong thời gian chờ, không âm);
  - dòng chảy (theo seed, không đè điểm xuất phát, không chồng nhau, yếu hơn tốc độ bơi);
  - seed sinh vật/rác (cùng seed giống, khác seed khác, loài bí ẩn luôn có);
  - đèn, Lặn nhanh, loài bí ẩn.
- **Typecheck + build:** `npm run typecheck`, `npm run build` qua.
- **E2E (Playwright, Edge, desktop 1366×768 + mobile 390×844):**
  - `tests/e2e/dive.spec.ts`: **8/8 qua** (4 bài × 2 cỡ màn hình):
    1. Chạm san hô bị trừ đúng 1 lần trong thời gian chờ, lần 2 sau ≥ 3 giây. Hết oxy thì tự nổi lên, tổng kết ghi "Hết oxy", còn đủ ảnh và rác, bộ lưu vẫn giữ.
    2. Lặn nhanh chỉ hiện tầng đã khám phá và không khóa; bấm là lặn thẳng; loài bí ẩn có mặt kèm dấu "?".
    3. Mở hết 9 tầng: hàng vẫn gọn trong khung, menu không tràn.
    4. Chưa khám phá thì không có hàng Lặn nhanh.
  - Chạy lại `controls.spec.ts` + `smoke.spec.ts` (gộp một lần với `dive.spec.ts`): **15 qua, 1 bỏ qua có chủ ý, 0 lỗi**.
    - Gồm 8 bài dive, 5 bài controls, 2 bài smoke.
    - Bài bỏ qua là gợi ý xoay ngang, vốn chỉ chạy trên mobile.
- **Hiệu năng** (Edge headless, GPU Intel UHD; chi tiết ở `docs/HIEU_NANG.md` mục 5):
  - Đo 4 cấu hình × 2 tình huống (bơi bình thường / ở giữa vùng dòng chảy). Mọi lượt đạt **≥ 41 FPS trung bình**; giai đoạn 1 đo được 32–53 trên cùng máy.
  - Vệt nước gần như không thêm lệnh vẽ: phần cảnh nền là 62–74 lệnh, so với 64–74 lúc bơi bình thường.
  - Đã thêm tùy chọn `PERF_CURRENT=1` cho `controls-perf.spec.ts` để đo trường hợp nặng nhất.

## 3. Chưa làm / giới hạn

- **Cần luồng khác hoặc agent chính làm** (chi tiết: `YEU_CAU_TICH_HOP_F.md`):
  1. `App.dive()` cần truyền `{ classroom: this.classMode }`. Chưa có thì loài bí ẩn vẫn có thể hiện trong "Chế độ lớp học" cũ.
  2. Chữ màn tổng kết và màn tạm dừng trong `App.ts` vẫn viết cứng, chưa qua i18n.
  3. Nút kiểm thử nhanh trong bảng 🧰 (tùy chọn).
  4. Gộp `HDKT_F.md` vào hướng dẫn kỹ thuật chung.
- **Bố cục sinh vật và rác khác giai đoạn 1** với cùng ngày và cùng số lượt, vì đã chuyển sang `mulberry32` theo nhãn. Địa hình giữ nguyên. Không ảnh hưởng tiến trình đã lưu.
- **Chưa thử trên điện thoại/máy tính bảng thật.** Mới thử bằng giả lập 390×844 có cảm ứng.
- **Con số cân bằng** (ngưỡng 160 px/s, lực dòng 55–95 px/s, thời gian chờ 3 giây…) mới chỉnh theo cảm giác và test. Nên xem lại sau buổi chơi thử với học sinh.

## 4. Tự kiểm tra nhanh

```bash
git switch phase-2-F-dive
npm ci
npm run typecheck && npm test && npm run build
PW_PORT=4191 npx playwright test tests/e2e/dive.spec.ts tests/e2e/controls.spec.ts tests/e2e/smoke.spec.ts
```

Thử bằng tay với `npm run dev`, mở `/?test=1`:

1. Bảng 🧰 → lặn Miền Trung T1.
2. Bơi thẳng vào san hô: trừ 3 Điểm Xanh, có lời nhắc. Ở lì trong san hô thì phải 3 giây sau mới trừ tiếp.
3. Đến gần một loài nhút nhát (ở Miền Trung T1 là rùa đồi mồi, nếu lượt đó có) bằng cách bấm ngắm rồi tiến chậm: nó không bỏ chạy. Lao tới nhanh: nó chạy.
4. Tìm vệt sáng chạy ngang: vào đó sẽ bị đẩy trôi.
5. Trong DevTools: `__game.scene.getScene('Dive').oxygen = 0.001`. Thợ lặn tự nổi lên, tổng kết còn đủ ảnh và rác.
6. Về màn tiêu đề: có hàng "⚡ Lặn nhanh" với tầng vừa lặn.

## 5. Khai báo AI

- Toàn bộ code, test và tài liệu của luồng F do **Claude (Anthropic) – mô hình Claude Opus 5.5**, chạy trong Claude Code, viết theo MASTER PROMPT mục 6.1 và hợp đồng giai đoạn 2. Mỗi commit có dòng `Co-Authored-By: Claude Opus 5.5`.
- Không có nội dung khoa học mới. Lời nhắc san hô dùng lại câu đã có trong repo (`CAN_XAC_MINH_F.md`). Các con số trong `config.ts` là số cân bằng trò chơi, không phải dữ kiện.
- Không thu dữ liệu định danh. Không thêm gói npm. Không đổi khóa lưu, không thêm trường lưu (chỉ ghi `stats.visitedTiers` đã có trong SaveData v3).
- Người cần duyệt:
  - giáo viên/nhóm xem lại câu chữ trong `controls.json` (giọng văn cho học sinh);
  - nhóm chơi thử các con số cân bằng.
