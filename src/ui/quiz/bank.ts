/**
 * Ngân hàng câu hỏi (src/data/questions.json) tải lười: tách thành file JS riêng lúc build → người chỉ chơi một mình
 * không phải tải ~200 KB câu hỏi. Dùng chung cho trình làm bài và trang giáo viên.
 */
import type { BankQuestion } from '../../core/types';
import { resolveQuiz } from '../../core/quiz/select';
import type { QuizDoc } from '../../services/types';

let cache: Promise<BankQuestion[]> | null = null;

export function loadBank(): Promise<BankQuestion[]> {
  if (!cache)
    cache = import('../../data/questions.json')
      .then((m) => ((m.default ?? m) as { questions: BankQuestion[] }).questions ?? [])
      .catch((e) => {
        cache = null;
        throw e;
      });
  return cache;
}

let byIdCache: Map<string, BankQuestion> | null = null;
export async function bankById(): Promise<Map<string, BankQuestion>> {
  const b = await loadBank();
  if (!byIdCache || byIdCache.size !== b.length) byIdCache = new Map(b.map((q) => [q.id, q]));
  return byIdCache;
}

/** Câu của một đề (ngân hàng + câu tự soạn) theo thứ tự lưu. */
export async function quizQuestions(quiz: Pick<QuizDoc, 'questionIds' | 'customQuestions'>): Promise<BankQuestion[]> {
  return resolveQuiz(quiz, await bankById());
}
