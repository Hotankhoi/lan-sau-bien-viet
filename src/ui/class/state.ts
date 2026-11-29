/**
 * Nối giao diện lớp học với backend (chỉ qua ClassBackend – src/services, không import firebase) + đồng bộ tiến trình.
 * Đồng bộ không chặn giao diện: lỗi mạng → im lặng, lần sau (sau lượt lặn / lúc mở game) gửi lại.
 */
import { SPECIES_BY_ID } from '../../data/types';
import { applySynced, computeSync, linkStatus } from '../../core/class/sync';
import { Save } from '../../systems/Save';
import { TEST_MODE } from '../../systems/testFlag';
import { backendConfigured, getBackend, type ClassBackend } from '../../services';

/** Backend dùng được, hoặc null (chưa có cấu hình Firebase / không tải được). Không tạo danh tính. */
export async function usableBackend(): Promise<ClassBackend | null> {
  if (!backendConfigured()) return null;
  try {
    const b = await getBackend();
    return b.available ? b : null;
  } catch {
    return null;
  }
}

/**
 * uid ẩn danh hiện tại của học sinh. Chỉ tạo/khôi phục danh tính khi máy đã có liên kết lớp
 * (người chỉ chơi một mình không bao giờ bị tạo tài khoản ẩn danh).
 */
export async function studentUid(b: ClassBackend): Promise<string | null> {
  const now = b.studentUid();
  if (now || !Save.data.classLink) return now;
  try {
    return await b.ensureStudent();
  } catch {
    return null;
  }
}

/** Liên kết lớp còn dùng được trên máy này không ('ok' | 'stale' | 'none'). */
export async function currentLinkStatus(b: ClassBackend): Promise<'none' | 'stale' | 'ok'> {
  const link = Save.data.classLink;
  if (!link) return 'none';
  return linkStatus(link, await studentUid(b));
}

let inflight: Promise<void> | null = null;
let again = false;

/** Gửi tiến trình lên lớp (nếu đã vào lớp và uid khớp). Gọi chồng nhau → gộp, gửi thêm một lần sau cùng. */
export function syncSoon(): Promise<void> {
  if (inflight) {
    again = true;
    return inflight;
  }
  inflight = (async () => {
    try {
      do {
        again = false;
        await syncOnce();
      } while (again);
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Đợi lần đồng bộ đang chạy (nếu có) xong – trang "Lớp của em" gọi trước khi đọc tổng điểm của lớp. */
export function syncIdle(): Promise<void> {
  return inflight ?? Promise.resolve();
}

async function syncOnce(): Promise<void> {
  const link = Save.data.classLink;
  if (!link) return;
  const b = await usableBackend();
  if (!b) return;
  if ((await currentLinkStatus(b)) !== 'ok') return;
  const p = computeSync(Save.data, link, (id) => SPECIES_BY_ID.has(id));
  try {
    await b.syncProgress(link.classId, p);
  } catch {
    return; // lỗi mạng / lớp đã bị xóa → im lặng, lần sau thử lại (trang "Lớp của em" sẽ báo nếu lớp không còn)
  }
  Save.update((d) => {
    if (d.classLink && d.classLink.classId === link.classId && d.classLink.uid === link.uid) d.classLink = applySynced(d.classLink, p);
  });
}

// ---------------------------------------------------------------------------
// Nhật ký cổ vũ trên máy này (mỗi mốc một lần) – localStorage, chỉ id lớp → mốc, không có thông tin cá nhân.
// ---------------------------------------------------------------------------

const CHEER_KEY = TEST_MODE ? 'lan-sau-cheer-v1_test' : 'lan-sau-cheer-v1';

export function readCheerLog(): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(CHEER_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function writeCheerLog(log: Record<string, number>): void {
  try {
    window.localStorage.setItem(CHEER_KEY, JSON.stringify(log));
  } catch {
    /* bỏ qua: chỉ mất giới hạn "mỗi mốc một lần" trên máy này */
  }
}
