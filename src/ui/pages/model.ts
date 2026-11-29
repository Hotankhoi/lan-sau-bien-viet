/**
 * Dữ liệu cho các trang của luồng E (không DOM, có test): người thẩm định, nguồn từng loài, danh sách gói.
 */
import { t } from '../../core/i18n';
import { PROJECT_SOURCES, RED_BOOK_SOURCE_TITLE } from '../../core/species';
import type { SourceRef } from '../../core/types';

/** Tên nguồn để hiện: "Sách Đỏ Việt Nam" (nguồn chung) → bản dịch theo ngôn ngữ đang chọn; nguồn khác giữ nguyên tên gốc. */
export const sourceTitle = (s: SourceRef): string => (s.title === RED_BOOK_SOURCE_TITLE ? t('journal.detail.srcRedBook') : s.title);
import type { RegionId, Species } from '../../data/types';

// ---------------------------------------------------------------------------
// Người thẩm định (src/themes/bien-viet/reviewers.json)
// ---------------------------------------------------------------------------

/**
 * Định dạng src/themes/bien-viet/reviewers.json:
 *   { "global": null | "Tên" | { "name": "…", "role": "…", "date": "YYYY-MM-DD" },
 *     "species": { "<id loài>": "Tên" | { "name": "…", "role": "…", "date": "…" } } }
 * Chỉ điền khi người thẩm định thật (giáo viên bộ môn, chuyên gia) đã đồng ý ghi tên. Để trống → "Đang chờ thẩm định".
 */
export interface Reviewer {
  name: string;
  role?: string;
  date?: string;
}
export interface ReviewersFile {
  global?: unknown;
  species?: Record<string, unknown>;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Chuẩn hóa một mục người thẩm định; rỗng/sai kiểu → null (không bao giờ tự điền tên). */
export function normalizeReviewer(r: unknown): Reviewer | null {
  if (typeof r === 'string') return r.trim() ? { name: r.trim() } : null;
  if (!r || typeof r !== 'object') return null;
  const o = r as Record<string, unknown>;
  const name = str(o.name);
  if (!name) return null;
  const out: Reviewer = { name };
  if (str(o.role)) out.role = str(o.role);
  if (str(o.date)) out.date = str(o.date);
  return out;
}

/** Người thẩm định của một loài: riêng loài nếu có, không thì người thẩm định chung, không có → null. */
export function reviewerFor(file: ReviewersFile, speciesId: string): Reviewer | null {
  return normalizeReviewer(file.species?.[speciesId]) ?? normalizeReviewer(file.global);
}

// ---------------------------------------------------------------------------
// Nguồn, ngày cập nhật của từng loài
// ---------------------------------------------------------------------------

/** Nguồn riêng của loài (trường `sources` trong species.json) hoặc nguồn chung của dự án. */
export function speciesSources(sp: Pick<Species, 'sources'>): { sources: SourceRef[]; shared: boolean } {
  const own = (sp.sources ?? []).filter((s) => s && typeof s.title === 'string' && s.title.trim());
  return own.length ? { sources: own, shared: false } : { sources: PROJECT_SOURCES, shared: true };
}

/** Ngày thẩm định gần nhất (trường `lastVerified`, ISO) nếu hợp lệ, không thì null. */
export function lastVerifiedOf(sp: Pick<Species, 'lastVerified'>): Date | null {
  const v = sp.lastVerified;
  if (typeof v !== 'string' || !v.trim()) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Chỉ cho phép liên kết http(s) (không javascript:, data:…). */
export function safeHref(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

export function groupByRegion<T extends { region: RegionId }>(items: readonly T[], regions: readonly { id: RegionId }[]): { region: RegionId; items: T[] }[] {
  return regions.map((r) => ({ region: r.id, items: items.filter((x) => x.region === r.id) })).filter((g) => g.items.length);
}

// ---------------------------------------------------------------------------
// Trang "Các gói" – KHÔNG có giá. Mỗi mục ghi rõ đã có hay dự kiến.
// ---------------------------------------------------------------------------

export type FeatureStatus = 'available' | 'planned';
export interface PackageFeature {
  /** khóa i18n */
  key: string;
  status: FeatureStatus;
}
export interface PackageDef {
  id: 'basic' | 'class' | 'school' | 'exhibit';
  icon: string;
  /** khóa i18n: tên gói, đối tượng */
  nameKey: string;
  forKey: string;
  features: PackageFeature[];
}

const f = (pkg: string, k: string, status: FeatureStatus = 'available'): PackageFeature => ({ key: `pages.packages.${pkg}.f.${k}`, status });
const pkg = (id: PackageDef['id'], icon: string, features: PackageFeature[]): PackageDef => ({ id, icon, nameKey: `pages.packages.${id}.name`, forKey: `pages.packages.${id}.for`, features });

/**
 * "available" = có trong bản game (kiểm lại sau mỗi giai đoạn: GĐ 2 thêm ngân hàng câu hỏi, GĐ 3 thêm tiếng Anh). Agent chính kiểm lại danh sách này
 * khi tích hợp (docs/luong/YEU_CAU_TICH_HOP_E.md); tính năng nào không vào bản gộp thì đổi thành "planned".
 */
export const PACKAGES: PackageDef[] = [
  pkg('basic', '🎒', [f('basic', 'browser'), f('basic', 'content'), f('basic', 'journal'), f('basic', 'goals'), f('basic', 'backup'), f('basic', 'privacy')]),
  pkg('class', '🏫', [f('class', 'all_basic'), f('class', 'classroom'), f('class', 'lesson'), f('class', 'projector'), f('class', 'offline'), f('class', 'teacher_docs'), f('class', 'question_bank')]),
  pkg('school', '🏛️', [
    f('school', 'all_class'),
    f('school', 'prepost'),
    f('school', 'export'),
    f('school', 'sources'),
    f('school', 'reviewed', 'planned'),
    f('school', 'training', 'planned'),
    f('school', 'english'),
  ]),
  pkg('exhibit', '🐠', [f('exhibit', 'projector'), f('exhibit', 'offline'), f('exhibit', 'kiosk', 'planned'), f('exhibit', 'themed', 'planned')]),
];

/** Mọi khóa i18n mà trang "Các gói" dùng (để test bắt khóa thiếu). */
export function packageKeys(): string[] {
  return PACKAGES.flatMap((p) => [p.nameKey, p.forKey, ...p.features.map((x) => x.key)]);
}
