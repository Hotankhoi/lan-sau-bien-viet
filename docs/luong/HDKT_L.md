# Hướng dẫn kỹ thuật – luồng L (khung chủ đề dùng lại, thêm loài bằng JSON + ảnh)

_Agent chính gộp vào `docs/HUONG_DAN_KY_THUAT.md` (thay mục 5 "Thêm một loài mới" và thêm mục "Tạo chủ đề mới")._

Nội dung của game (loài, vùng, hệ sinh thái, câu hỏi, nhiệm vụ, huy hiệu, thành tựu, hình vẽ, chữ của chủ đề) nằm trong **một thư mục chủ đề** `src/themes/<id>/`. Engine đọc qua bí danh `@theme` (`theme.config.ts`); chủ đề mặc định là `bien-viet`, đổi khi build bằng `VITE_THEME=<id>`.

Lệnh dùng trong hai mục dưới đây:

| Lệnh | Việc |
|---|---|
| `npx tsx scripts/theme/check-theme.ts` | Kiểm tra chủ đề đang chọn (mặc định `bien-viet`). Sau tích hợp: `npm run check:theme` |
| `npx tsx scripts/theme/check-theme.ts <id>` / `--all` | Kiểm tra một chủ đề / mọi chủ đề. `--quiet` bỏ dòng ghi chú ℹ |
| `npx tsx scripts/theme/with-theme.ts <id> <script.ts> [tham số]` | Chạy một script tsx (sinh câu hỏi, sinh bài kiểm tra…) với chủ đề `<id>` |
| `npx playwright test -c playwright.theme.config.ts` | Build chủ đề mẫu vào `dist/_theme-mau-chu-de/` và chạy `tests/e2e/theme.spec.ts` (cổng 4313; chủ đề khác: `PW_THEME=<id>`) |

Kết quả kiểm tra: `✗` lỗi (phải sửa – game hỏng/hiện sai, hoặc ảnh không rõ giấy phép), `⚠` cảnh báo (chạy được nhưng nên xem lại), `ℹ` ghi chú. Mã thoát 1 khi có lỗi → dùng được trong CI.

---

## A. Thêm một loài chỉ bằng JSON + ảnh (không sửa code)

### A1. Thêm mục vào `species.json`

Mở `src/themes/<chủ đề>/species.json` (chủ đề mặc định: `src/themes/bien-viet/species.json`) và thêm một object vào mảng.

**Trường bắt buộc**

| Trường | Kiểu / giá trị | Ghi chú |
|---|---|---|
| `id` | chữ thường không dấu `a-z 0-9 _`, ≤ 40 ký tự, không trùng | trùng tên file hình (`art/<id>.svg`…) |
| `nameVi` | chuỗi | tên hiển thị – **không** để `CAN_XAC_MINH` |
| `nameSci`, `nameEn` | chuỗi | chưa chắc → `"CAN_XAC_MINH"` |
| `region` | id vùng trong `theme.json` | ví dụ `mien_trung` |
| `tier` | `1` \| `2` \| `3` | vùng phải có tầng này (`theme.json` → `regions[].tiers`) |
| `rarity` | `thuong_gap` \| `it_gap` \| `hiem` \| `huyen_thoai` | tỉ lệ xuất hiện + điểm |
| `danger` | `an_toan` \| `can_than` \| `nguy_hiem` \| `cuc_ky_nguy_hiem` | `nguy_hiem`/`cuc_ky_nguy_hiem` **bắt buộc** có `dangerNote` |
| `iucn` | `LC` \| `NT` \| `VU` \| `EN` \| `CR` \| `NE` | chưa rõ → `NE` |
| `sizeCm` | số > 0 | kích thước hiển thị trong game tính theo số này |
| `behavior` | `static` `buried` `drift` `shy` `school` `wander` `fast_pass` `camouflage` `curious` `deep_glow` | tầng 3 nên dùng `deep_glow` |
| `ecosystem` | id trong `ecosystems.json` | |
| `redBookVN` | `true` \| `false` | |
| `visual` | chuỗi | mô tả để vẽ hình (không hiện cho người chơi) |
| `appearance`, `description`, `funFact`, `ecoRole` | chuỗi | nội dung khoa học: chưa có nguồn → `"CAN_XAC_MINH"` (giao diện hiện "Đang cập nhật") |

**Trường tùy chọn:** `dangerNote`, `conservation` (nên có với loài VU/EN/CR hoặc Sách Đỏ), `needsVerification: true` (loài bị loại khỏi câu hỏi tự sinh), `activeTime` (`day` \| `night` \| `both`), `sources` (`[{ "title": "…", "url": "https://…" }]`), `lastVerified` (`"YYYY-MM-DD"` hoặc `null`), và **`art`** (mục A3).

Không bịa kiến thức khoa học: mọi trường chưa có nguồn đã kiểm chứng để `"CAN_XAC_MINH"`, đặt `"needsVerification": true` và ghi loài vào `docs/NOI_DUNG_CAN_XAC_MINH.md`.

### A2. Thêm hình vẽ: `art/<id>.svg` hoặc `art/<id>.webp` / `art/<id>.png`

Đặt **một** file vào `src/themes/<chủ đề>/art/`, tên đúng bằng `id` của loài. Engine chọn theo thứ tự: `<id>.ts` (hình vẽ bằng code nhiều lớp – `docs/ART_AGENT_GUIDE.md`) → `<id>.svg` → `<id>.webp` → `<id>.png` → hình tạm. Không có file nào thì game vẫn chạy với hình tạm (cá xám).

Quy ước chung:
- **Đầu con vật quay sang PHẢI** (engine tự lật khi bơi sang trái). Hình quay trái → thêm `"art": { "facing": "left" }`.
- Con vật **kín chiều ngang khung** (đầu chạm mép phải, đuôi chạm mép trái, chừa lề nhỏ). Nếu không, đặt `"art": { "lengthUnits": <chiều dài con vật theo đơn vị của khung> }` để so sánh kích thước trong Sổ tay và kích thước trong game đúng.
- Nền **trong suốt**. Không chữ (game không nhúng phông).

**SVG** (khuyên dùng – nét, nhẹ):
- Cần `viewBox` (hoặc `width` + `height` bằng số). Khung gợi ý 512×256 với cá, tối đa ~6:1.
- Chỉ dùng hình (`path`, `rect`, `circle`, `ellipse`, `polygon`, gradient, `clipPath`…). **Không** `<script>`, thuộc tính `on…`, `<foreignObject>`, link tới file/ảnh ngoài (`href="anh.png"`, `url(http…)`) – engine tự bỏ đi và `check:theme` báo lỗi. Ảnh nhúng dạng `data:image/png;base64,…` thì được.
- Nên xuất SVG dùng thuộc tính (`fill="…"`), không dùng `<style>`/CSS (Illustrator: *Styling: Presentation Attributes*; Inkscape: *Plain SVG*). Nên ≤ 300 KB.
- id bên trong file (`<linearGradient id="than">`) được engine tự thêm tiền tố `<id loài>__` nên không trùng giữa các loài.
- Cả file thành **một lớp thân**: kiểu chuyển động uốn được (`fish`, `eel`, `mammal`) thì engine uốn lượn cả hình như thân cá; kiểu khác hiện hình cứng (vẫn bơi/trôi theo `behavior`). Cần vây quẫy, xúc tu, đèn nhấp nháy riêng → vẽ bằng code (`art/<id>.ts`).

**WebP / PNG** (ảnh vẽ tay hoặc ảnh đã tách nền):
- Nền trong suốt (PNG RGBA hoặc WebP có alpha). Không nhận `.jpg/.jpeg/.gif` (không có nền trong suốt).
- Cạnh dài ≤ 1024 px, file nên ≤ 300 KB (tối đa 1 MB): ảnh được **nhúng vào mã game** (data URL) để thẻ Sổ tay và texture trong cảnh lặn vẽ được ngay, không tải thêm.
- Kích thước khung = kích thước ảnh (px).

Ảnh **hình vẽ** ở đây là hình minh họa của game – khác **ảnh thật** ngoài đời (mục A4).

### A3. Thông số hình tùy chọn: trường `"art"` trong species.json

```json
"art": { "animation": "eel", "lengthUnits": 460, "spineY": 120, "cycleHz": 1.2, "bendAmp": 18, "displayLengthPx": 140, "facing": "left" }
```

| Trường | Mặc định | Ý nghĩa |
|---|---|---|
| `animation` | `static` nếu `behavior` là `static`/`buried`/`camouflage`, còn lại `fish` | `fish`, `eel`, `mammal` uốn thân; `jelly`, `ray`, `cephalopod`, `turtle`, `static`, `seahorse` hình cứng |
| `lengthUnits` | chiều rộng khung | chiều dài con vật (đầu → đuôi) theo đơn vị của khung |
| `spineY` | giữa khung | đường sống lưng (toạ độ y) để uốn thân |
| `cycleHz`, `bendAmp` | theo `animation` | nhịp và biên độ uốn (`bendAmp: 0` = không uốn) |
| `displayLengthPx` | tính theo `sizeCm` | ép chiều dài hiển thị trong game (px) |
| `facing` | `right` | `left` = hình trong file quay đầu sang trái, engine lật lại |

Trường sai kiểu bị bỏ qua (game dùng mặc định) và `check:theme` báo lỗi.

### A4. Ảnh thật (không bắt buộc) + giấy phép

Màn "So sánh: Trong game – Ngoài đời" và trang Nguồn ảnh dùng `image-credits.json` + file trong `public/species/`.
1. Chỉ nhận **CC0, Public Domain, CC BY, CC BY-SA** (không NC, không ND, không "All rights reserved"). Script có sẵn: `npx tsx scripts/images/fetch-species-images.ts --only <id>` (tự lọc giấy phép, thu nhỏ, ghi nguồn).
2. Ảnh tự thêm tay: đặt `public/species/<id>.webp` và `public/species/<id>-thumb.webp`, thêm vào `src/themes/<chủ đề>/image-credits.json`:
   ```json
   { "speciesId": "<id>", "file": "species/<id>.webp", "thumb": "species/<id>-thumb.webp",
     "author": "<tác giả>", "license": "CC BY 4.0", "licenseCode": "cc-by",
     "licenseUrl": "https://creativecommons.org/licenses/by/4.0/", "sourceUrl": "https://…",
     "source": "wikimedia", "changes": "Đã thu nhỏ và chuyển sang WebP",
     "retrievedAt": "2026-11-28T00:00:00Z", "verifiedByHuman": false }
   ```
   `license` phải khớp `licenseCode`; CC BY/CC BY-SA bắt buộc ghi `author`; link phải `https://`.
3. Một người duyệt đúng loài ở `docs/DUYET_ANH.html` rồi đổi `"verifiedByHuman": true` (trước đó giao diện ghi "đang chờ duyệt").

### A5. Kiểm tra, sinh lại câu hỏi, chạy thử

```bash
npx tsx scripts/theme/check-theme.ts                 # (sau tích hợp: npm run check:theme) – phải không còn ✗
npm run questions                                    # chạy thử sinh lại ngân hàng câu hỏi (chủ đề mặc định)
npm run questions -- --write                         # ghi questions.json (giữ câu đã duyệt, câu thêm tay)
npm run art:thumbs -- <id>                           # ảnh nhỏ public/thumbs/<id>.webp (sau tích hợp mới đọc được .svg/.png – xem YEU_CAU_TICH_HOP_L)
npm test && npm run build
```
- Loài có `needsVerification: true` không được sinh câu hỏi. Câu sinh tự động luôn `reviewed: false` cho tới khi giáo viên duyệt.
- Trường `CAN_XAC_MINH` và loài cần xác minh: ghi vào `docs/NOI_DUNG_CAN_XAC_MINH.md`.
- Loài thuộc chủ đề khác chủ đề mặc định: thay `npm run questions` bằng `npx tsx scripts/theme/with-theme.ts <id> scripts/questions/build-questions.ts` (xem lưu ý ở B4).
- Nhiều loài hơn `SPECIES_MAX` (200) thì máy chủ lớp học từ chối – `check:theme` báo lỗi.

---

## B. Tạo một chủ đề mới (ví dụ "Rừng ngập mặn")

### B1. Chép khuôn

```bash
cp -r src/themes/mau-chu-de src/themes/rung-ngap-man      # id: a-z, 0-9, dấu gạch nối
```
Đổi `"id"` trong `theme.json` thành tên thư mục. Khuôn `mau-chu-de` có đủ mọi file engine cần (1 vùng, 2 tầng, 3 loài mẫu – A, B chỉ có JSON + SVG, C chỉ có JSON + PNG; mọi trường khoa học `CAN_XAC_MINH`). Xóa 3 loài mẫu và hình của chúng khi có loài thật.

### B2. Các file của một chủ đề

| File | Bắt buộc | Nội dung |
|---|---|---|
| `theme.json` | ✓ | `id`, `schema: 1`, `defaultRegion`, `regions[]`, `tiers` (đủ "1","2","3"), `ecosystemIcons` – chi tiết B3 |
| `species.json` | ✓ (≥ 1 loài) | mục A1 |
| `ecosystems.json` | ✓ (≥ 1) | `[{ "id", "name", "summary", "threats" }]` |
| `art/` | | hình loài: `<id>.ts` / `.svg` / `.webp` / `.png` (mục A2) |
| `environment/<vùng>/index.ts` | | hình môi trường vẽ bằng code (`src/art/environment/contract-env.ts`). Không có → môi trường dự phòng tô theo `water`/`seabed` |
| `questions.json` | ✓ | `{ "questions": [] }` – sinh bằng `with-theme.ts … build-questions.ts` |
| `prepost-questions.json` | ✓ | `[]` hoặc 10 câu (`scripts/prepost/build-prepost.ts`) |
| `image-credits.json` | ✓ | `[]` hoặc ảnh thật (mục A4) |
| `lesson-tasks.json` | ✓ (≥ 1) | nhiệm vụ tiết học `{ id, region, tier, titleKey, descKey, goal, minutes }` |
| `missions.json` | ✓ | nhiệm vụ hằng ngày `{ id, titleKey, goal, reward, weight? }` |
| `badges.json` | ✓ | huy hiệu `{ id, icon, nameKey, descKey, rule }` |
| `achievements.json` | ✓ | thành tựu `{ id, name, desc, icon }` – chỉ id có luật trong `src/systems/Achievement.ts` mới đạt được (`check:theme` cảnh báo id lạ) |
| `reviewers.json` | ✓ | `{ "global": null, "species": {} }` |
| `i18n/vi/theme.json` | ✓ | chữ của chủ đề (B5) |
| `i18n/en/theme.json` | | bản tiếng Anh; thiếu thì dùng tiếng Việt |
| `i18n/<ngôn ngữ>/{species,ecosystems,achievements}.json` | | bản dịch nội dung `{ "<id>": { "<trường>": "…" } }` |

### B3. `theme.json`

```json
{
  "id": "rung-ngap-man", "schema": 1, "defaultRegion": "can_gio",
  "regions": [
    { "id": "can_gio", "tiers": [1, 2],
      "water":  { "shallow": "#5E9C8A", "deep": "#24483F", "haze": "#cfe8d8" },
      "seabed": { "sandTop": "#8d7f5c", "sandBot": "#4a4636", "rock": "#6b6a5a", "plant": "#4f7d3a", "coral": ["#8aa06a"] },
      "map": { "lon": 106.9, "lat": 10.4, "label": "above" },
      "unlock": { "species": 6, "upgrades": { "tank": 2 } } }
  ],
  "tiers": { "1": { "depthTop": 0, "depthBottom": 30 }, "2": { "depthTop": 30, "depthBottom": 200 },
             "3": { "depthTop": 200, "depthBottom": 900, "unlock": { "upgrades": { "sub": 1, "lamp": 1 } } } },
  "ecosystemIcons": { "rung_ngap_man": "🌳" }
}
```
_(Giá trị trên chỉ minh họa cú pháp, không phải số liệu khoa học.)_

| Trường của vùng | Bắt buộc | Ý nghĩa |
|---|---|---|
| `id` | ✓ | `a-z 0-9 _` |
| `tiers` | ✓ | tầng có trong vùng (1–3) |
| `water` | | màu nước (hex): `shallow`, `deep`, `haze`, `abyss?`. Mặc định nước trong xanh |
| `seabed` | | màu đáy + vật thể của môi trường dự phòng: `sandTop`, `sandBot`, `rock`, `plant`, `coral` (1–6 màu) |
| `map` | | vị trí chấm vùng trên bản đồ (kinh độ, vĩ độ); `label`: nhãn tên vùng `above` (mặc định) / `below` |
| `unlock` | | điều kiện mở vùng: `species` (số loài đã ghi nhận), `upgrades` (`{ "<id nâng cấp>": cấp }`, id trong `src/config.ts` UPGRADES). Vùng `defaultRegion` luôn mở |

`tiers."<n>".unlock`: điều kiện mở tầng đó ở mọi vùng (chủ đề mặc định: tầng 3 cần tàu lặn + đèn).
`water`, `map`, `unlock` hiện **đã có trong dữ liệu**, engine chỉ dùng hết sau khi agent chính tích hợp (`YEU_CAU_TICH_HOP_L.md` mục 1–3); hiện môi trường dự phòng đã dùng `water` + `seabed`.

### B4. Chữ, hình, câu hỏi

- **Chữ của chủ đề** (`i18n/vi/theme.json`, mảng `theme`): bắt buộc `region.<id>.{name, short, label, mood, blurb}` và `tier.<1|2|3>.{name, range}`. Chữ của nhiệm vụ/huy hiệu/tiết học của chủ đề cũng đặt ở đây và trỏ bằng khóa đầy đủ, ví dụ `"titleKey": "theme.mission.photo_any_2"`, `"nameKey": "theme.badge.trash_25.name"`, `"descKey": "theme.lessonTask.<id>.desc"` (khuôn mẫu làm sẵn). Tên file i18n của chủ đề không được trùng mảng chữ của engine (`src/data/i18n/vi/*.json`).
- **Câu hỏi:** `npx tsx scripts/theme/with-theme.ts <id> scripts/questions/build-questions.ts --write`. **Lưu ý (trước tích hợp):** lệnh `--write` còn ghi đè `docs/giao-vien/mau-cau-hoi.csv` của chủ đề mặc định → chạy `git checkout docs/giao-vien/mau-cau-hoi.csv` sau đó.
- **Bài kiểm tra trước/sau:** `npx tsx scripts/theme/with-theme.ts <id> scripts/prepost/build-prepost.ts` (cần ≥ 10 câu; trước tích hợp script chỉ coi loài có `art/<id>.ts` là có hình).
- **Ảnh thật:** file nằm trong `public/species/` (dùng chung cho mọi chủ đề, chưa tách theo chủ đề).

### B5. Build, chạy thử, kiểm tra

```bash
npx tsx scripts/theme/check-theme.ts rung-ngap-man                  # không còn ✗
VITE_THEME=rung-ngap-man npm run build                              # PowerShell: $env:VITE_THEME='rung-ngap-man'; npm run build
PW_THEME=rung-ngap-man npx playwright test -c playwright.theme.config.ts
```
Kiểu TypeScript (`tsconfig.json` → `paths`) luôn trỏ chủ đề mặc định; chủ đề khác đúng lược đồ là đủ (`check:theme` kiểm tra). Unit test (`npm test`) chạy với chủ đề mặc định.

### B6. Những chỗ còn phụ thuộc chủ đề Biển Việt

**Đã chuyển sang đọc `theme.json` khi gộp giai đoạn 3** (chủ đề mặc định không đổi hành vi):

| Chỗ | Nay đọc từ |
|---|---|
| Bản đồ (`src/ui/vnmap.ts` SPOTS, nhãn trên/dưới chấm trong `App.ts`) | `regions[].map` (`lon`, `lat`, `label`); vùng chưa có `map` → giữa bản đồ + cảnh báo console. Bản đồ nền vẫn là Việt Nam |
| Mở khóa vùng/tầng (`src/systems/Progress.ts`) | `regions[].unlock`, `tiers.<n>.unlock` qua `unlockGap()`; vùng `defaultRegion` luôn mở. Chữ: `gear.lock.species`, `gear.lock.speciesPart`, `gear.lock.level`, tên nâng cấp `gear.<id>.name` |
| Màu nước (`World.ts`, `TestData.ts`, `tools/art-preview.ts`, `tools/env-preview.ts`; `REGION_WATER` trong `style-bible.ts` giờ là bí danh của `THEME_WATER`) | `regions[].water` qua `regionWater(id)` |
| Vùng mặc định (`App.ts`, `Classroom.ts`, `flow.ts`, `homework.ts`, `quizBuilder.ts`, hướng dẫn lượt đầu `DiveScene.ts`) | `THEME_DEFAULT_REGION` |
| Mô tả nhiệm vụ tiết học (`lesson.ts`), danh sách vùng (`quiz/select.ts`, `scripts/questions/generate.ts`, `scripts/prepost/*`, `tools/validate-data.ts`) | `descKey`, `THEME_REGION_IDS`, `REGION_LABEL` |
| Tên khoa học `CAN_XAC_MINH` trên thẻ (Sổ tay, HUD, so sánh, thách đấu, thẻ chia sẻ, tiết học, trang nguồn) | hàm `sciName(sp)` (`src/data/types.ts`) → "Đang cập nhật" |

**Vẫn còn (sửa tay khi làm chủ đề khác):**

| Chỗ | Hiện trạng | Cách làm |
|---|---|---|
| `firestore.rules` → `C_REGION_IDS` | chỉ 4 vùng Biển Việt | thêm id vùng mới + test rules (`npm run test:rules`), deploy rules (cần người dùng đồng ý) |
| Khóa chữ trong mảng của engine: `lesson.task.*`, `lesson.taskDesc.*`, `progress.mission.*`, `progress.badge.*` | chữ của Biển Việt nằm trong file chữ engine | chủ đề mới dùng khóa riêng `theme.*` (như khuôn) |
| Luật thành tựu (`src/systems/Achievement.ts` CHECKS) | luật cứng theo id thành tựu/loài | chủ đề mới chỉ dùng id chung (`first_dive`, `photo_3star`, `reef_keeper`, `clean_sea`, `abyss`, `notebook`…); `check:theme` cảnh báo |
| Địa hình riêng vùng `khoi_xa` (`World.ts`: thềm dốc ở tầng 2) | theo id vùng | vô hại với chủ đề khác (không có id này) |
| Tên game / thương hiệu ("Lặn Sâu: Sổ tay Biển Việt", "Biển Đông cần chúng") | `index.html`, `vite.config.ts` (PWA), `src/data/i18n/*/{journal,class,meta}.json` | sửa tay khi làm sản phẩm chủ đề khác |
| Ảnh thật `public/species/`, ảnh nhỏ `public/thumbs/` | dùng chung mọi chủ đề | đặt ảnh của chủ đề mới vào đó (không trùng tên) |
| Ngân hàng câu hỏi, bài kiểm tra trước/sau | chỉ tiếng Việt | chủ đề mới sinh lại bằng `npm run theme:run -- <id> scripts/questions/build-questions.ts --write` |

