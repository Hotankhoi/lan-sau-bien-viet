import { describe, expect, it } from 'vitest';
import { CSV_BOM, parseCsv } from '../csv';
import { GUESS_SEC_PER_QUESTION } from '../types';
import { localDateTime, RESULT_CSV_HEADER, RESULT_CSV_HEADER_EN, resultsCsvRows, resultsFileName, resultsToCsv, type QuizLike, type ResultRowLike } from './exportCsv';

const quiz: QuizLike = { id: 'de1', title: 'Rạn san hô', questionIds: ['q1', 'q2'], customQuestions: [{ id: 'c_1' }] };
const quizzes = new Map([[quiz.id, quiz]]);
const fixed = () => '2026-11-27 08:30';
const r = (o: Partial<ResultRowLike>): ResultRowLike => ({
  nickname: 'HS 01',
  quizId: 'de1',
  score: 2.25,
  total: 3,
  durationSec: 95,
  createdAt: 0,
  kind: 'quiz',
  answers: [
    { qid: 'q1', points: 1, max: 1, correct: true },
    { qid: 'q2', points: 0.25, max: 1, correct: false },
    { qid: 'c_1', points: 1, max: 1, correct: true },
  ],
  ...o,
});

describe('xuất CSV kết quả', () => {
  it('BOM UTF-8, tiêu đề cố định, cột điểm từng câu khi xuất một đề', () => {
    const csv = resultsToCsv([r({})], quizzes, quiz, fixed);
    expect(csv.startsWith(CSV_BOM)).toBe(true);
    expect([...new TextEncoder().encode(csv).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const rows = parseCsv(csv);
    expect(rows[0]).toEqual([...RESULT_CSV_HEADER, 'Câu 1 (q1)', 'Câu 2 (q2)', 'Câu 3 (c_1)']);
    expect(rows[1]).toEqual(['HS 01', 'Rạn san hô', 'Trên lớp', '2.25', '3', '75', '95', '2026-11-27 08:30', '', '', '1', '0.25', '1']);
  });
  it('cờ nghi bấm bừa; bài về nhà có số loài mới; câu không có trong bài → ô trống', () => {
    const rows = resultsCsvRows([r({ durationSec: GUESS_SEC_PER_QUESTION - 1, kind: 'homework', newSpecies: 4, answers: [{ qid: 'q1', points: 0, max: 1, correct: false }] })], quizzes, quiz, fixed);
    expect(rows[1].slice(2, 3)).toEqual(['Về nhà']);
    expect(rows[1][8]).toBe(4);
    expect(rows[1][9]).toBe('Có');
    expect(rows[1].slice(10)).toEqual([0, null, null]);
  });
  it('chặn công thức trong biệt danh/tên đề (CSV injection)', () => {
    const csv = resultsToCsv([r({ nickname: '=HYPERLINK("x")', quizId: 'khac' })], new Map([['khac', { ...quiz, id: 'khac', title: '+đề' }]]), undefined, fixed);
    const row = parseCsv(csv)[1];
    expect(row[0]).toBe('\'=HYPERLINK("x")');
    expect(row[1]).toBe("'+đề");
    expect(parseCsv(csv)[0]).toEqual([...RESULT_CSV_HEADER]);
  });
  it('đề không còn → ghi quizId; không có cột họ tên/email', () => {
    const rows = resultsCsvRows([r({ quizId: 'mat' })], new Map(), undefined, fixed);
    expect(rows[1][1]).toBe('mat');
    expect(RESULT_CSV_HEADER.join(' ').toLowerCase()).not.toMatch(/email|họ tên|họ và tên/);
  });
  it('localDateTime + tên file không dấu', () => {
    expect(localDateTime(new Date(2026, 10, 27, 8, 5).getTime())).toBe('2026-11-27 08:05');
    expect(resultsFileName('Đề 1: Rạn san hô!', new Date(2026, 10, 27).getTime())).toBe('lan-sau-ket-qua-de-1-ran-san-ho-20261127.csv');
    expect(resultsFileName(null, new Date(2026, 0, 2).getTime())).toBe('lan-sau-ket-qua-20260102.csv');
  });
  it('bản tiếng Anh: tiêu đề cột, loại bài, cờ nghi bấm bừa, cột câu và tên file bằng tiếng Anh; số liệu như bản tiếng Việt', () => {
    const vi = resultsCsvRows([r({ durationSec: GUESS_SEC_PER_QUESTION - 1, kind: 'homework', newSpecies: 2 })], quizzes, quiz, fixed);
    const en = resultsCsvRows([r({ durationSec: GUESS_SEC_PER_QUESTION - 1, kind: 'homework', newSpecies: 2 })], quizzes, quiz, fixed, 'en');
    expect(en[0]).toEqual([...RESULT_CSV_HEADER_EN, 'Q1 (q1)', 'Q2 (q2)', 'Q3 (c_1)']);
    expect(en[1][2]).toBe('Homework');
    expect(en[1][9]).toBe('Yes');
    expect(en[1].filter((_, i) => i !== 2 && i !== 9)).toEqual(vi[1].filter((_, i) => i !== 2 && i !== 9));
    expect(RESULT_CSV_HEADER_EN.length).toBe(RESULT_CSV_HEADER.length);
    expect(en[0].join(' ')).not.toMatch(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
    expect(resultsToCsv([r({ kind: 'quiz' })], quizzes, undefined, fixed, 'en')).toContain('In class');
    expect(resultsFileName('Đề 1: Rạn san hô!', new Date(2026, 10, 27).getTime(), 'en')).toBe('deep-dive-results-de-1-ran-san-ho-20261127.csv');
  });
});
