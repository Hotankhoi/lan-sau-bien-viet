# Quyết định – Luồng H (câu hỏi và giáo viên, mục 6.5, 6.6)

Người dùng vắng mặt trong lúc làm; chỗ nào hợp đồng chưa nói rõ, luồng H chọn phương án đơn giản, an toàn nhất và ghi lại ở đây.

## Môi trường

1. **node_modules:** ổ đĩa đầy, `npm ci` trong worktree lỗi "No space left on device" → xóa `node_modules` dở dang của worktree, dùng `node_modules` của thư mục gốc dự án (cùng `package-lock.json`, Node tự tìm lên thư mục cha). Không thêm/bớt gói nào.

## Ngân hàng câu hỏi (`scripts/questions/`, `src/data/questions.json`)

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

## Chấm và xáo đề (`src/core/quiz/`)

12. **Mỗi câu 1 điểm** (`QUESTION_MAX_POINTS`); điểm tối đa của bài = số câu.
13. **Đúng/Sai 4 ý**: thang 0 / 0,1 / 0,25 / 0,5 / 1 theo số ý đúng (`docs/QUYET_DINH_KY_THUAT.md`); ý bỏ trống = sai; `correct` chỉ khi đúng cả 4 ý.
14. **Trả lời ngắn**: chuẩn hóa NFC, chữ thường, gộp khoảng trắng, bỏ ngoặc kép bao ngoài và dấu câu cuối. Học sinh gõ **không dấu** → so với đáp án đã bỏ dấu (được chấp nhận, vì nhiều máy ở trường chưa có bộ gõ). Gõ **có dấu** thì phải đúng dấu. Tối đa 4 cách viết đáp án.
15. **Xáo**: thứ tự câu theo `hashSeed('quiz', uid, quizId)`; thứ tự đáp án/mệnh đề của từng câu theo `hashSeed('opt', uid, quizId, qid)` → thêm/bớt một câu không làm đổi đáp án các câu khác. Câu trả lời đổi về **thứ tự gốc** trước khi chấm/lưu; `answers[]` theo thứ tự câu của đề.

## Nhập CSV

16. Tự nhận dấu phân cách `,` / `;` (Excel tiếng Việt) / Tab; tên cột không phân biệt hoa thường, có dấu hay không; chấp nhận vài bí danh (`trac_nghiem`, `dung_sai`, `tra_loi_ngan`, `nb/th/vd`…); `muc_do` trống = nhận biết.
17. **Số dòng** = dòng vật lý trong file (tiêu đề là dòng 1, dòng trống vẫn đếm, ô có xuống dòng trong ngoặc kép chiếm nhiều dòng; báo ở dòng bắt đầu của bản ghi).
18. File có ký tự U+FFFD (không phải UTF-8) → lỗi `encoding` hướng dẫn lưu "CSV UTF-8"; không đoán bảng mã.
19. Id câu CSV = `c_csv_<băm nội dung>` (cùng nội dung → cùng id, không trùng id đã có); `reviewed: false`, `origin: 'csv'`; giải thích không bắt buộc. Giáo viên bấm "Đánh dấu đã duyệt" từng câu.
20. File > 1 MB (`CSV_MAX_BYTES`) không đọc (tránh treo máy; vượt xa 40 câu).

## Trang giáo viên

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

## Trình làm bài (`playQuiz`)

32. **Nháp trên máy**: `localStorage` khóa `lan-sau-quiz-draft-v1[_test]:<quizId>:<uid>` (không phải `SaveData`, không đụng `src/core/save.ts`); ghi sau mỗi câu trả lời và mỗi 5 giây; bỏ khi danh sách câu của đề đổi; xóa khi nộp thành công. Bị chặn lưu trữ → vẫn làm bài được.
33. **Thời gian làm** = thời gian trình làm bài đang mở (đo bằng `performance.now`, cộng dồn qua các lần mở nhờ nháp), **chốt ở lần bấm Nộp đầu tiên** (thử lại gửi không cộng thêm), kẹp `0…RESULT_DURATION_MAX`.
34. Đã bấm Nộp nhưng chưa gửi được rồi đóng trang → mở lại chỉ còn nút **Thử lại** (không sửa bài nữa, công bằng với bạn nộp được ngay).
35. **Thời gian gợi ý** (`settings.minutes > 0`): đếm ngược, hết giờ nhắc một lần, **không khóa bài** (bài về nhà / mạng chậm).
36. Thoát giữa chừng: hộp xác nhận, nháp được giữ. Nộp: hộp xác nhận báo số câu chưa trả lời.
37. `newSpecies` chỉ ghi khi `kind === 'homework'`; không ghi trường `undefined` (Firestore không nhận).
38. Giáo viên **Làm thử**: chạy đúng trình làm bài (uid giáo viên làm seed), không lưu nháp, không gửi kết quả, ghi rõ "Làm thử – không lưu".

## Kiểm thử

39. **"Trang thử tạm"** cho phần học sinh trong e2e (luồng I chưa ghép "Lớp của em"): `window.__lanSauTeacherTest.playAsStudent(mã, biệt danh, quizId, {failTimes})` trong `src/ui/teacher/testHook.ts`, **chỉ có khi `?test=1&backend=fake`**; gọi đúng các lệnh backend của học sinh (`ensureStudent`, `joinClass`, `getQuiz`, `submitResult`) và `playQuiz` thật; `failTimes` giả lỗi mạng để thử nút Thử lại.
40. Cờ "nghi bấm bừa" trong e2e kiểm tra bằng 2 bài làm ghi thẳng vào "máy chủ" giả (localStorage) với thời gian biết trước (bài của học sinh thật làm bằng Playwright có thời gian không cố định).
41. Test "chưa kết nối máy chủ" dựa vào `FIREBASE_CONFIG = null` trong bản build (đúng hiện trạng giai đoạn 2).
