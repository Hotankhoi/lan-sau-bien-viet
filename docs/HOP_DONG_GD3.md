# Hợp đồng cho các luồng làm song song (giai đoạn 3)

Đọc kỹ cả file này **và** `docs/HOP_DONG_LUONG.md` (hợp đồng giai đoạn 1: nguyên tắc, i18n, CSS, cách làm trong worktree – vẫn áp dụng), `docs/HOP_DONG_GD2.md` mục 1 (không thu dữ liệu định danh, không Firebase thật). Đề bài gốc: MASTER PROMPT mục 7 (trích ở mục 5 dưới đây).

## 1. Nguyên tắc bất biến (vi phạm = thất bại)

1. **Không bịa kiến thức khoa học.** Nội dung khoa học mới (cốt truyện, sự kiện, bản dịch) chưa có nguồn đã kiểm chứng → đánh dấu `"CAN_XAC_MINH"` / `"reviewed": false` và liệt kê trong ghi chú của luồng (`docs/luong/NOI_DUNG_<X>.md`) để agent chính gộp vào `docs/NOI_DUNG_CAN_XAC_MINH.md`. Không ghi số liệu (nhiệt độ, tỉ lệ, năm…) nếu không có sẵn trong dữ liệu của game hoặc không chắc chắn.
2. **Không làm mất tiến trình.** Bộ lưu là `SaveData` **v4** (agent chính đã thêm `story`, `events` + migrate + test). Cần thêm trường lưu → ghi yêu cầu tích hợp, không tự sửa `src/core/save.ts`.
3. **Mọi chuỗi giao diện qua `t()`**; chuỗi mới có **cả tiếng Việt và tiếng Anh** (trừ luồng M chỉ dịch).
4. Không thu dữ liệu định danh, không chat, không quảng cáo/analytics bên thứ ba, không mạng ngoài (trừ máy chủ lớp học đã có).
5. **Không đặt giá** cho trang "Các gói" (TR1 chỉ làm khi người dùng đưa bảng giá).
6. Logic thuần trong `src/core/` có Vitest; giao diện có Playwright (1366×768 và 390×844).
7. Không push, không deploy, không tạo dự án Firebase, không xóa nhánh/worktree.

## 2. Đã có sẵn (agent chính viết – dùng, đừng đổi chữ ký)

**Khung dùng lại / chủ đề (TR5):**
- Nội dung chủ đề nằm ở `src/themes/bien-viet/`: `theme.json` (vùng + tầng + biểu tượng hệ sinh thái), `species.json`, `ecosystems.json`, `questions.json`, `image-credits.json`, `prepost-questions.json`, `lesson-tasks.json`, `reviewers.json`, `missions.json`, `badges.json`, `achievements.json`, `art/<id>.ts` (hình vẽ loài), `environment/<vùng>/` (hình môi trường), `i18n/<ngôn ngữ>/*.json` (chữ của chủ đề, ví dụ `theme.json` → khóa `theme.region.<id>.name`, `theme.tier.<n>.name`).
- Engine đọc qua bí danh **`@theme`** (`theme.config.ts`, đổi chủ đề khi build: `VITE_THEME=<id>`), và module `src/theme/index.ts` (`THEME`, `THEME_REGION_IDS`, kiểu `ThemeManifest`). `RegionId`, `EcosystemId` giờ là `string`.
- `src/data/types.ts`: `REGIONS`, `TIER_INFO`, `REGION_LABEL` dựng từ `theme.json` + i18n; `localizeList(items, ns)` phủ bản dịch `@theme/i18n/<ngôn ngữ>/<ns>.json` (`{ "<id>": { "<trường>": "<bản dịch>" } }`, chỉ trường chuỗi đã có ở bản gốc) lên `SPECIES` (ns `species`; tiếng Anh chưa có `nameVi` thì dùng `nameEn`), `ECOSYSTEMS` (ns `ecosystems`), `ACHIEVEMENTS` (ns `achievements`, `src/systems/Achievement.ts`).

**Ngôn ngữ (TR5):** `src/core/i18n.ts` – `Lang = 'vi' | 'en'`, `LANGS`, `LANG_KEY = 'lan-sau-lang-v1'`, `getLang()`, `setLang()`, `saveLang(l)`, `initialLang(search, stored)`, `tObj(key, lang?)`, `allKeysOf(lang)`, `namespaceClashes()`. Ngôn ngữ đọc **một lần lúc mở trang** (`?lang=en|vi` → localStorage → `vi`); đổi ngôn ngữ = `saveLang()` rồi `location.reload()`. Không nằm trong SaveData. Chạy ngoài Vite (tsx) i18n tự đọc file bằng Node.

**Bộ lưu v4:** `Save.data.story: StoryState` (`chapters: Record<id, ChapterProgress>`, `active`), `Save.data.events: EventState` (`seen`, `progress`, `counted`, `claimed`, khóa `"<id sự kiện>:<năm>"`). Kiểu trong `src/core/types.ts` mục "GIAI ĐOẠN 3" cùng `LocalText = { vi; en? }`. Mã sao lưu giờ là `LSBV4.`; `LSBV1–3.` cũ vẫn nhập được.

**Khung giao diện luồng J (App.ts đã gọi sẵn):** `src/ui/story/index.ts` – `openStory(ctx)` (nút "📜 Nhật ký thám hiểm" trên màn tiêu đề, khóa `title.menu.story`), `eventBanner(ctx)` (đặt dưới menu chơi nhanh trên màn tiêu đề, null = không hiện), `onAppStart(ctx)`, `onDiveEnd(ctx, dive: DiveSummaryLite)` (sau `Progress.onDiveEnd`).

## 3. Sở hữu file

| Luồng | Nhánh / worktree | Sở hữu (chỉ luồng này được sửa) | Cổng Playwright |
|---|---|---|---|
| J – Cốt truyện + sự kiện (HS1) | `phase-3-J-story` / `D:/lan-sau-p3/J` | `src/core/story.ts`, `src/core/events.ts` (+ test), `src/ui/story/**`, `src/themes/bien-viet/story/**`, `src/themes/bien-viet/events.json`, `src/data/i18n/{vi,en}/{story,events}.json`, `tests/e2e/story*.spec.ts`, `docs/luong/*_J.md` | 4311 |
| K – Chuỗi giao diện + nút đổi ngôn ngữ (TR5) | `phase-3-K-lang` / `D:/lan-sau-p3/K` | Phần **chữ** trong: `src/ui/App.ts`, `src/ui/{Classroom,TestTools,Hud,Journal,Ecosystem,SeaNeeds,controls,vnmap}.ts`, `src/ui/onboarding/**`, `src/scenes/DiveScene.ts`, `src/systems/{Quiz,Progress,TestData}.ts`, `src/config.ts`, `src/data/types.ts` (bảng chữ RARITY/DANGER/IUCN/BEHAVIOR/REDBOOK…), `src/art/trash.ts` (tên rác nếu hiện ra), `src/main.ts`, `index.html`; nút đổi ngôn ngữ trong Cài đặt; namespace i18n **MỚI** do K tạo (cả `vi/` và `en/`, ví dụ `app.json`, `dive.json`, `meta.json`); `src/core/i18n.test.ts` (thêm test); `tests/e2e/lang*.spec.ts` | 4312 |
| L – Khung chủ đề + thêm loài bằng JSON/ảnh (TR5, HS1) | `phase-3-L-theme` / `D:/lan-sau-p3/L` | `src/theme/**`, `theme.config.ts`, `src/themes/bien-viet/theme.json`, `src/art/species/index.ts`, `src/art/placeholder.ts`, `src/art/environment/index.ts`, `src/art/rasterize.ts` (nếu cần), `src/core/theme.ts` (mới: kiểm tra lược đồ chủ đề + test), `scripts/theme/**` (mới), thư mục chủ đề mẫu mới `src/themes/<id mẫu>/` (nếu làm), `tests/e2e/theme*.spec.ts`, `docs/luong/*_L.md` | 4313 |
| M – Dịch tiếng Anh (TR5) | `phase-3-M-en` / `D:/lan-sau-p3/M` | `src/data/i18n/en/*.json` của **các namespace đã có** (about, backend, class, common, compare, controls, journal, lesson, pages, progress, settings, teacher, title, trust), `src/themes/bien-viet/i18n/en/**` (theme, species, ecosystems, achievements), `docs/BAN_DICH_CAN_DUYET.md` (mới), `docs/luong/*_M.md` | – (chỉ Vitest) |
| Agent chính | `phase-3` / `D:/lan-sau-p3/base` | `src/core/{types,save,i18n}.ts`, `src/ui/ctx.ts`, `package.json`, cấu hình build/test, `README.md`, `docs/*.md` chung (kể cả `HUONG_DAN_KY_THUAT.md`, `NOI_DUNG_CAN_XAC_MINH.md`, `QUYET_DINH_KY_THUAT.md`) | – |

- File của luồng khác: **chỉ đọc**. Cần sửa file ngoài phần sở hữu / thêm gói npm → ghi `docs/luong/YEU_CAU_TICH_HOP_<X>.md`.
- **K và M không đụng nhau:** M chỉ dịch file `en/` của namespace đã có. Chuỗi K chuyển từ code ra phải vào **namespace mới của K** (không thêm khóa vào `vi/<namespace cũ>.json`). K không sửa file `en/` của namespace cũ.
- Thư mục `src/themes/bien-viet/`: J chỉ thêm `story/**` + `events.json`; M chỉ `i18n/en/**`; L chỉ `theme.json` (+ file hình mẫu cho loài thử nếu cần, đặt tên rõ là mẫu). Không luồng nào sửa `species.json` gốc trừ khi ghi yêu cầu tích hợp.
- CSS mới đặt trong thư mục của luồng và `import './x.css'` từ module của luồng.

## 4. Cách làm trong worktree

- Worktree ở ổ D: (ổ C: gần đầy). `node_modules` là junction sang repo chính – **không** `npm install`.
- Dùng đường dẫn tuyệt đối, `git -C <worktree>`. Commit nhỏ, tiếng Việt, cuối message: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Chỉ commit vào nhánh của luồng.
- Trước khi báo xong: `npx tsc --noEmit -p .`, `npx vitest run`, `npm run build`, `npx prettier --check src/core scripts tests`, Playwright các spec của luồng với `PW_PORT=<cổng>` (cả 2 khung màn hình). Ghi `docs/luong/BAO_CAO_<X>.md` (đã làm, tự quyết, chưa làm, cần xác minh).

## 5. Việc của từng luồng (trích MASTER PROMPT mục 7)

- **J:** "Cốt truyện theo chương: chương lưu trong JSON (nhân vật nhà khoa học, chuỗi nhiệm vụ, phần mở khóa). Chương 1 về điều tra tẩy trắng san hô; nội dung khoa học để CAN_XAC_MINH." + "Sự kiện theo lịch: hệ sự kiện bật theo khoảng ngày trong JSON. Sự kiện đầu tiên là Tuần lễ Biển và Hải đảo Việt Nam (1–8/6) và Ngày Đại dương Thế giới (8/6)."
- **K, M:** "Tiếng Anh: hoàn thiện en.json và nút đổi ngôn ngữ. Bản dịch nội dung khoa học đánh dấu cần duyệt."
- **L:** "Thêm loài: quy trình thêm loài chỉ bằng file JSON và ảnh, không sửa code. Ghi vào hướng dẫn kỹ thuật." + "Khung dùng lại: tách hẳn nội dung chủ đề (loài, vùng, câu hỏi) khỏi engine, để một chủ đề mới (ví dụ rừng ngập mặn) chỉ cần một thư mục dữ liệu mới."
