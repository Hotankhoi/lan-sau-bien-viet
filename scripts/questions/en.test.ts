import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { BankQuestion } from '../../src/core/types';
import { overlayQuestions } from '../../src/core/quiz/overlay';
import { shortAnswerMatches } from '../../src/core/quiz/text';
import { buildEn, enFileContent } from './build-en';
import { BEHAVIORS, HELP_PROBLEMS } from './generate';
import { BEHAVIORS_EN, ECO_MASKED_EN, HELP_EN, VI_CHARS, checkEnQuestions } from './en';
import { loadEnData } from './en-data';

const DIR = join(process.cwd(), 'src/themes/bien-viet');
const bank = (JSON.parse(readFileSync(join(DIR, 'questions.json'), 'utf8')) as { questions: BankQuestion[] }).questions;
const built = buildEn();

describe('bản tiếng Anh của ngân hàng câu hỏi (npm run questions:en)', () => {
  it('file trên đĩa trùng với bản sinh lại (nhớ chạy npm run questions:en -- --write sau khi sửa dữ liệu)', () => {
    expect(readFileSync(join(DIR, 'questions.en.json'), 'utf8')).toBe(enFileContent(built.bank));
    expect(existsSync(join(DIR, 'prepost-questions.en.json'))).toBe(true);
    expect(readFileSync(join(DIR, 'prepost-questions.en.json'), 'utf8')).toBe(enFileContent(built.prepost!));
  });

  it('mọi câu sinh tự động đều có bản tiếng Anh, cùng số lựa chọn', () => {
    for (const q of bank.filter((x) => x.origin === 'auto')) {
      const e = built.bank[q.id];
      expect(e, q.id).toBeTruthy();
      expect(e.options.length, q.id).toBe(q.options.length);
      if (q.type === 'short_answer') expect(e.answer?.length, q.id).toBeGreaterThan(0);
      else expect(e.answer, q.id).toBeUndefined();
    }
  });

  it('không lỗi độ dài, không trùng lựa chọn, không còn chữ tiếng Việt', () => {
    expect(checkEnQuestions(built.bank)).toEqual([]);
    expect(checkEnQuestions(built.prepost!, { optionMax: 400 })).toEqual([]);
  });

  it('bảng chữ viết tay đủ cho mọi mệnh đề / vấn đề / hệ sinh thái; câu trích dẫn có nguyên văn trong bản dịch của loài', () => {
    for (const b of BEHAVIORS) expect(BEHAVIORS_EN[b.id], b.id).toBeTruthy();
    const d = loadEnData();
    const en = new Map(d.en.species.map((s) => [s.id, s]));
    for (const p of HELP_PROBLEMS) {
      const h = HELP_EN[p.id];
      expect(h, p.id).toBeTruthy();
      expect(h.quotes.length).toBe(p.right.length);
      p.right.forEach((r, i) => {
        const s = en.get(r.speciesId)!;
        const all = [s.appearance, s.description, s.funFact, s.ecoRole, s.dangerNote ?? '', s.conservation ?? ''].join(' ');
        expect(all, `${p.id}: ${h.quotes[i]}`).toContain(h.quotes[i]);
      });
    }
    for (const e of d.en.ecos) {
      const masked = ECO_MASKED_EN[e.id];
      expect(masked, e.id).toBeTruthy();
      // tóm tắt đã che tên không được lộ tên hệ sinh thái
      expect(masked.toLowerCase(), e.id).not.toContain(e.name.toLowerCase());
    }
  });

  it('chấm câu trả lời ngắn bằng tiếng Anh: chấp nhận tên tiếng Anh, mã/tên bậc IUCN tiếng Anh và cả đáp án tiếng Việt', () => {
    const merged = new Map(overlayQuestions(bank, built.bank).map((q) => [q.id, q]));
    const iucn = merged.get('q_iucncode_duoi_manta')!;
    expect(shortAnswerMatches('Endangered', iucn.answer as string[])).toBe(true);
    expect(shortAnswerMatches('en', iucn.answer as string[])).toBe(true);
    expect(shortAnswerMatches('Nguy cấp', iucn.answer as string[])).toBe(true);
    const sci = merged.get('q_sci_ca_ngua_den')!;
    expect(shortAnswerMatches('spotted seahorse', sci.answer as string[])).toBe(true);
    expect(shortAnswerMatches('Cá ngựa đen', sci.answer as string[])).toBe(true);
    expect(VI_CHARS.test(sci.stem)).toBe(false);
  });
});
