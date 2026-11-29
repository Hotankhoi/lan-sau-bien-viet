# Yêu cầu tích hợp – luồng L (khung chủ đề)

Các file dưới đây **không thuộc luồng L** (bảng sở hữu `docs/HOP_DONG_GD3.md`), nên L chỉ ghi yêu cầu. Số dòng tính theo nhánh `phase-3-L-theme` (cơ sở `fe593ed`). Hàm mới L đã làm sẵn nằm ở:

- `src/theme/index.ts`: `THEME`, `THEME_REGION_IDS`, `THEME_DEFAULT_REGION`, `THEME_WATER`, `regionWater(id)`, `regionSeabed(id)`, `regionMapPoint(id)`, `regionUnlock(id)`, `tierUnlock(tier)`
- `src/core/theme.ts`: `unlockGap(rule, found, level)`, `validateTheme`
- `scripts/theme/node-art.ts`: `findArtFile`, `hasArtFile`, `loadArtNode`
- `scripts/theme/with-theme.ts`: chạy script với chủ đề khác

Thử nghiệm bằng chủ đề mẫu (`VITE_THEME=mau-chu-de`) cho thấy: **(1) màn Bản đồ ("Lặn ngay") và (2) "Chế độ lớp học" bị lỗi JS** với chủ đề không có 4 vùng Biển Việt. Mục 1 và 4 dưới đây sửa hai lỗi đó; nên làm trước. Với chủ đề mặc định, mọi mục đều không đổi hành vi, vì `bien-viet/theme.json` đã chép đúng các giá trị đang cứng.

---

## Ưu tiên cao (chủ đề mới bị lỗi hoặc hiện sai)

### 1. Bản đồ: `src/ui/vnmap.ts:82–87` (SPOTS), `src/ui/App.ts:315` và `:324`

- **Lỗi:** `SPOTS[r.id]` là `undefined` với vùng lạ → `TypeError` khi mở bản đồ.
- **Sửa:** dựng `SPOTS` từ theme.json. Vùng chưa có `map` thì đặt ở giữa khung và ghi `console.warn`.
  ```ts
  // vnmap.ts
  import { THEME, regionMapPoint } from '../theme';
  export const SPOTS: Record<string, [number, number]> = Object.fromEntries(
    THEME.regions.map((r) => { const m = regionMapPoint(r.id); return [r.id, m ? P(m.lon, m.lat) : P(108, 14)]; }),
  );
  ```
- **App.ts:324:** thay `r.id === 'mien_nam' ? 42 : -34` bằng `regionMapPoint(r.id)?.label === 'below' ? 42 : -34`.

### 2. Màu nước theo chủ đề: `src/art/style-bible.ts:46`, `src/systems/World.ts:76`, `src/systems/TestData.ts:61`

- **Lỗi:** vùng lạ dùng màu nước miền Trung, nên màu `water` của chủ đề bị bỏ qua.
- **Sửa:**
  - `style-bible.ts:46`: `export const REGION_WATER = THEME_WATER;`. Xóa bảng cứng; `THEME_WATER` có cùng kiểu và cùng giá trị với bien-viet.
  - `World.ts:76` và `TestData.ts:61`: `const w = regionWater(region)` / `regionWater(sp.region)`, import từ `../theme`.
- Môi trường dự phòng (`src/art/environment/index.ts`, thuộc L) đã dùng `regionWater` và `regionSeabed`.

### 3. Luật mở vùng/tầng: `src/systems/Progress.ts:15–36`

- **Lỗi:** luật cứng theo id vùng. Vùng lạ rơi vào nhánh cuối, nên cần 24 loài + bình oxy cấp 2. Chuỗi tiếng Việt cũng đang viết thẳng, không qua `t()`.
- **Sửa:**
  ```ts
  import { regionUnlock, tierUnlock } from '../theme';
  import { unlockGap, type UnlockGap } from '../core/theme';
  import { UPGRADES } from '../config';
  function gapText(g: UnlockGap): string {
    const parts: string[] = [];
    if (g.species) parts.push(t('progress.lock.species', { have: g.species.have, need: g.species.need }));
    for (const u of g.upgrades) parts.push(t('progress.lock.upgrade', { name: upgradeName(u.id), level: u.need }));
    return t('progress.lock.need', { list: parts.join(t('progress.lock.and')) });
  }
  export function regionLock(r: RegionId) { const g = unlockGap(regionUnlock(r), totalFound(), (id) => Save.level(id)); return g ? gapText(g) : null; }
  export function tierLock(r: RegionId, tier: Tier) { const rl = regionLock(r); if (rl) return rl; const g = unlockGap(tierUnlock(tier), totalFound(), (id) => Save.level(id)); return g ? gapText(g) : null; }
  ```
- `upgradeName(id)` lấy tên nâng cấp từ `UPGRADES` (`src/config.ts:123`) qua `t()`. Cần thêm các khóa `progress.lock.*` vào vi + en.
- Kiểm tra tương đương với chủ đề mặc định:
  - bac_bo: 6 loài
  - mien_nam: 14 loài
  - khoi_xa: 24 loài + tank cấp 2
  - tầng 3: sub 1 + lamp 1
  - mien_trung luôn mở (`defaultRegion`)

  Chữ hiển thị có thể khác một chút ("Ghi nhận 6 loài bất kỳ để mở" → dạng chung). Nếu e2e so khớp chuỗi thì cần sửa e2e.

### 4. Vùng mặc định `mien_trung` cứng → `THEME_DEFAULT_REGION` (từ `src/theme`)

| Chỗ | Hiện tại |
|---|---|
| `src/ui/Classroom.ts:15` | `let region: RegionId = 'mien_trung'` → **lỗi "reading 'tiers'"** khi mở Chế độ lớp học với chủ đề khác |
| `src/ui/App.ts:62` | `selRegion = 'mien_trung'` |
| `src/game/flow.ts:35` | `title(region = 'mien_trung')` |
| `src/core/class/homework.ts:9` | `HOMEWORK_DEFAULT_PLACE.region` |
| `src/ui/teacher/quizBuilder.ts:66`, `:277`, `:343` | `'mien_trung'` / `?? 'mien_trung'` |
| `src/scenes/DiveScene.ts:338` | điều kiện hướng dẫn lượt đầu `p.region === 'mien_trung'` → `p.region === THEME_DEFAULT_REGION` |
| `src/core/types.ts:574` | chỉ chú thích ("bỏ trống → mien_trung tầng 1") → "vùng mặc định của chủ đề" |

`src/core/class/homework.ts` là module thuần. `src/theme/index.ts` cũng thuần (chỉ import JSON qua `@theme` và `core/data`), nên import được trong Vitest.

### 5. Mô tả nhiệm vụ tiết học: `src/core/lesson.ts:25–26`

- **Lỗi:** `taskDescKey()` luôn trả `lesson.taskDesc.<id>`. Chủ đề mới có `descKey` trong `lesson-tasks.json` (validator đã chấp nhận), nhưng màn soạn tiết học và tiết học lại hiện khóa thô.
- **Sửa:**
  ```ts
  export function taskDescKey(task: Pick<LessonTask, 'id'> & { descKey?: string }): string {
    return task.descKey ?? `lesson.taskDesc.${task.id}`;
  }
  ```
  Đồng thời thêm `descKey?: string` vào kiểu `LessonTask` (`src/core/types.ts`).

### 6. Danh sách vùng cứng trong câu hỏi

- **`src/core/quiz/select.ts:25`:** `REGION_IDS = ['bac_bo', …]` → `THEME_REGION_IDS`. Hiện câu chung "vung_<vùng>" của chủ đề khác không lọc được theo vùng.
- **`scripts/questions/generate.ts:20`:** `REGIONS` → `THEME_REGION_IDS`. Hiện không sinh được câu "loài nào sống ở vùng…" cho chủ đề mới.
  - Nếu tên vùng trong câu đang lấy từ bảng cứng, chuyển sang `t('theme.region.<id>.name')`.

---

## Ưu tiên vừa (công cụ dòng lệnh)

### 7. `scripts/questions/build-questions.ts:21`, `:55`, `:57`

- **Lỗi:**
  - Nhãn `'src/themes/bien-viet/questions.json'` viết cứng.
  - **Nguy hiểm:** khi chạy với chủ đề khác, `--write` vẫn ghi đè `docs/giao-vien/mau-cau-hoi.csv` của chủ đề mặc định.
- **Sửa:**
  - Nhãn dùng `relative(ROOT, OUT)`.
  - Chỉ ghi `SAMPLE` khi `(process.env.VITE_THEME || 'bien-viet') === 'bien-viet'`. Trường hợp khác in "bỏ qua file mẫu giáo viên (chỉ cho chủ đề mặc định)".

### 8. `scripts/prepost/build-prepost.ts:23`

- **Lỗi:** `hasArt` chỉ coi `art/<id>.ts` là có hình, nên loài vẽ bằng `.svg/.png` bị coi là chưa có hình.
- **Sửa:** `const hasArt = (id: string) => hasArtFile(ROOT, process.env.VITE_THEME || 'bien-viet', id);`. Import từ `../theme/node-art`.

### 9. `scripts/prepost/select.ts:18` và `scripts/prepost/doc.ts:15`

- `REGIONS_ALL` → `THEME_REGION_IDS`.
- Bảng tên vùng `REGION` trong `doc.ts` → `t('theme.region.<id>.name')`. Có thể dùng `i18n` ngoài Vite (hợp đồng GĐ3), hoặc đọc `src/themes/<id>/i18n/vi/theme.json`.

### 10. `tools/make-thumbs.ts:14`, `:34`, `:41`

- **Lỗi:**
  - Dòng 14 luôn đọc `bien-viet/species.json`.
  - Dòng 41 chỉ import `art/<id>.ts`, nên loài có `.svg/.png` làm script hỏng.
- **Sửa:**
  ```ts
  const THEME_ID = process.env.VITE_THEME || 'bien-viet';
  const speciesList = JSON.parse(readFileSync(join(ROOT, 'src/themes', THEME_ID, 'species.json'), 'utf8'));
  // vòng lặp:
  const art = await loadArtNode(ROOT, THEME_ID, sp);
  if (!art) { console.log(`bỏ qua ${sp.id} (chưa có hình)`); continue; }
  ```
  Import `loadArtNode` từ `../scripts/theme/node-art`.

### 11. `tools/art-preview.ts:13`, `:59` và `tools/env-preview.ts:10`, `:21`

- `REGION_WATER[...]` → `regionWater(region)` từ `../src/theme`.
- `art-preview` cũng nên dùng `loadArtNode`, để xem trước được loài vẽ bằng file.

### 12. `tools/validate-data.ts:7`, `:12`, `:44`

- **Lỗi:** 4 vùng, bảng tầng và "cần 46 loài" đều viết cứng.
- **Sửa:**
  - Có thể thay toàn bộ bằng `scripts/theme/check-theme.ts`, vì nó kiểm tra rộng hơn: region/tier/ecosystem/hình/giấy phép/câu hỏi.
  - Hoặc giữ file nhưng đọc `THEME.regions[].tiers`. Khi đó chỉ kiểm "46 loài" nếu `THEME.id === 'bien-viet'`.
  - Đề xuất: `"check": "npm run typecheck && npm run test && npm run validate:data && npm run check:theme"`.

### 13. `package.json` (scripts) và `tsconfig.json` (include)

- **`package.json`:**
  ```json
  "check:theme": "tsx scripts/theme/check-theme.ts",
  "e2e:theme": "playwright test -c playwright.theme.config.ts",
  "theme:run": "tsx scripts/theme/with-theme.ts",
  ```
  `format`/`format:check` đã gồm `scripts/**` và `tests/**`, nên không cần đổi.
- **`tsconfig.json`:** thêm `"playwright.theme.config.ts"` vào `include`, cạnh `playwright.emu.config.ts`, để `npm run build` (bước `tsc --noEmit`) kiểm kiểu file này.

---

## Ưu tiên thấp (thương hiệu, máy chủ, dữ liệu dùng chung)

### 14. `firestore.rules:45` (`C_REGION_IDS`)

- Validator (`check:theme`) đã cảnh báo khi vùng của chủ đề không có trong danh sách này.
- Khi build chủ đề khác cho lớp học trực tuyến:
  1. Thêm id vùng vào danh sách.
  2. Thêm test vào `tests/rules/` (`npm run test:rules`).
  3. Deploy rules.
- Phương án dài hạn: sinh `C_REGION_IDS` từ theme.json bằng script trước khi deploy.

### 15. Tên game / thương hiệu (luồng sở hữu UI/i18n)

- `index.html:7` (`<title>`) và `vite.config.ts:29–30` (`manifest.name`/`short_name` của PWA).
  - Có thể đọc từ `src/themes/<id>/i18n/vi/theme.json` (`theme.brand.name`), qua `themeAlias` trong `theme.config.ts`, hoặc qua `transformIndexHtml`.
- **`src/data/i18n/vi/journal.json`:**
  - dòng 2: "📖 Sổ tay Biển Việt"
  - dòng 4: "🌏 Biển Đông cần chúng"
  - dòng 72: "hệ sinh thái Biển Đông"
  - dòng 94 và 97
  - Cùng các bản en tương ứng.
- **`src/data/i18n/vi/class.json:140`** (footer ảnh chụp).
- Đề xuất: chuyển các chuỗi này sang `src/themes/bien-viet/i18n/<lang>/theme.json` (`theme.brand.*`). Engine đọc `t('theme.brand.journalTitle')`… và chủ đề mẫu khai báo chuỗi trung tính.

### 16. `src/ui/Journal.ts:291` (và chỗ hiện `nameSci` khác)

- **Lỗi:** tên khoa học `CAN_XAC_MINH` hiện nguyên chữ "CAN_XAC_MINH" trên thẻ.
- **Sửa:** dùng `shown(sp.nameSci)`, cùng hàm dòng 296 dùng cho gợi ý, để hiện "Đang cập nhật". Nên tìm toàn bộ `sp.nameSci` / `sp.nameEn` trong `src/ui/` và làm tương tự.
- Chủ đề Biển Việt hiện không có loài nào để `nameSci` là `CAN_XAC_MINH`, nên lỗi chỉ lộ ra với chủ đề mới.

### 17. Khóa chữ của nội dung Biển Việt trong mảng chữ của engine

- `lesson.task.*`, `lesson.taskDesc.*`, `progress.mission.*`, `progress.badge.*` hiện nằm trong `src/data/i18n/*/` (engine).
- Chủ đề mẫu dùng khóa `theme.*`. Đề xuất chuyển dần chữ của Biển Việt sang `src/themes/bien-viet/i18n/<lang>/theme.json` và đổi `titleKey`/`nameKey`/`descKey` trong JSON của bien-viet. Đây là file của chủ đề, nhưng L không sửa khi chưa có lệnh, vì thao tác chạm tới chữ đang chạy ổn.

### 18. Ảnh thật `public/species/`, `public/thumbs/`

- Hiện dùng chung mọi chủ đề.
- Đề xuất: `public/themes/<id>/species/…`. Cần đổi `file`/`thumb` trong `image-credits.json`, `src/ui/dom.ts artUrl` / chỗ dựng URL ảnh thật, `scripts/images/*` và precache PWA (`vite.config.ts globPatterns`).
- Validator đã kiểm tra file có tồn tại (`publicExists`).

### 19. Luồng J (cốt truyện / sự kiện)

- Nếu J đọc `events.json` / `story/` từ `@theme`, nên dùng `import.meta.glob` (eager), để chủ đề không có file vẫn build được.
- Báo L/agent chính để thêm lược đồ vào `THEME_JSON_FILES` + validator.
- Hiện validator không biết hai file này.

### 20. `src/systems/Achievement.ts` (CHECKS)

- Luật thành tựu cứng theo id. Validator đã cảnh báo id thành tựu không có luật.
- Phương án sau: cho thành tựu khai báo luật dạng dữ liệu (`"rule": { "kind": "species_found", "n": 10 }`), giống `badges.json`.

---

## Gộp nhánh

- Nhánh L chỉ sửa file L sở hữu (`git diff fe593ed --stat`).
- `src/art/environment/index.ts` đổi `FALLBACK_COLORS` → `regionSeabed()`, và bỏ import `REGION_WATER`. Nếu luồng khác cũng sửa file này thì khi gộp giữ bản của L ở hàm `fallback()`.
- `src/art/species/index.ts` được viết lại. Luồng thêm loài bằng `art/<id>.ts` không cần sửa file này: registry vẫn `import.meta.glob('@theme/art/*.ts')`.
