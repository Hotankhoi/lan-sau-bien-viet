# Lặn Sâu: Sổ tay Biển Việt

🎮 **Chơi ngay:** https://hotankhoi.github.io/lan-sau-bien-viet/ · 🇬🇧 **English edition:** https://hotankhoi.github.io/lan-sau-bien-viet/en/

> **Deep Dive: Vietnam Sea Field Journal** (English) – a browser-based educational game. You are a research diver exploring four sea regions of Vietnam across three depth zones, **photographing** (never catching) 46 real marine species and recording them in your Field Journal, with IUCN status, safety notes, conservation messages and real photos (41 of 46 species, openly licensed). It includes story chapters, seasonal events, and tools for teachers (lessons by link, projector mode, pre/post tests; online classes and quizzes need a Firebase project, which is not connected yet). The English edition at `/en/` is fully in English (interface, species data, question bank, teacher tools, CSV files); progress is shared with the Vietnamese edition. Translations were drafted with AI and are awaiting human review. Runs on laptops, tablets and phones; works offline after the first visit.

Game giáo dục 2D chạy trên trình duyệt: người chơi là thợ lặn nghiên cứu, lặn khám phá 4 vùng biển Việt Nam (Bắc Bộ, miền Trung, miền Nam, khơi xa) qua 3 tầng độ sâu, **chụp ảnh** (không bắt) 46 loài sinh vật biển, ghi vào Sổ tay. Toàn bộ hình ảnh được vẽ bằng mã (SVG + WebGL), âm thanh tạo bằng Web Audio. Chơi được trên máy tính và máy tính bảng/điện thoại (cảm ứng).

## Chạy trên máy

Cần cài [Node.js](https://nodejs.org) bản 20 trở lên.

```bash
npm install
```

```bash
npm run dev
```

Mở trình duyệt tại địa chỉ hiện ra (thường là http://127.0.0.1:5173/lan-sau-bien-viet/).

## Đưa lên mạng (GitHub Pages)

Repo đã có sẵn `.github/workflows/deploy.yml`: mỗi lần push lên nhánh `main`, GitHub tự chạy `npm ci` + `npm run build` rồi đưa thư mục `dist/` lên GitHub Pages.

- **Lần đầu duy nhất:** trên GitHub vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
- Theo dõi tiến trình ở tab **Actions** của repo; xong sẽ có link chơi ở trên.
- Game cấu hình `base: '/lan-sau-bien-viet/'` trong `vite.config.ts`. Nếu đổi tên repo thì sửa dòng này cho khớp.
- Xem thử bản build trên máy: `npm run build` rồi `npm run preview`, mở `http://127.0.0.1:4173/lan-sau-bien-viet/`.

## Điều khiển

| Hành động | Bàn phím / chuột | Cảm ứng |
|---|---|---|
| Bơi | W A S D / phím mũi tên | Joystick bên trái |
| Bơi nhanh | Giữ Shift | Nút "Tăng tốc" |
| Ngắm máy ảnh | Giữ Space / chuột phải | **Chạm vào sinh vật** (khung bám theo), hoặc giữ nút 📷 |
| Chụp | Thả Space / click trái khi đang ngắm | **Chạm lần nữa**, hoặc thả nút 📷 · chạm chỗ trống = thôi ngắm |
| Quét sinh vật ngụy trang | E | Nút "Quét" |
| Bật/tắt đèn | F | Nút "Đèn" |
| Nổi lên | Giữ Q 1 giây | Giữ nút "Nổi lên" |
| Sổ tay | Tab / J | Nút "Sổ tay" |
| Tạm dừng | Esc / P | Nút ⏸ dưới ô độ sâu |

- Khung ngắm tự co giãn theo cỡ sinh vật (ống kính macro cho khung nhỏ hơn); lúc đang ngắm, sinh vật trong khung bơi chậm lại một nửa. Mọi nút cảm ứng ≥ 48 px.
- Sao của ảnh: 1★ chụp được · 2★ sinh vật ở giữa khung, đủ lớn, không bị che · 3★ thêm "khoảnh khắc đặc biệt" theo kiểu hành vi (ví dụ cá bơi đàn: ≥ 3 con trong khung; sinh vật vùi cát: đang nhô lên). Tổng mục tiêu 46 × 3 = 138★.
- Lần đầu bấm "Lặn ngay" có hướng dẫn nhanh 5 trang (có nút Bỏ qua; xem lại ở Cài đặt → "Hiện lại hướng dẫn"). Điện thoại để dọc thì có dải gợi ý xoay ngang.
- Mỗi ngày bãi lặn sắp xếp khác nhau; 18:00–5:59 theo giờ máy là ban đêm. "Tin đồn hôm nay" (🎯 Mục tiêu) là một loài hiếm dễ gặp hơn trong ngày.

## Chế độ lớp học

Ở màn hình tiêu đề bấm **🏫 Chế độ lớp học**: giáo viên chọn một vùng biển đã mở và tầng độ sâu → học sinh lặn một lượt → sau khi nổi lên làm **5 câu trắc nghiệm** sinh tự động từ chính các loài vừa ghi nhận (tên loài, mức nguy hiểm, tình trạng bảo tồn, "Bạn có biết?", kỹ năng an toàn) → hiện điểm và đáp án có giải thích để cả lớp thảo luận. Câu hỏi lấy trực tiếp từ `src/themes/bien-viet/species.json` nên khi đội sửa dữ liệu thì câu hỏi tự đổi theo.

## Tiết học theo link, chiếu chung, bài kiểm tra (giai đoạn 1)

| Địa chỉ (thêm vào sau `/lan-sau-bien-viet/`) | Dùng để |
|---|---|
| `?mode=lesson&task=<id>&class=<mã lớp>&minutes=15` | Học sinh mở là vào thẳng nhiệm vụ tiết học, có đồng hồ đếm ngược và bảng tổng kết + 5 câu hỏi. Giáo viên tạo link và mã QR ở nút **⏱️ Tạo tiết học** trên màn tiêu đề. Mã nhiệm vụ: `src/themes/bien-viet/lesson-tasks.json`. |
| `?mode=projector` | Chiếu chung cả lớp: "Đây là loài gì?", phím Space/Enter/mũi tên để hiện đáp án, sang câu. |
| `?mode=pretest` / `?mode=posttest` | Bài kiểm tra trước/sau 10 câu cố định (`src/themes/bien-viet/prepost-questions.json`, tạo bằng `npx tsx scripts/prepost/build-prepost.ts [--write\|--doc]`). Không ghi tên; kết quả lưu trên chính máy đó. |
| `?research=1` | Hiện nút **📊 Xuất dữ liệu thử nghiệm** (CSV mở được bằng Excel, chỉ số liệu ẩn danh trên máy này). |

- Tài liệu giáo viên (**bản nháp, cần giáo viên bộ môn duyệt**): `docs/giao-vien/`.
- Người thẩm định nội dung: `src/themes/bien-viet/reviewers.json` (đang trống → mọi loài hiện "Đang chờ thẩm định").
- Game cài được như ứng dụng (PWA) và chơi tiếp khi mất mạng sau lần tải đầu.
- **🎯 Mục tiêu**: nhiệm vụ hằng ngày, chuỗi ngày chơi, huy hiệu, cửa hàng Điểm Xanh, "Rạn san hô của tôi". **Cài đặt → Sao lưu / Khôi phục**: mã sao lưu để chuyển tiến trình sang máy khác.
- Chơi một mình: không tài khoản, không chat, không quảng cáo, không gửi dữ liệu đi đâu. Chỉ khi học sinh **vào lớp** (giai đoạn 2, bên dưới) game mới gửi biệt danh + tiến trình lên máy chủ của lớp – xem trang **🔒 Quyền riêng tư** trong game.

## Lớp học trực tuyến (giai đoạn 2)

Dùng **Firebase** gói miễn phí Spark (Firestore + Authentication, không Cloud Functions). Dự án Firebase của nhóm là `lansau-cc9d8`, cấu hình ở `src/services/config.ts` (cách tạo và đổi: `docs/HUONG_DAN_KY_THUAT.md` mục 7.6). Khi không có cấu hình, hoặc ở chế độ kiểm thử `?test=1`, "Lớp của em" và "Trang giáo viên" báo **"Chưa kết nối máy chủ lớp học"**; mọi phần chơi một mình vẫn dùng bình thường.

| Địa chỉ (thêm vào sau `/lan-sau-bien-viet/`) | Dùng để |
|---|---|
| `?mode=teacher` (hoặc nút **👩‍🏫 Trang giáo viên**) | Giáo viên đăng nhập Google → tạo lớp (mã 6 ký tự + QR), đặt mục tiêu chung, bật/tắt bảng xếp hạng giữa các lớp; tạo đề từ ngân hàng 278 câu / câu tự soạn / file CSV (`docs/giao-vien/mau-cau-hoi.csv`); xem kết quả, câu sai nhiều nhất, cờ "nghi bấm bừa", xuất CSV; xóa lớp. |
| `?join=<MÃ>` (hoặc nút **🧑‍🎓 Lớp của em**) | Học sinh vào lớp bằng mã + **biệt danh** (không đăng nhập, không tên thật): thanh tiến độ cả lớp, cổ vũ bằng biểu tượng soạn sẵn, bảng xếp hạng giữa các lớp, bài của lớp, chứng nhận "Nhà nghiên cứu biển nhí", rời lớp. |
| `?mode=homework&join=<MÃ>&quiz=<id>` | Bài về nhà: lặn 10 phút rồi làm bài, kết quả gửi giáo viên. |
| `?challenge=<loài>&stars=<1–3>` | Link thách đấu (chỉ có loài + số sao, không thông tin cá nhân). |
| `?mode=privacy` / `?mode=parents` | Trang Quyền riêng tư / Thư gửi phụ huynh (in được). |

- Lặn cũng có thử thách mới: oxy, loài nhút nhát bỏ chạy khi lao tới, không chạm san hô, tầng 3 tối có đèn, dòng chảy, **Lặn nhanh** tới tầng đã khám phá, loài bí ẩn mở khóa từ tiết học.
- Thử máy chủ trên máy (không cần dự án Firebase thật; cần Java 11+): `npm run emu` (bật Firebase Emulator Auth + Firestore), rồi ở cửa sổ khác `VITE_FIREBASE_EMULATOR=1 npm run dev`. Kiểm thử: `npm run test:rules` (Security Rules + backend), `npm run e2e:emu` (toàn luồng giáo viên → học sinh → kết quả → CSV).

## Nhật ký thám hiểm, sự kiện theo mùa, tiếng Anh (giai đoạn 3)

- **📜 Nhật ký thám hiểm** (màn tiêu đề): cốt truyện theo chương cùng Tiến sĩ Lam (nhà sinh học biển, nhân vật hư cấu). Chương 1 "Những mảng san hô trắng" – điều tra tẩy trắng san hô; chương 2 về đồng cỏ biển, mở khi xong chương 1. Mỗi bước là một nhiệm vụ khi lặn (chụp loài, nhặt rác, lặn không chạm san hô…), xong chương nhận Điểm Xanh + danh hiệu. Nội dung khoa học đang chờ chuyên gia duyệt (`CAN_XAC_MINH`).
- **Sự kiện theo mùa**: Tuần lễ Biển và Hải đảo Việt Nam (1–8/6) và Ngày Đại dương Thế giới (8/6) – dải sự kiện trên màn tiêu đề, nhiệm vụ riêng, thưởng mỗi năm một lần. Thử trước ngày: `?test=1&today=20270603`.
- **Tiếng Anh**: nút **🌐 VI / EN** dưới logo hoặc **Cài đặt → Ngôn ngữ (Language)**; hoặc thêm `?lang=en`. Bản dịch do AI viết, chờ người duyệt (`docs/BAN_DICH_CAN_DUYET.md`).
- **Bản tiếng Anh riêng `/en/`** (cho người chơi, ban giám khảo nước ngoài): https://hotankhoi.github.io/lan-sau-bien-viet/en/ – mở là tiếng Anh ngay (tiêu đề tab, `<html lang="en">`, manifest "Deep Dive"), cài được như ứng dụng, chơi được khi mất mạng. Nút **VI** chuyển sang bản tiếng Việt, **EN** về `/en/`; hai bản **chung một bộ lưu** (đổi qua lại không mất tiến trình). Tiếng Anh có đủ: giao diện, dữ liệu 46 loài, cốt truyện, sự kiện, ngân hàng 278 câu hỏi và bài kiểm tra trước/sau (`questions.en.json`, `prepost-questions.en.json` – sinh bằng `npm run questions:en`; câu trả lời ngắn nhận cả đáp án tiếng Anh lẫn tiếng Việt), trang giáo viên, file CSV (mẫu câu hỏi, kết quả), tên file tải về. Link lớp học / bài về nhà / thử thách do người dùng tiếng Anh tạo trỏ về `/en/`. Giữ nguyên tiếng Việt có chủ đích: tên game "Lặn Sâu" ở dòng nhỏ trên logo, nút "Tiếng Việt", tên tàu "Hải Âu" (kèm nghĩa "Seagull"), tên sách "Sách Đỏ Việt Nam" (kèm bản dịch), file CSV thử nghiệm cho nhóm nghiên cứu.
- **Khung dùng lại**: nội dung (loài, vùng, hệ sinh thái, câu hỏi, nhiệm vụ, huy hiệu, cốt truyện, sự kiện, hình vẽ, chữ của chủ đề) nằm trong một thư mục `src/themes/<id>/`; thêm loài chỉ cần sửa `species.json` + một file hình `art/<id>.svg|png|webp`. Chủ đề khác build bằng `VITE_THEME=<id> npm run build` (xem `docs/HUONG_DAN_KY_THUAT.md` mục 10–12; chủ đề mẫu: `src/themes/mau-chu-de/`).

## Việc đội dự án cần làm

1. **Điền thông tin nhóm** vào `src/data/credits.json` (tên nhóm, trường, thành viên, giáo viên hướng dẫn) – hiện ở màn hình "Nguồn dữ liệu & Kê khai AI".
2. **Kiểm chứng dữ liệu khoa học** các loài có `"needsVerification": true` trong `src/themes/bien-viet/species.json` (chạy `npm run validate:data` để xem danh sách) và các mục trong `docs/NOI_DUNG_CAN_XAC_MINH.md`.
3. ~~**Duyệt ảnh thật**~~ – đã xong 27/11/2026 (41 ảnh `verifiedByHuman: true`). Ảnh mới thêm sau này vẫn phải duyệt ở `docs/DUYET_ANH.html`.
4. **Duyệt câu hỏi** bài kiểm tra trước/sau (`reviewed: false`) và tài liệu giáo viên.
5. Nếu muốn có nút **Báo lỗi nội dung**: điền email của nhóm/giáo viên (không dùng email học sinh) vào `contentReportEmail` trong `src/data/contact.json`.
6. **Chơi thử** trên laptop và máy tính bảng, ghi lại góp ý.
7. ~~**Tạo dự án Firebase**~~ – đã tạo và gắn cấu hình 30/11/2026. Còn phải **thêm `hotankhoi.github.io` vào Authorized domains** và thử một vòng thật (tạo lớp, vào lớp, nộp bài) – `docs/HUONG_DAN_KY_THUAT.md` mục 7.6, bước 5 và 10.
8. **Duyệt ngân hàng câu hỏi** `src/themes/bien-viet/questions.json` (278 câu `reviewed: false`; 44 câu vận dụng cần duyệt trước), **rà danh sách từ cấm** `src/data/blocked-words.json`, **duyệt thư gửi phụ huynh** và hướng dẫn lớp học trong `docs/giao-vien/`.
9. **Duyệt nội dung giai đoạn 3**: 2 chương cốt truyện + 2 sự kiện (`reviewed: false`, câu `CAN_XAC_MINH` trong `docs/NOI_DUNG_CAN_XAC_MINH.md`), bản dịch tiếng Anh (`docs/BAN_DICH_CAN_DUYET.md` – ưu tiên tên loài, IUCN, lưu ý nguy hiểm, bảo tồn, trang Quyền riêng tư). Trang **Các gói** chưa có giá: chỉ điền khi nhóm có bảng giá.

### Chế độ kiểm thử (dành cho đội dự án)

Để thử toàn bộ game mà không phải chơi lại từ đầu, thêm `?test=1` vào cuối địa chỉ:

- Trên máy: `http://localhost:5173/lan-sau-bien-viet/?test=1`
- Trên mạng: `https://hotankhoi.github.io/lan-sau-bien-viet/?test=1`

Khi bật, góc trên màn hình có dải cam **CHẾ ĐỘ KIỂM THỬ**. Lần đầu mở, game tự tạo một bộ lưu kiểm thử **"đã có tất cả"**:
- đủ 4 vùng biển và cả 3 tầng (kể cả Tầng 3), mọi nâng cấp ở cấp tối đa;
- đủ 46 loài trong Sổ tay, mỗi loài có ảnh 3★ (ảnh được vẽ từ hình của loài trên nền nước của vùng đó; dải cam hiện "đang tạo ảnh x/46" trong khoảng nửa phút đầu);
- mở khóa mọi thành tựu, 99.999 điểm Nghiên cứu, 9.999 Điểm Xanh; Chế độ lớp học dùng được với mọi vùng.

**Bảng công cụ**: bấm phím **F9** (hoặc nút 🧰 trên dải cam khi dùng màn hình cảm ứng):

| Công cụ | Tác dụng |
|---|---|
| Nhảy nhanh | Vào ngay một vùng/tầng bất kỳ |
| Oxy vô hạn | Bật/tắt; oxy luôn đầy để thoải mái xem |
| Chọn loài → Gọi ra | Loài đó xuất hiện ngay trước mặt thợ lặn. Nếu chưa lặn, game lặn xuống đúng vùng/tầng của loài |
| ★ Gọi loài Huyền thoại / 📕 Gọi loài Sách Đỏ | Gọi một loài và xóa nó khỏi Sổ tay kiểm thử; chụp nó để xem thẻ ghi nhận đặc biệt (thẻ vàng Huyền thoại, thẻ viền đỏ son "Loài cần được bảo vệ") |
| Đặt lại: chưa có gì | Về trạng thái người chơi mới (có cả hướng dẫn lượt đầu) để thử luồng chơi từ đầu |
| Đặt lại: đã có tất cả | Quay về bộ lưu đầy đủ như trên |

**An toàn cho tiến trình thật:** chế độ kiểm thử dùng bộ lưu riêng (khóa `lan-sau-save-v1_test` trong trình duyệt), không đọc và không ghi đè tiến trình thật. Mọi điểm, thành tựu, thống kê khi kiểm thử chỉ nằm trong bộ lưu kiểm thử. Mở lại địa chỉ không có `?test=1` là về đúng tiến trình của bạn, không còn dải cam. Bài chạy thử tự động: `npx tsx tools/playtest-testmode.ts` (cần `npm run dev` đang chạy).

## Công cụ cho nhà phát triển

| Lệnh | Tác dụng |
|---|---|
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm test` | Unit test (Vitest) cho phần logic trong `src/core/` |
| `npm run e2e` | Kiểm thử giao diện tự động (Playwright, dùng trình duyệt Edge có sẵn; tự build và chạy bản production) trên khung máy tính 1366×768 và điện thoại 390×844 |
| `npm run validate:data` | Kiểm tra dữ liệu sinh vật, cốt truyện, sự kiện của chủ đề đang chọn |
| `npm run check:theme [-- <id> \| --all]` | Kiểm tra lược đồ một chủ đề (`src/themes/<id>/`): vùng, loài, hình, giấy phép ảnh, câu hỏi, chữ vi/en, cốt truyện, sự kiện |
| `npm run theme:run -- <id> <script.ts>` | Chạy một script (sinh câu hỏi, ảnh nhỏ…) với chủ đề khác |
| `npm run e2e:theme` | Build chủ đề mẫu `mau-chu-de` và chạy Playwright cho nó |
| `npm run test:rules` / `npm run e2e:emu` | Test Security Rules + backend / toàn luồng lớp học trên Firebase Emulator (cần Java 11+) |
| `npm run questions` | Sinh lại ngân hàng câu hỏi từ dữ liệu loài (`-- --write` để ghi file) |
| `npm run questions:en` | Sinh bản tiếng Anh của ngân hàng câu hỏi + bài kiểm tra trước/sau từ bản dịch loài (`-- --write` để ghi; chạy lại sau `questions` hoặc khi sửa bản dịch) |
| `npm run art:preview -- <id>` | Vẽ thử một loài → `preview/species/<id>.png` (không tham số: tất cả + `preview/contact-sheet.png`) |
| `npx tsx tools/env-preview.ts <vùng>` | Xem thử môi trường một vùng → `preview/env/<vùng>.png` |
| `npx tsx tools/check-art.ts` | Tìm lỗi NaN trong hình SVG |
| `npx tsx tools/playtest.ts [all\|ui\|dive]` | Chơi thử tự động (cần `npm run dev` đang chạy; đặt `URL=` để chọn địa chỉ khác) → `preview/screens/` |
| `npm run art:thumbs [-- <id>]` | Vẽ lại ảnh nhỏ của loài cho màn "Biển Đông cần chúng" → `public/thumbs/` (chạy sau khi sửa hình một loài) |
| `npx tsx tools/playtest-testmode.ts` | Chạy thử tự động Chế độ kiểm thử và kiểm tra tiến trình thật không bị đụng tới |
| `npm run refs -- <id>` | Tải ảnh tham khảo từ Wikimedia Commons (chỉ để nhìn khi vẽ, không đưa vào game; thư mục `references/` không được commit) |

Cấu trúc mã: `src/themes/<id>/` (nội dung chủ đề: loài, vùng, câu hỏi, cốt truyện, sự kiện, hình vẽ, chữ của chủ đề), `src/theme` (engine đọc chủ đề qua bí danh `@theme`), `src/core` (logic thuần có test), `src/art` (khung hình vẽ), `src/scenes` (cảnh lặn Phaser), `src/systems` (thế giới, hành vi, lưu trữ, âm thanh, thành tựu), `src/ui` (giao diện DOM), `src/shaders` (hiệu ứng nước), `src/data` (kiểu dữ liệu, chữ giao diện `i18n/vi`, `i18n/en`).

## Nguồn dữ liệu

- Dữ liệu sinh vật (`src/themes/bien-viet/species.json`) tổng hợp từ: IUCN Red List (iucnredlist.org), FishBase (fishbase.se), World Register of Marine Species – WoRMS (marinespecies.org), Sách Đỏ Việt Nam. Các loài đánh dấu `"needsVerification": true` cần đội kiểm chứng lại.
- Hình ảnh trong lúc chơi: sinh vật và môi trường được vẽ bằng mã (SVG/WebGL). Ảnh Wikimedia Commons dùng để tham khảo khi vẽ được liệt kê ở `docs/THAM_KHAO_ANH.md` và không đưa lên repo.
- Ảnh chụp thật (màn "So sánh: Trong game – Ngoài đời", từ giai đoạn 1): 41/46 loài có ảnh của các tác giả trên iNaturalist và Wikimedia Commons, **chỉ** giấy phép CC0, Public Domain, CC BY hoặc CC BY-SA (không NC, không ND), đã thu nhỏ và chuyển sang WebP (`public/species/`). Tác giả, giấy phép, nguồn từng ảnh: `src/themes/bien-viet/image-credits.json` và trang "📷 Nguồn ảnh" trong game. Nhóm đã duyệt đúng loài cả 41 ảnh ngày 27/11/2026 (`verifiedByHuman: true`; trang duyệt: `docs/DUYET_ANH.html`). Tải lại ảnh: `npx tsx scripts/images/fetch-species-images.ts [--only id1,id2] [--html-only]`; ảnh loại tay vì không phù hợp học sinh: `scripts/images/exclude.json`.
- Âm thanh tạo trực tiếp bằng Web Audio. Phông chữ Be Vietnam Pro (Google Fonts, giấy phép SIL Open Font License).

## Kê khai sử dụng AI

Mã nguồn và hình minh họa của game được xây dựng với sự hỗ trợ của công cụ AI (Claude). Ý tưởng, thiết kế lối chơi, lựa chọn và kiểm chứng dữ liệu khoa học do nhóm học sinh thực hiện.
