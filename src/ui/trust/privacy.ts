/**
 * Trang "Quyền riêng tư" (mục 6.7 – TR3), ?mode=privacy. Viết ngắn, dễ hiểu cho học sinh:
 * thu gì, lưu ở đâu, ai xem được, không quảng cáo / không bên thứ ba theo dõi, xóa thế nào.
 * Không khẳng định điều chưa chắc (ví dụ thời gian lưu trữ của Firebase).
 */
import { t } from '../../core/i18n';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { openTeacherHub } from '../teacher';
import { leaveClassFlow } from '../class/leave';
import type { UiCtx } from '../ctx';
import { h } from '../dom';
import { clearOwnParams } from '../class/common';

function list(...items: string[]): HTMLElement {
  return h(
    'ul',
    {},
    items.map((x) => h('li', {}, x)),
  );
}

export function openPrivacy(ctx: UiCtx, back?: () => void): void {
  clearOwnParams();
  const goBack = back ?? (() => ctx.title());
  const link = Save.data.classLink;
  const leaveBox = h(
    'div',
    { class: 'tr-leave' },
    link
      ? h(
          'div',
          {},
          h('p', {}, t('trust.privacy.leaveIn', { name: link.className, nick: link.nickname })),
          h(
            'button',
            {
              class: 'btn cls-danger tr-leave-btn',
              onclick: async () => {
                Sound.ui();
                if (await leaveClassFlow()) openPrivacy(ctx, back);
              },
            },
            t('trust.privacy.leaveBtn'),
          ),
        )
      : h('p', { class: 'cls-muted tr-not-joined' }, t('trust.privacy.notJoined')),
  );
  const el = h(
    'div',
    { class: 'screen dim cls-screen tr-screen tr-privacy' },
    ctx.topbar(t('trust.privacy.title'), goBack),
    h(
      'div',
      { class: 'prose scroll cls-body' },
      h('section', { class: 'glass tr-lead' }, h('p', {}, t('trust.privacy.lead1')), h('p', {}, t('trust.privacy.lead2'))),
      h(
        'section',
        { class: 'glass tr-collect' },
        h('h3', {}, t('trust.privacy.collectTitle')),
        h('p', {}, t('trust.privacy.collectIntro')),
        list(t('trust.privacy.collectNick'), t('trust.privacy.collectScore'), t('trust.privacy.collectSpecies'), t('trust.privacy.collectTime'), t('trust.privacy.collectResults')),
        h('p', {}, h('b', {}, t('trust.privacy.notCollectTitle')), ' ', t('trust.privacy.notCollect')),
      ),
      h('section', { class: 'glass tr-where' }, h('h3', {}, t('trust.privacy.whereTitle')), list(t('trust.privacy.whereLocal'), t('trust.privacy.whereServer'), t('trust.privacy.wherePhotos'), t('trust.privacy.whereLogs'))),
      h('section', { class: 'glass tr-who' }, h('h3', {}, t('trust.privacy.whoTitle')), list(t('trust.privacy.whoTeacher'), t('trust.privacy.whoFriends'), t('trust.privacy.whoBoard'), t('trust.privacy.whoTeam'))),
      h('section', { class: 'glass tr-no' }, h('h3', {}, t('trust.privacy.noTitle')), list(t('trust.privacy.noAds'), t('trust.privacy.noTrack'), t('trust.privacy.noBuy'), t('trust.privacy.noChat'))),
      h(
        'section',
        { class: 'glass tr-delete' },
        h('h3', {}, t('trust.privacy.deleteTitle')),
        h('p', {}, h('b', {}, t('trust.privacy.deleteMeTitle')), ' ', t('trust.privacy.deleteMe')),
        leaveBox,
        h('p', {}, h('b', {}, t('trust.privacy.deleteClassTitle')), ' ', t('trust.privacy.deleteClass')),
        h('div', { class: 'cls-actions' }, h('button', { class: 'btn ghost tr-teacher', onclick: () => (Sound.ui(), openTeacherHub(ctx)) }, t('trust.privacy.teacherBtn'))),
        h('p', {}, h('b', {}, t('trust.privacy.deleteLocalTitle')), ' ', t('trust.privacy.deleteLocal')),
        h('p', { class: 'cls-muted cls-small' }, t('trust.privacy.keep')),
      ),
      h('section', { class: 'glass tr-contact' }, h('h3', {}, t('trust.privacy.contactTitle')), h('p', {}, t('trust.privacy.contact'))),
    ),
  );
  ctx.show('privacy', el);
}
