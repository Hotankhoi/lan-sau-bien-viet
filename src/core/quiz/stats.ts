/**
 * Thống kê kết quả cho giáo viên (mục 6.6): câu sai nhiều nhất, loài ít người tìm thấy nhất, cờ "nghi bấm bừa".
 * Hàm thuần trên dữ liệu đọc từ backend (ResultDoc, StudentDoc).
 */
import { GUESS_SEC_PER_QUESTION, type AnswerRecord } from '../types';

export interface ResultLike {
  durationSec: number;
  answers: readonly AnswerRecord[];
  total: number;
}

/** Số câu của bài làm (theo số câu trả lời đã chấm; bài cũ không có answers thì dùng điểm tối đa). */
export const questionCount = (r: ResultLike): number => (r.answers?.length ? r.answers.length : Math.max(0, Math.round(r.total)));

/** "Nghi bấm bừa": thời gian trung bình mỗi câu < GUESS_SEC_PER_QUESTION giây. */
export function isSuspectedGuess(r: ResultLike): boolean {
  const n = questionCount(r);
  return n > 0 && r.durationSec / n < GUESS_SEC_PER_QUESTION;
}

export interface QuestionStat {
  qid: string;
  /** số bài có câu này */
  attempts: number;
  /** số bài làm chưa đúng hoàn toàn */
  wrong: number;
  /** tỉ lệ sai 0…1 */
  wrongRate: number;
  /** điểm trung bình / điểm tối đa (0…1) */
  avgScore: number;
}

export function questionStats(results: readonly { answers: readonly AnswerRecord[] }[]): QuestionStat[] {
  const m = new Map<string, { attempts: number; wrong: number; pts: number; max: number }>();
  for (const r of results)
    for (const a of r.answers ?? []) {
      const s = m.get(a.qid) ?? { attempts: 0, wrong: 0, pts: 0, max: 0 };
      s.attempts++;
      if (!a.correct) s.wrong++;
      s.pts += a.points;
      s.max += a.max;
      m.set(a.qid, s);
    }
  return [...m.entries()]
    .map(([qid, s]) => ({ qid, attempts: s.attempts, wrong: s.wrong, wrongRate: s.attempts ? s.wrong / s.attempts : 0, avgScore: s.max ? s.pts / s.max : 0 }))
    .sort((a, b) => b.wrong - a.wrong || b.wrongRate - a.wrongRate || a.avgScore - b.avgScore || a.qid.localeCompare(b.qid));
}

/** Các câu sai nhiều nhất (chỉ câu có ít nhất một bài sai). */
export function mostMissed(results: readonly { answers: readonly AnswerRecord[] }[], limit = 5): QuestionStat[] {
  return questionStats(results)
    .filter((s) => s.wrong > 0)
    .slice(0, Math.max(0, limit));
}

export interface SpeciesStat {
  speciesId: string;
  /** số học sinh đã ghi nhận loài */
  students: number;
}

/**
 * Loài ít người tìm thấy nhất trong lớp (từ StudentDoc.found). Xét mọi loài trong `speciesIds` (loài chưa ai tìm thấy = 0),
 * hòa thì giữ thứ tự của `speciesIds`. Lớp chưa có học sinh → [].
 */
export function rareSpecies(students: readonly { found: readonly string[] }[], speciesIds: readonly string[], limit = 5): SpeciesStat[] {
  if (!students.length) return [];
  const count = new Map(speciesIds.map((id) => [id, 0]));
  for (const s of students) for (const id of new Set(s.found ?? [])) if (count.has(id)) count.set(id, count.get(id)! + 1);
  return speciesIds
    .map((id, i) => ({ speciesId: id, students: count.get(id)!, i }))
    .sort((a, b) => a.students - b.students || a.i - b.i)
    .slice(0, Math.max(0, limit))
    .map(({ speciesId, students: n }) => ({ speciesId, students: n }));
}

/** Tóm tắt điểm của một nhóm bài làm. */
export function scoreSummary(results: readonly { score: number; total: number }[]): { count: number; avgPercent: number } {
  const valid = results.filter((r) => r.total > 0);
  if (!valid.length) return { count: results.length, avgPercent: 0 };
  return { count: results.length, avgPercent: Math.round((valid.reduce((s, r) => s + r.score / r.total, 0) / valid.length) * 100) };
}
