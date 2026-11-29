# Báo cáo luồng M – Dịch tiếng Anh (giai đoạn 3, TR5)

Nhánh `phase-3-M-en`, worktree `D:/lan-sau-p3/M`. Đề bài: "Tiếng Anh: hoàn thiện en.json… Bản dịch nội dung khoa học đánh dấu cần duyệt."

## 1. Đã làm

| Phần | File | Số lượng |
|---|---|---|
| Chuỗi giao diện – 14 mảng đã có | `src/data/i18n/en/{about,backend,class,common,compare,controls,journal,lesson,pages,progress,settings,teacher,title,trust}.json` | **1282 khóa** (đủ 100% khóa của bản `vi/`, không thừa) |
| Vùng biển + tầng nước | `src/themes/bien-viet/i18n/en/theme.json` | 26 chuỗi |
| Loài | `src/themes/bien-viet/i18n/en/species.json` | 46 loài, 265 trường (`visual`, `appearance`, `description`, `funFact`, `ecoRole`, 15 `dangerNote`, 20 `conservation`) |
| Hệ sinh thái | `src/themes/bien-viet/i18n/en/ecosystems.json` | 4 hệ, 12 trường |
| Thành tựu | `src/themes/bien-viet/i18n/en/achievements.json` | 18 mục, 36 trường |
| Đánh dấu cần duyệt | mỗi mục loài/hệ sinh thái/thành tựu có `"_reviewed": false`; `docs/BAN_DICH_CAN_DUYET.md` | – |
| Test | `src/data/i18n/i18n-en.test.ts` | **55 test** |

Tổng: **1621 chuỗi** đã dịch (1282 giao diện + 339 nội dung chủ đề).

`docs/BAN_DICH_CAN_DUYET.md`: giải thích bản dịch do AI làm, chưa duyệt, bản tiếng Việt là chính; phạm vi; thứ tự ưu tiên duyệt (an toàn → bảo tồn/pháp lý → loài `needsVerification` → còn lại); bảng 46 loài có cột IUCN, nguy hiểm, cảnh báo, bảo tồn, Sách Đỏ, ô "Đã duyệt"; 12 điểm cụ thể nên xem; **bảng thuật ngữ** (~60 mục); cách duyệt (sửa JSON, đổi `_reviewed` thành `true`, chạy test) + bảng ký duyệt.

Test kiểm tra, với 14 mảng khai báo cứng: đủ khóa và không thừa khóa, chỉ có chuỗi, không rỗng, cùng tập tham số `{x}`, **cùng emoji, cùng mọi con số**, cùng khoảng trắng đầu/cuối, không còn chữ có dấu tiếng Việt trừ tên riêng cho phép (11 địa danh + "Lặn Sâu"); với nội dung chủ đề: mọi id loài/hệ sinh thái/thành tựu có bản dịch, không có id lạ, khóa trường hợp lệ (phải là trường chuỗi của bản gốc, trong danh sách được dịch), đủ trường cần dịch, có `_reviewed` boolean; `localizeList` phủ đúng bản dịch khi `en`, giữ `nameSci`/`iucn`, bỏ qua `_reviewed`, trở lại tiếng Việt khi `vi`. Đã thử cố ý làm sai (đổi tham số, thêm số, để chữ tiếng Việt) – test báo đúng.

## 2. Kiểm tra (trạng thái cuối)

- `npx tsc --noEmit -p .` – 0 lỗi.
- `npx vitest run` – 51 file, **705/705** test qua (gồm 55 test mới).
- `npx prettier --check src/core scripts tests` – sạch (file test và JSON mới cũng đúng Prettier).
- `npm run build` – thành công.
- `PW_PORT=4314 npx playwright test tests/e2e/smoke.spec.ts` – 2/2 (desktop + mobile).
- Xem thử bằng tay với `?lang=en` (1366×768 và 390×844, ảnh chỉ để xem, không commit): màn tiêu đề, Sổ tay, thẻ loài, "Read more", Mục tiêu – không lỗi JS, không cuộn ngang. Phát hiện và sửa: tiêu đề Sổ tay dài bị bẻ 4 dòng trên điện thoại (rút thành "📖 Field Journal"); lỗi số nhiều kiểu "Photographed 1 times", "Dive 1 times" (viết lại câu không phụ thuộc số).

## 3. Tự quyết

Xem `docs/luong/QUYET_DINH_M.md` (17 mục). Chính: giữ tên "Lặn Sâu", phụ đề "Vietnam Sea Field Journal"; Sổ tay → Field Journal; Tầng → Zone (Sunlight/Twilight/Abyss); Vịnh Bắc Bộ → Gulf of Tonkin, Biển Đông → East Sea, địa danh nhỏ giữ tiếng Việt có dấu; chính tả Anh-Anh; câu ghi chú "bản tham khảo, bản tiếng Việt là chính" trên trang Quyền riêng tư và Thư phụ huynh; câu gốc có thể chưa chuẩn vẫn dịch sát và đưa vào danh sách cần duyệt.

## 4. Chưa làm / ngoài phạm vi

- **Chưa có người duyệt** bản dịch (cần giáo viên/chuyên gia đọc tiếng Anh – ưu tiên `dangerNote`, `conservation`, `trust.json`).
- Ngân hàng câu hỏi `questions.json` và `prepost-questions.json` không thuộc phạm vi luồng M và chưa có cơ chế phủ bản dịch → khi chơi tiếng Anh, câu hỏi vẫn tiếng Việt (ghi ở `YEU_CAU_TICH_HOP_M.md`).
- Chuỗi còn trong code (bảng IUCN/độ hiếm/nguy hiểm/gợi ý hành vi ở `src/data/types.ts`…) là việc của luồng K – khi xem thử vẫn thấy "IUCN: Sẽ nguy cấp (VU)", gợi ý hành vi tiếng Việt trên thẻ "Not found yet".
- Namespace mới của luồng J/K (story, events, app…) không thuộc test này.
- i18n chưa hỗ trợ số nhiều (đã viết câu tránh lỗi; đề xuất ở `YEU_CAU_TICH_HOP_M.md`).

## 5. Cần xác minh

`docs/luong/NOI_DUNG_M.md` (để gộp vào `docs/NOI_DUNG_CAN_XAC_MINH.md`) và chi tiết ở `docs/BAN_DICH_CAN_DUYET.md` mục 3–4.
