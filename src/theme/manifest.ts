/**
 * Lược đồ chủ đề (mục 7, TR5 – khung dùng lại): chỉ KIỂU, không đọc file → dùng được ở mọi nơi (engine, kiểm tra
 * chủ đề src/core/theme.ts, script Node). Dữ liệu thật: src/themes/<id>/theme.json, đọc qua src/theme/index.ts.
 */
import type { Tier } from '../core/types';

/** Màu nước của vùng (nền cảnh lặn, ảnh thử) – mã hex. */
export interface ThemeWater {
  shallow: string;
  deep: string;
  /** màu vực thẳm (tầng 3); không có thì engine tự tối dần */
  abyss?: string;
  /** màu sương nước / tia nắng */
  haze: string;
}

/** Màu đáy + vật thể của môi trường DỰ PHÒNG (vùng chưa có thư mục environment/<vùng>/). */
export interface ThemeSeabed {
  sandTop: string;
  sandBot: string;
  rock: string;
  plant: string;
  /** màu các cụm san hô/vật thể nhiều màu (1–6 màu) */
  coral: string[];
}

/** Điều kiện mở khóa (vùng hoặc tầng). Không có = mở sẵn. */
export interface ThemeUnlock {
  /** số loài đã ghi nhận (mọi vùng) tối thiểu */
  species?: number;
  /** cấp nâng cấp tối thiểu: id nâng cấp (src/config.ts UPGRADES) → cấp */
  upgrades?: Record<string, number>;
}

export interface ThemeRegion {
  id: string;
  /** các tầng lặn có trong vùng (engine hỗ trợ 1–3) */
  tiers: Tier[];
  /** màu nước (tùy chọn – mặc định màu nước trong xanh) */
  water?: ThemeWater;
  /** màu đáy của môi trường dự phòng (tùy chọn) */
  seabed?: ThemeSeabed;
  /** vị trí trên bản đồ (kinh độ, vĩ độ); label: nhãn tên vùng nằm trên (mặc định) hay dưới chấm */
  map?: { lon: number; lat: number; label?: 'above' | 'below' };
  /** điều kiện mở vùng (tùy chọn – không có = mở sẵn) */
  unlock?: ThemeUnlock;
}

export interface ThemeManifest {
  /** trùng tên thư mục src/themes/<id> */
  id: string;
  /** phiên bản lược đồ chủ đề (tăng khi engine đổi lược đồ) */
  schema: 1;
  /** vùng mở sẵn khi vào game */
  defaultRegion: string;
  regions: ThemeRegion[];
  /** độ sâu (m) của từng tầng – chữ hiển thị ở i18n theme.tier.<n>; unlock: điều kiện mở tầng này ở mọi vùng */
  tiers: Record<'1' | '2' | '3', { depthTop: number; depthBottom: number; unlock?: ThemeUnlock }>;
  /** biểu tượng của từng hệ sinh thái (ecosystems.json) */
  ecosystemIcons: Record<string, string>;
}
