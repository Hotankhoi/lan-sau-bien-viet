/**
 * Chế độ tiết học qua tham số URL (mục 5.5) – LUỒNG D sở hữu file này. Hàm thuần (không Phaser, không DOM).
 *   ?mode=lesson&class=<MÃ>&task=<id>&minutes=15
 *   ?mode=projector · ?mode=pretest · ?mode=posttest (mục 5.8)
 */
import tasksJson from '@theme/lesson-tasks.json';
import { hashSeed, mulberry32, shuffle } from './rng';
import type { AppMode, DivePhotoLite, LessonParams, LessonTask, MissionGoal, Question, RegionId, Tier } from './types';

export const LESSON_MINUTES_DEFAULT = 15;
export const LESSON_MINUTES_MIN = 5;
export const LESSON_MINUTES_MAX = 45;
/** Mã lớp tối đa 12 ký tự (đủ cho "10A1", "K12-TOAN"…; quá ngắn để ghi họ tên đầy đủ). */
export const CLASS_CODE_MAX = 12;
export const TASK_ID_MAX = 40;

/** 6 nhiệm vụ tiết học đã chốt (src/themes/bien-viet/lesson-tasks.json). */
export const LESSON_TASKS: readonly LessonTask[] = tasksJson as LessonTask[];

export function findLessonTask(id: string, tasks: readonly LessonTask[] = LESSON_TASKS): LessonTask | undefined {
  return tasks.find((t) => t.id === id);
}

/** Khóa i18n mô tả nhiệm vụ (tiêu đề nằm ở task.titleKey). */
export function taskDescKey(task: Pick<LessonTask, 'id' | 'descKey'>): string {
  return task.descKey ?? `lesson.taskDesc.${task.id}`;
}

// ---------------------------------------------------------------------------
// Làm sạch tham số
// ---------------------------------------------------------------------------

/**
 * Mã lớp: bỏ dấu tiếng Việt (Đ → D), viết hoa, khoảng trắng/gạch dưới → gạch nối,
 * chỉ giữ A–Z 0–9 và "-", gộp gạch liền nhau, bỏ gạch ở hai đầu, tối đa 12 ký tự.
 */
export function sanitizeClassCode(s: string): string {
  if (typeof s !== 'string') return '';
  const out = s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .slice(0, CLASS_CODE_MAX)
    .replace(/-+$/, '');
  return out;
}

/** Id nhiệm vụ: chỉ a–z 0–9 và "_", viết thường, tối đa 40 ký tự. */
export function sanitizeTaskId(s: string): string {
  if (typeof s !== 'string') return '';
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, TASK_ID_MAX);
}

/** Số phút: làm tròn, kẹp [5, 45]; thiếu/không phải số → `fallback` (cũng được kẹp). */
export function clampMinutes(raw: number | string | null | undefined, fallback: number = LESSON_MINUTES_DEFAULT): number {
  const clamp = (n: number) => Math.min(LESSON_MINUTES_MAX, Math.max(LESSON_MINUTES_MIN, Math.round(n)));
  const fb = Number.isFinite(fallback) ? clamp(fallback) : LESSON_MINUTES_DEFAULT;
  if (raw === null || raw === undefined) return fb;
  if (typeof raw === 'string' && !/^\s*-?\d+(\.\d+)?\s*$/.test(raw)) return fb;
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? clamp(n) : fb;
}

// ---------------------------------------------------------------------------
// Đọc / tạo đường link
// ---------------------------------------------------------------------------

/**
 * Đọc chế độ chạy từ location.search.
 *  - mode=lesson → LessonParams. Id nhiệm vụ được làm sạch nhưng KHÔNG bị loại ở đây: giao diện
 *    (startLesson) kiểm tra bằng `lessonError` để hiện màn báo lỗi thân thiện thay vì im lặng về màn chính.
 *    Thiếu `minutes` → số phút gợi ý của nhiệm vụ (không có thì 15).
 *  - mode=projector|pretest|posttest → chế độ tương ứng.
 *  - còn lại → { mode: 'normal' }.
 */
export function parseAppMode(search: string, tasks: readonly LessonTask[] = LESSON_TASKS): AppMode {
  let p: URLSearchParams;
  try {
    p = new URLSearchParams(search ?? '');
  } catch {
    return { mode: 'normal' };
  }
  const m = (p.get('mode') ?? '').trim().toLowerCase();
  if (m === 'projector' || m === 'pretest' || m === 'posttest') return { mode: m };
  if (m !== 'lesson') return { mode: 'normal' };
  const taskId = sanitizeTaskId(p.get('task') ?? '');
  const task = findLessonTask(taskId, tasks);
  return {
    mode: 'lesson',
    classCode: sanitizeClassCode(p.get('class') ?? ''),
    taskId,
    minutes: clampMinutes(p.get('minutes'), task?.minutes ?? LESSON_MINUTES_DEFAULT),
  };
}

export type LessonError = 'no_task' | 'unknown_task';

/** Link tiết học có dùng được không: null = được; còn lại là mã lỗi để hiện màn báo lỗi. */
export function lessonError(p: Pick<LessonParams, 'taskId'>, tasks: readonly LessonTask[] = LESSON_TASKS): LessonError | null {
  if (!p.taskId) return 'no_task';
  return findLessonTask(p.taskId, tasks) ? null : 'unknown_task';
}

const LESSON_KEYS = ['mode', 'class', 'task', 'minutes'];

/** Tách base thành [đường dẫn, query, #hash]. */
function splitUrl(base: string): [string, string, string] {
  const hi = base.indexOf('#');
  const hash = hi >= 0 ? base.slice(hi) : '';
  const rest = hi >= 0 ? base.slice(0, hi) : base;
  const qi = rest.indexOf('?');
  return qi >= 0 ? [rest.slice(0, qi), rest.slice(qi + 1), hash] : [rest, '', hash];
}

/**
 * Tạo đường link tiết học. Tham số được làm sạch (mã lớp, id nhiệm vụ, số phút) và mã hóa bằng URLSearchParams.
 * Mã lớp rỗng thì bỏ hẳn tham số `class`. Tham số khác sẵn có trong `base` (nếu có) được giữ lại phía sau.
 */
export function buildLessonUrl(base: string, p: Omit<LessonParams, 'mode'>): string {
  const [path, query, hash] = splitUrl(base);
  const old = new URLSearchParams(query);
  const out = new URLSearchParams();
  out.set('mode', 'lesson');
  const cls = sanitizeClassCode(p.classCode ?? '');
  if (cls) out.set('class', cls);
  out.set('task', sanitizeTaskId(p.taskId));
  out.set('minutes', String(clampMinutes(p.minutes)));
  for (const [k, v] of old) if (!LESSON_KEYS.includes(k)) out.append(k, v);
  return `${path}?${out.toString()}${hash}`;
}

/** Link mở một chế độ khác (projector/pretest/posttest) hoặc về chế độ thường (mode = null). */
export function buildModeUrl(base: string, mode: 'projector' | 'pretest' | 'posttest' | null): string {
  const [path, query, hash] = splitUrl(base);
  const old = new URLSearchParams(query);
  const out = new URLSearchParams();
  if (mode) out.set('mode', mode);
  for (const [k, v] of old) if (!LESSON_KEYS.includes(k)) out.append(k, v);
  const q = out.toString();
  return `${path}${q ? `?${q}` : ''}${hash}`;
}

// ---------------------------------------------------------------------------
// Đồng hồ
// ---------------------------------------------------------------------------

/**
 * Số giây còn lại (làm tròn lên, không âm). Đồng hồ máy lùi lại (now < start) → không vượt quá tổng thời gian.
 * Lúc vừa bấm Bắt đầu = minutes × 60; về 0 đúng lúc hết giờ.
 */
export function remainingSeconds(startMs: number, minutes: number, nowMs: number): number {
  const total = Math.max(0, Math.round(minutes * 60));
  if (!Number.isFinite(startMs) || !Number.isFinite(nowMs)) return total;
  const left = Math.ceil((startMs + total * 1000 - nowMs) / 1000);
  return Math.max(0, Math.min(total, left));
}

/** 125 → "02:05"; ≥ 1 giờ vẫn ghi theo phút ("75:00"). */
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Tiến độ nhiệm vụ trong tiết học
// ---------------------------------------------------------------------------

/** Ảnh nhận diện được một loài trong tiết học (kèm vùng/tầng lúc chụp). */
export interface LessonPhoto extends DivePhotoLite {
  speciesId: string;
  region?: RegionId;
  tier?: Tier;
}

/** Số liệu cộng dồn qua mọi lượt lặn của một tiết học. */
export interface LessonTally {
  photos: LessonPhoto[];
  trash: number;
  coralHits: number;
  dives: number;
  coralFreeDives: number;
  nightDives: number;
  /** tổng số giây dưới nước */
  diveSeconds: number;
}

export function emptyTally(): LessonTally {
  return { photos: [], trash: 0, coralHits: 0, dives: 0, coralFreeDives: 0, nightDives: 0, diveSeconds: 0 };
}

/** Đọc lại tally đã lưu (sessionStorage); sai định dạng → bỏ qua phần hỏng. */
export function reviveTally(x: unknown): LessonTally {
  const t = emptyTally();
  if (!x || typeof x !== 'object') return t;
  const o = x as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  t.trash = num(o.trash);
  t.coralHits = num(o.coralHits);
  t.dives = num(o.dives);
  t.coralFreeDives = num(o.coralFreeDives);
  t.nightDives = num(o.nightDives);
  t.diveSeconds = num(o.diveSeconds);
  if (Array.isArray(o.photos))
    for (const p of o.photos) {
      if (!p || typeof p !== 'object') continue;
      const q = p as Record<string, unknown>;
      if (typeof q.speciesId !== 'string' || !q.speciesId) continue;
      t.photos.push({
        speciesId: q.speciesId,
        stars: Math.min(3, num(q.stars)),
        isNew: q.isNew === true,
        region: typeof q.region === 'string' ? (q.region as RegionId) : undefined,
        tier: q.tier === 1 || q.tier === 2 || q.tier === 3 ? q.tier : undefined,
      });
    }
  return t;
}

/** Các loài khác nhau đã chụp được (theo thứ tự chụp lần đầu). */
export function lessonSpecies(t: LessonTally): string[] {
  return [...new Set(t.photos.filter((p) => p.stars > 0).map((p) => p.speciesId))];
}

export interface GoalProgress {
  value: number;
  target: number;
  done: boolean;
}

/**
 * Tiến độ một mục tiêu trong tiết học.
 *  - photo_species: số loài KHÁC NHAU đã chụp (≥ 1★), lọc theo vùng/tầng/loài mới nếu mục tiêu có.
 *  - photo_stars: số loài khác nhau có ảnh đạt ≥ minStars (2 ảnh đẹp của cùng một loài chỉ tính 1).
 *  - trash / dives / no_coral_dive / night_dive: đếm thẳng.
 */
export function goalProgress(goal: MissionGoal, t: LessonTally): GoalProgress {
  const target = Math.max(1, Math.floor(goal.count));
  let value = 0;
  switch (goal.kind) {
    case 'photo_species': {
      const ok = t.photos.filter((p) => p.stars > 0 && (!goal.tier || !p.tier || p.tier === goal.tier) && (!goal.region || !p.region || p.region === goal.region) && (!goal.newOnly || p.isNew));
      value = new Set(ok.map((p) => p.speciesId)).size;
      break;
    }
    case 'photo_stars':
      value = new Set(t.photos.filter((p) => p.stars >= goal.minStars).map((p) => p.speciesId)).size;
      break;
    case 'trash':
      value = t.trash;
      break;
    case 'dives':
      value = t.dives;
      break;
    case 'no_coral_dive':
      value = t.coralFreeDives;
      break;
    case 'night_dive':
      value = t.nightDives;
      break;
  }
  return { value: Math.min(value, target), target, done: value >= target };
}

// ---------------------------------------------------------------------------
// Câu hỏi "Đây là loài gì?" cho chế độ chiếu chung
// ---------------------------------------------------------------------------

/** Thông tin tối thiểu của loài để sinh câu hỏi (không kéo cả species.json vào test). */
export interface QuizSpecies {
  id: string;
  nameVi: string;
  region: RegionId;
  funFact: string;
}

export interface ProjectorOptions {
  /** 'all' = mọi vùng */
  region: RegionId | 'all';
  count: number;
  seed: number;
  /** câu dẫn (đã dịch), ví dụ "Đây là loài gì?" */
  stem: string;
}

/**
 * Sinh câu "Đây là loài gì?" từ dữ liệu loài sẵn có: mỗi câu 4 lựa chọn (1 đúng + 3 nhiễu ưu tiên cùng vùng,
 * thiếu thì lấy vùng khác), giải thích = "Bạn có biết?" (funFact). Xáo bằng PRNG có seed → cùng seed, cùng bộ câu.
 * Câu sinh tự động nên `reviewed: false`.
 */
export function makeProjectorQuestions(pool: readonly QuizSpecies[], o: ProjectorOptions): Question[] {
  const rand = mulberry32(o.seed >>> 0);
  const inRegion = o.region === 'all' ? [...pool] : pool.filter((s) => s.region === o.region);
  const n = Math.max(0, Math.min(Math.floor(o.count), inRegion.length));
  const subjects = shuffle(inRegion, rand).slice(0, n);
  return subjects.map((sp, i) => {
    const sameName = (s: QuizSpecies) => s.nameVi.trim().toLowerCase() === sp.nameVi.trim().toLowerCase();
    const near = shuffle(
      pool.filter((s) => s.id !== sp.id && s.region === sp.region && !sameName(s)),
      rand,
    );
    const far = shuffle(
      pool.filter((s) => s.id !== sp.id && s.region !== sp.region && !sameName(s)),
      rand,
    );
    const wrong: string[] = [];
    for (const s of [...near, ...far]) {
      if (wrong.length >= 3) break;
      if (!wrong.includes(s.nameVi)) wrong.push(s.nameVi);
    }
    const options = shuffle([sp.nameVi, ...wrong], rand);
    return {
      id: `proj-${hashSeed(o.seed, i, sp.id).toString(36)}`,
      speciesId: sp.id,
      stem: o.stem,
      options,
      answer: options.indexOf(sp.nameVi),
      explanation: sp.funFact,
      reviewed: false,
    };
  });
}
