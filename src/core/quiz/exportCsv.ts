/**
 * Xuất kết quả bài làm ra CSV (mục 6.6) – UTF-8 có BOM, chặn công thức (dùng src/core/csv.ts).
 * Giống quyết định của giai đoạn 1 (docs/luong/QUYET_DINH_E.md): tiêu đề cột cố định trong mã (định dạng file, không phải chữ
 * giao diện); thời điểm dạng "YYYY-MM-DD HH:MM" theo giờ máy; có cột phần trăm là số nguyên để Excel tiếng Việt (dấu phẩy
 * thập phân) vẫn đọc đúng khi điểm lẻ. Không có cột họ tên/email – chỉ biệt danh.
 * Bản tiếng Anh (lang = 'en'): tiêu đề cột, loại bài, cờ nghi bấm bừa và tên file bằng tiếng Anh; số liệu giữ nguyên.
 */
import { toCsv, type CsvValue } from '../csv';
import type { AnswerRecord, BankQuestion } from '../types';
import { isSuspectedGuess } from './stats';

export const RESULT_CSV_HEADER = ['Biệt danh', 'Đề', 'Loại bài', 'Điểm', 'Điểm tối đa', 'Tỉ lệ đúng (%)', 'Thời gian làm (giây)', 'Ngày làm', 'Số loài mới (bài về nhà)', 'Nghi bấm bừa'] as const;
export const KIND_TEXT: Record<'quiz' | 'homework', string> = { quiz: 'Trên lớp', homework: 'Về nhà' };
export const GUESS_TEXT = 'Có';
export const RESULT_CSV_HEADER_EN = ['Nickname', 'Quiz', 'Type', 'Score', 'Max score', 'Correct (%)', 'Time taken (seconds)', 'Date', 'New species (homework)', 'Suspected guessing'] as const;
export const KIND_TEXT_EN: Record<'quiz' | 'homework', string> = { quiz: 'In class', homework: 'Homework' };
export const GUESS_TEXT_EN = 'Yes';
export type ResultCsvLang = 'vi' | 'en';

export interface ResultRowLike {
  nickname: string;
  quizId: string;
  score: number;
  total: number;
  durationSec: number;
  createdAt: number;
  kind: 'quiz' | 'homework';
  newSpecies?: number;
  answers: readonly AnswerRecord[];
}

export interface QuizLike {
  id: string;
  title: string;
  questionIds: readonly string[];
  customQuestions: readonly Pick<BankQuestion, 'id'>[];
}

const pad = (n: number) => String(n).padStart(2, '0');
/** Thời điểm theo giờ máy: "YYYY-MM-DD HH:MM". */
export function localDateTime(ms: number): string {
  const d = new Date(ms);
  return Number.isFinite(d.getTime()) ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` : '';
}

/** Id câu của đề theo thứ tự lưu (questionIds rồi câu tự soạn). */
export const quizQuestionOrder = (q: QuizLike): string[] => [...new Set([...q.questionIds, ...q.customQuestions.map((c) => c.id)])];

/**
 * Các dòng CSV. `quiz` (không bắt buộc): khi xuất kết quả của MỘT đề thì thêm cột điểm từng câu "Câu 1…n" theo thứ tự của đề.
 * `quizzes`: tra tên đề theo quizId.
 */
export function resultsCsvRows(results: readonly ResultRowLike[], quizzes: ReadonlyMap<string, QuizLike>, quiz?: QuizLike, fmtDate: (ms: number) => string = localDateTime, lang: ResultCsvLang = 'vi'): CsvValue[][] {
  const en = lang === 'en';
  const order = quiz ? quizQuestionOrder(quiz) : [];
  const header: CsvValue[] = [...(en ? RESULT_CSV_HEADER_EN : RESULT_CSV_HEADER), ...order.map((id, i) => `${en ? 'Q' : 'Câu '}${i + 1} (${id})`)];
  const kindText = en ? KIND_TEXT_EN : KIND_TEXT;
  const rows: CsvValue[][] = [header];
  for (const r of results) {
    const pts = new Map(r.answers.map((a) => [a.qid, a.points]));
    rows.push([
      r.nickname,
      quizzes.get(r.quizId)?.title ?? r.quizId,
      kindText[r.kind] ?? r.kind,
      r.score,
      r.total,
      r.total > 0 ? Math.round((r.score / r.total) * 100) : 0,
      Math.round(r.durationSec),
      fmtDate(r.createdAt),
      r.kind === 'homework' ? (r.newSpecies ?? 0) : null,
      isSuspectedGuess(r) ? (en ? GUESS_TEXT_EN : GUESS_TEXT) : '',
      ...order.map((id) => (pts.has(id) ? pts.get(id)! : null)),
    ]);
  }
  return rows;
}

export function resultsToCsv(results: readonly ResultRowLike[], quizzes: ReadonlyMap<string, QuizLike>, quiz?: QuizLike, fmtDate?: (ms: number) => string, lang: ResultCsvLang = 'vi'): string {
  return toCsv(resultsCsvRows(results, quizzes, quiz, fmtDate, lang));
}

/** Tên file: lan-sau-ket-qua-<tên đề rút gọn không dấu>-YYYYMMDD.csv (tiếng Anh: deep-dive-results-…) – không có tên học sinh. */
export function resultsFileName(title: string | null, now: number, lang: ResultCsvLang = 'vi'): string {
  const d = new Date(now);
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const slug = (title ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);
  return `${lang === 'en' ? 'deep-dive-results' : 'lan-sau-ket-qua'}${slug ? '-' + slug : ''}-${day}.csv`;
}
