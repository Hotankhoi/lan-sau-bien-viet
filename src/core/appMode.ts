/**
 * Đọc chế độ chạy từ URL (giai đoạn 2) – bọc parseAppMode của giai đoạn 1 (src/core/lesson.ts).
 *   ?mode=lesson|projector|pretest|posttest   → như giai đoạn 1
 *   ?mode=homework&join=<MÃ>&quiz=<id>         → bài về nhà (mục 6.4)
 *   ?mode=teacher | ?mode=privacy | ?mode=parents
 *   ?challenge=<speciesId>&stars=<1–3>         → thách đấu (mục 6.3) – link chỉ mang loài + số sao
 *   ?join=<MÃ>                                 → vào lớp (link/QR của giáo viên)
 * Hàm thuần: không đọc window, không DOM.
 */
import { parseAppMode } from './lesson';
import { normalizeJoinCode } from './classCode';
import type { AppMode, LessonTask } from './types';

export const QUIZ_ID_MAX = 40;
export const SPECIES_ID_MAX = 40;

export function sanitizeQuizId(s: unknown): string {
  return typeof s === 'string'
    ? s
        .trim()
        .replace(/[^A-Za-z0-9_-]/g, '')
        .slice(0, QUIZ_ID_MAX)
    : '';
}

export function sanitizeSpeciesId(s: unknown): string {
  return typeof s === 'string'
    ? s
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, SPECIES_ID_MAX)
    : '';
}

/** Số sao của thách đấu: số nguyên 1–3, sai → 1. */
export function clampChallengeStars(s: unknown): 1 | 2 | 3 {
  const n = typeof s === 'number' ? s : typeof s === 'string' && /^\s*-?\d+\s*$/.test(s) ? Number(s) : NaN;
  if (!Number.isFinite(n)) return 1;
  return Math.min(3, Math.max(1, Math.round(n))) as 1 | 2 | 3;
}

export function parseAppModeV2(search: string, tasks?: readonly LessonTask[]): AppMode {
  let p: URLSearchParams;
  try {
    p = new URLSearchParams(search ?? '');
  } catch {
    return { mode: 'normal' };
  }
  const m = (p.get('mode') ?? '').trim().toLowerCase();
  if (m === 'homework') return { mode: 'homework', joinCode: normalizeJoinCode(p.get('join') ?? ''), quizId: sanitizeQuizId(p.get('quiz') ?? '') };
  if (m === 'teacher' || m === 'privacy' || m === 'parents') return { mode: m };
  if (m === 'lesson' || m === 'projector' || m === 'pretest' || m === 'posttest') return parseAppMode(search, tasks);
  if (p.has('challenge')) return { mode: 'challenge', speciesId: sanitizeSpeciesId(p.get('challenge')), stars: clampChallengeStars(p.get('stars')) };
  if (p.has('join')) return { mode: 'join', joinCode: normalizeJoinCode(p.get('join') ?? '') };
  return { mode: 'normal' };
}

/** Bỏ query + hash của `base`, gắn tham số mới. base ví dụ "https://hotankhoi.github.io/lan-sau-bien-viet/". */
export function buildLink(base: string, params: Record<string, string | number>): string {
  const cut = base.search(/[?#]/);
  const path = cut >= 0 ? base.slice(0, cut) : base;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) q.set(k, String(v));
  const qs = q.toString();
  return qs ? `${path}?${qs}` : path;
}

export const joinLink = (base: string, joinCode: string) => buildLink(base, { join: joinCode });
export const homeworkLink = (base: string, joinCode: string, quizId: string) => buildLink(base, { mode: 'homework', join: joinCode, quiz: quizId });
/** Link thách đấu: CHỈ có id loài + số sao (không biệt danh, không mã lớp). */
export const challengeLink = (base: string, speciesId: string, stars: number) => buildLink(base, { challenge: speciesId, stars: clampChallengeStars(stars) });

/** Tham số giai đoạn 2 cần xóa khỏi thanh địa chỉ sau khi đã xử lý (tải lại trang không chạy lại). */
export const V2_URL_KEYS = ['mode', 'join', 'quiz', 'challenge', 'stars'];
