/**
 * Loài bí ẩn trong lượt lặn (mục 6.4, phần của LUỒNG F). Hàm thuần: không import Phaser/DOM.
 * Chỉ ở chế độ thường (không phải tiết học, không phải bài về nhà): nếu có loài bí ẩn đang chờ ở đúng vùng + tầng
 * thì lượt lặn bảo đảm loài đó xuất hiện (vị trí theo seed) và có dấu hiệu lấp lánh "?". Chụp được → lời chúc mừng.
 * Việc đánh dấu foundAt do luồng I làm (onDiveEnd) – ở đây KHÔNG ghi gì vào bộ lưu.
 */
import { activeMystery, type MysteryCandidate } from '../mystery';
import type { MysteryState, RegionId, Tier } from '../types';

export type DiveMode = 'normal' | 'lesson' | 'homework';

/** Chế độ của lượt lặn: tiết học / bài về nhà / thường. */
export function diveModeOf(flags: { lesson: boolean; homework: boolean }): DiveMode {
  if (flags.lesson) return 'lesson';
  if (flags.homework) return 'homework';
  return 'normal';
}

/** id loài bí ẩn phải xuất hiện trong lượt này, hoặc null. */
export function mysteryForDive(state: readonly MysteryState[] | undefined, region: RegionId, tier: Tier, byId: (id: string) => Pick<MysteryCandidate, 'region' | 'tier'> | undefined, mode: DiveMode): string | null {
  return activeMystery(state ?? [], region, tier, byId, mode);
}

/** Ảnh vừa chụp có phải lần đầu chụp được loài bí ẩn của lượt này không (→ chúc mừng một lần). */
export function isMysteryCatch(mysteryId: string | null, photoSpeciesId: string | null, stars: number, alreadyCheered: boolean): boolean {
  return !!mysteryId && !alreadyCheered && stars > 0 && photoSpeciesId === mysteryId;
}
