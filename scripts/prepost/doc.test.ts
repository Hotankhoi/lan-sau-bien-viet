import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SPECIES } from '../../src/data/types';
import type { Question } from '../../src/core/types';
import lessonTasks from '../../src/themes/bien-viet/lesson-tasks.json';
import { bankToMarkdown, DRAFT_LINE } from './doc';

const DIR = join(process.cwd(), 'docs/giao-vien');
const read = (f: string) => readFileSync(join(DIR, f), 'utf8');

describe('tài liệu giáo viên docs/giao-vien', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.md'));
  it('đủ các file', () => {
    for (const f of ['huong-dan-nhanh.md', 'giao-an-mau-1.md', 'giao-an-mau-2.md', 'giao-an-mau-3.md', 'phieu-hoc-tap.md', 'ban-do-bai-hoc.md', 'bai-kiem-tra-truoc-sau.md']) expect(files).toContain(f);
  });
  it('dòng đầu MỖI file đúng "BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT"', () => {
    for (const f of files) expect(read(f).split(/\r?\n/)[0], f).toBe(DRAFT_LINE);
  });
  it('không ghi số bài / tên bài sách giáo khoa, không có email', () => {
    for (const f of files) {
      const s = read(f);
      // "tiết 45 phút" (thời lượng) được phép; "Bài 12", "tiết 3" thì không
      expect(s, f).not.toMatch(/(?<!\p{L})(bài|tiết)\s+\d+(?!\d|\s*phút)/iu);
      expect(s, f).not.toMatch(/sách giáo khoa|SGK/i);
      expect(s, f).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    }
  });
  it('giáo án có đủ 4 hoạt động: khởi động – khám phá – luyện tập – vận dụng', () => {
    for (const f of ['giao-an-mau-1.md', 'giao-an-mau-2.md', 'giao-an-mau-3.md']) {
      const s = read(f).toLowerCase();
      for (const k of ['khởi động', 'khám phá', 'luyện tập', 'vận dụng']) expect(s, `${f}: ${k}`).toContain(k);
      expect(s).toContain('tên bài (gv điền)');
    }
  });
  it('bản đồ bài học có cột "Tên bài (GV điền)" và nhắc đủ 6 nhiệm vụ tiết học', () => {
    const s = read('ban-do-bai-hoc.md');
    expect(s).toContain('Tên bài (GV điền)');
    for (const t of lessonTasks) expect(s).toContain('`' + t.id + '`');
    const quick = read('huong-dan-nhanh.md');
    for (const t of lessonTasks) expect(quick).toContain('`' + t.id + '`');
  });
  it('bai-kiem-tra-truoc-sau.md khớp với src/themes/bien-viet/prepost-questions.json (chạy lại build-prepost --doc nếu lệch)', () => {
    const bank = JSON.parse(readFileSync(join(process.cwd(), 'src/themes/bien-viet/prepost-questions.json'), 'utf8')) as Question[];
    expect(read('bai-kiem-tra-truoc-sau.md')).toBe(bankToMarkdown(bank, new Map(SPECIES.map((s) => [s.id, s]))));
  });
});
