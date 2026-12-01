# Quyết định kỹ thuật (giai đoạn 1 và 2)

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
| Lấy 10 câu bằng cách nào | Script `scripts/prepost/build-prepost.ts` gọi `makeQuiz` (mẫu câu của Chế độ lớp học) **một lần** với seed cố định `20261126` → **đóng băng** vào `src/themes/bien-viet/prepost-questions.json` (`Question[]`, `reviewed: false`, giải thích lấy nguyên từ dữ liệu). Không gọi `makeQuiz` lúc chạy game. | Pretest và posttest phải dùng **cùng một bộ câu** suốt đợt thử nghiệm; nếu sinh lúc chạy, sửa `species.json` về sau sẽ đổi câu hỏi và làm hỏng so sánh. File JSON cũng là chỗ giáo viên sửa/duyệt. |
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
| Định dạng `src/themes/bien-viet/reviewers.json` | `{ "global": null, "species": {} }`; mỗi mục là chuỗi tên hoặc `{ "name", "role"?, "date"? }`. Loài riêng ưu tiên hơn `global`. Rỗng/sai kiểu → **"Đang chờ thẩm định"** (`t('common.pendingReview')`). | Không bịa tên người thẩm định; nhóm điền khi người thẩm định thật đồng ý. |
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

## Giai đoạn 2 – chung (agent chính)

### Hạn mức miễn phí của Firebase (gói Spark) – tra tài liệu chính thức ngày 27/11/2026

Nguồn: [firebase.google.com/pricing](https://firebase.google.com/pricing), [Firestore – Quotas and limits](https://firebase.google.com/docs/firestore/quotas), [Authentication – Limits](https://firebase.google.com/docs/auth/limits). Các trang không ghi ngày cập nhật. Firebase ghi rõ hạn mức "có thể thay đổi không báo trước" → kiểm tra lại trước khi dùng thật.

| Mục | Hạn mức Spark (miễn phí) | Ý nghĩa với game |
|---|---|---|
| Firestore – đọc tài liệu | 50.000 lượt/ngày | Một lớp 40 em: vào lớp, xem tiến độ, làm bài ≈ vài trăm lượt đọc/tiết. Giáo viên mở trang kết quả: mỗi học sinh/kết quả là 1 lượt đọc. Dư cho hàng chục lớp/ngày. |
| Firestore – ghi tài liệu | 20.000 lượt/ngày | Mỗi lần đồng bộ sau lượt lặn là 1 lần ghi theo lô (2–3 tài liệu). 40 em × 10 lượt ≈ 1.200 ghi/lớp/ngày. |
| Firestore – xóa tài liệu | 20.000 lượt/ngày | Xóa một lớp = số học sinh + kết quả + đề + 3. |
| Dung lượng lưu | 1 GiB tổng | Tài liệu nhỏ (vài trăm byte). Không lưu ảnh lên máy chủ. |
| Dữ liệu ra (egress) | 10 GiB/tháng | Đủ dư. |
| Số cơ sở dữ liệu miễn phí | đúng 1 cơ sở dữ liệu/dự án | Dùng cơ sở dữ liệu `(default)`. |
| Thời điểm làm mới hạn mức | khoảng nửa đêm giờ Thái Bình Dương (≈ 14–15 giờ chiều giờ Việt Nam) | Hết hạn mức giữa buổi học → máy chủ từ chối tới lúc làm mới; game vẫn chơi một mình được. |
| Giới hạn tài liệu | tối đa 1 MiB/tài liệu; tối đa 20 cấp lồng; tối đa 500 phép biến đổi trường/lần ghi | Đề tối đa 40 câu, kết quả tối đa 40 câu trả lời → vài KB. |
| Security Rules | tối đa 10 lệnh `get()`/`exists()`/`getAfter()` cho mỗi yêu cầu một tài liệu, 20 cho ghi theo lô | Luật kiểm tra "là thành viên lớp" bằng `exists()` – trong giới hạn. |
| Chỉ mục (không bật thanh toán) | 200 chỉ mục ghép, 200 cấu hình trường đơn | Chỉ cần vài chỉ mục. |
| Tính năng phải trả phí (không dùng) | xóa theo TTL, PITR, sao lưu/khôi phục, nhân bản | Không dùng. Xóa lớp do giáo viên bấm, chạy ở trình duyệt. |
| Authentication – người dùng hoạt động | trang Limits ghi "Tier 1: 3000 Daily Active Users/ngày" cho Firebase Authentication with Identity Platform trên Spark; trang Pricing ghi "50K MAUs" (mục "With Identity Platform") | Không bật Identity Platform. Hai trang không tách riêng giới hạn cho đăng nhập ẩn danh/Google → **CAN_XAC_MINH** khi tạo dự án thật. Vài lớp học dùng cùng lúc vẫn rất xa mức này. |
| Authentication – tạo tài khoản mới | 100 tài khoản/giờ cho mỗi địa chỉ IP (xin tăng tạm thời được trong Firebase console) | **Quan trọng:** cả lớp dùng chung một mạng Wi-Fi trường = một IP. Mỗi học sinh tạo 1 tài khoản ẩn danh lần đầu → tối đa 100 em mới/giờ/IP. Đủ cho 2 lớp/giờ; trường đông nên xin tăng trước buổi dùng thử (ghi trong `docs/HUONG_DAN_KY_THUAT.md`). Trang không nói rõ giới hạn này có tính tài khoản ẩn danh không → coi như có. |
| Authentication – tài khoản ẩn danh | tối đa 100 triệu | Không lo. Các trang trên **không nói** tài khoản ẩn danh có tự xóa hay không → không dựa vào việc tự xóa (CAN_XAC_MINH). |
| Cloud Functions | "Not applicable" ở cột Spark (chỉ có ở gói Blaze trả theo dùng) | **Không dùng** Cloud Functions (đúng mục 6.2): mọi kiểm tra nằm trong Security Rules, mọi thao tác chạy ở trình duyệt. |

### Quyết định

| Ngày | Vấn đề | Lựa chọn | Lý do |
|---|---|---|---|
| 27/11/2026 | Thư viện Firebase | `firebase` 13.4.0 (SDK modular), chỉ dùng `firebase/app`, `firebase/auth`, `firebase/firestore`. Tải lười (import động trong `src/services/index.ts`) → người chỉ chơi một mình không tải SDK. Dev: `firebase-tools` 15.37.0 (emulator), `@firebase/rules-unit-testing` 6.0.0. | Đúng mục 6.2 (Spark, không Cloud Functions); không tăng thời gian tải game cho người không dùng lớp học. |
| 27/11/2026 | Chưa có dự án Firebase thật | `src/services/config.ts`: `FIREBASE_CONFIG = null` → các trang lớp học báo "Chưa kết nối máy chủ lớp học", phần chơi một mình không đổi. Phát triển + kiểm thử bằng **Emulator Suite** với dự án `demo-lan-sau` (tiền tố `demo-` = không chạm tới Firebase thật, không cần khóa). Build có `VITE_FIREBASE_EMULATOR=1` mới nối emulator; bản deploy không bao giờ có cờ này. | Mục 6.2 + điểm dừng 2: người dùng tự tạo dự án; trong lúc chờ chỉ dùng emulator. |
| 27/11/2026 | Java cho emulator | Microsoft OpenJDK 21 (cài qua winget, người dùng đồng ý). `scripts/firebase/emu.mjs` tự tìm JDK và chạy `firebase emulators:exec` → `npm run test:rules`, `npm run emu`. | Firestore Emulator cần Java ≥ 11; không phải sửa PATH của Windows. |
| 27/11/2026 | Giáo viên và học sinh trên cùng một máy | Hai danh tính tách riêng (bản Firebase: hai app Firebase tên khác nhau, mỗi app một phiên đăng nhập). Giáo viên đăng nhập Google không làm mất uid ẩn danh của học sinh. | Giáo viên hay thử game trên máy của mình; mất uid ẩn danh = mất liên kết lớp. |
| 27/11/2026 | Đổi máy / xóa dữ liệu trình duyệt | Tiến trình chơi vẫn chuyển bằng **mã sao lưu** (5.1). Dữ liệu lớp: học sinh **nhập lại mã lớp + biệt danh** → tạo bản ghi học sinh MỚI (uid ẩn danh mới), không mật khẩu, không gộp bản ghi cũ. `classLink.uid` khác uid hiện tại → trang "Lớp của em" mời vào lại lớp. Bản ghi cũ ở lại cho tới khi giáo viên xóa lớp. | Đúng mục 6.2; không thu thông tin để nhận ra "cùng một em" trên hai máy. |
| 27/11/2026 | Bảng xếp hạng giữa các lớp | Lớp chỉ hiện trên bảng xếp hạng khi giáo viên **bật** ("Hiện lớp trên bảng xếp hạng"), mặc định **tắt**. Bảng chỉ có tên lớp + tổng Điểm Xanh (`publicClasses/{id}`). Không có bảng xếp hạng cá nhân công khai. | Phương án an toàn nhất cho trẻ vị thành niên; tên lớp do người lớn đặt. Nhắc giáo viên không ghi tên người vào tên lớp. |
| 27/11/2026 | Mục tiêu chung của lớp | Hai loại: số rác (`trash`) hoặc Điểm Xanh (`green`). Lớp có thêm trường `trashTotal` (ngoài `greenPointsTotal` của mô hình gốc) để làm được ví dụ "1.000 rác". | Mục 6.3 lấy ví dụ "1.000 rác". |
| 27/11/2026 | Cộng điểm cho lớp | Chỉ điểm kiếm được **sau khi vào lớp** mới tính (`classLink.syncedGreen/syncedTrash`). Mỗi lần đồng bộ tăng tối đa 300 Điểm Xanh và 60 rác (`MAX_GREEN_PER_SYNC`, `MAX_TRASH_PER_SYNC`); phần dư gửi ở lần sau. Rules kiểm tra mức chênh, chỉ cho tăng. | Mục 6.2 "chỉ tăng, mỗi lần tối đa một mức hợp lý". Một lượt lặn thường kiếm < 100 Điểm Xanh. |
| 27/11/2026 | "Loài ít người tìm thấy nhất" | Bản ghi học sinh có thêm `found` (danh sách id loài đã ghi nhận, tối đa 200). | Mô hình gốc chỉ có `speciesCount` → không tính được thống kê theo loài của mục 6.6. Id loài không phải thông tin cá nhân. |
| 27/11/2026 | Chấm điểm | Điểm chấm ở trình duyệt học sinh rồi ghi vào `results`; học sinh trong lớp đọc được đề (kể cả đáp án của câu tự soạn). | Không có Cloud Functions để chấm phía máy chủ. Chấp nhận được với bài luyện tập ở trường; ghi vào rủi ro của báo cáo. |
| 27/11/2026 | Chấm câu `true_false_4` | Chấm từng mệnh đề theo thang của đề thi tốt nghiệp THPT từ 2025: đúng 1 ý = 0,1; 2 ý = 0,25; 3 ý = 0,5; 4 ý = 1 điểm (hằng số trong mã, có test). Mọi câu khác: đúng = 1 điểm. | Giáo viên quen thang này; "chấm từng mệnh đề" (mục 6.5). |
| 27/11/2026 | Loài bí ẩn (6.4) | Chọn trong 46 loài CÓ SẴN mà học sinh chưa ghi nhận, ưu tiên loài hiếm của vùng tiết học và vùng/tầng học sinh đã mở ở chế độ thường (`src/core/mystery.ts`); tối đa 3 loài đang chờ. Chỉ xuất hiện khi chơi thường. | Không bịa loài mới (nguyên tắc 3). |
| 27/11/2026 | Dữ liệu lưu | `SaveData` lên **v3**: thêm `stats.visitedTiers`, `classLink`, `mystery`. Bản v2 (giai đoạn 1 đang chạy) và mã sao lưu `LSBV2…` đọc được, có test. | Nguyên tắc 2: không mất tiến trình. |
| 27/11/2026 | Thời gian trong dữ liệu lớp | Lưu số mili giây do trình duyệt ghi (`Date.now()`), không dùng Firestore Timestamp. | Bản giả và bản thật giống nhau; rules kiểm tra kiểu số. |
| 27/11/2026 | Bản giả cho kiểm thử | `src/services/memory.ts` kiểm tra quyền giống rules; chỉ bật khi `?test=1&backend=fake` (dữ liệu ở localStorage của trình duyệt kiểm thử). | Các luồng giao diện làm song song khi backend thật chưa xong; người chơi thật không bao giờ dùng. |
| 27/11/2026 | Màn tiêu đề | Thêm 3 nút: "🧑‍🎓 Lớp của em", "👩‍🏫 Trang giáo viên", "🔒 Quyền riêng tư". Giữ nguyên các nút cũ (tài liệu giáo viên giai đoạn 1 nhắc tới chúng). | Không phá hướng dẫn đã in; thêm ít nút nhất. |

<!-- BEGIN CAC_LUONG_GD2 -->

### Luồng F – Thử thách khi lặn

_(gộp từ `docs/luong/QUYET_DINH_F.md`)_

Người dùng vắng mặt nên luồng F tự quyết các điểm dưới đây. Mỗi mục: vấn đề → lựa chọn → lý do. Mọi số là **số cân bằng trò chơi** (giây, px, px/s), nằm trong `src/config.ts`, không phải dữ kiện khoa học.

#### Khảo sát ban đầu (đã có gì từ giai đoạn 1)

| Phần | Đã có ở giai đoạn 1 | Còn thiếu (luồng F làm) |
|---|---|---|
| Oxy | giảm theo thời gian, ×2,2 khi tăng tốc, theo tầng, cấp bình; hết oxy → `endDive('oxygen')` | bơi nhanh (không tăng tốc) chưa tốn thêm; logic nằm trong DiveScene, chưa có test; tổng kết chụp lại lúc `endDive` nên ảnh chụp ngay trước khi nổi có thể thiếu điểm/loài mới |
| Loài nhút nhát | thanh "độ hoảng" tăng dần cho mọi loài, `shy` ×1,5 | chưa có luật "ngưỡng tốc độ + bán kính R" rõ ràng, chưa có hằng số, chưa có test |
| San hô | trừ 3 Điểm Xanh, chờ 2,5 giây **theo từng khóm** | lướt qua nhiều khóm liền nhau bị trừ dồn dập; phần ghi vào lượt (`session.green`) có thể âm hơn số thật bị trừ; chưa có test |
| Tầng 3 | tối (`dark` 0,86), chùm đèn theo cấp đèn | vòng sáng quanh thân cố định 170/250 px, không theo cấp đèn |
| Dòng chảy | không có | làm mới |
| Seed | `diveSeed(...)` + luồng con `hashSeed(seed,'species'|'creatures'|'trash')` | logic nằm trong DiveScene, chưa có test "cùng seed → cùng vị trí" |
| Lặn nhanh, loài bí ẩn | khung rỗng | làm mới |

#### 1. Tách logic thành hàm thuần `src/core/dive/`
- **Lựa chọn:** 8 module (`oxygen`, `shy`, `coral`, `current`, `spawn`, `explored`, `light`, `mystery`), mỗi module một file test. Hàm nhận cấu hình làm tham số; DiveScene/Behavior truyền `CONFIG.*` vào. Test dùng chính `CONFIG` để kiểm hằng số thật.
- **Lý do:** đúng nguyên tắc "logic tách khỏi Phaser"; đổi số cân bằng ở một chỗ, test vẫn kiểm đúng số đang dùng.

#### 2. Oxy
- **Lựa chọn:**
  - Tốc độ tiêu (giây oxy / giây chơi) = hệ số tầng × (tăng tốc ? `sprintMul`×(1 − 0,12×cấp chân vịt), không dưới 1 : 1 + `fastSwimExtra`×mức nhanh).
  - "Mức nhanh" tăng tuyến tính từ 0 ở `diver.calmSpeed` (70 px/s) tới 1 ở `diver.maxSpeed` (205 px/s); `fastSwimExtra` = 0,35.
  - Dung tích = `baseSeconds` + cấp bình × `perTankLevel` + giây từ thiết bị Điểm Xanh (giữ nguyên số của giai đoạn 1).
  - Chạm sinh vật nguy hiểm vẫn không bao giờ làm oxy về 0 (giữ như cũ, tối thiểu 0,001).
- **Lý do:** đề yêu cầu "nhanh hơn khi bơi nhanh"; bơi chậm để quan sát được thưởng bằng thời gian lặn dài hơn, khớp thông điệp "bơi chậm".

#### 3. Hết oxy: không "chết", giữ ảnh và rác
- **Lựa chọn:** hết oxy → `endDive('oxygen')` như cũ (thợ lặn nổi lên, màn tổng kết ghi "Hết oxy – bạn đã tự động nổi lên an toàn…"). Bản tổng kết giờ được dựng bằng `finishDive(session, reason)` **lúc phát `dive:end`** (sau 1,45 giây), không phải lúc bắt đầu nổi.
- **Lý do:** ảnh được chấm và lưu trong callback chụp màn hình (khung hình kế tiếp). Trước đây tổng kết sao chép `research` ngay lúc `endDive` nên điểm của ảnh chụp sát lúc hết oxy bị thiếu. Ảnh, loài mới và rác đều đã được ghi vào bộ lưu ngay khi xảy ra nên tiến trình không bao giờ mất.

#### 4. Loài nhút nhát: luật ngưỡng + bán kính
- **Lựa chọn:** `CONFIG.shy = { radius: 320, fleeSpeed: 160 }`.
  - "Tốc độ lại gần" = thành phần vận tốc **bơi** của thợ lặn hướng về sinh vật (bơi ngang qua, bơi ra xa → ≤ 0).
  - Trong bán kính R và tốc độ lại gần > 160 px/s → bỏ chạy ngay. Ngược lại không chạy, kể cả khi ở sát bên.
  - Độ "lo lắng" 0..1 (tăng từ `calmSpeed` tới ngưỡng, tối đa 0,9 trên thanh hoảng) chỉ để hiện thanh hoảng và cho điều kiện ảnh 3★ "calm"; tự nó không làm bỏ chạy.
  - Bỏ hai luật cũ cho riêng loài `shy` (hoảng khi ở gần < 70 px, hoảng vì đèn ở tầng > 1) vì trái với "lại gần chậm thì không chạy". Mọi loài `shy` hiện ở Tầng 1 nên luật đèn vốn không áp dụng. Các hành vi khác giữ nguyên.
- **Vì sao 160:** bơi thường tối đa 205 px/s (> ngưỡng → lao tới là cá chạy); vừa ngắm vừa bơi tốc độ ×0,55, kể cả chân vịt cấp 2 và thiết bị "tập bơi" cấp 2 chỉ ≈ 154 px/s (< ngưỡng). Người chơi bàn phím (không có cần analog) vẫn có cách lại gần chậm: giữ ngắm. Có test kiểm bất đẳng thức này.
- **Không tính phần trôi theo dòng chảy** vào tốc độ lại gần (sinh vật cũng trôi theo dòng).

#### 5. San hô: thời gian chờ chung
- **Lựa chọn:** `CONFIG.coral.cooldownSec = 3`, tính **chung cho mọi khóm** (trước đây 2,5 giây theo từng khóm). Thời gian theo giờ trong game (`elapsed`), nên lúc tạm dừng không trôi.
  - Lần chạm được tính: trừ `|green.coralHit|` = 3 Điểm Xanh nhưng không để tổng xuống dưới 0; đếm `coralHits`; hiện lời nhắc `controls.coral.hit`; nảy ra như cũ.
  - Hết Điểm Xanh: vẫn đếm va chạm và hiện lời nhắc (không kèm số điểm).
  - Trong thời gian chờ: không trừ, không đếm, không nảy (giống giai đoạn 1 trong lúc khóm đang chờ).
  - `session.green` ghi **phần thật sự bị trừ** (hàm `applyGreen`) – áp dụng cho mọi lần cộng/trừ Điểm Xanh, kể cả "làm loài hiếm hoảng sợ".
- **Lý do:** đề yêu cầu "thời gian chờ giữa hai lần trừ"; tính chung thì cọ dọc một rạn dày không bị trừ dồn dập; màn tổng kết không hiện số âm lớn hơn số thật.

#### 6. Vùng dòng chảy
- **Có trong mọi tầng:** Tầng 1: 2 vùng, Tầng 2: 3 vùng, Tầng 3: 2 vùng (`CONFIG.current.perTier`). Lý do: thử thách đều ở mọi nơi; Tầng 2 rộng nhất về chiều cao nên nhiều hơn.
- **Hình dạng:** ellipse ở giữa nước, bán trục 380–620 × 130–200 px, mép dưới cách đáy ≥ 180 px (ít đẩy vào san hô), không đặt trong 650 px + bán trục quanh điểm xuất phát (x = 700), không chồng nhau. Hướng gần như nằm ngang (nghiêng tối đa ±0,25 rad), sang trái hoặc phải.
- **Lực đẩy:** 55–95 px/s ở tâm, giảm mượt (smoothstep) ra mép. Cộng thẳng vào **vị trí** (không cộng vào vận tốc bơi) → không bị giới hạn tốc độ bơi "nuốt" mất, đứng yên thì trôi rõ, bơi ngược dòng chậm hơn, nhưng luôn bơi ngược được (sức đẩy < 205 px/s). Không làm tốn thêm oxy, không làm loài nhút nhát hoảng.
- **Nhìn thấy được:** vệt nước sáng (texture `streak`, hòa trộn ADD) chạy theo hướng dòng: 26 vệt/vùng ở chất lượng Cao, 14 ở Thấp; chỉ cập nhật vùng gần camera. Tầng 3 dùng màu xanh lam sáng ít đỏ để còn thấy qua bóng tối của shader. Lần đầu trôi vào mỗi vùng: lời nhắc `controls.current.enter`.
- **Không áp dụng cho sinh vật và rác**, không có ở nền màn tiêu đề. Lý do: đơn giản, không đổi hành vi đã cân bằng ở giai đoạn 1.
- Đây là **cơ chế trò chơi**, không mô phỏng hải lưu thật; chữ hiển thị không nêu dữ kiện khoa học nào.

#### 7. Seed: vị trí sinh vật + rác (+ dòng chảy)
- **Lựa chọn:** `pickSpawns` / `placeCreatures` / `placeTrash` / `planCurrents` nhận `seed` của lượt và tự tách luồng con `hashSeed(seed, 'species' | 'creatures' | 'trash' | 'currents')`, dùng `mulberry32` của `src/core/rng.ts` (thay cho `rng` xorshift của `art/style-bible.ts`).
- **Hệ quả:** cùng một seed cho bố cục khác với bản giai đoạn 1 (chỉ đổi bộ sinh số), nhưng vẫn "cả lớp cùng ngày, cùng lượt thứ n thấy cùng một biển" khi dùng cùng phiên bản. Địa hình (`World`) giữ nguyên bộ sinh số cũ nên đáy biển không đổi.
- Sau khi sinh ra, sinh vật bơi theo AI dùng `Math.random` (không theo seed) – đề chỉ yêu cầu vị trí.

#### 8. Tầng 3: vòng sáng theo cấp đèn
- **Lựa chọn:** `lampLight()` – bán kính vòng sáng quanh thân = 170 px (thợ lặn) / 250 px (tàu lặn) × (1 + 0,3 × cấp đèn) × hệ số pin đèn; tầm và nón chùm đèn giữ số cũ. Độ tối Tầng 3 (`dark` 0,86) giữ nguyên.
- **Lý do:** đề yêu cầu "tầm nhìn là vòng sáng bán kính theo cấp đèn"; trước đây chỉ chùm đèn theo cấp, vòng sáng cố định. Tầng 3 vốn cần đèn cấp 1 (`tierLock`), chỉ tiết học mới vào được Tầng 3 với đèn cấp 0 – khi đó vòng sáng nhỏ hơn.

#### 9. Lặn nhanh
- **Ghi `stats.visitedTiers`** ngay đầu mỗi lượt lặn (`mode === 'dive'`), mọi chế độ (thường, tiết học, bài về nhà, Chế độ lớp học), chỉ ghi khi chưa có.
- **`quickDiveMenu(ctx)`:** một hàng dưới menu màn tiêu đề: "⚡ Lặn nhanh" + theo từng vùng: tên ngắn + nút "T1", "T2"… (≥ 48×48 px). Tầng = `exploredTiers(visitedTiers, loài đã ghi nhận, REGIONS)`.
- **Tôn trọng khóa:** tầng đang bị `regionLock`/`tierLock` **không hiện nút** (thay vì hiện nút mờ) để hàng luôn gọn; còn lại không tầng nào → `null`. Ví dụ: tiết học từng đưa học sinh xuống vùng chưa mở → vùng đó không có nút cho tới khi mở khóa.
- Màn hẹp (≤ 600 px): hàng không xuống dòng, cuộn ngang trong hàng (không làm trang tràn ngang, không làm màn tiêu đề cao thêm quá ~56 px).
- Bấm nút → `maybeOnboarding(ctx)` (thường bỏ qua ngay) → `ctx.dive(vùng, tầng)`.

#### 10. Loài bí ẩn trong lượt lặn
- **Lựa chọn:** chỉ chế độ thường: `diveModeOf({ lesson: isLessonActive(), homework: isHomeworkActive() })` → `activeMystery(...)`. Loài được thêm vào danh sách chọn loài nếu chưa có (không phụ thuộc tỉ lệ hiếm/huyền thoại, không lọc ngày/đêm – mọi loài hiện đều chưa xác minh `activeTime` nên vốn luôn có mặt), vị trí theo seed như loài khác.
- **Dấu hiệu nhẹ:** chấm vàng "?" lấp lánh (CSS, tắt hiệu ứng khi `prefers-reduced-motion`) trên đầu loài đó cho tới khi chụp được; dùng loại marker `'new'` đã có trong `HudState` nên không phải sửa `bus.ts`. Đầu lượt có lời nhắc "Có một loài bí ẩn ở quanh đây…" (không lộ tên).
- **Chụp được (≥ 1★)** → lời chúc `controls.mystery.found` (lúc này mới hiện tên – thẻ ghi nhận cũng hiện tên). Không ghi `foundAt` (luồng I làm ở `onDiveEnd`).
- **"Chế độ lớp học" cũ** (cờ riêng `classMode` trong App.ts): đã thêm `DiveParams.classroom` + `Flow.dive(region, tier, { classroom })`, cảnh lặn coi như tiết học. App.ts chưa truyền cờ này (không thuộc luồng F) → cho tới khi tích hợp, loài bí ẩn vẫn có thể xuất hiện ở chế độ đó. Yêu cầu tích hợp số 2.

#### 11. Chữ hiển thị
- Chữ mới: `controls.coral.hit`, `controls.current.enter`, `controls.mystery.{hint,found,marker}`, `controls.quickdive.{title,hint,tier,aria}`. Bỏ `controls.dive.coral` (không còn ai dùng). Lời nhắc san hô dùng lại câu đã có trong repo ("San hô cần hàng chục năm để phục hồi").

#### 12. E2E
- `tests/e2e/dive.spec.ts`: 4 bài, mỗi bài tải tối đa một lượt lặn (tải cảnh lặn là phần chậm nhất).
  1. Một lượt Miền Trung T1: ghi `visitedTiers` → giữ thợ lặn trong một khóm san hô (xa sinh vật nguy hiểm, không sát đá) cho tới lần trừ thứ hai, kiểm tra lần 1 trừ đúng 3, lần 2 cách lần 1 ≥ 3 giây giờ trong game → chụp ảnh → nhặt rác → đặt oxy ≈ 0 → tổng kết "Hết oxy", đủ ảnh, đủ rác, bộ lưu còn loài + `stats.dives` tăng.
  2. Lặn nhanh: bộ lưu có `visitedTiers` + một loài + một loài bí ẩn; chỉ hiện các tầng không khóa; bấm → lặn thẳng; loài bí ẩn có mặt + dấu "?".
  3. Mở hết 9 tầng: hàng dài hơn màn hình dọc vẫn nằm gọn trong khung, menu không bị đẩy tràn ra ngoài, nút cuối tới được bằng cách cuộn ngang trong hàng.
  4. Chưa khám phá gì → không có hàng Lặn nhanh.
- Điều khiển thợ lặn trong test bằng cách đặt toạ độ qua `window.__game` (không lái bằng phím) để test ổn định; phần chạm/joystick đã có `controls.spec.ts` kiểm.

#### 13. Kiểu xuống dòng
- Giữ nguyên kiểu xuống dòng của từng file (DiveScene/Behavior/Hud dùng CRLF, các file khác LF) để khi gộp không bị diff cả file.

#### 14. Bố cục màn tiêu đề khi hàng Lặn nhanh dài
- **Lỗi tìm thấy khi chụp ảnh kiểm tra:** khi đã khám phá nhiều tầng, chiều rộng tự nhiên của hàng Lặn nhanh làm `.title-wrap` rộng hơn 390 px. Kết quả là cả menu bị đẩy tràn ra mép phải trên điện thoại. Bài e2e số 2 không bắt được vì chỉ có 2 nút.
- **Cách sửa (chỉ trong CSS luồng F):** `.quickdive { width: 0; min-width: 100% }`. Hàng góp chiều rộng 0 vào khung cha, rồi giãn bằng khung cha; danh sách bên trong tự cuộn ngang. Chọn cách này thay vì `contain: inline-size` vì chạy được cả trên Safari cũ (máy tính bảng trường học).
- Desktop: các nội dung căn giữa hàng; điện thoại: căn trái để cuộn tự nhiên.
- Thêm bài e2e số 3 (mở hết 9 tầng). Đã thử bài này với CSS cũ: nó báo lỗi (menu tràn tới x ≈ 866 px trên màn 390 px).

#### 15. Màn tiêu đề cuộn dọc được ở mọi cỡ màn hình
- Ở 1366×768, màn tiêu đề **đã** cao hơn màn hình từ trước khi có Lặn nhanh: các nút giai đoạn 2 đẩy bảng nhiệm vụ và các ô cuối xuống dưới mép, mà trước đây chỉ bản điện thoại cuộn được.
- Hàng Lặn nhanh nằm ngay dưới menu nên cũng bị khuất. Vì `ui.css` thuộc luồng F, đã cho `.screen:has(> .title-wrap)` cuộn dọc ở mọi cỡ màn hình (thanh cuộn mảnh). Khi nội dung vừa màn hình thì không có gì thay đổi.
- Bài e2e số 2 kiểm tra cuộn tới hàng Lặn nhanh trên cả desktop lẫn mobile.

### Luồng G – Máy chủ lớp học (Firebase), Security Rules, bộ lọc biệt danh

_(gộp từ `docs/luong/QUYET_DINH_G.md`)_

Mỗi dòng: vấn đề → lựa chọn → lý do. Ngày 27–28/11/2026. Người dùng vắng mặt → chọn phương án đơn giản và an toàn nhất, ghi lại ở đây.

#### Luật Firestore (`firestore.rules`)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Phân biệt giáo viên / học sinh | `request.auth.token.firebase.sign_in_provider`: `'google.com'` = giáo viên, `'anonymous'` = học sinh. Chỉ giáo viên được tạo lớp; học sinh không thể "đóng vai" giáo viên. | Mục 4: "giáo viên đăng nhập Google, không phải ẩn danh". Trường này do máy chủ Auth ký, client không sửa được. |
| Hằng số trong luật | Mỗi hằng số là một hàm `C_TEN()` ở đầu file, chép từ `src/core/types.ts` (và `src/services/firebase-limits.ts` cho số types.ts chưa có). `src/services/firebase-rules.test.ts` (chạy trong `npm test`) đọc file rules, so từng hằng số với mã TypeScript, và báo lỗi nếu thân luật có số trần (ngoài 0/1). | Rules không import được TypeScript. Sửa `types.ts` mà quên rules → `npm test` đỏ ngay, không cần emulator. |
| Ngân sách của engine rules (đo trên emulator) | Mỗi yêu cầu tối đa 1000 biểu thức; tham số hàm bị tính lại mỗi lần dùng, `let` không ghi nhớ; chuỗi `&&` quá dài (~100) không biên dịch được; `string.size()` đếm UTF-16. → `results.answers` (tối đa 40 câu) và `quizzes.customQuestions` (tối đa 40 câu) **chỉ kiểm số phần tử + kiểu list**, nội dung từng phần tử do client kiểm (`src/services/firebase-validate.ts`). Test emulator xác nhận 40 câu trả lời / 40 câu tự soạn dài nhất vẫn qua. | Kiểm từng trường của 40 phần tử vượt 1000 biểu thức → mọi bài làm đủ 40 câu sẽ bị từ chối. Nội dung này chỉ giáo viên lớp đó đọc được; giao diện phải hiển thị phòng thủ (YEU_CAU_TICH_HOP_G mục 5). |
| Danh sách id (`found`, `questionIds`) | Kiểm bằng `l.join(',')` + regex, cộng `l.join(',').split(',') == l` để chắc mọi phần tử là chuỗi. | `join` tự đổi số thành chữ → `found: [1]` lọt qua regex nếu không có bước so lại. Duyệt từng phần tử của 200 id thì vượt ngân sách. |
| Cộng điểm lớp | Lần ghi của thành viên chỉ được đụng `greenPointsTotal` / `trashTotal` (hoặc đúng một `cheers.<id>` +1). Mức tăng 0…`MAX_*_PER_SYNC` **và phải bằng đúng** mức tăng của tài liệu học sinh trong cùng lô (`get()` vs `getAfter()`); `publicClasses` tăng đúng bằng mức tăng của lớp. | Không ai cộng điểm cho lớp mà không cộng cho chính mình → giáo viên thấy được ai cộng; chặn cộng "khống" vào bảng xếp hạng. |
| `classes` – `get` khi chưa vào lớp | Cho `get` nếu tài liệu **không tồn tại** (`resource == null`); lớp đang có thì chỉ chủ lớp + thành viên đọc được. | Bản giả (`memory.ts`) trả `null` cho lớp không có; Firebase phải trả được "không có" thay vì lỗi quyền để hai bản cư xử giống nhau. |
| `classes` – `list` | Chỉ chủ lớp, và truy vấn phải có `where('ownerUid', '==', uid)` (rules từ chối truy vấn rộng hơn). | Không ai liệt kê được lớp của người khác. |
| `joinCodes` | `get`: ai đã đăng nhập; `list`: không ai. Tạo: giáo viên, mã đúng 6 ký tự trong bảng chữ, trỏ tới lớp của chính mình (`getAfter`). Không sửa. | Đúng mục 4; không dò được danh sách mã. |
| `publicClasses` – `list` | Ai cũng list được, nhưng phải có `limit ≤ LEADERBOARD_MAX` (50). | Chặn đọc cả bảng một lần (hạn mức 50.000 lượt đọc/ngày của gói Spark). |
| Mặc định | `match /{document=**} { allow read, write: if false; }` ở cuối; test hằng số kiểm có dòng này và chỉ đúng một chỗ `allow get: if true` (bảng xếp hạng). | Mục 4: "Mặc định: chặn hết". |
| Chỉ mục (`firestore.indexes.json`) | **Để trống.** Mọi truy vấn của FirebaseBackend chỉ dùng một trường: bảng xếp hạng `orderBy('greenPointsTotal','desc') + limit` (chỉ mục một trường – Firestore tự tạo cả chiều tăng lẫn giảm), lớp của tôi `where ownerUid ==`, kết quả theo đề `where quizId ==` (xếp theo thời gian ở client). Hai lớp bằng điểm → client xếp theo tên. | Không cần chỉ mục ghép; ít cấu hình phải deploy hơn. Thêm truy vấn nhiều trường sau này → phải thêm chỉ mục vào file này (emulator không báo thiếu chỉ mục!). |

#### FirebaseBackend (`src/services/firebase.ts`)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Hai danh tính trên một máy | App `lan-sau-hs` (ẩn danh, `browserLocalPersistence` – giữ lâu dài) và `lan-sau-gv` (Google, `browserSessionPersistence` – mất khi đóng thẻ). Trong Node (test) dùng `inMemoryPersistence`. | Hợp đồng chung; máy ở trường dùng chung → phiên giáo viên không nên ở lại sau khi đóng trình duyệt. |
| Ghi khi mất mạng | **Mọi lệnh ghi đi qua `runTransaction`** (không dùng `writeBatch`/`setDoc`). Lệnh không lặp lại được (cộng điểm, nộp bài, biểu tượng, tạo lớp, vào lớp) chạy `maxAttempts: 1`; lệnh lặp lại vô hại (sửa lớp, lưu/xóa đề, xóa lớp) 5 lần. | `writeBatch`/`setDoc` khi mất mạng nằm trong hàng đợi ghi của SDK và tự gửi lại khi có mạng (có thể sau khi giao diện đã chờ quá lâu, báo lỗi và game đã thử lại → cộng điểm 2 lần). Transaction không vào hàng đợi (đã đọc mã `TransactionRunner` của SDK 13.4.0 và thử trên emulator với máy chủ không tới được): mất mạng → lỗi `unavailable` → `'offline'`, game (luồng I) thử lại lần sau mà không sợ trùng. |
| Đọc | `getDocFromServer` / `getDocsFromServer` (không đọc bộ nhớ đệm), hạn chờ `READ_TIMEOUT_MS` = 15 giây → `'offline'`. Firestore dùng `memoryLocalCache` (không lưu dữ liệu lớp xuống ổ đĩa). | Không treo giao diện khi mạng trường chập chờn; máy dùng chung không giữ lại danh sách học sinh/kết quả. |
| Xóa lớp | Đọc + xóa từng trang `DELETE_PAGE` = 100 tài liệu (mỗi trang một transaction ≤ `BATCH_MAX` = 500 thao tác) cho `students`, `results`, `quizzes`; cuối cùng một transaction xóa mã vào lớp, mục bảng xếp hạng và lớp. Lớp xóa **sau cùng**. | Mục 5 G "≤ 500 thao tác/lô". Trang 500 tài liệu từng quá hạn chờ 15 giây trên emulator khi máy bận → 100 an toàn hơn cả với mạng chậm. Bị ngắt giữa chừng thì lớp vẫn còn → giáo viên bấm xóa lại được. |
| Sinh mã vào lớp | Transaction: đọc `joinCodes/{mã}`, có rồi → sinh mã khác (tối đa `JOIN_CODE_ATTEMPTS` = 20 lần); chưa có → ghi lớp + mã (+ `publicClasses`) cùng lúc. | 31^6 ≈ 887 triệu mã; trùng gần như không xảy ra nhưng vẫn phải xử lý. |
| `joinClass` – lớp có tồn tại không? | Đọc mã → classId; đọc thử lớp: được trả "không có" → `join_code_not_found`; bị từ chối quyền → nghĩa là lớp có (chưa là thành viên) → tạo tài liệu học sinh. | Rules không cho người ngoài đọc lớp đang có; dùng chính câu trả lời của rules để phân biệt, không cần mở thêm quyền. |
| Biệt danh khi vào lớp | `joinClass` gọi lại `checkNickname` đầy đủ (bộ lọc từ) trước khi ghi; rules chỉ kiểm độ dài + ký tự. | Giao diện có thể quên kiểm; bộ lọc từ không chạy được trong rules. Bản giả hiện chỉ kiểm độ dài → YEU_CAU_TICH_HOP_G mục 2. |
| `submitResult` – biệt danh | Ghi biệt danh **đang lưu trong tài liệu học sinh** (bỏ qua biệt danh client gửi lên). Rules bắt buộc `results.nickname == students/{uid}.nickname`. | Không giả mạo biệt danh bạn khác trong bảng kết quả của giáo viên. |
| `resolveJoinCode` khi chưa đăng nhập | Tự tạo danh tính học sinh ẩn danh rồi mới tra mã (nếu giáo viên đang đăng nhập thì tra bằng danh tính giáo viên). | Rules chỉ cho người đã đăng nhập tra mã; bản giả không cần đăng nhập → giao diện gọi như nhau. |
| Giáo viên đăng nhập trên emulator | `signInWithCredential(GoogleAuthProvider.credential(JSON{sub, email, name}))`; `sub` giả sinh một lần và giữ trong `localStorage['lan-sau-emu-teacher-v1']` → đăng nhập lại vẫn là cùng một giáo viên (cùng uid). Test truyền `emulatorTeacher.sub` riêng cho từng "máy". | Không cần popup; thử được cả luồng "đăng xuất – đăng nhập lại thấy lớp của mình". Bản thật: `signInWithPopup` + `prompt: 'select_account'` (máy dùng chung → luôn hỏi chọn tài khoản). |
| Email / tên Google | Không ghi vào Firestore (test emulator quét toàn bộ dữ liệu sau kịch bản đầy đủ: không có email, không có tên Google). `displayName` chỉ đưa cho giao diện từ phiên đăng nhập trên máy. | Nguyên tắc 1 của hợp đồng giai đoạn 2. |
| Lỗi → `BackendError` | `toBackendError` (`firebase-validate.ts`): `permission-denied`→`permission`; `unauthenticated`→`not_signed_in`; `not-found`→`not_found`; `invalid-argument`/`out-of-range`/`already-exists`→`invalid`; `unavailable`/`deadline-exceeded`/`cancelled`, `auth/network-request-failed`, lỗi `fetch`→`offline`; `auth/popup-closed-by-user`/`cancelled-popup-request`/`user-cancelled`/`popup-blocked`→`popup_closed`; `auth/operation-not-allowed`/`unauthorized-domain`/`invalid-api-key`/`configuration-not-found`→`not_configured`; còn lại (kể cả `resource-exhausted` = hết hạn mức, `auth/too-many-requests`) → `unknown`. | `BackendErrorCode` của hợp đồng không có mã "hết hạn mức"; không tự thêm mã (không sửa `types.ts`). Giao diện hiện thông báo chung cho `unknown`. |
| Kiểm tra phía client | `firebase-validate.ts` (thuần, có test): câu tự soạn (đúng dạng đáp án theo loại câu; `short_answer` 1–4 đáp án chấp nhận), cài đặt đề (`minutes` nguyên 0–240), bài làm (từng câu trả lời: `points ≤ max`, `qid` đúng dạng), tiến trình, tên lớp, mục tiêu. Sai → `invalid` trước khi gửi. Id: `ID_RE` = `[A-Za-z0-9_-]{1,40}`, id câu hỏi `QID_RE` (không dấu phẩy/khoảng trắng). | Bù phần rules không kiểm được (ngân sách). Chặt hơn bản giả một chút → YEU_CAU_TICH_HOP_G mục 2, 5. |
| Hằng số types.ts chưa có | `src/services/firebase-limits.ts`: `ID_MAX` 40, `STARS_PER_SPECIES` 3, `LEADERBOARD_MAX` 50, `QUIZ_MINUTES_MAX` = `RESULT_DURATION_MAX/60`, `BATCH_MAX`, `DELETE_PAGE`, `JOIN_CODE_ATTEMPTS`, `READ_TIMEOUT_MS`, `QUESTION_OPTIONS`. | Không được sửa `types.ts` (file của agent chính); `memory.ts` đang viết trần các số này → đề nghị chuyển (YEU_CAU_TICH_HOP_G mục 1). |
| Test tích hợp | `tests/rules/backend.test.ts`: mỗi "máy" là một `createFirebaseBackend({ emulator: true, appSuffix })` riêng (app Firebase tên riêng = danh tính riêng); `clearFirestore()` trước mỗi test. Chạy lại 10 kịch bản của `memory.test.ts` + 10 ca riêng của bản thật. | Hợp đồng: "hai bản cư xử giống nhau". `appSuffix` chỉ dùng trong test (giao diện không truyền). |
| `.firebaserc` | Giữ `default: "demo-lan-sau"`. Hướng dẫn deploy dùng `--project <id>` (hoặc thêm bí danh `prod`), không đổi `default`. | Lỡ gõ `firebase deploy` không kèm `--project` → nhắm vào dự án demo (không tồn tại) thay vì dự án thật. `emu.mjs` luôn truyền `--project demo-lan-sau`. |

#### Bộ lọc biệt danh (`src/core/filter.ts`, `src/data/blocked-words.json`)

| Vấn đề | Lựa chọn | Lý do |
|---|---|---|
| Ký tự cho phép | Chữ cái **Latin** (gồm mọi chữ tiếng Việt sau NFC), số `0-9`, dấu cách, `.` `_` `-`; phải có ít nhất 1 chữ/số; không nhận ký tự ngoài BMP. Khung cũ nhận mọi chữ (`\p{L}\p{M}\p{N}`). | Giống hệt `nicknameOk()` của rules (`[\p{Latin}0-9._-]`, đếm UTF-16) → biệt danh client nhận thì rules cũng nhận (có test). Chặn chữ Kirin/Hy Lạp giống chữ Latin (lách bộ lọc), emoji, ký tự vô hình. |
| Ba nhóm từ | `words` (so nguyên từ sau khi bỏ dấu), `accented` (so nguyên từ GIỮ dấu), `embedded` (so ở bất kỳ đâu sau khi bỏ dấu + bỏ dấu cách). | Tiếng Việt bỏ dấu trùng rất nhiều: lồn/lồng/lon, cặc/các, buồi/buổi, đéo/đeo, điếm/**điểm**, phò/phở, cứt/cút, đần/đàn. Chặn dạng bỏ dấu sẽ chặn nhầm "Cá Đèn Lồng", "Điểm Cao", "Các Bạn". Chỉ từ không thể ghép tình cờ từ âm tiết Việt mới được so "bất kỳ đâu" ('cunt' không ở đây vì "Cún Tí"; 'phuck' không ở đây vì "Phúc Khang"). |
| Chống lách | NFKD (chữ toàn khổ ｆｕｃｋ → fuck); số thay chữ 0→o 1→i 3→e 4→a 5→s 7→t **chỉ trong từ có cả chữ lẫn số** ("sh1t", "a55"); lặp chữ (mỗi cụm k chữ giống nhau trong từ cấm khớp ≥ k chữ: "fuuuck" bị chặn, "ass" không bắt "as"); các từ 1 ký tự đứng liền nhau được gộp ("f.u.c.k", "đ m", "đ.ị.t"). | Từ toàn số ("Cá Heo 07", "2024") không đổi thành chữ → không chặn nhầm số thứ tự mà giáo viên hay dùng. |
| Số điện thoại | ≥ 8 chữ số liền nhau (bỏ qua dấu cách/chấm/gạch) → `blocked`. | Biệt danh không được chứa thông tin định danh; số thứ tự lớp/năm (≤ 7 chữ số) vẫn dùng được. `NicknameReason` không có mã riêng → dùng `blocked` (YEU_CAU_TICH_HOP_G mục 6). |
| Từ bỏ ra khỏi danh sách để tránh chặn nhầm | 'ngu' đứng riêng (gõ không dấu "Ca Ngu" = cá ngừ; giữ "đồ ngu", "thằng ngu"), 'dick' (cá voi "Moby Dick"), 'óc chó' (quả óc chó), 'xoạc' (xoạc chân), 'hiếp' đứng riêng (ức hiếp; giữ "hiếp dâm"), 'con cac' không dấu ("con các…"), 'lon', 'cac'. | Danh sách lấy an toàn của trẻ làm đầu nhưng chặn nhầm làm học sinh khó chịu; giáo viên vẫn là người giám sát cuối (biệt danh chỉ giáo viên lớp đó đọc được). |
| Kiểm tra chặn nhầm | Test quét tên 46 loài (tiếng Việt, tiếng Việt không dấu, tiếng Anh, tên khoa học, id) + ~65 biệt danh/từ thường (có cả dạng gõ không dấu). Trong lúc làm đã quét thêm toàn bộ chữ của game (species, ecosystems, missions, câu hỏi, i18n – 17.201 từ, mọi cụm 1–3 từ): chỉ còn "CC" (trong "CC BY" của giấy phép ảnh) bị chặn – chấp nhận. | "cc" là từ viết tắt tục phổ biến; không ai đặt biệt danh "CC BY". |
| Nội dung danh sách | Nhóm tự soạn những từ tục/xúc phạm phổ biến (tiếng Việt + tiếng Anh), không lấy từ nguồn ngoài; **chưa đầy đủ**. Ghi chú cách thêm từ nằm ngay trong `_ghiChu` của file JSON. | CAN_XAC_MINH_G mục 1: nhờ giáo viên rà lại. |

### Luồng H – Ngân hàng câu hỏi, trình làm bài, trang giáo viên

_(gộp từ `docs/luong/QUYET_DINH_H.md`)_

Người dùng vắng mặt trong lúc làm; chỗ nào hợp đồng chưa nói rõ, luồng H chọn phương án đơn giản, an toàn nhất và ghi lại ở đây.

#### Môi trường

1. **node_modules:** ổ đĩa đầy, `npm ci` trong worktree lỗi "No space left on device" → xóa `node_modules` dở dang của worktree, dùng `node_modules` của thư mục gốc dự án (cùng `package-lock.json`, Node tự tìm lên thư mục cha). Không thêm/bớt gói nào.

#### Ngân hàng câu hỏi (`scripts/questions/`, `src/themes/bien-viet/questions.json`)

2. **Chỉ dùng dữ liệu có sẵn**, không viết kiến thức mới: tên, tên khoa học, vùng, tầng, IUCN, mức nguy hiểm (thang của game), hệ sinh thái, `appearance`, `ecoRole`, `funFact`, `description`, `dangerNote`, `conservation`, mô tả hệ sinh thái; chữ an toàn có sẵn (`src/systems/Quiz.ts`, `controls.json → touch.realLife`, `CONSERVATION_FALLBACK`).
3. **Không dùng:** 10 loài `needsVerification` (cả làm đáp án nhiễu), `redBookVN` (giá trị "dự kiến"), `activeTime` (chưa có), mọi chuỗi `CAN_XAC_MINH`. Test chặn.
4. **Id ổn định:** `q_<mẫu>_<loài|chủ đề>[_n]`; xáo đáp án bằng seed cố định `BANK_SEED = 20261127` + id câu → sinh lại ra đúng bộ câu (test so khớp nội dung với file; `build-questions` báo "trùng khớp").
5. **Sinh lại không mất duyệt:** `mergeWithExisting` giữ nguyên câu `reviewed: true` đã có (báo nếu bản sinh mới khác) và câu thêm tay (`origin: 'teacher'` hoặc id `m_…`).
6. **Đáp án nhiễu** của câu nhận dạng / vai trò / "Bạn có biết?" lấy nguyên văn từ loài **khác nhóm** (cá, rùa, thú biển, giáp xác, thân mềm, da gai, sứa – san hô…) và không nhắc tên loài được hỏi → giảm nguy cơ nhiễu cũng đúng.
7. **Câu tình huống "mua sản phẩm"**: đáp án đúng từ `CONSERVATION_FALLBACK`; 3 đáp án sai là **hành vi sai rõ ràng do script viết** (không phải kiến thức khoa học) – ghi ở CAN_XAC_MINH_H.
8. **Câu tình huống "loài nào giúp…"**: mỗi vấn đề có câu trích thật trong dữ liệu loài (test kiểm tra) và biểu thức loại trừ để đáp án nhiễu không có từ khóa của vấn đề.
9. **Câu an toàn khi đi biển (Đúng/Sai)**: mệnh đề diễn đạt lại từ câu trích có ghi nguồn (`BEHAVIORS`), test kiểm tra câu trích có trong repo.
10. **Mọi câu sinh tự động `reviewed: false`, `origin: 'auto'`** → nhãn "Câu tự động – chờ giáo viên duyệt" ở trang Tạo đề và khi học sinh xem đáp án.
11. **Câu chung theo vùng**: topic `vung_<mã vùng>` để lọc theo vùng vẫn chọn được; câu chung khác (an toàn, hệ sinh thái) chỉ có khi không lọc vùng.

#### Chấm và xáo đề (`src/core/quiz/`)

12. **Mỗi câu 1 điểm** (`QUESTION_MAX_POINTS`); điểm tối đa của bài = số câu.
13. **Đúng/Sai 4 ý**: thang 0 / 0,1 / 0,25 / 0,5 / 1 theo số ý đúng (`docs/QUYET_DINH_KY_THUAT.md`); ý bỏ trống = sai; `correct` chỉ khi đúng cả 4 ý.
14. **Trả lời ngắn**: chuẩn hóa NFC, chữ thường, gộp khoảng trắng, bỏ ngoặc kép bao ngoài và dấu câu cuối. Học sinh gõ **không dấu** → so với đáp án đã bỏ dấu (được chấp nhận, vì nhiều máy ở trường chưa có bộ gõ). Gõ **có dấu** thì phải đúng dấu. Tối đa 4 cách viết đáp án.
15. **Xáo**: thứ tự câu theo `hashSeed('quiz', uid, quizId)`; thứ tự đáp án/mệnh đề của từng câu theo `hashSeed('opt', uid, quizId, qid)` → thêm/bớt một câu không làm đổi đáp án các câu khác. Câu trả lời đổi về **thứ tự gốc** trước khi chấm/lưu; `answers[]` theo thứ tự câu của đề.

#### Nhập CSV

16. Tự nhận dấu phân cách `,` / `;` (Excel tiếng Việt) / Tab; tên cột không phân biệt hoa thường, có dấu hay không; chấp nhận vài bí danh (`trac_nghiem`, `dung_sai`, `tra_loi_ngan`, `nb/th/vd`…); `muc_do` trống = nhận biết.
17. **Số dòng** = dòng vật lý trong file (tiêu đề là dòng 1, dòng trống vẫn đếm, ô có xuống dòng trong ngoặc kép chiếm nhiều dòng; báo ở dòng bắt đầu của bản ghi).
18. File có ký tự U+FFFD (không phải UTF-8) → lỗi `encoding` hướng dẫn lưu "CSV UTF-8"; không đoán bảng mã.
19. Id câu CSV = `c_csv_<băm nội dung>` (cùng nội dung → cùng id, không trùng id đã có); `reviewed: false`, `origin: 'csv'`; giải thích không bắt buộc. Giáo viên bấm "Đánh dấu đã duyệt" từng câu.
20. File > 1 MB (`CSV_MAX_BYTES`) không đọc (tránh treo máy; vượt xa 40 câu).

#### Trang giáo viên

21. **Câu tự soạn qua biểu mẫu**: `reviewed: true` (giáo viên tự viết = đã duyệt), `origin: 'teacher'`, id `c_gv_<12 ký tự ngẫu nhiên>`, topic `giao_vien` nếu không gắn loài.
22. **Giá trị mặc định** (không phải giới hạn): mục tiêu lớp 1.000 rác; đề mới 10 câu, 15 phút gợi ý; bài về nhà ở `mien_trung` tầng 1 (như chú thích của `QuizSettings`). Phút tối đa của một đề: 240 (= `RESULT_DURATION_MAX` / 60).
23. **Bảng xếp hạng giữa các lớp mặc định TẮT**; khi bật chỉ hiện tên lớp + tổng Điểm Xanh.
24. **Xóa lớp**: hộp xác nhận nêu rõ xóa học sinh/kết quả/đề, không hoàn tác, gợi ý xuất CSV trước; nút chỉ bấm được khi gõ lại đúng mã lớp (chuẩn hóa bằng `normalizeJoinCode` → gõ chữ thường / có khoảng trắng vẫn được).
25. **Câu sai nhiều nhất**: theo tỉ lệ bài "chưa đúng hoàn toàn" (Đúng/Sai đúng 3/4 ý vẫn tính là chưa đúng), chỉ hiện câu có ít nhất 1 lần sai, tối đa 5 câu (`STATS_LIMIT`).
26. **Loài ít người tìm thấy**: xét mọi loài trong `SPECIES` (loài chưa ai tìm = 0 bạn), hòa thì theo thứ tự Sổ tay; lớp chưa có học sinh → không hiện.
27. **"Nghi bấm bừa"**: `durationSec / số câu < GUESS_SEC_PER_QUESTION` (số câu = số câu đã chấm trong `answers`, thiếu thì dùng `total`); trang ghi rõ đây chỉ là gợi ý.
28. **Xuất CSV**: tiêu đề cột cố định trong mã (định dạng file, không phải chữ giao diện – giống luồng E giai đoạn 1); có cột tỉ lệ % số nguyên; xuất một đề thì thêm cột điểm từng câu `Câu n (id)`; tên file không dấu, không có tên học sinh. Chặn công thức bằng `src/core/csv.ts`.
29. Tên Google của giáo viên chỉ hiện trên máy (lấy từ `AuthUser.displayName`), không ghi đi đâu.
30. `?mode=teacher`: chỉ xóa tham số `mode` khỏi thanh địa chỉ (giữ `test`, `backend` và các tham số khác).
31. Ngân hàng câu hỏi tải lười (`import()` → file JS riêng lúc build) – người chỉ chơi một mình không tải.

#### Trình làm bài (`playQuiz`)

32. **Nháp trên máy**: `localStorage` khóa `lan-sau-quiz-draft-v1[_test]:<quizId>:<uid>` (không phải `SaveData`, không đụng `src/core/save.ts`); ghi sau mỗi câu trả lời và mỗi 5 giây; bỏ khi danh sách câu của đề đổi; xóa khi nộp thành công. Bị chặn lưu trữ → vẫn làm bài được.
33. **Thời gian làm** = thời gian trình làm bài đang mở (đo bằng `performance.now`, cộng dồn qua các lần mở nhờ nháp), **chốt ở lần bấm Nộp đầu tiên** (thử lại gửi không cộng thêm), kẹp `0…RESULT_DURATION_MAX`.
34. Đã bấm Nộp nhưng chưa gửi được rồi đóng trang → mở lại chỉ còn nút **Thử lại** (không sửa bài nữa, công bằng với bạn nộp được ngay).
35. **Thời gian gợi ý** (`settings.minutes > 0`): đếm ngược, hết giờ nhắc một lần, **không khóa bài** (bài về nhà / mạng chậm).
36. Thoát giữa chừng: hộp xác nhận, nháp được giữ. Nộp: hộp xác nhận báo số câu chưa trả lời.
37. `newSpecies` chỉ ghi khi `kind === 'homework'`; không ghi trường `undefined` (Firestore không nhận).
38. Giáo viên **Làm thử**: chạy đúng trình làm bài (uid giáo viên làm seed), không lưu nháp, không gửi kết quả, ghi rõ "Làm thử – không lưu".

#### Kiểm thử

39. **"Trang thử tạm"** cho phần học sinh trong e2e (luồng I chưa ghép "Lớp của em"): `window.__lanSauTeacherTest.playAsStudent(mã, biệt danh, quizId, {failTimes})` trong `src/ui/teacher/testHook.ts`, **chỉ có khi `?test=1&backend=fake`**; gọi đúng các lệnh backend của học sinh (`ensureStudent`, `joinClass`, `getQuiz`, `submitResult`) và `playQuiz` thật; `failTimes` giả lỗi mạng để thử nút Thử lại.
40. Cờ "nghi bấm bừa" trong e2e kiểm tra bằng 2 bài làm ghi thẳng vào "máy chủ" giả (localStorage) với thời gian biết trước (bài của học sinh thật làm bằng Playwright có thời gian không cố định).
41. Test "chưa kết nối máy chủ" dựa vào `FIREBASE_CONFIG = null` trong bản build (đúng hiện trạng giai đoạn 2). Từ 30/11/2026 dựa vào `?test=1`: đã có dự án `lansau-cc9d8`, và chế độ kiểm thử không được nối máy chủ thật vì bộ lưu kiểm thử có tiến trình giả.

### Luồng I – Lớp của em, bài về nhà, thách đấu, chứng nhận, trang tin cậy

_(gộp từ `docs/luong/QUYET_DINH_I.md`)_

Nhánh `phase-2-I-class`, tách từ commit hợp đồng `ff0e752`. Người dùng vắng mặt → chỗ nào hợp đồng chưa nói rõ, luồng chọn phương án **đơn giản và an toàn nhất cho quyền riêng tư trẻ em**, ghi lại dưới đây.

#### Môi trường

1. **`node_modules` nằm ở ổ D:** – `npm ci` trên ổ C: báo `ENOSPC` (hết chỗ). Đã cài vào `D:\lan-sau-luong-I` (chép `package.json` + `package-lock.json`) rồi tạo junction `node_modules` → `D:\lan-sau-luong-I\node_modules`. Junction không vào git; không ảnh hưởng mã nguồn. Khi gộp nhánh không cần làm gì.

#### Vào lớp, đồng bộ

2. **Chỉ tạo danh tính ẩn danh khi cần**: `ensureStudent()` chỉ được gọi khi em bấm "Vào lớp" hoặc khi máy đã có `classLink`. Người chơi một mình không bao giờ bị tạo tài khoản ẩn danh / gửi gì lên máy chủ.
3. **Đổi máy / xóa dữ liệu trình duyệt** (`classLink.uid !== studentUid()`): coi là "chưa nhận ra em" → hiện lại ô mã lớp (điền sẵn) + biệt danh kèm lời giải thích; vào lại tạo bản ghi mới (bản ghi cũ do giáo viên xóa khi xóa lớp). Không cố "gộp" hai bản ghi (không có cách nào an toàn để chứng minh là cùng một em).
4. **Vào lớp khác khi đang ở một lớp**: được, có dòng báo "vào lớp mới sẽ thay lớp cũ trên máy này". Không tự rời lớp cũ trên máy chủ (để em tự chọn "Rời lớp" nếu muốn xóa bản ghi cũ) – tránh xóa dữ liệu ngoài ý muốn.
5. **Đồng bộ im lặng**: sau lượt lặn thường (`onDiveEnd`), sau lượt lặn bài về nhà, và lúc mở game (`onAppStart`). Các lệnh đồng bộ gộp lại (đang gửi thì không gửi chồng). Lỗi mạng / quyền → không báo gì, lần sau gửi lại (phần chưa gửi được tính từ `syncedGreen/syncedTrash`). Lượt lặn của **tiết học** không gọi `onDiveEnd` (App trả về màn tổng kết tiết học trước) → phần điểm đó được gửi ở lần đồng bộ sau; không mất vì tính theo tổng.
6. **Màn "Lớp của em" chờ đồng bộ đang chạy xong rồi mới đọc lớp** (`syncIdle()`), để thanh tiến độ phản ánh lượt lặn vừa xong.
7. **Lớp không còn** (`not_found` / `permission` khi đọc lớp): báo "Không tìm thấy lớp này…" + nút "Xóa liên kết lớp trên máy này". Lỗi khác (mạng): nút "Thử lại".

#### Rời lớp

8. **Rời lớp** luôn qua hộp xác nhận (nói rõ: bản ghi trong lớp bị xóa; tiến trình trên máy KHÔNG mất; kết quả bài đã nộp do giáo viên quản lý). Máy chủ trả `not_found`/`permission` (lớp đã bị xóa, em đã không còn trong lớp) → coi như đã rời, vẫn xóa liên kết trên máy. Lỗi mạng → báo lỗi, giữ nguyên liên kết (để thử lại – không để em tưởng đã xóa mà máy chủ còn).

#### Mục tiêu chung, cổ vũ, bảng xếp hạng

9. **Cổ vũ: mỗi máy gửi được một lần ở mỗi mốc** (`CLASS_MILESTONES` 25/50/75/100 %). Lưu mốc đã cổ vũ theo lớp trong `localStorage` khóa `lan-sau-cheer-v1` (chế độ kiểm thử: `lan-sau-cheer-v1_test`) – **không thêm trường vào SaveData** (hợp đồng: thêm trường lưu → yêu cầu tích hợp). Giới hạn này chống bấm liên tục (spam) trên máy, không phải chốt bảo mật – máy chủ (rules của G) mới là nơi giới hạn thật.
10. Chưa đạt mốc đầu → chỉ hiện dòng "Khi lớp đạt 25 % mục tiêu, em sẽ gửi được lời cổ vũ". Không có ô nhập chữ nào trong lớp ngoài mã lớp + biệt danh.
11. **Bảng xếp hạng** chỉ hiện khi em đã vào lớp (đọc `leaderboard(10)`): tên lớp + Điểm Xanh, cùng điểm → cùng hạng, đánh dấu "(lớp em)". Lớp em chưa được giáo viên bật → dòng "Lớp em chưa hiện trên bảng". Không có bảng cá nhân ở bất cứ đâu.
12. Mục tiêu kiểu rác dùng `trashTotal`, kiểu Điểm Xanh dùng `greenPointsTotal`; phần trăm làm tròn, kẹp 0–100.

#### Bài về nhà

13. **Vùng/tầng lặn**: theo `settings.region/tier` của đề; trống/sai → Biển miền Trung tầng 1. Bỏ qua khóa vùng (như tiết học – giáo viên đã chọn).
14. **"Làm bài ngay"** khi nổi lên giữa giờ: được (em không bị ép lặn đủ 10 phút). Hết giờ → tự nổi lên và chuyển sang phần làm bài.
15. **Tải lại trang giữa chừng**: trạng thái lưu trong `sessionStorage` (`lan-sau-homework-v1`, chỉ thẻ đó); mở lại đúng link → đồng hồ chạy tiếp theo giờ thật (không bắt đầu lại). Quá 6 giờ sau khi hết giờ (`HOMEWORK_KEEP_MS`) → coi là bài mới. Trạng thái bài về nhà không vào SaveData.
16. `newSpecies` = số loài **lần đầu ghi nhận** trong các lượt lặn của bài về nhà (đếm theo id, không trùng).
17. Màn kết quả do `playQuiz` (luồng H) hiện; thoát → về "Lớp của em".

#### Loài bí ẩn

18. Hoàn thành nhiệm vụ tiết học → `pickMystery` chọn loài **chưa ghi nhận**, ưu tiên vùng của nhiệm vụ, chỉ chọn nơi em vào được (`!tierLock`). Chọn một lần cho mỗi tiết (lưu vào trạng thái tiết học → tải lại trang không chọn thêm). Màn tổng kết chỉ ghi vùng + tầng, **không tên, không ảnh**.
19. "Lớp của em" có mục "Loài bí ẩn đang chờ em" (hiện cả khi chưa vào lớp): vùng/tầng + nút "Lặn tới đó" (tôn trọng khóa vùng).

#### Thẻ ảnh, thách đấu

20. **Thẻ ảnh PNG** 1080×1350: ảnh em tự chụp, khung "LẶN SÂU", tên loài (Việt + khoa học), số sao. Không biệt danh, không mã/tên lớp, không ngày giờ. Chỉ tải file về máy (`<a download>`), không chia sẻ lên mạng thay em. Loài chưa có ảnh tự chụp → không có nút.
21. **"Thách bạn"** chép link `challengeLink(gốc trang, loài, sao cao nhất của em)` (kẹp theo số sao tối đa của loài). Clipboard bị chặn → hộp có ô link để chép tay. Link không mang `test`/`backend` hay bất cứ gì khác.
22. **Màn thách đấu**: loài chưa ghi nhận → chỉ "?" + manh mối (`speciesView(sp).clue`, trường chưa xác minh → "Đang cập nhật") + vùng/tầng; không tên, không ảnh. Vùng còn khóa → báo lý do, nút "Nhận thách đấu" tắt. Loài không tồn tại → về màn chính + thông báo nhẹ.
23. Thách đấu đang chạy lưu `sessionStorage` (`lan-sau-challenge-v1`), nghe sự kiện `photo` trên `bus`: đúng loài và ≥ n sao → thông báo + hộp chúc mừng ở màn tổng kết với nút "Thách lại bạn". Không giới hạn thời gian.

#### Chứng nhận

24. **Tiêu chí: ghi nhận ≥ `CERT_MIN_SPECIES` = 15 loài** (`src/core/class/certificate.ts`). Lý do: đủ để phải lặn ở hơn một vùng (miền Trung + Bắc Bộ mở ở 6 loài; miền Nam mở ở 14), vẫn đạt được trong vài buổi. Giáo viên bộ môn có thể đổi hằng số.
25. Chứng nhận chỉ in **biệt danh** (nhập tại chỗ, kiểm tra bằng `checkNickname`, điền sẵn biệt danh lớp nếu có) + dòng trống "Họ tên: ……" để viết tay sau khi in + số loài + ngày (dd/mm/yyyy). Biệt danh nhập ở đây **không lưu** ở đâu cả (không vào SaveData, không lên máy chủ). Có dòng "Chứng nhận trong game học tập – không phải văn bằng".
26. In: `window.print()` + `@media print` (`src/ui/trust/print.css`) chỉ giữ tờ `.print-sheet`; "Lưu thành PDF" của trình duyệt thay cho thư viện PDF (không thêm phụ thuộc).

#### Trang tin cậy

27. **Quyền riêng tư** viết cho học sinh đọc, liệt kê đúng các trường `StudentDoc` / `ResultDoc` được gửi. Không khẳng định điều chưa chắc: không nêu thời hạn lưu trữ, vị trí máy chủ hay chứng nhận tuân thủ; nói rõ "game không tự xóa theo lịch". Nêu thật: trang có tải phông Google Fonts, và các máy chủ phục vụ trang có thể ghi nhật ký kỹ thuật (IP).
28. `openPrivacy(ctx, back?)` / `openParentLetter(ctx, back?)`: thêm tham số **tùy chọn** `back` (tương thích lời gọi sẵn có trong App.ts) để quay về đúng màn đã mở trang.
29. **Thư phụ huynh**: "15–20 phút mỗi lần" ghi rõ là **gợi ý của nhóm, không phải khuyến nghị y khoa**; số phút bài về nhà lấy từ `HOMEWORK_MINUTES`. Ô trống tên trường/lớp/giáo viên, chữ ký, ngày. Liên hệ qua giáo viên chủ nhiệm (không bịa email/số điện thoại).

#### Kiểm thử

30. `playQuiz` của luồng H trên nhánh này còn là khung rỗng (gọi `onExit` ngay) → e2e bài về nhà kiểm tra tới bước gọi trình làm bài và quay về "Lớp của em"; việc nộp kết quả (`submitResult` với `kind: 'homework'`, `newSpecies`) cần kiểm lại sau khi gộp H.
31. E2E hoàn thành thách đấu (chụp đúng loài ≥ n sao) không làm (cần ngắm + chụp thật trong Phaser); logic `challengeMet` có unit test; e2e kiểm tra nhận thách đấu → lặn đúng vùng/tầng + lưu trạng thái.
32. E2E "thanh tiến độ tăng" dùng mục tiêu kiểu rác (đếm chính xác) và dịch thợ lặn tới rác qua `window.__game` (chỉ có ở `?test=1`).

<!-- END CAC_LUONG_GD2 -->

## Giai đoạn 3 – các luồng

<!-- BEGIN CAC_LUONG_GD3 -->

### Luồng J – Cốt truyện theo chương, sự kiện theo lịch

_(gộp từ `docs/luong/QUYET_DINH_J.md`)_

Người dùng vắng mặt; luồng tự quyết theo phương án đơn giản, an toàn. Mỗi mục: vấn đề → lựa chọn → lý do.

#### Dữ liệu

1. **Chương nằm trong `story/chapters/*.json`** (không phải `story/ch*.json` như gợi ý). Mẫu glob `ch*.json` sẽ bắt nhầm `characters.json`. Thư mục riêng → mọi file trong đó là một chương, thêm chương = thêm file.
2. **Thêm chương 2 "Đồng cỏ dưới nước"** (4 bước, `requires` = chương 1). Đề bài chỉ yêu cầu chương 1, nhưng cần ít nhất 2 chương để thấy được "phần mở khóa" (chương khóa → mở sau khi xong chương 1). Chương 2 chỉ dùng câu đã có trong species.json / ecosystems.json, một câu suy luận được đánh dấu CAN_XAC_MINH.
3. **Chương 1 chơi được ngay từ đầu:** cả 6 bước ở miền Trung (vùng mở sẵn), tầng 1–2. Không dùng `khoi_xa` (cần 24 loài + bình oxy cấp 2) dù cá bướm chỉ ("loài chỉ thị" của rạn) rất hợp chủ đề – học sinh mới không làm được.
4. **Bước "hành vi tốt"**: "Lặn nhẹ nhàng" (`no_coral_dive` ×2 ở miền Trung) và "Dọn rác cho rạn" (`trash` ×5 ở miền Trung). Lượt dưới 20 giây không tính (dùng lại `MIN_DIVE_SECONDS` của nhiệm vụ hằng ngày).
5. **Mỗi câu thoại có thể có `status: "CAN_XAC_MINH"` và `from` (lấy từ dữ liệu nào)** – người duyệt biết câu nào cần nguồn, câu nào chỉ nhắc lại dữ liệu sẵn có. Giao diện hiện 🔎 sau câu chưa có nguồn và một dòng chú thích cho cả chương.
6. **Nhân vật hư cấu bắt buộc** (`fictional: true`, validator từ chối nhân vật không hư cấu). Avatar là emoji. Chân trang Nhật ký ghi "Nhân vật và tình tiết trong truyện là hư cấu".
7. **Biểu tượng sự kiện 🏝️ thay cho cờ 🇻🇳**: Windows không vẽ emoji cờ (hiện thành chữ "VN").
8. **Phần thưởng:** chương 1 = 60, chương 2 = 50 Điểm Xanh; sự kiện 30 / 25 (nhiệm vụ hằng ngày 10–20). Cộng vào `green` và `greenTotal` như nhiệm vụ hằng ngày. Danh hiệu chữ ("Thám tử rạn san hô", "Người giữ đồng cỏ biển") suy từ `claimed` của chương – không cần trường lưu mới.
9. **Nhiệm vụ sự kiện:** Tuần lễ Biển và Hải đảo – nhặt 10 rác ở vùng nào cũng được; Ngày Đại dương – chụp 5 loài khác nhau trong ngày. Cả hai làm được ở vùng mở sẵn.

#### Luật chấm

10. **Mục tiêu bước = `MissionGoal` + bộ lọc vùng/tầng cho mọi loại + 2 loại mới** (`photo_list`: chụp các loài trong danh sách, `photo_ecosystem`: chụp N loài thuộc hệ sinh thái). Các loại cũ chấm bằng `diveContribution` của nhiệm vụ hằng ngày (giống hệt), loại chụp loài chấm riêng để không đếm trùng loài qua nhiều lượt (`counted`).
11. **Mỗi lượt lặn xong tối đa MỘT bước của mỗi chương.** Bước sau bắt đầu từ 0 sau lượt đó. Lý do: người chơi đọc lời giao nhiệm vụ mới của nhà khoa học trước khi làm (truyện có nhịp), và không "lướt" hết chương trong một lượt. Bù lại: bước nào cũng làm được ở vùng mở sẵn, lời giao bước sau hiện cùng "Kết quả bước trước".
12. **Idempotent bằng dấu lượt lặn `#<startedAt>` trong `counted`.** Gọi lại cùng lượt → không đổi; chỉ giữ dấu của lượt gần nhất (`counted` không phình; save.ts cắt ở 200 mục). Id loài không bắt đầu bằng `#`.
13. **Mọi chương đã bắt đầu mà chưa xong đều nhận tiến độ** (không chỉ chương `active`). `active` = chương mở gần nhất. Hiện tại chuỗi `requires` khiến thường chỉ có một chương đang làm.
14. **Phải bấm "Bắt đầu chương"** thì lượt lặn mới được tính (lượt lặn trước đó không tính) – để người chơi đọc lời mở đầu.
15. **Mở chương sau khi chương trước xong mọi bước** (không bắt buộc đã nhận thưởng).
16. **File JSON bị bớt bước** (step ≥ số bước) → coi chương đã xong; chương bị xóa khỏi JSON → bỏ qua khi hiển thị, tiến độ trong bộ lưu giữ nguyên.

#### Sự kiện

17. **Khoảng ngày "MM-DD" bao gồm hai đầu, lặp mỗi năm; hỗ trợ khoảng vắt qua năm mới** (khóa theo năm bắt đầu đợt). "02-29" chỉ bật năm nhuận. So sánh chuỗi "MM-DD" nên năm nhuận tự đúng.
18. **"Hôm nay" của sự kiện = giờ máy lúc kết thúc lượt lặn** (không dùng `startedAt`): lượt lặn qua nửa đêm tính cho ngày nổi lên; đồng nhất với ngày giả của chế độ kiểm thử.
19. **Ngày giả `?today=YYYYMMDD` chỉ khi `?test=1`**, đọc một lần lúc nạp trang (các màn khác có thể xóa tham số URL của mình sau đó). Ngày không có thật → bỏ qua.
20. **Nhận thưởng sự kiện bằng nút trên thẻ sự kiện** khi đợt đang diễn ra; xong mà quên nhận → lần mở game đầu tiên sau khi đợt kết thúc **tự trả thưởng** + toast (không mất thưởng).
21. **Báo sự kiện một lần mỗi đợt** (`events.seen["<id>:<năm>"]`), bằng toast khi màn tiêu đề đã hiện (chờ màn tiêu đề thay vì hẹn giờ cố định – game còn tải cảnh Phaser lúc `onAppStart` chạy, hẹn giờ 2 giây thường báo khi người chơi chưa thấy gì).
22. **Thẻ sự kiện là một màn riêng** (nút quay lại về màn tiêu đề hoặc Nhật ký), không phải hộp nổi – giống các màn khác, không chặn menu, vừa 390×844.
23. **Dải sự kiện đặt ngay dưới "Lặn nhanh"** (chỗ App đã chừa), mỗi sự kiện một nút ≥ 48 px, ngày 8/6 có 2 nút. `width:0; min-width:100%` để không nới rộng cột menu (cách của luồng F).

#### Kỹ thuật

24. **`validateChapters(chs, refs)` nhận một đối tượng `StoryRefs`** (loài kèm vùng/tầng/hệ sinh thái, vùng kèm tầng, hệ sinh thái, nhân vật) thay vì `(speciesIds, regionIds)`: bắt được bước không chơi được (ví dụ loài không sống ở vùng ghi trong bước, tầng 3 ở vùng không có tầng 3, không đủ loài cho `photo_ecosystem`).
25. **Lúc nạp, chương/sự kiện/nhân vật hỏng bị bỏ qua** (game vẫn chạy); chương phụ thuộc chương hỏng cũng bị bỏ; bản dev in cảnh báo console. Dữ liệu thật được Vitest kiểm (`src/core/story.test.ts`, `events.test.ts`). Chủ đề không có `story/` hoặc `events.json` → danh sách rỗng (dùng `import.meta.glob` nên không lỗi build).
26. **Một namespace i18n `story`** cho cả cốt truyện lẫn sự kiện (không tách `events.json`) – ít file, khóa `story.event.*`.
27. **Ngày hiển thị bằng `Intl` (`toLocaleDateString` vi-VN / en-GB)** → "1 tháng 6" / "1 June", không viết cứng tên tháng.
28. **Khóa vùng/tầng dùng lại `regionLock` / `tierLock`** (systems/Progress.ts). Chuỗi lý do khóa còn viết cứng tiếng Việt trong file đó – thuộc luồng K.
29. **"Lặn ngay"** qua `maybeOnboarding` rồi `ctx.dive(vùng, tầng)` như Lặn nhanh; vùng/tầng suy từ mục tiêu (`goalTarget`); bị khóa → hiện lý do + nút "Mở bản đồ".
30. **Toast sau lượt lặn:** xong chương (ach), xong bước (good), tiến độ bước (info), tiến độ/xong nhiệm vụ sự kiện. Có thể xếp chồng với toast nhiệm vụ hằng ngày – chấp nhận vì mỗi loại chỉ một dòng.

### Luồng K – Chuỗi giao diện, nút đổi ngôn ngữ

_(gộp từ `docs/luong/QUYET_DINH_K.md`)_

| # | Vấn đề | Lựa chọn | Lý do |
|---|---|---|---|
| 1 | Chuỗi chuyển ra khỏi code đặt ở đâu | 6 namespace MỚI: `app` (App.ts, bản đồ SVG), `meta` (tiêu đề tab, mô tả, nút ngôn ngữ), `classroom` (Classroom.ts + câu hỏi Quiz.ts), `tools` (bảng 🧰 kiểm thử), `info` (bảng chữ trong `src/data/types.ts` + tên rác), `gear` (thiết bị nâng cấp trong `config.ts` + lý do khóa vùng/tầng trong `Progress.ts`) – mỗi cái có `vi/` và `en/` | Hợp đồng GĐ 3: K không thêm khóa vào `vi/<namespace cũ>.json`, không sửa `en/` của namespace cũ (của M). Tên không trùng mảng của chủ đề (`theme`, `species`, `ecosystems`, `achievements`) hay của J (`story`, `events`) – test `namespaceClashes()` kiểm |
| 2 | Chữ đã có sẵn ở namespace cũ (ví dụ "📖 Sổ tay", "Quay lại", "Điểm Nghiên cứu", "Điểm Xanh", "🏆 Thành tựu", "🛠️ Nâng cấp", "🏫 Chế độ lớp học", "Đóng", "LẶN SÂU") | DÙNG LẠI khóa cũ (`title.menu.*`, `common.back/close/researchPoints/greenPoints`, `title.name`) thay vì tạo khóa trùng | Không thêm khóa vào file cũ (chỉ đọc), và khi M dịch xong `en/title.json`, `en/common.json` thì các chỗ này tự sang tiếng Anh, một nguồn chữ duy nhất |
| 3 | Bảng chữ nạp lúc nạp module (`RARITY_INFO`, `DANGER_INFO`, `IUCN_INFO`, `BEHAVIOR_HINT`, `REDBOOK_INFO`, `CONSERVATION_FALLBACK`, `UPGRADES`, `TRASH`, `TIPS`) | Gọi `t()` ngay lúc nạp module, giữ nguyên kiểu/khóa của bảng | Ngôn ngữ cố định trong một lần tải trang (`i18n.ts` đọc trước mọi module); đổi ngôn ngữ = tải lại trang. Không phải đổi chữ ký – Hud/Journal/DiveScene/script câu hỏi dùng như cũ. Thứ tự khóa `BEHAVIOR_HINT` giữ đúng như cũ (Quiz dùng `Object.entries`) |
| 4 | Ghép câu có danh sách ("Cần A và B", "Cần A + B") | Khóa có mẫu riêng `gear.lock.needOne / needAnd / needPlus` thay vì nối bằng chuỗi " và " / " + " | Dịch được sang tiếng Anh tự nhiên ("Requires A and B"); không phụ thuộc khoảng trắng đầu/cuối trong JSON |
| 5 | Chuỗi gốc có khoảng trắng cuối ("✅ Chính xác! ", "Đáp án đúng: ", "…vừa lặn. ") | Khóa không có khoảng trắng; code thêm nút chữ `' '` giữa hai phần | Người dịch hay xóa khoảng trắng cuối; `textContent` hiển thị giữ y nguyên như trước (e2e cũ vẫn qua) |
| 6 | Chú thích HTML tiếng Việt bên trong chuỗi SVG của bản đồ (`<!-- đường đẳng sâu -->`…) | Đổi thành chú thích không dấu (`<!-- isobaths -->`…) | Nằm trong chuỗi nên bị quét như chữ giao diện; không hiển thị cho người chơi |
| 7 | Nhãn bản đồ (tên đảo, biển, thành phố) bằng tiếng Anh | "Hoang Sa Archipelago", "Truong Sa Archipelago" + "(Viet Nam)", "EAST SEA", "Gulf of Tonkin", "VIET NAM", "Ha Noi", "Da Nang", "Ho Chi Minh City", "Phu Quoc", "Con Dao", la bàn "N" | Giữ cách gọi chính thức của Việt Nam (Biển Đông = East Sea, giữ nhãn "(Viet Nam)" dưới hai quần đảo). Nhãn được thoát ký tự XML vì chèn thẳng vào SVG. Ghi vào danh sách bản dịch cần duyệt |
| 7b | Thuật ngữ tiếng Anh | Theo bảng thuật ngữ của luồng M (đã gộp vào phase-3): Tầng = "Zone" (tên tầng của chủ đề "Zone 1 – Sunlight / Zone 2 – Twilight / Zone 3 – Abyss"), "Field Journal", "Research Points", "Green Points", tên bậc IUCN chính thức, "Vietnam Red Data Book", mức nguy hiểm "Extremely dangerous"; chính tả Anh-Anh | Một game, một bộ thuật ngữ – chữ của K và của M nằm cạnh nhau trên cùng màn |
| 8 | Tên tàu "Hải Âu" trong tiếng Anh | Giữ nguyên "Hải Âu" (tên riêng, cũng là chữ vẽ trên thân tàu `src/art/submarine.ts`) | Không đổi tên riêng; "Mini submarine “Hải Âu”" |
| 9 | Định dạng ngày/số khi tiếng Anh | `localeOf()` (`src/core/lang.ts`): `vi` → `vi-VN`, `en` → `en-GB` | en-GB viết ngày/tháng/năm như Việt Nam, học sinh/giáo viên đọc không nhầm (15/01/2026). Áp dụng trong file của K (App.ts thành tựu, Journal.ts kích thước m); `fmt()` của `dom.ts` (không thuộc K) ghi yêu cầu tích hợp |
| 10 | Đổi ngôn ngữ khi URL có `?lang=` | Bấm nút → `saveLang(l)`; lưu được thì BỎ `?lang=` khỏi địa chỉ (nếu không, `?lang=` cũ thắng localStorage) rồi `location.replace`, không có thì `location.reload()`; trình duyệt chặn localStorage → đặt `?lang=<mới>` để vẫn đổi được. Mọi tham số khác (`?test=1`, `?research=1`, `#…`) giữ nguyên | Đúng cơ chế "đọc ngôn ngữ một lần lúc mở trang" của agent chính. Logic thuần trong `src/core/lang.ts` (`langSwitchUrl`, có Vitest). URL không có `?lang=` thì trả lại y nguyên từng ký tự (URLSearchParams ghi lại có thể đổi cách mã hóa) |
| 11 | Bấm lại đúng ngôn ngữ đang dùng | Không làm gì, trừ khi URL có `?lang=` (khi đó lưu + bỏ tham số) | Tránh tải lại vô ích |
| 12 | Nhãn hàng ngôn ngữ trong Cài đặt | Song ngữ: "🌐 Ngôn ngữ (Language)" / "🌐 Language (Ngôn ngữ)"; tên ngôn ngữ luôn viết bằng chính ngôn ngữ đó ("Tiếng Việt", "English") ở cả hai bản | Người không đọc được ngôn ngữ hiện tại vẫn tìm ra nút đổi |
| 13 | Nút trên màn tiêu đề | Nhóm nhỏ "🌐 VI / EN" đặt ngay dưới logo, trên menu (nút cao 44 px, `aria-pressed`, `lang` cho trình đọc màn hình) | Dễ thấy, không che menu, vừa 390×844 (e2e kiểm vị trí giữa logo và menu, không tràn ngang). Không đặt góc trên phải vì đè dải cam "CHẾ ĐỘ KIỂM THỬ" và chữ "GAME GIÁO DỤC" trên điện thoại. Hàng Cài đặt xuống dòng (nhãn một dòng, hai nút dòng dưới) khi màn ≤ 600 px |
| 14 | `index.html` | Giữ bản tiếng Việt tĩnh (`<html lang="vi">`, `<title>`, mô tả) làm mặc định trước khi JS chạy; `src/main.ts` đặt lại `lang`, `document.title`, mô tả theo `getLang()` ngay khi nạp | HTML tĩnh không đọc được ngôn ngữ; tiếng Việt là mặc định. Mô tả dùng `{n}` = số loài của chủ đề (bản tiếng Việt vẫn ra "46 loài") |
| 15 | Chữ chỉ dành cho dev | Để nguyên: lỗi nội bộ/console (`src/art/rasterize.ts`, `src/art/species/index.ts`, `src/core/backup.ts`, `src/ui/lesson/pwa.ts`, `src/ui/teacher/testHook.ts`), CSV nghiên cứu `src/core/metrics.ts`, kiểm tra dữ liệu `src/core/prepost.ts` | Đề bài cho phép; không thuộc file của K. Liệt kê trong YEU_CAU_TICH_HOP_K.md để agent chính quyết |
| 16 | Bảng công cụ kiểm thử (`?test=1`) có cần dịch không | Có dịch (namespace `tools`) | Là giao diện hiện ra (giáo viên/nhóm dùng thử, e2e dùng); rẻ, và quét "không còn chuỗi tiếng Việt" áp cho mọi file của K |
| 17 | Test `scripts/questions/generate.test.ts` (luồng H, không thuộc K) đọc thẳng `src/systems/Quiz.ts` để đối chiếu nguyên văn câu an toàn | Chép 4 câu an toàn vào một CHÚ THÍCH trong Quiz.ts (có ghi chú lý do) để test đó vẫn qua; yêu cầu agent chính đổi test sang đọc `src/data/i18n/vi/classroom.json` rồi xóa chú thích | Không được sửa file của luồng khác; `npx vitest run` phải qua hết. Quét chuỗi của K bỏ qua chú thích nên không vi phạm |
| 18 | File của K có dòng CRLF (`App.ts`, `Classroom.ts`, `vnmap.ts`) | Giữ CRLF như cũ | Diff nhỏ, gộp nhánh không xung đột cả file |
| 19 | Không định dạng lại (prettier) các file `src/ui`, `src/systems`, `src/data` vốn chưa theo prettier | Chỉ chạy `prettier --write` cho file của K trong `src/core` và `tests` | Đúng lệnh kiểm tra bắt buộc (`src/core scripts tests`); tránh diff lớn, khó gộp với luồng khác |

### Luồng L – Khung chủ đề dùng lại, thêm loài bằng JSON + ảnh

_(gộp từ `docs/luong/QUYET_DINH_L.md`)_

Người dùng vắng mặt (AFK). Các quyết định dưới đây L tự đưa ra; mỗi mục ghi lý do và cách đổi nếu cần.

#### Q1. Hình từ file: SVG làm một lớp "thân"; PNG/WebP nhúng data URL

**Quyết định.** File `art/<id>.svg` / `.webp` / `.png` được dựng thành `CreatureArt` có **đúng một lớp `body`**. Ảnh raster được nhúng vào bundle bằng `import.meta.glob(..., { query: '?inline' })` (data URL).

**Lý do.**
- Thẻ Sổ tay dùng `<img src="data:image/svg+xml…">`, mà ảnh trong data URL SVG **không được tải file ngoài**. Rasterize trong cảnh lặn cũng cần ảnh có sẵn đồng bộ (`composeSvg` → canvas).
- Data URL chạy đúng ở cả hai chỗ, không cần sửa engine (`CreatureView`, `rasterize`, `Journal`).
- Một lớp thân đủ để Rope uốn lượn cả hình (`fish`/`eel`/`mammal`). Lớp vây/mắt riêng chỉ có ở hình vẽ bằng code (`.ts`), không suy được từ một file phẳng.

**Hệ quả.**
- Ảnh PNG/WebP làm bundle nặng thêm đúng bằng cỡ file. Validator vì vậy cảnh báo khi > 300 KB, báo lỗi khi > 1 MB, và khuyên cạnh dài ≤ 1024 px.
- JPG/GIF bị từ chối vì không có nền trong suốt (GIF chỉ có 1 bit trong suốt và hay có viền).

#### Q2. Thứ tự ưu tiên `.ts → .svg → .webp → .png → hình tạm`

- Hình vẽ bằng code luôn thắng, nên 46 loài Biển Việt không đổi gì.
- SVG đứng trước ảnh raster vì nét hơn và nhẹ hơn.
- Có **hai** file cùng id (ví dụ `.svg` và `.png`): `pickArtFiles` chọn theo thứ tự trên và validator cảnh báo "trùng", không báo lỗi.

#### Q3. Làm sạch SVG thay vì chỉ từ chối

Engine **tự bỏ** `<script>`, `<foreignObject>`, thuộc tính `on…`, `href`/`url()` trỏ ra ngoài (chỉ giữ `#id` và `data:image/…`). Validator báo **lỗi** cho đúng những thứ đó.

**Lý do.** SVG được chèn vào DOM khi đo `getBBox` (rasterize), nên phải an toàn ngay cả khi người thêm loài chưa chạy `check:theme`. Lỗi trong `check:theme` giúp họ biết hình đã bị cắt bớt.

**Không** bỏ `<style>`, mà chỉ cảnh báo (`@import` trong `<style>` thì là lỗi). CSS trong SVG chạy được, và `#id` trong CSS cũng được thêm tiền tố (Q4). Tuy vậy, selector theo thẻ/lớp (`path { … }`, `.a { … }`) có thể "rò" sang hình khác khi nhiều hình cùng nằm trong SVG đo chung.

#### Q4. Thêm tiền tố `<id loài>__` cho mọi id trong SVG

Rasterize đo nhiều loài trong **một** SVG ẩn dùng chung. Hai file cùng có `id="grad"` sẽ khiến `url(#grad)` của loài sau trỏ nhầm gradient của loài trước. `prefixSvgIds` đổi `id`, `url(#…)`, `href="#…"`. Người vẽ không cần biết quy tắc đặt id.

#### Q5. Thông số `"art"` trong species.json là tùy chọn; trường sai bị bỏ qua

- Loài không có `"art"` vẫn chạy. Kiểu chuyển động mặc định suy từ `behavior`: `static`/`buried`/`camouflage` → `static`, còn lại → `fish`.
- Trường sai kiểu thì engine dùng mặc định (không làm hỏng game) và validator báo **lỗi**, để CI bắt được.
- `facing: "left"` lật bằng `<g transform="translate(w 0) scale(-1 1)">`. Không đổi engine; mọi hình vẫn theo quy ước "đầu quay phải".
- `lengthUnits` mặc định = chiều rộng khung (con vật kín ngang khung).

#### Q6. Kiểu `species.json` không đổi; `art` đọc qua ép kiểu

L không được sửa `src/core/types.ts` (Species), nên registry đọc `(sp as { art?: unknown }).art` rồi kiểm bằng `parseArtSpec`.

**Đề xuất cho agent chính:** thêm `art?: SpeciesArtSpec` vào `Species` khi tích hợp. Kiểu này đã có sẵn trong `src/theme/art-file.ts`.

#### Q7. Validator thuần + bộ đọc Node riêng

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

#### Q8. Validator đối chiếu với code engine bằng cách đọc file nguồn

- id thành tựu có luật: đọc `src/systems/Achievement.ts`.
- id nâng cấp: đọc `src/config.ts`.
- `C_REGION_IDS`: đọc `firestore.rules`.

Cả ba đọc bằng biểu thức chính quy trong `scripts/theme/load.ts`, không import, vì `Achievement.ts` kéo theo Save/Phaser.

**Rủi ro:** định dạng nguồn đổi thì parser trả rỗng. Khi đó validator chỉ bỏ qua bước đối chiếu (không báo lỗi giả). `check-theme.test.ts` có test đảm bảo parser đọc được nguồn hiện tại.

#### Q9. Màu nước/đáy, vị trí bản đồ, luật mở khóa nằm trong `theme.json`

- Mọi trường đều tùy chọn và có mặc định. Mặc định là nước miền Trung; vùng `defaultRegion` luôn mở, vùng khác không có luật thì mở luôn.
- `bien-viet/theme.json` chép **đúng** các giá trị đang cứng trong `style-bible.ts`, `vnmap.ts`, `Progress.ts`, nên khi tích hợp, hành vi Biển Việt giữ nguyên.
- Luật mở khóa chỉ hai dạng: số loài đã ghi nhận + cấp nâng cấp. Đủ diễn đạt luật hiện tại; dạng phức tạp hơn (mở theo loài cụ thể, theo nhiệm vụ) để sau.
- L chỉ được sửa môi trường dự phòng (`src/art/environment/index.ts`), nên chỉ phần đó dùng màu của chủ đề ngay. Bản đồ, màu nước cảnh lặn và luật mở khóa đã có dữ liệu + hàm, còn chờ tích hợp (`YEU_CAU_TICH_HOP_L.md` mục 1–3).

#### Q10. Chủ đề mẫu `mau-chu-de` không chứa kiến thức khoa học

- 3 loài "Loài mẫu A/B/C", mọi trường khoa học để `CAN_XAC_MINH`, `needsVerification: true`, ngân hàng câu hỏi/ảnh thật/kiểm tra trước-sau rỗng.
- Hình là hình khối đơn giản tự vẽ, không mô phỏng loài thật.
- Màu nước, đáy và tọa độ bản đồ là giá trị **minh họa**. Tọa độ đặt gần TP.HCM chỉ để chấm nằm trong khung bản đồ.

**Lý do.** Đây là khuôn để chép. Nội dung giả mà trông như thật dễ bị giữ lại nhầm.

#### Q11. PNG mẫu sinh một lần, không có script sinh

`loai_mau_c.png` (384×192, RGBA) được vẽ từ một SVG nháp bằng `sharp` (đã có trong node_modules), rồi commit thẳng. Mục đích là có một ảnh raster thật để test đường PNG. Không thêm script vì ảnh không cần sinh lại.

#### Q12. E2E chủ đề mẫu dùng config Playwright riêng; build vào `dist/_theme-<id>`

- `playwright.theme.config.ts` build bằng `VITE_THEME` vào thư mục riêng (`dist/` đã bị gitignore). Bản build mặc định và các e2e khác vì thế không bị ghi đè.
- Config đặt biến `LAN_SAU_THEME_E2E`. `tests/e2e/theme.spec.ts` tự **bỏ qua** khi chạy bằng config mặc định, vì config mặc định đang build bien-viet.
- Cổng mặc định là 4313, theo yêu cầu.
- Thời gian chờ webServer là 600 s (config mặc định dùng 240 s). Khi nhiều nhánh chạy e2e song song, bước PWA `closeBundle` từng mất 185 s, khiến config mặc định hết giờ chờ.

`playwright.theme.config.ts` là **file mới** ở gốc. Nó không có tên trong bảng sở hữu, nhưng nhiệm vụ 3 ("chủ đề mẫu… có lượt Playwright cổng 4313") cần đến nó, và nó không đụng file của ai. Agent chính chỉ cần thêm tên file vào `include` của tsconfig (`YEU_CAU_TICH_HOP_L.md` mục 13).

E2E chủ đề mẫu chỉ phủ phần L làm: màn tiêu đề, Sổ tay hiện hình từ file, cảnh lặn dựng texture SVG/PNG đúng kiểu uốn. **Không** phủ bản đồ / lớp học / tiết học vì các màn đó còn lỗi tới khi tích hợp mục 1, 4, 5. Phép thử lặn đi thẳng bằng công cụ test (`[data-jump]`), không qua bản đồ.

#### Q13. `with-theme.ts`: tsconfig tạm thay vì sửa tsconfig gốc

Ngoài Vite, `@theme` lấy từ `paths` của `tsconfig.json`, luôn trỏ `bien-viet`. Chỉ đặt `VITE_THEME` là chưa đủ: script đọc loài của bien-viet nhưng lại ghi vào thư mục chủ đề kia.

`with-theme.ts` tạo một tsconfig tạm (`extends` gốc, đổi `@theme/*`) rồi gọi `tsx --tsconfig`, nên không phải sửa `tsconfig.json` (không thuộc L) và mỗi lần chạy độc lập. Đã kiểm: `SPECIES` đọc từ `mau-chu-de`.

#### Q14. Không sửa `species.json` của bien-viet

Đúng yêu cầu. Validator cảnh báo các trường `CAN_XAC_MINH` của bien-viet (chỉ cảnh báo), nhưng L không đụng nội dung.

### Luồng M – Bản dịch tiếng Anh

_(gộp từ `docs/luong/QUYET_DINH_M.md`)_

Người dùng vắng mặt (AFK) – các quyết định dưới đây do agent luồng M tự đưa ra, ghi lại để nhóm xem và đổi nếu muốn. Bảng thuật ngữ đầy đủ: `docs/BAN_DICH_CAN_DUYET.md` mục 5.

| # | Quyết định | Lý do | Đổi lại thế nào |
|---|---|---|---|
| 1 | **Giữ tên game "Lặn Sâu"** (cả "LẶN SÂU"), chỉ dịch phụ đề: "VIETNAM SEA FIELD JOURNAL" / "Lặn Sâu: Vietnam Sea Field Journal". | Tên thương hiệu; nhóm chưa có tên tiếng Anh chính thức. | Sửa `title.name`, `class.cert.brand`, `class.card.*`, `trust.parents.title/intro`… |
| 2 | **Sổ tay → Field Journal**. Tiêu đề màn Sổ tay rút từ "Vietnam Sea Field Journal" thành **"📖 Field Journal"** (bản tiếng Việt: "📖 Sổ tay Biển Việt"). | Xem thử trên điện thoại 390 px: tiêu đề dài bị bẻ 4 dòng, đè nút "The East Sea needs them". | `journal.title` |
| 3 | **Tầng → Zone**: Zone 1 – Sunlight, Zone 2 – Twilight, Zone 3 – Abyss; chip lặn nhanh "T1" → "Z1". | Cách gọi các tầng nước quen thuộc trong tiếng Anh (sunlight/twilight zone); "Abyss" sát nghĩa "Vực thẳm". | `theme.tier.*`, `controls.quickdive.tier`, mọi chuỗi có "Zone" |
| 4 | **Vịnh Bắc Bộ → Gulf of Tonkin**, **Biển Đông → East Sea**; địa danh nhỏ giữ tiếng Việt có dấu (Hạ Long, Côn Đảo, Phú Quốc, Hoàng Sa – Trường Sa, Quan Lạn, Vân Đồn, Quảng Ninh, Bạch Long Vĩ, Cô Tô, Kiên Giang). | Hai vùng nước lớn có tên tiếng Anh thông dụng; "East Sea" là cách gọi Biển Đông trong văn bản tiếng Anh của Việt Nam. Địa danh nhỏ giữ đúng yêu cầu. | `theme.region.bac_bo.*`, `lesson.task(Desc).bac_bo_3_loai`, `achievements.explorer_bac_bo`; "East Sea" trong `journal.*`, ecosystems, species |
| 5 | Tên vùng: Central Vietnam Sea / Southern Vietnam Sea / Offshore Waters; **nhãn ngắn** North / Central / South / Offshore. | Nhãn ngắn hiện trên bản đồ và tab Sổ tay – cần ngắn. | `theme.region.*` |
| 6 | **Đại từ**: "em", "bạn" (học sinh) và "thầy cô" (trang giáo viên) → "you"; "giáo viên" trong trang học sinh → "your teacher". Giọng thân thiện cho học sinh; trang giáo viên, phụ huynh, quyền riêng tư trang trọng. | Tiếng Anh không phân biệt vai như tiếng Việt. | – |
| 7 | **Số ít/số nhiều**: i18n chưa hỗ trợ dạng số nhiều → viết câu không phụ thuộc số khi số có thể là 1 ("Times photographed: {n}", "×{n}", "{n}-day streak", "{n} min", "Questions: {n}", "Errors: {n}"…). Riêng nhiệm vụ có khóa đuôi `_1` (`stars3_1`, `dives_t2_1`, `no_coral_1`, `night_1`) viết số ít vì số lượng cố định là 1 trong `missions.json`. | Xem thử thấy "Photographed 1 times", "Dive 1 times". | Nếu sau này i18n có số nhiều (ví dụ `Intl.PluralRules`), viết lại các chuỗi này tự nhiên hơn. |
| 8 | **Quyền riêng tư / thư phụ huynh**: thêm một câu ghi chú bản tiếng Anh là **bản tham khảo, bản tiếng Việt là chính** vào `trust.privacy.lead2`, `trust.parents.howTo` (giáo viên đọc trước khi in). Không thêm/bớt cam kết nào khác. | Theo yêu cầu "không đổi nghĩa pháp lý… ghi chú nếu hợp lý"; không được thêm khóa mới nên ghép vào chuỗi sẵn có. | Bỏ câu cuối của hai chuỗi đó. |
| 9 | `controls.danger.realLife`: "call emergency services (115 in Vietnam)". | Người đọc nước ngoài không biết 115 là số cấp cứu – vẫn đúng ý gốc. | Sửa chuỗi. |
| 10 | Lỗi CSV `teacher.csvErr.answer_tf`: ví dụ "T,F,T,F" thay cho "Đ,S,Đ,S"; giữ nguyên tên cột `ma_loai`, `cau_hoi` và mã `mcq4`, `nhan_biet`… | Bộ đọc CSV (`src/core/quiz/csvImport.ts`) chấp nhận `t/true/f/false`; tên cột và mã là giá trị máy đọc, không được dịch. | – |
| 11 | Ví dụ trong chuỗi đổi cho hợp tiếng Anh: biệt danh "So 07" → "No 07"; tên file "may-01.csv" → "device-01.csv"; đáp án mẫu "cá hề \| cá khoang cổ" → "clownfish \| clown anemonefish"; "1,7 m" → "1.7 m". | Ví dụ, không phải dữ liệu. | – |
| 12 | Loài: **không thêm `nameVi`** vào bản dịch – tên tiếng Anh hiển thị lấy từ `nameEn` có sẵn (cả 46 loài đều có, không thấy tên nào sai rõ ràng). Dịch cả trường `visual` (mô tả cho người vẽ, kể cả chỉ dẫn vẽ của cá nhám voi). | Theo yêu cầu đề bài. | Thêm `"nameVi": "…"` vào mục loài trong `i18n/en/species.json`. |
| 13 | Câu gốc có thể chưa chuẩn (ví dụ cá đèn lồng "mang carbon xuống đáy biển") vẫn **dịch sát gốc**, đưa vào danh sách cần duyệt – không tự sửa nghĩa. | Nguyên tắc "không thêm kiến thức"; sửa khoa học là việc của người duyệt, sửa cả hai bản. | `docs/BAN_DICH_CAN_DUYET.md` mục 4 |
| 14 | Chính tả **Anh-Anh** (colour, licence, recognise, rumour, metres, tonnes…). | Phổ biến trong giáo trình tiếng Anh ở Việt Nam; thống nhất một kiểu. | Đổi đồng loạt nếu nhóm thích Anh-Mỹ. |
| 15 | Chuỗi `pages.sources.reviewNote` giữ đường dẫn `src/data/reviewers.json` như bản tiếng Việt (dù file nay ở `src/themes/bien-viet/reviewers.json`). | Dịch trung thành; sửa đường dẫn phải sửa cả hai bản – ghi yêu cầu tích hợp. | `docs/luong/YEU_CAU_TICH_HOP_M.md` |
| 16 | Test kiểm tra **chặt hơn yêu cầu**: ngoài khóa/tham số/chữ có dấu còn so **emoji**, **mọi con số** và khoảng trắng đầu/cuối giữa hai bản. | Bảo đảm bản dịch không thêm/bớt/đổi số liệu khoa học. | `src/data/i18n/i18n-en.test.ts` |
| 17 | Danh sách namespace trong test **khai báo cứng** (14 mảng); namespace mới của luồng K/J không bị test này kiểm. | Tránh đụng việc song song của luồng K. | Thêm tên mảng vào `UI_NAMESPACES` khi muốn test luôn mảng mới. |

<!-- END CAC_LUONG_GD3 -->

## Ảnh chụp nét (01/12/2026)

| Quyết định | Lý do | Đổi lại thế nào |
|---|---|---|
| Lúc bấm chụp, vẽ lại đúng vùng khung ngắm ở 1200×840 (chất lượng thấp 900×630) thay vì cắt ảnh màn hình rồi phóng to. Hình SVG trong khung được vẽ lại ở cỡ lớn, game đứng tối đa 0,9 giây dưới chớp đèn. | Ảnh cũ lưu 300×210 nên mờ khi hiện to. | `PHOTO_SIZE` trong `src/core/photoTiles.ts`, `PHOTO_DETAIL_MS` trong `src/scenes/DiveScene.ts` |
| Bộ lưu chính chỉ giữ ảnh nhỏ 480×336; ảnh nét nằm trong IndexedDB trên máy (`src/systems/PhotoStore.ts`), không gửi đi đâu, xóa cùng "Xóa dữ liệu lưu". Mã sao lưu không mang ảnh nét. | Không làm đầy localStorage, không đổi dạng bộ lưu. | – |
| Ảnh đã chụp trước bản này giữ nguyên độ nét cũ; chụp lại với số sao bằng hoặc cao hơn thì được thay. | Không có dữ liệu để dựng lại ảnh cũ. | – |
