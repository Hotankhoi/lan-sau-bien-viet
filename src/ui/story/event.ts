/**
 * Sự kiện theo mùa trên giao diện: dải nhỏ trên màn tiêu đề (chỉ khi có sự kiện hôm nay) và thẻ sự kiện
 * (giới thiệu, ngày, nhiệm vụ + tiến độ, nhận thưởng).
 */
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { t } from '../../core/i18n';
import { CAN_XAC_MINH } from '../../core/types';
import { activeEvents, eventProgress, isActiveOn, type SeasonEvent } from '../../core/events';
import type { UiCtx } from '../ctx';
import { h, fmt } from '../dom';
import { maybeOnboarding } from '../onboarding';
import { EVENTS, greenPillContent, lt, monthDayLabel, storyToday } from './data';
import { claimEventReward } from './state';

/** "1 tháng 6 – 8 tháng 6" hoặc "8 tháng 6" (sự kiện một ngày). */
export function eventDates(ev: Pick<SeasonEvent, 'start' | 'end'>): string {
  return ev.start === ev.end ? monthDayLabel(ev.start) : t('story.event.dates', { start: monthDayLabel(ev.start), end: monthDayLabel(ev.end) });
}

const bar = (frac: number) => h('div', { class: 'bar sty-bar', role: 'presentation' }, h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%` }));

/** Dải sự kiện trên màn tiêu đề – null khi hôm nay không có sự kiện. */
export function buildBanner(ctx: UiCtx): HTMLElement | null {
  const day = storyToday();
  const list = activeEvents(EVENTS, day);
  if (!list.length) return null;
  return h(
    'nav',
    { class: 'sty-banner', 'data-testid': 'event-banner', 'aria-label': t('story.events.heading') },
    list.map((ev) => {
      const pr = eventProgress(Save.data.events, ev, day);
      return h(
        'button',
        {
          class: 'btn sty-ev-btn',
          'data-event': ev.id,
          'aria-label': t('story.event.bannerAria', { title: lt(ev.title) }),
          onclick: () => (Sound.unlock(), Sound.ui(), openEventCard(ctx, ev.id, () => ctx.title())),
        },
        h('span', { class: 'sty-ev-ic', 'aria-hidden': 'true' }, ev.icon),
        h('span', { class: 'sty-ev-txt' }, h('b', {}, lt(ev.title)), h('small', {}, t('story.event.on'))),
        pr ? h('span', { class: `pill sty-ev-pr${pr.claimed ? ' ok' : ''}` }, pr.claimed || pr.done ? '✓' : t('story.step.count', { have: pr.have, need: pr.need })) : null,
        h('span', { class: 'sty-ev-go', 'aria-hidden': 'true' }, '›'),
      );
    }),
  );
}

/** Thẻ sự kiện (một màn riêng, nút quay lại gọi back). */
export function openEventCard(ctx: UiCtx, id: string, back: () => void): void {
  const ev = EVENTS.find((e) => e.id === id);
  if (!ev) return back();
  const greenPill = h('span', { class: 'pill sty-green', title: t('common.greenPoints') });
  const body = h('div', { class: 'sty-body scroll' });
  const render = () => {
    greenPill.replaceChildren(...greenPillContent(fmt(Save.data.green)));
    body.replaceChildren(card(ctx, ev, render));
  };
  render();
  ctx.show(
    'story-event',
    h(
      'div',
      { class: 'screen dim sty-screen sty-event-screen', 'data-view': 'story-event' },
      ctx.topbar(`${ev.icon} ${lt(ev.title)}`, () => (Sound.ui(), back()), greenPill),
      body,
    ),
  );
}

function card(ctx: UiCtx, ev: SeasonEvent, rerender: () => void): HTMLElement {
  const day = storyToday();
  const on = isActiveOn(ev, day);
  const pr = eventProgress(Save.data.events, ev, day);
  const m = ev.mission;
  return h(
    'article',
    { class: 'glass sty-sec sty-event', 'data-event': ev.id },
    h('div', { class: 'sty-ev-head' }, h('span', { class: 'sty-ev-big', 'aria-hidden': 'true' }, ev.icon), h('div', {}, h('h3', {}, lt(ev.title)), h('div', { class: 'sty-kicker' }, eventDates(ev)))),
    h('p', { class: 'sty-ev-sum' }, lt(ev.summary)),
    (ev.body ?? []).map((b) => h('p', {}, lt(b))),
    !ev.reviewed || ev.scienceStatus === CAN_XAC_MINH ? h('div', { class: 'sty-unverified' }, t('story.unverifiedEvent')) : null,
    m && pr
      ? h(
          'div',
          { class: 'sty-task', 'data-testid': 'event-mission' },
          h('div', { class: 'sty-kicker' }, t('story.event.mission')),
          h('p', { class: 'sty-task-text' }, lt(m.text)),
          h('div', { class: 'sty-prog' }, bar(pr.have / pr.need), h('span', { class: 'sty-count', 'data-testid': 'event-progress' }, t('story.step.count', { have: pr.have, need: pr.need }))),
          h('div', { class: 'sty-reward-row' }, h('span', { class: 'pill sty-green' }, t('story.event.reward', { n: m.reward }))),
          h(
            'div',
            { class: 'sty-actions' },
            !on
              ? h('p', { class: 'sty-muted' }, t('story.event.ended'))
              : pr.claimed
                ? h('div', { class: 'sty-ok' }, t('story.event.claimed'))
                : pr.done
                  ? h(
                      'button',
                      {
                        class: 'btn gold',
                        'data-testid': 'event-claim',
                        onclick: () => {
                          const n = claimEventReward(ev.id);
                          if (n > 0) {
                            Sound.discover(false);
                            ctx.toast(t('story.event.claimedToast', { n, title: lt(ev.title) }), 'good');
                          }
                          rerender();
                        },
                      },
                      t('story.event.claim'),
                    )
                  : h('button', { class: 'btn primary', onclick: () => (Sound.unlock(), Sound.ui(), maybeOnboarding(ctx).then(() => ctx.map())) }, t('story.btn.map')),
          ),
        )
      : null,
  );
}
