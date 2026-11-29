/** Trang "Nguồn và thẩm định" (mục 5.6 – GV4). Không bịa tên người thẩm định: chưa có thì "Đang chờ thẩm định". */
import reviewersJson from '@theme/reviewers.json';
import { REGIONS, SPECIES, type Species, sciName } from '../../data/types';
import { PROJECT_SOURCES } from '../../core/species';
import type { SourceRef } from '../../core/types';
import { t, getLang } from '../../core/i18n';
import { localeOf } from '../../core/lang';
import { openImageCredits } from '../compare';
import type { UiCtx } from '../ctx';
import { h } from '../dom';
import { groupByRegion, lastVerifiedOf, reviewerFor, safeHref, sourceTitle, speciesSources, type Reviewer, type ReviewersFile } from './model';

const REVIEWERS = reviewersJson as ReviewersFile;

function reviewerText(r: Reviewer | null): string {
  if (!r) return t('common.pendingReview');
  const extra = [r.role, r.date].filter(Boolean).join(', ');
  return extra ? `${r.name} (${extra})` : r.name;
}

function sourceLink(s: SourceRef): HTMLElement {
  const href = safeHref(s.url);
  return href ? h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, sourceTitle(s)) : h('span', {}, sourceTitle(s));
}

function speciesRow(sp: Species): HTMLElement {
  const { sources, shared } = speciesSources(sp);
  const verified = lastVerifiedOf(sp);
  const reviewer = reviewerFor(REVIEWERS, sp.id);
  return h(
    'div',
    { class: 'src-row', 'data-species': sp.id },
    h('div', { class: 'src-name' }, h('b', {}, sp.nameVi), ' ', h('i', { class: 'src-sci' }, sciName(sp)), sp.needsVerification ? h('span', { class: 'pg-flag warn' }, t('pages.sources.verifyBadge')) : null),
    h(
      'dl',
      { class: 'src-facts' },
      h('dt', {}, t('pages.sources.fieldSources')),
      h(
        'dd',
        {},
        sources.map((s, i) => [i ? ' · ' : '', shared ? sourceTitle(s) : sourceLink(s)]),
        shared ? h('span', { class: 'pg-tag' }, t('pages.sources.sharedTag')) : null,
      ),
      h('dt', {}, t('pages.sources.fieldUpdated')),
      h('dd', { class: verified ? '' : 'pg-muted' }, verified ? verified.toLocaleDateString(localeOf(getLang())) : t('pages.sources.notVerified')),
      h('dt', {}, t('pages.sources.fieldReviewer')),
      h('dd', { class: reviewer ? '' : 'pg-muted pg-pending' }, reviewerText(reviewer)),
    ),
  );
}

export function openSources(ctx: UiCtx): void {
  const needs = SPECIES.filter((s) => s.needsVerification);
  const global = reviewerFor({ global: REVIEWERS.global }, '');
  const regionName = new Map(REGIONS.map((r) => [r.id, r.name]));
  const el = h(
    'div',
    { class: 'screen dim pg-screen pg-sources' },
    ctx.topbar(t('pages.sources.title'), () => ctx.title()),
    h(
      'div',
      { class: 'prose scroll pg-body' },
      h('section', { class: 'glass' }, h('p', { class: 'pg-lead' }, t('pages.sources.intro'))),
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('pages.sources.sharedTitle')),
        h('p', {}, t('pages.sources.sharedText')),
        h(
          'ul',
          {},
          PROJECT_SOURCES.map((s) => h('li', {}, sourceLink(s))),
        ),
      ),
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('pages.sources.reviewTitle')),
        h('p', {}, t('pages.sources.reviewGlobal'), ' ', h('b', { class: global ? '' : 'pg-pending' }, reviewerText(global))),
        h('p', { class: 'pg-muted pg-small' }, t('pages.sources.reviewNote')),
      ),
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('pages.sources.verifyTitle', { n: needs.length })),
        needs.length
          ? [
              h('p', {}, t('pages.sources.verifyText')),
              h(
                'div',
                { class: 'pg-src-chips' },
                needs.map((s) => h('span', { class: 'pill' }, s.nameVi)),
              ),
            ]
          : h('p', {}, t('pages.sources.verifyNone')),
      ),
      h(
        'section',
        { class: 'glass' },
        h('h3', {}, t('pages.sources.imagesTitle')),
        h('p', {}, t('pages.sources.imagesText')),
        h('button', { class: 'btn', onclick: () => openImageCredits(ctx) }, t('pages.sources.imagesBtn')),
      ),
      groupByRegion(SPECIES, REGIONS).map((g) =>
        h(
          'section',
          { class: 'glass src-region', 'data-region': g.region },
          h('h3', {}, regionName.get(g.region) ?? g.region, ' ', h('span', { class: 'pill pg-count' }, t('pages.sources.regionCount', { n: g.items.length }))),
          g.items.map(speciesRow),
        ),
      ),
    ),
  );
  ctx.show('sources', el);
}
