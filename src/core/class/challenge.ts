/**
 * Thách đấu bằng link ?challenge=<loài>&stars=<n> (mục 6.3) – LUỒNG I. Hàm thuần, có test.
 * Link chỉ mang id loài + số sao (không biệt danh, không mã lớp). Thách đấu đang chạy lưu trong sessionStorage
 * (chỉ thẻ trình duyệt này), xong là xóa.
 */
import { clampChallengeStars } from '../appMode';

export interface ActiveChallenge {
  speciesId: string;
  stars: 1 | 2 | 3;
  startedAt: number;
}

/** Số sao cần đạt: theo link, nhưng không vượt quá số sao tối đa loài đó có thể đạt. */
export function challengeTarget(requested: unknown, maxStars: number): 1 | 2 | 3 {
  const max = Math.max(1, Math.min(3, Math.floor(Number.isFinite(maxStars) ? maxStars : 3))) as 1 | 2 | 3;
  return Math.min(clampChallengeStars(requested), max) as 1 | 2 | 3;
}

/** Ảnh vừa chụp có hoàn thành thách đấu không: đúng loài và đạt ≥ số sao yêu cầu. */
export function challengeMet(c: Pick<ActiveChallenge, 'speciesId' | 'stars'> | null | undefined, photo: { speciesId: string | null; stars: number } | null | undefined): boolean {
  return !!c && !!photo && !!photo.speciesId && photo.speciesId === c.speciesId && typeof photo.stars === 'number' && photo.stars >= c.stars;
}

/** Đọc thách đấu đã lưu; sai định dạng / loài không còn → null. */
export function parseChallenge(raw: unknown, isSpecies: (id: string) => boolean): ActiveChallenge | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.speciesId !== 'string' || !isSpecies(o.speciesId)) return null;
  const startedAt = typeof o.startedAt === 'number' && Number.isFinite(o.startedAt) ? o.startedAt : 0;
  return { speciesId: o.speciesId, stars: clampChallengeStars(o.stars), startedAt };
}
