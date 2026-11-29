/**
 * Cốt truyện theo chương (mục 7, HS1) – LUỒNG J sở hữu file này.
 *
 * Chương nằm trong JSON của chủ đề (src/themes/<chủ đề>/story/chapters/*.json), nhân vật trong story/characters.json.
 * Mỗi chương: nhân vật nhà khoa học, chuỗi bước (hội thoại + nhiệm vụ chấm bằng lượt lặn), phần thưởng + mở khóa
 * chương sau (chương có "requires" trỏ tới chương này). Tiến độ lưu ở SaveData.story (v4, src/core/save.ts).
 *
 * Hàm thuần: không đụng DOM/Phaser/localStorage, không sửa dữ liệu đầu vào, luôn trả bản mới.
 */
import type { ChapterProgress, DiveSummaryLite, LocalText, MissionGoal, RegionId, SourceRef, StoryState, Tier } from './types';
import { diveContribution } from './missions';

type Lang = 'vi' | 'en';

// ---------------------------------------------------------------------------
// Kiểu dữ liệu chương (JSON của chủ đề)
// ---------------------------------------------------------------------------

/** Bộ lọc nơi lặn – dùng được cho MỌI loại mục tiêu của bước truyện (khác nhiệm vụ hằng ngày). */
export interface GoalWhere {
  region?: RegionId;
  tier?: Tier;
}

/**
 * Mục tiêu của một bước truyện / nhiệm vụ sự kiện: dạng MissionGoal của nhiệm vụ hằng ngày (chấm giống hệt –
 * dùng lại diveContribution) + hai dạng mới. Với các dạng chụp loài, một loài chỉ được tính MỘT lần cho mỗi bước
 * (nhớ trong ChapterProgress.counted), kể cả qua nhiều lượt lặn.
 */
export type StoryGoal =
  | (MissionGoal & GoalWhere)
  /** chụp (≥ minStars sao, mặc định 1) các loài trong danh sách; count = số loài cần (mặc định: tất cả) */
  | ({ kind: 'photo_list'; species: string[]; count?: number; minStars?: 1 | 2 | 3 } & GoalWhere)
  /** chụp count loài KHÁC NHAU thuộc hệ sinh thái (ecosystems.json) */
  | ({ kind: 'photo_ecosystem'; ecosystem: string; count: number } & GoalWhere);

export type StoryGoalKind = StoryGoal['kind'];
export const STORY_GOAL_KINDS: readonly StoryGoalKind[] = ['photo_species', 'photo_stars', 'trash', 'dives', 'no_coral_dive', 'night_dive', 'photo_list', 'photo_ecosystem'];

/** Một câu thoại. status = "CAN_XAC_MINH" khi câu có nội dung khoa học chưa có nguồn trong repo; from = câu lấy từ dữ liệu nào. */
export interface DialogLine {
  speaker: string;
  text: LocalText;
  status?: string;
  from?: string;
}

export interface StoryStep {
  id: string;
  /** tên ngắn của bước */
  title: LocalText;
  /** lời giao nhiệm vụ (hiện khi bước bắt đầu) */
  dialog: DialogLine[];
  /** câu nhiệm vụ ngắn gọn */
  task: LocalText;
  goal: StoryGoal;
  /** lời kết của bước (hiện khi xong, trước lời giao bước sau) */
  doneDialog?: DialogLine[];
}

export interface ChapterReward {
  /** Điểm Xanh (nhận một lần) */
  green: number;
  icon?: string;
  /** danh hiệu chữ */
  title: LocalText;
  /** câu báo phần mở khóa (ví dụ chương sau) */
  unlockText?: LocalText;
}

export interface StoryChapter {
  /** chữ thường, số, "_", "-" (≤ 50 ký tự) – là khóa trong SaveData.story.chapters */
  id: string;
  /** thứ tự hiển thị (1, 2, …) */
  order: number;
  icon?: string;
  /** id nhân vật chính (characters.json) */
  character: string;
  /** id chương phải xong trước (null = mở sẵn) */
  requires: string | null;
  title: LocalText;
  summary: LocalText;
  steps: StoryStep[];
  reward: ChapterReward;
  /** đã được người có chuyên môn duyệt chưa */
  reviewed: boolean;
  /** "CAN_XAC_MINH" khi còn câu khoa học chưa có nguồn */
  scienceStatus: string;
  sources: SourceRef[];
}

export interface StoryCharacter {
  id: string;
  /** emoji */
  avatar: string;
  name: LocalText;
  role: LocalText;
  /** nhân vật hư cấu (không phải người thật) */
  fictional: boolean;
}

/** Thông tin tối thiểu để kiểm tra lược đồ và chấm mục tiêu. */
export interface SpeciesRef {
  id: string;
  region: RegionId;
  tier: Tier;
  ecosystem: string;
}
export interface RegionRef {
  id: RegionId;
  tiers: readonly Tier[];
}
export interface StoryRefs {
  species: readonly SpeciesRef[];
  regions: readonly RegionRef[];
  ecosystems: readonly string[];
  /** id nhân vật (characters.json) */
  characters: readonly string[];
}

// ---------------------------------------------------------------------------
// Tiện ích
// ---------------------------------------------------------------------------

/** Chữ theo ngôn ngữ: thiếu (hoặc rỗng) bản tiếng Anh → dùng tiếng Việt. */
export function localText(text: LocalText | undefined | null, lang: Lang): string {
  if (!text) return '';
  if (lang === 'en' && typeof text.en === 'string' && text.en.trim()) return text.en;
  return typeof text.vi === 'string' ? text.vi : '';
}

/** Sắp xếp theo order rồi id (không sửa mảng gốc). */
export function sortChapters<T extends { order: number; id: string }>(chs: readonly T[]): T[] {
  return [...chs].sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Số cần đạt của mục tiêu (≥ 1). */
export function goalNeed(goal: StoryGoal): number {
  if (goal.kind === 'photo_list') {
    const n = goal.species.length;
    if (!n) return 1;
    const c = typeof goal.count === 'number' && Number.isFinite(goal.count) ? Math.floor(goal.count) : n;
    return Math.max(1, Math.min(n, c));
  }
  return Math.max(1, Math.floor(goal.count));
}

/** Dấu "đã tính lượt lặn này" trong counted – để gọi lại cùng một lượt không cộng thêm (id loài không bắt đầu bằng "#"). */
export const DIVE_MARK_PREFIX = '#';
export const diveMark = (dive: DiveSummaryLite): string => `${DIVE_MARK_PREFIX}${dive.startedAt}`;

const isPhotoGoal = (g: StoryGoal) => g.kind === 'photo_species' || g.kind === 'photo_list' || g.kind === 'photo_ecosystem';

/**
 * Phần một lượt lặn đóng góp cho mục tiêu, khi đã tính các id trong counted.
 * Dạng chụp loài: trả cả id loài MỚI được tính (để không đếm trùng qua nhiều lượt). Dạng khác: như diveContribution
 * (nhiệm vụ hằng ngày) + bộ lọc vùng/tầng.
 */
export function stepContribution(goal: StoryGoal, dive: DiveSummaryLite, counted: readonly string[] = [], ecosystemOf?: (speciesId: string) => string | undefined): { add: number; ids: string[] } {
  if (goal.region !== undefined && goal.region !== dive.region) return { add: 0, ids: [] };
  if (goal.tier !== undefined && goal.tier !== dive.tier) return { add: 0, ids: [] };
  if (!isPhotoGoal(goal)) return { add: Math.max(0, diveContribution(goal as MissionGoal, dive)), ids: [] };
  const seen = new Set(counted);
  const ids: string[] = [];
  const take = (id: string) => {
    if (!id || id.startsWith(DIVE_MARK_PREFIX) || seen.has(id)) return;
    seen.add(id);
    ids.push(id);
  };
  if (goal.kind === 'photo_species') {
    for (const p of dive.photos) if (p.speciesId && p.stars >= 1 && (!goal.newOnly || p.isNew)) take(p.speciesId);
    if (goal.newOnly) for (const id of dive.newSpecies) take(id);
  } else if (goal.kind === 'photo_list') {
    const want = new Set(goal.species);
    const min = goal.minStars ?? 1;
    for (const p of dive.photos) if (p.speciesId && want.has(p.speciesId) && p.stars >= min) take(p.speciesId);
  } else if (goal.kind === 'photo_ecosystem') {
    for (const p of dive.photos) if (p.speciesId && p.stars >= 1 && ecosystemOf?.(p.speciesId) === goal.ecosystem) take(p.speciesId);
  }
  return { add: ids.length, ids };
}

/**
 * Cộng một lượt lặn vào tiến độ một mục tiêu (dùng chung cho bước truyện và nhiệm vụ sự kiện).
 * Cùng lượt lặn (dấu "#<startedAt>" đã có trong counted) → không đổi. Chỉ giữ dấu của lượt gần nhất.
 */
export function applyGoal(
  goal: StoryGoal,
  progress: number,
  counted: readonly string[],
  dive: DiveSummaryLite,
  ecosystemOf?: (speciesId: string) => string | undefined,
): { progress: number; counted: string[]; changed: boolean; done: boolean } {
  const need = goalNeed(goal);
  const mark = diveMark(dive);
  const have = Math.max(0, Math.min(need, Math.floor(progress)));
  if (counted.includes(mark) || have >= need) return { progress: have, counted: [...counted], changed: false, done: have >= need };
  const { add, ids } = stepContribution(goal, dive, counted, ecosystemOf);
  if (add <= 0) return { progress: have, counted: [...counted], changed: false, done: false };
  const next = Math.min(need, have + add);
  return { progress: next, counted: [...counted.filter((x) => !x.startsWith(DIVE_MARK_PREFIX)), ...ids, mark], changed: true, done: next >= need };
}

// ---------------------------------------------------------------------------
// Trạng thái chương
// ---------------------------------------------------------------------------

export type ChapterStatus = 'locked' | 'available' | 'active' | 'done' | 'claimed';

export function findChapter(chapters: readonly StoryChapter[], id: string): StoryChapter | undefined {
  return chapters.find((c) => c.id === id);
}

/** Chương đã xong mọi bước (kể cả khi file JSON bị bớt bước sau này). */
export function isChapterDone(ch: StoryChapter, p: ChapterProgress | undefined): boolean {
  return !!p && (p.doneAt !== null || p.step >= ch.steps.length);
}

/** Mở được chương chưa: không yêu cầu, hoặc chương yêu cầu đã xong mọi bước. */
export function chapterUnlocked(chapters: readonly StoryChapter[], state: StoryState, id: string): boolean {
  const ch = findChapter(chapters, id);
  if (!ch) return false;
  if (!ch.requires) return true;
  const req = findChapter(chapters, ch.requires);
  return !!req && isChapterDone(req, state.chapters[req.id]);
}

export function chapterStatus(chapters: readonly StoryChapter[], state: StoryState, id: string): ChapterStatus {
  const ch = findChapter(chapters, id);
  if (!ch) return 'locked';
  const p = state.chapters[id];
  if (p) return p.claimed ? 'claimed' : isChapterDone(ch, p) ? 'done' : 'active';
  return chapterUnlocked(chapters, state, id) ? 'available' : 'locked';
}

/** Bước đang làm (null = chưa bắt đầu hoặc đã xong). */
export function currentStep(ch: StoryChapter, p: ChapterProgress | undefined): StoryStep | null {
  if (!p || isChapterDone(ch, p)) return null;
  return ch.steps[Math.max(0, p.step)] ?? null;
}

/** Các chương mở ra khi xong chương id. */
export function nextChapters(chapters: readonly StoryChapter[], id: string): StoryChapter[] {
  return sortChapters(chapters.filter((c) => c.requires === id));
}

const freshProgress = (now: number): ChapterProgress => ({ step: 0, progress: 0, counted: [], startedAt: now, doneAt: null, claimed: false });

/** Bắt đầu (hoặc chọn theo dõi) một chương. Chương khóa / không có → không đổi. */
export function startChapter(state: StoryState, chapters: readonly StoryChapter[], id: string, now: number): StoryState {
  if (!findChapter(chapters, id)) return state;
  if (state.chapters[id]) return state.active === id ? state : { chapters: { ...state.chapters }, active: id };
  if (!chapterUnlocked(chapters, state, id)) return state;
  return { chapters: { ...state.chapters, [id]: freshProgress(now) }, active: id };
}

export interface StoryDiveResult {
  state: StoryState;
  /** bước vừa xong trong lượt này */
  stepsDone: { chapter: string; step: string }[];
  /** chương vừa xong bước cuối trong lượt này */
  chaptersDone: string[];
  /** bước có tiến độ tăng nhưng chưa xong */
  progressed: { chapter: string; step: string; have: number; need: number }[];
}

/**
 * Cộng một lượt lặn vào MỌI chương đang làm (đã bắt đầu, chưa xong). Mỗi lượt lặn hoàn thành tối đa MỘT bước của
 * mỗi chương: bước sau bắt đầu từ 0 (counted chỉ còn dấu của lượt này) để người chơi đọc lời giao nhiệm vụ mới trước.
 * Gọi lại với cùng lượt → không đổi. Chương đã xong / chương không còn trong JSON → giữ nguyên.
 */
export function applyStoryDive(state: StoryState, chapters: readonly StoryChapter[], dive: DiveSummaryLite, env: { now?: number; ecosystemOf?: (speciesId: string) => string | undefined } = {}): StoryDiveResult {
  const now = env.now ?? dive.startedAt + Math.max(0, dive.seconds) * 1000;
  const out: StoryDiveResult = { state: { chapters: { ...state.chapters }, active: state.active }, stepsDone: [], chaptersDone: [], progressed: [] };
  for (const [id, p] of Object.entries(state.chapters)) {
    const ch = findChapter(chapters, id);
    if (!ch || isChapterDone(ch, p)) continue;
    const step = ch.steps[p.step];
    if (!step) continue;
    const r = applyGoal(step.goal, p.progress, p.counted, dive, env.ecosystemOf);
    if (!r.changed) continue;
    if (!r.done) {
      out.state.chapters[id] = { ...p, progress: r.progress, counted: r.counted };
      out.progressed.push({ chapter: id, step: step.id, have: r.progress, need: goalNeed(step.goal) });
      continue;
    }
    out.stepsDone.push({ chapter: id, step: step.id });
    const next = p.step + 1;
    if (next >= ch.steps.length) {
      out.state.chapters[id] = { ...p, step: ch.steps.length, progress: 0, counted: [], doneAt: now };
      out.chaptersDone.push(id);
    } else out.state.chapters[id] = { ...p, step: next, progress: 0, counted: [diveMark(dive)] };
  }
  if (!out.stepsDone.length && !out.progressed.length) return { ...out, state };
  return out;
}

/** Nhận thưởng cuối chương (một lần). Chưa xong / đã nhận / không có → reward null, không đổi gì. */
export function claimChapter(state: StoryState, chapters: readonly StoryChapter[], id: string): { state: StoryState; reward: ChapterReward | null } {
  const ch = findChapter(chapters, id);
  const p = state.chapters[id];
  if (!ch || !p || p.claimed || !isChapterDone(ch, p)) return { state, reward: null };
  return { state: { chapters: { ...state.chapters, [id]: { ...p, claimed: true } }, active: state.active }, reward: { ...ch.reward, green: Math.max(0, Math.round(ch.reward.green)) } };
}

/** Danh hiệu đã nhận (theo thứ tự chương). */
export function earnedTitles(chapters: readonly StoryChapter[], state: StoryState): { chapter: string; icon?: string; title: LocalText }[] {
  return sortChapters(chapters)
    .filter((c) => state.chapters[c.id]?.claimed)
    .map((c) => ({ chapter: c.id, icon: c.reward.icon, title: c.reward.title }));
}

/**
 * Gợi ý nơi lặn cho mục tiêu: vùng/tầng ghi trong mục tiêu; nếu không ghi thì suy ra từ các loài còn phải chụp
 * (chỉ khi chúng cùng một vùng). Tầng chưa rõ → tầng nông nhất có loài phù hợp (hoặc tầng 1). null = lặn đâu cũng được.
 */
export function goalTarget(goal: StoryGoal, counted: readonly string[], species: readonly SpeciesRef[]): { region: RegionId; tier: Tier } | null {
  const done = new Set(counted);
  let cands: SpeciesRef[] = [];
  if (goal.kind === 'photo_list') cands = species.filter((s) => goal.species.includes(s.id) && !done.has(s.id));
  else if (goal.kind === 'photo_ecosystem') cands = species.filter((s) => s.ecosystem === goal.ecosystem);
  else if (goal.kind === 'photo_species') cands = [...species];
  cands = cands.filter((s) => (goal.region === undefined || s.region === goal.region) && (goal.tier === undefined || s.tier === goal.tier));
  const region = goal.region ?? (cands.length && cands.every((s) => s.region === cands[0].region) ? cands[0].region : undefined);
  if (region === undefined) return null;
  if (goal.tier !== undefined) return { region, tier: goal.tier };
  const tiers = cands.filter((s) => s.region === region).map((s) => s.tier);
  return { region, tier: (tiers.length ? Math.min(...tiers) : 1) as Tier };
}

// ---------------------------------------------------------------------------
// Kiểm tra lược đồ (chạy trong Vitest cho dữ liệu thật + lúc nạp để bỏ chương hỏng)
// ---------------------------------------------------------------------------

/** id chương/sự kiện/bước: chữ thường, số, "_", "-" (khóa lưu "<id>:<năm>" phải ≤ 60 ký tự – xem save.ts). */
export const CONTENT_ID = /^[a-z0-9][a-z0-9_-]{0,49}$/;
const MAX_STEPS = 12;
const MAX_GREEN = 500;

type O = Record<string, unknown>;
const isObj = (v: unknown): v is O => !!v && typeof v === 'object' && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Lỗi của một LocalText (vi bắt buộc, en tùy chọn nhưng không rỗng). */
export function checkLocalText(v: unknown, where: string): string[] {
  if (!isObj(v)) return [`${where}: thiếu chữ { "vi": "…", "en": "…" }`];
  const err: string[] = [];
  if (typeof v.vi !== 'string' || !v.vi.trim()) err.push(`${where}.vi: rỗng`);
  if (v.en !== undefined && (typeof v.en !== 'string' || !v.en.trim())) err.push(`${where}.en: phải là chữ không rỗng (hoặc bỏ hẳn)`);
  for (const k of Object.keys(v)) if (k !== 'vi' && k !== 'en') err.push(`${where}: ngôn ngữ lạ "${k}"`);
  return err;
}

/** Lỗi của một mục tiêu (loài/vùng/tầng/hệ sinh thái có thật, chơi được với bản đồ hiện có). */
export function checkGoal(g: unknown, where: string, refs: StoryRefs): string[] {
  if (!isObj(g)) return [`${where}: thiếu mục tiêu`];
  const err: string[] = [];
  const kind = g.kind as StoryGoalKind;
  if (!STORY_GOAL_KINDS.includes(kind)) return [`${where}.kind: loại lạ "${String(g.kind)}"`];
  const region = g.region === undefined ? undefined : refs.regions.find((r) => r.id === g.region);
  if (g.region !== undefined && !region) err.push(`${where}.region: không có vùng "${String(g.region)}"`);
  if (g.tier !== undefined && !isInt(g.tier, 1, 3)) err.push(`${where}.tier: phải là 1, 2 hoặc 3`);
  else if (g.tier !== undefined && region && !region.tiers.includes(g.tier as Tier)) err.push(`${where}.tier: vùng "${region.id}" không có tầng ${String(g.tier)}`);
  const inWhere = (s: SpeciesRef) => (g.region === undefined || s.region === g.region) && (g.tier === undefined || s.tier === g.tier);
  if (kind === 'photo_list') {
    if (!Array.isArray(g.species) || !g.species.length) err.push(`${where}.species: cần danh sách loài`);
    else {
      if (new Set(g.species).size !== g.species.length) err.push(`${where}.species: trùng loài`);
      for (const id of g.species) {
        const s = refs.species.find((x) => x.id === id);
        if (!s) err.push(`${where}.species: không có loài "${String(id)}"`);
        else if (!inWhere(s)) err.push(`${where}.species: "${s.id}" không sống ở vùng/tầng của mục tiêu`);
      }
      if (g.count !== undefined && !isInt(g.count, 1, g.species.length)) err.push(`${where}.count: phải từ 1 đến ${g.species.length}`);
    }
    if (g.minStars !== undefined && !isInt(g.minStars, 1, 3)) err.push(`${where}.minStars: phải là 1, 2 hoặc 3`);
    return err;
  }
  if (!isInt(g.count, 1, 100)) err.push(`${where}.count: phải là số nguyên 1–100`);
  if (kind === 'photo_stars' && g.minStars !== 2 && g.minStars !== 3) err.push(`${where}.minStars: phải là 2 hoặc 3`);
  if (kind === 'photo_ecosystem') {
    if (typeof g.ecosystem !== 'string' || !refs.ecosystems.includes(g.ecosystem)) err.push(`${where}.ecosystem: không có hệ sinh thái "${String(g.ecosystem)}"`);
    else if (isInt(g.count, 1, 100)) {
      const n = refs.species.filter((s) => s.ecosystem === g.ecosystem && inWhere(s)).length;
      if (n < (g.count as number)) err.push(`${where}: chỉ có ${n} loài thuộc "${g.ecosystem}" ở vùng/tầng này, không đủ ${String(g.count)}`);
    }
  }
  if (kind === 'photo_species' && isInt(g.count, 1, 100)) {
    const n = refs.species.filter(inWhere).length;
    if (n < (g.count as number)) err.push(`${where}: chỉ có ${n} loài ở vùng/tầng này, không đủ ${String(g.count)}`);
  }
  return err;
}

function checkDialog(v: unknown, where: string, refs: StoryRefs, required: boolean): string[] {
  if (v === undefined && !required) return [];
  if (!Array.isArray(v) || (required && !v.length)) return [`${where}: cần ít nhất một câu thoại`];
  const err: string[] = [];
  v.forEach((line, i) => {
    const w = `${where}[${i}]`;
    if (!isObj(line)) return void err.push(`${w}: sai dạng`);
    if (typeof line.speaker !== 'string' || !refs.characters.includes(line.speaker)) err.push(`${w}.speaker: không có nhân vật "${String(line.speaker)}"`);
    err.push(...checkLocalText(line.text, `${w}.text`));
    if (line.status !== undefined && typeof line.status !== 'string') err.push(`${w}.status: phải là chữ`);
  });
  return err;
}

/** Kiểm tra các nhân vật: id hợp lệ, không trùng, có tên + vai, avatar là emoji ngắn, phải là nhân vật hư cấu. */
export function validateCharacters(chars: unknown): string[] {
  if (!Array.isArray(chars) || !chars.length) return ['characters: cần ít nhất một nhân vật'];
  const err: string[] = [];
  const ids = new Set<string>();
  chars.forEach((c, i) => {
    const w = `characters[${i}]`;
    if (!isObj(c)) return void err.push(`${w}: sai dạng`);
    if (typeof c.id !== 'string' || !CONTENT_ID.test(c.id)) err.push(`${w}.id: không hợp lệ`);
    else if (ids.has(c.id)) err.push(`${w}.id: trùng "${c.id}"`);
    else ids.add(c.id);
    if (typeof c.avatar !== 'string' || !c.avatar.trim() || c.avatar.length > 16) err.push(`${w}.avatar: cần một emoji`);
    err.push(...checkLocalText(c.name, `${w}.name`), ...checkLocalText(c.role, `${w}.role`));
    if (c.fictional !== true) err.push(`${w}.fictional: nhân vật phải là hư cấu (true) – không dùng người thật`);
  });
  return err;
}

/** Lỗi của MỘT chương (không xét quan hệ giữa các chương). */
export function checkChapter(c: unknown, refs: StoryRefs): string[] {
  if (!isObj(c)) return ['chương: sai dạng'];
  const id = typeof c.id === 'string' ? c.id : '?';
  const w = `chương "${id}"`;
  const err: string[] = [];
  if (!CONTENT_ID.test(id)) err.push(`${w}: id phải gồm chữ thường, số, "_" hoặc "-" (≤ 50 ký tự)`);
  if (!isInt(c.order, 1, 999)) err.push(`${w}.order: phải là số nguyên ≥ 1`);
  if (typeof c.character !== 'string' || !refs.characters.includes(c.character)) err.push(`${w}.character: không có nhân vật "${String(c.character)}"`);
  if (c.requires !== null && typeof c.requires !== 'string') err.push(`${w}.requires: phải là id chương hoặc null`);
  if (c.requires === id) err.push(`${w}.requires: không được trỏ vào chính nó`);
  err.push(...checkLocalText(c.title, `${w}.title`), ...checkLocalText(c.summary, `${w}.summary`));
  if (typeof c.reviewed !== 'boolean') err.push(`${w}.reviewed: phải là true/false`);
  if (typeof c.scienceStatus !== 'string') err.push(`${w}.scienceStatus: phải là chữ (ví dụ "CAN_XAC_MINH")`);
  if (!Array.isArray(c.sources)) err.push(`${w}.sources: phải là mảng`);
  if (!Array.isArray(c.steps) || !c.steps.length || c.steps.length > MAX_STEPS) err.push(`${w}.steps: cần 1–${MAX_STEPS} bước`);
  else {
    const stepIds = new Set<string>();
    c.steps.forEach((s, i) => {
      const ws = `${w}.steps[${i}]`;
      if (!isObj(s)) return void err.push(`${ws}: sai dạng`);
      if (typeof s.id !== 'string' || !CONTENT_ID.test(s.id)) err.push(`${ws}.id: không hợp lệ`);
      else if (stepIds.has(s.id)) err.push(`${ws}.id: trùng "${s.id}"`);
      else stepIds.add(s.id);
      err.push(...checkLocalText(s.title, `${ws}.title`), ...checkLocalText(s.task, `${ws}.task`));
      err.push(...checkDialog(s.dialog, `${ws}.dialog`, refs, true), ...checkDialog(s.doneDialog, `${ws}.doneDialog`, refs, false));
      err.push(...checkGoal(s.goal, `${ws}.goal`, refs));
    });
  }
  if (!isObj(c.reward)) err.push(`${w}.reward: thiếu phần thưởng`);
  else {
    if (!isInt(c.reward.green, 0, MAX_GREEN)) err.push(`${w}.reward.green: phải là số nguyên 0–${MAX_GREEN}`);
    err.push(...checkLocalText(c.reward.title, `${w}.reward.title`));
    if (c.reward.unlockText !== undefined) err.push(...checkLocalText(c.reward.unlockText, `${w}.reward.unlockText`));
  }
  return err;
}

/** Kiểm tra toàn bộ chương: từng chương + id/order không trùng, "requires" trỏ chương có thật, không vòng lặp. [] = hợp lệ. */
export function validateChapters(chs: unknown, refs: StoryRefs): string[] {
  if (!Array.isArray(chs)) return ['chapters: phải là mảng'];
  const err: string[] = [];
  const ids = new Map<string, O>();
  const orders = new Set<number>();
  for (const c of chs) {
    err.push(...checkChapter(c, refs));
    if (!isObj(c) || typeof c.id !== 'string') continue;
    if (ids.has(c.id)) err.push(`chương "${c.id}": trùng id`);
    ids.set(c.id, c);
    if (typeof c.order === 'number') {
      if (orders.has(c.order)) err.push(`chương "${c.id}": trùng order ${c.order}`);
      orders.add(c.order);
    }
  }
  for (const [id, c] of ids) {
    if (typeof c.requires === 'string' && c.requires !== id && !ids.has(c.requires)) err.push(`chương "${id}".requires: không có chương "${c.requires}"`);
    // đi ngược chuỗi requires: gặp lại chính nó → vòng lặp (không bao giờ mở được)
    const seen = new Set<string>([id]);
    let cur = c.requires;
    while (typeof cur === 'string' && ids.has(cur)) {
      if (seen.has(cur)) {
        err.push(`chương "${id}": chuỗi "requires" bị vòng lặp`);
        break;
      }
      seen.add(cur);
      cur = ids.get(cur)!.requires;
    }
  }
  return err;
}

/** Giữ các chương hợp lệ (chương hỏng bị bỏ – game vẫn chạy); chương yêu cầu một chương bị bỏ cũng bị bỏ. */
export function usableChapters(chs: readonly unknown[], refs: StoryRefs): { chapters: StoryChapter[]; errors: string[] } {
  const errors = validateChapters(chs, refs);
  let ok = chs.filter((c) => checkChapter(c, refs).length === 0) as StoryChapter[];
  // trùng id → chỉ giữ chương đầu
  ok = ok.filter((c, i) => ok.findIndex((x) => x.id === c.id) === i);
  for (let changed = true; changed;) {
    const ids = new Set(ok.map((c) => c.id));
    const next = ok.filter((c) => !c.requires || ids.has(c.requires));
    changed = next.length !== ok.length;
    ok = next;
  }
  // vòng lặp: chương không bao giờ mở được → bỏ
  const reachable = new Set<string>();
  for (let grew = true; grew;) {
    grew = false;
    for (const c of ok)
      if (!reachable.has(c.id) && (!c.requires || reachable.has(c.requires))) {
        reachable.add(c.id);
        grew = true;
      }
  }
  return { chapters: sortChapters(ok.filter((c) => reachable.has(c.id))), errors };
}
