import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONSERVATION_FALLBACK, ECOSYSTEMS, SPECIES, SPECIES_BY_ID } from '../../src/data/types';
import { validateQuestion } from '../../src/core/quiz/model';
import { importQuestionsCsv, SAMPLE_QUESTION_IDS, sampleQuestionsCsv } from '../../src/core/quiz/csvImport';
import { CAN_XAC_MINH, type BankQuestion } from '../../src/core/types';
import { BEHAVIOR_SETS, BEHAVIORS, BUY_RIGHT, countBy, fit, generateBank, groupOf, HELP_PROBLEMS, mentions, mergeWithExisting, nameAnswers, REAL_LIFE, SAFETY_RIGHT, SAFETY_WRONG, sentences } from './generate';

const ROOT = process.cwd();
const FILE = JSON.parse(readFileSync(join(ROOT, 'src/themes/bien-viet/questions.json'), 'utf8')) as { questions: BankQuestion[] };
const bank = generateBank(SPECIES, ECOSYSTEMS);
const controls = readFileSync(join(ROOT, 'src/data/i18n/vi/controls.json'), 'utf8');
// câu an toàn của Chế độ lớp học (src/systems/Quiz.ts) nằm ở khóa classroom.q.safety* (giai đoạn 3 – luồng K)
const quizTs = readFileSync(join(ROOT, 'src/data/i18n/vi/classroom.json'), 'utf8');
const speciesText = (id: string) => {
  const s = SPECIES_BY_ID.get(id)!;
  return [s.description, s.ecoRole, s.funFact, s.dangerNote ?? '', s.conservation ?? ''].join('\n');
};

describe('scripts/questions – ngân hàng câu hỏi', () => {
  it('sinh lại → đúng bộ câu (id và nội dung không đổi); file questions.json khớp (chạy lại build-questions --write nếu lệch)', () => {
    expect(generateBank(SPECIES, ECOSYSTEMS)).toEqual(bank);
    expect(mergeWithExisting(bank, FILE.questions).bank).toEqual(FILE.questions);
  });
  it('mọi câu hợp lệ theo hợp đồng BankQuestion; id duy nhất, dạng q_<mẫu>_…', () => {
    const ids = new Set(SPECIES.map((s) => s.id));
    for (const q of bank) expect(validateQuestion(q, { speciesIds: ids }), q.id).toEqual([]);
    expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length);
    for (const q of bank) expect(q.id).toMatch(/^q_[a-z0-9_]+$/);
  });
  it('đủ 3 mức × 3 dạng; mọi câu tự sinh reviewed: false, origin "auto"', () => {
    const c = countBy(bank);
    for (const lv of ['nhan_biet', 'thong_hieu', 'van_dung'] as const) for (const ty of ['mcq4', 'true_false_4', 'short_answer'] as const) expect(c[lv][ty], `${lv}/${ty}`).toBeGreaterThan(0);
    expect(bank.length).toBeGreaterThan(200);
    expect(bank.every((q) => q.reviewed === false && q.origin === 'auto')).toBe(true);
  });
  it('không dùng loài cần kiểm chứng (kể cả trong đáp án nhiễu), không dùng trường chưa xác minh', () => {
    const bad = SPECIES.filter((s) => s.needsVerification);
    expect(bad.length).toBeGreaterThan(0);
    for (const q of bank) {
      if (q.speciesId) expect(SPECIES_BY_ID.get(q.speciesId)!.needsVerification ?? false, q.id).toBe(false);
      const text = [q.stem, ...q.options, q.explanation, ...(Array.isArray(q.answer) ? q.answer.map(String) : [])].join('\n');
      expect(text).not.toContain(CAN_XAC_MINH);
      // Sách Đỏ Việt Nam: giá trị redBookVN còn "dự kiến" → không hỏi
      expect(text).not.toMatch(/Sách Đỏ Việt Nam|Sách Đỏ VN/);
      for (const s of bad) expect(q.options.includes(s.nameVi), `${q.id} nhắc ${s.id}`).toBe(false);
    }
  });
  it('đáp án đúng trích nguyên văn từ dữ liệu loài (nhận dạng, vai trò, "Bạn có biết?")', () => {
    for (const q of bank) {
      const sp = q.speciesId ? SPECIES_BY_ID.get(q.speciesId)! : null;
      const right = q.type === 'mcq4' ? q.options[q.answer as number] : '';
      if (q.id.startsWith('q_look_')) expect(sp!.appearance.startsWith(right), q.id).toBe(true);
      if (q.id.startsWith('q_role_')) expect(sp!.ecoRole.startsWith(right), q.id).toBe(true);
      if (q.id.startsWith('q_fact_')) expect(sp!.funFact.startsWith(right), q.id).toBe(true);
      if (q.id.startsWith('q_tf_') && sp)
        for (const [i, o] of q.options.entries()) if (q.answer && (q.answer as boolean[])[i] && !o.startsWith('Theo') && !o.startsWith('Trong')) expect(speciesText(sp.id), `${q.id}: ${o}`).toContain(o);
    }
  });
  it('đáp án nhiễu của câu về loài lấy từ loài KHÁC NHÓM và không nhắc tên loài được hỏi', () => {
    for (const q of bank.filter((x) => /^q_(look|role|fact)_/.test(x.id))) {
      const sp = SPECIES_BY_ID.get(q.speciesId!)!;
      for (const [i, o] of q.options.entries()) {
        if (i === q.answer) continue;
        const owner = SPECIES.find((s) => s.appearance.startsWith(o) || s.ecoRole.startsWith(o) || s.funFact.startsWith(o))!;
        expect(owner, `${q.id}: ${o}`).toBeTruthy();
        expect(groupOf(owner), q.id).not.toBe(groupOf(sp));
        expect(mentions(o, sp), q.id).toBe(false);
      }
    }
  });
  it('câu tình huống "loài nào giúp…": câu trích có thật trong dữ liệu; đáp án nhiễu không có từ khóa của vấn đề', () => {
    for (const p of HELP_PROBLEMS) {
      for (const r of p.right) expect(speciesText(r.speciesId), `${p.id}/${r.speciesId}`).toContain(r.quote);
      const qs = bank.filter((q) => q.id.startsWith(`q_help_${p.id}`) && q.type === 'mcq4');
      expect(qs.length, p.id).toBe(p.right.length);
      for (const q of qs)
        for (const [i, o] of q.options.entries()) {
          if (i === q.answer) continue;
          const s = SPECIES.find((x) => x.nameVi === o)!;
          expect(p.exclude.test(speciesText(s.id)), `${q.id}: ${o}`).toBe(false);
        }
      expect(bank.find((q) => q.id === `q_helpshort_${p.id}`)?.type).toBe('short_answer');
    }
  });
  it('chữ an toàn / bảo tồn lấy nguyên văn từ repo', () => {
    expect(quizTs).toContain(SAFETY_RIGHT);
    for (const w of SAFETY_WRONG) expect(quizTs).toContain(w);
    expect(controls).toContain(REAL_LIFE);
    expect(CONSERVATION_FALLBACK.toLowerCase()).toContain(BUY_RIGHT.toLowerCase());
    for (const b of BEHAVIORS) {
      const src = b.src.from === 'controls' ? controls : b.src.from === 'quiz' ? quizTs : speciesText(b.src.from);
      expect(src, b.id).toContain(b.src.quote);
    }
    for (const set of BEHAVIOR_SETS) for (const id of set) expect(BEHAVIORS.some((b) => b.id === id)).toBe(true);
  });
  it('câu Đúng/Sai luôn có cả mệnh đề đúng lẫn sai', () => {
    for (const q of bank.filter((x) => x.type === 'true_false_4')) {
      const a = q.answer as boolean[];
      expect(a.some(Boolean) && a.some((x) => !x), q.id).toBe(true);
    }
  });
  it('câu trả lời ngắn chấp nhận các cách viết tên loài', () => {
    expect(nameAnswers(SPECIES_BY_ID.get('ca_khoang_co')!)).toEqual(['Cá khoang cổ (cá hề)', 'Cá khoang cổ', 'cá hề']);
    expect(nameAnswers(SPECIES_BY_ID.get('rua_xanh')!)).toEqual(['Rùa xanh']);
  });
  it('fit/sentences cắt theo câu, không cắt giữa câu', () => {
    expect(sentences('Một câu. Hai câu! Ba… vẫn là ba? Bốn.')).toEqual(['Một câu.', 'Hai câu!', 'Ba… vẫn là ba?', 'Bốn.']);
    expect(fit('Ngắn.', 10)).toBe('Ngắn.');
    expect(fit('Câu một dài. Câu hai.', 13)).toBe('Câu một dài.');
    expect(fit('Một câu rất là dài.', 5)).toBeNull();
  });
  it('file mẫu docs/giao-vien/mau-cau-hoi.csv: khớp bản sinh, đủ 3 dạng × 3 mức, nhập lại không lỗi và đúng nội dung', () => {
    const csv = sampleQuestionsCsv(FILE.questions);
    expect(readFileSync(join(ROOT, 'docs/giao-vien/mau-cau-hoi.csv'), 'utf8')).toBe(csv);
    expect(csv.startsWith('﻿')).toBe(true);
    const r = importQuestionsCsv(csv, { speciesIds: new Set(SPECIES.map((s) => s.id)) });
    expect(r.errors).toEqual([]);
    expect(r.questions).toHaveLength(SAMPLE_QUESTION_IDS.length);
    const orig = SAMPLE_QUESTION_IDS.map((id) => FILE.questions.find((q) => q.id === id)!);
    const strip = (q: BankQuestion) => ({ level: q.level, type: q.type, stem: q.stem, options: q.options, answer: q.answer, explanation: q.explanation, speciesId: q.speciesId });
    expect(r.questions.map(strip)).toEqual(orig.map(strip));
    expect(new Set(orig.map((q) => q.type)).size).toBe(3);
    expect(new Set(orig.map((q) => q.level)).size).toBe(3);
  });
  it('mergeWithExisting: giữ câu giáo viên đã duyệt và câu thêm tay', () => {
    const reviewed = { ...bank[0], stem: 'Câu đã sửa tay', reviewed: true };
    const manual: BankQuestion = { id: 'm_1', topic: 'an_toan', level: 'nhan_biet', type: 'short_answer', stem: '?', options: [], answer: ['x'], explanation: 'x', reviewed: true, origin: 'teacher' };
    const stale: BankQuestion = { ...bank[1], id: 'q_khong_con' };
    const m = mergeWithExisting(bank, [reviewed, manual, stale]);
    expect(m.bank[0]).toEqual(reviewed);
    expect(m.changedReviewed).toEqual([bank[0].id]);
    expect(m.bank.some((q) => q.id === 'm_1')).toBe(true);
    expect(m.bank.some((q) => q.id === 'q_khong_con')).toBe(false);
  });
});
