# Quyết định tự đưa ra – Luồng A (Lõi: sao lưu, nhiệm vụ, chuỗi ngày, huy hiệu, cửa hàng Xanh)

Mỗi dòng: vấn đề → lựa chọn → lý do.

## 5.1 Mã sao lưu

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Mã hóa base64 cho chuỗi tiếng Việt | Tự viết bảng mã base64url (RFC 4648 §5, không `=`) trên dãy byte UTF-8 từ `TextEncoder`; giải mã bằng `TextDecoder('utf-8', { fatal: true })`. Không dùng `btoa`. | Chạy giống nhau trên trình duyệt và Node (test), không lỗi với tiếng Việt/emoji, bắt được byte UTF-8 hỏng. |
| Checksum | CRC32 IEEE (0xEDB88320) tính trên **chuỗi payload** (ký tự base64url), ghi 8 ký tự hex **thường**; giải mã chỉ nhận hex thường. | Đúng đề bài; nhận cả hex hoa thì đổi hoa/thường một ký tự vẫn qua → không đạt yêu cầu "sửa 1 ký tự bất kỳ bị từ chối". |
| Tiền tố phiên bản không nằm trong checksum | Đối chiếu số phiên bản ở tiền tố với `version` trong JSON (thiếu = 1); lệch → lỗi `format`. | Sửa `LSBV2` thành `LSBV1` cũng bị phát hiện, không đọc nhầm dữ liệu v2 theo luật v1. |
| Thứ tự kiểm tra | rỗng → định dạng → phiên bản ở tiền tố (mới hơn → `version_newer`) → checksum → giải mã JSON → phiên bản bên trong → `migrate`. | Mã của bản game mới hơn báo đúng "hãy cập nhật game" thay vì "mã hỏng". |
| Khoảng trắng khi dán | Bỏ **mọi** khoảng trắng/xuống dòng (không chỉ hai đầu). | Mã dán qua tin nhắn/tài liệu hay bị ngắt dòng; base64url không có khoảng trắng nên an toàn. |
| Mã ngắn vs. file | Ô chữ hiện mã **bỏ ảnh** (`stripPhotos`); file `lan-sau-sao-luu-YYYYMMDD.txt` giữ cả ảnh, chỉ chứa đúng một dòng mã. | Ảnh dataURL ~10–20 KB/ảnh làm mã dài hàng trăm KB. File chỉ chứa mã → khôi phục từ file dùng chung `decodeBackup`. |
| Đo lường (`metrics.diveLog`) trong mã ngắn | Giữ nguyên (không cắt). | Khôi phục là **thay toàn bộ** bộ lưu: cắt bớt sẽ làm mất dữ liệu thử nghiệm. Mã dài hơn một chút (≤ ~60 KB khi đủ 500 lượt) vẫn sao chép được. |
| Nén mã | Không nén. | Đề bài chốt định dạng JSON → UTF-8 → base64url; không thêm gói npm; `CompressionStream` là bất đồng bộ trong khi `encodeBackup` đồng bộ. |
| Khôi phục | Mã sai → hộp lỗi theo từng loại (`empty/format/checksum/version_newer/decode`) + câu "Tiến trình hiện tại không bị thay đổi". Mã đúng → tóm tắt (loài, ảnh, Điểm Xanh, Điểm Nghiên cứu, lượt lặn, huy hiệu) + tiến trình hiện có → nút "Khôi phục từ mã này" → hộp "Thay tiến trình hiện tại?" + "Có, thay tiến trình" → `Save.replace` → toast → màn tiêu đề. | Xác nhận 2 bước, không bao giờ ghi đè khi mã lỗi. |
| Sao chép | `navigator.clipboard.writeText`, dự phòng chọn chữ + `document.execCommand('copy')`; thất bại cả hai → toast hướng dẫn sao chép tay. | Trường học có thể chặn quyền clipboard. |
| Phím tắt của game khi gõ vào ô mã | Ô `<textarea>` chặn lan truyền `keydown/keyup` (`stopPropagation`). | `controls.ts` (luồng B) chỉ bỏ qua `INPUT/SELECT`, chưa bỏ qua `TEXTAREA` → Space/mũi tên bị `preventDefault`. Đã ghi yêu cầu tích hợp. |
| File quá lớn | Từ chối file > 20 MB ("Không đọc được file này"), không đổ nội dung file vào ô dán. | Tránh treo máy yếu; mã có ảnh đủ 46 loài chỉ ~1–2 MB. |

## 5.3 Nhiệm vụ hằng ngày

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Sinh nhiệm vụ | `mulberry32(daySeed(day,'missions'))`, danh sách định nghĩa **sắp theo id** trước khi bốc; mỗi lượt bốc dùng `pickDistinct(…, 1, weight, rand)` trên các nhiệm vụ có **loại mục tiêu chưa dùng** trong ngày (hết loại mới cho lặp). | Cùng ngày → cùng nhiệm vụ với mọi học sinh, không phụ thuộc thứ tự file JSON; không có 2 nhiệm vụ cùng loại trong một ngày. |
| Nhiệm vụ theo vùng/tầng | Chỉ dùng **Biển miền Trung** và **Tầng 1–2** (luôn mở từ đầu). Có test chặn. | Mọi học sinh cùng ngày nhận cùng nhiệm vụ; nhiệm vụ ở vùng chưa mở khóa (Bắc Bộ cần 6 loài, Tầng 3 cần tàu lặn) sẽ không làm được với người mới. |
| `photo_species` theo tầng/vùng | Xét tầng/vùng **của lượt lặn** (`dive.tier/region`), vì sinh vật trong lượt đều thuộc vùng/tầng đó; đếm loài **khác nhau trong một lượt**, cộng dồn qua các lượt trong ngày. | Chữ ký `applyDive(state, defs, dive)` đã chốt, không có danh sách loài; `MissionProgress` không lưu danh sách id loài nên không đếm "khác nhau cả ngày". |
| `newOnly` | Đếm loài có ảnh `isNew` hoặc nằm trong `dive.newSpecies`. Trọng số 0,6. | Người đã đủ 46 loài không làm được → giảm tần suất. |
| Lượt lặn quá ngắn | Lượt < **20 giây** không tính cho nhiệm vụ đếm lượt (`dives`, `no_coral_dive`, `night_dive`). Chuỗi ngày vẫn tính mọi lượt. | Tránh "xuống rồi nổi ngay" để lấy thưởng. |
| Lặn đêm | Trọng số 0,5 (ít xuất hiện hơn); tiêu đề ghi rõ "18:00 – 6:00 theo giờ máy". | Học sinh chơi trên lớp ban ngày không làm được. |
| Thưởng | **Tự cộng** ngay khi hoàn thành (trong `onDiveEnd`): `green` **và** `greenTotal`, toast "🎯 Hoàn thành nhiệm vụ: … · +N Điểm Xanh". Có nút "Nhận thưởng" dự phòng nếu còn nhiệm vụ xong mà chưa nhận. | Đúng đề bài; không để học sinh quên nhận. |
| Sang ngày mới khi game đang mở | Màn Mục tiêu và khối trên màn tiêu đề gọi `syncDaily()` (sinh nhiệm vụ của ngày hiện tại) mỗi lần vẽ. | Qua nửa đêm không cần tải lại trang. |

## 5.3 Chuỗi ngày chơi

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| "Có chơi" | Hoàn thành ≥ 1 lượt lặn (gọi `recordPlay` trong `onDiveEnd`, ngày = lúc kết thúc lượt). | Đúng chú thích trong `types.ts`. |
| Đồng hồ máy bị chỉnh lùi | Không tăng, không phạt, giữ `lastDay` cũ. | An toàn, không làm mất chuỗi vì lỗi giờ máy. |
| Hiển thị | `currentStreak`: hôm nay hoặc hôm qua có chơi → còn chuỗi; lỡ ≥ 1 ngày → 0. Kỷ lục = `best`. | Hôm nay chưa chơi nhưng hôm qua có chơi thì chuỗi vẫn còn, chỉ nhắc "Lặn 1 lượt hôm nay để giữ chuỗi". |

## 5.3 Huy hiệu

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Số huy hiệu | 20: 4 hệ sinh thái (đủ loài của hệ), 3 tầng (Tầng 1: 13/26, Tầng 2: 7/14, Tầng 3: 3/6 loài), loài cần bảo vệ 5 và 10/19, rác 25/100/250, lặn đêm 1/5/15, ảnh 3★ 5/20/46, chuỗi ngày 3/7. | Đủ nhóm đề bài. Tầng và "cần bảo vệ" dùng mốc **một nửa** để không trùng thành tựu cũ "Ánh sáng trong bóng tối" (đủ Tầng 3) và "Người bảo vệ" (đủ loài cần bảo vệ). |
| Huy hiệu chuỗi ngày | Dựa vào `max(best, current)` → đã đạt thì không mất. | Huy hiệu là thành tích, không thu hồi. |
| Người chơi cũ đã đủ điều kiện | `onAppStart` trao luôn (một toast tóm tắt "Bạn có N huy hiệu mới"). Sau lượt lặn: ≤ 2 huy hiệu mới → mỗi cái một toast; > 2 → một toast tóm tắt. | Không bắt người chơi cũ lặn thêm mới thấy huy hiệu; tránh tràn toast. |
| `SpeciesLite` | `toSpeciesLite(SPECIES, isProtected)` (hàm thuần trong `core/badges.ts`), `protected` = IUCN VU/EN/CR hoặc Sách Đỏ VN – đúng định nghĩa `isProtected` sẵn có. | Không bịa tiêu chí mới. |

## 5.3 Cửa hàng Điểm Xanh + Rạn san hô

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Giá | Một lượt lặn Tầng 1–2 có 9 rác × 5 = **tối đa 45** Điểm Xanh (trừ 3/lần chạm san hô, 5/lần làm loài hiếm hoảng); học sinh nhặt thường ~5–7 rác → **~25–35/lượt**. Thưởng nhiệm vụ 10–20/nhiệm vụ, 3 nhiệm vụ/ngày → tối đa ~50/ngày. Ngày đầu chơi 2 lượt + 1–2 nhiệm vụ ≈ 2 × 30 + 15 = **~75** → món rẻ nhất **50** (San hô nhánh) và thiết bị rẻ nhất **60** (Bình oxy dự phòng cấp 1) mua được trong ngày 1–2. Món đắt nhất 260 (oxy cấp 3) ≈ 1 tuần chơi đều. | Đề bài: món rẻ nhất ~50–70. Có test chặn khoảng 50–70. |
| Thiết bị phụ | Bình oxy dự phòng: +15 giây/cấp, 3 cấp (60/140/260). Chân vịt tập luyện: ×1,05/cấp, 2 cấp (80/180). Pin đèn bền: tầm đèn ×1,1/cấp, 2 cấp (90/200). | Trong khoảng đề bài (15–20 giây; 1,1–1,2; 1,05–1,08); nhỏ hơn hẳn nâng cấp cũ (bình oxy lớn +50 giây/cấp) để không phá cân bằng. |
| Cộng dồn `gearBonus` | Oxy = Σ giây × cấp; đèn/tốc độ = Π hệ số^cấp (cấp 2 đèn = ×1,21). Chỉ món `gear`; cấp vượt số cấp bị chặn. | Chữ ký đã chốt cho luồng B; nhân dồn hợp lý khi nhiều món cùng loại. |
| Đồ trang trí | 7 món (san hô nhánh, cỏ biển, hải quỳ, san hô não, quạt biển, bọt biển, san hô bàn), một cấp, 50–180. Mô tả chỉ ghi "Đồ trang trí cho rạn của bạn". | Đề bài: chỉ trang trí, không gắn nhận định khoa học. |
| Giai đoạn rạn | 6 mốc theo `greenTotal`: 0 Bãi cát trống · 50 Mầm san hô · 150 Rạn nhỏ · 300 Rạn đang lớn · 600 Rạn rực rỡ · 1000 Rạn trưởng thành. | Đề bài 5–7 mốc; tiêu điểm không làm rạn nhỏ lại. |
| Hình rạn | SVG vẽ bằng mã (`src/ui/progress/reefArt.ts`): khối đá + số san hô "nền" tăng theo giai đoạn, cá nhỏ xuất hiện từ giai đoạn 4, món đã mua đặt ở hàng trước; thẻ cửa hàng dùng hình thu nhỏ của chính món đó. | Không dùng ảnh ngoài; emoji chỉ dùng cho toast. |

## Giao diện

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Khối nhỏ trên màn tiêu đề | Màn ≥ 1000 px: thẻ nổi **góc phải trên** (cạnh logo), không chiếm chỗ trong cột menu. Màn hẹp hơn: **một hàng** gọn (🎯 + 3 chip biểu tượng/tiến độ + 🔥) ngay dưới menu (đúng chỗ App đặt). | Đặt trong cột ở 1366×768 đẩy chân trang ra ngoài màn hình. Sau khi đổi (đo bằng Playwright): 1366×768 chân trang đáy 737 px, 1024×768 đáy 725 px – đều trong màn hình. Bề rộng thẻ `min(340px, max(28.5vw − 30px, 50vw − 295px))` theo cỡ chữ logo (9vw, tối đa 112 px) → cách logo ≥ 12 px (đã đo ở 1000, 1024, 1100, 1180, 1244, 1280, 1366 px). |
| Màn tiêu đề trên điện thoại dọc 390×844 | Không sửa (App.ts/ui.css không thuộc luồng A). Menu 11 nút một cột đã tràn khỏi màn hình **từ trước** (đáy menu ở 829 px), nên chân trang và khối nhiệm vụ bị che. | Ghi yêu cầu tích hợp; người chơi điện thoại vẫn vào được màn Mục tiêu bằng nút "🎯 Mục tiêu". |
| Nút bấm | Tab, nút mua, nút sao lưu… đều ≥ 48×48 CSS px (e2e kiểm tra mọi nút trên màn Mục tiêu). | Đề bài. |
| Chữ hiển thị | Mọi chữ mới qua `t('progress.…')`; khóa lỗi sao lưu viết dạng chữ tĩnh (không ghép chuỗi) để test i18n bắt được khóa thiếu. | Hợp đồng mục 1.6. |
| "Tin đồn hôm nay" | `rumorOfDay(dayKey(), SPECIES.filter(s => s.rarity === 'hiem'))`. Chưa ghi nhận: chỉ nêu vùng + tầng + hệ sinh thái (vd "🪸 rạn san hô"), không lộ tên. Đã ghi nhận: nêu tên. Vùng chưa mở → thêm dòng 🔒 "Vùng này chưa mở". | Đề bài; dùng đúng hàm chung để khớp với luồng B. |
