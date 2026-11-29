/** Trang "Các gói" (mục 5.7 – TR1). Không ghi giá; mục chưa có ghi rõ "Dự kiến". */
import { t } from '../../core/i18n';
import type { UiCtx } from '../ctx';
import { h } from '../dom';
import { PACKAGES } from './model';

export function openPackages(ctx: UiCtx): void {
  const el = h(
    'div',
    { class: 'screen dim pg-screen pg-packages' },
    ctx.topbar(t('pages.packages.title'), () => ctx.title()),
    h(
      'div',
      { class: 'scroll pg-body pg-wide' },
      h('p', { class: 'pg-lead' }, t('pages.packages.intro')),
      h('div', { class: 'pg-legend' }, h('span', {}, h('i', { class: 'pg-avail' }, '✓'), ' ', t('pages.packages.legendAvailable')), h('span', {}, h('i', { class: 'pg-plan' }, '🕒'), ' ', t('pages.packages.legendPlanned'))),
      h(
        'div',
        { class: 'pg-cards' },
        PACKAGES.map((p) =>
          h(
            'article',
            { class: `glass pg-card pg-card-${p.id}`, 'data-package': p.id },
            h('div', { class: 'pg-card-icon', 'aria-hidden': 'true' }, p.icon),
            h('h3', {}, t(p.nameKey)),
            h('div', { class: 'pg-card-for' }, t(p.forKey)),
            h(
              'ul',
              { class: 'pg-feats' },
              p.features.map((f) =>
                h(
                  'li',
                  { class: f.status === 'planned' ? 'planned' : 'available' },
                  h('i', { class: f.status === 'planned' ? 'pg-plan' : 'pg-avail', 'aria-hidden': 'true' }, f.status === 'planned' ? '🕒' : '✓'),
                  h('span', {}, t(f.key), f.status === 'planned' ? h('span', { class: 'pg-tag' }, t('pages.packages.planned')) : null),
                ),
              ),
            ),
          ),
        ),
      ),
      h('section', { class: 'glass pg-contact' }, h('p', { class: 'pg-free' }, t('pages.packages.free')), h('p', {}, t('pages.packages.contact'))),
    ),
  );
  ctx.show('packages', el);
}
