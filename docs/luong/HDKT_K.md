# Hướng dẫn kỹ thuật – ngôn ngữ giao diện (luồng K, giai đoạn 3)

## 1. Chữ nằm ở đâu

- **Chữ của engine**: `src/data/i18n/<ngôn ngữ>/<mảng>.json` (`vi/` là gốc, `en/` là bản dịch). Khóa `t('<mảng>.<khóa con>')`, ví dụ `t('app.summary.title')`. Tham số: `t('app.points', { n: 12 })` thay `{n}`.
- **Chữ của chủ đề** (tên vùng, tầng, bản dịch loài…): `src/themes/<chủ đề>/i18n/<ngôn ngữ>/<mảng>.json`. Engine và chủ đề không được trùng tên mảng (`namespaceClashes()` có test).
- Thiếu khóa ở tiếng Anh → tự dùng tiếng Việt; thiếu cả hai → hiện chính khóa (dễ thấy khi thử).

Namespace luồng K tạo (đều có `vi/` + `en/`):

| Mảng | Dùng cho |
|---|---|
| `app` | `src/ui/App.ts`: mẹo khi tải, tạm dừng, bản đồ, tổng kết lượt lặn, nâng cấp, thành tựu, lỗi/thông báo; `app.vnmap.*` = nhãn bản đồ SVG (`src/ui/vnmap.ts`) |
| `meta` | tiêu đề tab, mô tả trang (`src/main.ts`), nút đổi ngôn ngữ (`meta.lang.*`) |
| `classroom` | Chế độ lớp học (`src/ui/Classroom.ts`) + câu hỏi sinh tự động (`src/systems/Quiz.ts`, `classroom.q.*`) |
| `tools` | bảng công cụ kiểm thử `?test=1` (`src/ui/TestTools.ts`) |
| `info` | bảng chữ trong `src/data/types.ts` (`RARITY_INFO`, `DANGER_INFO`, `IUCN_INFO`, `BEHAVIOR_HINT`, `REDBOOK_INFO`, `CONSERVATION_FALLBACK`) + tên rác `info.trash.<id>` (`src/art/trash.ts`) |
| `gear` | thiết bị nâng cấp `gear.<id>.{name,desc,science}` (`src/config.ts` → `UPGRADES`) + lý do khóa vùng/tầng `gear.lock.*` (`src/systems/Progress.ts`) |

## 2. Thêm một chuỗi mới

1. Thêm khóa vào `src/data/i18n/vi/<mảng>.json` **và** `src/data/i18n/en/<mảng>.json` (cùng tên khóa, cùng tham số `{x}`).
2. Trong code: `t('<mảng>.<khóa>', { … })`. Không viết chữ tiếng Việt trong chuỗi của code (chú thích thì được).
3. Câu có ghép danh sách / số lượng: làm mẫu riêng cho từng trường hợp (ví dụ `gear.lock.needOne`, `needAnd`) thay vì nối chuỗi trong code – tiếng Anh đặt từ khác vị trí.
4. Không để khoảng trắng đầu/cuối trong giá trị JSON; cần khoảng cách giữa hai phần thì thêm `' '` trong code.
5. Chuỗi cố định lúc nạp module (bảng hằng số) gọi `t()` ngay lúc nạp được: ngôn ngữ cố định trong một lần tải trang.

Quy tắc namespace (hợp đồng GĐ 3): luồng nào tạo mảng thì luồng đó sở hữu cả `vi/` lẫn `en/` của mảng ấy; không thêm khóa vào mảng của luồng khác – dùng lại khóa sẵn có (đọc) hoặc tạo mảng mới.

**Test tự động** (`src/core/i18n.test.ts`): mọi `t('…')` trong `src/` có khóa tiếng Việt; mọi khóa `vi` của mảng luồng K có bản `en` không rỗng, cùng tham số, không khóa thừa; các file luồng K sở hữu (danh sách `K_FILES`, `K_DIRS`) không còn chuỗi tiếng Việt trong mã. Thêm file mới vào phạm vi quét: thêm vào `K_FILES`/`K_DIRS`; thêm mảng mới của K: thêm vào `K_NAMESPACES`.

## 3. Đổi ngôn ngữ

- Ngôn ngữ đọc **một lần** khi mở trang (`src/core/i18n.ts`): `?lang=en|vi` trên URL → localStorage `lan-sau-lang-v1` → mặc định `vi`. Không nằm trong SaveData.
- Nút: Cài đặt → hàng "🌐 Ngôn ngữ (Language)" (`langButtons()`), và "🌐 VI / EN" dưới logo màn tiêu đề (`titleLangSwitch()`), cả hai trong `src/ui/lang/index.ts`. Bấm → `switchLang(l)`: `saveLang(l)`; lưu được → bỏ `?lang=` khỏi URL (giữ tham số khác) rồi tải lại; trình duyệt chặn localStorage → đặt `?lang=<l>`. Logic URL thuần: `langSwitchUrl()` trong `src/core/lang.ts` (có test).
- `src/main.ts` đặt `<html lang>`, `document.title` (`meta.title`), mô tả (`meta.description`) theo `getLang()`. `index.html` giữ bản tiếng Việt làm mặc định trước khi JS chạy.
- Ngày/số: dùng `localeOf(getLang())` (`vi-VN` / `en-GB`) thay vì viết cứng `'vi-VN'`.

## 4. Thêm một ngôn ngữ mới (ví dụ `ko`)

1. `src/core/i18n.ts` (agent chính): thêm vào `Lang`, `LANGS`, `initialLang()` (nhận `?lang=ko` và giá trị lưu `ko`), thêm `import.meta.glob('../data/i18n/ko/*.json')` + `@theme/i18n/ko/*.json` vào `DICTS`.
2. Tạo `src/data/i18n/ko/*.json` (chép cấu trúc `vi/`), `src/themes/<chủ đề>/i18n/ko/*.json` nếu dịch nội dung chủ đề.
3. Thêm `meta.lang.name.ko` + `meta.lang.short.ko` vào **mọi** `meta.json` (tên ngôn ngữ viết bằng chính ngôn ngữ đó). Nút tự hiện thêm vì lặp theo `LANGS`.
4. `src/core/lang.ts`: thêm mã vùng trong `localeOf()`.
5. Test: mở rộng test "en không rỗng" của `i18n.test.ts` cho ngôn ngữ mới nếu cần đủ 100%.

## 5. Thử nhanh

- `npm run build && npx vite preview` → mở `/lan-sau-bien-viet/?lang=en` (không ghi nhớ) hoặc bấm EN trên màn tiêu đề (ghi nhớ).
- `PW_PORT=4312 npx playwright test tests/e2e/lang.spec.ts` (desktop 1366×768 + mobile 390×844).
