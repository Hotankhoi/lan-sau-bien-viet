/**
 * PWA: đăng ký service worker của vite-plugin-pwa (registerType "prompt").
 *  - Có bản mới → dải "Có bản mới – tải lại" (Tải lại = kích hoạt bản mới rồi tải lại trang; Để sau = ẩn dải).
 *  - Lần đầu cache xong → toast "Đã sẵn sàng chơi khi mất mạng".
 * Khi chạy `npm run dev`, virtual:pwa-register là hàm rỗng (không có service worker) → không làm gì, không lỗi.
 */
import { registerSW } from 'virtual:pwa-register';
import { t } from '../../core/i18n';
import { h } from '../dom';
import type { UiCtx } from '../ctx';

let registered = false;

export function registerPwa(ctx: UiCtx): void {
  if (registered) return;
  registered = true;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  let bar: HTMLElement | null = null;
  try {
    const updateSW = registerSW({
      onNeedRefresh() {
        if (bar?.isConnected) return;
        const reload = h(
          'button',
          {
            class: 'btn primary pwa-reload',
            onclick: () => {
              reload.setAttribute('disabled', '');
              // gửi SKIP_WAITING cho bản mới; trang tự tải lại khi bản mới nắm quyền điều khiển
              updateSW(true).catch(() => window.location.reload());
            },
          },
          t('lesson.pwa.reload'),
        );
        bar = h(
          'div',
          { class: 'pwa-bar glass', role: 'status' },
          h('span', { class: 'pwa-msg' }, t('lesson.pwa.update')),
          reload,
          h('button', { class: 'btn ghost pwa-later', onclick: () => bar?.remove() }, t('lesson.pwa.later')),
        );
        ctx.root.appendChild(bar);
      },
      onOfflineReady() {
        ctx.toast(t('lesson.pwa.offlineReady'), 'good');
      },
      onRegisterError(e: unknown) {
        console.warn('[PWA] Không đăng ký được service worker:', e);
      },
    });
  } catch (e) {
    console.warn('[PWA] Không đăng ký được service worker:', e);
  }
}
