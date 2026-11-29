/**
 * Chạy một script tsx với CHỦ ĐỀ KHÁC chủ đề mặc định.
 *
 *   npx tsx scripts/theme/with-theme.ts <id chủ đề> <script.ts> [tham số…]
 *   ví dụ: npx tsx scripts/theme/with-theme.ts mau-chu-de scripts/questions/build-questions.ts --write
 *
 * Vì sao cần: ngoài Vite, bí danh "@theme" lấy từ "paths" của tsconfig.json – luôn trỏ src/themes/bien-viet/. Đặt
 * VITE_THEME thôi thì script ĐỌC loài của bien-viet nhưng GHI vào thư mục chủ đề kia. Script này tạo một tsconfig tạm
 * (kế thừa tsconfig.json, đổi "@theme/*" sang chủ đề đã chọn), đặt VITE_THEME rồi chạy `tsx --tsconfig <tạm> <script>`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/** Nội dung tsconfig tạm: kế thừa tsconfig gốc, "@theme/*" → src/themes/<id>/* (đường dẫn tuyệt đối). */
export function themeTsconfig(root: string, id: string): string {
  const abs = (p: string) => resolve(root, p).replace(/\\/g, '/');
  return JSON.stringify({ extends: abs('tsconfig.json'), compilerOptions: { paths: { '@theme/*': [`${abs(`src/themes/${id}`)}/*`] } } }, null, 2);
}

function main() {
  const [id, script, ...rest] = process.argv.slice(2);
  const root = process.cwd();
  if (!id || !script) {
    console.log('Cách dùng: npx tsx scripts/theme/with-theme.ts <id chủ đề> <script.ts> [tham số…]');
    process.exit(2);
  }
  if (!/^[a-z0-9-]+$/.test(id) || !existsSync(join(root, 'src', 'themes', id))) {
    console.log(`✗ Không có chủ đề src/themes/${id}`);
    process.exit(2);
  }
  const dir = mkdtempSync(join(tmpdir(), 'lan-sau-theme-'));
  const cfg = join(dir, 'tsconfig.json');
  writeFileSync(cfg, themeTsconfig(root, id));
  try {
    const r = spawnSync(process.execPath, [join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs'), '--tsconfig', cfg, script, ...rest], {
      stdio: 'inherit',
      env: { ...process.env, VITE_THEME: id },
    });
    process.exitCode = r.status ?? 1;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && /with-theme\.ts$/.test(process.argv[1])) main();
