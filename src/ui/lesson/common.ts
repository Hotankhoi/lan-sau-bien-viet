/** Tiện ích dùng chung của mảng lớp học (chữ hiển thị, đường link). */
import { REGION_BY_ID, TIER_INFO, type RegionId, type Tier } from '../../data/types';
import { getLang, t } from '../../core/i18n';
import { editionPath } from '../../core/lang';
import { buildModeUrl } from '../../core/lesson';
import type { MissionGoal } from '../../core/types';

export const LETTERS = ['A', 'B', 'C', 'D'];

/** "Chụp ảnh 3 loài khác nhau"… */
export function goalText(goal: MissionGoal): string {
  switch (goal.kind) {
    case 'photo_species':
      return t(goal.newOnly ? 'lesson.goal.photo_species_new' : 'lesson.goal.photo_species', { n: goal.count });
    case 'photo_stars':
      return t('lesson.goal.photo_stars', { n: goal.count, s: goal.minStars });
    default:
      return t(`lesson.goal.${goal.kind}`, { n: goal.count });
  }
}

export function regionName(region: RegionId): string {
  return REGION_BY_ID.get(region)?.name ?? region;
}

export function tierName(tier: Tier): string {
  return TIER_INFO[tier]?.name ?? String(tier);
}

/** Địa chỉ gốc của game (có base của GitHub Pages), không kèm tham số. Theo ngôn ngữ đang dùng: tiếng Anh → bản <base>en/. */
export function appBaseUrl(): string {
  return window.location.origin + editionPath(import.meta.env.BASE_URL, getLang());
}

/** Bỏ ?mode=… khỏi thanh địa chỉ (không tải lại trang) để lần tải lại sau vào game bình thường. */
export function clearModeFromUrl(): void {
  try {
    const { pathname, search, hash } = window.location;
    const next = buildModeUrl(pathname + search + hash, null);
    if (next !== pathname + search + hash) window.history.replaceState(window.history.state, '', next);
  } catch {
    /* trình duyệt chặn history – bỏ qua */
  }
}
