# Báo cáo giai đoạn 2 – Lặn Sâu: Sổ tay Biển Việt

Ngày: 28/11/2026 · Nhánh: `phase-2` (chưa gộp vào `main`, **chưa deploy**) · Người làm: Claude Code (mô hình Claude Opus), nhóm duyệt.

> **Đang chờ duyệt.** Theo đề bài (mục 6.8), giai đoạn 2 dừng ở đây. Chưa merge vào `main`, chưa đưa lên GitHub Pages, **chưa có dự án Firebase thật** (điểm dừng 2 – nhóm tự tạo, xem mục 8). Bản đang chạy trên mạng vẫn là bản giai đoạn 1. Mọi phần máy chủ lớp học mới chỉ chạy trên **Firebase Emulator** (máy chủ giả lập trên máy, dự án `demo-lan-sau`).

## 1. Bảng 19 mã sau giai đoạn 2

Đầy đủ (kèm bằng chứng và cột "Sau GĐ 1") ở `docs/KHAO_SAT_BAN_DAU.md` mục 3. **Xong trong giai đoạn này: HS2, HS4, HS5, GV1, GV2, GV5; phần code của GV7, TR3.**

| Mã | Sau GĐ 2 (28/11/2026) |
|---|---|
| HS1 | Như GĐ 1 (cốt truyện, sự kiện: GĐ 3) |
| **HS2** | **Xong** – oxy, loài nhút nhát bỏ chạy, không chạm san hô (có thời gian chờ), tầng 3 có đèn, dòng chảy, seed theo lượt, Lặn nhanh |
| HS3 | Như GĐ 1 (thêm nút thẻ ảnh + "Thách bạn" trên thẻ nhanh) |
| **HS4** | **Xong (trên emulator)** – vào lớp bằng mã + biệt danh, mục tiêu chung, bảng xếp hạng giữa các lớp, thẻ ảnh PNG, link thách đấu, biểu tượng cổ vũ, không chat |
| **HS5** | **Xong** – loài bí ẩn, bài về nhà 10 phút, chứng nhận "Nhà nghiên cứu biển nhí" |
| HS6 | Như GĐ 1; dữ liệu lưu v3 (migrate có test) |
| HS7 | Như GĐ 1 |
| **GV1** | **Xong** – ngân hàng 278 câu, trang tạo đề, câu tự soạn, nhập CSV, xáo theo học sinh |
| **GV2** | **Xong** – trang kết quả, câu sai nhiều nhất, loài ít người tìm thấy, "nghi bấm bừa", CSV có BOM |
| GV3 | Như GĐ 1 |
| GV4 | Như GĐ 1 + hướng dẫn lớp học, mẫu CSV câu hỏi |
| **GV5** | **Xong** – 3 mức độ × 3 dạng câu (có `true_false_4` chấm từng mệnh đề) |
| GV6 | Như GĐ 1 |
| **GV7** | **Xong phần code** – Thư gửi phụ huynh (in được, bản nháp cần giáo viên duyệt) |
| TR1 | Như GĐ 1 (định giá: GĐ 3, chỉ khi nhóm đưa bảng giá) |
| TR2 | Như GĐ 1 |
| **TR3** | **Xong phần code** – Security Rules + test, trang Quyền riêng tư, xóa dữ liệu có xác nhận, hướng dẫn kỹ thuật. Còn: dự án Firebase thật |
| TR4 | Một phần – chờ chuyên gia thẩm định (ngoài code) |
| TR5 | Như GĐ 1 (GĐ 3) |

## 2. Đã làm gì (theo mục của đề bài)

| Mục | Đã làm | File chính |
|---|---|---|
| 6.1 HS2 – Thử thách khi lặn | Oxy giảm theo thời gian, nhanh hơn khi bơi nhanh; hết oxy **tự nổi lên, giữ ảnh và rác**. Loài `shy` bỏ chạy khi thợ lặn lao tới nhanh hơn ngưỡng trong bán kính R (lại gần chậm thì không). Va san hô trừ Điểm Xanh (không âm) + lời nhắc, có thời gian chờ 3 giây. Tầng 3 tối, vòng sáng theo cấp đèn. Vùng dòng chảy đẩy thợ lặn (có vệt nước). Vị trí sinh vật + rác theo seed của lượt. **Lặn nhanh** ở màn tiêu đề cho tầng đã khám phá. | `src/core/dive/` (8 file + 69 test), `src/scenes/DiveScene.ts`, `src/config.ts`, `src/ui/quickdive/` |
| 6.2 Backend | Firebase Spark: Firestore + Auth (giáo viên Google, học sinh ẩn danh), **không Cloud Functions**. SDK tải lười (chỉ khi dùng lớp học), không cache trước trong PWA. Mô hình dữ liệu đúng đề + `trashTotal`, `public`, `cheers`, `found[]`, `publicClasses`. Security Rules đầy đủ (mục 5 dưới). Bộ lọc biệt danh: NFC, bỏ dấu, chống lách (số thay chữ, lặp chữ, chấm giữa chữ, chữ toàn khổ), chặn chuỗi ≥ 8 chữ số (giống số điện thoại); danh sách từ ở file riêng. Đổi máy: nhập lại mã lớp + biệt danh → bản ghi mới (ghi trong `QUYET_DINH_KY_THUAT.md`). Hạn mức Spark tra trang chính thức, ghi trong `QUYET_DINH_KY_THUAT.md`. | `firestore.rules`, `src/services/firebase*.ts`, `src/services/memory.ts` (bản giả cùng luật), `src/core/filter.ts`, `src/data/blocked-words.json`, `tests/rules/` |
| 6.3 HS4 – Chơi cùng lớp | "Lớp của em": vào lớp bằng mã (link `?join=` điền sẵn) + biệt danh qua bộ lọc; mục tiêu chung do giáo viên đặt + thanh tiến độ; bảng xếp hạng **giữa các lớp** (chỉ tên lớp + Điểm Xanh, giáo viên bật, mặc định tắt), không có bảng cá nhân; thẻ ảnh PNG có khung "Lặn Sâu" (không biệt danh); link thách đấu `?challenge=<loài>&stars=<n>`; 8 biểu tượng cổ vũ soạn sẵn khi lớp đạt mốc 25/50/75/100 %; không có ô nhập chữ tự do. Chỉ điểm kiếm được **sau khi vào lớp** mới cộng cho lớp (mỗi lần đồng bộ tối đa 300 Điểm Xanh / 60 rác). | `src/ui/class/`, `src/core/class/` |
| 6.4 HS5 – Lớp ↔ nhà | Xong nhiệm vụ tiết học → mở khóa một **loài bí ẩn** (gợi ý vùng/tầng, không lộ tên), chỉ xuất hiện khi chơi thường. Bài về nhà 10 phút (`?mode=homework`) → làm bài → kết quả vào `results` (`kind: 'homework'`, số loài mới). Chứng nhận khi đủ 15 loài: PNG hoặc trang in, chỉ biệt danh nhập tại chỗ (không gửi đi), ô trống "Họ tên" để tự điền. | `src/ui/class/homework.ts`, `certificate.ts`, `src/ui/lesson/mystery.ts`, `src/core/mystery.ts` |
| 6.5 GV1, GV5 – Ngân hàng câu hỏi | `src/data/questions.json` 278 câu **sinh bằng script từ dữ liệu loài có sẵn**, tất cả `reviewed: false`: nhận biết 164, thông hiểu 70, vận dụng 44 (liệt kê trong `NOI_DUNG_CAN_XAC_MINH.md`). Trang tạo đề: chọn số câu, vùng, mức độ, dạng; đổi từng câu; câu tự soạn qua biểu mẫu; nhập CSV (mẫu `docs/giao-vien/mau-cau-hoi.csv`) báo lỗi đúng số dòng. Xáo câu + đáp án theo seed `uid + quizId` (tải lại vẫn cùng đề, hai em khác nhau thấy khác). Bài làm dở lưu nháp trên máy; nộp lỗi mạng → "Thử lại", không mất bài. | `src/core/quiz/`, `scripts/questions/`, `src/ui/teacher/quizBuilder.ts`, `src/ui/quiz/` |
| 6.6 GV2 – Trang kết quả | Theo lớp/đề: biệt danh, điểm, thời gian, ngày; câu sai nhiều nhất; loài ít người tìm thấy; cờ "nghi bấm bừa" khi trung bình < 3 giây/câu (có test); xuất CSV UTF-8 có BOM. Ghi chú quy ước biệt danh (ví dụ "So 07"), không lưu tên thật. Xóa lớp phải gõ lại mã lớp. | `src/ui/teacher/results.ts`, `src/core/quiz/stats.ts` |
| 6.7 GV7, TR3, TR4 – Tin cậy | Thư gửi phụ huynh (`?mode=parents`, in được + `docs/giao-vien/thu-phu-huynh.md`); trang Quyền riêng tư (`?mode=privacy`): thu gì, lưu ở đâu, ai xem, xóa thế nào, nút "Rời lớp và xóa bản ghi của em" có hộp xác nhận, nói rõ nhật ký kỹ thuật (địa chỉ IP) của GitHub Pages/Firebase/Google Fonts. `docs/HUONG_DAN_KY_THUAT.md` (cài đặt, build, deploy, cấu trúc mã, thêm loài, thêm câu hỏi, Security Rules, tạo Firebase). Trang "Nguồn và thẩm định" đã có chỗ ghi tên chuyên gia (`src/data/reviewers.json`, từ GĐ 1). | `src/ui/trust/`, `docs/HUONG_DAN_KY_THUAT.md` |
| 6.8 Kết thúc | Rà lại Security Rules (mục 5); Playwright toàn luồng trên emulator (mục 4); báo cáo này. | `tests/e2e-emu/class-flow.spec.ts` |

Chỗ nối giữa các luồng do agent chính sửa khi gộp: App truyền cờ "Chế độ lớp học" cũ cho cảnh lặn (không có loài bí ẩn); bản giả `memory.ts` dùng **cùng** bộ lọc biệt danh và hàm kiểm dữ liệu với bản thật, ghi biệt danh đang lưu vào bài làm; 4 hằng số giới hạn chuyển vào `src/core/types.ts` (một nguồn cho bản giả, bản thật, rules); "Xóa dữ liệu lưu" xóa cả dữ liệu phụ (bài làm dở, mốc cổ vũ, bài về nhà/thách đấu đang chạy), rời lớp xóa bài làm dở của em; thông báo biệt danh theo từng lý do; `npm run questions`.

## 3. Chưa làm / làm khác đề bài

- **Cập nhật 30/11/2026:** nhóm đã tạo dự án `lansau-cc9d8`, cấu hình đã gắn vào `src/services/config.ts`; chưa thử vòng thật. Lúc viết báo cáo này:
- **Chưa có dự án Firebase thật** (điểm dừng 2). `src/services/config.ts` để `FIREBASE_CONFIG = null` → trên bản build thường, "Lớp của em" và "Trang giáo viên" báo "Chưa kết nối máy chủ lớp học", phần chơi một mình không đổi.
- **Không có App Check** (cần reCAPTCHA – dịch vụ bên thứ ba) → xem rủi ro mục 9.
- Security Rules **không giới hạn tần suất** đồng bộ / cổ vũ và không kiểm từng phần tử `answers[]`, `customQuestions[]` (vượt ngân sách 1.000 biểu thức của engine rules) – client kiểm thay (`firebase-validate.ts`). Bộ lọc từ cấm chạy ở client; rules chỉ kiểm độ dài + bộ ký tự. Biệt danh chỉ giáo viên của lớp thấy.
- **Học sinh trong lớp đọc được đáp án của đề** (chấm điểm ở client vì gói Spark không có Cloud Functions) – quyết định ghi trong `QUYET_DINH_KY_THUAT.md`. Không hợp cho bài kiểm tra lấy điểm chính thức.
- "Câu sai nhiều nhất" tính theo câu, chưa tách từng mệnh đề của câu Đúng/Sai.
- Chữ của các màn cũ trong `src/ui/App.ts` (tổng kết lượt lặn, tạm dừng, bản đồ, nâng cấp…) vẫn viết cứng tiếng Việt; chữ mới của GĐ 2 đều qua i18n. Chuyển hết khi làm tiếng Anh (GĐ 3, TR5).
- Chưa thử trên điện thoại/máy tính bảng thật và mạng trường thật; số cân bằng (ngưỡng bỏ chạy 160 px/s, lực dòng 55–95 px/s, chờ san hô 3 giây) cần chỉnh sau buổi chơi thử.
- Cùng ngày + cùng số lượt, bố cục sinh vật/rác khác GĐ 1 (đổi cách sinh ngẫu nhiên). Tiến trình đã lưu không ảnh hưởng.
- Chưa thêm bước `npm run test:rules` vào GitHub Actions (đề xuất: `actions/setup-java` + `npm run test:rules`, ~1,5 phút).

## 4. Kiểm thử (checklist mục 8)

Chạy trên nhánh `phase-2` sau khi gộp đủ 4 luồng và sửa chỗ nối (commit cuối của báo cáo này).

| Mục checklist | Kết quả | Bằng chứng |
|---|---|---|
| Build production, không lỗi TypeScript | ✅ | `npm run typecheck` 0 lỗi; `npm run build` thành công, PWA cache trước 101 mục ≈ 3,0 MB (SDK Firebase 567 kB / 171 kB gzip tách riêng, chỉ tải khi dùng lớp học) |
| Toàn bộ unit test Vitest | ✅ **642/642** (50 file) | `npm test` (GĐ 1: 400) |
| Playwright 1366×768 và 390×844 | ✅ **91 qua, 0 lỗi** (11 bỏ qua có chủ đích: chụp ảnh báo cáo GĐ 1 + GĐ 2 chỉ chạy khi `SCREENS=1`, đo FPS chỉ chạy khi `PERF=1`, gợi ý xoay ngang chỉ có trên điện thoại…) – 20,8 phút | `npm run e2e` – mọi file spec × 2 khung màn hình |
| Test migrate dữ liệu lưu cũ | ✅ | `save.test.ts` khối "migrate – v2 → v3" (giữ đủ tiến trình v2, v3 chạy lại không đổi, dữ liệu hỏng được làm sạch); `backup.test.ts` (mã `LSBV2.` cũ nhập được vào v3) |
| Security Rules trên emulator | ✅ **92/92** | `npm run test:rules`: 72 test rules (có 4 ca bắt buộc gắn nhãn `[BẮT BUỘC]`: học sinh A đọc kết quả học sinh B, giáo viên lớp X đọc lớp Y, tăng điểm quá mức, biệt danh quá dài – đều bị từ chối) + 20 test backend thật trên emulator (cùng kịch bản với bản giả) |
| **Toàn luồng lớp học trên emulator** | ✅ **2/2** (máy tính + điện thoại) | `npm run e2e:emu`: giáo viên đăng nhập → tạo lớp → tạo đề 3 câu từ ngân hàng → học sinh (trình duyệt khác, ẩn danh) mở `?join=` → biệt danh → làm bài → nộp → giáo viên thấy học sinh + kết quả → xuất CSV (kiểm BOM + dòng của em) → xóa lớp → học sinh không còn thấy lớp |
| Chạy đúng dưới `/lan-sau-bien-viet/` | ✅ | Mọi e2e chạy trên `vite preview` cùng `base` |
| Không có chuỗi giao diện mới viết cứng | ✅ (chữ mới) | `src/data/i18n/vi/{teacher,class,trust,backend,…}.json`; `i18n.test.ts` quét mã nguồn |
| Không bịa dữ liệu khoa học | ✅ | Câu hỏi ghép từ `species.json` có sẵn, `reviewed: false`; loài bí ẩn chọn trong loài đã có; `NOI_DUNG_CAN_XAC_MINH.md` mục 3 |
| Không thu dữ liệu định danh, không chat, không bên thứ ba theo dõi | ✅ | Chơi một mình không gửi gì đi. Vào lớp: chỉ biệt danh (bộ lọc chặn cả chuỗi giống số điện thoại), số loài, sao, Điểm Xanh/rác, bài làm. Học sinh không đăng nhập. Không analytics, không quảng cáo, không ô chat |
| Ảnh thật đúng giấy phép, ghi nguồn | ✅ | Không thêm ảnh mới (như GĐ 1) |
| Cập nhật `docs/KHAI_BAO_AI.md` | ✅ | Mục "Giai đoạn 2" |
| Cập nhật bảng 19 mã | ✅ | `docs/KHAO_SAT_BAN_DAU.md` cột "Sau GĐ 2" |

Hiệu năng (`docs/HIEU_NANG.md` mục 5, đo trên máy phát triển có GPU): bơi bình thường 74–81 FPS trung bình; ở giữa vùng dòng chảy (vệt nước luôn trên màn) 43–51 FPS.

**Kiểm tra lặp lại được:** `npm run typecheck && npm test && npm run build && npm run e2e && npm run test:rules && npm run e2e:emu` (hai lệnh cuối cần Java 11+).

## 5. Rà soát Security Rules (mục 6.8)

Agent chính đọc lại toàn bộ `firestore.rules` (328 dòng) sau khi gộp, đối chiếu đề bài mục 6.2:

| Yêu cầu | Kết quả |
|---|---|
| Chỉ chủ lớp đọc `students`, `results`; tạo/sửa/xóa `quizzes` | ✅ `isOwner()` (giáo viên Google + `ownerUid`). Học sinh chỉ đọc bản ghi của chính mình; **không ai** (kể cả chính em) đọc kết quả ngoài chủ lớp |
| Học sinh chỉ tạo/sửa `students/{uid}` của mình, chỉ tạo `results` có `uid == auth.uid` | ✅ + bài làm phải mang **đúng biệt danh đang lưu** (không mạo danh); kết quả không sửa, không xóa được (trừ chủ lớp) |
| Kiểm kiểu + độ dài mọi trường; biệt danh 2–20 ký tự | ✅ `hasOnly` danh sách trường ở mọi lệnh ghi; biệt danh chỉ chữ Latin (tiếng Việt), số, dấu cách đơn, `. _ -` |
| `greenPointsTotal` chỉ tăng, mỗi lần ≤ mức hợp lý, client dùng `increment` | ✅ ≤ 300 Điểm Xanh / 60 rác mỗi lần; phần tăng của lớp **phải bằng** phần tăng trong bản ghi của em trong cùng giao dịch (và bằng `publicClasses` nếu lớp công khai) |
| `joinCodes/{code}`: ai cũng `get`, không ai `list` | ✅ (`get` cần đăng nhập – học sinh ẩn danh tự đăng nhập) |
| `publicClasses` tách riêng, không lộ dữ liệu học sinh | ✅ Chỉ `name` + `greenPointsTotal`; `list` bắt buộc `limit ≤ 50` |
| Mặc định chặn | ✅ `match /{document=**}` chặn mọi đường dẫn khác |

Không thấy lỗ hổng chặn việc dùng thật. Giới hạn còn lại (đã ghi ở mục 3 và 9): không giới hạn tần suất (một client sửa đổi có thể đồng bộ lặp để thổi điểm lớp – bảng xếp hạng mặc định tắt); cổ vũ bấm lặp được; bộ lọc từ cấm chỉ ở client; thành viên đọc được đáp án; không có App Check.

## 6. Ảnh chụp màn hình

Chụp tự động bằng `tests/e2e/screens2.spec.ts` (`SCREENS=1`), máy chủ lớp học **giả** trong trình duyệt (không mạng), ngày 28/11/2026. Cột trái 1366×768, cột phải 390×844 (chỉ phần màn hình đầu tiên, không cuộn).

| # | Màn | Điểm cần nhìn | Máy tính | Điện thoại |
|---|---|---|---|---|
| 1 | Màn tiêu đề (bản thường) | Nút mới màu cam: "Lớp của em", "Trang giáo viên"; thêm "Quyền riêng tư" | ![Màn tiêu đề (bản thường) – máy tính](anh-giai-doan-2/desktop-01-tieu-de.jpg) | ![Màn tiêu đề (bản thường) – điện thoại](anh-giai-doan-2/mobile-01-tieu-de.jpg) |
| 2 | Giáo viên – lớp vừa tạo | Mã lớp 6 ký tự + mã QR + mục tiêu chung | ![Giáo viên – lớp vừa tạo – máy tính](anh-giai-doan-2/desktop-02-giao-vien-lop.jpg) | ![Giáo viên – lớp vừa tạo – điện thoại](anh-giai-doan-2/mobile-02-giao-vien-lop.jpg) |
| 3 | Giáo viên – tạo đề | Lọc theo mức độ, bốc ngẫu nhiên 5 câu từ ngân hàng | ![Giáo viên – tạo đề – máy tính](anh-giai-doan-2/desktop-03-tao-de.jpg) | ![Giáo viên – tạo đề – điện thoại](anh-giai-doan-2/mobile-03-tao-de.jpg) |
| 4 | Học sinh – vào lớp | Mã lớp điền sẵn từ đường dẫn, chỉ nhập biệt danh | ![Học sinh – vào lớp – máy tính](anh-giai-doan-2/desktop-04-vao-lop.jpg) | ![Học sinh – vào lớp – điện thoại](anh-giai-doan-2/mobile-04-vao-lop.jpg) |
| 5 | Học sinh – "Lớp của em" | Mục tiêu chung, bài của lớp, bảng xếp hạng giữa các lớp | ![Học sinh – "Lớp của em" – máy tính](anh-giai-doan-2/desktop-05-lop-cua-em.jpg) | ![Học sinh – "Lớp của em" – điện thoại](anh-giai-doan-2/mobile-05-lop-cua-em.jpg) |
| 6 | Học sinh – làm bài | Đồng hồ đếm ngược, câu Đúng/Sai, nhãn "chờ giáo viên duyệt" | ![Học sinh – làm bài – máy tính](anh-giai-doan-2/desktop-06-lam-bai.jpg) | ![Học sinh – làm bài – điện thoại](anh-giai-doan-2/mobile-06-lam-bai.jpg) |
| 7 | Học sinh – kết quả | Điểm theo số câu (câu Đúng/Sai 4 ý chấm lẻ: 1 ý đúng 0,1 điểm…), đáp án + giải thích từng câu | ![Học sinh – kết quả – máy tính](anh-giai-doan-2/desktop-07-ket-qua-hoc-sinh.jpg) | ![Học sinh – kết quả – điện thoại](anh-giai-doan-2/mobile-07-ket-qua-hoc-sinh.jpg) |
| 8 | Giáo viên – kết quả | Bảng điểm, cờ "nghi bấm bừa", câu sai nhiều nhất, loài ít bạn tìm thấy | ![Giáo viên – kết quả – máy tính](anh-giai-doan-2/desktop-08-ket-qua-giao-vien.jpg) | ![Giáo viên – kết quả – điện thoại](anh-giai-doan-2/mobile-08-ket-qua-giao-vien.jpg) |
| 9 | Trang quyền riêng tư | Dữ liệu nào được lưu, ở đâu, xóa thế nào | ![Trang quyền riêng tư – máy tính](anh-giai-doan-2/desktop-09-quyen-rieng-tu.jpg) | ![Trang quyền riêng tư – điện thoại](anh-giai-doan-2/mobile-09-quyen-rieng-tu.jpg) |
| 10 | Thư gửi phụ huynh | Mẫu thư in được (CAN_XAC_MINH – nhà trường duyệt trước khi gửi) | ![Thư gửi phụ huynh – máy tính](anh-giai-doan-2/desktop-10-thu-phu-huynh.jpg) | ![Thư gửi phụ huynh – điện thoại](anh-giai-doan-2/mobile-10-thu-phu-huynh.jpg) |
| 11 | Lặn tầng 3 (luồng F) | Khơi xa, 700 m, tối – chỉ thấy trong vùng đèn | ![Lặn tầng 3 (luồng F) – máy tính](anh-giai-doan-2/desktop-11-lan-tang-3.jpg) | ![Lặn tầng 3 (luồng F) – điện thoại](anh-giai-doan-2/mobile-11-lan-tang-3.jpg) |

Ba lỗi giao diện tìm thấy khi duyệt ảnh và **đã sửa** trước khi chụp lại: (1) nhãn mốc "100%" của thanh mục tiêu bị bẻ từng ký tự trên điện thoại; (2) thanh tab trang giáo viên dính trên cùng nhưng trong suốt nên chữ bảng điểm hiện xuyên qua; (3) tên đề trong màn làm bài bị bẻ từng chữ một dòng trên điện thoại.

## 7. Cách thử nghiệm (5 phút)

Chạy bản thử trên máy (chưa deploy), dùng **máy chủ giả** – không cần Firebase, không cần mạng:

```bash
git checkout phase-2
npm install
npm run build
npx vite preview --port 4173
```

- Thẻ **giáo viên**: `http://127.0.0.1:4173/lan-sau-bien-viet/?test=1&backend=fake&mode=teacher`
- Thẻ **học sinh** (thẻ mới, **cùng trình duyệt**): `http://127.0.0.1:4173/lan-sau-bien-viet/?test=1&backend=fake&join=<MÃ LỚP>`

| Phút | Thử gì | Đúng là |
|---|---|---|
| 0–1 | Mở `http://127.0.0.1:4173/lan-sau-bien-viet/` bằng trình duyệt có tiến trình cũ. Lặn một lượt, giữ Shift bơi nhanh lại gần một con cá nhỏ; để hết oxy | Tiến trình cũ còn nguyên; màn tiêu đề có 3 nút mới + hàng **Lặn nhanh**; cá nhút nhát bỏ chạy khi lao tới; hết oxy → tự nổi, ảnh + rác còn |
| 1–2 | Thẻ giáo viên: **Đăng nhập** (giả) → tạo lớp (tên, mục tiêu) → thẻ **Tạo đề**: chọn mức độ, **Chọn câu**, nhập file `docs/giao-vien/mau-cau-hoi.csv` → Lưu | Có mã 6 ký tự + QR; đề có nhãn "chờ giáo viên duyệt"; dòng CSV lỗi (nếu có) báo đúng số dòng |
| 2–3 | Thẻ học sinh: mở link `?join=` → thử biệt danh "a" rồi một biệt danh hợp lệ → vào lớp → bài của lớp → làm bài → Nộp | Biệt danh sai bị báo lý do; xem điểm + đáp án + giải thích |
| 3–4 | Thẻ giáo viên: **Kết quả** → chọn đề → **Xuất CSV**, mở bằng Excel | Có dòng của em; chữ tiếng Việt đúng; cột "Nghi bấm bừa" |
| 4–5 | Thẻ học sinh: nút **🔒 Quyền riêng tư** → "Rời lớp…"; thêm `?mode=parents` → In. Thẻ giáo viên: **Xóa lớp** (gõ lại mã) | Hộp xác nhận trước khi xóa; thư phụ huynh in gọn một trang |

Thử với **máy chủ Firebase giả lập** (giống bản thật hơn, cần Java 11+): cửa sổ 1 `npm run emu`, cửa sổ 2 `VITE_FIREBASE_EMULATOR=1 npm run dev` → giáo viên mở `http://127.0.0.1:5173/lan-sau-bien-viet/?mode=teacher`, học sinh dùng **cửa sổ ẩn danh** hoặc trình duyệt khác.

## 8. Việc nhóm phải tự làm

1. **Tạo dự án Firebase** (gói Spark, miễn phí) – làm theo `docs/HUONG_DAN_KY_THUAT.md` mục 7.6, tóm tắt:
   1. console.firebase.google.com → tạo dự án, **tắt Google Analytics**, giữ gói Spark.
   2. Bật **Firestore** (vị trí `asia-southeast1`, chế độ production).
   3. Authentication → bật **Anonymous** và **Google**.
   4. Authentication → Settings → **Authorized domains** → thêm `hotankhoi.github.io`.
   5. Thêm Web app (không bật Hosting) → gửi đối tượng `firebaseConfig` cho người làm kỹ thuật (dán vào `src/services/config.ts`; cấu hình web không phải bí mật – **không** gửi file khóa service account).
   6. Một người trong nhóm `npx firebase login` rồi `npx firebase deploy --only firestore:rules,firestore:indexes --project <id-dự-án>`.
   7. Trước buổi dùng thử đông người: xin tăng hạn mức **100 tài khoản mới/giờ/IP** (cả trường chung một Wi-Fi).
2. **Duyệt ngân hàng câu hỏi** `src/data/questions.json` (278 câu `reviewed: false`; 44 câu vận dụng ưu tiên) – danh sách ở `docs/NOI_DUNG_CAN_XAC_MINH.md` mục 3.
3. **Rà danh sách từ cấm** `src/data/blocked-words.json` (AI soạn, chưa đầy đủ).
4. **Giáo viên duyệt** thư gửi phụ huynh, hướng dẫn lớp học (`docs/giao-vien/`), trang Quyền riêng tư; **nhà trường xác minh** yêu cầu pháp lý về dữ liệu học sinh và thời hạn lưu dữ liệu lớp.
5. Xác nhận tiêu chí chứng nhận (đang để 15 loài) và thời lượng gợi ý "15–20 phút mỗi lần chơi".
6. Việc còn từ GĐ 1: kiểm chứng `needsVerification`, mời chuyên gia thẩm định (`reviewers.json`), điền `credits.json`, email báo lỗi nội dung.
7. **Chơi thử** với học sinh (điện thoại, máy tính bảng, phòng máy) và ghi lại góp ý cân bằng (oxy, dòng chảy, loài nhút nhát).
8. **Quyết định deploy** (mục 10).

## 9. Rủi ro còn lại và đề xuất cho giai đoạn 3

- **Hạn mức Spark:** 50.000 lượt đọc + 20.000 lượt ghi mỗi ngày cho cả dự án (đặt lại khoảng 14–15 giờ chiều giờ Việt Nam). Nhiều lớp dùng cùng ngày có thể chạm hạn → game báo "Không kết nối được máy chủ", phần chơi một mình vẫn chạy. Theo dõi Firestore → Usage.
- **100 tài khoản ẩn danh mới/giờ/IP** – một trường chung Wi-Fi > 100 em trong một giờ bị từ chối nếu chưa xin tăng.
- **Không App Check:** cấu hình web công khai → người cố ý có thể tạo tài khoản ẩn danh và ghi rác trong phạm vi luật cho phép (tốn hạn mức). Nếu xảy ra: bật App Check (cần reCAPTCHA của Google – cân nhắc với nguyên tắc "không bên thứ ba").
- **Thổi điểm lớp** bằng client sửa đổi (không giới hạn tần suất) – chỉ ảnh hưởng bảng xếp hạng giữa các lớp (mặc định tắt).
- **Đáp án đọc được** bởi học sinh trong lớp – chỉ dùng đề cho ôn tập/luyện tập.
- **GitHub Actions** (`npm ci` trên Linux với `firebase-tools` trong devDependencies) chưa chạy thử – sẽ biết ở lần push đầu; nếu lỗi, deploy dừng và bản cũ vẫn chạy.
- Máy phát triển: ổ C còn ~2,6 GB – các worktree của luồng chiếm chỗ (dọn khi nhóm đồng ý).
- **Đề xuất GĐ 3:** tiếng Anh (chuyển hết chữ của `App.ts` sang i18n trước), tách nội dung chủ đề khỏi engine, cốt truyện chương 1 (tẩy trắng san hô – `CAN_XAC_MINH`), sự kiện theo lịch (Tuần lễ Biển và Hải đảo 1–8/6, Ngày Đại dương Thế giới 8/6), thêm loài chỉ bằng JSON + ảnh; thêm `test:rules` vào CI; tách "câu sai nhiều nhất" theo mệnh đề Đúng/Sai.

## 10. Cần nhóm duyệt

Chưa push lên `main` (push = deploy GitHub Pages ngay). Hai cách:

- **(a) Deploy ngay, chưa có Firebase:** người chơi có thử thách khi lặn mới, Lặn nhanh, trang Quyền riêng tư, Thư phụ huynh, thẻ ảnh/thách đấu, chứng nhận; "Lớp của em" và "Trang giáo viên" báo "Chưa kết nối máy chủ lớp học". Dữ liệu lưu tự chuyển lên v3 (có test, mã sao lưu cũ vẫn dùng được).
- **(b) Chờ Firebase (đề xuất):** nhóm làm mục 8.1, gửi cấu hình → dán vào `config.ts`, deploy rules, chạy lại toàn bộ test + thử một vòng trên emulator → xin duyệt lần nữa rồi mới deploy **bản có backend thật**.
