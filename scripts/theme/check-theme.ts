/**
 * Kiểm tra lược đồ chủ đề (mục 7 – khung dùng lại, thêm loài chỉ bằng JSON + ảnh).
 *
 *   npx tsx scripts/theme/check-theme.ts              # chủ đề đang chọn (VITE_THEME, mặc định bien-viet)
 *   npx tsx scripts/theme/check-theme.ts mau-chu-de   # một chủ đề
 *   npx tsx scripts/theme/check-theme.ts --all        # mọi thư mục trong src/themes/
 *   … --quiet                                         # chỉ in lỗi + cảnh báo (bỏ dòng thông tin ℹ)
 *
 * Mã thoát 1 khi có lỗi (✗), 0 khi chỉ có cảnh báo (⚠) / thông tin (ℹ).
 * (Yêu cầu tích hợp: thêm script npm "check:theme": "tsx scripts/theme/check-theme.ts".)
 */
import { countIssues, validateTheme, type ThemeIssue } from '../../src/core/theme';
import { listThemes, loadThemeFiles } from './load';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const quiet = args.includes('--quiet');
const named = args.filter((a) => !a.startsWith('--'));
const themes = args.includes('--all') ? listThemes(ROOT) : named.length ? named : [process.env.VITE_THEME || 'bien-viet'];

const ICON = { error: '✗', warning: '⚠', info: 'ℹ' } as const;

let failed = 0;
for (const id of themes) {
  if (!listThemes(ROOT).includes(id)) {
    console.log(`✗ Không có thư mục chủ đề src/themes/${id}`);
    failed++;
    continue;
  }
  const issues: ThemeIssue[] = validateTheme(loadThemeFiles(ROOT, id));
  const n = countIssues(issues);
  console.log(`\n== Chủ đề "${id}" (src/themes/${id}/)`);
  for (const level of ['error', 'warning', 'info'] as const) {
    if (quiet && level === 'info') continue;
    for (const i of issues.filter((x) => x.level === level)) console.log(`${ICON[level]} ${i.where}: ${i.message}`);
  }
  console.log(n.error ? `→ ${n.error} lỗi, ${n.warning} cảnh báo` : `✓ Hợp lệ (${n.warning} cảnh báo, ${n.info} ghi chú)`);
  if (n.error) failed++;
}
process.exit(failed ? 1 : 0);
