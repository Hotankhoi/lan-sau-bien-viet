# Quyết định – luồng L (khung chủ đề, thêm loài bằng JSON + ảnh)

Người dùng vắng mặt (AFK). Các quyết định dưới đây L tự đưa ra; mỗi mục ghi lý do và cách đổi nếu cần.

## Q1. Hình từ file: SVG làm một lớp "thân"; PNG/WebP nhúng data URL

**Quyết định.** File `art/<id>.svg` / `.webp` / `.png` được dựng thành `CreatureArt` có **đúng một lớp `body`**. Ảnh raster được nhúng vào bundle bằng `import.meta.glob(..., { query: '?inline' })` (data URL).

**Lý do.**
- Thẻ Sổ tay dùng `<img src="data:image/svg+xml…">`, mà ảnh trong data URL SVG **không được tải file ngoài**. Rasterize trong cảnh lặn cũng cần ảnh có sẵn đồng bộ (`composeSvg` → canvas).
- Data URL chạy đúng ở cả hai chỗ, không cần sửa engine (`CreatureView`, `rasterize`, `Journal`).
- Một lớp thân đủ để Rope uốn lượn cả hình (`fish`/`eel`/`mammal`). Lớp vây/mắt riêng chỉ có ở hình vẽ bằng code (`.ts`), không suy được từ một file phẳng.

**Hệ quả.**
- Ảnh PNG/WebP làm bundle nặng thêm đúng bằng cỡ file. Validator vì vậy cảnh báo khi > 300 KB, báo lỗi khi > 1 MB, và khuyên cạnh dài ≤ 1024 px.
- JPG/GIF bị từ chối vì không có nền trong suốt (GIF chỉ có 1 bit trong suốt và hay có viền).

## Q2. Thứ tự ưu tiên `.ts → .svg → .webp → .png → hình tạm`

- Hình vẽ bằng code luôn thắng, nên 46 loài Biển Việt không đổi gì.
- SVG đứng trước ảnh raster vì nét hơn và nhẹ hơn.
- Có **hai** file cùng id (ví dụ `.svg` và `.png`): `pickArtFiles` chọn theo thứ tự trên và validator cảnh báo "trùng", không báo lỗi.

## Q3. Làm sạch SVG thay vì chỉ từ chối

Engine **tự bỏ** `<script>`, `<foreignObject>`, thuộc tính `on…`, `href`/`url()` trỏ ra ngoài (chỉ giữ `#id` và `data:image/…`). Validator báo **lỗi** cho đúng những thứ đó.

**Lý do.** SVG được chèn vào DOM khi đo `getBBox` (rasterize), nên phải an toàn ngay cả khi người thêm loài chưa chạy `check:theme`. Lỗi trong `check:theme` giúp họ biết hình đã bị cắt bớt.

**Không** bỏ `<style>`, mà chỉ cảnh báo (`@import` trong `<style>` thì là lỗi). CSS trong SVG chạy được, và `#id` trong CSS cũng được thêm tiền tố (Q4). Tuy vậy, selector theo thẻ/lớp (`path { … }`, `.a { … }`) có thể "rò" sang hình khác khi nhiều hình cùng nằm trong SVG đo chung.

## Q4. Thêm tiền tố `<id loài>__` cho mọi id trong SVG

Rasterize đo nhiều loài trong **một** SVG ẩn dùng chung. Hai file cùng có `id="grad"` sẽ khiến `url(#grad)` của loài sau trỏ nhầm gradient của loài trước. `prefixSvgIds` đổi `id`, `url(#…)`, `href="#…"`. Người vẽ không cần biết quy tắc đặt id.

## Q5. Thông số `"art"` trong species.json là tùy chọn; trường sai bị bỏ qua

- Loài không có `"art"` vẫn chạy. Kiểu chuyển động mặc định suy từ `behavior`: `static`/`buried`/`camouflage` → `static`, còn lại → `fish`.
- Trường sai kiểu thì engine dùng mặc định (không làm hỏng game) và validator báo **lỗi**, để CI bắt được.
- `facing: "left"` lật bằng `<g transform="translate(w 0) scale(-1 1)">`. Không đổi engine; mọi hình vẫn theo quy ước "đầu quay phải".
- `lengthUnits` mặc định = chiều rộng khung (con vật kín ngang khung).

## Q6. Kiểu `species.json` không đổi; `art` đọc qua ép kiểu

L không được sửa `src/core/types.ts` (Species), nên registry đọc `(sp as { art?: unknown }).art` rồi kiểm bằng `parseArtSpec`.

**Đề xuất cho agent chính:** thêm `art?: SpeciesArtSpec` vào `Species` khi tích hợp. Kiểu này đã có sẵn trong `src/theme/art-file.ts`.

## Q7. Validator thuần + bộ đọc Node riêng

- `src/core/theme.ts` chỉ nhận dữ liệu (`ThemeFiles`) và trả danh sách lỗi, nên test được trong Vitest bằng object giả.
- Phần đọc đĩa nằm trong `scripts/theme/load.ts`.
- Validator dùng lại các hàm kiểm có sẵn: `validateQuestion` (bảng mã lỗi lấy từ chữ `teacher.err` của engine), `validateBank` (bài kiểm tra trước/sau), `normalizeLicense` (giấy phép ảnh thật). Như vậy luật giữa game và `check:theme` không lệch nhau.

**Ba mức thông báo.**
- **Lỗi:** game hỏng hoặc hiện sai, hoặc ảnh thật không rõ giấy phép.
- **Cảnh báo:** chạy được nhưng nên xem lại, ví dụ trường `CAN_XAC_MINH`, ảnh nặng, thành tựu không có luật.
- **Ghi chú:** thông tin thêm.

Kết quả hiện tại: `bien-viet` có 0 lỗi, 5 cảnh báo; `mau-chu-de` có 0 lỗi, 5 cảnh báo.

**Hai điểm nới.**
- Validator **không** bắt buộc 46 loài hay 4 vùng; đó là ràng buộc riêng của Biển Việt và vẫn nằm trong `tools/validate-data.ts`.
- Kiểm tra trước/sau "ít nhất N câu" được hạ từ lỗi xuống **cảnh báo**, để chủ đề mới (ngân hàng rỗng) vẫn hợp lệ. Màn kiểm tra trước/sau chỉ ẩn đi.

## Q8. Validator đối chiếu với code engine bằng cách đọc file nguồn

- id thành tựu có luật: đọc `src/systems/Achievement.ts`.
- id nâng cấp: đọc `src/config.ts`.
- `C_REGION_IDS`: đọc `firestore.rules`.

Cả ba đọc bằng biểu thức chính quy trong `scripts/theme/load.ts`, không import, vì `Achievement.ts` kéo theo Save/Phaser.

**Rủi ro:** định dạng nguồn đổi thì parser trả rỗng. Khi đó validator chỉ bỏ qua bước đối chiếu (không báo lỗi giả). `check-theme.test.ts` có test đảm bảo parser đọc được nguồn hiện tại.

## Q9. Màu nước/đáy, vị trí bản đồ, luật mở khóa nằm trong `theme.json`

- Mọi trường đều tùy chọn và có mặc định. Mặc định là nước miền Trung; vùng `defaultRegion` luôn mở, vùng khác không có luật thì mở luôn.
- `bien-viet/theme.json` chép **đúng** các giá trị đang cứng trong `style-bible.ts`, `vnmap.ts`, `Progress.ts`, nên khi tích hợp, hành vi Biển Việt giữ nguyên.
- Luật mở khóa chỉ hai dạng: số loài đã ghi nhận + cấp nâng cấp. Đủ diễn đạt luật hiện tại; dạng phức tạp hơn (mở theo loài cụ thể, theo nhiệm vụ) để sau.
- L chỉ được sửa môi trường dự phòng (`src/art/environment/index.ts`), nên chỉ phần đó dùng màu của chủ đề ngay. Bản đồ, màu nước cảnh lặn và luật mở khóa đã có dữ liệu + hàm, còn chờ tích hợp (`YEU_CAU_TICH_HOP_L.md` mục 1–3).

## Q10. Chủ đề mẫu `mau-chu-de` không chứa kiến thức khoa học

- 3 loài "Loài mẫu A/B/C", mọi trường khoa học để `CAN_XAC_MINH`, `needsVerification: true`, ngân hàng câu hỏi/ảnh thật/kiểm tra trước-sau rỗng.
- Hình là hình khối đơn giản tự vẽ, không mô phỏng loài thật.
- Màu nước, đáy và tọa độ bản đồ là giá trị **minh họa**. Tọa độ đặt gần TP.HCM chỉ để chấm nằm trong khung bản đồ.

**Lý do.** Đây là khuôn để chép. Nội dung giả mà trông như thật dễ bị giữ lại nhầm.

## Q11. PNG mẫu sinh một lần, không có script sinh

`loai_mau_c.png` (384×192, RGBA) được vẽ từ một SVG nháp bằng `sharp` (đã có trong node_modules), rồi commit thẳng. Mục đích là có một ảnh raster thật để test đường PNG. Không thêm script vì ảnh không cần sinh lại.

## Q12. E2E chủ đề mẫu dùng config Playwright riêng; build vào `dist/_theme-<id>`

- `playwright.theme.config.ts` build bằng `VITE_THEME` vào thư mục riêng (`dist/` đã bị gitignore). Bản build mặc định và các e2e khác vì thế không bị ghi đè.
- Config đặt biến `LAN_SAU_THEME_E2E`. `tests/e2e/theme.spec.ts` tự **bỏ qua** khi chạy bằng config mặc định, vì config mặc định đang build bien-viet.
- Cổng mặc định là 4313, theo yêu cầu.
- Thời gian chờ webServer là 600 s (config mặc định dùng 240 s). Khi nhiều nhánh chạy e2e song song, bước PWA `closeBundle` từng mất 185 s, khiến config mặc định hết giờ chờ.

`playwright.theme.config.ts` là **file mới** ở gốc. Nó không có tên trong bảng sở hữu, nhưng nhiệm vụ 3 ("chủ đề mẫu… có lượt Playwright cổng 4313") cần đến nó, và nó không đụng file của ai. Agent chính chỉ cần thêm tên file vào `include` của tsconfig (`YEU_CAU_TICH_HOP_L.md` mục 13).

E2E chủ đề mẫu chỉ phủ phần L làm: màn tiêu đề, Sổ tay hiện hình từ file, cảnh lặn dựng texture SVG/PNG đúng kiểu uốn. **Không** phủ bản đồ / lớp học / tiết học vì các màn đó còn lỗi tới khi tích hợp mục 1, 4, 5. Phép thử lặn đi thẳng bằng công cụ test (`[data-jump]`), không qua bản đồ.

## Q13. `with-theme.ts`: tsconfig tạm thay vì sửa tsconfig gốc

Ngoài Vite, `@theme` lấy từ `paths` của `tsconfig.json`, luôn trỏ `bien-viet`. Chỉ đặt `VITE_THEME` là chưa đủ: script đọc loài của bien-viet nhưng lại ghi vào thư mục chủ đề kia.

`with-theme.ts` tạo một tsconfig tạm (`extends` gốc, đổi `@theme/*`) rồi gọi `tsx --tsconfig`, nên không phải sửa `tsconfig.json` (không thuộc L) và mỗi lần chạy độc lập. Đã kiểm: `SPECIES` đọc từ `mau-chu-de`.

## Q14. Không sửa `species.json` của bien-viet

Đúng yêu cầu. Validator cảnh báo các trường `CAN_XAC_MINH` của bien-viet (chỉ cảnh báo), nhưng L không đụng nội dung.
