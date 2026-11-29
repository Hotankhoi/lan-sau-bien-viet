# Quyết định tự đưa ra – luồng J (cốt truyện theo chương + sự kiện theo lịch)

Người dùng vắng mặt; luồng tự quyết theo phương án đơn giản, an toàn. Mỗi mục: vấn đề → lựa chọn → lý do.

## Dữ liệu

1. **Chương nằm trong `story/chapters/*.json`** (không phải `story/ch*.json` như gợi ý). Mẫu glob `ch*.json` sẽ bắt nhầm `characters.json`. Thư mục riêng → mọi file trong đó là một chương, thêm chương = thêm file.
2. **Thêm chương 2 "Đồng cỏ dưới nước"** (4 bước, `requires` = chương 1). Đề bài chỉ yêu cầu chương 1, nhưng cần ít nhất 2 chương để thấy được "phần mở khóa" (chương khóa → mở sau khi xong chương 1). Chương 2 chỉ dùng câu đã có trong species.json / ecosystems.json, một câu suy luận được đánh dấu CAN_XAC_MINH.
3. **Chương 1 chơi được ngay từ đầu:** cả 6 bước ở miền Trung (vùng mở sẵn), tầng 1–2. Không dùng `khoi_xa` (cần 24 loài + bình oxy cấp 2) dù cá bướm chỉ ("loài chỉ thị" của rạn) rất hợp chủ đề – học sinh mới không làm được.
4. **Bước "hành vi tốt"**: "Lặn nhẹ nhàng" (`no_coral_dive` ×2 ở miền Trung) và "Dọn rác cho rạn" (`trash` ×5 ở miền Trung). Lượt dưới 20 giây không tính (dùng lại `MIN_DIVE_SECONDS` của nhiệm vụ hằng ngày).
5. **Mỗi câu thoại có thể có `status: "CAN_XAC_MINH"` và `from` (lấy từ dữ liệu nào)** – người duyệt biết câu nào cần nguồn, câu nào chỉ nhắc lại dữ liệu sẵn có. Giao diện hiện 🔎 sau câu chưa có nguồn và một dòng chú thích cho cả chương.
6. **Nhân vật hư cấu bắt buộc** (`fictional: true`, validator từ chối nhân vật không hư cấu). Avatar là emoji. Chân trang Nhật ký ghi "Nhân vật và tình tiết trong truyện là hư cấu".
7. **Biểu tượng sự kiện 🏝️ thay cho cờ 🇻🇳**: Windows không vẽ emoji cờ (hiện thành chữ "VN").
8. **Phần thưởng:** chương 1 = 60, chương 2 = 50 Điểm Xanh; sự kiện 30 / 25 (nhiệm vụ hằng ngày 10–20). Cộng vào `green` và `greenTotal` như nhiệm vụ hằng ngày. Danh hiệu chữ ("Thám tử rạn san hô", "Người giữ đồng cỏ biển") suy từ `claimed` của chương – không cần trường lưu mới.
9. **Nhiệm vụ sự kiện:** Tuần lễ Biển và Hải đảo – nhặt 10 rác ở vùng nào cũng được; Ngày Đại dương – chụp 5 loài khác nhau trong ngày. Cả hai làm được ở vùng mở sẵn.

## Luật chấm

10. **Mục tiêu bước = `MissionGoal` + bộ lọc vùng/tầng cho mọi loại + 2 loại mới** (`photo_list`: chụp các loài trong danh sách, `photo_ecosystem`: chụp N loài thuộc hệ sinh thái). Các loại cũ chấm bằng `diveContribution` của nhiệm vụ hằng ngày (giống hệt), loại chụp loài chấm riêng để không đếm trùng loài qua nhiều lượt (`counted`).
11. **Mỗi lượt lặn xong tối đa MỘT bước của mỗi chương.** Bước sau bắt đầu từ 0 sau lượt đó. Lý do: người chơi đọc lời giao nhiệm vụ mới của nhà khoa học trước khi làm (truyện có nhịp), và không "lướt" hết chương trong một lượt. Bù lại: bước nào cũng làm được ở vùng mở sẵn, lời giao bước sau hiện cùng "Kết quả bước trước".
12. **Idempotent bằng dấu lượt lặn `#<startedAt>` trong `counted`.** Gọi lại cùng lượt → không đổi; chỉ giữ dấu của lượt gần nhất (`counted` không phình; save.ts cắt ở 200 mục). Id loài không bắt đầu bằng `#`.
13. **Mọi chương đã bắt đầu mà chưa xong đều nhận tiến độ** (không chỉ chương `active`). `active` = chương mở gần nhất. Hiện tại chuỗi `requires` khiến thường chỉ có một chương đang làm.
14. **Phải bấm "Bắt đầu chương"** thì lượt lặn mới được tính (lượt lặn trước đó không tính) – để người chơi đọc lời mở đầu.
15. **Mở chương sau khi chương trước xong mọi bước** (không bắt buộc đã nhận thưởng).
16. **File JSON bị bớt bước** (step ≥ số bước) → coi chương đã xong; chương bị xóa khỏi JSON → bỏ qua khi hiển thị, tiến độ trong bộ lưu giữ nguyên.

## Sự kiện

17. **Khoảng ngày "MM-DD" bao gồm hai đầu, lặp mỗi năm; hỗ trợ khoảng vắt qua năm mới** (khóa theo năm bắt đầu đợt). "02-29" chỉ bật năm nhuận. So sánh chuỗi "MM-DD" nên năm nhuận tự đúng.
18. **"Hôm nay" của sự kiện = giờ máy lúc kết thúc lượt lặn** (không dùng `startedAt`): lượt lặn qua nửa đêm tính cho ngày nổi lên; đồng nhất với ngày giả của chế độ kiểm thử.
19. **Ngày giả `?today=YYYYMMDD` chỉ khi `?test=1`**, đọc một lần lúc nạp trang (các màn khác có thể xóa tham số URL của mình sau đó). Ngày không có thật → bỏ qua.
20. **Nhận thưởng sự kiện bằng nút trên thẻ sự kiện** khi đợt đang diễn ra; xong mà quên nhận → lần mở game đầu tiên sau khi đợt kết thúc **tự trả thưởng** + toast (không mất thưởng).
21. **Báo sự kiện một lần mỗi đợt** (`events.seen["<id>:<năm>"]`), bằng toast khi màn tiêu đề đã hiện (chờ màn tiêu đề thay vì hẹn giờ cố định – game còn tải cảnh Phaser lúc `onAppStart` chạy, hẹn giờ 2 giây thường báo khi người chơi chưa thấy gì).
22. **Thẻ sự kiện là một màn riêng** (nút quay lại về màn tiêu đề hoặc Nhật ký), không phải hộp nổi – giống các màn khác, không chặn menu, vừa 390×844.
23. **Dải sự kiện đặt ngay dưới "Lặn nhanh"** (chỗ App đã chừa), mỗi sự kiện một nút ≥ 48 px, ngày 8/6 có 2 nút. `width:0; min-width:100%` để không nới rộng cột menu (cách của luồng F).

## Kỹ thuật

24. **`validateChapters(chs, refs)` nhận một đối tượng `StoryRefs`** (loài kèm vùng/tầng/hệ sinh thái, vùng kèm tầng, hệ sinh thái, nhân vật) thay vì `(speciesIds, regionIds)`: bắt được bước không chơi được (ví dụ loài không sống ở vùng ghi trong bước, tầng 3 ở vùng không có tầng 3, không đủ loài cho `photo_ecosystem`).
25. **Lúc nạp, chương/sự kiện/nhân vật hỏng bị bỏ qua** (game vẫn chạy); chương phụ thuộc chương hỏng cũng bị bỏ; bản dev in cảnh báo console. Dữ liệu thật được Vitest kiểm (`src/core/story.test.ts`, `events.test.ts`). Chủ đề không có `story/` hoặc `events.json` → danh sách rỗng (dùng `import.meta.glob` nên không lỗi build).
26. **Một namespace i18n `story`** cho cả cốt truyện lẫn sự kiện (không tách `events.json`) – ít file, khóa `story.event.*`.
27. **Ngày hiển thị bằng `Intl` (`toLocaleDateString` vi-VN / en-GB)** → "1 tháng 6" / "1 June", không viết cứng tên tháng.
28. **Khóa vùng/tầng dùng lại `regionLock` / `tierLock`** (systems/Progress.ts). Chuỗi lý do khóa còn viết cứng tiếng Việt trong file đó – thuộc luồng K.
29. **"Lặn ngay"** qua `maybeOnboarding` rồi `ctx.dive(vùng, tầng)` như Lặn nhanh; vùng/tầng suy từ mục tiêu (`goalTarget`); bị khóa → hiện lý do + nút "Mở bản đồ".
30. **Toast sau lượt lặn:** xong chương (ach), xong bước (good), tiến độ bước (info), tiến độ/xong nhiệm vụ sự kiện. Có thể xếp chồng với toast nhiệm vụ hằng ngày – chấp nhận vì mỗi loại chỉ một dòng.
