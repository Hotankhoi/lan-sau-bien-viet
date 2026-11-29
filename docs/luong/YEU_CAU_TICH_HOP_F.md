# Yêu cầu tích hợp của luồng F – Thử thách khi lặn

Các việc dưới đây đụng file luồng F không sở hữu. Không việc nào bắt buộc để game chạy đúng; luồng F đã làm xong phần của mình mà không cần chúng.

## 1. `src/ui/App.ts` – chuyển chuỗi màn tổng kết sang i18n (nên làm)
- Màn tổng kết lượt lặn còn viết cứng tiếng Việt: lý do nổi lên ("Hết oxy – bạn đã tự động nổi lên an toàn. Các ảnh đã chụp vẫn được giữ lại." / "Bạn đã nổi lên an toàn."), câu va chạm san hô ("Bạn đã va vào san hô {n} lần…" / "Tuyệt vời! Bạn không va vào san hô lần nào."), nhãn 4 ô số liệu, nút. Màn tạm dừng cũng có dòng phím tắt viết cứng.
- Gợi ý: đưa vào `src/data/i18n/vi/common.json` (của agent chính). Không đổi nội dung.
- e2e `tests/e2e/dive.spec.ts` đang tìm chữ "Hết oxy" và "Rác đã nhặt" – giữ nguyên câu chữ (hoặc sửa test cùng lúc).

## 2. `src/ui/App.ts` – cho cảnh lặn biết đang ở "Chế độ lớp học" cũ (nên làm)
- Loài bí ẩn chỉ được xuất hiện khi chơi thường. DiveScene đã loại tiết học (`isLessonActive()`) và bài về nhà (`isHomeworkActive()`), nhưng **không biết** cờ riêng `classMode` của App ("Chế độ lớp học" cũ, lặn xong làm trắc nghiệm) → hiện loài bí ẩn có thể xuất hiện trong chế độ này.
- Luồng F đã chuẩn bị sẵn: `DiveParams.classroom?: boolean`, `Flow.dive(region, tier, { classroom })`, và `DiveScene.setup()` coi `classroom` như tiết học (không có loài bí ẩn).
- Việc còn lại (một dòng trong `App.dive()`): `Flow.dive(region, tier, { classroom: this.classMode });`. Chưa làm vì App.ts không thuộc luồng F.

## 3. `src/ui/TestTools.ts` – nút kiểm thử nhanh cho thử thách (tùy chọn)
- Thêm vào bảng 🧰 (mục "Lượt lặn"): "Còn 5 giây oxy" (`scene.oxygen = Math.min(scene.oxygen, 5 / scene.oxygenMax)`) và "Đến vùng dòng chảy gần nhất" (`scene.dx/dy = scene.currents[0].x/y`) để giáo viên/nhóm thử bằng tay. e2e hiện làm việc này qua `window.__game`, không cần nút.

## 4. `docs/HUONG_DAN_KY_THUAT.md` – gộp phần của luồng F
- Gộp `docs/luong/HDKT_F.md` (cấu trúc code cảnh lặn, hằng số thử thách, cách chỉnh) vào hướng dẫn kỹ thuật chung.

## 5. Luồng I – `onDiveEnd` đánh dấu loài bí ẩn
- Không cần sửa gì thêm ở luồng F: ảnh chụp được loài bí ẩn nằm trong `DiveSummary.photos` (có `speciesId`, `stars > 0`) như mọi ảnh khác → `markMysteryFound` theo `speciesId`. DiveScene **không** ghi `foundAt`.
- Lưu ý thứ tự: DiveScene chỉ bảo đảm loài bí ẩn xuất hiện khi `foundAt === null`, nên sau khi luồng I ghi `foundAt`, lượt sau loài đó trở lại xuất hiện theo tỉ lệ thường.

## 6. Ghi chú cho người gộp
- `src/core/dive/**` là thư mục mới (hàm thuần + test, 8 file test).
- Khóa i18n `controls.dive.coral` đã bỏ (thay bằng `controls.coral.hit`); không file nào khác dùng khóa cũ (đã grep).
- Không thêm gói npm, không đổi khóa lưu, không thêm trường lưu mới (chỉ ghi `stats.visitedTiers` đã có trong SaveData v3).
- `src/config.ts` có 3 nhóm hằng số mới: `shy`, `coral`, `current`, và thêm trường cho `oxygen`, `lamp` (xem `docs/luong/HDKT_F.md`).
- `src/ui/ui.css`: màn tiêu đề (`.screen:has(> .title-wrap)`) nay **cuộn dọc ở mọi cỡ màn hình**, không chỉ màn hẹp. Lý do: ở 1366×768 nó đã cao hơn màn hình sau khi thêm các nút giai đoạn 2. Nếu luồng khác thêm nút vào menu tiêu đề thì cũng không bị khuất.
- Hàng Lặn nhanh được chèn trong `App.title()` bằng `quickDiveMenu(ctx)` (đã có sẵn trong khung hợp đồng). Luồng F không sửa `App.ts`.
- `tests/e2e/controls-perf.spec.ts` có thêm tùy chọn `PERF_CURRENT=1`. Mặc định vẫn bỏ qua khi không đặt `PERF`.
