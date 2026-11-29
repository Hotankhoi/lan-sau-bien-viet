import { describe, expect, it } from 'vitest';
import { GUESS_SEC_PER_QUESTION, type AnswerRecord } from '../types';
import { isSuspectedGuess, mostMissed, questionStats, rareSpecies, scoreSummary } from './stats';

const a = (qid: string, correct: boolean, points = correct ? 1 : 0): AnswerRecord => ({ qid, points, max: 1, correct });

describe('nghi bấm bừa', () => {
  it(`trung bình mỗi câu < ${GUESS_SEC_PER_QUESTION} giây → nghi bấm bừa`, () => {
    const ans = Array.from({ length: 10 }, (_, i) => a(`q${i}`, true));
    expect(isSuspectedGuess({ durationSec: 10 * GUESS_SEC_PER_QUESTION - 1, answers: ans, total: 10 })).toBe(true);
    expect(isSuspectedGuess({ durationSec: 10 * GUESS_SEC_PER_QUESTION, answers: ans, total: 10 })).toBe(false);
    expect(isSuspectedGuess({ durationSec: 120, answers: ans, total: 10 })).toBe(false);
  });
  it('không có câu nào → không gắn cờ; thiếu answers thì dùng total', () => {
    expect(isSuspectedGuess({ durationSec: 0, answers: [], total: 0 })).toBe(false);
    expect(isSuspectedGuess({ durationSec: 5, answers: [], total: 5 })).toBe(true);
  });
});

describe('câu sai nhiều nhất', () => {
  const results = [{ answers: [a('q1', false), a('q2', true), a('q3', false, 0.5)] }, { answers: [a('q1', false), a('q2', false), a('q3', true)] }, { answers: [a('q1', true), a('q2', true)] }];
  it('đếm số bài sai, tỉ lệ sai, điểm trung bình', () => {
    const s = questionStats(results);
    expect(s[0]).toEqual({ qid: 'q1', attempts: 3, wrong: 2, wrongRate: 2 / 3, avgScore: 1 / 3 });
    expect(s.find((x) => x.qid === 'q3')).toEqual({ qid: 'q3', attempts: 2, wrong: 1, wrongRate: 0.5, avgScore: 0.75 });
  });
  it('mostMissed sắp theo số bài sai, bỏ câu không ai sai', () => {
    expect(mostMissed(results, 2).map((x) => x.qid)).toEqual(['q1', 'q3']);
    expect(mostMissed([{ answers: [a('x', true)] }])).toEqual([]);
  });
});

describe('loài ít người tìm thấy nhất', () => {
  const ids = ['sp1', 'sp2', 'sp3', 'sp4'];
  it('đếm từ StudentDoc.found (trùng trong một em chỉ tính 1), loài 0 người đứng đầu', () => {
    const st = [{ found: ['sp1', 'sp2', 'sp2'] }, { found: ['sp1', 'sp3'] }, { found: ['sp1', 'la'] }];
    expect(rareSpecies(st, ids, 3)).toEqual([
      { speciesId: 'sp4', students: 0 },
      { speciesId: 'sp2', students: 1 },
      { speciesId: 'sp3', students: 1 },
    ]);
  });
  it('lớp chưa có học sinh → rỗng', () => {
    expect(rareSpecies([], ids)).toEqual([]);
  });
});

it('scoreSummary: phần trăm trung bình', () => {
  expect(
    scoreSummary([
      { score: 5, total: 10 },
      { score: 10, total: 10 },
    ]),
  ).toEqual({ count: 2, avgPercent: 75 });
  expect(scoreSummary([])).toEqual({ count: 0, avgPercent: 0 });
});
