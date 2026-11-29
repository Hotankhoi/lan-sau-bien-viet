/** Tiện ích dùng chung của mảng lớp học / tin cậy (luồng I): địa chỉ, sao chép, tải file, hộp xác nhận, ảnh. */
import { getLang, t } from '../../core/i18n';
import { editionPath } from '../../core/lang';
import type { NicknameReason } from '../../core/filter';
import { NICKNAME_MAX, NICKNAME_MIN } from '../../core/types';
import { stripParams } from '../../core/class/url';
import { Sound } from '../../systems/Audio';
import { toast } from '../Hud';
import { h } from '../dom';

/** Gốc giao diện (#ui) cho thông báo khi không có UiCtx (nút trên thẻ nhanh Sổ tay). */
export function uiRoot(): HTMLElement {
  return document.getElementById('ui') ?? document.body;
}

/** Xóa tham số giai đoạn 2 (?join, ?mode=…, ?challenge…) khỏi thanh địa chỉ, giữ test=1, backend=fake. */
export function clearOwnParams(): void {
  try {
    const { pathname, search, hash } = window.location;
    const cur = pathname + search + hash;
    const next = stripParams(cur);
    if (next !== cur) window.history.replaceState(window.history.state, '', next);
  } catch {
    /* trình duyệt chặn history – bỏ qua */
  }
}

/** Địa chỉ gốc của game (có base của GitHub Pages), không kèm tham số – để tạo link chia sẻ. Theo ngôn ngữ đang dùng: tiếng Anh → bản <base>en/. */
export function appBase(): string {
  return window.location.origin + editionPath(import.meta.env.BASE_URL, getLang());
}

/**
 * Sao chép chữ vào bộ nhớ tạm. Không được (trình duyệt chặn) → hiện hộp có ô chữ để em tự chép.
 * Không gửi gì đi đâu.
 */
export async function copyText(text: string, okMsg: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(uiRoot(), okMsg, 'good');
    return;
  } catch {
    /* dùng hộp chép tay */
  }
  showCopyBox(text);
}

export function showCopyBox(text: string): HTMLElement {
  const input = h('input', { class: 'lb-input cls-copy-input', type: 'text', readonly: true, value: text, 'aria-label': t('class.copy.label'), onfocus: () => input.select() });
  const close = () => {
    modal.remove();
    window.removeEventListener('keydown', onKey, true);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  const modal: HTMLElement = h(
    'div',
    { class: 'modal cls-copy-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('class.copy.title'), onclick: (e: Event) => e.target === modal && close() },
    h(
      'div',
      { class: 'panel glass cls-panel' },
      h('h3', {}, t('class.copy.title')),
      h('p', {}, t('class.copy.hint')),
      input,
      h('div', { class: 'cls-actions' }, h('button', { class: 'btn primary', onclick: close }, t('class.common.close'))),
    ),
  );
  window.addEventListener('keydown', onKey, true);
  uiRoot().appendChild(modal);
  input.focus();
  input.select();
  return modal;
}

/** Tải canvas về máy dạng PNG (thẻ <a download>). Không đăng lên mạng xã hội. */
export function downloadCanvas(canvas: HTMLCanvasElement, fileName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const go = (href: string, revoke: boolean) => {
      const a = h('a', { href, download: fileName, style: 'display:none' });
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revoke) setTimeout(() => URL.revokeObjectURL(href), 10_000);
      resolve();
    };
    try {
      canvas.toBlob((blob) => {
        if (blob) go(URL.createObjectURL(blob), true);
        else {
          try {
            go(canvas.toDataURL('image/png'), false);
          } catch (e) {
            reject(e);
          }
        }
      }, 'image/png');
    } catch (e) {
      reject(e);
    }
  });
}

/** Tải ảnh (dataURL hoặc đường dẫn cùng nguồn). */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

/** Hộp xác nhận (Esc/bấm ra ngoài = hủy). */
export function confirmDialog(o: { title: string; body: (string | HTMLElement)[]; ok: string; cancel: string; danger?: boolean; cls?: string }): Promise<boolean> {
  return new Promise((resolve) => {
    const done = (v: boolean) => {
      modal.remove();
      window.removeEventListener('keydown', onKey, true);
      resolve(v);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        done(false);
      }
    };
    const okBtn = h('button', { class: `btn ${o.danger ? 'cls-danger' : 'primary'} cls-confirm-ok`, onclick: () => (Sound.ui(), done(true)) }, o.ok);
    const modal: HTMLElement = h(
      'div',
      { class: `modal cls-confirm ${o.cls ?? ''}`, role: 'alertdialog', 'aria-modal': 'true', 'aria-label': o.title, onclick: (e: Event) => e.target === modal && done(false) },
      h(
        'div',
        { class: 'panel glass cls-panel' },
        h('h3', {}, o.title),
        o.body.map((b) => (typeof b === 'string' ? h('p', {}, b) : b)),
        h('div', { class: 'cls-actions' }, h('button', { class: 'btn cls-confirm-cancel', onclick: () => (Sound.ui(), done(false)) }, o.cancel), okBtn),
      ),
    );
    window.addEventListener('keydown', onKey, true);
    uiRoot().appendChild(modal);
    okBtn.focus({ preventScroll: true });
  });
}

/** Vẽ chữ xuống dòng trong khung rộng `maxW` (canvas), trả y dòng cuối. */
export function wrapText(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines = 3): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      y += lineH;
      lines++;
      line = words[i];
      if (lines >= maxLines - 1) {
        line = words.slice(i).join(' ');
        break;
      }
    } else line = test;
  }
  if (line) g.fillText(line, x, y);
  return y;
}

/** Hình chữ nhật bo góc (canvas) */
export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + hh, r);
  g.arcTo(x + w, y + hh, x, y + hh, r);
  g.arcTo(x, y + hh, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export const CARD_FONT = "'Be Vietnam Pro', system-ui, sans-serif";

/** Lý do biệt danh bị từ chối (src/core/filter.ts) → câu nhắc. */
export function nickMsg(r: NicknameReason): string {
  switch (r) {
    case 'too_short':
      return t('class.nick.tooShort', { n: NICKNAME_MIN });
    case 'too_long':
      return t('class.nick.tooLong', { n: NICKNAME_MAX });
    case 'invalid_chars':
      return t('class.nick.invalidChars');
    case 'blocked':
      return t('class.nick.blocked');
  }
}

/** Bỏ các phần tử rỗng (null/false) để truyền vào Element.append. */
export function present(...xs: (Node | string | null | undefined | false)[]): (Node | string)[] {
  return xs.filter((x): x is Node | string => x !== null && x !== undefined && x !== false);
}
