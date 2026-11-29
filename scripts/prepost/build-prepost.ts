/**
 * Sinh MỘT LẦN bộ 10 câu cố định cho bài kiểm tra trước/sau (mục 5.8) → src/themes/bien-viet/prepost-questions.json.
 *
 *   npx tsx scripts/prepost/build-prepost.ts            # chạy thử: in bộ câu, so với file hiện có, KHÔNG ghi
 *   npx tsx scripts/prepost/build-prepost.ts --write    # ghi file (từ chối nếu file đã có câu giáo viên duyệt)
 *   npx tsx scripts/prepost/build-prepost.ts --write --force   # ghi đè cả khi đã có câu reviewed: true
 *   npx tsx scripts/prepost/build-prepost.ts --doc      # chỉ viết lại docs/giao-vien/bai-kiem-tra-truoc-sau.md từ file JSON hiện có
 *
 * Bộ câu được "đóng băng" trong file JSON để không tự đổi khi dữ liệu loài thay đổi về sau (so sánh pretest
 * và posttest phải dùng đúng cùng một bộ câu). Giáo viên duyệt thì sửa trực tiếp file JSON và đặt reviewed: true.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SPECIES } from '../../src/data/types';
import { validateBank } from '../../src/core/prepost';
import type { Question } from '../../src/core/types';
import { selectBank } from './select';
import { bankToMarkdown } from './doc';
import { hasArtFile } from '../theme/node-art';

const ROOT = process.cwd();
const OUT = join(ROOT, 'src/themes', process.env.VITE_THEME || 'bien-viet', 'prepost-questions.json');
// Mọi loài hiện có hình vẽ riêng ở src/themes/bien-viet/art/<id>.ts (hasRealArt dùng import.meta.glob – không chạy được trong tsx)
const hasArt = (id: string) => hasArtFile(ROOT, process.env.VITE_THEME || 'bien-viet', id);

const args = new Set(process.argv.slice(2));
const DOC = join(ROOT, 'docs/giao-vien/bai-kiem-tra-truoc-sau.md');
const writeDoc = (b: Question[]) => {
  writeFileSync(DOC, bankToMarkdown(b, new Map(SPECIES.map((s) => [s.id, s]))), 'utf8');
  console.log(`Đã ghi ${DOC}`);
};
if (args.has('--doc')) {
  const cur = JSON.parse(readFileSync(OUT, 'utf8')) as Question[];
  const e = validateBank(cur);
  if (e.length) {
    console.error('File câu hỏi không hợp lệ:\n' + e.join('\n'));
    process.exit(1);
  }
  writeDoc(cur);
  process.exit(0);
}
const { bank, attempt } = selectBank(SPECIES, hasArt);
const errs = validateBank(bank);
if (errs.length) {
  console.error('Bộ câu không hợp lệ:\n' + errs.join('\n'));
  process.exit(1);
}

const json = JSON.stringify(bank, null, 2) + '\n';
const byId = new Map(SPECIES.map((s) => [s.id, s]));
console.log(`Bộ câu (lần chọn #${attempt}):`);
for (const q of bank) {
  const sp = q.speciesId ? byId.get(q.speciesId) : null;
  console.log(`- ${q.id.padEnd(30)} ${sp ? sp.region.padEnd(11) : ''.padEnd(11)} ${q.stem}`);
}

const existing = existsSync(OUT) ? readFileSync(OUT, 'utf8') : null;
if (existing === json) {
  console.log('\nFile hiện có trùng khớp với bộ câu sinh lại.');
  process.exit(0);
}
if (!args.has('--write')) {
  console.log(existing ? '\nFile hiện có KHÁC bộ câu sinh lại (dữ liệu loài hoặc mẫu câu đã đổi). Không ghi – thêm --write để ghi.' : '\nChưa có file. Thêm --write để ghi.');
  process.exit(0);
}
if (existing && !args.has('--force')) {
  let reviewed = 0;
  try {
    reviewed = (JSON.parse(existing) as Question[]).filter((q) => q.reviewed).length;
  } catch {
    /* file hỏng → ghi lại */
  }
  if (reviewed) {
    console.error(`\nFile hiện có ${reviewed} câu đã được giáo viên duyệt (reviewed: true). Không ghi đè – thêm --force nếu thật sự muốn.`);
    process.exit(1);
  }
}
writeFileSync(OUT, json, 'utf8');
console.log(`\nĐã ghi ${OUT}`);
