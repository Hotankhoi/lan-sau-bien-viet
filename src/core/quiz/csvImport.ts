/**
 * Nhập câu hỏi từ file CSV của giáo viên (mục 6.5). Báo lỗi theo SỐ DÒNG TRONG FILE (dòng giáo viên thấy khi mở bằng
 * Notepad/Excel): dòng tiêu đề là dòng 1, dòng trống vẫn được đếm, ô có xuống dòng trong ngoặc kép chiếm nhiều dòng.
 *
 * File: UTF-8 (có hoặc không BOM), dấu phân cách "," hoặc ";" (Excel tiếng Việt) hoặc Tab – tự nhận ra.
 * Cột (tên cột không phân biệt hoa/thường, có dấu hay không dấu đều được): xem QUESTION_CSV_HEADER và docs/giao-vien/mau-cau-hoi.csv.
 *   dang       mcq4 | true_false_4 | short_answer   (hoặc: trắc nghiệm / đúng sai / trả lời ngắn)
 *   muc_do     nhan_biet | thong_hieu | van_dung     (hoặc: nhận biết / thông hiểu / vận dụng; recall / understand / apply; để trống = nhận biết)
 *   cau_hoi    câu dẫn
 *   A B C D    4 đáp án (mcq4) / 4 mệnh đề (true_false_4) / để trống (short_answer)
 *   dap_an     mcq4: A–D · true_false_4: 4 ý Đ/S theo thứ tự A–D (ví dụ "Đ,S,Đ,S" hoặc "ĐSĐS") · short_answer: các cách viết được chấp nhận, ngăn bằng "|"
 *   giai_thich (không bắt buộc)
 *   ma_loai    (không bắt buộc) id loài trong game, ví dụ ca_ngua_den
 * Câu nhập vào: id "c_…", origin "csv", reviewed: false (giáo viên duyệt trong trang Tạo đề).
 * Bản tiếng Anh: file mẫu dùng tên cột tiếng Anh (QUESTION_CSV_HEADER_EN – đều là bí danh nhận được), mức độ recall/understand/apply,
 * Đúng/Sai viết T/F; báo thiếu cột bằng tên cột tiếng Anh (opts.lang = 'en').
 */
import { detectDelimiter, parseCsvRecords, toCsv } from '../csv';
import { hashSeed } from '../rng';
import { QUIZ_MAX_CUSTOM, type BankQuestion, type QuestionLevel, type QuestionType } from '../types';
import { CUSTOM_PREFIX, OPTION_COUNT, QUESTION_ID_MAX, validateQuestion, type QuestionIssue } from './model';
import { shownAnswers } from './overlay';
import { foldKey } from './text';

/** Thứ tự cột của file mẫu. */
export const QUESTION_CSV_HEADER = ['dang', 'muc_do', 'cau_hoi', 'A', 'B', 'C', 'D', 'dap_an', 'giai_thich', 'ma_loai'] as const;
/** File mẫu của bản tiếng Anh: cùng thứ tự cột, tên cột tiếng Anh (đều nằm trong COL_ALIASES). */
export const QUESTION_CSV_HEADER_EN = ['type', 'level', 'question', 'A', 'B', 'C', 'D', 'answer', 'explanation', 'species_id'] as const;
type Col = 'dang' | 'muc_do' | 'cau_hoi' | 'a' | 'b' | 'c' | 'd' | 'dap_an' | 'giai_thich' | 'ma_loai';
export type CsvLang = 'vi' | 'en';
/** Mức độ trong file tiếng Anh. */
export const LEVEL_EN: Record<QuestionLevel, string> = { nhan_biet: 'recall', thong_hieu: 'understand', van_dung: 'apply' };

const COL_ALIASES: Record<Col, string[]> = {
  dang: ['dang', 'dang_cau', 'loai_cau', 'kieu', 'type'],
  muc_do: ['muc_do', 'muc', 'level'],
  cau_hoi: ['cau_hoi', 'cau_dan', 'noi_dung', 'stem', 'question'],
  a: ['a', 'dap_an_a', 'phuong_an_a', 'menh_de_a', 'y_a'],
  b: ['b', 'dap_an_b', 'phuong_an_b', 'menh_de_b', 'y_b'],
  c: ['c', 'dap_an_c', 'phuong_an_c', 'menh_de_c', 'y_c'],
  d: ['d', 'dap_an_d', 'phuong_an_d', 'menh_de_d', 'y_d'],
  dap_an: ['dap_an', 'dap_an_dung', 'answer', 'key'],
  giai_thich: ['giai_thich', 'explanation', 'loi_giai'],
  ma_loai: ['ma_loai', 'loai', 'species', 'species_id'],
};
const REQUIRED: Col[] = ['dang', 'cau_hoi', 'dap_an'];
const COL_EN: Record<Col, string> = Object.fromEntries(QUESTION_CSV_HEADER.map((c, i) => [c.toLowerCase(), QUESTION_CSV_HEADER_EN[i]])) as Record<Col, string>;

const TYPE_ALIASES: Record<string, QuestionType> = {
  mcq4: 'mcq4',
  mcq: 'mcq4',
  trac_nghiem: 'mcq4',
  tn: 'mcq4',
  nhieu_lua_chon: 'mcq4',
  true_false_4: 'true_false_4',
  true_false: 'true_false_4',
  dung_sai: 'true_false_4',
  ds: 'true_false_4',
  short_answer: 'short_answer',
  short: 'short_answer',
  multiple_choice: 'mcq4',
  tra_loi_ngan: 'short_answer',
  tln: 'short_answer',
};
const LEVEL_ALIASES: Record<string, QuestionLevel> = {
  nhan_biet: 'nhan_biet',
  nb: 'nhan_biet',
  biet: 'nhan_biet',
  thong_hieu: 'thong_hieu',
  th: 'thong_hieu',
  hieu: 'thong_hieu',
  van_dung: 'van_dung',
  vd: 'van_dung',
  // tiếng Anh
  recall: 'nhan_biet',
  remember: 'nhan_biet',
  knowledge: 'nhan_biet',
  understand: 'thong_hieu',
  understanding: 'thong_hieu',
  comprehension: 'thong_hieu',
  apply: 'van_dung',
  application: 'van_dung',
};
const TRUE_TOKENS = new Set(['d', 'dung', 't', 'true', '1', 'yes', 'co']);
const FALSE_TOKENS = new Set(['s', 'sai', 'f', 'false', '0', 'no', 'khong']);

/** Lỗi nhập: số dòng trong file + mã lỗi (giao diện: t(`teacher.csvErr.${code}`, params)). */
export interface CsvImportError {
  line: number;
  code: string;
  params?: Record<string, string | number>;
}

export interface CsvImportResult {
  questions: BankQuestion[];
  errors: CsvImportError[];
  /** số dòng dữ liệu (không tính tiêu đề, dòng trống) */
  rows: number;
}

export interface CsvImportOptions {
  /** id loài hợp lệ cho cột ma_loai */
  speciesIds?: ReadonlySet<string>;
  /** id đã có trong đề (tránh trùng) */
  existingIds?: ReadonlySet<string>;
  /** còn được thêm tối đa bao nhiêu câu (mặc định QUIZ_MAX_CUSTOM) */
  room?: number;
  /** ngôn ngữ giao diện – 'en': báo thiếu cột bằng tên cột tiếng Anh */
  lang?: CsvLang;
}

/** Topic của câu giáo viên soạn không gắn loài. */
export const TEACHER_TOPIC = 'giao_vien';

/** "Đ,S,Đ,S" / "ĐSĐS" / "1 0 1 0" / "Đúng;Sai;…" → [true,false,true,false]; sai định dạng → null. */
export function parseTfAnswer(raw: string): boolean[] | null {
  const s = raw.trim();
  if (!s) return null;
  let parts = s.split(/[\s,;/|\-–]+/).filter(Boolean);
  if (parts.length === 1 && [...parts[0]].length === OPTION_COUNT) parts = [...parts[0]];
  if (parts.length !== OPTION_COUNT) return null;
  const out: boolean[] = [];
  for (const p of parts) {
    const k = foldKey(p);
    if (TRUE_TOKENS.has(k)) out.push(true);
    else if (FALSE_TOKENS.has(k)) out.push(false);
    else return null;
  }
  return out;
}

/** "B" → 1 */
export function parseMcqAnswer(raw: string): number | null {
  const k = foldKey(raw);
  const i = ['a', 'b', 'c', 'd'].indexOf(k);
  return i >= 0 ? i : null;
}

export const parseShortAnswers = (raw: string): string[] =>
  raw
    .split('|')
    .map((x) => x.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

/** Id ổn định cho câu nhập từ file (cùng nội dung → cùng id), luôn bắt đầu "c_" và không trùng `taken`. */
export function csvQuestionId(content: string, taken: ReadonlySet<string>): string {
  const base = `${CUSTOM_PREFIX}csv_${hashSeed('csvq', content).toString(36)}`;
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}_${i}`;
  return id.slice(0, QUESTION_ID_MAX);
}

/** Lỗi kiểm tra câu → lỗi nhập CSV (đổi tên trường sang tên cột). */
function issueToError(line: number, is: QuestionIssue): CsvImportError {
  return is.params ? { line, code: is.code, params: is.params } : { line, code: is.code };
}

export function importQuestionsCsv(text: string, opts: CsvImportOptions = {}): CsvImportResult {
  const errors: CsvImportError[] = [];
  const questions: BankQuestion[] = [];
  const room = Math.max(0, Math.min(QUIZ_MAX_CUSTOM, opts.room ?? QUIZ_MAX_CUSTOM));
  if (text.includes('�')) errors.push({ line: 1, code: 'encoding' });
  const records = parseCsvRecords(text, detectDelimiter(text)).filter((r) => r.unterminated || r.cells.some((c) => c.trim() !== ''));
  if (!records.length) return { questions, errors: [...errors, { line: 1, code: 'empty_file' }], rows: 0 };

  const header = records[0];
  const colIndex = new Map<Col, number>();
  header.cells.forEach((c, i) => {
    const k = foldKey(c);
    for (const [col, aliases] of Object.entries(COL_ALIASES) as [Col, string[]][]) if (aliases.includes(k) && !colIndex.has(col)) colIndex.set(col, i);
  });
  const missing = REQUIRED.filter((c) => !colIndex.has(c));
  if (missing.length) {
    errors.push({ line: header.line, code: 'header_missing', params: { cols: missing.map((c) => (opts.lang === 'en' ? COL_EN[c] : c)).join(', ') } });
    return { questions, errors, rows: Math.max(0, records.length - 1) };
  }

  const taken = new Set(opts.existingIds ?? []);
  const get = (cells: string[], col: Col) => {
    const i = colIndex.get(col);
    return i === undefined ? '' : (cells[i] ?? '').trim();
  };
  const data = records.slice(1);
  for (const rec of data) {
    const line = rec.line;
    if (rec.unterminated) {
      errors.push({ line, code: 'unterminated' });
      continue;
    }
    const before = errors.length;
    const typeRaw = get(rec.cells, 'dang');
    const type = TYPE_ALIASES[foldKey(typeRaw)];
    if (!type) errors.push({ line, code: 'type_invalid', params: { value: typeRaw } });
    const levelRaw = get(rec.cells, 'muc_do');
    const level: QuestionLevel | undefined = levelRaw ? LEVEL_ALIASES[foldKey(levelRaw)] : 'nhan_biet';
    if (!level) errors.push({ line, code: 'level_invalid', params: { value: levelRaw } });
    const stem = get(rec.cells, 'cau_hoi').replace(/\s+/g, ' ');
    const opts4 = (['a', 'b', 'c', 'd'] as const).map((c) => get(rec.cells, c).replace(/\s+/g, ' '));
    const ansRaw = get(rec.cells, 'dap_an');
    const speciesId = get(rec.cells, 'ma_loai');
    if (speciesId && opts.speciesIds && !opts.speciesIds.has(speciesId)) errors.push({ line, code: 'species_unknown', params: { id: speciesId } });
    if (!type) continue;

    let answer: BankQuestion['answer'] | null = null;
    let options: string[] = [];
    if (type === 'mcq4' || type === 'true_false_4') {
      options = opts4;
      const empty = opts4.map((o, i) => (o ? -1 : i)).filter((i) => i >= 0);
      if (empty.length) errors.push({ line, code: 'option_missing', params: { cols: empty.map((i) => 'ABCD'[i]).join(', ') } });
      answer = type === 'mcq4' ? parseMcqAnswer(ansRaw) : parseTfAnswer(ansRaw);
      if (answer === null) errors.push({ line, code: type === 'mcq4' ? 'answer_mcq' : 'answer_tf', params: { value: ansRaw } });
    } else {
      const alts = parseShortAnswers(ansRaw);
      if (alts.length < 1 || alts.length > OPTION_COUNT) errors.push({ line, code: 'answer_short', params: { n: OPTION_COUNT } });
      else answer = alts;
    }
    if (errors.length > before) continue;

    const content = [type, level, stem, ...options, JSON.stringify(answer), speciesId].join('␟');
    const q: BankQuestion = {
      id: csvQuestionId(content, taken),
      ...(speciesId ? { speciesId } : { topic: TEACHER_TOPIC }),
      level: level!,
      type,
      stem,
      options,
      answer: answer!,
      explanation: get(rec.cells, 'giai_thich').replace(/\s+/g, ' '),
      reviewed: false,
      origin: 'csv',
    };
    const issues = validateQuestion(q, { speciesIds: opts.speciesIds, custom: true, allowEmptyExplanation: true }).filter((is) => is.code !== 'species_unknown');
    if (issues.length) {
      for (const is of issues) errors.push(issueToError(line, is));
      continue;
    }
    if (questions.length >= room) {
      errors.push({ line, code: 'too_many', params: { max: room } });
      continue;
    }
    taken.add(q.id);
    questions.push(q);
  }
  return { questions, errors, rows: data.length };
}

/** Câu → một dòng CSV theo QUESTION_CSV_HEADER (dùng cho file mẫu). Tiếng Anh: mức độ recall/understand/apply, Đúng/Sai là T/F, đáp án ngắn đã dịch. */
export function questionToCsvRow(q: BankQuestion, lang: CsvLang = 'vi'): string[] {
  const typeName = q.type;
  const opts = q.type === 'short_answer' ? ['', '', '', ''] : q.options.slice(0, OPTION_COUNT);
  const [T, F] = lang === 'en' ? ['T', 'F'] : ['Đ', 'S'];
  let ans = '';
  if (q.type === 'mcq4') ans = 'ABCD'[q.answer as number] ?? '';
  else if (q.type === 'true_false_4') ans = (q.answer as boolean[]).map((x) => (x ? T : F)).join(',');
  else ans = shownAnswers(q).join(' | ');
  return [typeName, lang === 'en' ? LEVEL_EN[q.level] : q.level, q.stem, ...opts, ans, q.explanation, q.speciesId ?? ''];
}

/**
 * Câu của file mẫu (docs/giao-vien/mau-cau-hoi.csv và nút "Tải file mẫu" ở trang Tạo đề): lấy nguyên từ ngân hàng sinh
 * tự động, đủ 3 dạng × 3 mức độ.
 */
export const SAMPLE_QUESTION_IDS = ['q_look_ca_khoang_co', 'q_sci_ca_ngua_den', 'q_role_ca_ngua_den', 'q_tf_rua_xanh', 'q_ecosum_co_bien', 'q_help_bot_bien', 'q_tf_an_toan_1', 'q_sos_115'] as const;

/** Nội dung file mẫu (UTF-8 có BOM, CRLF – mở được bằng Excel). Câu không còn trong ngân hàng thì bỏ qua. */
export function sampleQuestionsCsv(bank: readonly BankQuestion[], lang: CsvLang = 'vi'): string {
  const byId = new Map(bank.map((q) => [q.id, q]));
  const rows = SAMPLE_QUESTION_IDS.flatMap((id) => {
    const q = byId.get(id);
    return q ? [questionToCsvRow(q, lang)] : [];
  });
  return toCsv([[...(lang === 'en' ? QUESTION_CSV_HEADER_EN : QUESTION_CSV_HEADER)], ...rows]);
}

/** Tên file mẫu theo ngôn ngữ. */
export const sampleCsvFileName = (lang: CsvLang = 'vi') => (lang === 'en' ? 'question-template.csv' : 'mau-cau-hoi.csv');
