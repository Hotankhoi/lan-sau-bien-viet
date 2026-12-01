/**
 * Màn "So sánh: Trong game – Ngoài đời" và trang "Nguồn ảnh" (mục 5.9) – LUỒNG C sở hữu thư mục src/ui/compare/.
 *
 * Ảnh thật nằm ở public/species/ (script scripts/images/fetch-species-images.ts), ghi nguồn trong
 * src/themes/bien-viet/image-credits.json. Ảnh chỉ được tải khi mở màn (thẻ <img loading="lazy"> tạo lúc mở).
 */
import creditsJson from '@theme/image-credits.json';
import { SPECIES_BY_ID, SPECIES, sciName } from '../../data/types';
import type { ImageCredit } from '../../core/types';
import { isUnverified, toSpeciesView } from '../../core/species';
import { maxStarsFor } from '../../core/photoScore';
import { t } from '../../core/i18n';
import { Save } from '../../systems/Save';
import { photoImg } from '../photoImg';
import { h, artUrl, stars } from '../dom';
import type { UiCtx } from '../ctx';
import './compare.css';

const CREDITS = creditsJson as ImageCredit[];
const CREDIT_BY_ID = new Map(CREDITS.map((c) => [c.speciesId, c]));

/** Mục ghi nguồn ảnh thật của loài (undefined = chưa có ảnh hợp lệ). */
export function creditFor(speciesId: string): ImageCredit | undefined {
  return CREDIT_BY_ID.get(speciesId);
}

/** Đường dẫn ảnh trong public/ theo base của trang (GitHub Pages: /lan-sau-bien-viet/). */
export function publicUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

/** Chỉ nhận link https tuyệt đối (dữ liệu ghi nguồn lấy từ API bên ngoài). */
function safeHref(u: string): string | null {
  return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : null;
}

/** Thẻ <a> mở tab mới an toàn; link không hợp lệ → chỉ hiện chữ. */
function extLink(href: string, text: string, cls = '', title?: string): HTMLElement {
  const safe = safeHref(href);
  if (!safe) return h('span', { class: cls }, text);
  return h('a', { class: cls, href: safe, target: '_blank', rel: 'noopener noreferrer', title }, text);
}

/** Khung "Ngoài đời": ảnh thật tải lười; thiếu ảnh / lỗi tải → chữ "Chưa có ảnh thật – đang cập nhật". */
function realMedia(speciesId: string, name: string, credit: ImageCredit | undefined, file: 'file' | 'thumb' = 'file'): HTMLElement {
  const box = h('div', { class: 'cmp-media real' });
  const none = () => h('div', { class: 'cmp-none' }, t('compare.noReal'));
  if (!credit) {
    box.appendChild(none());
    box.classList.add('empty');
    return box;
  }
  const img = h('img', { src: publicUrl(credit[file]), alt: t('compare.realAlt', { name }), loading: 'lazy', decoding: 'async' });
  img.addEventListener(
    'error',
    () => {
      img.remove();
      box.classList.add('empty');
      box.appendChild(none());
    },
    { once: true },
  );
  box.appendChild(img);
  box.dataset.species = speciesId;
  return box;
}

interface OpenOpts {
  /** mở tự động sau thẻ "Ghi nhận loài mới" → có ô "Không tự hiện nữa" */
  auto?: boolean;
}

/** Danh sách các màn so sánh đang mở (để Esc/nút đóng gọi đúng hàm, Sổ tay đóng được). */
const open: { el: HTMLElement; close: () => void }[] = [];

/** Đóng lớp so sánh / nguồn ảnh trên cùng. Trả về false nếu không có lớp nào. */
export function closeTopCompare(): boolean {
  const top = open[open.length - 1];
  if (!top) return false;
  top.close();
  return true;
}

/** Đóng mọi lớp so sánh (khi đóng Sổ tay hay rời lượt lặn). */
export function closeAllCompare(): void {
  while (open.length) open[open.length - 1].close();
}

/** Bắt phím khi lớp phủ đang mở: Esc đóng; chặn phím tắt của game (Tab/J/P) để không mở/đóng màn khác bên dưới. */
function onKey(e: KeyboardEvent) {
  if (!open.length) return;
  if (e.code === 'Escape') {
    e.preventDefault();
    e.stopImmediatePropagation();
    closeTopCompare();
    return;
  }
  if (['Tab', 'KeyJ', 'KeyP', 'Space'].includes(e.code)) e.stopImmediatePropagation();
}
let keyHooked = false;
function hookKeys() {
  if (keyHooked) return;
  keyHooked = true;
  window.addEventListener('keydown', onKey, { capture: true });
}

/** Dựng một lớp phủ (dùng chung cho màn so sánh và danh sách nguồn ảnh). */
function overlay(root: HTMLElement, cls: string, label: string, build: (close: () => void) => HTMLElement): Promise<void> {
  hookKeys();
  return new Promise<void>((resolve) => {
    const before = document.activeElement as HTMLElement | null;
    let done = false;
    const close = () => {
      if (done) return;
      done = true;
      wrap.remove();
      const i = open.findIndex((o) => o.el === wrap);
      if (i >= 0) open.splice(i, 1);
      try {
        before?.focus?.();
      } catch {
        /* bỏ qua */
      }
      resolve();
    };
    const panel = build(close);
    const wrap: HTMLElement = h('div', { class: `cmp ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label, onclick: (e: Event) => e.target === wrap && close() }, panel);
    root.appendChild(wrap);
    open.push({ el: wrap, close });
    (wrap.querySelector('.cmp-x') as HTMLElement | null)?.focus();
  });
}

/** Mở màn so sánh cho một loài; Promise xong khi người chơi đóng. */
export function openCompare(root: HTMLElement, speciesId: string, opts: OpenOpts = {}): Promise<void> {
  const sp = SPECIES_BY_ID.get(speciesId);
  if (!sp) return Promise.resolve();
  const view = toSpeciesView(sp, '');
  const credit = creditFor(speciesId);
  const rec = Save.data.species[speciesId];
  const name = sp.nameVi;
  return overlay(root, 'compare', t('compare.title'), (close) => {
    const gameImg = rec?.photo
      ? photoImg(speciesId, rec.photo, { alt: t('compare.photoAlt', { name }) })
      : h('img', { src: artUrl(speciesId), alt: t('compare.artAlt', { name }), decoding: 'async', class: 'art' });
    const gameSub = rec?.photo
      ? h('div', { class: 'cmp-sub' }, t('compare.yourPhoto'), ' ', stars(rec.bestStars ?? 0, maxStarsFor(sp.behavior)))
      : h('div', { class: 'cmp-sub' }, t('compare.artwork'));
    const frames = h(
      'div',
      { class: 'cmp-frames' },
      h('figure', { class: 'cmp-frame game' }, h('figcaption', { class: 'cmp-label' }, '🎮 ', t('compare.inGame')), h('div', { class: 'cmp-media' }, gameImg), gameSub),
      h(
        'figure',
        { class: 'cmp-frame real' },
        h('figcaption', { class: 'cmp-label' }, '📷 ', t('compare.realLife')),
        realMedia(speciesId, name, credit),
        h('div', { class: 'cmp-sub' }, credit && !credit.verifiedByHuman ? t('compare.pending') : ''),
      ),
    );
    const fact = isUnverified(view.quickFact) ? t('common.updating') : view.quickFact;
    const creditLine = credit
      ? extLink(credit.sourceUrl, t('compare.credit', { author: credit.author, license: credit.license }), 'cmp-credit', t('compare.creditTitle'))
      : h('div', { class: 'cmp-credit none' }, t('compare.noReal'));
    let auto: HTMLElement | null = null;
    if (opts.auto) {
      const box = h('input', {
        type: 'checkbox',
        onchange: (e: Event) => {
          const off = (e.target as HTMLInputElement).checked;
          Save.update((d) => (d.settings.compareAutoShow = !off));
        },
      });
      auto = h('label', { class: 'cmp-auto' }, box, t('compare.noAuto'));
    }
    return h(
      'div',
      { class: 'cmp-panel glass' },
      h('div', { class: 'cmp-head' }, h('h2', {}, t('compare.title')), h('button', { class: 'btn icon cmp-x', title: t('compare.close'), 'aria-label': t('compare.close'), onclick: close }, '✕')),
      frames,
      h(
        'div',
        { class: 'cmp-info' },
        h('div', { class: 'cmp-names' }, h('b', { class: 'cmp-name' }, name), ' ', h('i', { class: 'sci cmp-sci' }, sciName(sp))),
        h('p', { class: 'cmp-fact' }, h('b', {}, t('compare.quickFact'), ' '), fact),
        creditLine,
      ),
      h(
        'div',
        { class: 'cmp-foot' },
        auto,
        h('button', { class: 'btn ghost cmp-all', onclick: () => openCreditsOverlay(root) }, t('compare.allCredits')),
        h('div', { class: 'spacer' }),
        h('button', { class: 'btn primary cmp-done', onclick: close }, opts.auto ? t('compare.continue') : t('compare.close')),
      ),
    );
  });
}

/**
 * Gọi sau khi đóng thẻ "Đã ghi nhận loài mới" (trong lượt lặn, game đang tạm dừng).
 * Tự mở màn so sánh nếu cài đặt compareAutoShow bật. Promise xong khi đóng (hoặc ngay nếu không mở).
 * Loài chưa có ảnh thật thì không tự mở (tránh ngắt lượt lặn chỉ để báo "chưa có ảnh"); vẫn mở tay được từ Sổ tay.
 */
export function maybeAutoCompare(root: HTMLElement, speciesId: string): Promise<void> {
  if (!Save.data.settings.compareAutoShow || !SPECIES_BY_ID.has(speciesId) || !creditFor(speciesId)) return Promise.resolve();
  return openCompare(root, speciesId, { auto: true });
}

// ---------------------------------------------------------------------------
// Trang "Nguồn ảnh"
// ---------------------------------------------------------------------------

/** Nội dung danh sách nguồn ảnh (dùng cho cả trang riêng và lớp phủ). */
function creditsBody(): HTMLElement {
  const rows = SPECIES.map((sp) => ({ sp, c: CREDIT_BY_ID.get(sp.id) }));
  const have = rows.filter((r) => r.c);
  const missing = rows.filter((r) => !r.c);
  const list = have.map(({ sp, c }) =>
    h(
      'li',
      { class: 'ic-row glass', 'data-species': sp.id },
      h('div', { class: 'ic-thumb' }, h('img', { src: publicUrl(c!.thumb), alt: t('compare.realAlt', { name: sp.nameVi }), loading: 'lazy', decoding: 'async' })),
      h(
        'dl',
        { class: 'ic-meta' },
        h('dt', {}, t('compare.credits.species')),
        h('dd', {}, h('b', {}, sp.nameVi), ' ', h('i', { class: 'sci' }, sciName(sp))),
        h('dt', {}, t('compare.credits.author')),
        h('dd', {}, c!.author),
        h('dt', {}, t('compare.credits.license')),
        h('dd', {}, extLink(c!.licenseUrl, c!.license)),
        h('dt', {}, t('compare.credits.source')),
        h('dd', {}, extLink(c!.sourceUrl, c!.source === 'inaturalist' ? t('compare.credits.inat') : t('compare.credits.commons'))),
        h('dt', {}, t('compare.credits.changes')),
        h('dd', {}, c!.changes),
        h('dt', {}, t('compare.credits.status')),
        h('dd', {}, c!.verifiedByHuman ? t('compare.credits.verified') : t('compare.credits.unverified')),
      ),
    ),
  );
  return h(
    'div',
    { class: 'ic-body scroll' },
    h('p', { class: 'ic-intro' }, t('compare.credits.intro')),
    h('p', { class: 'pill ic-count' }, t('compare.credits.count', { n: have.length, missing: missing.length })),
    have.length ? h('ul', { class: 'ic-list' }, list) : h('p', {}, t('compare.credits.empty')),
    missing.length
      ? h('section', { class: 'ic-missing glass' }, h('h3', {}, t('compare.credits.missingTitle')), h('p', {}, t('compare.credits.missingNote')), h('ul', {}, missing.map(({ sp }) => h('li', {}, sp.nameVi, ' ', h('i', { class: 'sci' }, sciName(sp))))))
      : null,
  );
}

/** Trang "Nguồn ảnh": toàn bộ image-credits.json. `back` mặc định về màn tiêu đề (App có thể truyền "về màn Nguồn dữ liệu"). */
export function openImageCredits(ctx: UiCtx, back: () => void = () => ctx.title()): void {
  ctx.show('imageCredits', h('div', { class: 'screen dim image-credits' }, ctx.topbar(t('compare.credits.title'), back), creditsBody()));
}

/** Cùng nội dung "Nguồn ảnh" nhưng dạng lớp phủ (mở từ màn so sánh, không rời Sổ tay / lượt lặn). */
export function openCreditsOverlay(root: HTMLElement): Promise<void> {
  return overlay(root, 'credits', t('compare.credits.title'), (close) =>
    h('div', { class: 'cmp-panel glass ic-panel' }, h('div', { class: 'cmp-head' }, h('h2', {}, t('compare.credits.title')), h('button', { class: 'btn icon cmp-x', title: t('compare.close'), 'aria-label': t('compare.close'), onclick: close }, '✕')), creditsBody()),
  );
}
