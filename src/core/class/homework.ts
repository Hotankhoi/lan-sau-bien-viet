/**
 * Bài về nhà 10 phút (mục 6.4) – LUỒNG I. Hàm thuần, có test.
 * Lặn HOMEWORK_MINUTES phút ở vùng/tầng của đề (bỏ trống/sai → vùng mặc định của chủ đề, tầng 1) rồi làm bài.
 * Trạng thái đang làm lưu tạm trong sessionStorage (chỉ thẻ này): tải lại trang rồi mở lại link → đồng hồ chạy tiếp,
 * không bắt đầu lại từ đầu.
 */
import { HOMEWORK_MINUTES, type QuizSettings, type RegionId, type Tier } from '../types';
import { THEME_DEFAULT_REGION } from '../../theme';

export const HOMEWORK_DEFAULT_PLACE: { region: RegionId; tier: Tier } = { region: THEME_DEFAULT_REGION, tier: 1 };
/** Mở lại link sau khi đã hết giờ quá chừng này → coi là bài mới (không giữ trạng thái cũ mãi). */
export const HOMEWORK_KEEP_MS = 6 * 3600_000;

/** Vùng/tầng lặn của bài về nhà. `tiersOf(region)` trả các tầng của vùng (undefined = vùng không tồn tại). */
export function homeworkPlace(settings: Partial<Pick<QuizSettings, 'region' | 'tier'>> | null | undefined, tiersOf: (r: RegionId) => readonly Tier[] | undefined): { region: RegionId; tier: Tier } {
  const region = settings?.region;
  const tiers = region ? tiersOf(region) : undefined;
  if (!region || !tiers || !tiers.length) return { ...HOMEWORK_DEFAULT_PLACE };
  const tier = settings?.tier;
  return { region, tier: tier && tiers.includes(tier) ? tier : tiers[0] };
}

export interface HomeworkStored {
  key: string;
  /** null = chưa bấm Bắt đầu */
  startedAt: number | null;
  /** loài MỚI ghi nhận trong lúc lặn bài về nhà */
  newSpecies: string[];
  /** đã chuyển sang phần làm bài */
  quizPhase: boolean;
}

export const homeworkKey = (classId: string, quizId: string) => `${classId}|${quizId}`;

/** Đọc trạng thái đã lưu cho đúng bài (`key`); quá hạn / sai định dạng → null. */
export function parseHomeworkStored(raw: unknown, key: string, now: number, minutes: number = HOMEWORK_MINUTES): HomeworkStored | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (o.key !== key) return null;
  const startedAt = typeof o.startedAt === 'number' && Number.isFinite(o.startedAt) ? o.startedAt : null;
  if (startedAt !== null && now - (startedAt + minutes * 60_000) > HOMEWORK_KEEP_MS) return null;
  const newSpecies = Array.isArray(o.newSpecies) ? [...new Set(o.newSpecies.filter((x): x is string => typeof x === 'string' && /^[a-z0-9_]{1,40}$/.test(x)))] : [];
  return { key, startedAt, newSpecies, quizPhase: o.quizPhase === true && startedAt !== null };
}

/** Cộng thêm loài mới (không trùng). */
export function addNewSpecies(list: readonly string[], ids: readonly (string | null | undefined)[]): string[] {
  const out = [...list];
  for (const id of ids) if (id && !out.includes(id)) out.push(id);
  return out;
}
