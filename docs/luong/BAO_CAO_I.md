# Báo cáo luồng I – Lớp và tin cậy (giai đoạn 2)

Nhánh `phase-2-I-class`, tách từ commit hợp đồng `ff0e752`. Mục MASTER PROMPT 6.3 (HS4), 6.4 (HS5), 6.7 (GV7, TR3, TR4). Quyết định: `QUYET_DINH_I.md`; cần xác minh: `CAN_XAC_MINH_I.md`; yêu cầu tích hợp: `YEU_CAU_TICH_HOP_I.md`; hướng dẫn kỹ thuật: `HDKT_I.md`.

## 1. Đã làm

### Hàm thuần `src/core/class/` (+ 31 unit test)
- Đồng bộ (`sync.ts`): `computeSync` (số loài, tổng sao kẹp 0–3/loài, `found` sắp xếp ≤ `SPECIES_MAX`, phần Điểm Xanh/rác mới kể từ `syncedGreen/syncedTrash` kẹp `MAX_*_PER_SYNC`, phần dư gửi sau), `applySynced` (chỉ cập nhật khi gửi thành công), `newClassLink`, `linkStatus` (đổi máy → `stale`).
- Mục tiêu chung, mốc `CLASS_MILESTONES`, mỗi mốc cổ vũ một lần, đếm cổ vũ, bảng xếp hạng giữa các lớp (`progress.ts`); chứng nhận (`certificate.ts`, `CERT_MIN_SPECIES = 15`); thách đấu (`challenge.ts`); bài về nhà (`homework.ts`); gợi ý loài bí ẩn (`mysteryHint.ts`); xóa tham số URL giữ `test`/`backend` (`url.ts`).

### Giao diện học sinh `src/ui/class/`
- **Vào lớp** bằng mã + biệt danh (nhắc "không dùng họ tên thật"; lỗi biệt danh rõ ràng), link `?join=` điền sẵn mã và tự xóa tham số; đổi máy → mời vào lại; vào lớp khác → báo thay lớp cũ. **Rời lớp** có hộp xác nhận.
- **Đồng bộ im lặng** sau lượt lặn thường, sau lượt lặn bài về nhà và lúc mở game; lỗi mạng → thử lại lần sau. `onDiveEnd` còn gọi `markMysteryFound` và báo hoàn thành thách đấu.
- **"Lớp của em"**: tên lớp, biệt danh, mã; mục tiêu chung + thanh tiến độ + mốc; 8 biểu tượng cổ vũ soạn sẵn (khi đạt mốc) kèm số lần; bài của lớp → `playQuiz` (`kind: 'quiz'` / bài về nhà); bảng xếp hạng **giữa các lớp** (chỉ tên lớp + Điểm Xanh, đánh dấu lớp em); loài bí ẩn đang chờ; lối tới chứng nhận + Quyền riêng tư. Không có ô nhập chữ tự do (chỉ mã lớp + biệt danh). Chưa có máy chủ → "Chưa kết nối máy chủ lớp học", phần còn lại vẫn dùng được.
- **Bài về nhà 10 phút** (`?mode=homework&join=&quiz=`): vào lớp nếu chưa → giới thiệu → lặn `HOMEWORK_MINUTES` phút ở vùng/tầng của đề (đồng hồ dùng chung với tiết học, tải lại trang chạy tiếp) → nổi lên giữa giờ chỉ có "Lặn tiếp" / "Làm bài ngay" → `playQuiz` (`kind: 'homework'`, `newSpecies`).
- **Loài bí ẩn**: hoàn thành nhiệm vụ tiết học → mở khóa một loài chưa ghi nhận (màn tổng kết tiết học chỉ ghi vùng + tầng, không tên/ảnh).
- **Thẻ ảnh PNG** (1080×1350: ảnh em chụp + khung "LẶN SÂU", tên loài, số sao; không biệt danh/lớp) + **"Thách bạn"** (chép link chỉ có loài + số sao; clipboard bị chặn → hộp chép tay) – hai nút nhỏ trên thẻ nhanh Sổ tay, thẻ nhanh vẫn không phải cuộn ở 390×844.
- **Thách đấu** (`?challenge=&stars=`): loài chưa ghi nhận chỉ có manh mối + nơi sống; vùng khóa → không nhận được; nhận → lặn đúng vùng/tầng → chụp đúng loài đủ sao → chúc mừng + "Thách lại bạn". Link sai → về màn chính + thông báo nhẹ.
- **Chứng nhận "Nhà nghiên cứu biển nhí"**: chưa đủ 15 loài → tiến độ; đủ → biệt danh nhập tại chỗ (không lưu, không gửi), dòng trống "Họ tên: ……", số loài, ngày → tải PNG hoặc In / Lưu PDF (`@media print`).

### Trang tin cậy `src/ui/trust/`
- **Quyền riêng tư** (`?mode=privacy`, nút ở màn chính và trong "Lớp của em"): thu gì (chỉ khi vào lớp), không thu gì, lưu ở đâu (máy em / Firebase của nhóm dự án; ảnh chỉ trên máy), ai xem được, không quảng cáo / không bên thứ ba theo dõi / không mua bán / không chat, cách xóa (em rời lớp – có xác nhận; giáo viên xóa lớp – nút mở Trang giáo viên; xóa trên máy), liên hệ. Không khẳng định thời hạn lưu trữ.
- **Thư gửi phụ huynh** (`?mode=parents`) in được + `docs/giao-vien/thu-phu-huynh.md`: mục đích, thời lượng gợi ý (ghi rõ là gợi ý của nhóm), an toàn, xóa dữ liệu, liên hệ giáo viên chủ nhiệm; ô trống trường/lớp/giáo viên/chữ ký/ngày.

### Tiết học `src/ui/lesson/`
- Tách cơ chế đồng hồ (`clock.ts`: `Ticker`, `TimedSurface`) để bài về nhà dùng lại; e2e tiết học giai đoạn 1 vẫn qua.

## 2. Kiểm thử

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | Đạt |
| `npm test` | Đạt – 29 file, 466 test (luồng I thêm 31 test trong `src/core/class/`) |
| `npm run format:check` | Đạt |
| `npm run build` | Đạt (cả trong bước webServer của Playwright) |
| `PW_PORT=4194 npx playwright test tests/e2e/class.spec.ts tests/e2e/trust.spec.ts` | Đạt – 22/22 (11 test × desktop + mobile); `trust.spec.ts` chạy lại 8/8 sau commit cuối của trang Quyền riêng tư |
| `PW_PORT=4194 npx playwright test tests/e2e/{lesson,projector,pwa,journal}.spec.ts` | Đạt – 26/26 (lesson 4, projector 1, pwa 3, journal 5 × desktop + mobile); journal xác nhận thẻ nhanh có 2 nút mới vẫn không phải cuộn ở 390×844 |

Cả 6 file chạy chung một lần: 48 passed (13,4 phút, máy đang chạy nhiều nhánh song song).

E2E mới (desktop 1366×768 + mobile 390×844, `?test=1&backend=fake`):
- `class.spec.ts` (7 test): vào lớp qua `?join=` (mã điền sẵn, URL sạch, lỗi biệt danh) → bảng xếp hạng 2 lớp đánh dấu lớp em → lặn (công cụ kiểm thử) nhặt 2 món rác → máy chủ giả nhận đồng bộ → thanh tiến độ `2/4 · 50%` → 8 biểu tượng cổ vũ, bấm 1 lần (+1 trên máy chủ, các nút khác tắt); bài về nhà (vào lớp → giới thiệu → đồng hồ, đúng vùng/tầng → nổi lên → làm bài ngay → về lớp); thẻ ảnh PNG (tên file, chữ ký PNG, 1080×1350) + link thách đấu chỉ có `challenge` + `stars`; màn thách đấu (không lộ tên/ảnh, lặn đúng nơi, vùng khóa, link sai); chứng nhận chưa đủ / đủ (tải PNG, biệt danh không vào máy chủ giả hay bộ lưu, in chỉ còn tờ chứng nhận); chưa có máy chủ.
- `trust.spec.ts` (4 test): trang Quyền riêng tư đủ mục, URL sạch; rời lớp – Hủy giữ nguyên, Đồng ý xóa bản ghi, Sổ tay còn; thư phụ huynh (ô trống, nội dung, In, chế độ in); nút ở màn chính.

## 3. Chưa làm / giới hạn

- `playQuiz` (luồng H) trên nhánh này là khung rỗng → e2e bài về nhà/bài của lớp chưa kiểm phần làm bài + `submitResult`; cần chạy lại sau khi gộp H (`YEU_CAU_TICH_HOP_I.md` mục 1).
- E2E chưa chụp ảnh thật để hoàn thành thách đấu (logic `challengeMet` có unit test).
- Chưa thử với Firebase thật / Emulator (theo hợp đồng: không emulator, không tạo dự án) – chỉ bản giả `MemoryBackend`.
- Thời hạn lưu trữ, yêu cầu pháp lý về dữ liệu trẻ em: chưa khẳng định – `CAN_XAC_MINH_I.md`.
- Môi trường: ổ C: hết chỗ khi `npm ci` → `node_modules` của worktree là junction sang `D:\lan-sau-luong-I
ode_modules` (không vào git). Sau khi gộp nhánh có thể xóa thư mục đó.

## 4. Tự kiểm tra nhanh

```bash
npm run typecheck && npm test && npm run format:check
npm run dev     # mở http://localhost:5173/lan-sau-bien-viet/?test=1&backend=fake
```
1. Màn chính → "Trang giáo viên" (luồng H) tạo lớp, chép mã; hoặc ghi sẵn lớp vào `localStorage['lan-sau-fake-backend-v1']` như `tests/e2e/class.spec.ts` (`fakeDb()`).
2. Thẻ khác: `/?test=1&backend=fake&join=<MÃ>` → nhập biệt danh → "Vào lớp".
3. Bấm 🧰 → lặn một tầng → nhặt rác → nổi lên → "Lớp của em": thanh tiến độ tăng; đạt mốc → bấm một lời cổ vũ.
4. Sổ tay → loài có ảnh tự chụp → "🖼️ Thẻ ảnh" (tải PNG), "🤝 Thách bạn" (chép link) → mở link ở thẻ khác.
5. "Lớp của em" → "Nhận chứng nhận"; màn chính → "🔒 Quyền riêng tư" → "Rời lớp và xóa bản ghi của em"; `/?mode=parents` → "In thư".

## 5. Khai báo AI

- Toàn bộ mã nguồn, test, chữ hiển thị (`class.json`, `trust.json`, phần `mystery` của `lesson.json`) và tài liệu của luồng I do **Claude Opus 5.5** (Anthropic) viết trong Claude Code, theo hợp đồng `docs/HOP_DONG_GD2.md` mục 5 "I"; người dùng vắng mặt trong lúc làm.
- Không có kiến thức khoa học mới: manh mối, tên loài, vùng/tầng lấy từ `species.json` sẵn có; "15–20 phút mỗi lần chơi" và tiêu chí 15 loài là **gợi ý / lựa chọn của nhóm**, đã ghi rõ trong game và trong `CAN_XAC_MINH_I.md`.
- Nội dung trang Quyền riêng tư và thư phụ huynh do AI soạn dựa trên mô hình dữ liệu thật của hợp đồng (`src/services/types.ts`) – **cần nhà trường / giáo viên duyệt** trước khi gửi phụ huynh.
