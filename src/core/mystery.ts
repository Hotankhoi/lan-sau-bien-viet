/**
 * Loài bí ẩn (mục 6.4 – HS5 nối lớp học với ở nhà). Hàm thuần, có test.
 *  - Hoàn thành nhiệm vụ tiết học → mở khóa MỘT loài bí ẩn (một loài CÓ SẴN trong species.json mà học sinh chưa ghi nhận;
 *    không bịa loài mới).
 *  - Loài bí ẩn chỉ xuất hiện khi chơi ở chế độ thường (ở nhà), ở đúng vùng + tầng nó sống. Không xuất hiện trong tiết học.
 *  - Chụp được → ghi foundAt.
 * Giao diện (mở khóa sau tiết học, gợi ý ở màn chính): luồng I. Cho xuất hiện trong lượt lặn: luồng F (DiveScene gọi activeMystery).
 */
import { shuffle } from './rng';
import type { GameRarity, MysteryState, RegionId, Tier } from './types';

export interface MysteryCandidate {
  id: string;
  region: RegionId;
  tier: Tier;
  rarity: GameRarity;
}

/** Ưu tiên loài hiếm hơn cho "bí ẩn" */
const RARITY_RANK: Record<GameRarity, number> = { huyen_thoai: 0, hiem: 1, it_gap: 2, thuong_gap: 3 };

/** Tối đa số loài bí ẩn đang chờ tìm cùng lúc (tránh dồn quá nhiều). */
export const MYSTERY_MAX_PENDING = 3;

/**
 * Chọn loài bí ẩn để mở khóa sau tiết học.
 * @param region vùng của nhiệm vụ tiết học (ưu tiên loài của vùng này)
 * @param discovered loài học sinh đã ghi nhận
 * @param current danh sách loài bí ẩn hiện có
 * @param reachable ở chế độ thường học sinh có vào được vùng/tầng này không (đã mở khóa)
 * @returns id loài, hoặc null nếu không còn loài phù hợp / đã đủ MYSTERY_MAX_PENDING loài đang chờ
 */
export function pickMystery(
  region: RegionId,
  all: readonly MysteryCandidate[],
  discovered: (id: string) => boolean,
  current: readonly MysteryState[],
  reachable: (region: RegionId, tier: Tier) => boolean,
  rand: () => number,
): string | null {
  if (current.filter((m) => m.foundAt === null).length >= MYSTERY_MAX_PENDING) return null;
  const taken = new Set(current.map((m) => m.speciesId));
  const pool = all.filter((s) => !discovered(s.id) && !taken.has(s.id) && reachable(s.region, s.tier));
  if (!pool.length) return null;
  const inRegion = pool.filter((s) => s.region === region);
  const list = inRegion.length ? inRegion : pool;
  const best = Math.min(...list.map((s) => RARITY_RANK[s.rarity]));
  const top = list.filter((s) => RARITY_RANK[s.rarity] === best);
  return shuffle(top, rand)[0]?.id ?? null;
}

/** Thêm loài bí ẩn (bỏ qua nếu đã có). Trả mảng mới. */
export function unlockMystery(current: readonly MysteryState[], speciesId: string, taskId: string, now: number): MysteryState[] {
  if (current.some((m) => m.speciesId === speciesId)) return [...current];
  return [...current, { speciesId, taskId, unlockedAt: now, foundAt: null }];
}

/**
 * Loài bí ẩn cần cho xuất hiện trong lượt lặn này (chế độ thường), hoặc null.
 * Tiết học (lesson) và bài về nhà không có loài bí ẩn.
 */
export function activeMystery(
  current: readonly MysteryState[],
  region: RegionId,
  tier: Tier,
  byId: (id: string) => Pick<MysteryCandidate, 'region' | 'tier'> | undefined,
  mode: 'normal' | 'lesson' | 'homework' = 'normal',
): string | null {
  if (mode !== 'normal') return null;
  for (const m of current) {
    if (m.foundAt !== null) continue;
    const s = byId(m.speciesId);
    if (s && s.region === region && s.tier === tier) return m.speciesId;
  }
  return null;
}

/** Đánh dấu đã tìm thấy (chụp được) – trả mảng mới; loài không phải bí ẩn thì giữ nguyên. */
export function markMysteryFound(current: readonly MysteryState[], speciesId: string, now: number): MysteryState[] {
  return current.map((m) => (m.speciesId === speciesId && m.foundAt === null ? { ...m, foundAt: now } : m));
}

/** Loài bí ẩn đang chờ tìm */
export function pendingMysteries(current: readonly MysteryState[]): MysteryState[] {
  return current.filter((m) => m.foundAt === null);
}
