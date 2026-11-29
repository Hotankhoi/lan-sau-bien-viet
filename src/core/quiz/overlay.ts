/**
 * Phủ bản dịch (vd. questions.en.json – sinh bằng `npm run questions:en`) lên câu hỏi gốc tiếng Việt, theo id câu.
 * Giữ nguyên mọi thứ quyết định chấm điểm: dạng câu, số lựa chọn, chỉ số đáp án đúng, Đúng/Sai từng ý.
 * Câu trả lời ngắn: chấp nhận cả đáp án bản dịch lẫn đáp án gốc (học sinh gõ tên tiếng Việt vẫn đúng), nhưng chỉ HIỆN đáp án
 * bản dịch (answerShown – xem shownAnswers).
 * Bản dịch hỏng (thiếu chữ, khác số lựa chọn) → bỏ qua, giữ câu gốc. Hàm thuần.
 */
export interface QuestionText {
  stem: string;
  options: string[];
  /** chỉ câu trả lời ngắn: các đáp án chấp nhận được của bản dịch */
  answer?: string[];
  explanation: string;
}
export type QuestionOverlay = Record<string, QuestionText>;

interface Translatable {
  id: string;
  type?: string;
  stem: string;
  options: string[];
  answer: unknown;
  explanation: string;
  answerShown?: string[];
}

const ok = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;

export function overlayQuestion<T extends Translatable>(q: T, tr: QuestionText | undefined): T {
  if (!tr || !ok(tr.stem) || !Array.isArray(tr.options) || tr.options.length !== q.options.length || !tr.options.every(ok)) return q;
  const out: T = { ...q, stem: tr.stem, options: [...tr.options], explanation: ok(tr.explanation) ? tr.explanation : q.explanation };
  if (q.type === 'short_answer' && Array.isArray(q.answer)) {
    const extra = Array.isArray(tr.answer) ? tr.answer.filter(ok) : [];
    out.answer = [...new Set([...extra, ...(q.answer as string[])])] as T['answer'];
    if (extra.length) out.answerShown = [...new Set(extra)];
  }
  return out;
}

/** Câu trả lời ngắn: các đáp án để hiện (đáp án đầu = đáp án chính). Câu đã phủ bản dịch → chỉ đáp án bản dịch; còn lại → `answer`. */
export function shownAnswers(q: { answer: unknown; answerShown?: string[] }): string[] {
  if (Array.isArray(q.answerShown) && q.answerShown.length) return q.answerShown;
  return Array.isArray(q.answer) ? (q.answer as unknown[]).filter((x): x is string => typeof x === 'string') : [];
}

export function overlayQuestions<T extends Translatable>(list: readonly T[], overlay: QuestionOverlay): T[] {
  return list.map((q) => overlayQuestion(q, overlay[q.id]));
}
