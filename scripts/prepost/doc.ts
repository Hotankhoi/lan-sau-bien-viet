/** Tài liệu giáo viên cho bộ câu bài kiểm tra trước/sau: docs/giao-vien/bai-kiem-tra-truoc-sau.md (sinh từ JSON). */
import type { Question } from '../../src/core/types';

export const DRAFT_LINE = 'BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT';

const KIND: Record<string, string> = {
  name: 'Nhận biết loài qua hình',
  danger: 'Mức độ nguy hiểm',
  iucn: 'Tình trạng bảo tồn IUCN',
  fact: '"Bạn có biết?"',
  behavior: 'Cách tìm / quan sát',
  habitat: 'Vùng sống (trong game)',
  safety: 'Kỹ năng an toàn',
};
const REGION: Record<string, string> = { bac_bo: 'Vịnh Bắc Bộ', mien_trung: 'Biển miền Trung', mien_nam: 'Biển miền Nam', khoi_xa: 'Vùng khơi xa' };
const L = ['A', 'B', 'C', 'D', 'E', 'F'];

export function bankToMarkdown(bank: readonly Question[], species: ReadonlyMap<string, { nameVi: string; region: string }>): string {
  const out: string[] = [
    DRAFT_LINE,
    '',
    '# Bài kiểm tra trước/sau – 10 câu và đáp án',
    '',
    '*(Tài liệu sinh tự động từ `src/data/prepost-questions.json` bằng `npx tsx scripts/prepost/build-prepost.ts --doc`. Không phát cho học sinh trước khi làm bài.)*',
    '',
    '- Học sinh mở `…/lan-sau-bien-viet/?mode=pretest` (trước khi chơi lần đầu) và `…/?mode=posttest` (sau đợt chơi), **trên cùng một máy**. Không ghi tên.',
    '- Hai bài có **cùng 10 câu**; thứ tự câu và thứ tự đáp án trong game được xáo khác nhau giữa bài trước và bài sau (mọi học sinh cùng một bài thấy cùng thứ tự). Thứ tự A–D dưới đây là thứ tự trong file dữ liệu, **không phải** thứ tự học sinh thấy.',
    '- Trong lúc làm bài game không báo đúng/sai; cuối bài chỉ hiện điểm. Kết quả xuất ra CSV ở màn `?research=1` → "📊 Xuất dữ liệu thử nghiệm".',
    '- Câu hỏi được **sinh tự động** từ dữ liệu loài bằng các mẫu câu của Chế độ lớp học (`reviewed: false`). Giáo viên duyệt từng câu: sửa trực tiếp file JSON (giữ nguyên `id`), rồi đặt `"reviewed": true`. Nên duyệt xong **trước** đợt thử nghiệm và không sửa giữa chừng, để bài trước và bài sau so sánh được.',
    '',
  ];
  bank.forEach((q, i) => {
    const kind = q.id.split('-')[1] ?? '';
    const sp = q.speciesId ? species.get(q.speciesId) : null;
    out.push(`## Câu ${i + 1} – ${KIND[kind] ?? kind}${sp ? ` – ${sp.nameVi} (${REGION[sp.region] ?? sp.region})` : ''}`, '');
    out.push(`Mã câu: \`${q.id}\` · Đã duyệt: ${q.reviewed ? 'có' : '**chưa**'}${kind === 'name' || (sp && kind !== 'safety') ? ' · Có hình minh họa loài' : ''}`, '');
    out.push(`**${q.stem}**`, '');
    q.options.forEach((o, k) => out.push(`- ${L[k]}. ${o}${k === q.answer ? ' **← đáp án đúng**' : ''}`));
    out.push('', `*Giải thích (hiện trong dữ liệu):* ${q.explanation}`, '', '- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………', '');
  });
  return out.join('\n');
}
