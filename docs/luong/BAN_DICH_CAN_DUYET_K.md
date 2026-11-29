# Bản dịch tiếng Anh cần duyệt – luồng K

Bản dịch do AI viết (luồng K), chưa có người duyệt. Agent chính gộp vào `docs/BAN_DICH_CAN_DUYET.md` (file của luồng M). Bản tiếng Việt gốc giữ nguyên, không thêm số liệu mới – chỉ dịch đúng câu đã có trong game.

## Nội dung khoa học / an toàn (ưu tiên duyệt)

| Khóa (`src/data/i18n/en/…`) | Nội dung | Điểm cần người duyệt xem |
|---|---|---|
| `info.iucn.{LC,NT,VU,EN,CR,NE}.name/text` | Tên bậc IUCN + giải thích | Tên bậc theo thuật ngữ chính thức IUCN (Least Concern, Near Threatened, Vulnerable, Endangered, Critically Endangered, Not Evaluated); lời giải thích dịch sát bản Việt |
| `info.redbook` | Giải thích Sách Đỏ Việt Nam ("bản gần nhất xuất bản năm 2007") | Tên tiếng Anh "Vietnam Red Data Book"; năm 2007 giữ nguyên từ bản Việt (chưa kiểm lại nguồn) |
| `info.conservationFallback` | Lời nhắc bảo tồn mặc định | – |
| `info.behavior.*` | Gợi ý tìm loài theo hành vi | Lời chơi game, không phải dữ kiện |
| `info.danger.*`, `info.rarity.*` | Safe / Caution / Dangerous / Extremely dangerous; Common / Uncommon / Rare / Legendary | – |
| `gear.sub.science` | Áp suất ở 200 m ≈ 21 atm, thợ lặn giải trí ≈ 30–40 m, tàu lặn vỏ chịu áp lực | Số liệu giữ nguyên bản Việt |
| `app.tip.1–5` | Mẹo khi tải lượt lặn (ánh sáng đỏ bị hấp thụ trước, +1 atm mỗi 10 m, san hô hồi phục hàng chục năm, nhựa tồn tại hàng trăm năm) | Số liệu giữ nguyên bản Việt |
| `classroom.q.safety*`, `classroom.q.dangerNone` | Câu hỏi an toàn khi bị sinh vật biển chích/đốt; số cấp cứu **115** (Việt Nam) | Giữ số 115 vì người chơi ở Việt Nam |
| `classroom.setup.step1–4` | Hướng dẫn giáo viên dùng Chế độ lớp học | – |

## Địa danh trên bản đồ (`app.vnmap.*`)

"Hoang Sa Archipelago", "Truong Sa Archipelago", "(Viet Nam)", "EAST SEA", "Gulf of Tonkin", "VIET NAM", "Ha Noi", "Da Nang", "Ho Chi Minh City", "Phu Quoc", "Con Dao", la bàn "N".
Cần người duyệt xác nhận cách gọi tiếng Anh theo quy ước chính thức của Việt Nam (đặc biệt tên hai quần đảo, Biển Đông = East Sea, "Gulf of Tonkin" hay "Bac Bo Gulf").

## Giao diện (không phải nội dung khoa học)

`app.*` (tổng kết, tạm dừng, bản đồ, nâng cấp, thành tựu), `classroom.quiz/result.*`, `tools.*`, `gear.*.name/desc`, `gear.lock.*`, `meta.*`. Thuật ngữ thống nhất với bản dịch của M (đã gộp vào phase-3): "Field Journal" (Sổ tay), "Research Points" (Điểm Nghiên cứu), "Green Points" (Điểm Xanh), "Zone" (Tầng – tên tầng của chủ đề là "Zone 1 – Sunlight / Zone 2 – Twilight / Zone 3 – Abyss"), "record" (ghi nhận), tên bậc IUCN chính thức, "Vietnam Red Data Book", "extremely dangerous"; chính tả Anh-Anh (specialised…). Tên riêng tàu "Hải Âu" giữ nguyên.
