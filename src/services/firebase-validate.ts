/**
 * Kiểm tra dữ liệu PHÍA CLIENT trước khi ghi lên Firestore (luồng G) + đổi lỗi Firebase → BackendError.
 * Hàm thuần, không import SDK Firebase (bản giả memory.ts dùng lại được – xem docs/luong/YEU_CAU_TICH_HOP_G.md).
 *
 * Vì sao cần: firestore.rules bị giới hạn 1.000 biểu thức/yêu cầu nên KHÔNG kiểm được từng phần tử của
 * results.answers và quizzes.customQuestions (xem đầu firestore.rules). Ở đây kiểm đủ, sai → BackendError('invalid').
 * Các số giới hạn lấy từ src/core/types.ts và ./firebase-limits.ts – không viết số trần.
 */
import {
  CLASS_GOAL_MAX,
  CLASS_NAME_MAX,
  CLASS_NAME_MIN,
  QUESTION_EXPLANATION_MAX,
  QUESTION_OPTION_MAX,
  QUESTION_STEM_MAX,
  QUIZ_MAX_CUSTOM,
  QUIZ_MAX_QUESTIONS,
  QUIZ_TITLE_MAX,
  RESULT_DURATION_MAX,
  SPECIES_MAX,
  type BankQuestion,
  type ClassGoal,
  type QuestionLevel,
  type QuestionType,
  type QuizSettings,
  type RegionId,
  type Tier,
} from '../core/types';
import { ID_MAX, ID_RE, QID_RE, QUESTION_OPTIONS, QUIZ_MINUTES_MAX, STARS_PER_SPECIES } from './firebase-limits';
import { nicknameLengthOk } from '../core/filter';
import { THEME_REGION_IDS } from '../theme';
import { BackendError, isBackendError, type BackendErrorCode, type ProgressSync, type QuizDoc, type ResultDoc } from './types';

const LEVELS: readonly QuestionLevel[] = ['nhan_biet', 'thong_hieu', 'van_dung'];
const TYPES: readonly QuestionType[] = ['mcq4', 'true_false_4', 'short_answer'];
/** vùng của chủ đề đang dùng – firestore.rules C_REGION_IDS phải khớp (firebase-rules.test.ts) */
const REGIONS: readonly RegionId[] = THEME_REGION_IDS;
const TIERS: readonly Tier[] = [1, 2, 3];
const ORIGINS = ['auto', 'teacher', 'csv'] as const;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\x00-\x1f\x7f]/;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v: unknown, min: number, max: number): v is string => typeof v === 'string' && v.length >= min && v.length <= max;
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isNum = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const onlyKeys = (o: Record<string, unknown>, allowed: readonly string[]) => Object.keys(o).every((k) => allowed.includes(k) || o[k] === undefined);
const bad = (what: string): never => {
  throw new BackendError('invalid', what);
};

export const validGoal = (g: unknown): g is ClassGoal => isObj(g) && (g.kind === 'trash' || g.kind === 'green') && isInt(g.target, 1, CLASS_GOAL_MAX) && onlyKeys(g, ['kind', 'target']);

/** tên lớp (đã bỏ khoảng trắng hai đầu) hợp lệ? */
export const validClassName = (s: unknown): s is string => isStr(s, CLASS_NAME_MIN, CLASS_NAME_MAX) && !CONTROL.test(s);

/** Câu tự soạn của giáo viên (BankQuestion) – đúng mô tả trong src/core/types.ts. */
export function validBankQuestion(q: unknown): q is BankQuestion {
  if (!isObj(q)) return false;
  if (!onlyKeys(q, ['id', 'speciesId', 'topic', 'level', 'type', 'stem', 'options', 'answer', 'explanation', 'reviewed', 'origin'])) return false;
  if (!(typeof q.id === 'string' && QID_RE.test(q.id))) return false;
  if (!LEVELS.includes(q.level as QuestionLevel) || !TYPES.includes(q.type as QuestionType)) return false;
  if (!isStr(q.stem, 1, QUESTION_STEM_MAX) || !isStr(q.explanation, 0, QUESTION_EXPLANATION_MAX)) return false;
  if (typeof q.reviewed !== 'boolean') return false;
  if (q.speciesId !== undefined && !isStr(q.speciesId, 1, ID_MAX)) return false;
  if (q.topic !== undefined && !isStr(q.topic, 1, QUIZ_TITLE_MAX)) return false;
  if (q.origin !== undefined && !ORIGINS.includes(q.origin as (typeof ORIGINS)[number])) return false;
  const opts = q.options;
  if (!Array.isArray(opts) || opts.length > QUESTION_OPTIONS || !opts.every((o) => isStr(o, 1, QUESTION_OPTION_MAX))) return false;
  const a = q.answer;
  switch (q.type as QuestionType) {
    case 'mcq4':
      return opts.length === QUESTION_OPTIONS && isInt(a, 0, QUESTION_OPTIONS - 1);
    case 'true_false_4':
      return opts.length === QUESTION_OPTIONS && Array.isArray(a) && a.length === QUESTION_OPTIONS && a.every((x) => typeof x === 'boolean');
    case 'short_answer':
      return opts.length === 0 && Array.isArray(a) && a.length >= 1 && a.length <= QUESTION_OPTIONS && a.every((x) => isStr(x, 1, QUESTION_OPTION_MAX));
  }
  return false;
}

export function validSettings(s: unknown): s is QuizSettings {
  if (!isObj(s) || !onlyKeys(s, ['minutes', 'homework', 'region', 'tier', 'filter'])) return false;
  if (!isInt(s.minutes, 0, QUIZ_MINUTES_MAX) || typeof s.homework !== 'boolean') return false;
  if (s.region !== undefined && !REGIONS.includes(s.region as RegionId)) return false;
  if (s.tier !== undefined && !TIERS.includes(s.tier as Tier)) return false;
  if (s.filter === undefined) return true;
  const f = s.filter;
  if (!isObj(f) || !onlyKeys(f, ['regions', 'levels', 'types', 'count'])) return false;
  const listOf = (v: unknown, allowed: readonly unknown[]) => v === undefined || (Array.isArray(v) && v.every((x) => allowed.includes(x)));
  return listOf(f.regions, REGIONS) && listOf(f.levels, LEVELS) && listOf(f.types, TYPES) && (f.count === undefined || isInt(f.count, 1, QUIZ_MAX_QUESTIONS));
}

/** Đề trước khi lưu: trả về bản đã làm sạch (tiêu đề bỏ khoảng trắng hai đầu, bỏ trường undefined). */
export function cleanQuizInput(quiz: Omit<QuizDoc, 'id' | 'createdAt'> & { id?: string }): Omit<QuizDoc, 'id' | 'createdAt'> {
  const title = typeof quiz.title === 'string' ? quiz.title.trim() : '';
  if (!isStr(title, 1, QUIZ_TITLE_MAX) || CONTROL.test(title)) bad('tiêu đề đề');
  if (!Array.isArray(quiz.questionIds) || quiz.questionIds.length > QUIZ_MAX_QUESTIONS || !quiz.questionIds.every((x) => typeof x === 'string' && QID_RE.test(x))) bad('câu trong ngân hàng');
  if (!Array.isArray(quiz.customQuestions) || quiz.customQuestions.length > QUIZ_MAX_CUSTOM || !quiz.customQuestions.every(validBankQuestion)) bad('câu tự soạn');
  const n = quiz.questionIds.length + quiz.customQuestions.length;
  if (n < 1 || n > QUIZ_MAX_QUESTIONS) bad('tổng số câu');
  if (!validSettings(quiz.settings)) bad('cài đặt đề');
  return stripUndefined({ title, questionIds: [...quiz.questionIds], customQuestions: quiz.customQuestions, settings: quiz.settings });
}

/** id đề do giáo viên/giao diện đặt: dùng nếu hợp lệ, không thì sinh mới (giống memory.ts). */
export const validQuizId = (id: unknown): id is string => typeof id === 'string' && ID_RE.test(id);

/** Bài làm trước khi nộp (giống memory.ts + kiểm từng câu trả lời mà rules không kiểm được). */
export function checkResultInput(r: Omit<ResultDoc, 'id' | 'uid' | 'createdAt'>): void {
  if (typeof r.nickname !== 'string' || !nicknameLengthOk(r.nickname)) bad('biệt danh');
  if (!(typeof r.quizId === 'string' && ID_RE.test(r.quizId))) bad('quizId');
  if (!isNum(r.total, 0, QUIZ_MAX_QUESTIONS) || !isNum(r.score, 0, r.total)) bad('điểm');
  if (!isInt(r.durationSec, 0, RESULT_DURATION_MAX)) bad('thời gian');
  if (r.kind !== 'quiz' && r.kind !== 'homework') bad('loại bài');
  if (r.newSpecies !== undefined && !isInt(r.newSpecies, 0, SPECIES_MAX)) bad('số loài mới');
  if (!Array.isArray(r.answers) || r.answers.length > QUIZ_MAX_QUESTIONS) bad('câu trả lời');
  for (const a of r.answers as unknown[]) {
    if (!isObj(a) || !onlyKeys(a, ['qid', 'points', 'max', 'correct'])) bad('câu trả lời');
    const x = a as Record<string, unknown>;
    if (!isStr(x.qid, 1, ID_MAX) || !isNum(x.max, 0, r.total) || !isNum(x.points, 0, x.max as number) || typeof x.correct !== 'boolean') bad('câu trả lời');
  }
}

/** Tiến trình đồng bộ (giống memory.ts). Mức tăng điểm do rules kiểm (vượt → 'permission'). */
export function checkProgress(p: ProgressSync): void {
  if (!isInt(p.speciesCount, 0, SPECIES_MAX) || !isInt(p.stars, 0, SPECIES_MAX * STARS_PER_SPECIES)) bad('số loài/sao');
  if (!Array.isArray(p.found) || p.found.length > SPECIES_MAX || !p.found.every((x) => typeof x === 'string' && ID_RE.test(x))) bad('danh sách loài');
}

/** Firestore không nhận undefined trong tài liệu – bỏ các trường undefined (đệ quy trong object/mảng). */
export function stripUndefined<T>(v: T): T {
  if (Array.isArray(v)) return v.map((x) => stripUndefined(x)) as T;
  if (isObj(v)) {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) if (x !== undefined) out[k] = stripUndefined(x);
    return out as T;
  }
  return v;
}

// ---------------------------------------------------------------------------
// Lỗi Firebase → BackendError
// ---------------------------------------------------------------------------

const FIRESTORE_CODES: Record<string, BackendErrorCode> = {
  'permission-denied': 'permission',
  unauthenticated: 'not_signed_in',
  'not-found': 'not_found',
  'invalid-argument': 'invalid',
  'out-of-range': 'invalid',
  'already-exists': 'invalid',
  unavailable: 'offline',
  'deadline-exceeded': 'offline',
  cancelled: 'offline',
};
const AUTH_CODES: Record<string, BackendErrorCode> = {
  'auth/popup-closed-by-user': 'popup_closed',
  'auth/cancelled-popup-request': 'popup_closed',
  'auth/user-cancelled': 'popup_closed',
  'auth/popup-blocked': 'popup_closed',
  'auth/network-request-failed': 'offline',
  'auth/timeout': 'offline',
  'auth/internal-error': 'offline',
  'auth/operation-not-allowed': 'not_configured',
  'auth/admin-restricted-operation': 'not_configured',
  'auth/unauthorized-domain': 'not_configured',
  'auth/invalid-api-key': 'not_configured',
  'auth/api-key-not-valid': 'not_configured',
  'auth/configuration-not-found': 'not_configured',
  'auth/user-disabled': 'permission',
  'auth/user-token-expired': 'not_signed_in',
  'auth/requires-recent-login': 'not_signed_in',
};

/** Đổi lỗi bất kỳ (FirebaseError của Firestore/Auth, lỗi mạng, BackendError) thành BackendError đúng mã. */
export function toBackendError(e: unknown): BackendError {
  if (e instanceof BackendError) return e;
  if (isBackendError(e)) {
    const be = e as { code: BackendErrorCode; message?: string };
    return new BackendError(be.code, be.message);
  }
  const code = isObj(e) && typeof e.code === 'string' ? e.code : '';
  const msg = e instanceof Error ? e.message : String(e);
  const mapped = code.startsWith('auth/') ? AUTH_CODES[code] : FIRESTORE_CODES[code];
  if (mapped) return new BackendError(mapped, msg);
  if (e instanceof TypeError && /fetch|network/i.test(msg)) return new BackendError('offline', msg);
  return new BackendError('unknown', msg);
}
