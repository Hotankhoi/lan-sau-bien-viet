/**
 * Chọn bộ 10 câu cố định cho bài kiểm tra trước/sau từ chính các mẫu câu của Chế độ lớp học
 * (makeQuiz trong src/systems/Quiz.ts). Không viết câu hỏi mới: nội dung câu, đáp án, giải thích
 * đều do makeQuiz sinh từ src/themes/bien-viet/species.json. Logic thuần, có seed → chạy lại ra đúng bộ câu cũ
 * (nếu dữ liệu loài không đổi).
 */
import { makeQuiz, type QuizQuestion } from '../../src/systems/Quiz';
import type { Species, RegionId } from '../../src/data/types';
import { hashSeed, mulberry32, shuffle } from '../../src/core/rng';
import type { Question } from '../../src/core/types';
import { THEME_REGION_IDS } from '../../src/theme';

export const BANK_SEED = 20261126;

export type Kind = QuizQuestion['kind'];

/** Số câu mỗi dạng (tổng 10): đủ 7 dạng câu của Chế độ lớp học. */
export const PLAN: Record<Kind, number> = { name: 2, danger: 2, iucn: 2, fact: 1, behavior: 1, habitat: 1, safety: 1 };
export const REGIONS_ALL: RegionId[] = [...THEME_REGION_IDS];
/** Mỗi vùng có ít nhất / nhiều nhất bao nhiêu câu (9 câu gắn loài chia cho 4 vùng). */
export const REGION_MIN = 2;
export const REGION_MAX = 3;

interface Cand {
  kind: Kind;
  sp: Species;
  q: QuizQuestion;
  /** câu "fact": số lựa chọn nhắc tên loài */
  leaks: number;
}

const shortName = (s: Species) => s.nameVi.split(' (')[0].toLowerCase();

/**
 * Các cách gọi loài có thể xuất hiện trong câu "Bạn có biết?": tên rút gọn, tên trong ngoặc ("cá hề", "dugong"),
 * "nhóm" (sứa, rùa, mực, sam… hoặc hai chữ đầu: cá ngựa, hải sâm…), phần sau chữ "cá" ("đuối ó", "napoleon"…).
 */
export function nameHeads(s: Species): string[] {
  const full = s.nameVi.toLowerCase();
  const short = shortName(s);
  const w = short.split(' ');
  const out = [short, ['cá', 'bạch', 'hải', 'sao', 'bò', 'rắn', 'bào', 'trai', 'bọ'].includes(w[0]) ? w.slice(0, 2).join(' ') : w[0]];
  const paren = /\(([^)]+)\)/.exec(full);
  if (paren) out.push(paren[1].trim());
  if (w[0] === 'cá' && w.length >= 2) {
    out.push(w.slice(1).join(' '), w.slice(1, 3).join(' '));
    // từ mượn tiếng nước ngoài trong tên (manta, napoleon, irrawaddy…)
    for (const x of w.slice(1)) if (/^[a-z]{4,}$/.test(x)) out.push(x);
  }
  return [...new Set(out.filter(Boolean))];
}
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = (words: readonly string[]) => new RegExp(`(?<!\\p{L})(${words.map(esc).join('|')})(?!\\p{L})`, 'u');

/**
 * Câu "Điều nào sau đây đúng về X?" (mẫu "fact" của makeQuiz) lấy "Bạn có biết?" của loài khác làm đáp án
 * nhiễu – hầu hết các câu "Bạn có biết?" đều nhắc tên loài của chính nó, nên câu dễ bị đoán qua tên.
 *  - `selfLeak`: đáp án đúng nhắc tên/nhóm của chính X → lộ đáp án, loại bỏ.
 *  - `leaks`: số lựa chọn nhắc tên một loài bất kỳ (càng ít càng tốt; chọn câu ít nhất).
 */
export function factLeak(q: QuizQuestion, all: readonly Species[]): { selfLeak: boolean; leaks: number } {
  const sp = all.find((s) => s.id === q.speciesId);
  const any = wordRe([...new Set(all.flatMap(nameHeads))]);
  const self = sp ? wordRe(nameHeads(sp)) : null;
  const right = q.options[q.correct]?.toLowerCase() ?? '';
  return { selfLeak: !!self && self.test(right), leaks: q.options.filter((o) => any.test(o.toLowerCase())).length };
}

function okFor(kind: Kind, sp: Species): boolean {
  if (kind === 'danger') return sp.danger !== 'an_toan';
  if (kind === 'iucn') return ['VU', 'EN', 'CR'].includes(sp.iucn);
  return true;
}

/** Mọi câu ứng viên: mỗi loài đủ điều kiện × mỗi dạng câu, đều sinh bằng makeQuiz. */
export function candidates(all: readonly Species[], hasArt: (id: string) => boolean, seed = BANK_SEED): { cands: Cand[]; safety: QuizQuestion } {
  const eligible = all.filter((s) => !s.needsVerification);
  const cands: Cand[] = [];
  let safety: QuizQuestion | null = null;
  for (const sp of eligible) {
    const qs = makeQuiz([sp.id], sp.region, 7, mulberry32(hashSeed(seed, sp.id)), hasArt);
    for (const q of qs) {
      if (q.kind === 'safety') {
        safety ??= q;
        continue;
      }
      if (q.speciesId !== sp.id || !okFor(q.kind, sp)) continue;
      if (q.options.length < 3) continue;
      const leak = q.kind === 'fact' ? factLeak(q, all) : { selfLeak: false, leaks: 0 };
      if (leak.selfLeak) continue;
      cands.push({ kind: q.kind, sp, q, leaks: leak.leaks });
    }
  }
  if (!safety) throw new Error('makeQuiz không sinh câu an toàn');
  return { cands, safety };
}

/** Chọn 9 câu gắn loài theo PLAN, mỗi loài một câu, mỗi vùng REGION_MIN…REGION_MAX câu. */
export function selectBank(all: readonly Species[], hasArt: (id: string) => boolean, seed = BANK_SEED): { bank: Question[]; attempt: number } {
  const { cands: raw, safety } = candidates(all, hasArt, seed);
  // câu "fact": chỉ giữ các câu ít lựa chọn nhắc tên loài nhất
  const minLeak = Math.min(...raw.filter((c) => c.kind === 'fact').map((c) => c.leaks));
  const cands = raw.filter((c) => c.kind !== 'fact' || c.leaks === minLeak);
  const kinds = (Object.keys(PLAN) as Kind[]).filter((k) => k !== 'safety');
  // dạng ít ứng viên chọn trước
  kinds.sort((a, b) => cands.filter((c) => c.kind === a).length - cands.filter((c) => c.kind === b).length);
  const slots = kinds.flatMap((k) => Array.from({ length: PLAN[k] }, () => k));
  for (let attempt = 0; attempt < 500; attempt++) {
    const r = mulberry32(hashSeed(seed, 'select', attempt));
    const pool = shuffle(cands, r);
    const picked: Cand[] = [];
    const per: Record<string, number> = {};
    let ok = true;
    for (let si = 0; si < slots.length; si++) {
      const left = slots.length - si - 1;
      const c = pool.find((x) => {
        if (x.kind !== slots[si] || picked.some((p) => p.sp.id === x.sp.id)) return false;
        const n = (per[x.sp.region] ?? 0) + 1;
        if (n > REGION_MAX) return false;
        const deficit = REGIONS_ALL.reduce((s, rg) => s + Math.max(0, REGION_MIN - ((per[rg] ?? 0) + (rg === x.sp.region ? 1 : 0))), 0);
        return deficit <= left;
      });
      if (!c) {
        ok = false;
        break;
      }
      picked.push(c);
      per[c.sp.region] = (per[c.sp.region] ?? 0) + 1;
    }
    if (!ok) continue;
    const order = [...(Object.keys(PLAN) as Kind[])];
    picked.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || REGIONS_ALL.indexOf(a.sp.region) - REGIONS_ALL.indexOf(b.sp.region));
    const bank: Question[] = picked.map((c) => toQuestion(c.q, `pp-${c.kind}-${c.sp.id}`));
    bank.push(toQuestion(safety, 'pp-safety'));
    return { bank, attempt };
  }
  throw new Error('Không chọn được bộ câu thỏa điều kiện');
}

export function toQuestion(q: QuizQuestion, id: string): Question {
  return { id, speciesId: q.speciesId, stem: q.text, options: [...q.options], answer: q.correct, explanation: q.explain, reviewed: false };
}
