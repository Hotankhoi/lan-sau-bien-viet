import { describe, expect, it } from 'vitest';
import { answerCorrectness, buildTestForm, isTestScore, normalizeAnswers, PREPOST_COUNT, scoreTest, validateBank } from './prepost';
import type { Question } from './types';
import bankJson from '@theme/prepost-questions.json';
import speciesJson from '@theme/species.json';

const BANK = bankJson as Question[];

const fake = (n: number): Question[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `q${i}`,
    speciesId: null,
    stem: `Câu ${i}?`,
    options: [`đúng ${i}`, `sai ${i}a`, `sai ${i}b`, `sai ${i}c`],
    answer: 0,
    explanation: `Giải thích ${i}`,
    reviewed: false,
  }));

describe('buildTestForm', () => {
  const bank = fake(10);
  it('đủ 10 câu, giữ nguyên tập câu và đáp án đúng sau khi xáo', () => {
    for (const mode of ['pretest', 'posttest'] as const) {
      const form = buildTestForm(bank, mode);
      expect(form).toHaveLength(PREPOST_COUNT);
      expect(new Set(form.map((q) => q.id))).toEqual(new Set(bank.map((q) => q.id)));
      for (const q of form) {
        const orig = bank.find((b) => b.id === q.id)!;
        expect([...q.options].sort()).toEqual([...orig.options].sort());
        expect(q.options[q.answer]).toBe(orig.options[orig.answer]);
      }
    }
  });
  it('cùng mode → cùng thứ tự (mọi học sinh thấy giống nhau)', () => {
    expect(buildTestForm(bank, 'pretest')).toEqual(buildTestForm(bank, 'pretest'));
    expect(buildTestForm(bank, 'posttest')).toEqual(buildTestForm(bank, 'posttest'));
  });
  it('posttest khác pretest: thứ tự câu và thứ tự đáp án từng câu', () => {
    const pre = buildTestForm(bank, 'pretest');
    const post = buildTestForm(bank, 'posttest');
    expect(post.map((q) => q.id)).not.toEqual(pre.map((q) => q.id));
    for (const q of post) {
      const p = pre.find((x) => x.id === q.id)!;
      expect(q.options).not.toEqual(p.options);
    }
  });
  it('không sửa ngân hàng gốc; ngân hàng dài hơn thì chỉ lấy 10 câu đầu', () => {
    const big = fake(14);
    const copy = JSON.parse(JSON.stringify(big));
    const form = buildTestForm(big, 'posttest');
    expect(big).toEqual(copy);
    expect(form.every((q) => Number(q.id.slice(1)) < 10)).toBe(true);
  });
  it('với ngân hàng câu thật cũng khác nhau giữa hai mode', () => {
    const pre = buildTestForm(BANK, 'pretest');
    const post = buildTestForm(BANK, 'posttest');
    expect(post.map((q) => q.id)).not.toEqual(pre.map((q) => q.id));
    for (const q of post) expect(q.options).not.toEqual(pre.find((x) => x.id === q.id)!.options);
  });
});

describe('scoreTest', () => {
  const form = buildTestForm(fake(10), 'pretest');
  const at = new Date(Date.UTC(2026, 10, 26, 3, 4, 5));
  it('tất cả đúng', () => {
    const s = scoreTest(
      form,
      form.map((q) => q.answer),
      123.4,
      at,
    );
    expect(s).toEqual({ score: 10, total: 10, at: '2026-11-26T03:04:05.000Z', order: form.map((q) => q.id), answers: form.map((q) => q.answer), durationSec: 123 });
  });
  it('bỏ trống / sai kiểu = -1, không tính điểm', () => {
    const answers = form.map((q, i) => (i < 3 ? q.answer : i < 5 ? (q.answer + 1) % 4 : -1));
    answers[9] = 99;
    const s = scoreTest(form, answers.slice(0, 9), -5, at);
    expect(s.score).toBe(3);
    expect(s.answers.slice(5)).toEqual([-1, -1, -1, -1, -1]);
    expect(s.durationSec).toBe(0);
  });
  it('normalizeAnswers', () => {
    expect(normalizeAnswers(form.slice(0, 3), [0, 1.5, NaN])).toEqual([0, -1, -1]);
  });
  it('isTestScore lọc dữ liệu hỏng', () => {
    expect(isTestScore(scoreTest(form, [], 10, at))).toBe(true);
    expect(isTestScore(null)).toBe(false);
    expect(isTestScore({ score: '3' })).toBe(false);
    expect(isTestScore({ score: 1, total: 10, at: 'x', order: [1], answers: [], durationSec: 1 })).toBe(false);
  });
  it('answerCorrectness dựng lại đúng/sai từng câu', () => {
    const bank = fake(10);
    const post = buildTestForm(bank, 'posttest');
    const ans = post.map((q, i) => (i % 2 ? q.answer : -1));
    const s = scoreTest(post, ans, 60, at);
    expect(answerCorrectness(s, bank, 'posttest')).toEqual(post.map((_, i) => i % 2 === 1));
    // ngân hàng đổi → không suy được
    expect(answerCorrectness(s, fake(10).reverse(), 'posttest').some((x) => x === null)).toBe(true);
  });
});

describe('ngân hàng câu src/themes/bien-viet/prepost-questions.json', () => {
  const SPECIES = speciesJson as { id: string; region: string; needsVerification?: boolean }[];
  const byId = new Map(SPECIES.map((s) => [s.id, s]));
  it('hợp lệ: đủ 10 câu, id không trùng, đáp án trong khoảng', () => {
    expect(validateBank(BANK)).toEqual([]);
    expect(BANK).toHaveLength(PREPOST_COUNT);
  });
  it('mọi câu sinh tự động đều reviewed: false (chờ giáo viên duyệt)', () => {
    expect(BANK.every((q) => q.reviewed === false)).toBe(true);
  });
  it('trộn đủ 4 vùng biển, không dùng loài đang cần kiểm chứng', () => {
    const regions = new Set(BANK.filter((q) => q.speciesId).map((q) => byId.get(q.speciesId!)?.region));
    expect(regions).toEqual(new Set(['bac_bo', 'mien_trung', 'mien_nam', 'khoi_xa']));
    for (const q of BANK) if (q.speciesId) expect(byId.get(q.speciesId)?.needsVerification ?? false).toBe(false);
  });
  it('có câu an toàn (không gắn loài) và đủ các dạng câu', () => {
    expect(BANK.some((q) => q.speciesId === null)).toBe(true);
    const kinds = new Set(BANK.map((q) => q.id.split('-')[1]));
    for (const k of ['name', 'danger', 'iucn', 'fact', 'behavior', 'habitat', 'safety']) expect(kinds.has(k)).toBe(true);
  });
});
