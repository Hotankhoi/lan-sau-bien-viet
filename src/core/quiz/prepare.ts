/**
 * Xáo đề cho từng học sinh (mục 6.5): thứ tự câu + thứ tự đáp án/mệnh đề theo seed hashSeed(uid, quizId).
 *  - cùng uid + cùng đề → cùng thứ tự (tải lại trang vẫn y nguyên);
 *  - uid khác → thứ tự khác (hai bạn ngồi cạnh nhau không chép được theo vị trí).
 * Câu trả lời đổi về thứ tự GỐC trước khi chấm/lưu (toOriginalResponse).
 */
import { hashSeed, mulberry32, shuffle } from '../rng';
import type { BankQuestion, QuestionResponse } from '../types';
import { OPTION_COUNT } from './model';

export interface PreparedQuestion {
  q: BankQuestion;
  /** order[vị trí hiển thị] = chỉ số gốc của đáp án/mệnh đề (mcq4, true_false_4); [] với short_answer */
  order: number[];
}

export const quizSeed = (uid: string, quizId: string): number => hashSeed('quiz', uid, quizId);

export function prepareQuiz(questions: readonly BankQuestion[], uid: string, quizId: string): PreparedQuestion[] {
  const rand = mulberry32(quizSeed(uid, quizId));
  const idx = Array.from({ length: OPTION_COUNT }, (_, i) => i);
  // thứ tự đáp án lấy từ dãy số riêng theo id câu → thêm/bớt một câu không làm đổi đáp án của các câu khác
  return shuffle(questions, rand).map((q) => ({
    q,
    order: q.type === 'short_answer' ? [] : shuffle(idx, mulberry32(hashSeed('opt', uid, quizId, q.id))),
  }));
}

/** Các đáp án/mệnh đề theo thứ tự hiển thị. */
export const displayedOptions = (p: PreparedQuestion): string[] => p.order.map((i) => p.q.options[i]);

/**
 * Câu trả lời theo thứ tự hiển thị → theo thứ tự gốc.
 *  - mcq4: vị trí đã chọn → chỉ số gốc
 *  - true_false_4: mảng Đúng/Sai theo hiển thị → mảng theo mệnh đề gốc (ô bỏ trống giữ null)
 *  - short_answer: giữ nguyên chuỗi
 */
export function toOriginalResponse(p: PreparedQuestion, displayed: QuestionResponse): QuestionResponse {
  if (displayed === null || displayed === undefined) return null;
  if (p.q.type === 'mcq4') return typeof displayed === 'number' && p.order[displayed] !== undefined ? p.order[displayed] : null;
  if (p.q.type === 'true_false_4') {
    if (!Array.isArray(displayed)) return null;
    const out: (boolean | null)[] = Array.from({ length: OPTION_COUNT }, () => null);
    p.order.forEach((orig, shown) => {
      const v = displayed[shown];
      out[orig] = typeof v === 'boolean' ? v : null;
    });
    return out as boolean[];
  }
  return typeof displayed === 'string' ? displayed : null;
}

/** Ngược lại: câu trả lời gốc → theo thứ tự hiển thị (để vẽ lại bài đang làm). */
export function toDisplayedResponse(p: PreparedQuestion, original: QuestionResponse): QuestionResponse {
  if (original === null || original === undefined) return null;
  if (p.q.type === 'mcq4') return typeof original === 'number' ? p.order.indexOf(original) : null;
  if (p.q.type === 'true_false_4') {
    if (!Array.isArray(original)) return null;
    return p.order.map((orig) => (typeof original[orig] === 'boolean' ? original[orig] : null)) as boolean[];
  }
  return original;
}
