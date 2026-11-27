# Quyết định – Luồng C (Sổ tay & ảnh thật)

Người dùng vắng mặt nên mọi điểm chưa rõ đều chọn phương án **an toàn nhất** (ít rủi ro bản quyền, không bịa kiến thức, không làm hỏng hành vi cũ). Mỗi mục: vấn đề → lựa chọn → lý do.

## Ảnh thật – giấy phép và nguồn

1. **Mã "pd" của iNaturalist** → **từ chối**. iNat dùng "pd" cho "no known copyright restrictions", không phải một giấy phép rõ ràng; lần chạy đầu đã nhặt phải một bức tranh vẽ cổ (Kawahara Keiga) gắn mã này. Chỉ nhận Public Domain từ Commons khi trang ảnh ghi rõ (ví dụ ảnh của NOAA – cơ quan chính phủ Hoa Kỳ).
2. **Phiên bản giấy phép iNaturalist** → ghi **4.0** (bộ giấy phép iNat đang dùng; API chỉ trả mã `cc-by`, `cc-by-sa`, `cc0`). Commons: lấy đúng phiên bản trong `LicenseShortName`; không đọc được phiên bản CC BY/BY-SA → từ chối.
3. **Link giấy phép từ Commons không khớp mã giấy phép** → từ chối ảnh (thà thiếu ảnh còn hơn ghi sai).
4. **Thứ tự nguồn**: iNaturalist trước (ảnh chụp thực địa, có định danh của cộng đồng), Commons bổ sung khi iNat < 3 ứng viên hợp lệ. Tối đa 3 ứng viên/loài; ứng viên 1 là ảnh dùng trong game, 2–3 chỉ để người duyệt chọn thay.
5. **Khớp tên**: chỉ nhận taxon **đúng bậc loài, đúng tên khoa học, còn hiệu lực** (iNat) hoặc ảnh nằm trong `Category:<Chi loài>` / có đúng tên loài trong tên file (Commons). **Phân loài bị từ chối** (tên loài theo sau bởi một từ thường ≥ 3 chữ) vì không chắc đúng quần thể Biển Đông.
6. **4 loài có tên khoa học chưa tới bậc loài** (`Hapalochlaena sp.`, `Chironex sp.`, `Myctophidae`, `Sternoptychidae`) → **không tìm ảnh**. Đoán một loài cụ thể là đoán tên khoa học – trái quy tắc. Màn so sánh hiện "Chưa có ảnh thật – đang cập nhật".
7. **Không dùng hình vẽ, ảnh AI, ảnh minh họa**: lọc theo từ khóa tên file/mô tả/thể loại (drawing, illustration, painting, plate, figure, sketch, watercolour, clipart, AI-generated…) và với Commons chỉ nhận JPEG (ảnh chụp), tối thiểu 640×400 px (iNat: cạnh ngắn ≥ 300 px, dùng cỡ "large").
8. **Email trong dòng tác giả** (một ảnh Commons ghi "Tên, email") → **bỏ email, giữ tên**. Người chơi là học sinh; giấy phép CC chỉ yêu cầu ghi tên tác giả. Có test chặn ký tự `@` trong `image-credits.json`.

## Ảnh thật – phù hợp người chơi là học sinh

9. **Ảnh xác chết, máu, chợ cá, mẫu vật mổ** đạt giấy phép nhưng không hợp với game giáo dục bảo tồn cho học sinh → thêm **danh sách loại tay** `scripts/images/exclude.json` (khóa = trang nguồn, giá trị = lý do). Script bỏ qua các ảnh này và ghi lý do vào `report.json` / `docs/DUYET_ANH.html`. Người duyệt có thể thêm/bớt rồi chạy lại `--only <id>`.
10. **Ưu tiên ảnh con vật sống**: điểm xếp hạng trừ cho ảnh có dấu hiệu mẫu vật (phòng thí nghiệm, đo đạc, bộ sưu tập, bể kính). Riêng đuối ó đốm: loại tay các ảnh mẫu vật để dùng ảnh con vật bơi dưới nước của Ifremer.
11. **Tôi đã xem bằng mắt toàn bộ 41 ảnh chính** (ghép ảnh thu nhỏ), nhưng **không tự đặt `verifiedByHuman: true`** – đó là việc của người thật trong nhóm (đối chiếu đúng loài). Game hiện dòng "⏳ Ảnh đang chờ thẩm định đúng loài" dưới ảnh chưa duyệt.

## Ảnh thật – kỹ thuật

12. **Ảnh tải về là dữ liệu không tin cậy**: lưu ở `scripts/images/.cache/<id>/` (đã gitignore), kiểm tra content-type + kích thước, giải mã và mã hóa lại **chỉ bằng sharp** (bỏ metadata EXIF/GPS), không chạy gì từ thư mục cache. Trang duyệt thoát mọi chuỗi từ API, link `rel="noopener noreferrer"`.
13. **Kích thước**: ảnh lớn 800 px WebP q80; ảnh nhỏ 240 px, giảm chất lượng dần tới khi < 30 KB. Tổng ảnh lớn ≈ 2,4 MB (giới hạn 10 MB).
14. **Chạy lại an toàn**: loài đã `verifiedByHuman: true` được giữ nguyên; lỗi mạng giữ ảnh cũ; ảnh mồ côi trong `public/species/` bị dọn. ≤ 1 request/giây cho mỗi máy chủ, thử lại khi 429/5xx, User-Agent của dự án (không email).
15. **Ảnh thật chỉ tải khi mở màn so sánh** (thẻ `<img loading="lazy">` tạo lúc mở). Danh sách "Nguồn ảnh" chỉ dùng ảnh nhỏ.

## Màn so sánh

16. **Tự hiện sau thẻ "Ghi nhận loài mới"** (`maybeAutoCompare`) chỉ khi loài **có ảnh thật**; loài chưa có ảnh thì không ngắt lượt lặn chỉ để báo "chưa có ảnh" (vẫn mở tay được từ Sổ tay). Ô "Không tự hiện nữa" ghi `settings.compareAutoShow = false`.
17. **Khung "Trong game"**: ảnh người chơi chụp + số sao cao nhất; chưa chụp → hình vẽ trong game kèm chú thích. Hai khung luôn cùng tỷ lệ 4:3 (ngang) / cùng chiều cao (dọc), ảnh `object-fit: contain` để không cắt mất con vật.
18. **Phím tắt khi lớp phủ mở**: bắt `keydown` ở pha capture – Esc đóng lớp trên cùng; chặn Tab/J/P/Space để không mở/đóng màn khác bên dưới.
19. **Trang "Nguồn ảnh"**: có cả dạng màn riêng (`openImageCredits(ctx)`, để App gắn vào màn "Nguồn dữ liệu") và dạng lớp phủ mở từ màn so sánh (không rời Sổ tay/lượt lặn).

## Sổ tay 3 lớp

20. **Sách Đỏ Việt Nam**: `docs/NOI_DUNG_CAN_XAC_MINH.md` ghi `redBookVN` của mọi loài là **"dự kiến"** (chưa tra Sách Đỏ 2007), `species.json` chưa có `lastVerified` (12 loài `true`, 34 loài `false`). Lựa chọn: `redBookVN = true` + chưa kiểm chứng → hiện "Sách Đỏ VN · dự kiến"; `false` + chưa kiểm chứng → **"Sách Đỏ VN: Đang cập nhật"** (không khẳng định "Không có trong Sách Đỏ" khi chưa tra); có `lastVerified` → "Có"/"Không".
21. **Mục "Nguồn"**: `species.json` chưa có nguồn riêng cho từng loài → hiện nguồn chung của dự án (IUCN Red List, FishBase, WoRMS, Sách Đỏ Việt Nam) kèm câu "Nguồn chung của dự án"; "Ngày kiểm chứng: Đang cập nhật".
22. **Tab "Chưa tìm thấy"** hiện dấu "?" thay vì bóng đen của con vật (bóng đen vẫn lộ hình dạng, coi như lộ ảnh); manh mối chỉ gồm vùng biển, tầng, nơi sống, gợi ý hành vi – **không tên, không ảnh**.
23. **Nút "Báo lỗi nội dung"** chỉ hiện khi `src/data/contact.json` có email hợp lệ; hiện để trống → ẩn. Nhóm cần điền email của **nhóm/giáo viên** (không phải email cá nhân học sinh) rồi nút tự hiện, `mailto:` có tiêu đề chứa mã loài.
24. **Không sửa `species.json`**: chưa cần trường mới nào (manh mối dựng từ trường có sẵn), nên giữ nguyên nội dung khoa học.
25. **Giữ hành vi cũ**: tab vùng, "Cần bảo vệ", bộ lọc, "Biển Đông cần chúng", Esc đóng từng lớp qua `journal.back()` (so sánh → hệ sinh thái → Đọc thêm → thẻ nhanh → Sổ tay).

## Test

26. E2E dùng khóa lưu thường `lan-sau-save-v1` trong context Playwright mới (không `?test=1`) để dữ liệu cố định; mỗi test có bộ lưu riêng nên không đụng tiến trình thật.
