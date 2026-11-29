/**
 * Chấm bài (mục 6.5). Câu trả lời luôn theo thứ tự GỐC của đáp án/mệnh đề (không phải thứ tự đã xáo).
 *  - mcq4: đúng = 1 điểm.
 *  - true_false_4: chấm từng mệnh đề theo thang của đề thi tốt nghiệp THPT từ 2025 (docs/QUYET_DINH_KY_THUAT.md):
 *    đúng 1 ý = 0,1; 2 ý = 0,25; 3 ý = 0,5; 4 ý = 1 điểm. Mệnh đề bỏ trống = sai.
 *  - short_answer: so khớp theo src/core/quiz/text.ts (bỏ hoa/thường, khoảng trắng thừa; gõ không dấu được chấp nhận).
 */
import type { AnswerRecord, BankQuestion, QuestionResponse } from '../types';
import { OPTION_COUNT, QUESTION_MAX_POINTS } from './model';
import { shortAnswerMatches } from './text';

/** Điểm theo số mệnh đề đúng (chỉ số = số ý đúng 0…4). */
export const TF_SCALE: readonly number[] = [0, 0.1, 0.25, 0.5, 1];

/** Làm tròn 2 chữ số thập phân (tránh 0.1 + 0.2 = 0.30000000000000004 khi cộng điểm). */
export const round2 = (x: number): number => Math.round(x * 100) / 100;

/** Số mệnh đề trả lời đúng của câu true_false_4. */
export function tfCorrectCount(answer: readonly boolean[], r: QuestionResponse): number {
  if (!Array.isArray(r)) return 0;
  let n = 0;
  for (let i = 0; i < OPTION_COUNT; i++) if (typeof r[i] === 'boolean' && r[i] === answer[i]) n++;
  return n;
}

export function gradeQuestion(q: BankQuestion, r: QuestionResponse): AnswerRecord {
  const max = QUESTION_MAX_POINTS;
  if (q.type === 'mcq4') {
    const ok = typeof r === 'number' && r === q.answer;
    return { qid: q.id, points: ok ? max : 0, max, correct: ok };
  }
  if (q.type === 'true_false_4') {
    const n = tfCorrectCount(q.answer as boolean[], r);
    return { qid: q.id, points: round2(TF_SCALE[n] * max), max, correct: n === OPTION_COUNT };
  }
  const ok = shortAnswerMatches(r, Array.isArray(q.answer) ? (q.answer as string[]) : []);
  return { qid: q.id, points: ok ? max : 0, max, correct: ok };
}

export interface QuizGrade {
  answers: AnswerRecord[];
  score: number;
  total: number;
}

/** Chấm cả bài. `responses[qid]` (thiếu = bỏ trống). answers giữ thứ tự của `questions`. */
export function gradeQuiz(questions: readonly BankQuestion[], responses: Readonly<Record<string, QuestionResponse>>): QuizGrade {
  const answers = questions.map((q) => gradeQuestion(q, responses[q.id] ?? null));
  return {
    answers,
    score: round2(answers.reduce((s, a) => s + a.points, 0)),
    total: round2(answers.reduce((s, a) => s + a.max, 0)),
  };
}

/** Câu đã được trả lời chưa (TF: đủ 4 mệnh đề; ngắn: không rỗng). */
export function isAnswered(q: BankQuestion, r: QuestionResponse | undefined): boolean {
  if (r === null || r === undefined) return false;
  if (q.type === 'mcq4') return typeof r === 'number';
  if (q.type === 'true_false_4') return Array.isArray(r) && r.length === OPTION_COUNT && r.every((x) => typeof x === 'boolean');
  return typeof r === 'string' && r.trim() !== '';
}
