import { describe, expect, it } from 'vitest';
import type { BankQuestion } from '../types';
import { gradeQuestion } from './grade';
import { displayedOptions, prepareQuiz, toDisplayedResponse, toOriginalResponse } from './prepare';

const qs: BankQuestion[] = Array.from({ length: 12 }, (_, i) =>
  i % 3 === 2
    ? { id: `q${i}`, topic: 't', level: 'nhan_biet', type: 'short_answer', stem: `câu ${i}`, options: [], answer: ['x'], explanation: 'e', reviewed: false }
    : i % 3 === 1
      ? { id: `q${i}`, topic: 't', level: 'thong_hieu', type: 'true_false_4', stem: `câu ${i}`, options: ['p', 'q', 'r', 's'], answer: [true, false, false, true], explanation: 'e', reviewed: false }
      : { id: `q${i}`, topic: 't', level: 'nhan_biet', type: 'mcq4', stem: `câu ${i}`, options: ['A', 'B', 'C', 'D'], answer: 2, explanation: 'e', reviewed: false },
);
const sig = (p: ReturnType<typeof prepareQuiz>) => p.map((x) => `${x.q.id}:${x.order.join('')}`).join(',');

describe('xáo đề theo seed uid + quizId', () => {
  it('cùng uid + cùng đề → cùng thứ tự câu và đáp án (tải lại trang)', () => {
    expect(sig(prepareQuiz(qs, 'hs_A', 'de1'))).toBe(sig(prepareQuiz(qs, 'hs_A', 'de1')));
  });
  it('uid khác → thứ tự khác; đề khác → thứ tự khác', () => {
    const a = sig(prepareQuiz(qs, 'hs_A', 'de1'));
    expect(sig(prepareQuiz(qs, 'hs_B', 'de1'))).not.toBe(a);
    expect(sig(prepareQuiz(qs, 'hs_A', 'de2'))).not.toBe(a);
    // thứ tự CÂU cũng khác (không chỉ đáp án)
    const ids = (u: string) =>
      prepareQuiz(qs, u, 'de1')
        .map((x) => x.q.id)
        .join(',');
    expect(ids('hs_A')).not.toBe(ids('hs_B'));
  });
  it('không mất / lặp câu; mỗi order là hoán vị 0–3; câu ngắn không có order', () => {
    const p = prepareQuiz(qs, 'u', 'z');
    expect(p.map((x) => x.q.id).sort()).toEqual(qs.map((q) => q.id).sort());
    for (const x of p) {
      if (x.q.type === 'short_answer') expect(x.order).toEqual([]);
      else expect([...x.order].sort()).toEqual([0, 1, 2, 3]);
    }
  });
  it('câu trả lời đổi về thứ tự GỐC trước khi chấm', () => {
    for (const x of prepareQuiz(qs, 'hs_C', 'de9')) {
      if (x.q.type === 'mcq4') {
        const shownRight = x.order.indexOf(2);
        expect(displayedOptions(x)[shownRight]).toBe('C');
        expect(toOriginalResponse(x, shownRight)).toBe(2);
        expect(gradeQuestion(x.q, toOriginalResponse(x, shownRight)).correct).toBe(true);
        expect(toDisplayedResponse(x, 2)).toBe(shownRight);
      }
      if (x.q.type === 'true_false_4') {
        const shown = x.order.map((orig) => (x.q.answer as boolean[])[orig]);
        expect(toOriginalResponse(x, shown)).toEqual([true, false, false, true]);
        expect(toDisplayedResponse(x, [true, false, false, true])).toEqual(shown);
        const partial = [shown[0], null, null, null] as unknown as boolean[];
        const orig = toOriginalResponse(x, partial) as (boolean | null)[];
        expect(orig.filter((v) => v !== null)).toHaveLength(1);
      }
      if (x.q.type === 'short_answer') expect(toOriginalResponse(x, 'abc')).toBe('abc');
    }
  });
  it('thêm một câu vào đề không đổi thứ tự đáp án của các câu cũ', () => {
    const before = new Map(prepareQuiz(qs, 'u', 'd').map((x) => [x.q.id, x.order.join('')]));
    const extra: BankQuestion = { ...qs[0], id: 'q_new' };
    for (const x of prepareQuiz([...qs, extra], 'u', 'd')) if (before.has(x.q.id)) expect(x.order.join('')).toBe(before.get(x.q.id));
  });
});
