import { describe, expect, it } from 'vitest';
import { overlayQuestion, overlayQuestions, shownAnswers } from './overlay';

const mcq = { id: 'a', type: 'mcq4', stem: 'Câu?', options: ['A', 'B', 'C', 'D'], answer: 2, explanation: 'Vì' };
const short: { id: string; type: string; stem: string; options: string[]; answer: string[]; explanation: string; answerShown?: string[] } = {
  id: 'b',
  type: 'short_answer',
  stem: 'Tên?',
  options: [],
  answer: ['Cá ngựa'],
  explanation: 'Vì',
};
const tf = { id: 'c', type: 'true_false_4', stem: 'Đúng sai?', options: ['1', '2', '3', '4'], answer: [true, false, true, false], explanation: 'Vì' };

describe('overlayQuestion – phủ bản dịch lên câu gốc', () => {
  it('thay chữ, giữ nguyên đáp án (chỉ số / Đúng-Sai)', () => {
    const q = overlayQuestion(mcq, { stem: 'Q?', options: ['a', 'b', 'c', 'd'], explanation: 'Because' });
    expect(q).toEqual({ ...mcq, stem: 'Q?', options: ['a', 'b', 'c', 'd'], explanation: 'Because' });
    const t = overlayQuestion(tf, { stem: 'TF?', options: ['w', 'x', 'y', 'z'], explanation: 'E' });
    expect(t.answer).toEqual([true, false, true, false]);
  });
  it('câu trả lời ngắn: đáp án bản dịch trước, rồi đáp án gốc', () => {
    const q = overlayQuestion(short, { stem: 'Name?', options: [], answer: ['Seahorse'], explanation: 'E' });
    expect(q.answer).toEqual(['Seahorse', 'Cá ngựa']);
    // chỉ HIỆN đáp án bản dịch; câu chưa dịch → hiện đáp án gốc
    expect(q.answerShown).toEqual(['Seahorse']);
    expect(shownAnswers(q)).toEqual(['Seahorse']);
    expect(shownAnswers(short)).toEqual(['Cá ngựa']);
    expect(shownAnswers(mcq)).toEqual([]);
    // bản dịch không có đáp án → không có answerShown, hiện đáp án gốc
    const noAns = overlayQuestion(short, { stem: 'Name?', options: [], explanation: 'E' });
    expect(noAns.answerShown).toBeUndefined();
    expect(shownAnswers(noAns)).toEqual(['Cá ngựa']);
  });
  it('bản dịch hỏng / thiếu → giữ câu gốc', () => {
    expect(overlayQuestion(mcq, undefined)).toBe(mcq);
    expect(overlayQuestion(mcq, { stem: 'Q?', options: ['a', 'b'], explanation: 'E' })).toBe(mcq);
    expect(overlayQuestion(mcq, { stem: ' ', options: ['a', 'b', 'c', 'd'], explanation: 'E' })).toBe(mcq);
    expect(overlayQuestion(mcq, { stem: 'Q?', options: ['a', '', 'c', 'd'], explanation: 'E' })).toBe(mcq);
    // giải thích rỗng → giữ giải thích gốc
    expect(overlayQuestion(mcq, { stem: 'Q?', options: ['a', 'b', 'c', 'd'], explanation: '' }).explanation).toBe('Vì');
  });
  it('overlayQuestions theo id, không đổi thứ tự', () => {
    const out = overlayQuestions([mcq, short], { b: { stem: 'Name?', options: [], answer: ['X'], explanation: 'E' } });
    expect(out.map((q) => q.stem)).toEqual(['Câu?', 'Name?']);
  });
});
