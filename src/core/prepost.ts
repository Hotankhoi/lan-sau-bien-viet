/**
 * Bài kiểm tra trước/sau (mục 5.8) – LUỒNG E sở hữu file này.
 * 10 câu cố định lấy từ ngân hàng câu đã có (src/themes/bien-viet/prepost-questions.json, sinh một lần bằng
 * scripts/prepost/build-prepost.ts); thứ tự câu và thứ tự đáp án xáo khác nhau giữa pretest và posttest.
 * Seed cố định theo mode → mọi học sinh làm cùng một mode thấy cùng một thứ tự (so sánh được giữa các máy).
 * Hàm thuần: không đọc/ghi bộ lưu, không DOM.
 */
import { hashSeed, mulberry32, shuffle } from './rng';
import type { Question, TestScore } from './types';

export const PREPOST_COUNT = 10;
export type TestMode = 'pretest' | 'posttest';
/** Chữ cái đánh dấu lựa chọn (dùng cả cho CSV). */
export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

/** Hoán vị 0…n-1 theo seed. */
function perm(n: number, seed: number): number[] {
  return shuffle(
    Array.from({ length: n }, (_, i) => i),
    mulberry32(seed),
  );
}

const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Hoán vị theo seed nhưng chắc chắn khác `avoid` (nếu n ≥ 2): trùng thì xoay vòng một bước. */
function permAvoid(n: number, seed: number, avoid: readonly number[]): number[] {
  const p = perm(n, seed);
  if (n < 2 || !same(p, avoid)) return p;
  return [...p.slice(1), p[0]];
}

const orderSeed = (mode: TestMode) => hashSeed('prepost', 'order', mode);
const optSeed = (mode: TestMode, id: string) => hashSeed('prepost', 'options', mode, id);

/**
 * Bộ câu đã xáo cho một lần làm bài. Lấy PREPOST_COUNT câu đầu của ngân hàng; posttest luôn có thứ tự câu
 * khác pretest và thứ tự đáp án của từng câu khác pretest. `answer` được tính lại theo thứ tự đáp án mới.
 */
export function buildTestForm(bank: readonly Question[], mode: TestMode): Question[] {
  const base = bank.slice(0, PREPOST_COUNT);
  const preOrder = perm(base.length, orderSeed('pretest'));
  const order = mode === 'pretest' ? preOrder : permAvoid(base.length, orderSeed('posttest'), preOrder);
  return order.map((qi) => {
    const q = base[qi];
    const n = q.options.length;
    const pre = perm(n, optSeed('pretest', q.id));
    const p = mode === 'pretest' ? pre : permAvoid(n, optSeed('posttest', q.id), pre);
    return { ...q, options: p.map((k) => q.options[k]), answer: p.indexOf(q.answer) };
  });
}

/** Chuẩn hóa câu trả lời: số nguyên trong khoảng lựa chọn, còn lại (bỏ trống, sai kiểu) = -1. */
export function normalizeAnswers(form: readonly Question[], answers: readonly number[]): number[] {
  return form.map((q, i) => {
    const a = answers[i];
    return Number.isInteger(a) && a >= 0 && a < q.options.length ? a : -1;
  });
}

/** Chấm bài. `answers[i]` là lựa chọn cho câu thứ i theo thứ tự đã hiện (-1 = bỏ trống). */
export function scoreTest(form: readonly Question[], answers: readonly number[], durationSec: number, at: Date): TestScore {
  const ans = normalizeAnswers(form, answers);
  const score = ans.filter((a, i) => a === form[i].answer).length;
  return {
    score,
    total: form.length,
    at: at.toISOString(),
    order: form.map((q) => q.id),
    answers: ans,
    durationSec: Number.isFinite(durationSec) ? Math.max(0, Math.round(durationSec)) : 0,
  };
}

/** Dữ liệu đọc từ bộ lưu có đúng dạng TestScore không (bộ lưu cũ/hỏng không làm vỡ giao diện). */
export function isTestScore(x: unknown): x is TestScore {
  if (!x || typeof x !== 'object') return false;
  const s = x as Record<string, unknown>;
  const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  return (
    isNum(s.score) &&
    isNum(s.total) &&
    typeof s.at === 'string' &&
    isNum(s.durationSec) &&
    Array.isArray(s.order) &&
    s.order.every((v) => typeof v === 'string') &&
    Array.isArray(s.answers) &&
    s.answers.every((v) => typeof v === 'number')
  );
}

/**
 * Đúng/sai từng câu của một bài đã nộp (cho bảng CSV). Dựng lại bộ câu của mode đó từ ngân hàng hiện tại;
 * câu không còn trong ngân hàng → null. Bỏ trống → false.
 */
export function answerCorrectness(score: TestScore, bank: readonly Question[], mode: TestMode): (boolean | null)[] {
  const form = buildTestForm(bank, mode);
  return score.order.map((id, i) => {
    const pos = form.findIndex((q) => q.id === id);
    if (pos !== i) return null; // ngân hàng đã đổi so với lúc làm bài → không suy được
    return score.answers[i] === form[pos].answer;
  });
}

/** Kiểm tra ngân hàng câu: trả về danh sách lỗi (rỗng = hợp lệ). */
export function validateBank(bank: readonly Question[]): string[] {
  const errs: string[] = [];
  if (bank.length < PREPOST_COUNT) errs.push(`cần ít nhất ${PREPOST_COUNT} câu, đang có ${bank.length}`);
  const ids = new Set<string>();
  for (const q of bank) {
    const p = `[${q.id}]`;
    if (!q.id) errs.push('câu thiếu id');
    if (ids.has(q.id)) errs.push(`${p} trùng id`);
    ids.add(q.id);
    if (!q.stem?.trim()) errs.push(`${p} thiếu câu hỏi`);
    if (!Array.isArray(q.options) || q.options.length < 3 || q.options.length > OPTION_LETTERS.length) errs.push(`${p} cần 3–${OPTION_LETTERS.length} lựa chọn`);
    else {
      if (new Set(q.options).size !== q.options.length) errs.push(`${p} có lựa chọn trùng nhau`);
      if (q.options.some((o) => !String(o).trim())) errs.push(`${p} có lựa chọn rỗng`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) errs.push(`${p} đáp án ngoài khoảng`);
    }
    if (!q.explanation?.trim()) errs.push(`${p} thiếu giải thích`);
    if (typeof q.reviewed !== 'boolean') errs.push(`${p} thiếu cờ reviewed`);
  }
  return errs;
}
