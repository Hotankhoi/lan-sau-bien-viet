/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** "1" = build dùng Firebase Emulator Suite trên máy (chỉ cho kiểm thử, không bao giờ deploy) */
  readonly VITE_FIREBASE_EMULATOR?: string;
}
