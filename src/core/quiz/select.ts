/**
 * Chọn câu từ ngân hàng theo bộ lọc của giáo viên (mục 6.5): vùng (vùng của speciesId), mức độ, dạng, số câu.
 *  - Câu chung (topic, không gắn loài) không thuộc vùng nào: chỉ được chọn khi KHÔNG lọc theo vùng
 *    (trừ topic "vung_<vùng>" – câu về nhiều loài của cùng một vùng).
 *  - Chọn đa dạng: ưu tiên loài chưa có trong đề, rồi dạng/mức độ đang ít câu (để đề không toàn một kiểu).
 * Hàm thuần: nhận hàm tra vùng của loài và hàm ngẫu nhiên.
 */
import { shuffle } from '../rng';
import { THEME_REGION_IDS } from '../../theme';
import { QUIZ_MAX_QUESTIONS, type BankQuestion, type QuestionLevel, type QuestionType, type RegionId } from '../types';

export interface BankFilter {
  regions?: readonly RegionId[];
  levels?: readonly QuestionLevel[];
  types?: readonly QuestionType[];
  count?: number;
}

export type RegionOf = (speciesId: string) => RegionId | undefined;

export const clampCount = (n: unknown): number => {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) ? Math.max(1, Math.min(QUIZ_MAX_QUESTIONS, Math.round(v))) : 1;
};

/** vùng của chủ đề đang dùng (theme.json) */
const REGION_IDS: readonly RegionId[] = THEME_REGION_IDS;
/** Câu chung về nhiều loài của MỘT vùng dùng topic "vung_<mã vùng>" (ví dụ "vung_mien_trung") để lọc vùng vẫn chọn được. */
export const REGION_TOPIC_PREFIX = 'vung_';

/** Vùng của câu (null = câu chung / loài không rõ vùng). */
export function questionRegion(q: BankQuestion, regionOf: RegionOf): RegionId | null {
  if (q.speciesId) return regionOf(q.speciesId) ?? null;
  if (q.topic?.startsWith(REGION_TOPIC_PREFIX)) {
    const r = q.topic.slice(REGION_TOPIC_PREFIX.length) as RegionId;
    return REGION_IDS.includes(r) ? r : null;
  }
  return null;
}

export function matchesFilter(q: BankQuestion, f: BankFilter, regionOf: RegionOf): boolean {
  if (f.levels?.length && !f.levels.includes(q.level)) return false;
  if (f.types?.length && !f.types.includes(q.type)) return false;
  if (f.regions?.length) {
    const r = questionRegion(q, regionOf);
    if (!r || !f.regions.includes(r)) return false;
  }
  return true;
}

export function filterBank(bank: readonly BankQuestion[], f: BankFilter, regionOf: RegionOf): BankQuestion[] {
  return bank.filter((q) => matchesFilter(q, f, regionOf));
}

/** Một bước chọn: câu ít "trùng" nhất với các câu đã chọn (loài > dạng > mức độ), hòa thì theo thứ tự đã xáo. */
function pickOne(pool: readonly BankQuestion[], chosen: readonly BankQuestion[]): BankQuestion | undefined {
  const sp = new Map<string, number>();
  const ty = new Map<string, number>();
  const lv = new Map<string, number>();
  for (const c of chosen) {
    const key = c.speciesId ?? `topic:${c.topic}`;
    sp.set(key, (sp.get(key) ?? 0) + 1);
    ty.set(c.type, (ty.get(c.type) ?? 0) + 1);
    lv.set(c.level, (lv.get(c.level) ?? 0) + 1);
  }
  let best: BankQuestion | undefined;
  let bestCost = Infinity;
  for (const q of pool) {
    const cost = (sp.get(q.speciesId ?? `topic:${q.topic}`) ?? 0) * 100 + (ty.get(q.type) ?? 0) * 3 + (lv.get(q.level) ?? 0);
    if (cost < bestCost) {
      best = q;
      bestCost = cost;
    }
  }
  return best;
}

/** Chọn tối đa `count` câu khớp bộ lọc (không lặp, bỏ các id trong `exclude`). */
export function pickQuestions(bank: readonly BankQuestion[], f: BankFilter, regionOf: RegionOf, rand: () => number, exclude: ReadonlySet<string> = new Set()): BankQuestion[] {
  const count = clampCount(f.count ?? 10);
  const pool = shuffle(
    filterBank(bank, f, regionOf).filter((q) => !exclude.has(q.id)),
    rand,
  );
  const out: BankQuestion[] = [];
  while (out.length < count && pool.length) {
    const q = pickOne(pool, out)!;
    out.push(q);
    pool.splice(pool.indexOf(q), 1);
  }
  return out;
}

/** Đổi câu ở vị trí `index` bằng một câu khác khớp bộ lọc, chưa có trong đề; null = hết câu để đổi. */
export function replaceQuestion(current: readonly BankQuestion[], index: number, bank: readonly BankQuestion[], f: BankFilter, regionOf: RegionOf, rand: () => number): BankQuestion | null {
  const used = new Set(current.map((q) => q.id));
  const others = current.filter((_, i) => i !== index);
  const pool = shuffle(
    filterBank(bank, f, regionOf).filter((q) => !used.has(q.id)),
    rand,
  );
  return pickOne(pool, others) ?? null;
}

/** Câu của một đề theo thứ tự lưu: questionIds (tra trong ngân hàng, id không còn thì bỏ qua) rồi tới câu tự soạn. */
export function resolveQuiz(quiz: { questionIds: readonly string[]; customQuestions: readonly BankQuestion[] }, bankById: ReadonlyMap<string, BankQuestion>): BankQuestion[] {
  const out: BankQuestion[] = [];
  const seen = new Set<string>();
  for (const id of quiz.questionIds) {
    const q = bankById.get(id);
    if (q && !seen.has(id)) {
      out.push(q);
      seen.add(id);
    }
  }
  for (const q of quiz.customQuestions) {
    if (!seen.has(q.id)) {
      out.push(q);
      seen.add(q.id);
    }
  }
  return out;
}
