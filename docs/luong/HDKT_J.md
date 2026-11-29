# Hướng dẫn kỹ thuật – cốt truyện theo chương + sự kiện theo lịch (luồng J)

Agent chính gộp vào `docs/HUONG_DAN_KY_THUAT.md`. Thêm chương hoặc sự kiện **chỉ cần sửa JSON**, không sửa code.

## 1. Bản đồ file

| File | Vai trò |
|---|---|
| `src/themes/<chủ đề>/story/chapters/*.json` | Mỗi file một chương (tên file tùy ý, ví dụ `ch3-bien-sau.json`) |
| `src/themes/<chủ đề>/story/characters.json` | Danh sách nhân vật (hư cấu) |
| `src/themes/<chủ đề>/events.json` | Danh sách sự kiện theo lịch |
| `src/core/story.ts` (+ test) | Kiểu dữ liệu, chấm mục tiêu, mở khóa, nhận thưởng, kiểm tra lược đồ |
| `src/core/events.ts` (+ test) | Lịch "MM-DD", khóa `<id>:<năm>`, nhiệm vụ sự kiện, kiểm tra lược đồ |
| `src/ui/story/` | `data.ts` (nạp JSON qua `@theme`), `state.ts` (nối với `Save`), `screen.ts` (Nhật ký), `event.ts` (dải + thẻ sự kiện), `index.ts` (App gọi), `story.css` |
| `src/data/i18n/{vi,en}/story.json` | Chữ giao diện (khóa `story.*`) |
| Bộ lưu (SaveData v4) | `story.chapters[<id chương>]` = `ChapterProgress`, `story.active`; `events.{seen,progress,counted,claimed}["<id sự kiện>:<năm>"]` |

Chữ **nội dung** (thoại, nhiệm vụ, tên chương…) viết thẳng trong JSON dạng `LocalText` `{ "vi": "…", "en": "…" }`; thiếu `en` → hiện tiếng Việt.

## 2. Thêm một chương

Tạo `src/themes/bien-viet/story/chapters/ch3-<tên>.json`:

```json
{
  "id": "ch3_bien_sau",
  "order": 3,
  "icon": "🌑",
  "character": "ts_lam",
  "requires": "ch2_dong_co_bien",
  "title": { "vi": "…", "en": "…" },
  "summary": { "vi": "…", "en": "…" },
  "reviewed": false,
  "scienceStatus": "CAN_XAC_MINH",
  "sources": [],
  "steps": [
    {
      "id": "buoc_1",
      "title": { "vi": "…", "en": "…" },
      "dialog": [
        { "speaker": "ts_lam", "text": { "vi": "…", "en": "…" }, "from": "species.json: ca_den_long.funFact" },
        { "speaker": "ts_lam", "text": { "vi": "…", "en": "…" }, "status": "CAN_XAC_MINH" }
      ],
      "task": { "vi": "Chụp ảnh cá đèn lồng ở tầng 3 Khơi xa.", "en": "…" },
      "goal": { "kind": "photo_list", "species": ["ca_den_long"], "region": "khoi_xa", "tier": 3 },
      "doneDialog": [{ "speaker": "ts_lam", "text": { "vi": "…", "en": "…" } }]
    }
  ],
  "reward": { "green": 50, "icon": "🏅", "title": { "vi": "…", "en": "…" }, "unlockText": { "vi": "…", "en": "…" } }
}
```

Luật:
- `id` (chương, bước, nhân vật, sự kiện): chữ thường, số, `_`, `-`, ≤ 50 ký tự. **Không đổi id đã phát hành** – tiến độ người chơi lưu theo id.
- `order` không trùng (thứ tự hiển thị). `requires`: id chương phải xong trước, `null` = mở sẵn. Không được tạo vòng lặp.
- 1–12 bước, id bước không trùng trong chương. Mỗi bước cần `dialog` (≥ 1 câu), `task`, `goal`; `doneDialog` tùy chọn (hiện trước lời giao bước sau, và ở cuối chương cho bước cuối).
- `speaker` phải có trong `characters.json`.
- Câu khoa học chưa có nguồn trong repo → `"status": "CAN_XAC_MINH"` (giao diện hiện 🔎) và liệt kê cho người duyệt. Không ghi số liệu không có nguồn. `"from"` ghi câu lấy từ dữ liệu nào (chỉ để người duyệt đọc).
- Khi đã được chuyên gia duyệt: `"reviewed": true`, `"scienceStatus": "DA_XAC_MINH"` (bất kỳ chuỗi nào khác `CAN_XAC_MINH`), điền `"sources": [{ "title": "…", "url": "…" }]` → dòng chú thích "đang chờ kiểm tra" biến mất.
- `reward.green`: số nguyên 0–500. Thưởng nhận **một lần** bằng nút "Nhận thưởng".

### Các loại mục tiêu (`goal`)

Mọi loại đều nhận thêm `"region"` / `"tier"` (chỉ tính lượt lặn ở vùng/tầng đó).

| `kind` | Trường | Tính gì |
|---|---|---|
| `photo_list` | `species: [id…]`, `count?` (mặc định cả danh sách), `minStars?` (1–3) | chụp các loài trong danh sách (mỗi loài một lần) |
| `photo_ecosystem` | `ecosystem`, `count` | chụp `count` loài **khác nhau** thuộc hệ sinh thái (ecosystems.json) |
| `photo_species` | `count`, `newOnly?` | chụp `count` loài khác nhau (bất kỳ) |
| `photo_stars` | `count`, `minStars` (2/3) | số ảnh đạt ≥ `minStars` sao |
| `trash` | `count` | số rác nhặt |
| `dives` | `count` | số lượt lặn ≥ 20 giây |
| `no_coral_dive` | `count` | số lượt lặn ≥ 20 giây không chạm san hô |
| `night_dive` | `count` | số lượt lặn đêm ≥ 20 giây |

Nguyên tắc chấm: loài không đếm trùng trong một bước (kể cả qua nhiều lượt); mỗi lượt lặn hoàn thành tối đa một bước của một chương; chỉ chương đã bấm "Bắt đầu" mới nhận tiến độ. Gợi ý nơi lặn và nút "Lặn ngay" lấy từ `region`/`tier`, hoặc suy ra từ loài còn phải chụp.

**Kiểm tra trước khi phát hành** (bắt lỗi loài/vùng/tầng/hệ sinh thái không có, loài không sống ở vùng của bước, thiếu tiếng Việt, id trùng, vòng lặp `requires`…):

```bash
npx vitest run src/core/story.test.ts src/core/events.test.ts
```

Lúc chạy, chương hỏng bị bỏ qua (không làm hỏng game); `npm run dev` in cảnh báo `[story]` ở console.

## 3. Thêm nhân vật

Thêm vào `story/characters.json`: `{ "id", "avatar": "<emoji>", "name": LocalText, "role": LocalText, "fictional": true }`. **Chỉ nhân vật hư cấu** – không dùng tên/ảnh người thật (validator từ chối `fictional` khác `true`).

## 4. Thêm sự kiện theo lịch

Thêm vào `src/themes/bien-viet/events.json`:

```json
{
  "id": "ngay_moi_truong",
  "icon": "🌏",
  "start": "06-05",
  "end": "06-05",
  "title": { "vi": "…", "en": "…" },
  "summary": { "vi": "…", "en": "…" },
  "body": [{ "vi": "…", "en": "…" }],
  "mission": { "goal": { "kind": "trash", "count": 5 }, "reward": 20, "text": { "vi": "…", "en": "…" } },
  "reviewed": false,
  "scienceStatus": "CAN_XAC_MINH",
  "sources": []
}
```

- `start`/`end` dạng `"MM-DD"` theo giờ máy, **bao gồm cả hai đầu**, lặp lại mỗi năm. Khoảng vắt qua năm mới được (`"12-28"` → `"01-03"`). `"02-29"` chỉ bật năm nhuận.
- Sự kiện đang bật → dải trên màn tiêu đề (mỗi sự kiện một nút) + mục "Sự kiện theo mùa" trong Nhật ký; mở game lần đầu trong đợt → toast một lần.
- `mission` tùy chọn, `goal` như bảng trên. Tiến độ và thưởng tính riêng cho từng năm (khóa `"<id>:<năm>"`); quên bấm nhận → tự trả thưởng lần mở game sau khi đợt kết thúc.

## 5. Thử nhanh

- Nhật ký: màn tiêu đề → "📜 Nhật ký thám hiểm".
- Giả ngày (chỉ chế độ kiểm thử, bộ lưu kiểm thử riêng): `…/lan-sau-bien-viet/?test=1&today=20270603` (Tuần lễ Biển và Hải đảo), `?test=1&today=20270608` (cả hai sự kiện), `?test=1&today=20270115` (không có sự kiện).
- Tiếng Anh: thêm `&lang=en`.
- E2E: `PW_PORT=4311 npx playwright test tests/e2e/story.spec.ts`.

## 6. API (dùng lại)

`src/core/story.ts`: `localText`, `sortChapters`, `goalNeed`, `stepContribution`, `applyGoal`, `chapterUnlocked`, `chapterStatus`, `currentStep`, `nextChapters`, `startChapter`, `applyStoryDive(state, chapters, dive, { now?, ecosystemOf? })` → `{ state, stepsDone, chaptersDone, progressed }`, `claimChapter`, `earnedTitles`, `goalTarget`, `validateChapters(chs, refs)`, `validateCharacters`, `usableChapters`, `checkGoal`, `checkLocalText`.

`src/core/events.ts`: `isMonthDay`, `monthDayOf`, `isActiveOn`, `occurrenceYear`, `eventKey`, `parseEventKey`, `activeEvents`, `nextStart`, `endOf`, `upcomingEvents`, `eventProgress`, `applyEventDive(state, events, dive, day, ecosystemOf?)`, `claimEvent`, `claimEventKey`, `unclaimedPastRewards`, `unseenActive`, `markSeen`, `parseTodayParam(search, testMode)`, `validateEvents(events, refs)`.
