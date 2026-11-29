/**
 * Sinh ngân hàng câu hỏi src/themes/bien-viet/questions.json từ dữ liệu loài có sẵn (mục 6.5) – luồng H.
 *
 *   npx tsx scripts/questions/build-questions.ts            # chạy thử: in số câu theo mức × dạng, so với file hiện có, KHÔNG ghi
 *   npx tsx scripts/questions/build-questions.ts --write    # ghi file (giữ nguyên câu giáo viên đã duyệt reviewed: true và câu thêm tay)
 *                                                           # + docs/giao-vien/mau-cau-hoi.csv (file mẫu, lấy câu từ ngân hàng)
 *   npx tsx scripts/questions/build-questions.ts --list-vd  # in các câu vận dụng (để chép vào docs/luong/CAN_XAC_MINH_H.md)
 *
 * (Yêu cầu tích hợp: thêm script npm "questions": "tsx scripts/questions/build-questions.ts".)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { ECOSYSTEMS, SPECIES } from '../../src/data/types';
import { sampleQuestionsCsv } from '../../src/core/quiz/csvImport';
import { validateQuestion } from '../../src/core/quiz/model';
import type { BankQuestion } from '../../src/core/types';
import { countBy, generateBank, mergeWithExisting } from './generate';

const ROOT = process.cwd();
const OUT = join(ROOT, 'src/themes', process.env.VITE_THEME || 'bien-viet', 'questions.json');
const SAMPLE = join(ROOT, 'docs/giao-vien/mau-cau-hoi.csv');
const args = new Set(process.argv.slice(2));

const existing: BankQuestion[] = existsSync(OUT) ? ((JSON.parse(readFileSync(OUT, 'utf8')) as { questions: BankQuestion[] }).questions ?? []) : [];
const { bank, keptReviewed, changedReviewed, manual } = mergeWithExisting(generateBank(SPECIES, ECOSYSTEMS), existing);

const ids = new Set(SPECIES.map((s) => s.id));
const bad = bank.flatMap((q) => validateQuestion(q, { speciesIds: ids }).map((e) => `${q.id}: ${e.field} ${e.code} ${JSON.stringify(e.params ?? {})}`));
if (bad.length) {
  console.error('Ngân hàng câu không hợp lệ:\n' + bad.join('\n'));
  process.exit(1);
}

if (args.has('--list-vd')) {
  for (const q of bank.filter((x) => x.level === 'van_dung')) console.log(`| \`${q.id}\` | ${q.type} | ${q.speciesId ?? q.topic} | ${q.stem.replace(/\|/g, '/')} |`);
  process.exit(0);
}

const c = countBy(bank);
console.log(`Tổng ${bank.length} câu (mọi câu sinh tự động reviewed: false).`);
for (const [lv, m] of Object.entries(c)) console.log(`  ${lv.padEnd(11)} mcq4 ${String(m.mcq4).padStart(3)} · true_false_4 ${String(m.true_false_4).padStart(3)} · short_answer ${String(m.short_answer).padStart(3)}`);
if (keptReviewed.length) console.log(`Giữ nguyên ${keptReviewed.length} câu đã duyệt (reviewed: true).`);
if (changedReviewed.length) console.log(`Chú ý: ${changedReviewed.length} câu đã duyệt khác bản sinh mới (dữ liệu loài đã đổi?) – kiểm tra lại: ${changedReviewed.join(', ')}`);
if (manual.length) console.log(`Giữ ${manual.length} câu thêm tay / đã duyệt không còn trong bản sinh: ${manual.join(', ')}`);

/** So với file hiện có; --write thì ghi khi khác. */
function sync(path: string, content: string, label: string) {
  const cur = existsSync(path) ? readFileSync(path, 'utf8') : null;
  if (cur === content) return console.log(`${label}: trùng khớp với bản sinh lại.`);
  if (!args.has('--write')) return console.log(`${label}: ${cur ? 'KHÁC bản sinh lại' : 'chưa có file'}. Không ghi – thêm --write để ghi.`);
  writeFileSync(path, content, 'utf8');
  console.log(`${label}: đã ghi ${path}`);
}

sync(OUT, JSON.stringify({ questions: bank }, null, 2) + '\n', relative(ROOT, OUT).split(sep).join('/'));
// file mẫu cho giáo viên (UTF-8 có BOM, CRLF): các câu SAMPLE_QUESTION_IDS lấy từ ngân hàng – chỉ của chủ đề mặc định
if ((process.env.VITE_THEME || 'bien-viet') === 'bien-viet') sync(SAMPLE, sampleQuestionsCsv(bank), 'docs/giao-vien/mau-cau-hoi.csv');
else console.log('docs/giao-vien/mau-cau-hoi.csv: bỏ qua (file mẫu cho giáo viên chỉ sinh từ chủ đề mặc định)');
