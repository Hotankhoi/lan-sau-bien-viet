/**
 * Ngân hàng câu hỏi (mục 6.5) – hằng số và kiểm tra hợp lệ một câu. Luồng H. Hàm thuần, không DOM.
 * Giới hạn độ dài lấy từ src/core/types.ts (QUESTION_*_MAX), id lấy giới hạn của src/core/appMode.ts.
 */
import { QUIZ_ID_MAX } from '../appMode';
import { QUESTION_EXPLANATION_MAX, QUESTION_OPTION_MAX, QUESTION_STEM_MAX, type BankQuestion, type QuestionLevel, type QuestionType } from '../types';
import { charLen } from './text';

export const LEVELS: readonly QuestionLevel[] = ['nhan_biet', 'thong_hieu', 'van_dung'];
export const TYPES: readonly QuestionType[] = ['mcq4', 'true_false_4', 'short_answer'];
/** mcq4 có 4 đáp án, true_false_4 có 4 mệnh đề; câu trả lời ngắn nhận tối đa chừng này cách viết đáp án. */
export const OPTION_COUNT = 4;
/** Câu giáo viên tự soạn / nhập CSV: id bắt đầu bằng "c_" (QuizDoc.customQuestions). */
export const CUSTOM_PREFIX = 'c_';
/** Độ dài tối đa của id câu và của topic (bằng giới hạn id đề). */
export const QUESTION_ID_MAX = QUIZ_ID_MAX;
const ID_RE = /^[A-Za-z0-9_-]+$/;

export const isLevel = (v: unknown): v is QuestionLevel => (LEVELS as readonly unknown[]).includes(v);
export const isType = (v: unknown): v is QuestionType => (TYPES as readonly unknown[]).includes(v);
export const isCustomId = (id: string): boolean => id.startsWith(CUSTOM_PREFIX);

export type QuestionField = 'id' | 'level' | 'type' | 'stem' | 'options' | 'answer' | 'explanation' | 'subject' | 'reviewed';

/** Lỗi của một câu: mã lỗi (giao diện dịch bằng t(`teacher.err.${code}`, params)) + trường. */
export interface QuestionIssue {
  field: QuestionField;
  code: string;
  params?: Record<string, string | number>;
}

export interface ValidateOptions {
  /** id loài hợp lệ (bỏ trống = không kiểm tra) */
  speciesIds?: ReadonlySet<string>;
  /** câu tự soạn: id phải bắt đầu bằng "c_" */
  custom?: boolean;
  /** cho phép giải thích để trống (câu giáo viên soạn); mặc định bắt buộc */
  allowEmptyExplanation?: boolean;
}

const isStr = (v: unknown): v is string => typeof v === 'string';

/** Kiểm tra một câu theo hợp đồng BankQuestion (src/core/types.ts). Trả về danh sách lỗi (rỗng = hợp lệ). */
export function validateQuestion(input: unknown, opts: ValidateOptions = {}): QuestionIssue[] {
  const out: QuestionIssue[] = [];
  const q = (input ?? {}) as Partial<BankQuestion>;
  const add = (field: QuestionField, code: string, params?: Record<string, string | number>) => out.push(params ? { field, code, params } : { field, code });

  if (!isStr(q.id) || !q.id || charLen(q.id) > QUESTION_ID_MAX || !ID_RE.test(q.id)) add('id', 'id_invalid', { max: QUESTION_ID_MAX });
  else if (opts.custom && !isCustomId(q.id)) add('id', 'id_custom', { prefix: CUSTOM_PREFIX });
  if (!isLevel(q.level)) add('level', 'level_invalid');
  if (!isType(q.type)) add('type', 'type_invalid');

  const hasSpecies = isStr(q.speciesId) && q.speciesId !== '';
  const hasTopic = isStr(q.topic) && q.topic !== '';
  if (hasSpecies === hasTopic) add('subject', 'subject_one');
  else if (hasSpecies && opts.speciesIds && !opts.speciesIds.has(q.speciesId!)) add('subject', 'species_unknown', { id: q.speciesId! });
  else if (hasTopic && (charLen(q.topic!) > QUESTION_ID_MAX || !ID_RE.test(q.topic!))) add('subject', 'topic_invalid', { max: QUESTION_ID_MAX });

  if (!isStr(q.stem) || !q.stem.trim()) add('stem', 'stem_empty');
  else if (charLen(q.stem) > QUESTION_STEM_MAX) add('stem', 'stem_long', { max: QUESTION_STEM_MAX, n: charLen(q.stem) });

  if (!isStr(q.explanation) || (!q.explanation.trim() && !opts.allowEmptyExplanation)) add('explanation', 'explanation_empty');
  else if (charLen(q.explanation) > QUESTION_EXPLANATION_MAX) add('explanation', 'explanation_long', { max: QUESTION_EXPLANATION_MAX, n: charLen(q.explanation) });

  if (typeof q.reviewed !== 'boolean') add('reviewed', 'reviewed_invalid');

  const opts4 = Array.isArray(q.options) ? q.options : null;
  if (q.type === 'mcq4' || q.type === 'true_false_4') {
    if (!opts4 || opts4.length !== OPTION_COUNT || !opts4.every((o) => isStr(o) && o.trim())) add('options', 'options_four', { n: OPTION_COUNT });
    else {
      const long = opts4.findIndex((o) => charLen(o) > QUESTION_OPTION_MAX);
      if (long >= 0) add('options', 'option_long', { max: QUESTION_OPTION_MAX, i: long + 1 });
      if (new Set(opts4.map((o) => o.trim().toLowerCase())).size !== OPTION_COUNT) add('options', 'options_duplicate');
    }
  }
  if (q.type === 'mcq4' && !(typeof q.answer === 'number' && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < OPTION_COUNT)) add('answer', 'answer_mcq');
  if (q.type === 'true_false_4' && !(Array.isArray(q.answer) && q.answer.length === OPTION_COUNT && q.answer.every((x) => typeof x === 'boolean'))) add('answer', 'answer_tf');
  if (q.type === 'short_answer') {
    if (!opts4 || opts4.length !== 0) add('options', 'options_short');
    const a = q.answer;
    if (!Array.isArray(a) || a.length < 1 || a.length > OPTION_COUNT || !a.every((x) => isStr(x) && x.trim())) add('answer', 'answer_short', { n: OPTION_COUNT });
    else {
      const long = (a as string[]).findIndex((x) => charLen(x) > QUESTION_OPTION_MAX);
      if (long >= 0) add('answer', 'answer_long', { max: QUESTION_OPTION_MAX });
    }
  }
  return out;
}

/** Điểm tối đa của một câu (mọi dạng: 1 điểm; true_false_4 chấm từng mệnh đề, tối đa 1). */
export const QUESTION_MAX_POINTS = 1;
