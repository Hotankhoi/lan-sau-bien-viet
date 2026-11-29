import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../rng';
import { QUIZ_MAX_QUESTIONS, type BankQuestion, type QuestionLevel, type QuestionType, type RegionId } from '../types';
import { clampCount, filterBank, pickQuestions, questionRegion, replaceQuestion, resolveQuiz } from './select';

const REG: Record<string, RegionId> = { sp1: 'bac_bo', sp2: 'bac_bo', sp3: 'mien_trung', sp4: 'mien_nam', sp5: 'khoi_xa' };
const regionOf = (id: string) => REG[id];
const LV: QuestionLevel[] = ['nhan_biet', 'thong_hieu', 'van_dung'];
const TY: QuestionType[] = ['mcq4', 'true_false_4', 'short_answer'];
const bank: BankQuestion[] = [];
let n = 0;
for (const sp of Object.keys(REG))
  for (const level of LV)
    for (const type of TY)
      bank.push({
        id: `q${n++}`,
        speciesId: sp,
        level,
        type,
        stem: 's',
        options: type === 'short_answer' ? [] : ['a', 'b', 'c', 'd'],
        answer: type === 'mcq4' ? 0 : type === 'true_false_4' ? [true, true, false, false] : ['x'],
        explanation: 'e',
        reviewed: false,
      });
bank.push({ id: 'topic1', topic: 'an_toan', level: 'van_dung', type: 'mcq4', stem: 's', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'e', reviewed: false });

describe('chọn câu theo bộ lọc', () => {
  it('lọc vùng theo vùng của speciesId; câu chung chỉ có khi không lọc vùng', () => {
    const bb = filterBank(bank, { regions: ['bac_bo'] }, regionOf);
    expect(bb.length).toBe(18);
    expect(bb.every((q) => q.speciesId && REG[q.speciesId] === 'bac_bo')).toBe(true);
    expect(filterBank(bank, {}, regionOf).some((q) => q.topic)).toBe(true);
  });
  it('topic "vung_<vùng>" thuộc vùng đó; topic lạ / loài không rõ vùng → không thuộc vùng nào', () => {
    const tq = (topic: string): BankQuestion => ({ ...bank[bank.length - 1], id: topic, topic });
    expect(questionRegion(tq('vung_mien_nam'), regionOf)).toBe('mien_nam');
    expect(questionRegion(tq('vung_sao_hoa'), regionOf)).toBeNull();
    expect(questionRegion(tq('an_toan'), regionOf)).toBeNull();
    expect(questionRegion({ ...bank[0], speciesId: 'khong_co' }, regionOf)).toBeNull();
    expect(filterBank([...bank, tq('vung_mien_nam')], { regions: ['mien_nam'] }, regionOf).some((q) => q.id === 'vung_mien_nam')).toBe(true);
  });
  it('lọc mức độ và dạng (nhiều giá trị)', () => {
    const f = filterBank(bank, { levels: ['van_dung'], types: ['mcq4', 'short_answer'] }, regionOf);
    expect(f.every((q) => q.level === 'van_dung' && q.type !== 'true_false_4')).toBe(true);
    expect(f.length).toBe(5 * 2 + 1);
  });
  it('số câu đúng yêu cầu, không trùng, kẹp theo QUIZ_MAX_QUESTIONS', () => {
    const p = pickQuestions(bank, { count: 10 }, regionOf, mulberry32(1));
    expect(p).toHaveLength(10);
    expect(new Set(p.map((q) => q.id)).size).toBe(10);
    expect(clampCount(999)).toBe(QUIZ_MAX_QUESTIONS);
    expect(clampCount(0)).toBe(1);
    expect(clampCount('abc')).toBe(1);
    expect(pickQuestions(bank, { count: 999 }, regionOf, mulberry32(1))).toHaveLength(QUIZ_MAX_QUESTIONS);
  });
  it('ít câu khớp hơn số yêu cầu → trả hết câu khớp', () => {
    expect(pickQuestions(bank, { regions: ['khoi_xa'], levels: ['nhan_biet'], count: 20 }, regionOf, mulberry32(2))).toHaveLength(3);
  });
  it('đa dạng: 5 câu đầu thuộc 5 loài/chủ đề khác nhau và có đủ 3 dạng', () => {
    const p = pickQuestions(bank, { count: 6 }, regionOf, mulberry32(3));
    expect(new Set(p.slice(0, 5).map((q) => q.speciesId ?? q.topic)).size).toBe(5);
    expect(new Set(p.map((q) => q.type)).size).toBe(3);
  });
  it('cùng seed → cùng kết quả; bỏ các id trong exclude', () => {
    expect(pickQuestions(bank, { count: 8 }, regionOf, mulberry32(5))).toEqual(pickQuestions(bank, { count: 8 }, regionOf, mulberry32(5)));
    const ex = new Set(bank.slice(0, 40).map((q) => q.id));
    expect(pickQuestions(bank, { count: 8 }, regionOf, mulberry32(5), ex).some((q) => ex.has(q.id))).toBe(false);
  });
  it('đổi câu: câu mới khớp bộ lọc, chưa có trong đề; hết câu → null', () => {
    const f = { regions: ['mien_nam' as RegionId], count: 3 };
    const cur = pickQuestions(bank, f, regionOf, mulberry32(9));
    const r = replaceQuestion(cur, 1, bank, f, regionOf, mulberry32(10))!;
    expect(cur.map((q) => q.id)).not.toContain(r.id);
    expect(REG[r.speciesId!]).toBe('mien_nam');
    const all = filterBank(bank, f, regionOf);
    expect(replaceQuestion(all, 0, bank, f, regionOf, mulberry32(1))).toBeNull();
  });
  it('resolveQuiz: theo thứ tự lưu, bỏ id không còn, thêm câu tự soạn', () => {
    const byId = new Map(bank.map((q) => [q.id, q]));
    const custom: BankQuestion = { id: 'c_1', topic: 'giao_vien', level: 'nhan_biet', type: 'short_answer', stem: '?', options: [], answer: ['x'], explanation: '', reviewed: true, origin: 'teacher' };
    const r = resolveQuiz({ questionIds: ['q3', 'khong_co', 'q1', 'q3'], customQuestions: [custom] }, byId);
    expect(r.map((q) => q.id)).toEqual(['q3', 'q1', 'c_1']);
  });
});
