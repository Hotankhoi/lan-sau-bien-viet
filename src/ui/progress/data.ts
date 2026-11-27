/** Dữ liệu của mảng "Mục tiêu dài hạn" (nạp JSON một lần) + vài tiện ích hiển thị dùng chung. */
import missionsJson from '../../data/missions.json';
import badgesJson from '../../data/badges.json';
import shopJson from '../../data/shop.json';
import { SPECIES, isProtected } from '../../data/types';
import { toSpeciesLite, ruleProgress } from '../../core/badges';
import { missionDef } from '../../core/missions';
import { t } from '../../core/i18n';
import type { BadgeDef, MissionDef, MissionGoal, ReefStage, SaveData, ShopItem, SpeciesLite } from '../../core/types';

export const MISSIONS = missionsJson as MissionDef[];
export const BADGES = badgesJson as BadgeDef[];
export const SHOP_ITEMS = shopJson.items as ShopItem[];
export const REEF_STAGES = [...(shopJson.reefStages as ReefStage[])].sort((a, b) => a.minGreenTotal - b.minGreenTotal);
export const SPECIES_LITE: SpeciesLite[] = toSpeciesLite(SPECIES, isProtected);

/** Biểu tượng theo loại mục tiêu (dùng cho khối nhỏ trên màn tiêu đề). */
export const GOAL_ICON: Record<MissionGoal['kind'], string> = {
  photo_species: '📸',
  photo_stars: '⭐',
  trash: '♻️',
  dives: '🤿',
  no_coral_dive: '🪸',
  night_dive: '🌙',
};

/** Tiêu đề nhiệm vụ đã điền {n}. Nhiệm vụ không còn trong dữ liệu → null. */
export function missionTitle(id: string): string | null {
  const d = missionDef(MISSIONS, id);
  return d ? t(d.titleKey, { n: d.goal.count }) : null;
}

export function badgeName(b: BadgeDef): string {
  return t(b.nameKey);
}

export function badgeDesc(b: BadgeDef, save: SaveData): string {
  return t(b.descKey, { n: ruleProgress(b.rule, save, SPECIES_LITE).need });
}
