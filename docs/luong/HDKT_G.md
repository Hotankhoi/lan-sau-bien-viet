# Hướng dẫn kỹ thuật – phần Backend lớp học (luồng G)

Đây là phần của luồng G trong `docs/HUONG_DAN_KY_THUAT.md`; agent chính gộp vào file đó. Gồm 7 mục: cấu trúc mã, chạy emulator, chạy test, sửa luật, sửa danh sách từ cấm biệt danh, **tạo dự án Firebase thật** và giới hạn đã biết.

## 1. Cấu trúc mã

| File | Vai trò | Ai sở hữu |
|---|---|---|
| `src/services/types.ts` | Hợp đồng `ClassBackend`, kiểu tài liệu Firestore, `BackendError` | agent chính |
| `src/services/index.ts` | `getBackend()` chọn bản: `?test=1&backend=fake` → bản giả; build có `VITE_FIREBASE_EMULATOR=1` → emulator; `FIREBASE_CONFIG` khác `null` → Firebase thật; còn lại → "chưa kết nối". SDK Firebase **tải lười** (import động), nên người chỉ chơi một mình không phải tải SDK. | agent chính |
| `src/services/config.ts` | `FIREBASE_CONFIG` (đang `null`) + địa chỉ emulator | agent chính |
| `src/services/memory.ts` | Bản giả (unit test + e2e), kiểm quyền giống rules | agent chính |
| `src/services/firebase.ts` | `createFirebaseBackend(opts)`: hiện thực toàn bộ `ClassBackend` bằng `firebase/app`, `firebase/auth`, `firebase/firestore`. Có hai app riêng: `lan-sau-hs` cho học sinh (ẩn danh) và `lan-sau-gv` cho giáo viên (Google). | G |
| `src/services/firebase-validate.ts` | Hàm thuần: kiểm dữ liệu trước khi gửi (phần rules không kiểm được) + `toBackendError` (đổi lỗi Firebase sang mã của hợp đồng) | G |
| `src/services/firebase-limits.ts` | Các giới hạn mà `types.ts` chưa có (id ≤ 40 ký tự, 3 sao/loài, bảng xếp hạng ≤ 50 lớp, trang xóa 100 tài liệu, hạn chờ đọc 15 giây…) | G |
| `firestore.rules` | Luật bảo mật; hằng số ở đầu file (`function C_…()`) | G |
| `firestore.indexes.json` | Chỉ mục ghép. Hiện **trống** vì mọi truy vấn chỉ dùng một trường. | G |
| `firebase.json`, `.firebaserc` | Cấu hình CLI + emulator (Auth 9099, Firestore 8080); dự án mặc định `demo-lan-sau` | G |
| `scripts/firebase/emu.mjs` | Chạy Firebase CLI với Java đã cài, không cần sửa PATH | G |
| `tests/rules/firestore.rules.test.ts` | 72 test luật (`@firebase/rules-unit-testing`), có 4 ca bắt buộc | G |
| `tests/rules/backend.test.ts` | 20 test FirebaseBackend thật trên emulator: 10 kịch bản giống hệt `memory.test.ts` + 10 ca riêng | G |
| `src/services/firebase-rules.test.ts` | Chạy trong `npm test`, không cần emulator: hằng số trong rules phải bằng hằng số TypeScript | G |
| `src/core/filter.ts`, `src/data/blocked-words.json` | Bộ lọc biệt danh (`checkNickname`) + danh sách từ cấm | G |

Mô hình dữ liệu: `docs/HOP_DONG_GD2.md` mục 4. Lý do của từng lựa chọn: `docs/luong/QUYET_DINH_G.md`.

## 2. Emulator (chạy trên máy, không cần dự án Firebase thật)

Cần có **Java ≥ 11**. Script tự tìm JDK trong `JAVA_HOME`, `C:\Program Files\Microsoft`, `C:\Program Files\Java`, `C:\Program Files\Eclipse Adoptium` hoặc `/usr/lib/jvm`. Firebase CLI có sẵn trong `devDependencies` (`firebase-tools`), nên chỉ cần `npm ci`.

Dự án `demo-lan-sau`: tiền tố `demo-` nghĩa là chỉ chạy trên máy. Không cần đăng nhập, không cần khóa, và không chạm tới Firebase thật.

```bash
npm run emu          # bật emulator Auth (127.0.0.1:9099) + Firestore (127.0.0.1:8080), giữ chạy; Ctrl+C để tắt
npm run test:rules   # tự bật emulator → chạy tests/rules/** → tự tắt (khoảng 1–1,5 phút)
```

Muốn chạy riêng một file test:

```bash
node scripts/firebase/emu.mjs exec "npx vitest run -c vitest.rules.config.ts tests/rules/backend.test.ts"
```

Muốn **chơi thử game nối với emulator**:

1. Cửa sổ dòng lệnh 1: `npm run emu`.
2. Cửa sổ dòng lệnh 2: PowerShell `$env:VITE_FIREBASE_EMULATOR='1'; npm run dev`, hoặc bash `VITE_FIREBASE_EMULATOR=1 npm run dev`.
3. Mở http://127.0.0.1:5173.

Khi đó:
- Giáo viên "đăng nhập Google" bằng một tài khoản giả, không có cửa sổ popup. Mã tài khoản giả được giữ trong `localStorage['lan-sau-emu-teacher-v1']`, nên đăng nhập lại vẫn là cùng một giáo viên. Muốn đóng vai giáo viên khác: xóa khóa đó, hoặc mở cửa sổ ẩn danh.
- Học sinh đăng nhập ẩn danh như bản thật.
- Dữ liệu mất khi tắt emulator.

**Tắt xong phải kiểm tra cổng đã đóng.** PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 8080,9099,4400,4500 -State Listen -ErrorAction SilentlyContinue
```

Lệnh không in gì nghĩa là đã tắt hết. Nếu còn, dừng tiến trình theo cột `OwningProcess`: `Stop-Process -Id <số>`.

Lưu ý về emulator:
- Giao diện Emulator UI đang tắt (`"ui": { "enabled": false }` trong `firebase.json`) cho đỡ tốn bộ nhớ. Muốn xem dữ liệu thì tạm bật lại.
- Emulator **không báo thiếu chỉ mục ghép**. Bản thật thì báo lỗi `failed-precondition` khi thiếu chỉ mục (xem mục 4).

## 3. Kiểm thử

| Lệnh | Gồm | Cần emulator |
|---|---|---|
| `npm test` | Toàn bộ unit test. Phần của G: `src/core/filter.test.ts` (13), `src/services/firebase-validate.test.ts` (10), `src/services/firebase-rules.test.ts` (5) | không |
| `npm run test:rules` | `tests/rules/firestore.rules.test.ts` (72) + `tests/rules/backend.test.ts` (20) | tự bật |

Test luật dùng `@firebase/rules-unit-testing`:
- `asTeacher(uid)` đăng nhập với `sign_in_provider: 'google.com'`, `asStudent(uid)` với `'anonymous'` (xem `tests/rules/helpers.ts`).
- Dựng dữ liệu bằng `seedRaw` (bỏ qua rules).
- Ca bị từ chối dùng `mustFail(promise, 'nhãn')`, để biết ngay ca nào hỏng.
- Bốn ca bắt buộc của mục 6.2 đánh dấu `[BẮT BUỘC]`.

Test backend tạo nhiều "máy" bằng `createFirebaseBackend({ emulator: true, appSuffix: '-mayN' })`: mỗi app Firebase tên riêng là một danh tính riêng. Dữ liệu được xóa (`clearFirestore`) trước mỗi test.

## 4. Sửa luật (`firestore.rules`)

1. Sửa luật. Cần số mới thì thêm hàm `function C_TEN() { return …; }` ở đầu file, cùng số đó trong `src/core/types.ts` (hoặc `firebase-limits.ts`), rồi thêm cặp tên vào bảng so sánh trong `src/services/firebase-rules.test.ts`. Thân luật **không được có số trần** (ngoài 0 và 1); test sẽ báo nếu có.
2. Nhớ giới hạn của engine (đo trên emulator, xem QUYET_DINH_G):
   - tối đa 10 lệnh `get()`/`exists()` cho một yêu cầu đọc/ghi một tài liệu, 20 cho lô/transaction;
   - khoảng 1000 biểu thức mỗi yêu cầu, và tham số hàm bị tính lại mỗi lần dùng;
   - chuỗi `&&` quá dài không biên dịch được;
   - `size()` của chuỗi đếm UTF-16;
   - không có vòng lặp, nên đừng kiểm từng phần tử của danh sách dài.
3. Thêm test cho cả ca được phép lẫn ca bị từ chối vào `tests/rules/firestore.rules.test.ts`.
4. Chạy `npm test` (so hằng số) và `npm run test:rules`.
5. Đổi mô hình dữ liệu thì phải sửa cùng lúc `types.ts`, `memory.ts`, `firebase.ts`, `firebase-validate.ts`, rules và cả hai bộ test.
6. Thêm truy vấn lọc/sắp xếp theo **từ hai trường trở lên** thì phải thêm chỉ mục vào `firestore.indexes.json`, vì emulator không nhắc.
7. Đưa lên dự án thật: `npx firebase deploy --only firestore:rules,firestore:indexes --project <id-dự-án>` (mục 6, bước 8). Luật mới có thể mất vài phút mới áp dụng hết.

## 5. Danh sách từ cấm cho biệt danh (`src/data/blocked-words.json`)

`checkNickname(raw)` chạy các bước theo thứ tự, dừng ở bước đầu tiên không qua:

1. **Chuẩn hóa:** NFC, gộp khoảng trắng.
2. **Độ dài:** 2–20 ký tự.
3. **Ký tự:** chỉ chữ Latin (có dấu tiếng Việt), số, dấu cách, `.` `_` `-`.
4. **Từ cấm:** so với danh sách.

Kết quả là `{ ok: true, nickname }` hoặc `{ ok: false, reason }`.

Danh sách có 3 nhóm. Ghi chú cũng có ngay trong `_ghiChu` của file.

| Nhóm | So khớp | Khi nào dùng |
|---|---|---|
| `words` | Nguyên từ hoặc cụm từ, **sau khi bỏ dấu** (chữ thường a-z, 0-9) | Từ mà khi bỏ dấu **không** trùng từ thường |
| `accented` | Nguyên từ hoặc cụm từ, **giữ dấu** (NFC, chữ thường) | Từ tục tiếng Việt mà khi bỏ dấu lại trùng từ thường: `lồn` (lồng, lon), `cặc` (các), `điếm` (điểm)… |
| `embedded` | **Ở bất kỳ đâu** sau khi bỏ dấu và bỏ dấu cách/chấm/gạch | Chỉ cho tổ hợp chữ không thể ghép tình cờ từ âm tiết tiếng Việt (có f, w, z, sh, ss…) |

Bộ lọc tự xử lý các kiểu lách sau, nên **không cần** thêm biến thể vào danh sách:
- chữ toàn khổ;
- số thay chữ (0→o 1→i 3→e 4→a 5→s 7→t), chỉ áp dụng trong từ có cả chữ lẫn số;
- lặp chữ (`fuuuck`);
- chèn dấu chấm hoặc dấu cách giữa các chữ (`f.u.c.k`).

Biệt danh có từ 8 chữ số liền nhau trở lên (giống số điện thoại) cũng bị chặn.

Thêm từ:
1. Chọn đúng nhóm.
2. Thêm một ví dụ vào mảng `BAD` của `src/core/filter.test.ts`.
3. Chạy `npx vitest run src/core/filter.test.ts`. Test kiểm định dạng file, kiểm mỗi từ trong danh sách tự bị chặn, và kiểm **không chặn nhầm** tên 46 loài (có dấu, không dấu, tiếng Anh, tên khoa học) cùng ~65 biệt danh thường như "Cá Heo 07", "Rùa Xanh", "Ốc Anh Vũ", "Cá Đèn Lồng", "Điểm Cao", "Phúc Khang".

Thêm loài mới thì test tự quét tên loài đó.

Bộ lọc chỉ chạy ở trình duyệt: ở giao diện và trong `FirebaseBackend.joinClass`. Rules chỉ kiểm độ dài và ký tự, vì không đủ ngân sách để duyệt danh sách. Giáo viên vẫn là người giám sát cuối: biệt danh chỉ giáo viên của lớp đó xem được.

## 6. Tạo dự án Firebase thật (gói Spark – miễn phí)

Do **người của nhóm** tự làm, bằng tài khoản Google của nhóm hoặc trường, không dùng tài khoản của học sinh. Agent không tạo dự án và không đăng nhập thay. Tên nút trên Firebase console có thể khác đôi chút theo thời gian.

1. **Tạo dự án.**
   - Vào https://console.firebase.google.com → **Create a project / Tạo dự án** → đặt tên (ví dụ `lan-sau-so-tay-bien-viet`).
   - Ở bước Google Analytics, **tắt** Analytics: game không dùng analytics.
   - Dự án mới ở gói **Spark** (miễn phí, không cần thẻ). **Không** nâng lên Blaze.
2. **Bật Firestore.**
   - Build → **Firestore Database** → **Create database** → giữ cơ sở dữ liệu `(default)`.
   - Vị trí: **`asia-southeast1` (Singapore)**, gần Việt Nam nhất. **Không đổi được sau này.**
   - Chọn **Start in production mode** (chặn hết; luật thật sẽ deploy ở bước 8) → Create.
3. **Bật đăng nhập ẩn danh.** Build → **Authentication** → Get started → thẻ **Sign-in method** → **Anonymous** → Enable → Save.
4. **Bật đăng nhập Google.**
   - Cũng ở thẻ đó: **Google** → Enable.
   - "Project public-facing name": tên game.
   - "Project support email": email của nhóm hoặc trường.
   - Save.
5. **Thêm tên miền được phép đăng nhập.** Authentication → thẻ **Settings** → **Authorized domains** → **Add domain** → `hotankhoi.github.io`. `localhost` và `<id-dự-án>.firebaseapp.com` đã có sẵn.
6. **Đăng ký Web app.**
   - Project Overview → **Add app** → biểu tượng **Web (`</>`)** → đặt tên (ví dụ `lan-sau-web`).
   - **Không** tích Firebase Hosting (game chạy trên GitHub Pages) → Register app.
   - Chép đối tượng `firebaseConfig` hiện ra.
7. **Dán cấu hình vào `src/services/config.ts`:**

   ```ts
   export const FIREBASE_CONFIG: FirebaseWebConfig | null = {
     apiKey: '…',
     authDomain: '<id-dự-án>.firebaseapp.com',
     projectId: '<id-dự-án>',
     storageBucket: '<id-dự-án>.firebasestorage.app',
     messagingSenderId: '…',
     appId: '…',
   };
   ```

   - Nếu có dòng `measurementId` (chỉ có khi bật Analytics) thì bỏ đi.
   - Cấu hình web **không phải bí mật**: bảo mật dựa vào `firestore.rules`.
   - **Tuyệt đối không** đưa vào kho mã: file khóa service account (`*-firebase-adminsdk-*.json`), mật khẩu, hay token đăng nhập.
   - Sau khi dán, hai e2e đang giả định *chưa có cấu hình* phải sửa (ví dụ chỉ chạy khi `FIREBASE_CONFIG` là `null`): `tests/e2e/teacher.spec.ts` ("chưa kết nối máy chủ lớp học") và `tests/e2e/class.spec.ts` ("chưa có máy chủ lớp học").
8. **Đưa luật + chỉ mục lên dự án**, trên máy của người trong nhóm:

   ```bash
   npm ci                      # cài cả firebase-tools (có sẵn trong devDependencies)
   npx firebase login          # mở trình duyệt để đăng nhập; token ở lại trên máy, không vào kho mã
   npx firebase deploy --only firestore:rules,firestore:indexes --project <id-dự-án>
   ```

   - Không muốn dùng `npx` thì cài CLI toàn máy: `npm install -g firebase-tools`.
   - Muốn gõ ngắn hơn: thêm bí danh vào `.firebaserc` (`"projects": { "default": "demo-lan-sau", "prod": "<id-dự-án>" }`), rồi dùng `--project prod`.
   - **Giữ `default` là `demo-lan-sau`**, để lỡ quên `--project` thì lệnh không đụng dự án thật.
   - Kiểm tra: Firestore Database → thẻ **Rules** phải hiện đúng nội dung `firestore.rules` với giờ vừa deploy.
9. **Trước buổi dùng thử đông người, xin tăng hạn mức tạo tài khoản.**
   - Firebase giới hạn **100 tài khoản mới mỗi giờ cho mỗi địa chỉ IP**.
   - Cả trường dùng chung một mạng Wi-Fi thường chỉ có một IP. Mỗi học sinh tạo một tài khoản ẩn danh ở lần đầu vào lớp, nên quá khoảng 100 em trong một giờ sẽ bị từ chối.
   - Cách xin tăng: Authentication → **Settings** → mục **Sign-up quota** → đặt số tài khoản mỗi giờ cao hơn, kèm ngày bắt đầu và kết thúc trùng đợt dùng thử. Mức tăng chỉ là **tạm thời**; xem giới hạn tối đa ngay trên trang.
10. **Build và đưa lên GitHub Pages** như giai đoạn 1 (agent chính hoặc người dùng đẩy lên `main`). Sau đó thử một vòng trên `https://hotankhoi.github.io/…`:
    - Giáo viên đăng nhập Google → tạo lớp thử.
    - Một máy hoặc cửa sổ ẩn danh khác nhập mã lớp + biệt danh → lặn một lượt → giáo viên thấy tiến độ.
    - Xóa lớp thử.
11. **Không bắt buộc – giới hạn khóa API theo trang web.**
    - Vào Google Cloud console → APIs & Services → Credentials → khóa "Browser key (auto created by Firebase)" → Application restrictions → **Websites**.
    - Thêm `https://hotankhoi.github.io/*` **và** `https://<id-dự-án>.firebaseapp.com/*`. Thiếu địa chỉ thứ hai thì cửa sổ đăng nhập Google không chạy.
    - Thêm cả địa chỉ localhost nếu chạy thử bằng `npm run dev`.
    - Sau khi giới hạn, thử lại bước 10; hỏng thì bỏ giới hạn.
12. **Theo dõi hạn mức miễn phí:** Firestore → **Usage**, Authentication → **Usage**. Bảng hạn mức Spark có trong `docs/QUYET_DINH_KY_THUAT.md`, mục "Giai đoạn 2 – chung".

Không dùng App Check (cần reCAPTCHA, là dịch vụ bên thứ ba) và không dùng Cloud Functions (gói Spark không có).

## 7. Giới hạn đã biết (chấp nhận ở giai đoạn này)

- **Nội dung câu trả lời và câu tự soạn** chỉ được client kiểm. Rules chỉ kiểm số phần tử, vì không đủ ngân sách. Một học sinh cố ý sửa mã client có thể ghi câu trả lời sai dạng vào bài làm của chính mình; giao diện giáo viên phải hiển thị phòng thủ.
- **Không giới hạn tần suất:** thành viên lớp có thể đồng bộ liên tục, mỗi lần tối đa 300 Điểm Xanh / 60 rác. Rules không đếm thời gian, và gói Spark không có Cloud Functions. Mức tăng của lớp luôn bằng mức tăng trên bản ghi của chính em đó, nên giáo viên nhìn danh sách học sinh là thấy.
- **Xóa lớp chạy ở trình duyệt giáo viên.** Nếu học sinh vào lớp đúng lúc đang xóa, có thể còn sót bản ghi học sinh mồ côi. Lớp đã bị xóa nên không ai đọc được bản ghi đó, nhưng nó vẫn chiếm chỗ.
- **Mất kết nối đúng lúc máy chủ vừa nhận lệnh ghi** (rất hiếm): lệnh ghi một lần (cộng điểm, nộp bài) có thể báo `offline` dù đã ghi. Lần đồng bộ sau gửi lại phần đó, nên lớp có thể bị cộng 2 lần, tối đa một mức 300 / 60.
- **Bảng xếp hạng công khai** chỉ có tên lớp + tổng Điểm Xanh, ai cũng đọc được: nhắc giáo viên không ghi tên người vào tên lớp.
