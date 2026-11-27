/** Chấm sao ảnh (mục 5.3). Hàm thuần, có test. */
import type { BehaviorId, PhotoScoreInput, SpecialKind, Stars } from './types';

/** Vùng trung tâm khung: tâm sinh vật cách tâm khung tối đa 35% nửa đường chéo. */
export const CENTER_ZONE = 0.35;
/** Sinh vật phải chiếm tối thiểu 12% diện tích khung. */
export const MIN_FILL = 0.12;
/** Phải thấy tối thiểu 60% thân trong khung. */
export const MIN_VISIBLE = 0.6;
/** Ngưỡng "cận cảnh" cho điều kiện closeup. */
export const CLOSEUP_FILL = 0.3;

/**
 * 0 sao: không chụp được sinh vật nào.
 * 1 sao: chụp được (sinh vật nhận diện được trong khung).
 * 2 sao: thêm điều kiện nằm ở vùng trung tâm, chiếm ≥ MIN_FILL khung, thấy ≥ MIN_VISIBLE thân.
 * 3 sao: điều kiện 2 sao + đang ở trạng thái "hành vi đặc biệt". Loài không có điều kiện đặc biệt → tối đa 2 sao.
 */
export function scorePhoto(i: PhotoScoreInput): Stars {
  if (!i.captured) return 0;
  const two = i.centerOffset <= CENTER_ZONE && i.fill >= MIN_FILL && i.visibleFrac >= MIN_VISIBLE;
  if (!two) return 1;
  if (i.hasSpecial && i.specialActive) return 3;
  return 2;
}

/**
 * Điều kiện ảnh 3 sao theo kiểu hành vi sẵn có trong species.json (luật chơi, không phải dữ liệu khoa học).
 * Mỗi kiểu hành vi đều có một điều kiện → mọi loài đều đạt được 3 sao.
 */
export const SPECIAL_BY_BEHAVIOR: Record<BehaviorId, SpecialKind> = {
  shy: 'calm',
  school: 'group',
  wander: 'side',
  curious: 'approach',
  fast_pass: 'steady',
  drift: 'closeup',
  static: 'closeup',
  camouflage: 'closeup',
  buried: 'emerged',
  deep_glow: 'lit',
};

export function specialFor(behavior: BehaviorId): SpecialKind | undefined {
  return SPECIAL_BY_BEHAVIOR[behavior];
}

/** Số sao tối đa của một loài */
export function maxStarsFor(behavior: BehaviorId): 2 | 3 {
  return specialFor(behavior) ? 3 : 2;
}
