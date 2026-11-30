/**
 * Cấu hình Firebase (mục 6.2, điểm dừng 2).
 *
 * Cấu hình WEB của Firebase được phép nằm trong code client (đây không phải bí mật). Bảo mật dựa vào
 * firestore.rules, không dựa vào việc giấu cấu hình. TUYỆT ĐỐI không đặt khóa service account hay bí mật nào ở đây.
 *
 * Dự án `lansau-cc9d8` do nhóm tạo (gói Spark). Không có `measurementId` vì game không dùng Analytics.
 * Đặt lại FIREBASE_CONFIG = null → các tính năng lớp học hiện "Chưa kết nối máy chủ lớp học", phần chơi một mình vẫn chạy bình thường
 * (xem docs/HUONG_DAN_KY_THUAT.md mục 7.6).
 */
export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export const FIREBASE_CONFIG: FirebaseWebConfig | null = {
  apiKey: 'AIzaSyDWtXYJAy1t1ZhLBcyak-iiWjW9yuBiChQ',
  authDomain: 'lansau-cc9d8.firebaseapp.com',
  projectId: 'lansau-cc9d8',
  storageBucket: 'lansau-cc9d8.firebasestorage.app',
  messagingSenderId: '539249386251',
  appId: '1:539249386251:web:6eacfb4927e1305830b80e',
};

/** Emulator Suite trên máy (build với VITE_FIREBASE_EMULATOR=1). Dự án "demo-…" không chạm tới Firebase thật. */
export const EMULATOR = {
  projectId: 'demo-lan-sau',
  firestoreHost: '127.0.0.1',
  firestorePort: 8080,
  authUrl: 'http://127.0.0.1:9099',
} as const;
