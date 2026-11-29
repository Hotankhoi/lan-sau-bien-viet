# Báo cáo luồng G – Backend Firebase (giai đoạn 2, mục 6.2)

Nhánh `phase-2-G-backend`, tách từ commit hợp đồng `ff0e752`. Không push, không merge. Không tạo dự án Firebase thật, không `firebase login`, không deploy. `src/services/config.ts` giữ `FIREBASE_CONFIG = null`.

## 1. Đã làm

- **`firestore.rules` đầy đủ theo mục 4:**
  - Giáo viên/học sinh phân biệt bằng `sign_in_provider` (Google / ẩn danh).
  - Quyền đúng từng collection.
  - Điểm chỉ tăng, mỗi lần ≤ 300 Điểm Xanh / ≤ 60 rác, và phải bằng đúng mức tăng trên bản ghi của chính học sinh. Biểu tượng cảm xúc: đúng một id trong `CHEER_IDS`, +1.
  - Kiểm kiểu, độ dài và `keys().hasOnly` mọi tài liệu.
  - Biệt danh 2–20 ký tự, chữ Latin/số/`. _ -`.
  - `joinCodes`: ai đăng nhập cũng `get` được (6 ký tự đúng bảng chữ), không ai `list` được. `publicClasses`: ai cũng đọc được, có giới hạn `limit`.
  - Mặc định chặn hết.
  - Hằng số nằm trong các hàm `C_…()`, và một unit test so chúng với `types.ts`.
- **`firestore.indexes.json`:** để trống, vì mọi truy vấn chỉ dùng một trường; bảng xếp hạng dùng chỉ mục một trường tự có. Lý do ghi ở QUYET_DINH_G.
- **`src/services/firebase.ts`:** `createFirebaseBackend(opts)` hiện thực **toàn bộ** `ClassBackend`.
  - Hai app: `lan-sau-hs` (ẩn danh, phiên lâu dài) và `lan-sau-gv` (Google, phiên theo thẻ). Trên emulator, giáo viên đăng nhập bằng `signInWithCredential(GoogleAuthProvider.credential(JSON))`.
  - `syncProgress` cộng lớp + học sinh (+ bảng xếp hạng) bằng `increment()` trong một lệnh ghi nguyên tử.
  - `createClass` thử lại khi trùng mã (tối đa 20 lần).
  - `deleteClass` xóa theo trang 100 tài liệu (mỗi lô ≤ 500 thao tác), rồi tới mã, mục bảng xếp hạng, và cuối cùng là lớp.
  - Mọi lỗi được đổi sang `BackendError` đúng mã.
  - Không ghi email hay tên Google vào Firestore.
  - Chỉ import `firebase/app`, `firebase/auth`, `firebase/firestore`.
  - Mọi lệnh ghi là transaction, nên mất mạng thì báo `offline` chứ không âm thầm gửi lại sau. Mọi lệnh đọc lấy từ máy chủ, có hạn chờ 15 giây.
- **`src/services/firebase-validate.ts`** (hàm thuần): kiểm phía client những gì rules không đủ ngân sách để kiểm (câu tự soạn, cài đặt đề, từng câu trả lời, tiến trình), cùng `toBackendError`. **`src/services/firebase-limits.ts`:** các giới hạn mà `types.ts` chưa có.
- **`src/core/filter.ts` đầy đủ** (giữ nguyên các export cũ, thêm `containsBlocked` và `NICKNAME_DIGIT_RUN_MAX`):
  - Chuẩn hóa NFC, gộp khoảng trắng; độ dài; ký tự giống rules.
  - Danh sách `src/data/blocked-words.json` (tiếng Việt + tiếng Anh) gồm 3 nhóm: so bỏ dấu, so giữ dấu, so ở bất kỳ đâu.
  - Chống lách: chữ toàn khổ, số thay chữ, lặp chữ, chèn dấu chấm hoặc dấu cách.
  - Chặn chuỗi từ 8 chữ số liền nhau trở lên (giống số điện thoại).
  - Không chặn nhầm tên 46 loài và các từ thường: "Cá Heo 07", "Rùa Xanh", "Ốc Anh Vũ", "Cá Đèn Lồng", "Điểm Cao", "Các Bạn", "Phúc Khang"… kể cả khi gõ không dấu.
- **Test:**
  - `tests/rules/firestore.rules.test.ts`: 72 test, gồm 4 ca bắt buộc và các ca bổ sung: list `joinCodes`, học sinh sửa kết quả, giảm điểm, người ngoài lớp nộp bài, trường lạ, giáo viên ẩn danh tạo lớp, 40 câu trả lời / 40 câu tự soạn vẫn qua ngân sách…
  - `tests/rules/backend.test.ts`: 20 test FirebaseBackend thật trên emulator, gồm 10 kịch bản giống hệt `memory.test.ts` và 10 ca riêng.
  - Unit test: `src/core/filter.test.ts`, `src/services/firebase-validate.test.ts`, `src/services/firebase-rules.test.ts`.
- **Tài liệu:** `docs/luong/HDKT_G.md` (cấu trúc, emulator, test, sửa luật, danh sách từ, **12 bước tạo dự án Firebase thật** gói Spark, giới hạn đã biết), `QUYET_DINH_G.md`, `YEU_CAU_TICH_HOP_G.md`, `CAN_XAC_MINH_G.md`.

Commit trên nhánh: `a60eca1` (rules + test rules) → `5acc669` (FirebaseBackend + test emulator) → `fc7a7df` (bộ lọc biệt danh) → `758c312` (xóa lớp theo trang 100) → `ccb5562` (định dạng Prettier, không đổi logic) → commit tài liệu này.

## 2. Kiểm thử (28/11/2026, trên máy phát triển)

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck` | Đạt |
| `npm test` | Đạt: 29 file, **463 test**. Phần của G là 28 test: filter 13, firebase-validate 10, firebase-rules 5. |
| `npm run test:rules` | Đạt: 2 file, **92 test** (rules 72 + backend trên emulator 20), khoảng 55–82 giây |
| `npm run build` | Đạt |
| Đóng gói thử `src/services/firebase.ts` cho trình duyệt (Vite, chế độ thư viện, không nén) | Đạt: khoảng 709 kB, nén gzip còn khoảng 191 kB. Phần này chỉ tải khi mở trang lớp học (import động trong `services/index.ts`). Bản `npm run build` hiện **chưa có** chunk Firebase, vì chưa giao diện nào gọi `getBackend()` (luồng H/I sẽ gọi). |
| Cổng emulator 8080 / 9099 / 4400 / 4500 sau khi chạy | Đã đóng (kiểm bằng `Get-NetTCPConnection`) |

Một lần chạy `test:rules`, ca "xóa lớp > 500 tài liệu" bị quá hạn chờ 15 giây khi đọc trang 500 tài liệu lúc máy đang bận. Đã sửa gốc bằng cách đổi sang trang 100 tài liệu (`758c312`). Ba lần chạy sau đều đạt. `npx prettier --check` trên các file mã của G: đạt.

## 3. Chưa làm / ngoài phạm vi

- **Dự án Firebase thật:** chưa tạo, đúng yêu cầu. Người dùng tự làm theo HDKT_G mục 6. Các điểm chỉ xác minh được trên dự án thật nằm ở CAN_XAC_MINH_G.
- **Giao diện:** chưa nối vào backend. Đó là việc của luồng H/I; agent chính gộp `services/index.ts`.
- **Bản giả `memory.ts`:** vẫn dễ dãi hơn bản thật ở bộ lọc biệt danh, biệt danh trong bài làm và kiểm dữ liệu câu hỏi. Đã ghi đề nghị cho agent chính ở YEU_CAU_TICH_HOP_G mục 2.
- **Rules không giới hạn tần suất đồng bộ** và không kiểm nội dung từng câu trả lời / câu tự soạn. Đây là giới hạn của engine rules và của gói Spark (không có Cloud Functions), đã ghi ở HDKT_G mục 7.
- **Danh sách từ cấm** do nhóm tự soạn, chưa đầy đủ; cần giáo viên rà lại (CAN_XAC_MINH_G mục 1).

## 4. Tự kiểm tra lại (cho người duyệt)

1. `git log --oneline ff0e752..phase-2-G-backend`: 6 commit, chỉ đụng file của luồng G (`git diff --stat ff0e752..phase-2-G-backend`).
2. `npm ci && npm run typecheck && npm test`: 463 test đạt.
3. `npm run test:rules` (cần Java ≥ 11): 92 test đạt. Sau đó kiểm cổng 8080/9099 đã đóng (HDKT_G mục 2).
4. Xem 4 ca bắt buộc: tìm `[BẮT BUỘC]` trong `tests/rules/firestore.rules.test.ts`.
5. Thử bằng tay:
   - Chạy `npm run emu` và `$env:VITE_FIREBASE_EMULATOR='1'; npm run dev`.
   - Khi giao diện lớp học đã được gộp: giáo viên tạo lớp, học sinh ở cửa sổ ẩn danh vào lớp → lặn → giáo viên thấy tiến độ.
6. `grep -rln "from 'firebase/" src`: chỉ có `src/services/firebase.ts`. `services/index.ts` chỉ import động `./firebase`.
7. `src/services/config.ts`: vẫn `FIREBASE_CONFIG = null`. Khóa duy nhất trong mã là `apiKey: 'demo-api-key'`, cấu hình giả dùng cho emulator (`EMULATOR_WEB_CONFIG` trong `firebase.ts`). Không có khóa hay bí mật thật nào.

## 5. Khai báo AI

| Phần | AI tạo | Ghi chú |
|---|---|---|
| `firestore.rules`, `firestore.indexes.json` | Có | Claude Code (mô hình Claude Opus) viết theo hợp đồng `docs/HOP_DONG_GD2.md` mục 4. Giới hạn engine đo bằng thử nghiệm trên Firestore Emulator. |
| `src/services/firebase.ts`, `firebase-validate.ts`, `firebase-limits.ts` | Có | Chỉ dùng SDK Firebase chính thức (gói `firebase` đã có trong `package.json`), không thêm gói npm. |
| Test `tests/rules/**`, `src/services/firebase-*.test.ts`, `src/core/filter.test.ts` | Có | Chạy trên Firestore/Auth Emulator, dự án `demo-lan-sau` (không chạm Firebase thật). |
| `src/core/filter.ts` + `src/data/blocked-words.json` | Có | AI tự soạn danh sách từ tục/xúc phạm phổ biến, không lấy từ nguồn ngoài. Chưa đầy đủ, cần giáo viên rà (CAN_XAC_MINH_G). Không có nội dung khoa học. |
| `docs/luong/*_G.md` (hướng dẫn tạo dự án Firebase, quyết định, yêu cầu tích hợp) | Có | Các bước trên Firebase console viết theo hiểu biết của AI về giao diện hiện tại; tên nút có thể khác. Người dùng làm theo và sửa lại nếu lệch. |
| Dữ liệu khoa học | **Không tạo mới** | Luồng G không đụng nội dung loài. |
