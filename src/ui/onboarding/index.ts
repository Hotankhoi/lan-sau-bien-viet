/**
 * Màn hướng dẫn lần đầu (~30 giây, có nút bỏ qua, chỉ hiện một lần) và gợi ý xoay ngang (mục 5.2)
 * – LUỒNG B sở hữu thư mục src/ui/onboarding/.
 */
import './onboarding.css';
import type { UiCtx } from '../ctx';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { isTouchDevice, preferTouchHints } from '../../game/input';
import { t } from '../../core/i18n';
import { artUrl, h } from '../dom';

/** Mỗi trang tự chuyển sau chừng này mili giây (5 trang ≈ 30 giây). */
export const PAGE_MS = 6000;

interface Page {
  id: 'swim' | 'photo' | 'slow' | 'trash' | 'coral';
  /** hình minh họa: hình vẽ loài (artUrl) hoặc biểu tượng */
  art?: string;
  icon?: string;
  /** trang có hai bản chữ: bàn phím / cảm ứng */
  device?: boolean;
}

const PAGES: Page[] = [
  { id: 'swim', icon: '🤿', device: true },
  { id: 'photo', art: 'ca_khoang_co', device: true },
  { id: 'slow', art: 'rua_doi_moi' },
  { id: 'trash', icon: '🧴♻️' },
  { id: 'coral', icon: '🪸' },
];

let open = false;

/** Hiện hướng dẫn lần đầu nếu chưa xem (Save.data.onboardingDone). Promise xong khi xem xong/bỏ qua. */
export function maybeOnboarding(ctx: UiCtx): Promise<void> {
  if (Save.data.onboardingDone || open) return Promise.resolve();
  open = true;
  return new Promise((resolve) => {
    const touch = preferTouchHints();
    let page = 0;
    let timer: number | undefined;
    const titleId = 'onb-title';
    const art = h('div', { class: 'onb-art', 'aria-hidden': 'true' });
    const heading = h('h2', { id: titleId });
    const text = h('p', { class: 'onb-text' });
    const counter = h('div', { class: 'onb-count' });
    const dots = h(
      'div',
      { class: 'onb-dots', 'aria-hidden': 'true' },
      PAGES.map(() => h('i')),
    );
    const bar = h('i');
    const next = h('button', { class: 'btn primary onb-next', onclick: () => go(page + 1) });
    const skip = h('button', { class: 'btn ghost onb-skip', onclick: () => finish() }, t('controls.onboarding.skip'));
    const box = h(
      'div',
      { class: 'onb glass', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      h('div', { class: 'onb-head' }, h('span', { class: 'onb-kicker' }, t('controls.onboarding.title')), counter, skip),
      art,
      heading,
      text,
      h('div', { class: 'onb-timer' }, bar),
      h('div', { class: 'onb-foot' }, dots, next),
    );
    const wrap = h('div', { class: 'onb-wrap' }, box);

    const render = () => {
      const p = PAGES[page];
      art.textContent = '';
      if (p.art) art.appendChild(h('div', { class: 'onb-frame' }, h('img', { src: artUrl(p.art), alt: '' })));
      else art.appendChild(h('span', { class: 'onb-icon' }, p.icon ?? ''));
      heading.textContent = t(`controls.onboarding.${p.id}.title`);
      text.textContent = t(`controls.onboarding.${p.id}.${p.device ? (touch ? 'touch' : 'keys') : 'text'}`);
      counter.textContent = t('controls.onboarding.page', { n: page + 1, total: PAGES.length });
      next.textContent = page === PAGES.length - 1 ? t('controls.onboarding.start') : t('controls.onboarding.next');
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === page));
      box.dataset.page = String(page);
      // thanh thời gian chạy lại từ đầu mỗi trang
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = '';
      bar.style.animationDuration = `${PAGE_MS}ms`;
      clearTimeout(timer);
      timer = window.setTimeout(() => go(page + 1), PAGE_MS);
    };
    function go(n: number) {
      Sound.ui();
      if (n >= PAGES.length) return finish();
      page = n;
      render();
    }
    function finish() {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
      Save.update((d) => (d.onboardingDone = true));
      wrap.remove();
      open = false;
      resolve();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(page + 1);
      } else if (e.key === 'ArrowLeft' && page > 0) {
        e.preventDefault();
        go(page - 1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    ctx.root.appendChild(wrap);
    render();
    next.focus();
  });
}

let rotateInstalled = false;

/** Gợi ý xoay ngang khi màn hình dọc trên thiết bị cảm ứng: dải nhỏ có nút đóng, không chặn chơi. */
export function installRotateHint(root: HTMLElement): void {
  if (rotateInstalled || !isTouchDevice() || typeof window.matchMedia !== 'function') return;
  rotateInstalled = true;
  const mq = window.matchMedia('(orientation: portrait)');
  let dismissed = false;
  let hideT: number | undefined;
  const hint = h(
    'div',
    { class: 'rotate-hint glass', role: 'status', hidden: true },
    h('span', { class: 'rh-icon', 'aria-hidden': 'true' }, '📱↻'),
    h('span', { class: 'rh-text' }, t('controls.rotate.text')),
    h(
      'button',
      {
        class: 'btn icon rh-close',
        'aria-label': t('controls.rotate.close'),
        title: t('controls.rotate.close'),
        onclick: () => {
          dismissed = true;
          hide();
        },
      },
      '✕',
    ),
  );
  const hide = () => {
    clearTimeout(hideT);
    hint.hidden = true;
  };
  const sync = () => {
    if (dismissed || !mq.matches) return hide();
    hint.hidden = false;
    clearTimeout(hideT);
    // tự ẩn sau 12 giây; xoay lại màn dọc thì hiện lại
    hideT = window.setTimeout(hide, 12000);
  };
  root.appendChild(hint);
  if (typeof mq.addEventListener === 'function') mq.addEventListener('change', sync);
  else mq.addListener(sync);
  sync();
}
