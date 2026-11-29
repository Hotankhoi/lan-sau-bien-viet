/**
 * Thư gửi phụ huynh (mục 6.7 – TR4), ?mode=parents: trang in được (window.print → giấy / PDF).
 * Nội dung giống docs/giao-vien/thu-phu-huynh.md. Có ô trống cho tên trường / lớp / giáo viên để điền tay sau khi in.
 * Không bịa số liệu: thời lượng chơi là GỢI Ý của nhóm, không phải số liệu khoa học.
 */
import './print.css';
import { t } from '../../core/i18n';
import { HOMEWORK_MINUTES } from '../../core/types';
import { Sound } from '../../systems/Audio';
import type { UiCtx } from '../ctx';
import { h } from '../dom';
import { clearOwnParams } from '../class/common';

function blank(label: string): HTMLElement {
  return h('p', { class: 'tr-blank-row' }, label, ' ', h('span', { class: 'print-blank' }, ' '));
}

export function openParentLetter(ctx: UiCtx, back?: () => void): void {
  clearOwnParams();
  const goBack = back ?? (() => ctx.title());
  const sheet = h(
    'article',
    { class: 'print-sheet tr-letter' },
    h('div', { class: 'tr-letter-head' }, blank(t('trust.parents.school')), blank(t('trust.parents.class')), blank(t('trust.parents.teacher'))),
    h('h2', { class: 'tr-letter-title' }, t('trust.parents.title')),
    h('p', {}, t('trust.parents.greeting')),
    h('p', {}, t('trust.parents.intro')),
    h('h3', {}, t('trust.parents.purposeTitle')),
    h('p', {}, t('trust.parents.purpose')),
    h('h3', {}, t('trust.parents.timeTitle')),
    h('p', {}, t('trust.parents.time', { m: HOMEWORK_MINUTES })),
    h('h3', {}, t('trust.parents.safeTitle')),
    h(
      'ul',
      {},
      [t('trust.parents.safeAds'), t('trust.parents.safeBuy'), t('trust.parents.safeData'), t('trust.parents.safeNick'), t('trust.parents.safeChat'), t('trust.parents.safeAlone')].map((x) => h('li', {}, x)),
    ),
    h('h3', {}, t('trust.parents.deleteTitle')),
    h('p', {}, t('trust.parents.delete')),
    h('h3', {}, t('trust.parents.contactTitle')),
    h('p', {}, t('trust.parents.contact')),
    h('p', { class: 'tr-letter-sign' }, t('trust.parents.thanks')),
    h('div', { class: 'tr-letter-foot' }, blank(t('trust.parents.signTeacher')), blank(t('trust.parents.date'))),
  );
  const el = h(
    'div',
    { class: 'screen dim cls-screen tr-screen tr-parents' },
    ctx.topbar(t('trust.parents.pageTitle'), goBack, h('button', { class: 'btn primary tr-print', onclick: () => (Sound.ui(), window.print()) }, t('trust.parents.print'))),
    h('div', { class: 'prose scroll cls-body' }, h('section', { class: 'glass' }, h('p', { class: 'cls-muted cls-small', style: 'margin:0' }, t('trust.parents.howTo'))), sheet),
  );
  ctx.show('parents', el);
}
