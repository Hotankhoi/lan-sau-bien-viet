/**
 * Gợi ý loài bí ẩn (mục 6.4) – LUỒNG I. Hàm thuần, có test.
 * Chỉ lộ vùng + tầng nơi loài sống (để học sinh biết lặn ở đâu), KHÔNG lộ tên/ảnh.
 */
import { pendingMysteries } from '../mystery';
import type { MysteryState, RegionId, Tier } from '../types';

export interface MysteryHint {
  speciesId: string;
  region: RegionId;
  tier: Tier;
  unlockedAt: number;
}

/** Các loài bí ẩn đang chờ tìm, kèm vùng/tầng (loài không còn trong dữ liệu → bỏ). Cũ trước. */
export function mysteryHints(state: readonly MysteryState[], byId: (id: string) => { region: RegionId; tier: Tier } | undefined): MysteryHint[] {
  const out: MysteryHint[] = [];
  for (const m of pendingMysteries(state)) {
    const s = byId(m.speciesId);
    if (s) out.push({ speciesId: m.speciesId, region: s.region, tier: s.tier, unlockedAt: m.unlockedAt });
  }
  return out.sort((a, b) => a.unlockedAt - b.unlockedAt);
}

/** Loài bí ẩn đang chờ có trong các ảnh vừa chụp (≥ 1 sao) → cần đánh dấu foundAt. */
export function foundMysteries(state: readonly MysteryState[], photos: readonly { speciesId: string | null; stars: number }[]): string[] {
  const pending = new Set(pendingMysteries(state).map((m) => m.speciesId));
  const out: string[] = [];
  for (const p of photos) if (p.speciesId && p.stars > 0 && pending.has(p.speciesId) && !out.includes(p.speciesId)) out.push(p.speciesId);
  return out;
}
