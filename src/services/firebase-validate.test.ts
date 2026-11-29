import { describe, expect, it } from 'vitest';
import { QUESTION_EXPLANATION_MAX, QUESTION_OPTION_MAX, QUESTION_STEM_MAX, QUIZ_MAX_QUESTIONS, RESULT_DURATION_MAX, SPECIES_MAX, type BankQuestion } from '../core/types';
import { QUIZ_MINUTES_MAX } from './firebase-limits';
import { checkProgress, checkResultInput, cleanQuizInput, stripUndefined, toBackendError, validBankQuestion, validClassName, validGoal, validSettings } from './firebase-validate';
import { BackendError } from './types';

const mcq: BankQuestion = {
  id: 'c_1',
  level: 'nhan_biet',
  type: 'mcq4',
  stem: 'Rùa xanh ăn gì?',
  options: ['Cỏ biển', 'Cá', 'Sứa', 'Rác'],
  answer: 0,
  explanation: 'Rùa xanh trưởng thành ăn cỏ biển.',
  reviewed: false,
  origin: 'teacher',
};
const tf: BankQuestion = { ...mcq, id: 'c_2', type: 'true_false_4', answer: [true, false, true, false] };
const sa: BankQuestion = { ...mcq, id: 'c_3', type: 'short_answer', options: [], answer: ['cỏ biển', 'co bien'] };
const codeOf = (fn: () => unknown) => {
  try {
    fn();
    return 'ok';
  } catch (e) {
    return (e as BackendError).code;
  }
};

describe('kiểm tra phía client (bù cho phần rules không kiểm được)', () => {
  it('câu tự soạn: đủ 3 dạng hợp lệ', () => {
    expect([mcq, tf, sa].map(validBankQuestion)).toEqual([true, true, true]);
    expect(validBankQuestion({ ...mcq, speciesId: 'rua_xanh', topic: 'Thức ăn' })).toBe(true);
  });
  it('câu tự soạn: sai dạng / quá dài / trường lạ → không hợp lệ', () => {
    const bad: unknown[] = [
      { ...mcq, options: ['a', 'b'] },
      { ...mcq, answer: 4 },
      { ...mcq, answer: [true, false, true, false] },
      { ...tf, answer: [true, false] },
      { ...tf, answer: 1 },
      { ...sa, answer: [] },
      { ...sa, options: ['x'] },
      { ...sa, answer: ['a', 'b', 'c', 'd', 'e'] },
      { ...mcq, stem: '' },
      { ...mcq, stem: 'x'.repeat(QUESTION_STEM_MAX + 1) },
      { ...mcq, options: ['a', 'b', 'c', 'x'.repeat(QUESTION_OPTION_MAX + 1)] },
      { ...mcq, explanation: 'x'.repeat(QUESTION_EXPLANATION_MAX + 1) },
      { ...mcq, level: 'kho' },
      { ...mcq, type: 'essay' },
      { ...mcq, id: 'có dấu cách' },
      { ...mcq, reviewed: 'no' },
      { ...mcq, origin: 'ai' },
      { ...mcq, ghiChu: 'x' },
      null,
      'câu',
    ];
    for (const q of bad) expect(validBankQuestion(q), JSON.stringify(q)?.slice(0, 80)).toBe(false);
  });
  it('cài đặt đề', () => {
    expect(validSettings({ minutes: 0, homework: false })).toBe(true);
    expect(validSettings({ minutes: QUIZ_MINUTES_MAX, homework: true, region: 'khoi_xa', tier: 3, filter: { regions: ['bac_bo'], levels: ['van_dung'], types: ['short_answer'], count: 10 } })).toBe(true);
    expect(validSettings({ minutes: 10, homework: false, region: undefined })).toBe(true);
    for (const s of [
      { minutes: QUIZ_MINUTES_MAX + 1, homework: false },
      { minutes: 1.5, homework: false },
      { minutes: 5 },
      { minutes: 5, homework: false, tier: 4 },
      { minutes: 5, homework: false, region: 'sao_hoa' },
      { minutes: 5, homework: false, filter: { count: 0 } },
      { minutes: 5, homework: false, x: 1 },
    ])
      expect(validSettings(s), JSON.stringify(s)).toBe(false);
  });
  it('đề: làm sạch tiêu đề, bỏ undefined; sai → invalid', () => {
    const q = cleanQuizInput({ title: '  Đề 1  ', questionIds: ['q.loai:1'], customQuestions: [mcq], settings: { minutes: 10, homework: false, region: undefined } });
    expect(q.title).toBe('Đề 1');
    expect('region' in q.settings).toBe(false);
    expect(codeOf(() => cleanQuizInput({ title: ' ', questionIds: ['a'], customQuestions: [], settings: { minutes: 0, homework: false } }))).toBe('invalid');
    expect(codeOf(() => cleanQuizInput({ title: 'Đề', questionIds: [], customQuestions: [], settings: { minutes: 0, homework: false } }))).toBe('invalid');
    expect(codeOf(() => cleanQuizInput({ title: 'Đề', questionIds: Array.from({ length: QUIZ_MAX_QUESTIONS }, (_, i) => `q${i}`), customQuestions: [mcq], settings: { minutes: 0, homework: false } }))).toBe('invalid');
    expect(codeOf(() => cleanQuizInput({ title: 'Đề', questionIds: ['q a'], customQuestions: [], settings: { minutes: 0, homework: false } }))).toBe('invalid');
  });
  it('bài làm: điểm, thời gian, từng câu trả lời', () => {
    const r = {
      nickname: 'Cá Heo 01',
      quizId: 'q1',
      score: 1.25,
      total: 2,
      durationSec: 30,
      answers: [
        { qid: 'q_a', points: 0.25, max: 1, correct: false },
        { qid: 'c_1', points: 1, max: 1, correct: true },
      ],
      kind: 'quiz' as const,
    };
    expect(codeOf(() => checkResultInput(r))).toBe('ok');
    expect(codeOf(() => checkResultInput({ ...r, kind: 'homework', newSpecies: 3 }))).toBe('ok');
    const bad: Record<string, unknown>[] = [
      { score: 3 },
      { nickname: 'x' },
      { quizId: '' },
      { durationSec: RESULT_DURATION_MAX + 1 },
      { durationSec: 2.5 },
      { kind: 'thi' },
      { newSpecies: -1 },
      { answers: [{ qid: 'q', points: 2, max: 1, correct: true }] },
      { answers: [{ qid: '', points: 0, max: 1, correct: false }] },
      { answers: [{ qid: 'q', points: 0, max: 1, correct: 'no' }] },
      { answers: [{ qid: 'q', points: 0, max: 1, correct: false, text: 'chào cô' }] },
      { answers: Array.from({ length: QUIZ_MAX_QUESTIONS + 1 }, () => ({ qid: 'q', points: 0, max: 0, correct: false })) },
    ];
    for (const x of bad)
      expect(
        codeOf(() => checkResultInput({ ...r, ...x } as never)),
        JSON.stringify(x).slice(0, 60),
      ).toBe('invalid');
  });
  it('tiến trình đồng bộ', () => {
    expect(codeOf(() => checkProgress({ speciesCount: 3, stars: 6, found: ['rua_xanh'], greenDelta: 10, trashDelta: 1 }))).toBe('ok');
    expect(codeOf(() => checkProgress({ speciesCount: SPECIES_MAX + 1, stars: 0, found: [], greenDelta: 0, trashDelta: 0 }))).toBe('invalid');
    expect(codeOf(() => checkProgress({ speciesCount: 1, stars: SPECIES_MAX * 3 + 1, found: [], greenDelta: 0, trashDelta: 0 }))).toBe('invalid');
    expect(codeOf(() => checkProgress({ speciesCount: 1, stars: 0, found: ['rua xanh'], greenDelta: 0, trashDelta: 0 }))).toBe('invalid');
  });
  it('tên lớp + mục tiêu', () => {
    expect(validClassName('10A1')).toBe(true);
    expect(validClassName('A')).toBe(false);
    expect(validClassName('Lớp\t6')).toBe(false);
    expect(validGoal({ kind: 'trash', target: 1000 })).toBe(true);
    expect(validGoal({ kind: 'trash', target: 0 })).toBe(false);
    expect(validGoal({ kind: 'trash', target: 10, x: 1 })).toBe(false);
  });
  it('stripUndefined bỏ undefined lồng nhau, giữ null/0/false', () => {
    expect(stripUndefined({ a: undefined, b: 0, c: { d: undefined, e: false }, f: [{ g: undefined, h: null }] })).toEqual({ b: 0, c: { e: false }, f: [{ h: null }] });
  });
});

describe('lỗi Firebase → BackendError', () => {
  const err = (code: string) => Object.assign(new Error('x'), { name: 'FirebaseError', code });
  it('đúng mã', () => {
    const cases: [string, string][] = [
      ['permission-denied', 'permission'],
      ['unavailable', 'offline'],
      ['deadline-exceeded', 'offline'],
      ['not-found', 'not_found'],
      ['invalid-argument', 'invalid'],
      ['unauthenticated', 'not_signed_in'],
      ['resource-exhausted', 'unknown'],
      ['auth/popup-closed-by-user', 'popup_closed'],
      ['auth/cancelled-popup-request', 'popup_closed'],
      ['auth/network-request-failed', 'offline'],
      ['auth/operation-not-allowed', 'not_configured'],
      ['auth/unauthorized-domain', 'not_configured'],
      ['auth/too-many-requests', 'unknown'],
      ['la-lam', 'unknown'],
    ];
    for (const [c, want] of cases) expect(toBackendError(err(c)).code, c).toBe(want);
  });
  it('BackendError giữ nguyên; lỗi fetch → offline; thứ lạ → unknown', () => {
    const be = new BackendError('join_code_not_found');
    expect(toBackendError(be)).toBe(be);
    expect(toBackendError({ name: 'BackendError', code: 'invalid', message: 'm' }).code).toBe('invalid');
    expect(toBackendError(new TypeError('Failed to fetch')).code).toBe('offline');
    expect(toBackendError(null).code).toBe('unknown');
    expect(toBackendError('chuỗi').code).toBe('unknown');
  });
});
