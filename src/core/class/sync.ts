/**
 * Đồng bộ tiến trình học sinh lên lớp (mục 6.3) – LUỒNG I. Hàm thuần, có test (sync.test.ts).
 *
 *  - Gửi: số loài đã ghi nhận, tổng sao cao nhất, danh sách id loài (`found`), phần Điểm Xanh / rác MỚI
 *    kể từ lần đồng bộ trước (`greenTotal − syncedGreen`, `stats.trashTotal − syncedTrash`).
 *  - Mỗi lần gửi tối đa MAX_GREEN_PER_SYNC / MAX_TRASH_PER_SYNC (rules từ chối nếu hơn); phần dư gửi lần sau.
 *  - Chỉ điểm kiếm được SAU khi vào lớp mới cộng cho lớp: lúc vào lớp syncedGreen/syncedTrash = số hiện có.
 *  - Gửi thành công mới cộng synced* (applySynced). Lỗi mạng → giữ nguyên, lần sau gửi lại.
 */
import { MAX_GREEN_PER_SYNC, MAX_TRASH_PER_SYNC, SPECIES_MAX, type ClassLink, type SaveData } from '../types';
import type { ClassView, ProgressSync } from '../../services/types';

/** Phần dữ liệu lưu cần cho việc đồng bộ (không cần cả SaveData trong test). */
export interface SyncSource {
  species: Record<string, { bestStars?: number } | undefined>;
  greenTotal: number;
  stats: { trashTotal: number };
}

/** id loài hợp lệ để gửi lên máy chủ (rules: chuỗi 1–40 ký tự). */
const SPECIES_ID_RE = /^[a-z0-9_]{1,40}$/;

/** Kẹp về số nguyên trong [lo, hi]; không phải số → lo. */
export function clampInt(v: unknown, lo: number, hi: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, Math.floor(v)));
}

/**
 * Tính gói đồng bộ từ dữ liệu lưu + liên kết lớp.
 * @param isKnown loài có trong species.json không (bỏ id lạ, ví dụ từ bản lưu cũ hỏng)
 */
export function computeSync(save: SyncSource, link: Pick<ClassLink, 'syncedGreen' | 'syncedTrash'>, isKnown: (id: string) => boolean = () => true): ProgressSync {
  const found = Object.keys(save.species)
    .filter((id) => SPECIES_ID_RE.test(id) && !!save.species[id] && isKnown(id))
    .sort()
    .slice(0, SPECIES_MAX);
  const stars = found.reduce((sum, id) => sum + clampInt(save.species[id]?.bestStars, 0, 3), 0);
  return {
    speciesCount: found.length,
    stars,
    found,
    greenDelta: clampInt((save.greenTotal ?? 0) - (link.syncedGreen ?? 0), 0, MAX_GREEN_PER_SYNC),
    trashDelta: clampInt((save.stats?.trashTotal ?? 0) - (link.syncedTrash ?? 0), 0, MAX_TRASH_PER_SYNC),
  };
}

/** Sau khi gửi THÀNH CÔNG: cộng phần đã gửi vào synced*. Trả bản mới (không sửa bản cũ). */
export function applySynced<T extends Pick<ClassLink, 'syncedGreen' | 'syncedTrash'>>(link: T, sent: Pick<ProgressSync, 'greenDelta' | 'trashDelta'>): T {
  return { ...link, syncedGreen: link.syncedGreen + Math.max(0, sent.greenDelta), syncedTrash: link.syncedTrash + Math.max(0, sent.trashDelta) };
}

/** Điểm Xanh / rác còn chờ gửi (chưa kẹp) – để biết còn phải gửi tiếp không. */
export function pendingDeltas(save: SyncSource, link: Pick<ClassLink, 'syncedGreen' | 'syncedTrash'>): { green: number; trash: number } {
  return {
    green: Math.max(0, Math.floor((save.greenTotal ?? 0) - (link.syncedGreen ?? 0))),
    trash: Math.max(0, Math.floor((save.stats?.trashTotal ?? 0) - (link.syncedTrash ?? 0))),
  };
}

/**
 * Liên kết lớp mới khi vào lớp. Điểm đang có KHÔNG cộng cho lớp (synced* = số hiện có).
 * Không có thông tin định danh: chỉ id/mã/tên lớp do giáo viên đặt, biệt danh đã qua bộ lọc, uid ẩn danh.
 */
export function newClassLink(view: Pick<ClassView, 'id' | 'joinCode' | 'name'>, nickname: string, uid: string, now: number, save: Pick<SaveData, 'greenTotal'> & { stats: { trashTotal: number } }): ClassLink {
  return {
    classId: view.id,
    joinCode: view.joinCode,
    className: view.name,
    nickname,
    uid,
    joinedAt: now,
    syncedGreen: Math.max(0, Math.floor(save.greenTotal ?? 0)),
    syncedTrash: Math.max(0, Math.floor(save.stats?.trashTotal ?? 0)),
  };
}

/**
 * Trạng thái liên kết lớp trên máy này:
 *  - 'none': chưa vào lớp;
 *  - 'stale': đã vào lớp nhưng uid ẩn danh hiện tại khác uid lúc vào (đổi máy, xóa dữ liệu trình duyệt) → mời vào lại;
 *  - 'ok'.
 */
export function linkStatus(link: Pick<ClassLink, 'uid'> | null | undefined, currentUid: string | null | undefined): 'none' | 'stale' | 'ok' {
  if (!link) return 'none';
  return currentUid && currentUid === link.uid ? 'ok' : 'stale';
}
