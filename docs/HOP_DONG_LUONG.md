# Hợp đồng cho các luồng làm song song (giai đoạn 1)

Đọc kỹ file này trước khi làm. Đề bài gốc: `MASTER_PROMPT` dán trong phiên (các mục 1, 4, 5 trích lại ở đây những gì cần).

## 1. Nguyên tắc bất biến (vi phạm = thất bại)

1. **Không làm mất tiến trình người chơi.** Dữ liệu lưu đi qua `src/core/save.ts` (`migrate`). Không đổi khóa `lan-sau-save-v1`.
2. **Không bịa kiến thức khoa học.** Chỉ dùng nội dung có trong repo (`src/data/species.json`, `ecosystems.json`…). Chỗ thiếu: giá trị `"CAN_XAC_MINH"` (hằng `CAN_XAC_MINH` trong `src/core/types.ts`), giao diện hiện `t('common.updating')` = "Đang cập nhật", và ghi vào file "cần xác minh" của luồng (mục 4). Câu hỏi sinh tự động đánh dấu `reviewed: false`.
3. **Không thu dữ liệu định danh** (học sinh là trẻ vị thành niên): không họ tên, email, SĐT, ảnh, vị trí. Không chat tự do. Không quảng cáo, không analytics bên thứ ba, không gửi dữ liệu đi đâu.
4. **Chỉ làm phần việc của luồng mình.** Gặp điều không rõ → chọn phương án đơn giản, an toàn nhất, ghi vào file quyết định của luồng, làm tiếp. Không hỏi người dùng.
5. **Logic tách khỏi Phaser:** hàm thuần trong `src/core/`, có unit test Vitest (`*.test.ts` cạnh file), không import Phaser/DOM.
6. **Mọi chữ hiển thị mới đi qua i18n** `t('<mảng>.<khóa>', params)` từ `src/core/i18n.ts`; chuỗi nằm trong `src/data/i18n/vi/<mảng>.json` của luồng. Màn hình cũ nào bạn sửa thì chuyển chuỗi của màn đó sang i18n. Test `src/core/i18n.test.ts` bắt khóa thiếu.
7. **Game luôn chạy được:** mỗi commit nhỏ, `npm run build` thành công và `npm test` qua hết. Không push, không đụng `main`, không deploy.
8. Phaser **3.90** (không phải Phaser 4). Vite 8. TypeScript 7 (chỉ có `tsc`, không có ESLint).

## 2. Sở hữu file

| Luồng | Nhánh | Sở hữu (chỉ luồng này được sửa) | Cổng Playwright |
|---|---|---|---|
| A – Lõi | `phase-1-A-core` | `src/core/{backup,missions,streak,badges,shop,reef,save}.ts` + test; `src/data/{missions,badges,shop}.json`; `src/ui/progress/**`; `src/data/i18n/vi/progress.json`; `tests/e2e/progress*.spec.ts` | 4181 |
| B – Điều khiển | `phase-1-B-controls` | `src/scenes/DiveScene.ts`, `src/systems/{Behavior,World}.ts`, `src/entities/**`, `src/game/{input,view,flow}.ts`, `src/ui/controls.ts`, `src/ui/Hud.ts` (trừ 2 chỗ gọi `maybeAutoCompare`), **`src/ui/ui.css`** (luồng duy nhất được sửa file CSS chung), `src/ui/onboarding/**`, `src/core/aim.ts` + test, `src/data/i18n/vi/controls.json`, `docs/HIEU_NANG.md`, `tests/e2e/controls*.spec.ts` | 4182 |
| C – Sổ tay & ảnh | `phase-1-C-journal` | `src/ui/{Journal,SeaNeeds,Ecosystem}.ts`, `src/ui/compare/**`, `src/core/{species,license,sciName}.ts` + test, `scripts/images/**`, `public/species/**`, `src/data/species.json` (**chỉ thêm trường tùy chọn mới, không sửa nội dung cũ**), `src/data/image-credits.json`, `src/data/contact.json`, `docs/DUYET_ANH.html`, `src/data/i18n/vi/{journal,compare}.json`, `tests/e2e/{journal,compare}*.spec.ts` | 4183 |
| D – Lớp học | `phase-1-D-lesson` | `src/ui/lesson/**`, `src/core/lesson.ts` + test, `src/data/lesson-tasks.json`, `src/data/i18n/vi/lesson.json`, `tests/e2e/{lesson,pwa,projector}*.spec.ts` | 4184 |
| E – Tài liệu & trang | `phase-1-E-pages` | `src/ui/pages/**`, `src/core/{csv,metrics,prepost}.ts` + test (giữ nguyên `defaultMetrics()`), `src/data/prepost-questions.json`, `src/data/reviewers.json`, `scripts/prepost/**`, `src/data/i18n/vi/pages.json`, `docs/giao-vien/**`, `tests/e2e/pages*.spec.ts` | 4185 |
| Agent chính | `phase-1` | `src/core/{types,rng,date,photoScore,daily,i18n}.ts`, `src/ui/{App,ctx,dom}.ts`, `src/main.ts`, `src/systems/{Save,LocalLog}.ts`, `src/game/bus.ts`, `src/data/types.ts`, `src/data/i18n/vi/{common,title}.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `package.json`, `tsconfig.json`, `index.html`, `README.md`, `docs/*.md` chung | – |

- **File của luồng khác: chỉ được đọc, không sửa.** Cần sửa file dùng chung → ghi yêu cầu vào `docs/luong/YEU_CAU_TICH_HOP_<X>.md` (X = A…E): file nào, sửa gì, vì sao. Agent chính làm lúc tích hợp.
- **CSS mới** của luồng đặt trong thư mục của luồng (ví dụ `src/ui/progress/progress.css`) và `import './progress.css'` từ module của luồng. Dùng lại class sẵn có trong `ui.css` (`screen dim`, `glass`, `btn`, `btn primary`, `pill`, `tabs`/`tab`, `prose scroll`, `topbar`…) để giao diện thống nhất.
- Không cài thêm gói npm (package.json là của agent chính). Đã cài sẵn: `vitest`, `@playwright/test`, `happy-dom`, `prettier`, `sharp`, `qrcode` (+ `@types/qrcode`), `jsqr`, `vite-plugin-pwa`, `workbox-window`. Cần gói khác → ghi yêu cầu tích hợp, tạm làm cách khác.

## 3. Điểm nối đã có sẵn (agent chính đã viết – dùng, đừng đổi chữ ký)

- `src/core/types.ts`: toàn bộ kiểu dùng chung (SaveData v2, MissionDef, BadgeDef, ShopItem, ReefStage, ImageCredit, Question, LessonParams, LessonTask, Metrics, DiveSummaryLite, PhotoScoreInput…). Thiếu kiểu → khai báo trong file của luồng; kiểu thực sự dùng chung → ghi yêu cầu tích hợp.
- `src/core/rng.ts` (`mulberry32`, `hashSeed`, `shuffle`, `weightedPick`, `pickDistinct`), `src/core/date.ts` (`dayKey`, `addDays`, `daysBetween`, `isNight`, `daySeed`, `diveSeed`), `src/core/photoScore.ts` (`scorePhoto`, `SPECIAL_BY_BEHAVIOR`, `maxStarsFor`), `src/core/daily.ts` (`rumorOfDay`, `isActiveNow`, `RUMOR_SPAWN_CHANCE`), `src/core/save.ts` (`defaultSave`, `migrate`).
- Khung rỗng (TODO) có chữ ký đầy đủ cho mọi hàm của từng luồng trong `src/core/*.ts` và `src/ui/{progress,compare,lesson,pages,onboarding}/index.ts`. **App.ts đã gọi sẵn** các hàm này (menu tiêu đề, cài đặt, sau lượt lặn, chế độ URL) → luồng chỉ cần viết phần thân.
- `src/ui/ctx.ts` – `UiCtx` App đưa cho các mảng: `root, show(name, el), topbar(title, back, ...extra), title(), map(), dive(region, tier), openJournal(id?), toast(text, kind), settings()`.
- `src/systems/Save.ts` – `Save.data` (SaveData v2), `Save.update(fn)`, `Save.replace(d)`, `Save.persist()`, `Save.onChange(fn)`.
- `src/systems/LocalLog.ts` – `LocalLog.readMore(speciesId)` (Sổ tay gọi khi mở "Đọc thêm"), `LocalLog.dive()`, `LocalLog.playDay()` (App đã gọi).
- `src/game/bus.ts` – sự kiện Phaser ↔ DOM: `'photo'` (PhotoResult), `'trash:pick'`, `'dive:ready'`, `'dive:end'` (DiveSummary, có `startedAt`, `night`, `reason: 'surface'|'oxygen'|'timeout'`), `'force:surface'` (gửi kèm `'timeout'` để kết thúc vì hết giờ). `toLite(summary)` → `DiveSummaryLite`.
- `src/ui/dom.ts` – `h()`, `clear()`, `artUrl(id)` (hình vẽ SVG của loài), `thumbUrl(id)`, `stars(n)`, `fmt(n)`. `src/ui/Hud.ts` – `toast(root, text, kind)`.
- `src/data/types.ts` – `SPECIES`, `SPECIES_BY_ID`, `REGIONS`, `TIER_INFO`, `IUCN_INFO`, `isProtected`, `BEHAVIOR_HINT`, `ECOSYSTEM_BY_ID`…
- `src/data/shop.json` có dạng `{ "items": ShopItem[], "reefStages": ReefStage[] }` (luồng A điền; luồng B đọc `items` để áp `gearBonus` khi lặn).
- `src/data/lesson-tasks.json` (`LessonTask[]`) – id nhiệm vụ tiết học đã chốt: `mien_trung_3_loai`, `mien_trung_nhat_rac`, `mien_trung_anh_dep`, `bac_bo_3_loai`, `mien_nam_co_bien`, `khoi_xa_ran_vong` (luồng D viết chuỗi `lesson.task.<id>`; luồng E nhắc tới các id này trong tài liệu giáo viên).
- "Tin đồn hôm nay": `rumorOfDay(dayKey(), SPECIES.filter(s => s.rarity === 'hiem'))` – luồng A hiển thị, luồng B tăng tỉ lệ xuất hiện. Cùng một hàm nên luôn khớp.
- Không có email nhóm trong repo → hằng `contentReportEmail` trong `src/data/contact.json` để rỗng → nút "Báo lỗi nội dung" ẩn (luồng C tạo file + nút có điều kiện).

## 4. Ghi chép của luồng (để không xung đột khi gộp)

Mỗi luồng ghi vào file RIÊNG trong `docs/luong/` (agent chính gộp vào tài liệu chung):
- `docs/luong/QUYET_DINH_<X>.md` – quyết định tự đưa ra (vấn đề → lựa chọn → lý do).
- `docs/luong/CAN_XAC_MINH_<X>.md` – loài, trường, lý do.
- `docs/luong/YEU_CAU_TICH_HOP_<X>.md` – việc agent chính cần làm khi gộp.
- `docs/luong/BAO_CAO_<X>.md` – đã làm gì, test nào, còn gì chưa làm, cách tự kiểm tra.

## 5. Cách làm việc trong worktree

```bash
git checkout -b phase-1-<X>-<tên>      # tạo nhánh của luồng từ HEAD (phải là commit hợp đồng của nhánh phase-1)
npm ci                                  # node_modules không nằm trong git
npm run typecheck && npm test           # trước mỗi commit
npm run build                           # trước khi báo xong
PW_PORT=<cổng của luồng> npx playwright test tests/e2e/<file của luồng>   # Edge có sẵn trên máy
```

- Commit nhỏ, thông điệp tiếng Việt, kết thúc bằng dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Không `git push`, không merge nhánh khác, không sửa `main`.
- Không chạy `npm run dev` nền rồi bỏ đó; Playwright tự build + `vite preview` theo `playwright.config.ts`.
- Chế độ `?test=1` có sẵn bộ lưu "đã có tất cả" và bảng công cụ (F9 / nút 🧰) để gọi loài ra trước mặt – dùng được cho e2e (bộ lưu riêng, không đụng tiến trình thật).
