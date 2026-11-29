/**
 * Khung dùng lại (mục 7, TR5): engine đọc nội dung chủ đề QUA module này và bí danh "@theme" (theme.config.ts),
 * không import thẳng src/themes/<id>/. Chủ đề mặc định: src/themes/bien-viet/. Lược đồ: ThemeManifest bên dưới,
 * kiểm tra bằng `npx tsx scripts/theme/check-theme.ts [id]` (src/core/theme.ts – validateTheme).
 */
import manifest from '@theme/theme.json';
import type { Tier } from '../core/types';
import type { ThemeManifest, ThemeSeabed, ThemeUnlock, ThemeWater } from './manifest';

export type { ThemeManifest, ThemeRegion, ThemeSeabed, ThemeUnlock, ThemeWater } from './manifest';

export const THEME = manifest as ThemeManifest;
export const THEME_REGION_IDS: readonly string[] = THEME.regions.map((r) => r.id);
const REGION = new Map(THEME.regions.map((r) => [r.id, r]));

/** Màu mặc định khi chủ đề không khai báo (nước trong xanh, đáy cát sáng). */
export const DEFAULT_WATER: ThemeWater = { shallow: '#3FC1D9', deep: '#0F5C8C', haze: '#bdf3ff' };
export const DEFAULT_SEABED: ThemeSeabed = { sandTop: '#efe2bf', sandBot: '#8fa39a', rock: '#7d8a8c', plant: '#3f9a6b', coral: ['#f08a6c', '#c86bd0', '#f2c14e', '#68c3a9'] };

/** Màu nước của vùng (vùng lạ / không khai báo → màu mặc định). */
export function regionWater(id: string): ThemeWater {
  return REGION.get(id)?.water ?? DEFAULT_WATER;
}

/** Màu đáy cho môi trường dự phòng của vùng. */
export function regionSeabed(id: string): ThemeSeabed {
  const s = REGION.get(id)?.seabed;
  return s && s.coral?.length ? s : s ? { ...s, coral: DEFAULT_SEABED.coral } : DEFAULT_SEABED;
}

/** Bảng màu nước mọi vùng của chủ đề (thay cho bảng cứng REGION_WATER trong style-bible). */
export const THEME_WATER: Record<string, ThemeWater> = Object.fromEntries(THEME.regions.map((r) => [r.id, regionWater(r.id)]));

/** Vị trí vùng trên bản đồ (null = chủ đề không khai báo → giao diện tự xếp). */
export function regionMapPoint(id: string): { lon: number; lat: number; label: 'above' | 'below' } | null {
  const m = REGION.get(id)?.map;
  return m ? { lon: m.lon, lat: m.lat, label: m.label ?? 'above' } : null;
}

/** Điều kiện mở vùng (null = mở sẵn). Vùng mặc định luôn mở. */
export function regionUnlock(id: string): ThemeUnlock | null {
  if (id === THEME.defaultRegion) return null;
  return REGION.get(id)?.unlock ?? null;
}

/** Điều kiện mở tầng (null = mở sẵn). */
export function tierUnlock(tier: Tier): ThemeUnlock | null {
  return THEME.tiers[String(tier) as '1' | '2' | '3']?.unlock ?? null;
}

/** Vùng mặc định của chủ đề (vùng đầu tiên nếu defaultRegion sai). */
export const THEME_DEFAULT_REGION: string = REGION.has(THEME.defaultRegion) ? THEME.defaultRegion : (THEME.regions[0]?.id ?? THEME.defaultRegion);
