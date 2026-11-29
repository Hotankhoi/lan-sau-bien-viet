import { describe, expect, it } from 'vitest';
import type { BankQuestion } from '../types';
import { gradeQuestion, gradeQuiz, isAnswered, TF_SCALE } from './grade';

const base = { level: 'nhan_biet', explanation: 'x', reviewed: false, topic: 't' } as const;
const mcq: BankQuestion = { ...base, id: 'm', type: 'mcq4', stem: '?', options: ['a', 'b', 'c', 'd'], answer: 1 };
const tf: BankQuestion = { ...base, id: 't', type: 'true_false_4', stem: '?', options: ['1', '2', '3', '4'], answer: [true, false, true, false] };
const sa: BankQuestion = { ...base, id: 's', type: 'short_answer', stem: '?', options: [], answer: ['Thảm cỏ biển', 'cỏ biển'] };

describe('chấm bài', () => {
  it('mcq4: đúng 1 điểm, sai/bỏ trống 0', () => {
    expect(gradeQuestion(mcq, 1)).toEqual({ qid: 'm', points: 1, max: 1, correct: true });
    expect(gradeQuestion(mcq, 0)).toEqual({ qid: 'm', points: 0, max: 1, correct: false });
    expect(gradeQuestion(mcq, null).points).toBe(0);
  });
  it('true_false_4: thang 0 / 0,1 / 0,25 / 0,5 / 1 theo số ý đúng', () => {
    expect(TF_SCALE).toEqual([0, 0.1, 0.25, 0.5, 1]);
    expect(gradeQuestion(tf, [false, true, false, true])).toEqual({ qid: 't', points: 0, max: 1, correct: false });
    expect(gradeQuestion(tf, [true, true, false, true]).points).toBe(0.1);
    expect(gradeQuestion(tf, [true, false, false, true]).points).toBe(0.25);
    expect(gradeQuestion(tf, [true, false, true, true]).points).toBe(0.5);
    expect(gradeQuestion(tf, [true, false, true, false])).toEqual({ qid: 't', points: 1, max: 1, correct: true });
  });
  it('true_false_4: mệnh đề bỏ trống tính sai', () => {
    expect(gradeQuestion(tf, [true, null, true, false] as unknown as boolean[]).points).toBe(0.5);
    expect(gradeQuestion(tf, null).points).toBe(0);
  });
  it('short_answer: bỏ hoa/thường, khoảng trắng; nhận không dấu', () => {
    expect(gradeQuestion(sa, '  THẢM  cỏ biển ').correct).toBe(true);
    expect(gradeQuestion(sa, 'co bien').correct).toBe(true);
    expect(gradeQuestion(sa, 'rạn san hô').correct).toBe(false);
  });
  it('gradeQuiz: tổng điểm làm tròn 2 chữ số, total = số câu; answers theo thứ tự câu', () => {
    const g = gradeQuiz([mcq, tf, sa], { m: 1, t: [true, true, false, true], s: 'x' });
    expect(g.answers.map((a) => a.qid)).toEqual(['m', 't', 's']);
    expect(g.score).toBe(1.1);
    expect(g.total).toBe(3);
    const many = gradeQuiz([tf, { ...tf, id: 't2' }, { ...tf, id: 't3' }], { t: [true, true, false, true], t2: [true, true, false, true], t3: [true, true, false, true] });
    expect(many.score).toBe(0.3);
  });
  it('isAnswered', () => {
    expect(isAnswered(mcq, 0)).toBe(true);
    expect(isAnswered(mcq, null)).toBe(false);
    expect(isAnswered(tf, [true, false, true])).toBe(false);
    expect(isAnswered(tf, [true, false, true, false])).toBe(true);
    expect(isAnswered(sa, '  ')).toBe(false);
  });
});
