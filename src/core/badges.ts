/**
 * Huy hiệu (mục 5.3) – LUỒNG A sở hữu file này. Định nghĩa nằm trong src/themes/bien-viet/badges.json.
 * Nhóm: theo nhóm loài, số rác đã nhặt, số lần lặn đêm, số ảnh 3 sao (+ chuỗi ngày chơi).
 * Tách riêng với 18 thành tựu cũ (src/themes/bien-viet/achievements.json). Hàm thuần.
 */
import type { BadgeDef, BadgeRule, RegionId, SaveData, SpeciesLite, Tier } from './types';

/** Danh sách loài (species.json) → SpeciesLite. `isProtected` = IUCN VU/EN/CR hoặc Sách Đỏ Việt Nam. */
export function toSpeciesLite<T extends { id: string; region: RegionId; tier: Tier; ecosystem: string }>(list: readonly T[], isProtected: (s: T) => boolean): SpeciesLite[] {
  return list.map((s) => ({ id: s.id, region: s.region, tier: s.tier, ecosystem: s.ecosystem, protected: isProtected(s) }));
}

/** Các loài thuộc nhóm của luật species_group. */
export function groupMembers(rule: Extract<BadgeRule, { kind: 'species_group' }>, species: readonly SpeciesLite[]): SpeciesLite[] {
  switch (rule.group) {
    case 'region':
      return species.filter((s) => s.region === rule.value);
    case 'ecosystem':
      return species.filter((s) => s.ecosystem === rule.value);
    case 'tier':
      return species.filter((s) => String(s.tier) === String(rule.value));
    case 'protected':
      return species.filter((s) => s.protected);
    default:
      return [];
  }
}

/**
 * Tiến độ một luật: { have, need } (have đã chặn trần ở need).
 * species_group không ghi count → cần đủ mọi loài trong nhóm; count lớn hơn số loài của nhóm → cần đủ nhóm.
 */
export function ruleProgress(rule: BadgeRule, save: SaveData, species: readonly SpeciesLite[]): { have: number; need: number } {
  let have = 0;
  let need = 1;
  switch (rule.kind) {
    case 'species_group': {
      const members = groupMembers(rule, species);
      have = members.filter((s) => !!save.species[s.id]).length;
      need = Math.max(1, Math.min(rule.count ?? members.length, members.length || 1));
      break;
    }
    case 'trash_total':
      have = save.stats.trashTotal;
      need = rule.count;
      break;
    case 'night_dives':
      have = save.stats.nightDives;
      need = rule.count;
      break;
    case 'three_star_photos':
      have = save.stats.threeStarPhotos;
      need = rule.count;
      break;
    case 'streak':
      have = Math.max(save.streak.best, save.streak.current);
      need = rule.count;
      break;
  }
  need = Math.max(1, Math.round(need));
  have = Math.max(0, Math.min(need, Math.floor(have)));
  return { have, need };
}

/** Đủ điều kiện chưa (không xét đã có hay chưa). */
export function isEarned(rule: BadgeRule, save: SaveData, species: readonly SpeciesLite[]): boolean {
  const p = ruleProgress(rule, save, species);
  return p.have >= p.need;
}

/** id các huy hiệu ĐỦ điều kiện mà chưa có trong save.badges. */
export function newlyEarned(defs: readonly BadgeDef[], save: SaveData, species: readonly SpeciesLite[]): string[] {
  return defs.filter((d) => !save.badges[d.id] && isEarned(d.rule, save, species)).map((d) => d.id);
}
