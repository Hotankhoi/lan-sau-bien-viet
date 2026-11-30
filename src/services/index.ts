/**
 * Điểm vào duy nhất của backend lớp học. Giao diện chỉ gọi getBackend() (không import firebase trực tiếp).
 * SDK Firebase được tải lười (import động) khi lần đầu cần → người chỉ chơi một mình không tải phần này.
 *
 * Thứ tự chọn:
 *  1. ?test=1&backend=fake  → bản giả trong trình duyệt (MemoryBackend + localStorage) – chỉ cho kiểm thử
 *  2. build có VITE_FIREBASE_EMULATOR=1 → Firebase Emulator Suite trên máy (127.0.0.1)
 *  3. ?test=1 → không bao giờ chạm máy chủ thật (bộ lưu kiểm thử có tiến trình giả, không được gửi lên lớp thật) → "unavailable"
 *  4. FIREBASE_CONFIG khác null → Firebase thật
 *  5. còn lại → "unavailable" (giao diện báo chưa kết nối máy chủ lớp học)
 */
import { TEST_MODE } from '../systems/testFlag';
import { FIREBASE_CONFIG as CONFIG } from './config';
import { unavailableBackend } from './unavailable';
import type { ClassBackend } from './types';

export type { ClassBackend } from './types';
export { BackendError, isBackendError } from './types';

const EMULATOR_BUILD = import.meta.env.VITE_FIREBASE_EMULATOR === '1';
const LIVE_CONFIG = TEST_MODE ? null : CONFIG;

function wantsFake(): boolean {
  if (!TEST_MODE) return false;
  try {
    return new URLSearchParams(window.location.search).get('backend') === 'fake';
  } catch {
    return false;
  }
}

/** Có backend dùng được không (đồng bộ – để quyết định hiện nút/thông báo mà không phải tải SDK). */
export function backendConfigured(): boolean {
  return wantsFake() || EMULATOR_BUILD || !!LIVE_CONFIG;
}

let cached: Promise<ClassBackend> | null = null;

export function getBackend(): Promise<ClassBackend> {
  if (!cached) cached = pick().catch(() => unavailableBackend());
  return cached;
}

async function pick(): Promise<ClassBackend> {
  if (wantsFake()) return (await import('./memory')).createBrowserFakeBackend();
  if (EMULATOR_BUILD) return (await import('./firebase')).createFirebaseBackend({ emulator: true });
  if (LIVE_CONFIG) return (await import('./firebase')).createFirebaseBackend({ emulator: false, config: LIVE_CONFIG });
  return unavailableBackend();
}

/** Chỉ cho test: thay backend (ví dụ MemoryBackend). */
export function __setBackendForTest(b: ClassBackend | null): void {
  cached = b ? Promise.resolve(b) : null;
}
