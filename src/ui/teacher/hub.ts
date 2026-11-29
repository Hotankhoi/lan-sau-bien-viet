/**
 * Trang giáo viên (mục 6.3, 6.5, 6.6) – khung chung: kết nối backend, đăng nhập, các thẻ.
 *  - backend.available = false → t('backend.notConfigured') + các công cụ không cần máy chủ
 *  - chưa đăng nhập → nút "Đăng nhập bằng Google" (lỗi → câu thông báo của backend)
 *  - đã đăng nhập → thẻ Lớp của tôi / Tạo đề / Kết quả / Công cụ khác
 */
import { t } from '../../core/i18n';
import { getBackend } from '../../services';
import type { AuthUser, ClassBackend } from '../../services/types';
import { Sound } from '../../systems/Audio';
import type { UiCtx } from '../ctx';
import { clear, h } from '../dom';
import { openLessonBuilder } from '../lesson';
import { appBaseUrl } from '../lesson/common';
import { openParentLetter } from '../trust';
import { renderClasses } from './classes';
import { card, errorText, type Hub, type TabId } from './common';
import { renderQuizBuilder } from './quizBuilder';
import { renderResults } from './results';

const TABS: TabId[] = ['classes', 'quiz', 'results', 'tools'];
/** thẻ đang mở – giữ khi quay lại trang giáo viên trong cùng phiên */
let lastTab: TabId = 'classes';
let lastClassId: string | null = null;

/** Lối tắt các công cụ cũ (không cần máy chủ). */
function toolsCard(ctx: UiCtx): HTMLElement {
  const tool = (icon: string, title: string, desc: string, act: string, run: () => void) =>
    h(
      'button',
      { class: 'th-tool glass', 'data-tool': act, onclick: () => (Sound.ui(), run()) },
      h('span', { class: 'th-tool-icon', 'aria-hidden': 'true' }, icon),
      h('b', {}, title),
      h('span', { class: 'tq-muted' }, desc),
    );
  return card(
    h('h3', {}, t('teacher.tools.title')),
    h('p', { class: 'tq-muted' }, t('teacher.tools.intro')),
    h(
      'div',
      { class: 'th-tools' },
      tool('🗓️', t('teacher.tools.lesson'), t('teacher.tools.lessonDesc'), 'lesson', () => openLessonBuilder(ctx)),
      tool('🏫', t('teacher.tools.classroom'), t('teacher.tools.classroomDesc'), 'classroom', () => ctx.classroom()),
      tool('✉️', t('teacher.tools.parents'), t('teacher.tools.parentsDesc'), 'parents', () => openParentLetter(ctx)),
    ),
  );
}

/** Nhắc quy định biệt danh – game không lưu tên thật. */
function nicknameNote(): HTMLElement {
  return h('div', { class: 'glass tq-card th-note', role: 'note' }, h('b', {}, t('teacher.nickname.title')), ' ', t('teacher.nickname.text'));
}

export function openHub(ctx: UiCtx): void {
  let unsub: (() => void) | null = null;
  let current: AuthUser | null = null;
  let started = false;
  const wrap = h('div', { class: 'tq-wrap th-wrap' });
  const body = h('div', { class: 'tq-body scroll' }, wrap);
  const userBox = h('div', { class: 'tq-row th-user' });
  const screen = h(
    'div',
    { class: 'screen dim solid tq-screen th-screen', 'data-screen': 'teacher' },
    ctx.topbar(t('teacher.title'), () => (unsub?.(), ctx.title()), userBox),
    body,
  );
  ctx.show('teacher', screen);

  wrap.appendChild(card(h('p', { class: 'tq-muted' }, t('backend.loading'))));

  getBackend().then(
    (backend) => {
      if (!screen.isConnected) return;
      if (!backend.available) return notConfigured();
      unsub = backend.onTeacherChange((u) => {
        if (!screen.isConnected) {
          unsub?.();
          return;
        }
        if (started && u?.uid !== current?.uid) {
          if (u) signedIn(backend, u);
          else signIn(backend);
        }
      });
      started = true;
      const u = backend.teacher();
      if (u) signedIn(backend, u);
      else signIn(backend);
    },
    () => screen.isConnected && notConfigured(),
  );

  const notConfigured = () => {
    clear(wrap);
    clear(userBox);
    wrap.append(card(h('h3', {}, t('teacher.offline.title')), h('p', { 'data-role': 'not-configured' }, t('backend.notConfigured')), h('p', { class: 'tq-muted' }, t('teacher.offline.text'))), toolsCard(ctx));
  };

  const signIn = (backend: ClassBackend) => {
    current = null;
    clear(wrap);
    clear(userBox);
    const err = h('p', { class: 'tq-err', role: 'alert', hidden: true });
    const btn = h(
      'button',
      {
        class: 'btn primary',
        'data-act': 'sign-in',
        onclick: async () => {
          Sound.ui();
          btn.disabled = true;
          err.hidden = true;
          try {
            const u = await backend.signInTeacher();
            if (screen.isConnected && u.uid !== current?.uid) signedIn(backend, u);
          } catch (e) {
            err.textContent = errorText(e);
            err.hidden = false;
          } finally {
            btn.disabled = false;
          }
        },
      },
      t('teacher.signIn.button'),
    );
    wrap.append(card(h('h3', {}, t('teacher.signIn.title')), h('p', {}, t('teacher.signIn.text')), h('p', { class: 'tq-muted' }, t('teacher.signIn.privacy')), err, h('div', { class: 'tq-row' }, btn)), toolsCard(ctx));
  };

  const signedIn = (backend: ClassBackend, user: AuthUser) => {
    current = user;
    clear(userBox);
    userBox.append(
      h('span', { class: 'pill th-name', title: t('teacher.signIn.nameOnlyHere') }, user.displayName || t('teacher.signIn.teacher')),
      h(
        'button',
        {
          class: 'btn small ghost',
          'data-act': 'sign-out',
          onclick: async () => {
            Sound.ui();
            try {
              await backend.signOutTeacher();
            } catch (e) {
              ctx.toast(errorText(e), 'bad');
            }
            if (screen.isConnected && current) signIn(backend);
          },
        },
        t('teacher.signIn.signOut'),
      ),
    );

    const tabs = h('div', { class: 'tabs th-tabs', role: 'tablist' });
    const panel = h('div', { class: 'th-panel', role: 'tabpanel' });
    const hub: Hub = {
      ctx,
      backend,
      user,
      base: appBaseUrl(),
      classes: [],
      classId: lastClassId,
      resultsQuizId: null,
      currentClass: () => hub.classes.find((c) => c.id === hub.classId) ?? null,
      selectClass: (id) => {
        hub.classId = id;
        lastClassId = id;
      },
      reloadClasses: async () => {
        hub.classes = (await backend.listMyClasses()).sort((a, b) => b.createdAt - a.createdAt);
        if (!hub.classes.some((c) => c.id === hub.classId)) hub.selectClass(hub.classes[0]?.id ?? null);
      },
      go: (tab) => show(tab),
      reopen: (tab) => {
        lastTab = tab;
        unsub?.();
        openHub(ctx);
      },
      fail: (e) => ctx.toast(errorText(e), 'bad'),
    };

    const show = (tab: TabId) => {
      lastTab = tab;
      clear(tabs);
      for (const id of TABS)
        tabs.appendChild(
          h(
            'button',
            {
              class: `tab${id === tab ? ' on' : ''}`,
              role: 'tab',
              'aria-selected': id === tab ? 'true' : 'false',
              'data-tab': id,
              onclick: () => {
                Sound.ui();
                show(id);
              },
            },
            t(`teacher.tab.${id}`),
          ),
        );
      clear(panel);
      if (tab === 'tools') panel.appendChild(toolsCard(ctx));
      else if (tab === 'classes') renderClasses(hub, panel);
      else if (tab === 'quiz') renderQuizBuilder(hub, panel);
      else renderResults(hub, panel);
    };

    clear(wrap);
    wrap.append(nicknameNote(), tabs, panel);
    panel.appendChild(card(h('p', { class: 'tq-muted' }, t('teacher.common.loading'))));
    hub.reloadClasses().then(
      () => screen.isConnected && current?.uid === user.uid && show(lastTab),
      (e) => {
        if (!screen.isConnected) return;
        clear(panel);
        panel.appendChild(card(h('p', { class: 'tq-err', role: 'alert' }, errorText(e)), h('button', { class: 'btn', onclick: () => signedIn(backend, user) }, t('teacher.common.retry'))));
      },
    );
  };
}
