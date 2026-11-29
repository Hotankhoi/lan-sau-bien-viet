/**
 * Sinh ngân hàng câu hỏi (mục 6.5) từ dữ liệu CÓ SẴN trong repo – luồng H. Logic thuần, có seed → chạy lại ra đúng bộ câu cũ.
 *
 * Nguyên tắc (docs/HOP_DONG_GD2.md mục 5 "H", docs/HOP_DONG_LUONG.md nguyên tắc 2):
 *  - KHÔNG viết kiến thức mới: mọi đáp án đúng, mệnh đề, giải thích là trích nguyên văn (hoặc cắt theo câu) từ
 *    src/themes/bien-viet/species.json, ecosystems.json, các bảng IUCN_INFO / DANGER_INFO trong src/data/types.ts, chữ an toàn có sẵn
 *    trong src/systems/Quiz.ts và src/data/i18n/vi/controls.json. Phần do script viết chỉ là câu dẫn (khung câu hỏi) và vài
 *    đáp án nhiễu là hành vi sai rõ ràng (BUY_WRONG) – liệt kê trong docs/luong/CAN_XAC_MINH_H.md.
 *  - KHÔNG dùng loài needsVerification, KHÔNG dùng trường chưa xác minh: redBookVN (giá trị "dự kiến"), activeTime (chưa có).
 *  - Mọi câu reviewed: false, origin: "auto". Id ổn định: q_<mẫu>_<loài|chủ đề>.
 *  - Đáp án nhiễu lấy từ loài KHÁC NHÓM (không cùng "cá mập", "rùa", "mực"…) và (với câu vai trò / tình huống) không nhắc tới
 *    cùng từ khóa → tránh đáp án nhiễu hóa ra cũng đúng.
 */
import { CONSERVATION_FALLBACK, DANGER_INFO, IUCN_INFO, type Danger, type Ecosystem, type Iucn, type RegionId, type Species } from '../../src/data/types';
import { hashSeed, mulberry32, shuffle } from '../../src/core/rng';
import { QUESTION_EXPLANATION_MAX, QUESTION_OPTION_MAX, QUESTION_STEM_MAX, type BankQuestion, type QuestionLevel, type QuestionType } from '../../src/core/types';
import { nameHeads } from '../prepost/select';
import { THEME_REGION_IDS } from '../../src/theme';

export const BANK_SEED = 20261127;
const REGIONS: RegionId[] = [...THEME_REGION_IDS];
const THREATENED: Iucn[] = ['VU', 'EN', 'CR'];
const IUCN_LEVELS: Iucn[] = ['LC', 'NT', 'VU', 'EN', 'CR'];
const DANGERS: Danger[] = ['an_toan', 'can_than', 'nguy_hiem', 'cuc_ky_nguy_hiem'];

// ---------------------------------------------------------------------------
// Chữ có sẵn trong repo (test kiểm tra từng chuỗi còn nằm nguyên văn trong file nguồn)
// ---------------------------------------------------------------------------

/** src/systems/Quiz.ts – đáp án đúng và 3 đáp án sai của câu "an toàn" */
export const SAFETY_RIGHT = 'Lên bờ ngay, báo người lớn và gọi cấp cứu 115';
export const SAFETY_WRONG = ['Tiếp tục bơi cho quen rồi sẽ hết đau', 'Tự nặn vết thương rồi giấu không cho ai biết', 'Bắt con vật đó mang về để mọi người xem'];
/** src/data/i18n/vi/controls.json → touch.realLife */
export const REAL_LIFE = 'Ngoài đời thật: tuyệt đối không chạm vào. Nếu bị chích/đốt, lên bờ ngay, báo người lớn và gọi cấp cứu 115.';
/** CONSERVATION_FALLBACK (src/data/types.ts), câu thứ hai, viết hoa chữ đầu. */
export const BUY_RIGHT = 'Nói không với sản phẩm từ loài này và bảo vệ nơi sống của chúng';
/** Đáp án nhiễu do script viết: hành vi sai rõ ràng (không phải kiến thức khoa học). */
export const BUY_WRONG = ['Mua về làm quà vì đây là đồ hiếm', 'Mua một ít thôi thì không ảnh hưởng gì', 'Mua giúp để người bán có thêm thu nhập'];

/** Nguồn của mệnh đề hành vi (câu Đúng/Sai tình huống an toàn). */
export interface SourceQuote {
  /** id loài, hoặc 'controls' (src/data/i18n/vi/controls.json), 'quiz' (src/systems/Quiz.ts) */
  from: string;
  /** trích nguyên văn trong nguồn */
  quote: string;
}

/** Mệnh đề hành vi khi đi biển/lặn: mỗi mệnh đề dựa trên một câu có sẵn. */
export const BEHAVIORS: { id: string; text: string; ok: boolean; src: SourceQuote }[] = [
  { id: 'slow', text: 'Bơi chậm khi lại gần sinh vật biển.', ok: true, src: { from: 'controls', quote: 'Bơi CHẬM khi lại gần sinh vật' } },
  { id: 'coral', text: 'Không va vào san hô vì nhiều rạn cần hàng chục năm mới phục hồi.', ok: true, src: { from: 'controls', quote: 'Đừng va vào san hô – nhiều rạn cần hàng chục năm mới phục hồi.' } },
  { id: 'shoes', text: 'Mang giày khi đi trên rạn.', ok: true, src: { from: 'ca_mat_quy', quote: 'Luôn mang giày khi đi trên rạn.' } },
  { id: 'shark', text: 'Gặp cá mập vây đen thì giữ khoảng cách, không cho ăn.', ok: true, src: { from: 'ca_map_vay_den', quote: 'giữ khoảng cách, không cho ăn' } },
  { id: 'sos', text: 'Bị sinh vật biển chích hoặc đốt thì lên bờ ngay, báo người lớn và gọi cấp cứu 115.', ok: true, src: { from: 'controls', quote: 'lên bờ ngay, báo người lớn và gọi cấp cứu 115' } },
  { id: 'starfish', text: 'Nhấc sao biển lên khỏi nước để chụp ảnh cho đẹp.', ok: false, src: { from: 'sao_bien_goi', quote: 'Hãy ngắm, đừng nhấc lên!' } },
  { id: 'cone', text: 'Nhặt vỏ ốc hình nón còn sống về làm kỷ niệm.', ok: false, src: { from: 'oc_coi_dia_ly', quote: 'Không bao giờ nhặt vỏ ốc hình nón còn sống.' } },
  { id: 'touch', text: 'Chạm thử vào sinh vật biển có màu sặc sỡ để xem nó có độc không.', ok: false, src: { from: 'controls', quote: 'tuyệt đối không chạm vào' } },
  { id: 'hide', text: 'Bị chích thì tự nặn vết thương rồi giấu không cho ai biết.', ok: false, src: { from: 'quiz', quote: 'Tự nặn vết thương rồi giấu không cho ai biết' } },
  { id: 'turtle', text: 'Mua đồ mỹ nghệ làm từ mai rùa đồi mồi về làm quà.', ok: false, src: { from: 'rua_doi_moi', quote: 'Mua bán sản phẩm từ đồi mồi là vi phạm pháp luật.' } },
];
/** 3 câu Đúng/Sai tình huống: mỗi câu 4 mệnh đề (id trong BEHAVIORS). */
export const BEHAVIOR_SETS: string[][] = [
  ['slow', 'starfish', 'shoes', 'cone'],
  ['coral', 'touch', 'shark', 'hide'],
  ['sos', 'turtle', 'starfish', 'slow'],
];

/**
 * Câu tình huống "loài nào giúp…" (vận dụng): mỗi vấn đề dựa trên một câu trích nguyên văn trong dữ liệu của loài đúng.
 * Đáp án nhiễu: loài khác nhóm mà dữ liệu (mô tả, vai trò, "Bạn có biết?", lời nhắc nguy hiểm, bảo tồn) KHÔNG khớp `exclude`.
 */
export interface HelpProblem {
  id: string;
  stem: string;
  /** câu hỏi ngắn cho dạng trả lời ngắn */
  shortStem: string;
  right: { speciesId: string; quote: string }[];
  exclude: RegExp;
}
export const HELP_PROBLEMS: HelpProblem[] = [
  {
    id: 'tao',
    stem: 'Tình huống: Ở một rạn san hô, tảo mọc dày đang phủ kín san hô. Theo Sổ tay, loài nào sau đây giúp san hô không bị tảo phủ kín?',
    shortStem: 'Tình huống: Ở một rạn san hô, tảo mọc dày đang phủ kín san hô. Theo Sổ tay, hãy ghi tên một loài giúp san hô không bị tảo phủ kín.',
    right: [
      { speciesId: 'ca_vet_dau_gu', quote: 'giúp san hô sống không bị tảo phủ kín' },
      { speciesId: 'ca_dia', quote: 'Nhờ ăn rong tảo, cá dìa giúp san hô không bị tảo phủ kín.' },
    ],
    exclude: /tảo|rong/i,
  },
  {
    id: 'bot_bien',
    stem: 'Tình huống: Ở một rạn san hô, bọt biển mọc lan rộng, chiếm chỗ sống của san hô. Theo Sổ tay, bảo vệ loài nào sau đây giúp san hô có chỗ phát triển?',
    shortStem: 'Tình huống: Ở một rạn san hô, bọt biển mọc lan rộng, chiếm chỗ sống của san hô. Theo Sổ tay, loài nào ăn bọt biển, giúp san hô có chỗ phát triển?',
    right: [{ speciesId: 'rua_doi_moi', quote: 'Ăn bọt biển, loài cạnh tranh chỗ sống với san hô.' }],
    exclude: /bọt biển/i,
  },
  {
    id: 'sao_bien_gai',
    stem: 'Tình huống: Sao biển gai bùng phát và đang ăn trụi san hô ở một rạn. Theo Sổ tay, loài nào sau đây là một trong số ít loài ăn sao biển gai?',
    shortStem: 'Tình huống: Sao biển gai bùng phát và đang ăn trụi san hô ở một rạn. Theo Sổ tay, loài cá nào là một trong số ít loài ăn sao biển gai?',
    right: [{ speciesId: 'ca_napoleon', quote: 'Một trong số ít loài ăn sao biển gai và cá nóc độc, giúp bảo vệ san hô khỏi bị ăn trụi.' }],
    exclude: /sao biển gai|san hô khỏi bị ăn/i,
  },
  {
    id: 'loc_cat',
    stem: 'Tình huống: Đáy cát ở một vùng biển nông tích nhiều chất hữu cơ. Theo Sổ tay, loài nào sau đây được ví như "máy lọc cát", nuốt cát rồi thải ra cát sạch?',
    shortStem: 'Tình huống: Đáy cát ở một vùng biển nông tích nhiều chất hữu cơ. Theo Sổ tay, loài nào được ví như "máy lọc cát" của đại dương?',
    right: [{ speciesId: 'hai_sam_den', quote: "Là 'máy lọc cát': nuốt cát, tiêu hóa chất hữu cơ rồi thải ra cát sạch" }],
    exclude: /hữu cơ|lọc|sạch|vụn/i,
  },
  {
    id: 'cat_co',
    stem: 'Tình huống: Một thảm cỏ biển cần được giữ cho mọc khỏe. Theo Sổ tay, loài nào sau đây gặm cỏ biển như "người cắt cỏ", giúp thảm cỏ mọc khỏe?',
    shortStem: 'Tình huống: Một thảm cỏ biển cần được giữ cho mọc khỏe. Theo Sổ tay, loài rùa biển nào gặm cỏ biển như "người cắt cỏ"?',
    right: [{ speciesId: 'rua_xanh', quote: "Gặm cỏ biển như 'người cắt cỏ', giúp thảm cỏ mọc khỏe và không bị thối rữa." }],
    exclude: /cỏ biển|cắt cỏ|làm vườn|gặm/i,
  },
  {
    id: 'lam_vuon_co',
    stem: 'Tình huống: Ở một vùng biển, cỏ non trên thảm cỏ biển mọc kém. Theo Sổ tay, loài thú biển nào sau đây vừa gặm vừa xới đáy, kích thích cỏ non mọc lên?',
    shortStem: 'Tình huống: Ở một vùng biển, cỏ non trên thảm cỏ biển mọc kém. Theo Sổ tay, loài thú biển ăn cỏ nào vừa gặm vừa xới đáy, kích thích cỏ non mọc lên?',
    right: [{ speciesId: 'bo_bien', quote: "Là 'người làm vườn' của thảm cỏ biển: vừa gặm vừa xới đáy, kích thích cỏ non mọc lên." }],
    exclude: /cỏ biển|cắt cỏ|làm vườn|gặm|xới/i,
  },
  {
    id: 'chi_thi_co',
    stem: 'Tình huống: Nhóm em muốn biết một thảm cỏ biển còn khỏe hay không. Theo Sổ tay, nơi nào còn loài nào sau đây thì thảm cỏ biển ở đó còn khỏe?',
    shortStem: 'Tình huống: Nhóm em muốn biết một thảm cỏ biển còn khỏe hay không. Theo Sổ tay, "loài chỉ thị" nào cho biết thảm cỏ biển còn khỏe?',
    right: [{ speciesId: 'ca_ngua_den', quote: "Cá ngựa còn là 'loài chỉ thị': nơi nào còn cá ngựa thì thảm cỏ biển ở đó còn khỏe." }],
    exclude: /chỉ thị|dấu hiệu|còn khỏe|cỏ biển/i,
  },
  {
    id: 'chi_thi_ran',
    stem: 'Tình huống: Nhóm em khảo sát một rạn san hô. Theo Sổ tay, thấy nhiều loài nào sau đây nghĩa là san hô ở đó còn khỏe?',
    shortStem: 'Tình huống: Nhóm em khảo sát một rạn san hô. Theo Sổ tay, thấy nhiều loài cá nào nghĩa là san hô ở đó còn khỏe?',
    right: [{ speciesId: 'ca_buom_chi', quote: "Là 'loài chỉ thị' của rạn: nhiều cá bướm nghĩa là san hô còn khỏe." }],
    exclude: /chỉ thị|dấu hiệu|còn khỏe/i,
  },
  {
    id: 'giau_dinh_duong',
    stem: 'Tình huống: Thợ lặn muốn tìm vùng biển giàu dinh dưỡng. Theo Sổ tay, gặp loài nào sau đây là dấu hiệu của vùng biển giàu dinh dưỡng?',
    shortStem: 'Tình huống: Thợ lặn muốn tìm vùng biển giàu dinh dưỡng. Theo Sổ tay, loài đuối nào là dấu hiệu của vùng biển giàu dinh dưỡng?',
    right: [{ speciesId: 'duoi_manta', quote: 'Manta là dấu hiệu của vùng biển giàu dinh dưỡng.' }],
    exclude: /dấu hiệu|chỉ thị|dinh dưỡng|phù du|nhiều cá|sạch/i,
  },
  {
    id: 'nuoc_sach',
    stem: 'Tình huống: Người dân ở một cửa sông muốn biết nước nơi đây còn sạch không. Theo Sổ tay, loài nào sau đây chỉ sống được ở nơi nước còn sạch và nhiều cá?',
    shortStem: 'Tình huống: Người dân ở một cửa sông muốn biết nước nơi đây còn sạch không. Theo Sổ tay, loài cá heo nào chỉ sống được ở nơi nước còn sạch và nhiều cá?',
    right: [{ speciesId: 'ca_heo_irrawaddy', quote: 'Chúng chỉ sống được ở nơi nước còn sạch và nhiều cá.' }],
    exclude: /sạch|chỉ thị|dấu hiệu|cửa sông|nước lợ/i,
  },
];

/** Từ khóa "vai trò" – câu "Vai trò nào…" chỉ lấy đáp án nhiễu không chung từ khóa nào với đáp án đúng. */
const ROLE_KEYS = ['phù du', 'tảo', 'rong', 'cỏ biển', 'san hô', 'bọt biển', 'sò ốc', 'hữu cơ', 'cát', 'săn', 'cá nhỏ', 'tôm', 'giáp xác', 'mắt xích', 'cộng sinh', 'sạch', 'mồi', 'đáy', 'lọc', 'đầu bảng', 'cân bằng'];

// ---------------------------------------------------------------------------
// tiện ích chữ
// ---------------------------------------------------------------------------

const len = (s: string) => [...s].length;
/** Tách câu (dấu . ! ? rồi khoảng trắng + chữ hoa / hết chuỗi); "…" không tách. */
export function sentences(text: string): string[] {
  return text
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-ZÀ-Ỹ"'“])/u)
    .map((s) => s.trim())
    .filter(Boolean);
}
/** Lấy các câu đầu sao cho ≤ max ký tự (không cắt giữa câu). Câu đầu đã dài hơn max → null. */
export function fit(text: string, max: number): string | null {
  const t = text.replace(/\s+/g, ' ').trim();
  if (len(t) <= max) return t;
  let out = '';
  for (const s of sentences(t)) {
    const next = out ? `${out} ${s}` : s;
    if (len(next) > max) break;
    out = next;
  }
  return out || null;
}
const lc = (s: string) => s.toLocaleLowerCase('vi');
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Nhóm loài: "cá mập", "rùa", "mực", "sao biển"… (hai loài cùng nhóm không làm đáp án nhiễu cho nhau). */
export function groupOf(s: Species): string {
  const w = lc(s.nameVi.split(' (')[0]).split(' ');
  return ['cá', 'sao', 'hải', 'rắn', 'bào', 'bò'].includes(w[0]) ? w.slice(0, 2).join(' ') : w[0];
}
/** Các cách gọi loài đủ rõ để biết một câu đang nói về loài đó. */
export function mentionHeads(s: Species): string[] {
  return nameHeads(s).filter((h) => h.includes(' ') || /^[a-z]{4,}$/.test(h) || ['rùa', 'mực', 'sứa', 'ốc', 'sam'].includes(h));
}
const headRe = new Map<string, RegExp | null>();
export function mentions(text: string, s: Species): boolean {
  if (!headRe.has(s.id)) {
    const heads = mentionHeads(s);
    headRe.set(s.id, heads.length ? new RegExp(`(?<!\\p{L})(${heads.map(esc).join('|')})(?!\\p{L})`, 'u') : null);
  }
  const re = headRe.get(s.id);
  return !!re && re.test(lc(text));
}
const anyCache = new Map<string, boolean>();
const mentionsAny = (text: string, all: readonly Species[]) => {
  const k = `${all.length}␟${text}`;
  if (!anyCache.has(k))
    anyCache.set(
      k,
      all.some((s) => mentions(text, s)),
    );
  return anyCache.get(k)!;
};

/** Tên tiếng Việt + các cách viết được chấp nhận ("Cá khoang cổ (cá hề)" → đủ, không ngoặc, trong ngoặc). */
export function nameAnswers(s: Species): string[] {
  const full = s.nameVi.trim();
  const out = [full];
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(full);
  if (m) out.push(m[1].trim(), m[2].trim());
  return [...new Set(out)].slice(0, 4);
}
const shortName = (s: Species) => s.nameVi.split(' (')[0];
const details = (s: Species) => [s.description, s.ecoRole, s.funFact, s.dangerNote ?? '', s.conservation ?? ''].join(' ');
const isBinomial = (sci: string) => /^[A-Z][a-z]+ [a-z]+$/.test(sci.trim());
const iucnName = (c: Iucn) => IUCN_INFO[c].name;
/** "Sẽ nguy cấp (VU)" → "Sẽ nguy cấp" */
const iucnPlain = (c: Iucn) => IUCN_INFO[c].name.replace(/\s*\([A-Z]{2}\)\s*$/, '');

// ---------------------------------------------------------------------------
// dựng câu
// ---------------------------------------------------------------------------

interface Ctx {
  all: Species[];
  byId: Map<string, Species>;
  ecos: Ecosystem[];
  rand: (id: string) => () => number;
}

function mcq(id: string, subject: { speciesId?: string; topic?: string }, level: QuestionLevel, stem: string, right: string, wrong: string[], explanation: string, r: () => number): BankQuestion | null {
  const opts = shuffle([right, ...wrong.slice(0, 3)], r);
  if (opts.length !== 4 || new Set(opts.map(lc)).size !== 4) return null;
  return { id, ...subject, level, type: 'mcq4', stem, options: opts, answer: opts.indexOf(right), explanation, reviewed: false, origin: 'auto' };
}
function tf(id: string, subject: { speciesId?: string; topic?: string }, level: QuestionLevel, stem: string, items: { text: string; ok: boolean }[], explanation: string, r: () => number): BankQuestion | null {
  if (items.length !== 4 || items.every((x) => x.ok) || items.every((x) => !x.ok)) return null;
  const s = shuffle(items, r);
  return { id, ...subject, level, type: 'true_false_4', stem, options: s.map((x) => x.text), answer: s.map((x) => x.ok), explanation, reviewed: false, origin: 'auto' };
}
function short(id: string, subject: { speciesId?: string; topic?: string }, level: QuestionLevel, stem: string, answers: string[], explanation: string): BankQuestion {
  return { id, ...subject, level, type: 'short_answer', stem, options: [], answer: [...new Set(answers)].slice(0, 4), explanation, reviewed: false, origin: 'auto' };
}
const expl = (...parts: (string | null | undefined)[]) => fit(parts.filter(Boolean).join(' '), QUESTION_EXPLANATION_MAX) ?? '';

/** Chọn `n` loài khác (khác nhóm, thỏa `ok`), ưu tiên: không nhắc tên loài nào → cùng vùng → ngẫu nhiên theo seed. */
function pickOthers(c: Ctx, sp: Species, n: number, ok: (o: Species) => boolean, text: (o: Species) => string | null, r: () => number): string[] {
  const g = groupOf(sp);
  const cands = shuffle(
    c.all.filter((o) => o.id !== sp.id && groupOf(o) !== g && ok(o)),
    r,
  )
    .map((o) => ({ o, t: text(o) }))
    .filter((x): x is { o: Species; t: string } => !!x.t && !mentions(x.t, sp));
  cands.sort((a, b) => Number(mentionsAny(a.t, c.all)) - Number(mentionsAny(b.t, c.all)) || Number(a.o.region !== sp.region) - Number(b.o.region !== sp.region));
  const out: string[] = [];
  for (const x of cands) if (out.length < n && !out.some((y) => lc(y) === lc(x.t))) out.push(x.t);
  return out;
}
const keysOf = (t: string) => new Set(ROLE_KEYS.filter((k) => lc(t).includes(k)));

function speciesQuestions(c: Ctx, sp: Species): BankQuestion[] {
  const out: (BankQuestion | null)[] = [];
  const s = { speciesId: sp.id };
  const name = shortName(sp);
  const R = (tpl: string) => c.rand(`${tpl}_${sp.id}`);

  // ---- nhận biết ----
  const look = fit(sp.appearance, QUESTION_OPTION_MAX);
  if (look && !mentions(look, sp)) {
    const wrong = pickOthers(
      c,
      sp,
      3,
      () => true,
      (o) => fit(o.appearance, QUESTION_OPTION_MAX),
      R('look'),
    );
    out.push(mcq(`q_look_${sp.id}`, s, 'nhan_biet', `Đặc điểm nhận dạng nào sau đây là của ${name}?`, look, wrong, expl(`${sp.nameVi} (${sp.nameSci}): ${sp.appearance}`), R('look')));
  }
  if (sp.iucn !== 'NE') {
    const wrong = shuffle(
      IUCN_LEVELS.filter((x) => x !== sp.iucn),
      R('iucn'),
    ).map(iucnName);
    out.push(
      mcq(
        `q_iucn_${sp.id}`,
        s,
        'nhan_biet',
        `Theo Danh sách Đỏ IUCN (dữ liệu trong Sổ tay), ${name} được xếp bậc nào?`,
        iucnName(sp.iucn),
        wrong,
        expl(`${sp.nameVi}: ${IUCN_INFO[sp.iucn].name}. ${IUCN_INFO[sp.iucn].text}`, sp.conservation),
        R('iucn'),
      ),
    );
  }
  if (THREATENED.includes(sp.iucn)) {
    out.push(
      short(
        `q_iucncode_${sp.id}`,
        s,
        'nhan_biet',
        `Theo Danh sách Đỏ IUCN (dữ liệu trong Sổ tay), ${name} được xếp bậc nào? Ghi mã 2 chữ cái (ví dụ: LC) hoặc tên bậc.`,
        [sp.iucn, iucnPlain(sp.iucn), iucnName(sp.iucn)],
        expl(`${IUCN_INFO[sp.iucn].name}: ${IUCN_INFO[sp.iucn].text}`),
      ),
    );
  }
  if (isBinomial(sp.nameSci)) {
    out.push(short(`q_sci_${sp.id}`, s, 'nhan_biet', `Loài có tên khoa học ${sp.nameSci} có tên tiếng Việt là gì?`, nameAnswers(sp), expl(`${sp.nameSci} là ${sp.nameVi}.`, sp.description)));
  }
  const eco = c.ecos.find((e) => e.id === sp.ecosystem);
  if (eco && c.ecos.length === 4) {
    out.push(
      mcq(
        `q_eco_${sp.id}`,
        s,
        'nhan_biet',
        `Trong Sổ tay, ${name} được xếp vào hệ sinh thái nào?`,
        eco.name,
        c.ecos.filter((e) => e.id !== eco.id).map((e) => e.name),
        expl(`${sp.nameVi} được xếp vào nhóm "${eco.name}". ${sentences(eco.summary)[0] ?? ''}`),
        R('eco'),
      ),
    );
  }
  if (sp.danger !== 'an_toan') {
    out.push(
      mcq(
        `q_danger_${sp.id}`,
        s,
        'nhan_biet',
        `Theo Sổ tay, mức độ nguy hiểm của ${name} với con người là gì?`,
        DANGER_INFO[sp.danger].name,
        DANGERS.filter((d) => d !== sp.danger).map((d) => DANGER_INFO[d].name),
        expl(`${sp.nameVi}: ${DANGER_INFO[sp.danger].name}.`, sp.dangerNote, REAL_LIFE),
        R('danger'),
      ),
    );
  }
  const fact = fit(sp.funFact, QUESTION_OPTION_MAX);
  if (fact && !mentions(fact, sp)) {
    const wrong = pickOthers(
      c,
      sp,
      3,
      () => true,
      (o) => {
        const f = fit(o.funFact, QUESTION_OPTION_MAX);
        return f && !mentionsAny(f, c.all) ? f : null;
      },
      R('fact'),
    );
    out.push(mcq(`q_fact_${sp.id}`, s, 'nhan_biet', `Thông tin "Bạn có biết?" nào sau đây nói về ${name}?`, fact, wrong, expl(`Bạn có biết? ${sp.funFact}`), R('fact')));
  }

  // ---- thông hiểu ----
  const role = fit(sp.ecoRole, QUESTION_OPTION_MAX);
  if (role && !mentions(role, sp)) {
    const keys = keysOf(role);
    const wrong = pickOthers(
      c,
      sp,
      3,
      () => true,
      (o) => {
        const t = fit(o.ecoRole, QUESTION_OPTION_MAX);
        return t && ![...keysOf(t)].some((k) => keys.has(k)) && !mentionsAny(t, c.all) ? t : null;
      },
      R('role'),
    );
    out.push(mcq(`q_role_${sp.id}`, s, 'thong_hieu', `Theo Sổ tay, vai trò nào sau đây là của ${name} trong hệ sinh thái?`, role, wrong, expl(`${sp.nameVi}: ${sp.ecoRole}`), R('role')));
  }
  {
    const r = R('tf');
    const items: { text: string; ok: boolean }[] = [];
    const f = fit(sp.funFact, QUESTION_OPTION_MAX);
    if (f) items.push({ text: f, ok: true });
    const d = fit(sp.description, QUESTION_OPTION_MAX);
    if (d) items.push({ text: d, ok: true });
    const flip = r() < 0.5;
    if (sp.iucn !== 'NE') {
      const wrongIucn = shuffle(
        IUCN_LEVELS.filter((x) => x !== sp.iucn),
        r,
      )[0];
      const ok = r() < 0.5;
      items.push({ text: `Theo Danh sách Đỏ IUCN, ${name} được xếp bậc "${iucnName(ok ? sp.iucn : wrongIucn)}".`, ok });
    } else if (eco) {
      const other = shuffle(
        c.ecos.filter((e) => e.id !== eco.id),
        r,
      )[0];
      const ok = r() < 0.5;
      items.push({ text: `Trong Sổ tay, ${name} được xếp vào hệ sinh thái "${(ok ? eco : other).name}".`, ok });
    }
    const otherDanger = shuffle(
      DANGERS.filter((x) => x !== sp.danger),
      r,
    )[0];
    // ít nhất một mệnh đề sai: nếu mệnh đề trước đúng thì mệnh đề mức nguy hiểm là sai
    const dangerOk = items.some((x) => !x.ok) ? flip : false;
    items.push({ text: `Trong Sổ tay, ${name} được xếp mức nguy hiểm "${DANGER_INFO[dangerOk ? sp.danger : otherDanger].name}" với con người.`, ok: dangerOk });
    out.push(
      tf(
        `q_tf_${sp.id}`,
        s,
        'thong_hieu',
        `Về ${name}, mỗi mệnh đề sau đúng hay sai (theo Sổ tay)?`,
        items.slice(0, 4),
        expl(`${sp.nameVi}: ${IUCN_INFO[sp.iucn].name}; mức nguy hiểm: ${DANGER_INFO[sp.danger].name}.`, sp.description, `Bạn có biết? ${sp.funFact}`),
        r,
      ),
    );
  }

  // ---- vận dụng ----
  const dn = sp.dangerNote ? fit(sp.dangerNote, QUESTION_STEM_MAX - 140) : null;
  if (dn && sp.danger !== 'an_toan' && /nọc|gai|châm|chích|răng|thương tích/i.test(sp.dangerNote!)) {
    out.push(
      mcq(
        `q_sting_${sp.id}`,
        s,
        'van_dung',
        `Tình huống: Khi đi biển, một bạn chạm phải ${name} và bị thương. Sổ tay ghi: "${dn}" Bạn ấy nên làm gì ngay?`,
        SAFETY_RIGHT,
        SAFETY_WRONG,
        expl(REAL_LIFE, sp.dangerNote),
        R('sting'),
      ),
    );
  }
  const cons = sp.conservation ? fit(sp.conservation, QUESTION_STEM_MAX - 140) : null;
  if (cons && THREATENED.includes(sp.iucn) && /săn|bắt|khai thác|lấy|cắt vây|mua bán/i.test(sp.conservation!)) {
    out.push(
      mcq(
        `q_buy_${sp.id}`,
        s,
        'van_dung',
        `Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ ${name}. Sổ tay ghi: "${cons}" Em nên làm gì?`,
        BUY_RIGHT,
        BUY_WRONG,
        expl(`${sp.nameVi}: ${IUCN_INFO[sp.iucn].name}.`, sp.conservation, CONSERVATION_FALLBACK),
        R('buy'),
      ),
    );
  }
  return out.filter((q): q is BankQuestion => !!q);
}

function regionTopicQuestions(c: Ctx): BankQuestion[] {
  const out: BankQuestion[] = [];
  for (const region of REGIONS) {
    const topic = `vung_${region}`;
    const list = c.all.filter((s) => s.region === region);
    // nhận biết: loài nào đang bị đe dọa theo IUCN
    const assessed = list.filter((s) => s.iucn !== 'NE');
    const r1 = c.rand(`tf_iucn_${region}`);
    const pick = pickMixed(assessed, (s) => THREATENED.includes(s.iucn), r1);
    if (pick) {
      const q = tf(
        `q_tf_iucn_${region}`,
        { topic },
        'nhan_biet',
        'Theo Danh sách Đỏ IUCN (dữ liệu trong Sổ tay), mỗi mệnh đề sau đúng hay sai?',
        pick.map((s) => ({ text: `${shortName(s)} đang bị đe dọa (bậc VU, EN hoặc CR).`, ok: THREATENED.includes(s.iucn) })),
        expl(pick.map((s) => `${shortName(s)}: ${iucnName(s.iucn)}.`).join(' ')),
        r1,
      );
      if (q) out.push(q);
    }
    // thông hiểu: loài nào được xếp nguy hiểm
    const r2 = c.rand(`tf_danger_${region}`);
    const pick2 = pickMixed(list, (s) => s.danger === 'nguy_hiem' || s.danger === 'cuc_ky_nguy_hiem', r2);
    if (pick2) {
      const q = tf(
        `q_tf_danger_${region}`,
        { topic },
        'thong_hieu',
        'Trong Sổ tay, mỗi loài sau có được xếp mức "Nguy hiểm" hoặc "Cực kỳ nguy hiểm" với con người không? Chọn Đúng/Sai cho từng mệnh đề.',
        pick2.map((s) => ({ text: `${shortName(s)} được xếp mức "Nguy hiểm" hoặc "Cực kỳ nguy hiểm".`, ok: s.danger === 'nguy_hiem' || s.danger === 'cuc_ky_nguy_hiem' })),
        expl(pick2.map((s) => `${shortName(s)}: ${DANGER_INFO[s.danger].name}.`).join(' '), REAL_LIFE),
        r2,
      );
      if (q) out.push(q);
    }
  }
  return out;
}

/** 4 loài có cả "đúng" lẫn "sai" (ưu tiên 2 đúng + 2 sai); không đủ → null. */
function pickMixed(list: Species[], ok: (s: Species) => boolean, r: () => number): Species[] | null {
  const yes = shuffle(list.filter(ok), r);
  const no = shuffle(
    list.filter((s) => !ok(s)),
    r,
  );
  if (!yes.length || !no.length || yes.length + no.length < 4) return null;
  const ny = Math.min(yes.length, Math.max(1, 4 - Math.min(no.length, 2)));
  const picked = [...yes.slice(0, Math.min(ny, 2, yes.length)), ...no.slice(0, 2)];
  for (const s of [...yes, ...no]) if (picked.length < 4 && !picked.includes(s)) picked.push(s);
  return picked.length === 4 ? picked : null;
}

/** Mã hệ sinh thái → các cách viết tên được chấp nhận. */
function ecoAnswers(e: Ecosystem): string[] {
  const out = [e.name];
  const w = e.name.split(' ');
  if (['Thảm'].includes(w[0])) out.push(w.slice(1).join(' '));
  return out;
}
function maskEco(text: string, e: Ecosystem): string {
  const words = [e.name, ...ecoAnswers(e)].sort((a, b) => b.length - a.length);
  let t = text;
  for (const w of words) t = t.replace(new RegExp(esc(w), 'giu'), 'hệ sinh thái này');
  return t.replace(/hệ sinh thái này hệ sinh thái này/g, 'hệ sinh thái này').replace(/(^|[.!?]\s+)hệ/g, (m) => m.replace('hệ', 'Hệ'));
}

function ecosystemQuestions(c: Ctx): BankQuestion[] {
  const out: BankQuestion[] = [];
  if (c.ecos.length !== 4) return out;
  for (const e of c.ecos) {
    const topic = `he_sinh_thai`;
    const masked = fit(maskEco(e.summary, e), QUESTION_STEM_MAX - 80);
    if (masked) out.push(short(`q_ecosum_${e.id}`, { topic }, 'thong_hieu', `Hệ sinh thái nào được Sổ tay mô tả như sau: "${masked}"`, ecoAnswers(e), expl(`${e.name}: ${e.summary}`)));
    const right = fit(e.threats, QUESTION_OPTION_MAX);
    const wrong = c.ecos.filter((x) => x.id !== e.id).map((x) => fit(x.threats, QUESTION_OPTION_MAX));
    if (right && wrong.every(Boolean)) {
      const q = mcq(
        `q_threat_${e.id}`,
        { topic },
        'thong_hieu',
        `Theo Sổ tay, nhóm mối đe dọa nào sau đây là của hệ sinh thái "${e.name}"?`,
        right,
        wrong as string[],
        expl(`${e.name} – mối đe dọa: ${e.threats}`),
        c.rand(`threat_${e.id}`),
      );
      if (q) out.push(q);
    }
  }
  return out;
}

function helpQuestions(c: Ctx): BankQuestion[] {
  const out: BankQuestion[] = [];
  for (const p of HELP_PROBLEMS) {
    const rights = p.right.map((x) => c.byId.get(x.speciesId)).filter((s): s is Species => !!s && !s.needsVerification);
    if (rights.length !== p.right.length) continue;
    for (const [i, sp] of rights.entries()) {
      const r = c.rand(`help_${p.id}_${sp.id}`);
      const groups = new Set(rights.map(groupOf));
      const wrong = shuffle(
        c.all.filter((o) => !rights.includes(o) && !groups.has(groupOf(o)) && !p.exclude.test(details(o)) && !p.exclude.test(o.nameVi)),
        r,
      );
      // khác vùng nhau càng tốt để đáp án nhiễu đa dạng
      const chosen: Species[] = [];
      for (const o of wrong) if (chosen.length < 3 && !chosen.some((x) => groupOf(x) === groupOf(o))) chosen.push(o);
      const q = mcq(
        `q_help_${p.id}${rights.length > 1 ? `_${i + 1}` : ''}`,
        { speciesId: sp.id },
        'van_dung',
        p.stem,
        sp.nameVi,
        chosen.map((o) => o.nameVi),
        expl(`${sp.nameVi}: "${p.right[i].quote}"`),
        r,
      );
      if (q) out.push(q);
    }
    const first = rights[0];
    out.push(short(`q_helpshort_${p.id}`, { speciesId: first.id }, 'van_dung', p.shortStem, rights.flatMap(nameAnswers).slice(0, 4), expl(rights.map((s, i) => `${s.nameVi}: "${p.right[i].quote}"`).join(' '))));
  }
  return out;
}

function safetyQuestions(c: Ctx): BankQuestion[] {
  const out: BankQuestion[] = [];
  const by = new Map(BEHAVIORS.map((b) => [b.id, b]));
  BEHAVIOR_SETS.forEach((set, i) => {
    const items = set.map((id) => by.get(id)!);
    const q = tf(
      `q_tf_an_toan_${i + 1}`,
      { topic: 'an_toan' },
      'van_dung',
      'Tình huống: Lớp em đi tham quan biển và lặn ngắm san hô. Theo Sổ tay, mỗi việc làm sau đúng hay sai?',
      items.map((b) => ({ text: b.text, ok: b.ok })),
      expl(REAL_LIFE, 'Đừng va vào san hô – nhiều rạn cần hàng chục năm mới phục hồi.'),
      c.rand(`an_toan_${i}`),
    );
    if (q) out.push(q);
  });
  out.push(short('q_sos_115', { topic: 'an_toan' }, 'van_dung', 'Tình huống: Một bạn bị sinh vật biển chích, đau dữ dội. Sau khi lên bờ và báo người lớn, cần gọi số điện thoại cấp cứu nào?', ['115'], expl(REAL_LIFE)));
  out.push(
    mcq(
      'q_safety_sting',
      { topic: 'an_toan' },
      'nhan_biet',
      'Ngoài đời thật, nếu bị sinh vật biển chích hoặc đốt, em nên làm gì?',
      SAFETY_RIGHT,
      SAFETY_WRONG,
      expl('Ngoài đời thật: tuyệt đối không chạm vào sinh vật biển. Nếu bị chích/đốt, lên bờ ngay, báo người lớn và gọi cấp cứu 115.'),
      c.rand('safety_sting'),
    )!,
  );
  return out;
}

/** Loài được dùng để sinh câu: bỏ loài cần kiểm chứng (needsVerification). */
export const eligibleSpecies = (all: readonly Species[]) => all.filter((s) => !s.needsVerification);

/** Sinh toàn bộ ngân hàng câu (thứ tự ổn định: theo loài trong species.json, rồi câu chung). */
export function generateBank(allSpecies: readonly Species[], ecosystems: readonly Ecosystem[], seed = BANK_SEED): BankQuestion[] {
  const all = eligibleSpecies(allSpecies);
  const c: Ctx = { all, byId: new Map(all.map((s) => [s.id, s])), ecos: [...ecosystems], rand: (id) => mulberry32(hashSeed(seed, id)) };
  const out = [...all.flatMap((s) => speciesQuestions(c, s)), ...regionTopicQuestions(c), ...ecosystemQuestions(c), ...helpQuestions(c), ...safetyQuestions(c)];
  const seen = new Set<string>();
  return out.filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)));
}

/** Đếm câu theo mức độ × dạng. */
export function countBy(bank: readonly BankQuestion[]): Record<QuestionLevel, Record<QuestionType, number>> {
  const z = (): Record<QuestionType, number> => ({ mcq4: 0, true_false_4: 0, short_answer: 0 });
  const out: Record<QuestionLevel, Record<QuestionType, number>> = { nhan_biet: z(), thong_hieu: z(), van_dung: z() };
  for (const q of bank) out[q.level][q.type]++;
  return out;
}

/**
 * Gộp với file hiện có để chạy lại script không làm mất việc duyệt của giáo viên:
 *  - câu có trong file với reviewed: true → GIỮ NGUYÊN bản trong file (kể cả khi giáo viên đã sửa chữ);
 *  - câu thêm tay (origin "teacher" hoặc id bắt đầu "m_") → giữ nguyên;
 *  - còn lại → bản sinh mới.
 * Trả về cả danh sách câu reviewed mà bản sinh mới khác nội dung (để in cảnh báo).
 */
export function mergeWithExisting(generated: readonly BankQuestion[], existing: readonly BankQuestion[]): { bank: BankQuestion[]; keptReviewed: string[]; changedReviewed: string[]; manual: string[] } {
  const old = new Map(existing.map((q) => [q.id, q]));
  const keptReviewed: string[] = [];
  const changedReviewed: string[] = [];
  const content = (q: BankQuestion) => JSON.stringify([q.stem, q.options, q.answer, q.explanation, q.level, q.type]);
  const bank = generated.map((g) => {
    const o = old.get(g.id);
    if (o?.reviewed) {
      keptReviewed.push(g.id);
      if (content(o) !== content(g)) changedReviewed.push(g.id);
      return o;
    }
    return g;
  });
  const ids = new Set(bank.map((q) => q.id));
  const manual: string[] = [];
  for (const o of existing)
    if (!ids.has(o.id) && (o.origin === 'teacher' || o.id.startsWith('m_') || o.reviewed)) {
      bank.push(o);
      manual.push(o.id);
    }
  return { bank, keptReviewed, changedReviewed, manual };
}
