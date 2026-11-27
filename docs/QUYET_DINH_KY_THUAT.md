# Quyết định kỹ thuật (giai đoạn 1)

Ghi lại các lựa chọn tự quyết khi gặp điều chưa rõ. Mỗi dòng: vấn đề → lựa chọn → lý do. Các luồng thêm dòng vào mục của mình.

## Chung (agent chính)

| Ngày | Vấn đề | Lựa chọn | Lý do |
|---|---|---|---|
| 26/11/2026 | Email nhận báo lỗi nội dung | **Không tìm thấy** email nào trong mã nguồn, README, `src/data/*.json`, `credits.json`, các màn giới thiệu/nguồn, tài liệu `docs/` → **ẩn nút "Báo lỗi nội dung"**, ghi vào báo cáo để nhóm bổ sung (một hằng số `CONTENT_REPORT_EMAIL`). | Không bịa email (mục 1A Bước A). |
| 26/11/2026 | ESLint | Không cài ESLint. Dùng `tsc --noEmit` (strict) + Prettier cho mã mới (`npm run format:check`). | TypeScript 7.0 (native) không có JS API; typescript-eslint yêu cầu TS < 6.1. Prettier không chạy lại trên mã cũ để tránh diff khổng lồ. |
| 26/11/2026 | Playwright | Dùng `@playwright/test` với trình duyệt **Edge có sẵn** (`channel: 'msedge'`, đổi bằng `PW_CHANNEL`), chạy trên bản build production qua `vite preview` cùng base `/lan-sau-bien-viet/`. | Không cần tải trình duyệt riêng; kiểm tra đúng bản sẽ deploy. |
| 26/11/2026 | Khóa lưu | Giữ khóa `lan-sau-save-v1`, dữ liệu bên trong ghi `version: 2`. `migrate()` trong `src/core/save.ts` đọc mọi định dạng cũ. | Người chơi hiện tại không mất tiến trình; nếu phải quay lại bản cũ, bản cũ vẫn đọc được (v2 là "tập cha" của v1). |
| 26/11/2026 | Tổng Điểm Xanh từng kiếm (v1 không có) | `greenTotal` của người chơi cũ = số Điểm Xanh đang có. | Ước lượng an toàn, không thể khôi phục số đã bị trừ. |
| 26/11/2026 | Màn hướng dẫn lần đầu với người chơi cũ | Người chơi cũ đã lặn ≥ 1 lượt → coi như đã xem (`onboardingDone = true`). | Không làm phiền người đã biết chơi. |
| 26/11/2026 | Luật 3 sao "hành vi đặc biệt" | Không có dữ liệu hành vi khoa học riêng từng loài → dùng **điều kiện luật chơi** theo kiểu hành vi sẵn có (`behavior`): nhút nhát → chụp khi chưa hoảng; bơi đàn → ≥ 3 con trong khung; bơi lượn → đang bơi ngang; tò mò → đang tự bơi lại gần; lướt nhanh → thợ lặn giữ yên; trôi/nằm yên/ngụy trang → cận cảnh; vùi cát → đang nhô lên; phát sáng biển sâu → đang được đèn chiếu (`src/core/photoScore.ts`). Mọi loài đạt được 3★ → tổng mục tiêu 46 × 3 = 138. | Không bịa kiến thức khoa học; đây là trạng thái trong game. Sao cũ của người chơi giữ nguyên. |
| 26/11/2026 | Tiền tệ cửa hàng | Màn "Nâng cấp" cũ giữ nguyên (Điểm Nghiên cứu). Cửa hàng mới tiêu **Điểm Xanh**: thiết bị phụ (cộng thêm oxy, tầm đèn, tốc độ) + "Rạn san hô của tôi". | Không làm lại tính năng đã có, không phá cân bằng/tiến trình cũ; Điểm Xanh có chỗ tiêu. |
| 26/11/2026 | Tên nhánh con | `phase-1-A-core`, `phase-1-B-controls`, … (gạch nối thay cho `/`). | Git không cho có cùng lúc nhánh `phase-1` và `phase-1/A-core`. |
| 26/11/2026 | i18n | `src/data/i18n/vi/<mảng>.json`, gộp lúc build bằng `import.meta.glob`; khóa `"<mảng>.<khóa>"`; hàm `t()` ở `src/core/i18n.ts`. Có test bắt khóa thiếu. `en/` để trống (giai đoạn 3). | Các luồng song song không sửa chung một file. |
| 26/11/2026 | User-Agent khi gọi Wikimedia/iNaturalist | `LanSauBienViet/1.0 (+https://hotankhoi.github.io/lan-sau-bien-viet/)` – tên dự án + trang công khai của dự án, không gửi email cá nhân. | Không tìm thấy email nhóm; chính sách Wikimedia chấp nhận URL liên hệ. |
| 26/11/2026 | PWA | `vite-plugin-pwa` (`registerType: 'prompt'`, `base`/`scope` = `/lan-sau-bien-viet/`), cache trước mã + ảnh nhỏ; ảnh thật cỡ lớn cache khi đã xem; icon 192/512 dựng từ favicon sẵn có. | Đúng mục 5.5. |
| 27/11/2026 | Lượt lặn trong tiết học có cộng nhiệm vụ ngày/huy hiệu không | **Không** (giữ như luồng D để lại): `App.summary()` chuyển sang tổng kết tiết học trước `Progress.onDiveEnd`. Đo lường cục bộ (`LocalLog.dive`) vẫn ghi. | Thông báo nhiệm vụ/huy hiệu của luồng A không che màn tiết học; tiết học là hoạt động chung của lớp, nhiệm vụ ngày là tiến trình riêng. Đổi được bằng cách chuyển một dòng (xem `docs/luong/YEU_CAU_TICH_HOP_D.md` mục 6). |
| 27/11/2026 | Bật lại "Tự hiện ảnh thật khi gặp loài mới" | Thêm công tắc Bật/Tắt trong Cài đặt (`settings.compareAutoShow`). Nút "Hiện lại hướng dẫn" đặt lại cả hướng dẫn lần đầu mới (`onboardingDone = false`). | Người chơi tắt được trên màn So sánh nhưng trước đó không có chỗ bật lại. |
| 27/11/2026 | Màn "Nguồn dữ liệu & Kê khai AI" | Sửa câu "không dùng ảnh của bên thứ ba" (không còn đúng) → nói rõ ảnh thật của tác giả iNaturalist/Commons, giấy phép, thu nhỏ WebP; thêm nút "📷 Nguồn ảnh" và "🔎 Nguồn và thẩm định"; chuyển chuỗi màn này và màn Cài đặt sang i18n (`about.json`, `settings.json`). | Không được ghi sai về bản quyền; nguyên tắc i18n. |
| 27/11/2026 | Câu đố "Theo Sách Đỏ IUCN…" | Đổi thành "Theo Danh sách Đỏ IUCN…" trong `Quiz.ts`. Bộ câu kiểm tra trước/sau đã đóng băng, không đổi theo (giáo viên sửa trong `prepost-questions.json` nếu muốn). | Tên đúng của IUCN Red List, tránh nhầm với Sách Đỏ Việt Nam. |
| 27/11/2026 | Duyệt ảnh thật | Người dùng xem `docs/DUYET_ANH.html` và xác nhận "đúng hết" → đặt `verifiedByHuman: true` cho cả 41 ảnh; trang duyệt hiện "Đã được người duyệt" (sửa `renderReviewHtml` để dòng trạng thái theo `verifiedByHuman`). | Duyệt đúng loài là việc của người thật (mục 5.9); AI không tự đặt. |

<!-- BEGIN CAC_LUONG -->

### Luồng A – Lõi (sao lưu, nhiệm vụ, chuỗi ngày, huy hiệu, cửa hàng Xanh)

_(gộp từ `docs/luong/QUYET_DINH_A.md`)_

Mỗi dòng: vấn đề → lựa chọn → lý do.

#### 5.1 Mã sao lưu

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

#### 5.3 Nhiệm vụ hằng ngày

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

#### 5.3 Chuỗi ngày chơi

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| "Có chơi" | Hoàn thành ≥ 1 lượt lặn (gọi `recordPlay` trong `onDiveEnd`, ngày = lúc kết thúc lượt). | Đúng chú thích trong `types.ts`. |
| Đồng hồ máy bị chỉnh lùi | Không tăng, không phạt, giữ `lastDay` cũ. | An toàn, không làm mất chuỗi vì lỗi giờ máy. |
| Hiển thị | `currentStreak`: hôm nay hoặc hôm qua có chơi → còn chuỗi; lỡ ≥ 1 ngày → 0. Kỷ lục = `best`. | Hôm nay chưa chơi nhưng hôm qua có chơi thì chuỗi vẫn còn, chỉ nhắc "Lặn 1 lượt hôm nay để giữ chuỗi". |

#### 5.3 Huy hiệu

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Số huy hiệu | 20: 4 hệ sinh thái (đủ loài của hệ), 3 tầng (Tầng 1: 13/26, Tầng 2: 7/14, Tầng 3: 3/6 loài), loài cần bảo vệ 5 và 10/19, rác 25/100/250, lặn đêm 1/5/15, ảnh 3★ 5/20/46, chuỗi ngày 3/7. | Đủ nhóm đề bài. Tầng và "cần bảo vệ" dùng mốc **một nửa** để không trùng thành tựu cũ "Ánh sáng trong bóng tối" (đủ Tầng 3) và "Người bảo vệ" (đủ loài cần bảo vệ). |
| Huy hiệu chuỗi ngày | Dựa vào `max(best, current)` → đã đạt thì không mất. | Huy hiệu là thành tích, không thu hồi. |
| Người chơi cũ đã đủ điều kiện | `onAppStart` trao luôn (một toast tóm tắt "Bạn có N huy hiệu mới"). Sau lượt lặn: ≤ 2 huy hiệu mới → mỗi cái một toast; > 2 → một toast tóm tắt. | Không bắt người chơi cũ lặn thêm mới thấy huy hiệu; tránh tràn toast. |
| `SpeciesLite` | `toSpeciesLite(SPECIES, isProtected)` (hàm thuần trong `core/badges.ts`), `protected` = IUCN VU/EN/CR hoặc Sách Đỏ VN – đúng định nghĩa `isProtected` sẵn có. | Không bịa tiêu chí mới. |

#### 5.3 Cửa hàng Điểm Xanh + Rạn san hô

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Giá | Một lượt lặn Tầng 1–2 có 9 rác × 5 = **tối đa 45** Điểm Xanh (trừ 3/lần chạm san hô, 5/lần làm loài hiếm hoảng); học sinh nhặt thường ~5–7 rác → **~25–35/lượt**. Thưởng nhiệm vụ 10–20/nhiệm vụ, 3 nhiệm vụ/ngày → tối đa ~50/ngày. Ngày đầu chơi 2 lượt + 1–2 nhiệm vụ ≈ 2 × 30 + 15 = **~75** → món rẻ nhất **50** (San hô nhánh) và thiết bị rẻ nhất **60** (Bình oxy dự phòng cấp 1) mua được trong ngày 1–2. Món đắt nhất 260 (oxy cấp 3) ≈ 1 tuần chơi đều. | Đề bài: món rẻ nhất ~50–70. Có test chặn khoảng 50–70. |
| Thiết bị phụ | Bình oxy dự phòng: +15 giây/cấp, 3 cấp (60/140/260). Chân vịt tập luyện: ×1,05/cấp, 2 cấp (80/180). Pin đèn bền: tầm đèn ×1,1/cấp, 2 cấp (90/200). | Trong khoảng đề bài (15–20 giây; 1,1–1,2; 1,05–1,08); nhỏ hơn hẳn nâng cấp cũ (bình oxy lớn +50 giây/cấp) để không phá cân bằng. |
| Cộng dồn `gearBonus` | Oxy = Σ giây × cấp; đèn/tốc độ = Π hệ số^cấp (cấp 2 đèn = ×1,21). Chỉ món `gear`; cấp vượt số cấp bị chặn. | Chữ ký đã chốt cho luồng B; nhân dồn hợp lý khi nhiều món cùng loại. |
| Đồ trang trí | 7 món (san hô nhánh, cỏ biển, hải quỳ, san hô não, quạt biển, bọt biển, san hô bàn), một cấp, 50–180. Mô tả chỉ ghi "Đồ trang trí cho rạn của bạn". | Đề bài: chỉ trang trí, không gắn nhận định khoa học. |
| Giai đoạn rạn | 6 mốc theo `greenTotal`: 0 Bãi cát trống · 50 Mầm san hô · 150 Rạn nhỏ · 300 Rạn đang lớn · 600 Rạn rực rỡ · 1000 Rạn trưởng thành. | Đề bài 5–7 mốc; tiêu điểm không làm rạn nhỏ lại. |
| Hình rạn | SVG vẽ bằng mã (`src/ui/progress/reefArt.ts`): khối đá + số san hô "nền" tăng theo giai đoạn, cá nhỏ xuất hiện từ giai đoạn 4, món đã mua đặt ở hàng trước; thẻ cửa hàng dùng hình thu nhỏ của chính món đó. | Không dùng ảnh ngoài; emoji chỉ dùng cho toast. |

#### Giao diện

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Khối nhỏ trên màn tiêu đề | Màn ≥ 1000 px: thẻ nổi **góc phải trên** (cạnh logo), không chiếm chỗ trong cột menu. Màn hẹp hơn: **một hàng** gọn (🎯 + 3 chip biểu tượng/tiến độ + 🔥) ngay dưới menu (đúng chỗ App đặt). | Đặt trong cột ở 1366×768 đẩy chân trang ra ngoài màn hình. Sau khi đổi (đo bằng Playwright): 1366×768 chân trang đáy 737 px, 1024×768 đáy 725 px – đều trong màn hình. Bề rộng thẻ `min(340px, max(28.5vw − 30px, 50vw − 295px))` theo cỡ chữ logo (9vw, tối đa 112 px) → cách logo ≥ 12 px (đã đo ở 1000, 1024, 1100, 1180, 1244, 1280, 1366 px). |
| Màn tiêu đề trên điện thoại dọc 390×844 | Không sửa (App.ts/ui.css không thuộc luồng A). Menu 11 nút một cột đã tràn khỏi màn hình **từ trước** (đáy menu ở 829 px), nên chân trang và khối nhiệm vụ bị che. | Ghi yêu cầu tích hợp; người chơi điện thoại vẫn vào được màn Mục tiêu bằng nút "🎯 Mục tiêu". |
| Nút bấm | Tab, nút mua, nút sao lưu… đều ≥ 48×48 CSS px (e2e kiểm tra mọi nút trên màn Mục tiêu). | Đề bài. |
| Chữ hiển thị | Mọi chữ mới qua `t('progress.…')`; khóa lỗi sao lưu viết dạng chữ tĩnh (không ghép chuỗi) để test i18n bắt được khóa thiếu. | Hợp đồng mục 1.6. |
| "Tin đồn hôm nay" | `rumorOfDay(dayKey(), SPECIES.filter(s => s.rarity === 'hiem'))`. Chưa ghi nhận: chỉ nêu vùng + tầng + hệ sinh thái (vd "🪸 rạn san hô"), không lộ tên. Đã ghi nhận: nêu tên. Vùng chưa mở → thêm dòng 🔒 "Vùng này chưa mở". | Đề bài; dùng đúng hàm chung để khớp với luồng B. |

### Luồng B – Điều khiển, cảnh lặn, hướng dẫn

_(gộp từ `docs/luong/QUYET_DINH_B.md`)_

Đây là các quyết định luồng B tự đưa ra khi người dùng vắng mặt. Mỗi mục ghi: vấn đề → lựa chọn → lý do. Mọi ngưỡng số nằm trong `src/core/aim.ts`, có test kèm theo, nên chỉnh ở một chỗ.

#### Điều khiển cảm ứng

##### 1. Chạm vào sinh vật = ngắm nhanh
- **Vấn đề:** cần một cách ngắm bằng cảm ứng, nhưng không được làm thay đổi cách chơi bằng chuột và bàn phím.
- **Lựa chọn:**
  - Chỉ những lần chạm thật (`pointer.wasTouch`) mới khóa sinh vật. Khi đã khóa, khung ngắm bám theo sinh vật đó.
  - Chạm lần nữa vào chính sinh vật đó thì chụp. Chạm vào chỗ trống thì thôi ngắm.
  - Nút 📷 vẫn hoạt động như cũ: giữ để ngắm, thả để chụp.
  - Chuột giữ cách cũ: giữ chuột phải để ngắm, bấm chuột trái để chụp.
  - Khóa tự bỏ khi:
    - sinh vật ra khỏi màn hình (lề 40 px),
    - sinh vật không còn nhận diện được (ngụy trang hoặc vùi),
    - đã chụp xong,
    - hoặc đã khóa quá 12 giây.
- **Lý do:**
  - Chạm hai lần là thao tác quen với học sinh.
  - Nếu cũng khóa khi bấm chuột trái thì sẽ phá cách "bấm để chụp" của người chơi máy tính.
  - Giới hạn 12 giây giúp khung không bị kẹt khi người chơi quên.

##### 2. Bắt sự kiện chạm bằng `pointerdown` + `currentlyOver`, không dùng `gameobjectdown`
- **Vấn đề:** `GAMEOBJECT_DOWN` vẫn bắn ra khi ngón tay chạm vào nút DOM đè lên canvas, ví dụ joystick. Khi đó người chơi vừa bơi vừa khóa nhầm sinh vật.
- **Lựa chọn:** nghe `this.input.on('pointerdown')`. Sự kiện này chỉ bắn khi `pointer.downElement` là canvas. Trong danh sách sinh vật dưới ngón tay, chọn con gần tâm nhất, tính theo bán kính thân. Thêm `setTopOnly(false)` để bắt được cả sinh vật bị con khác che.
- **Lý do:** đây là cách ít tác dụng phụ nhất, và không phải sửa lớp DOM.

##### 3. Mở rộng vùng chạm của sinh vật
- **Lựa chọn:**
  - Hình chữ nhật thân được phóng to 1,35 lần (`HIT_SCALE`) quanh tâm.
  - Mỗi chiều tối thiểu 48 px CSS (`MIN_TOUCH_PX`).
  - Đổi từ px CSS sang đơn vị thế giới bằng `cam.zoom / View.dpr`.
  - Vùng chạm được tính lại khi đổi zoom (`applyZoom`).
  - Với đàn cá, mỗi con có vùng chạm riêng.
- **Lý do:** cá nhỏ như cá ngựa hay tôm chỉ rộng 20–30 px trên điện thoại, nên nếu chạm đúng hình thì gần như không trúng.

##### 4. Khi nào hiện chữ hướng dẫn kiểu cảm ứng
- **Lựa chọn:** `preferTouchHints() = Input.usingTouch || (isTouchDevice() && !Input.keyboardUsed)`.
- **Lý do:** laptop có màn cảm ứng mà người chơi đang dùng phím thì phải thấy hướng dẫn phím. Ngược lại, điện thoại phải thấy hướng dẫn cảm ứng ngay từ đầu, trước khi người chơi chạm lần nào.

##### 5. Joystick trên màn dọc
- **Lựa chọn:**
  - Hành trình của joystick là `R = max(30, rộng × 0,4)`, tức là theo cỡ thật của joystick (132 px ở màn dọc).
  - Bỏ qua sự kiện `mousedown` giả mà trình duyệt sinh ra sau một lần chạm (`sourceCapabilities.firesTouchEvents`).
- **Lý do:**
  - Nếu giữ R cố định thì joystick nhỏ không bao giờ đạt tốc độ tối đa.
  - Nếu không bỏ qua chuột giả thì một lần chạm bị tính hai lần.

#### Ngắm, khung và chấm sao

##### 6. Khung ngắm tự co giãn theo sinh vật
- **Vấn đề:**
  - `scorePhoto` cần độ phủ khung tối thiểu `MIN_FILL` (0,12) và cận cảnh `CLOSEUP_FILL` (0,3).
  - Với khung cố định 300×210, cá nhỏ không bao giờ đủ độ phủ, còn cá lớn thì bị cắt mất thân.
- **Lựa chọn:**
  - Khung giữ tỉ lệ 300:210. Chiều rộng tiến dần (lerp) tới cỡ vừa sinh vật, sao cho thân chiếm khoảng 78% (`FIT_MARGIN`).
  - Giới hạn dưới: 130 px CSS, hoặc 70 px khi có ống kính macro.
  - Giới hạn trên: vừa màn hình.
  - Khi không có sinh vật, khung về cỡ mặc định 300 px CSS.
  - Ảnh chụp lấy đúng vùng của khung.
- **Lý do:**
  - Giống chế độ tự lấy nét và khung của máy ảnh, nên dễ hiểu.
  - Nâng cấp macro vẫn có giá trị, vì khung nhỏ hơn giúp cá nhỏ đạt 3★.

##### 7. Sinh vật trong khung chậm 50% khi đang ngắm
- **Lựa chọn:**
  - Một sinh vật được tính là "trong khung" khi tâm của nó nằm trong khung, hoặc khi phần giao chiếm ít nhất 30% thân (`IN_FRAME_MIN`).
  - Hệ số 0,5 nhân vào `dt` của cả hành vi lẫn hoạt ảnh của riêng con đó.
  - Đồng hồ oxy, thợ lặn và các sinh vật khác chạy bình thường.
- **Lý do:** đúng yêu cầu 5.2, và không làm chậm cả game.

##### 8. Sao do `scorePhoto` quyết định
- **Lựa chọn:**
  - DiveScene dựng `PhotoScoreInput` bằng `photoInput()` trong `aim.ts`, rồi gọi `scorePhoto`.
  - Các ngưỡng sao cũ trong `CONFIG.photo` không còn được dùng (xem yêu cầu tích hợp).
  - Với các sinh vật cùng giao với khung, con được chọn là con nhiều sao nhất, sau đó đến con có chất lượng `q` cao nhất.
  - `PhotoResult.quality = sao + min(0,99, q)`. Màn tổng kết của App vẫn chọn ảnh đẹp nhất theo trường này.
- **Lý do:** dùng đúng hợp đồng chung, và vẫn giữ được thứ tự "ảnh đẹp nhất".

##### 9. Ngưỡng cho điều kiện đặc biệt (3★)

Ngưỡng nằm trong `aim.ts`. Đây là ngưỡng chơi game, không phải dữ kiện khoa học.

| Điều kiện | Ngưỡng |
|---|---|
| calm | độ hoảng < 0,3 và không bỏ chạy |
| group | ≥ 3 con cùng loài trong khung |
| side | đang bơi ngang (\|vx\| ≥ 4, không quay đầu) |
| approach | sinh vật đang tự bơi lại gần thợ lặn (chế độ tò mò, hoặc vận tốc hướng về thợ lặn ≥ 8) |
| steady | thợ lặn gần như đứng yên (≤ 45) |
| closeup | độ phủ ≥ `CLOSEUP_FILL` |
| emerged | phần bị vùi ≤ 20% |
| lit | đèn chiếu ≥ 70% |

- **Lý do:** mỗi điều kiện đều phải làm được trong một lượt lặn bình thường. Hai điều kiện approach và emerged cần thêm một chỉnh nhỏ trong Behavior (mục 10).

##### 10. Chỉnh nhỏ trong Behavior
- **Lựa chọn:**
  - Sinh vật vùi cát (`buried`) chui ra khi thợ lặn ở gần và đứng yên trên 0,8 giây.
  - Sinh vật tò mò bật `approachMode` khi thợ lặn đứng yên trên 1,2 giây, ở trong khoảng 800, và sinh vật không đang bỏ chạy.
- **Lý do:** không có hai chỉnh này thì gần như không chụp được 3★ "emerged" và "approach". Cách chơi được thưởng là "bơi chậm, kiên nhẫn", đúng thông điệp giáo dục.

##### 11. Công thức điểm nghiên cứu và `bestStars`
- **Lựa chọn:**
  - Giữ nguyên công thức điểm cũ, với số sao lấy từ `scorePhoto`.
  - `bestStars` chỉ tăng, không bao giờ giảm.
  - Gợi ý 3★ hiện dưới khung ngắm, ví dụ "3★: tiến lại thật chậm, đừng để nó hoảng" hoặc "Đúng lúc rồi – chụp ngay!".
- **Lý do:** đúng yêu cầu, và không làm mất tiến trình của người chơi.

#### Ngày, đêm, tin đồn, thiết bị

##### 12. Hạt giống mỗi lượt lặn
- **Lựa chọn:**
  - Ở chế độ `dive`, hạt giống là `diveSeed(dayKey(), Save.data.stats.dives, region, tier)`.
  - Mỗi phần dùng một luồng con riêng qua `hashSeed(seed, 'species' | 'creatures' | 'trash')`.
  - Cảnh nền ở màn tiêu đề vẫn dùng `Date.now()`.
- **Lý do:**
  - Cùng ngày, cùng số lượt lặn, cùng vùng thì ra cùng một cảnh. Nhờ vậy cả lớp gặp cùng một biển.
  - Các luồng con độc lập nên thêm rác không làm đổi loài xuất hiện.

##### 13. Ban đêm
- **Lựa chọn:**
  - Đêm được tính bằng `isNight(new Date(startedAt))` lúc bắt đầu lặn, và giữ nguyên suốt lượt.
  - Loài được lọc bằng `isActiveNow(sp.activeTime, night)`.
  - Màn hình tối đi và vệt nắng giảm.
  - `DiveSummary.night` lấy cùng giá trị này.
- **Lý do:** cảnh không nên đổi giữa chừng khi đồng hồ qua 18 giờ.

##### 14. Tin đồn hôm nay
- **Lựa chọn:** `rumorOfDay(dayKey(), loài hiếm)` cho cùng kết quả với luồng A. Nếu loài tin đồn có trong vùng/tầng đang lặn, khả năng xuất hiện của nó là `RUMOR_SPAWN_CHANCE` thay vì `RARE_SPAWN_CHANCE`.

##### 15. Thiết bị Điểm Xanh
- **Lựa chọn:**
  - Dùng `gearBonus(Save.data.shop ?? {}, shop.json.items)`.
  - `oxygenSec` được cộng vào oxy tối đa (không âm).
  - `lampMul` và `speedMul` nhân vào tầm đèn và tốc độ, với chặn dưới 0,5.
- **Lý do:**
  - Hàm và dữ liệu là của luồng A. Luồng B chỉ áp dụng.
  - Chặn dưới giúp dữ liệu sai không làm game không chơi được.
  - Hiện tại `shop.json` rỗng và `gearBonus` trả về giá trị trung tính, nên game không đổi gì cho tới khi luồng A điền dữ liệu.

#### Hướng dẫn và giao diện

##### 16. Hướng dẫn lần đầu (`maybeOnboarding`)
- **Lựa chọn:**
  - Có 5 trang: bơi, ngắm và chụp, bơi chậm, nhặt rác, không chạm san hô.
  - Mỗi trang tự chuyển sau 6 giây, tổng cộng khoảng 30 giây.
  - Nút "Tiếp" và "Bỏ qua" luôn hiện. Phím Esc để bỏ qua, phím ←/→ để lật trang.
  - Trang bơi và trang chụp có hai bản chữ, cho bàn phím và cho cảm ứng.
  - Xem xong hoặc bỏ qua đều ghi `onboardingDone = true`.
  - Hình minh họa dùng hình vẽ có sẵn (`artUrl`) và emoji, không cần ảnh mới.
- **Lý do:**
  - Chữ ngắn, đủ cho học sinh lần đầu chơi.
  - Thông điệp san hô dùng lại đúng câu đã có trong App ("cần hàng chục năm để phục hồi"), nên không thêm nội dung khoa học mới.
- **Hướng dẫn 6 bước trong lượt lặn đầu được giữ nguyên.** Chỉ có chữ được chuyển sang `controls.tutorial.*`, cũng có bản phím và bản cảm ứng.

##### 17. Gợi ý xoay ngang
- **Lựa chọn:**
  - Chỉ hiện trên thiết bị cảm ứng ở màn dọc.
  - Là một dải nhỏ dưới HUD, có nút ✕ 48 px.
  - Tự ẩn sau 12 giây.
  - Đóng thì không hiện lại trong phiên đó. Việc này không lưu vào bộ lưu, nên không đổi cấu trúc save.
- **Lý do:** gợi ý không được chặn chơi, và người chơi vẫn có thể chơi màn dọc.

##### 18. Bố cục màn dọc 390×844
- **Lựa chọn:** CSS `@media (max-width: 600px)`, nằm trong `ui.css`:
  - Khối HUD trái thu hẹp.
  - Joystick 132 px.
  - Nút cảm ứng 60 px, nút chụp 84 px.
  - Toast, thông báo nổi lên và ô hướng dẫn được dời để không đè lên joystick và các nút.
  - Màn tiêu đề cuộn được, menu xếp 2 cột.
  - Thêm `@media (max-height: 500px)` cho điện thoại xoay ngang.
- **Lý do:** test Playwright kiểm tra không tràn màn hình, không chồng nhau và mọi nút ≥ 48×48.

##### 19. Nút ≥ 48 px ở mọi nơi
- **Lựa chọn:**
  - `.tab`, `.btn.sea-btn`, `.eco-chip`, `button.badge` và các nút trong bảng 🧰 kiểm thử đều có `min-height: 48px`.
  - Riêng nút 🧰 trên dải cam được mở rộng vùng bấm bằng `::after`, để không làm dải cam dày hơn.
- **Lý do:** đúng yêu cầu 5.2. Cách này chỉ sửa CSS, không cần sửa TestTools.ts.

##### 20. Minimap
- **Lựa chọn:** không vẽ minimap khi nó đang ẩn (`offsetParent === null`).
- **Lý do:** tiết kiệm một lần vẽ canvas 2D ở mỗi khung hình trên màn nhỏ.

##### 21. Không dùng texture atlas
Xem `docs/HIEU_NANG.md`. Tóm tắt:
- Đo được khoảng 120–135 lệnh vẽ mỗi khung. Khoảng 72 trong số đó vẫn còn khi bỏ hết sinh vật, nên phần lớn lệnh vẽ đến từ cảnh nền.
- Trong phần của sinh vật, 34/48 con vẽ thân bằng Rope (pipeline riêng). Việc đổi pipeline làm batch bị cắt, dù dùng atlas hay không.
- Texture được dựng lúc chạy từ SVG, theo cỡ hiển thị × DPR × chất lượng, và chỉ cho những loài có trong vùng/tầng đang lặn. Muốn dùng atlas thì phải xếp texture lúc chạy, hoặc mất khả năng chỉnh độ nét theo máy.
- Khi không có GPU, điểm nghẽn là số điểm ảnh phải tô (fill-rate). Chất lượng Thấp giúp được (×3 ở màn DPR 2), còn atlas thì không.
- Rủi ro cao (phải sửa art/rasterize.ts, không phải file của luồng B), lợi ích không chắc.

##### 22. Test e2e dùng bộ lưu kiểm thử gieo sẵn
- **Vấn đề:** lần đầu mở `?test=1` sẽ dựng 46 ảnh mẫu bằng SVG. Việc này làm trễ sự kiện `load` hơn 2 phút trên trình duyệt headless.
- **Lựa chọn:**
  - Test gieo trước một bộ lưu kiểm thử (chỉ ở khóa riêng `lan-sau-save-v1_test`): đã xem hướng dẫn, nâng cấp tối đa, chưa có loài nào.
  - Test dùng `waitUntil: 'domcontentloaded'`.
- **Lý do:**
  - Test nhanh và ổn định.
  - Chụp được ảnh "loài mới" thật.
  - Không đụng tới tiến trình thật của người chơi.

##### 23. Cấu trúc e2e: mỗi project chỉ tải cảnh lặn một lần
- **Vấn đề:** tải một lượt lặn trên Edge headless mất 20–90 giây, tùy độ bận của máy. Khi chạy cùng 4 luồng khác, một bài test đã vượt giới hạn 120 giây.
- **Lựa chọn:** `controls.spec.ts` có 3 bài:
  - hướng dẫn lần đầu;
  - gợi ý xoay ngang, chỉ chạy ở mobile và kiểm ngay ở màn tiêu đề, vì dải này tự ẩn sau 12 giây;
  - một lượt lặn, chia thành nhiều `test.step`: HUD, di chuyển, ngắm (sinh vật chậm lại), chụp, và ở mobile thêm bước xoay ngang 844×390.
- **Lý do:** test nhanh hơn khoảng 5 lần (khoảng 1,5–2,7 phút thay vì 13 phút), mà vẫn biết được bước nào hỏng.

##### 24. Spec đo FPS không chạy mặc định
- **Lựa chọn:** `controls-perf.spec.ts` chỉ chạy khi đặt `PERF=1`. Thêm `PERF_NOGPU=1` để đo với `--disable-gpu`.
- **Lý do:** số đo phụ thuộc máy, không nên làm hỏng lần chạy e2e thường. Tuy vậy, cách đo vẫn lặp lại được, để so sánh về sau.

### Luồng C – Sổ tay 3 lớp, ảnh thật

_(gộp từ `docs/luong/QUYET_DINH_C.md`)_

Người dùng vắng mặt nên mọi điểm chưa rõ đều chọn phương án **an toàn nhất** (ít rủi ro bản quyền, không bịa kiến thức, không làm hỏng hành vi cũ). Mỗi mục: vấn đề → lựa chọn → lý do.

#### Ảnh thật – giấy phép và nguồn

1. **Mã "pd" của iNaturalist** → **từ chối**. iNat dùng "pd" cho "no known copyright restrictions", không phải một giấy phép rõ ràng; lần chạy đầu đã nhặt phải một bức tranh vẽ cổ (Kawahara Keiga) gắn mã này. Chỉ nhận Public Domain từ Commons khi trang ảnh ghi rõ (ví dụ ảnh của NOAA – cơ quan chính phủ Hoa Kỳ).
2. **Phiên bản giấy phép iNaturalist** → ghi **4.0** (bộ giấy phép iNat đang dùng; API chỉ trả mã `cc-by`, `cc-by-sa`, `cc0`). Commons: lấy đúng phiên bản trong `LicenseShortName`; không đọc được phiên bản CC BY/BY-SA → từ chối.
3. **Link giấy phép từ Commons không khớp mã giấy phép** → từ chối ảnh (thà thiếu ảnh còn hơn ghi sai).
4. **Thứ tự nguồn**: iNaturalist trước (ảnh chụp thực địa, có định danh của cộng đồng), Commons bổ sung khi iNat < 3 ứng viên hợp lệ. Tối đa 3 ứng viên/loài; ứng viên 1 là ảnh dùng trong game, 2–3 chỉ để người duyệt chọn thay.
5. **Khớp tên**: chỉ nhận taxon **đúng bậc loài, đúng tên khoa học, còn hiệu lực** (iNat) hoặc ảnh nằm trong `Category:<Chi loài>` / có đúng tên loài trong tên file (Commons). **Phân loài bị từ chối** (tên loài theo sau bởi một từ thường ≥ 3 chữ) vì không chắc đúng quần thể Biển Đông.
6. **4 loài có tên khoa học chưa tới bậc loài** (`Hapalochlaena sp.`, `Chironex sp.`, `Myctophidae`, `Sternoptychidae`) → **không tìm ảnh**. Đoán một loài cụ thể là đoán tên khoa học – trái quy tắc. Màn so sánh hiện "Chưa có ảnh thật – đang cập nhật".
7. **Không dùng hình vẽ, ảnh AI, ảnh minh họa**: lọc theo từ khóa tên file/mô tả/thể loại (drawing, illustration, painting, plate, figure, sketch, watercolour, clipart, AI-generated…) và với Commons chỉ nhận JPEG (ảnh chụp), tối thiểu 640×400 px (iNat: cạnh ngắn ≥ 300 px, dùng cỡ "large").
8. **Email trong dòng tác giả** (một ảnh Commons ghi "Tên, email") → **bỏ email, giữ tên**. Người chơi là học sinh; giấy phép CC chỉ yêu cầu ghi tên tác giả. Có test chặn ký tự `@` trong `image-credits.json`.

#### Ảnh thật – phù hợp người chơi là học sinh

9. **Ảnh xác chết, máu, chợ cá, mẫu vật mổ** đạt giấy phép nhưng không hợp với game giáo dục bảo tồn cho học sinh → thêm **danh sách loại tay** `scripts/images/exclude.json` (khóa = trang nguồn, giá trị = lý do). Script bỏ qua các ảnh này và ghi lý do vào `report.json` / `docs/DUYET_ANH.html`. Người duyệt có thể thêm/bớt rồi chạy lại `--only <id>`.
10. **Ưu tiên ảnh con vật sống**: điểm xếp hạng trừ cho ảnh có dấu hiệu mẫu vật (phòng thí nghiệm, đo đạc, bộ sưu tập, bể kính). Riêng đuối ó đốm: loại tay các ảnh mẫu vật để dùng ảnh con vật bơi dưới nước của Ifremer.
11. **Tôi đã xem bằng mắt toàn bộ 41 ảnh chính** (ghép ảnh thu nhỏ), nhưng **không tự đặt `verifiedByHuman: true`** – đó là việc của người thật trong nhóm (đối chiếu đúng loài). Game hiện dòng "⏳ Ảnh đang chờ thẩm định đúng loài" dưới ảnh chưa duyệt.

#### Ảnh thật – kỹ thuật

12. **Ảnh tải về là dữ liệu không tin cậy**: lưu ở `scripts/images/.cache/<id>/` (đã gitignore), kiểm tra content-type + kích thước, giải mã và mã hóa lại **chỉ bằng sharp** (bỏ metadata EXIF/GPS), không chạy gì từ thư mục cache. Trang duyệt thoát mọi chuỗi từ API, link `rel="noopener noreferrer"`.
13. **Kích thước**: ảnh lớn 800 px WebP q80; ảnh nhỏ 240 px, giảm chất lượng dần tới khi < 30 KB. Tổng ảnh lớn ≈ 2,4 MB (giới hạn 10 MB).
14. **Chạy lại an toàn**: loài đã `verifiedByHuman: true` được giữ nguyên; lỗi mạng giữ ảnh cũ; ảnh mồ côi trong `public/species/` bị dọn. ≤ 1 request/giây cho mỗi máy chủ, thử lại khi 429/5xx, User-Agent của dự án (không email).
15. **Ảnh thật chỉ tải khi mở màn so sánh** (thẻ `<img loading="lazy">` tạo lúc mở). Danh sách "Nguồn ảnh" chỉ dùng ảnh nhỏ.

#### Màn so sánh

16. **Tự hiện sau thẻ "Ghi nhận loài mới"** (`maybeAutoCompare`) chỉ khi loài **có ảnh thật**; loài chưa có ảnh thì không ngắt lượt lặn chỉ để báo "chưa có ảnh" (vẫn mở tay được từ Sổ tay). Ô "Không tự hiện nữa" ghi `settings.compareAutoShow = false`.
17. **Khung "Trong game"**: ảnh người chơi chụp + số sao cao nhất; chưa chụp → hình vẽ trong game kèm chú thích. Hai khung luôn cùng tỷ lệ 4:3 (ngang) / cùng chiều cao (dọc), ảnh `object-fit: contain` để không cắt mất con vật.
18. **Phím tắt khi lớp phủ mở**: bắt `keydown` ở pha capture – Esc đóng lớp trên cùng; chặn Tab/J/P/Space để không mở/đóng màn khác bên dưới.
19. **Trang "Nguồn ảnh"**: có cả dạng màn riêng (`openImageCredits(ctx)`, để App gắn vào màn "Nguồn dữ liệu") và dạng lớp phủ mở từ màn so sánh (không rời Sổ tay/lượt lặn).

#### Sổ tay 3 lớp

20. **Sách Đỏ Việt Nam**: `docs/NOI_DUNG_CAN_XAC_MINH.md` ghi `redBookVN` của mọi loài là **"dự kiến"** (chưa tra Sách Đỏ 2007), `species.json` chưa có `lastVerified` (12 loài `true`, 34 loài `false`). Lựa chọn: `redBookVN = true` + chưa kiểm chứng → hiện "Sách Đỏ VN · dự kiến"; `false` + chưa kiểm chứng → **"Sách Đỏ VN: Đang cập nhật"** (không khẳng định "Không có trong Sách Đỏ" khi chưa tra); có `lastVerified` → "Có"/"Không".
21. **Mục "Nguồn"**: `species.json` chưa có nguồn riêng cho từng loài → hiện nguồn chung của dự án (IUCN Red List, FishBase, WoRMS, Sách Đỏ Việt Nam) kèm câu "Nguồn chung của dự án"; "Ngày kiểm chứng: Đang cập nhật".
22. **Tab "Chưa tìm thấy"** hiện dấu "?" thay vì bóng đen của con vật (bóng đen vẫn lộ hình dạng, coi như lộ ảnh); manh mối chỉ gồm vùng biển, tầng, nơi sống, gợi ý hành vi – **không tên, không ảnh**.
23. **Nút "Báo lỗi nội dung"** chỉ hiện khi `src/data/contact.json` có email hợp lệ; hiện để trống → ẩn. Nhóm cần điền email của **nhóm/giáo viên** (không phải email cá nhân học sinh) rồi nút tự hiện, `mailto:` có tiêu đề chứa mã loài.
24. **Không sửa `species.json`**: chưa cần trường mới nào (manh mối dựng từ trường có sẵn), nên giữ nguyên nội dung khoa học.
25. **Giữ hành vi cũ**: tab vùng, "Cần bảo vệ", bộ lọc, "Biển Đông cần chúng", Esc đóng từng lớp qua `journal.back()` (so sánh → hệ sinh thái → Đọc thêm → thẻ nhanh → Sổ tay).

#### Test

26. E2E dùng khóa lưu thường `lan-sau-save-v1` trong context Playwright mới (không `?test=1`) để dữ liệu cố định; mỗi test có bộ lưu riêng nên không đụng tiến trình thật.

### Luồng D – Tiết học, chiếu chung, PWA

_(gộp từ `docs/luong/QUYET_DINH_D.md`)_

Mỗi dòng: vấn đề → lựa chọn → lý do.

| # | Vấn đề | Lựa chọn | Lý do |
|---|---|---|---|
| D1 | Link có `mode=lesson` nhưng nhiệm vụ sai/thiếu | `parseAppMode` vẫn trả `LessonParams` (id đã làm sạch: chỉ `a–z 0–9 _`, ≤ 40 ký tự); `startLesson` kiểm tra bằng `lessonError()` → màn báo lỗi + nút về màn chính. | Nếu `parseAppMode` trả `normal` thì App hiện thẳng màn tiêu đề, học sinh không biết link hỏng. Đề bài cho phép "kiểm tra ở UI". |
| D2 | Số phút khi link thiếu `minutes` | Mặc định = `minutes` của nhiệm vụ (đọc từ `lesson-tasks.json`, tham số tùy chọn `tasks` của `parseAppMode`), không có thì 15; mọi giá trị kẹp [5, 45], làm tròn; chuỗi không phải số → mặc định. | Đúng đề; `?minutes=1` thành 5 phút. |
| D3 | Mã lớp có dấu / khoảng trắng / ký tự lạ | Bỏ dấu tiếng Việt (Đ → D), viết hoa, khoảng trắng/gạch dưới → `-`, chỉ giữ `A–Z 0–9 -`, gộp gạch liền nhau, bỏ gạch hai đầu, cắt 12 ký tự. Trang tạo tiết học nhắc "Không ghi tên học sinh". | "Lớp 10A1" → `LOP-10A1` vẫn đọc được; 12 ký tự quá ngắn để ghi họ tên; không thể tự nhận biết tên người nên chỉ nhắc. |
| D4 | `khoi_xa_ran_vong` yêu cầu 3 loài nhưng khơi xa Tầng 1 chỉ có **2 loài** (cá bướm chỉ, cá Napoleon) | Đổi mục tiêu thành **2 loài** (giữ nguyên id, vùng, tầng). Có test bảo đảm mọi nhiệm vụ chụp ảnh không đòi nhiều loài hơn số loài của vùng/tầng. | Nhiệm vụ không thể hoàn thành là lỗi. Không thêm loài (không bịa dữ liệu). Luồng E nếu viết "3 loài" cho nhiệm vụ này cần sửa thành 2 (xem yêu cầu tích hợp). |
| D5 | `photo_stars` (2 ảnh ≥ 2★) đếm thế nào | Đếm **loài khác nhau** có ảnh đạt đủ sao; `photo_species` cũng đếm loài khác nhau (ảnh ≥ 1★). | Khuyến khích quan sát nhiều loài thay vì chụp một con nhiều lần; mô tả nhiệm vụ ghi rõ "2 loài khác nhau". |
| D6 | Đồng hồ khi tạm dừng / mở Sổ tay | Chạy theo **thời gian thật** (`Date.now`) từ lúc bấm "Bắt đầu"; tạm dừng không dừng đồng hồ (ghi rõ trên màn giới thiệu). Kiểm tra 4 lần/giây + khi thẻ trình duyệt hiện lại. | Cả lớp hết giờ cùng lúc như giáo viên dự tính. |
| D7 | Vị trí đồng hồ khi lặn | Ô kính nổi bên trái, ngay dưới ô oxy của HUD (đo vị trí `.hud .hud-tl` mỗi lần cập nhật; không có thì sát góc trên trái); chữ số 46 px (34 px trên màn hẹp); còn ≤ 60 giây → đỏ nhấp nháy + toast "Còn 1 phút!". `pointer-events: none` để không chặn điều khiển. | Giữa trên là chỗ toast, bên phải là minimap/công cụ, dưới là joystick/nút cảm ứng. |
| D8 | Hết giờ lúc lượt lặn đang tải (thợ lặn chưa xuất hiện, DiveScene chưa nghe `force:surface`) | Ghi nhớ, đợi `dive:ready` rồi mới gửi `force:surface('timeout')`. Thêm chốt an toàn: 8 giây sau vẫn chưa có `dive:end` → về cảnh nền + hiện tổng kết. | Không để học sinh kẹt dưới nước sau khi hết giờ. |
| D9 | Lỡ tải lại trang giữa tiết | Lưu tạm trạng thái tiết (thời điểm bắt đầu, số ảnh/rác/lần chạm san hô, ảnh đẹp nhất) trong **sessionStorage** của thẻ (khóa `lan-sau-lesson-v1`, gắn với mã lớp + nhiệm vụ + số phút). Còn giờ → "Tiếp tục tiết học (còn mm:ss)"; hết giờ chưa quá 2 giờ → hiện lại tổng kết. "Về màn hình chính" xóa trạng thái và bỏ `?mode=…` khỏi thanh địa chỉ. | Không có dữ liệu định danh, không gửi đi đâu, tự mất khi đóng thẻ; không đụng bộ lưu tiến trình. |
| D10 | Màn hướng dẫn lần đầu (luồng B) trong tiết học | Không gọi `maybeOnboarding` trong tiết học (bấm Bắt đầu là lặn ngay). Hướng dẫn trong lượt lặn đầu có sẵn của DiveScene (miền Trung, Tầng 1) vẫn hiện với học sinh mới. | Đồng hồ tính từ lúc bấm Bắt đầu; màn hướng dẫn 30 giây sẽ ăn vào giờ học và làm các em lệch nhau. |
| D11 | Màn sau mỗi lượt lặn trong tiết | Còn giờ: kết quả lượt + tiến độ + thời gian còn lại + **chỉ một nút "Lặn tiếp"** (vào lại đúng vùng/tầng). Không có nút bản đồ, cửa hàng, nâng cấp, thoát sớm. Hết giờ: tổng kết tiết học. | Đúng đề ("khóa cửa hàng và các vùng không liên quan"). |
| D12 | Ảnh đẹp nhất | Lấy từ sự kiện `'photo'` (có ảnh dataURL), chọn theo số sao rồi điểm chất lượng; ảnh hỏng → hình vẽ của loài. | `DiveSummaryLite` mà App đưa cho `lessonSummary` không có ảnh. |
| D13 | 5 câu trắc nghiệm sau tiết | Dùng lại bộ sinh câu `makeQuiz` (src/systems/Quiz.ts) với các loài đã chụp trong cả tiết; tự vẽ màn câu hỏi bằng class `quiz-*` sẵn có, chữ qua i18n. Không dùng `classroomQuiz`. | `classroomQuiz` có nút "🤿 Lượt lặn mới" (bắt đầu lặn tiếp) – sai khi đã hết giờ; nút của màn mới quay về tổng kết tiết học. Không sửa Classroom.ts. |
| D14 | Câu hỏi chiếu chung | Chỉ dùng loài có hình vẽ thật (`hasRealArt`); 3 đáp án nhiễu ưu tiên cùng vùng, thiếu thì lấy vùng khác; giải thích = `funFact` sẵn có; `reviewed: false` và nhãn "⚙️ Câu sinh tự động". Seed = `hashSeed('projector', ngày, vùng, số câu, lượt)` → cùng ngày cùng bộ (giáo viên chuẩn bị trước được), nút "Bộ câu mới" đổi lượt. | Không bịa nội dung; tái lập được. |
| D15 | Điều khiển chiếu chung | Nút lớn + phím: Space/Enter = hiện đáp án, bấm lần nữa = câu tiếp; ← → chuyển câu; thêm PageUp/PageDown (bút trình chiếu gửi phím này). Bắt phím ở pha capture và chặn lan truyền để phím Space không kích hoạt "ngắm" của game. Có nút "Toàn màn hình" (Fullscreen API, không bắt buộc). Chuyển câu thì ẩn lại đáp án. | Một máy chiếu cho cả lớp, giáo viên đứng xa vẫn điều khiển được. |
| D16 | Mã QR | `qrcode`, mức sửa lỗi M, viền 4 ô, đen trên trắng, PNG 720 px; bấm vào mã hoặc "Phóng to mã QR" → lớp phủ chiếm ~80% chiều cao màn hình (Esc để đóng). Cùng tùy chọn được dùng trong unit test giải mã bằng `jsqr`. | Dễ quét từ cuối lớp khi chiếu; test kiểm tra đúng mã đang hiển thị. |
| D17 | Chọn nhiệm vụ trên trang tạo tiết học | Chọn nhiệm vụ → số phút nhảy về số phút gợi ý của nhiệm vụ (giáo viên chỉnh lại được, ± 5 hoặc gõ số; ra ngoài [5, 45] thì kẹp). Link không kèm `class` nếu bỏ trống mã lớp. | Mặc định hợp lý theo `lesson-tasks.json`. |
| D18 | PWA trong chế độ `?test=1` | Đăng ký service worker bình thường (không bỏ qua). "Để sau" chỉ ẩn dải tới lần mở sau. Lỗi đăng ký → chỉ ghi `console.warn`. | Đề: "?test=1 vẫn chạy bình thường"; bộ lưu kiểm thử không liên quan service worker. |
| D19 | Kiểm tra hết giờ bằng Playwright | `page.clock.install()` + `fastForward('05:02')`. An toàn vì DiveScene kẹp bước thời gian ≤ 0,05 s/khung. | Không cần thêm cửa sau cho test trong mã chơi. |

### Luồng E – Đo lường, trang Nguồn/Các gói, tài liệu giáo viên

_(gộp từ `docs/luong/QUYET_DINH_E.md`)_

Mỗi dòng: vấn đề → lựa chọn → lý do. Ngày 26–27/11/2026.

#### Bài kiểm tra trước/sau (5.8)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Lấy 10 câu bằng cách nào | Script `scripts/prepost/build-prepost.ts` gọi `makeQuiz` (mẫu câu của Chế độ lớp học) **một lần** với seed cố định `20261126` → **đóng băng** vào `src/data/prepost-questions.json` (`Question[]`, `reviewed: false`, giải thích lấy nguyên từ dữ liệu). Không gọi `makeQuiz` lúc chạy game. | Pretest và posttest phải dùng **cùng một bộ câu** suốt đợt thử nghiệm; nếu sinh lúc chạy, sửa `species.json` về sau sẽ đổi câu hỏi và làm hỏng so sánh. File JSON cũng là chỗ giáo viên sửa/duyệt. |
| Ghi đè file câu đã duyệt | Script mặc định chỉ chạy thử; `--write` từ chối ghi nếu file có câu `reviewed: true` (trừ khi thêm `--force`). | Không xóa mất công duyệt của giáo viên. |
| Phân bổ 10 câu | 9 câu gắn loài + 1 câu an toàn. Dạng câu: tên loài qua hình ×2, mức nguy hiểm ×2, IUCN ×2, "Bạn có biết?" ×1, cách tìm ×1, vùng sống ×1, an toàn ×1. Mỗi loài tối đa 1 câu; mỗi vùng 2–3 câu (kết quả: Bắc Bộ 2, miền Trung 3, miền Nam 2, khơi xa 2). | Đủ 7 dạng câu có sẵn, trộn đủ 4 vùng, không chỉ loài học sinh đã gặp. |
| Loài dùng để hỏi | **Bỏ 10 loài `needsVerification: true`**. Câu nguy hiểm chỉ hỏi loài không "An toàn"; câu IUCN chỉ hỏi loài VU/EN/CR. | Không đo kiến thức bằng dữ liệu chưa kiểm chứng; câu nguy hiểm/bảo tồn mang thông điệp giáo dục. |
| Câu "Bạn có biết?" dễ lộ đáp án | Hầu hết câu "Bạn có biết?" nhắc tên loài của chính nó → bỏ câu có **đáp án đúng nhắc tên loài được hỏi**; trong số còn lại chọn câu **ít lựa chọn nhắc tên loài nhất** (vẫn còn 2 lựa chọn nhiễu nhắc tên loài khác – ghi vào cần xác minh). | Chỉ dùng mẫu câu sẵn có (không tự viết đáp án nhiễu mới = không bịa nội dung); để giáo viên sửa. |
| Thứ tự câu/đáp án | `buildTestForm`: seed `hashSeed('prepost','order',mode)` cho thứ tự câu, `hashSeed('prepost','options',mode,id)` cho thứ tự đáp án. Posttest nếu trùng hoán vị của pretest thì xoay vòng 1 bước → **luôn khác**. | Mọi học sinh cùng mode thấy cùng thứ tự (so sánh được giữa các máy); hai bài khác nhau để giảm nhớ vị trí đáp án. |
| Hiện đáp án | Trong lúc làm: **không** báo đúng/sai. Cuối bài: **chỉ hiện điểm + thời gian**, không hiện đáp án (cả pretest lẫn posttest). Đáp án nằm trong `docs/giao-vien/bai-kiem-tra-truoc-sau.md` cho giáo viên. | Đo khách quan; hiện đáp án sau pretest sẽ "dạy trước" đúng 10 câu của posttest; bạn ngồi cạnh nhìn thấy đáp án. |
| Ô "Số thứ tự do giáo viên quy định" | **Bỏ hẳn**. Không có ô nhập nào trên màn bài kiểm tra. | Số thứ tự + danh sách lớp = định danh được học sinh (trẻ vị thành niên). Ghép cặp pretest–posttest đã có sẵn nhờ cùng một máy (cùng bộ lưu). `TestScore` cũng không có trường này. |
| Bỏ trống câu | Cho phép (lựa chọn = -1); có nút "◀ Câu trước" để sửa; nộp khi còn câu trống thì hỏi xác nhận. Thoát giữa chừng hỏi xác nhận, **không lưu** bài dở. | Không ép đoán bừa; tránh mất bài do bấm nhầm. |
| Làm lại | Đã có kết quả → nút "Làm lại bài", bấm thì hiện hộp xác nhận ghi đè ngay trong màn (không dùng `window.confirm`). | Theo yêu cầu; hộp xác nhận trong trang chạy được trên mọi thiết bị. |
| Ảnh câu hỏi | Hiện hình vẽ loài (`artUrl`) cho mọi câu gắn loài khi `hasRealArt(id)`; câu "Đây là loài nào?" chỉ chọn loài có hình riêng. | Giống Chế độ lớp học; câu nhận biết cần hình. |

#### Đo lường + CSV (5.8)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Định dạng CSV để gộp nhiều máy | **Một file / máy**. Dòng 1 = tiêu đề, **dòng 2 = toàn bộ số liệu tổng hợp của máy (1 dòng = 1 máy)**. Sau một dòng trống là các bảng chi tiết (mỗi bảng có dòng tên + dòng tiêu đề): "Bảng: Lượt lặn", "Bảng: Đọc thêm theo loài", "Bảng: Câu trả lời bài kiểm tra". | Gộp bằng Excel dễ nhất: chép dòng 2 của từng file xuống một bảng chung (cùng cột) – mỗi hàng là một máy, có cả điểm trước và sau để so sánh cặp. Dạng "khóa,giá trị" dọc phải chuyển vị (TRANSPOSE) khi gộp, khó hơn cho học sinh. Bảng chi tiết để ai cần phân tích sâu. |
| Phân biệt file các máy | **Không** có mã máy/ID trong file. Hướng dẫn trên màn và trong tài liệu: nhóm tự đặt tên file khi gom (ví dụ `may-01.csv`), không đặt theo tên học sinh. | Không thu dữ liệu định danh. |
| Tiêu đề cột | Tiếng Việt có dấu, **cố định trong mã** (`CSV_SUMMARY_HEADER`…), không đi qua i18n; có cột "Phiên bản bảng" (= 1). | Đây là định dạng file, không phải chữ giao diện: đổi ngôn ngữ giao diện không được làm lệch cột khi gộp file của nhiều máy. |
| Số và ngày | Mọi số là **số nguyên** (giây, điểm); ngày dạng `YYYY-MM-DD`, thời điểm làm bài `YYYY-MM-DD HH:MM` theo giờ máy; danh sách ngày nối bằng `; `. Vùng biển ghi mã (`mien_trung`…). | Excel tiếng Việt dùng dấu phẩy thập phân → số lẻ "12.5" dễ bị đọc sai; ISO ngày Excel nhận đúng ở mọi vùng. |
| Đúng/sai từng câu | `metricsCsvRows(save, totalSpecies, bank?)` – thêm tham số **tùy chọn** `bank`; có thì điền cột "Đúng (1/0)" bằng cách dựng lại bộ câu của mode đó (`answerCorrectness`). | Phân tích từng câu (câu nào tiến bộ). Tham số tùy chọn nên không phá chữ ký cũ. |
| CSV injection | Ô chữ bắt đầu bằng `= + - @` **và cả Tab, CR**, hoặc các ký tự đó sau khoảng trắng đầu → thêm `'`. Số âm thuần (`-3`, `-2.5`) giữ nguyên. Bọc `"…"` khi có `,` `;` `"` Tab CR LF hoặc khoảng trắng đầu/cuối. Cuối file có CRLF. | Theo khuyến nghị OWASP; bọc cả `;` để file vẫn đúng khi Excel dùng `;` làm dấu phân cách. |
| `recordDive` | Cũng ghi ngày lặn vào `days` (gọi `recordPlayDay`). `photos` = số ảnh **có sinh vật** (bỏ ảnh chụp trượt), giống màn tổng kết của Chế độ lớp học. `seconds` làm tròn. | Máy mở qua nửa đêm vẫn tính đúng ngày chơi. |
| `firstDay` | Ngày sớm nhất từng thấy (kể cả khi đồng hồ máy bị lùi). | Ổn định, không phụ thuộc thứ tự gọi. |
| Tải file | `Blob([csv], {type:'text/csv;charset=utf-8'})` + thẻ `<a download>`; tên `lan-sau-thu-nghiem-YYYYMMDD.csv`. Không mạng. | Đúng yêu cầu; không gửi dữ liệu đi đâu. |
| Chế độ kiểm thử | Màn xuất dữ liệu hiện cảnh báo khi `?test=1` (số liệu là của bộ lưu kiểm thử). | Tránh nhóm gom nhầm dữ liệu kiểm thử. |
| Link bài kiểm tra | Màn xuất dữ liệu hiện link `?mode=pretest` / `?mode=posttest` dựng từ địa chỉ hiện tại. | Giáo viên không phải nhớ tham số. |

#### Trang Nguồn và thẩm định (5.6)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Định dạng `src/data/reviewers.json` | `{ "global": null, "species": {} }`; mỗi mục là chuỗi tên hoặc `{ "name", "role"?, "date"? }`. Loài riêng ưu tiên hơn `global`. Rỗng/sai kiểu → **"Đang chờ thẩm định"** (`t('common.pendingReview')`). | Không bịa tên người thẩm định; nhóm điền khi người thẩm định thật đồng ý. |
| Nguồn từng loài | `sources` riêng nếu có (liên kết chỉ nhận http/https), không thì `PROJECT_SOURCES` kèm nhãn "nguồn chung" (liệt kê tên, liên kết đầy đủ ở mục "Nguồn chung của dự án" phía trên). Ngày cập nhật = `lastVerified` hoặc "Chưa thẩm định". | Đúng yêu cầu; tránh lặp 4 liên kết × 46 loài. |
| Hiển thị | Thẻ theo từng vùng (không dùng bảng rộng) → không cuộn ngang trên 390 px. | Điện thoại. |

#### Trang Các gói (5.7)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Nội dung gói | Mỗi tính năng gắn trạng thái `available` / `planned` trong `src/ui/pages/model.ts`; `planned` hiện "🕒 Dự kiến". "available" gồm cả tính năng giai đoạn 1 của các luồng khác (nhiệm vụ/huy hiệu/cửa hàng/sao lưu – A; tiết học/chiếu chung/offline – D). | Trang mô tả bản game sau khi gộp giai đoạn 1; agent chính kiểm lại khi tích hợp (YEU_CAU_TICH_HOP_E). |
| Giá, liên hệ | Không ghi giá. "Miễn phí trong giai đoạn thí điểm – liên hệ để hợp tác." + "Liên hệ nhóm dự án qua giáo viên hướng dẫn hoặc trang giới thiệu dự án." – không ghi email, không ghi URL. | Không bịa giá/email; repo không có email nhóm. |

#### Tài liệu giáo viên (5.6)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Ô họ tên trên phiếu học tập | Phiếu **giấy** có dòng "Họ tên / Lớp / Nhóm" (giấy của lớp để giáo viên thu bài); ghi rõ game không hỏi, không lưu tên. | Phiếu giấy do giáo viên quản lý như mọi bài làm trên lớp; game vẫn không thu dữ liệu định danh. |
| Nội dung giáo án | Chỉ trích/diễn đạt lại nội dung có trong `species.json`, `ecosystems.json`, mô tả vùng, câu gợi ý trong game; chỗ cần kiến thức ngoài game ghi *(GV điền)*. Không ghi số bài/tên bài SGK; "Tên bài (GV điền)", "Yêu cầu cần đạt (GV điền)" để trống. | Không bịa kiến thức, không bịa chương trình. |
| Đáp án bài kiểm tra | `docs/giao-vien/bai-kiem-tra-truoc-sau.md` sinh từ JSON (`build-prepost --doc`), có test kiểm tra khớp. | Giáo viên duyệt câu ở dạng dễ đọc; không lệch với dữ liệu. |
| Kiểm tra tự động | `scripts/prepost/doc.test.ts`: đủ file, dòng đầu đúng "BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT", không có "Bài/tiết + số" (trừ "tiết 45 phút"), không "SGK/sách giáo khoa", không email; giáo án đủ 4 hoạt động. | TCHT 5.6. |

#### Kiểm thử e2e

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Lớp "đang tải" che màn hình | `open()` chờ `.loading` xuất hiện (tối đa 5 s) rồi chờ nó biến mất. | Lớp này (z-index 70) chặn cú bấm. |
| So sánh thứ tự pretest/posttest | Tách 2 test; mỗi test so thứ tự hiện trên màn với `buildTestForm(bank, mode)`; posttest khác pretest. Thời gian chờ 240 s/test. | Lần chạy đầu, bản gộp chung (2 bài + làm lại) trên mobile vượt 120 s. |
| Cú bấm "chờ ổn định" treo ở màn bài kiểm tra | Không dùng `force`. Sửa gốc trong `pages.css`: màn bài kiểm tra bỏ `backdrop-filter` (nền đặc như `.seaneeds`) và ẩn canvas Phaser (`body:has(.pp-screen) #game { visibility: hidden }`) khi màn che kín đang mở; e2e kiểm canvas ẩn lúc làm bài, hiện lại khi về màn tiêu đề. | Đo trên máy thử (nhiều trình duyệt chạy song song): 1–38 khung hình/giây khi canvas hiện (có câu chỉ 1 khung/giây → Playwright chờ "ổn định" quá 4 phút), 66–123 khi ẩn. Máy yếu của trường cũng được lợi. Không đụng file của agent chính; cách tổng quát cho mọi màn che kín vẫn là đề xuất ở YEU_CAU_TICH_HOP_E mục 5. |

<!-- END CAC_LUONG -->
