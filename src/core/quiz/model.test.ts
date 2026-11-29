import { describe, expect, it } from 'vitest';
import { QUESTION_EXPLANATION_MAX, QUESTION_OPTION_MAX, QUESTION_STEM_MAX, type BankQuestion } from '../types';
import { validateQuestion } from './model';

const mcq: BankQuestion = { id: 'q1', speciesId: 'rua_xanh', level: 'nhan_biet', type: 'mcq4', stem: 'Câu?', options: ['a', 'b', 'c', 'd'], answer: 2, explanation: 'Vì…', reviewed: false };
const codes = (q: unknown, o = {}) => validateQuestion(q, o).map((i) => i.code);

describe('validateQuestion', () => {
  it('câu hợp lệ của 3 dạng', () => {
    expect(validateQuestion(mcq)).toEqual([]);
    expect(validateQuestion({ ...mcq, type: 'true_false_4', answer: [true, false, true, false] })).toEqual([]);
    expect(validateQuestion({ ...mcq, type: 'short_answer', options: [], answer: ['Rùa xanh'] })).toEqual([]);
  });
  it('độ dài theo hằng số QUESTION_*_MAX (đếm ký tự Unicode)', () => {
    expect(codes({ ...mcq, stem: 'x'.repeat(QUESTION_STEM_MAX) })).toEqual([]);
    expect(codes({ ...mcq, stem: 'x'.repeat(QUESTION_STEM_MAX + 1) })).toEqual(['stem_long']);
    expect(codes({ ...mcq, options: ['a', 'b', 'c', 'ư'.repeat(QUESTION_OPTION_MAX + 1)] })).toEqual(['option_long']);
    expect(codes({ ...mcq, explanation: 'e'.repeat(QUESTION_EXPLANATION_MAX + 1) })).toEqual(['explanation_long']);
  });
  it('đáp án hợp lệ theo dạng', () => {
    expect(codes({ ...mcq, answer: 4 })).toEqual(['answer_mcq']);
    expect(codes({ ...mcq, answer: 1.5 })).toEqual(['answer_mcq']);
    expect(codes({ ...mcq, type: 'true_false_4', answer: [true, false, true] })).toEqual(['answer_tf']);
    expect(codes({ ...mcq, type: 'short_answer', options: [], answer: [] })).toEqual(['answer_short']);
    expect(codes({ ...mcq, type: 'short_answer', options: [], answer: ['a', 'b', 'c', 'd', 'e'] })).toEqual(['answer_short']);
    expect(codes({ ...mcq, type: 'short_answer', answer: ['a'] })).toEqual(['options_short']);
  });
  it('4 đáp án không rỗng, không trùng', () => {
    expect(codes({ ...mcq, options: ['a', 'b', 'c'] })).toEqual(['options_four']);
    expect(codes({ ...mcq, options: ['a', 'b', ' ', 'd'] })).toEqual(['options_four']);
    expect(codes({ ...mcq, options: ['a', 'B', 'b', 'd'] })).toEqual(['options_duplicate']);
  });
  it('đúng một trong speciesId / topic; id loài phải có thật', () => {
    expect(codes({ ...mcq, topic: 'an_toan' })).toEqual(['subject_one']);
    const { speciesId: _drop, ...noSubject } = mcq;
    void _drop;
    expect(codes(noSubject)).toEqual(['subject_one']);
    expect(codes({ ...noSubject, topic: 'an_toan' })).toEqual([]);
    expect(codes(mcq, { speciesIds: new Set(['ca_ngua_den']) })).toEqual(['species_unknown']);
  });
  it('câu tự soạn: id bắt đầu "c_"; giải thích có thể trống khi cho phép', () => {
    expect(codes(mcq, { custom: true })).toEqual(['id_custom']);
    expect(codes({ ...mcq, id: 'c_1' }, { custom: true })).toEqual([]);
    expect(codes({ ...mcq, explanation: '' })).toEqual(['explanation_empty']);
    expect(codes({ ...mcq, explanation: '' }, { allowEmptyExplanation: true })).toEqual([]);
  });
  it('mức độ, dạng, id, reviewed sai kiểu', () => {
    expect(codes({ ...mcq, level: 'kho' })).toEqual(['level_invalid']);
    expect(codes({ ...mcq, id: 'có dấu' })).toEqual(['id_invalid']);
    expect(codes({ ...mcq, reviewed: 'no' })).toEqual(['reviewed_invalid']);
    expect(codes(null)).toContain('type_invalid');
  });
});
