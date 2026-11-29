/**
 * Thách đấu bằng link ?challenge=<loài>&stars=<n> (mục 6.3).
 *  - Màn nhận thách đấu: loài chưa ghi nhận → KHÔNG lộ tên/ảnh, chỉ manh mối (speciesView().clue) + vùng/tầng;
 *    loài đã ghi nhận → tên + hình vẽ + số sao cao nhất của em.
 *  - "Nhận thách đấu" → lặn vùng/tầng của loài (tôn trọng khóa vùng/tầng: còn khóa thì báo cần mở khóa).
 *  - Thách đấu đang chạy lưu trong sessionStorage (chỉ thẻ này); chụp đúng loài ≥ n sao → chúc mừng, xóa thách đấu.
 */
import { t } from '../../core/i18n';
import { challengeLink } from '../../core/appMode';
import { challengeMet, challengeTarget, parseChallenge, type ActiveChallenge } from '../../core/class/challenge';
import { isUnverified } from '../../core/species';
import { maxStarsFor } from '../../core/photoScore';
import { SPECIES_BY_ID, TIER_INFO, REGION_BY_ID, type Species, sciName } from '../../data/types';
import { bus, type PhotoResult } from '../../game/bus';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { tierLock } from '../../systems/Progress';
import { speciesView } from '../Journal';
import type { UiCtx } from '../ctx';
import { artUrl, h, stars as starsEl } from '../dom';
import { appBase, clearOwnParams, copyText } from './common';

const KEY = 'lan-sau-challenge-v1';

let active: ActiveChallenge | null = null;
let off: (() => void) | null = null;
/** loài vừa hoàn thành thách đấu trong lượt lặn này → onDiveEnd hiện lời chúc mừng */
let justDone: string | null = null;

function store(c: ActiveChallenge | null): void {
  try {
    if (c) window.sessionStorage.setItem(KEY, JSON.stringify(c));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    /* bỏ qua: thách đấu vẫn chạy trong lượt này */
  }
}

function listen(ctx: UiCtx): void {
  if (off) return;
  const fn = (res: PhotoResult) => {
    if (!active || !challengeMet(active, res)) return;
    justDone = active.speciesId;
    active = null;
    store(null);
    off?.();
    off = null;
    Sound.discover(false);
    ctx.toast(t('class.challenge.doneToast'), 'ach');
  };
  bus.on('photo', fn);
  off = () => bus.off('photo', fn);
}

/** Lúc mở game: khôi phục thách đấu đang chạy của thẻ này (lỡ tải lại trang). */
export function restoreChallenge(ctx: UiCtx): void {
  try {
    active = parseChallenge(JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null'), (id) => SPECIES_BY_ID.has(id));
  } catch {
    active = null;
  }
  if (active) listen(ctx);
}

/** Sau lượt lặn: vừa hoàn thành thách đấu → hộp chúc mừng (nằm trên màn tổng kết). */
export function challengeAfterDive(ctx: UiCtx): void {
  const id = justDone;
  justDone = null;
  const sp = id ? SPECIES_BY_ID.get(id) : undefined;
  if (!sp) return;
  const best = Math.max(1, Math.min(maxStarsFor(sp.behavior), Save.data.species[sp.id]?.bestStars ?? 1));
  const close = () => modal.remove();
  const modal: HTMLElement = h(
    'div',
    { class: 'modal cls-ch-done', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('class.challenge.doneTitle'), onclick: (e: Event) => e.target === modal && close() },
    h(
      'div',
      { class: 'panel glass cls-panel' },
      h('h3', {}, t('class.challenge.doneTitle')),
      h('p', {}, t('class.challenge.doneText', { name: sp.nameVi })),
      h(
        'div',
        { class: 'cls-actions' },
        h('button', { class: 'btn', onclick: () => (Sound.ui(), void copyText(challengeLink(appBase(), sp.id, best), t('class.card.dareCopied', { n: best }))) }, t('class.challenge.dareBack')),
        h('button', { class: 'btn primary', onclick: () => (Sound.ui(), close()) }, t('class.common.ok')),
      ),
    ),
  );
  ctx.root.appendChild(modal);
}

export function startChallenge(ctx: UiCtx, speciesId: string, stars: number): void {
  clearOwnParams();
  const sp = SPECIES_BY_ID.get(speciesId);
  if (!sp) {
    ctx.title();
    ctx.toast(t('class.challenge.unknown'), 'info');
    return;
  }
  ctx.show('challenge', challengeScreen(ctx, sp, challengeTarget(stars, maxStarsFor(sp.behavior))));
}

function challengeScreen(ctx: UiCtx, sp: Species, need: 1 | 2 | 3): HTMLElement {
  const known = Save.discovered(sp.id);
  const rec = Save.data.species[sp.id];
  const lock = tierLock(sp.region, sp.tier);
  const place = `${REGION_BY_ID.get(sp.region)?.name ?? sp.region} · ${TIER_INFO[sp.tier].name} (${TIER_INFO[sp.tier].range})`;
  const v = speciesView(sp);
  const accept = () => {
    Sound.unlock();
    Sound.ui();
    active = { speciesId: sp.id, stars: need, startedAt: Date.now() };
    store(active);
    listen(ctx);
    ctx.dive(sp.region, sp.tier);
  };
  return h(
    'div',
    { class: 'screen dim cls-screen cls-challenge' },
    h(
      'div',
      { class: 'lesson-card glass scroll cls-ch-card' },
      h('div', { class: 'lesson-kicker' }, t('class.challenge.kicker')),
      h('h2', { class: 'cls-ch-title' }, t('class.challenge.title', { n: need })),
      h('div', { class: 'cls-ch-stars', 'aria-label': t('class.challenge.need', { n: need }) }, starsEl(need, 3)),
      known
        ? h(
            'div',
            { class: 'best-photo cls-ch-known' },
            h('img', { src: artUrl(sp.id), alt: sp.nameVi }),
            h(
              'div',
              {},
              h('div', { style: 'font-weight:800;font-size:20px' }, sp.nameVi),
              h('div', { class: 'sci' }, sciName(sp)),
              h('div', { class: 'cls-muted' }, t('class.challenge.yourBest', { n: rec?.bestStars ?? 0 })),
            ),
          )
        : h(
            'div',
            { class: 'cls-ch-unknown' },
            h('div', { class: 'qc-img q-big cls-ch-q', 'aria-hidden': 'true' }, '?'),
            h('div', { class: 'qc-fact clue-box' }, h('h4', {}, t('class.challenge.clue')), h('p', {}, isUnverified(v.clue) ? t('common.updating') : v.clue)),
          ),
      h('p', { class: 'cls-ch-place' }, t('class.challenge.where', { place })),
      lock ? h('div', { class: 'box-warn cls-ch-locked' }, t('class.challenge.locked', { reason: lock })) : h('p', { class: 'lesson-rule' }, t('class.challenge.rule')),
      h(
        'div',
        { class: 'cls-actions' },
        h('button', { class: 'btn', onclick: () => (Sound.ui(), ctx.title()) }, t('class.challenge.later')),
        h('button', { class: 'btn primary cls-ch-accept', disabled: !!lock, onclick: accept }, t('class.challenge.accept')),
      ),
      h('p', { class: 'cls-muted cls-small' }, t('class.challenge.privacy')),
    ),
  );
}

/** Thách đấu đang chạy (cho test/hiển thị) */
export function activeChallenge(): ActiveChallenge | null {
  return active;
}
