import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Chủ đề nội dung (mục 7, TR5 – khung dùng lại): mọi nội dung riêng của chủ đề (loài, vùng, câu hỏi, hình vẽ, chữ của chủ đề)
 * nằm trong src/themes/<id>/; engine chỉ đọc qua bí danh "@theme". Đổi chủ đề khi build: VITE_THEME=<id> npm run build.
 * Kiểu TypeScript (tsconfig "paths") luôn trỏ chủ đề mặc định – chủ đề khác phải theo đúng lược đồ (npm run check:theme).
 */
export const THEME_ID = process.env.VITE_THEME || 'bien-viet';
if (!/^[a-z0-9-]+$/.test(THEME_ID)) throw new Error(`VITE_THEME không hợp lệ: "${THEME_ID}" (chỉ a-z, 0-9, -)`);
const dir = fileURLToPath(new URL(`./src/themes/${THEME_ID}`, import.meta.url));
if (!existsSync(dir)) throw new Error(`Không có thư mục chủ đề src/themes/${THEME_ID}`);
export const themeAlias = { '@theme': dir };
