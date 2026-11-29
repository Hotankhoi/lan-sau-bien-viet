/**
 * Cấu hình Firebase (mục 6.2, điểm dừng 2).
 *
 * Cấu hình WEB của Firebase được phép nằm trong code client (đây không phải bí mật). Bảo mật dựa vào
 * firestore.rules, không dựa vào việc giấu cấu hình. TUYỆT ĐỐI không đặt khóa service account hay bí mật nào ở đây.
 *
 * FIREBASE_CONFIG = null → chưa có project Firebase: các tính năng lớp học hiện "Chưa kết nối máy chủ lớp học",
 * phần chơi một mình vẫn chạy bình thường. Khi nhóm tạo project xong, dán cấu hình web vào đây (xem docs/HUONG_DAN_KY_THUAT.md).
 */
export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export const FIREBASE_CONFIG: FirebaseWebConfig | null = null;

/** Emulator Suite trên máy (build với VITE_FIREBASE_EMULATOR=1). Dự án "demo-…" không chạm tới Firebase thật. */
export const EMULATOR = {
  projectId: 'demo-lan-sau',
  firestoreHost: '127.0.0.1',
  firestorePort: 8080,
  authUrl: 'http://127.0.0.1:9099',
} as const;
