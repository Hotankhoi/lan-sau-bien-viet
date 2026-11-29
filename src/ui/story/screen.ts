/**
 * Màn "📜 Nhật ký thám hiểm": danh sách chương (khóa / chưa bắt đầu / đang làm / xong) + sự kiện theo mùa;
 * vào một chương: nhà khoa học + bong bóng hội thoại, các bước, nhiệm vụ đang làm + thanh tiến độ, gợi ý nơi lặn,
 * nút "Lặn ngay", nhận thưởng khi xong.
 */
import { ECOSYSTEM_BY_ID, ECOSYSTEM_ICON, REGION_BY_ID, SPECIES_BY_ID, TIER_INFO, type Tier } from '../../data/types';
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { tierLock } from '../../systems/Progress';
import { t } from '../../core/i18n';
import { MIN_DIVE_SECONDS } from '../../core/missions';
import { CAN_XAC_MINH, type ChapterProgress } from '../../core/types';
import { chapterStatus, currentStep, earnedTitles, findChapter, goalNeed, goalTarget, nextChapters, type DialogLine, type StoryChapter, type StoryGoal } from '../../core/story';
import { activeEvents, eventProgress, upcomingEvents } from '../../core/events';
import type { UiCtx } from '../ctx';
import { h, clear, fmt } from '../dom';
import { maybeOnboarding } from '../onboarding';
import { CHAPTERS, CHARACTER_BY_ID, EVENTS, REFS, greenPillContent, lt, storyToday } from './data';
import { beginChapter, claimChapterReward } from './state';
import { eventDates, openEventCard } from './event';

const bar = (frac: number) => h('div', { class: 'bar sty-bar', role: 'presentation' }, h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%` }));

const unverified = (ch: { reviewed: boolean; scienceStatus: string }) => !ch.reviewed || ch.scienceStatus === CAN_XAC_MINH;

/** Mở Nhật ký: danh sách chương, hoặc thẳng vào một chương. */
export function openStoryScreen(ctx: UiCtx, chapterId?: string): void {
  let view: string | null = chapterId && findChapter(CHAPTERS, chapterId) ? chapterId : null;
  const greenPill = h('span', { class: 'pill sty-green', title: t('common.greenPoints') });
  const body = h('div', { class: 'sty-body scroll' });
  const back = () => {
    if (view) {
      view = null;
      render();
    } else ctx.title();
  };
  const go = (id: string | null) => {
    view = id;
    render();
  };
  const render = () => {
    greenPill.replaceChildren(...greenPillContent(fmt(Save.data.green)));
    clear(body);
    body.scrollTop = 0;
    const ch = view ? findChapter(CHAPTERS, view) : undefined;
    body.appendChild(ch ? chapterView(ctx, ch, go, render) : listView(ctx, go));
  };
  render();
  ctx.show('story', h('div', { class: 'screen dim sty-screen', 'data-view': 'story' }, ctx.topbar(t('story.title'), back, greenPill), body));
}

// ---------------------------------------------------------------------------
// Danh sách chương
// ---------------------------------------------------------------------------

function statusText(ch: StoryChapter): string {
  const st = Save.data.story;
  const s = chapterStatus(CHAPTERS, st, ch.id);
  if (s === 'locked') {
    const req = ch.requires ? findChapter(CHAPTERS, ch.requires) : undefined;
    return req ? t('story.status.locked', { name: lt(req.title) }) : t('story.status.lockedGeneric');
  }
  if (s === 'active') return t('story.status.active', { n: (st.chapters[ch.id]?.step ?? 0) + 1, total: ch.steps.length });
  return t(`story.status.${s}`);
}

function listView(ctx: UiCtx, go: (id: string | null) => void): HTMLElement {
  const st = Save.data.story;
  const list = h('div', { class: 'sty-chapters' });
  for (const ch of CHAPTERS) {
    const status = chapterStatus(CHAPTERS, st, ch.id);
    const p = st.chapters[ch.id];
    const who = CHARACTER_BY_ID.get(ch.character);
    const step = currentStep(ch, p);
    const btnLabel = status === 'available' ? t('story.btn.start') : status === 'active' ? t('story.btn.continue') : status === 'done' ? t('story.btn.claim') : t('story.btn.view');
    list.appendChild(
      h(
        'article',
        { class: `sty-chapter glass ${status}`, 'data-chapter': ch.id, 'data-status': status },
        h('div', { class: 'sty-ch-icon', 'aria-hidden': 'true' }, status === 'locked' ? '🔒' : (ch.icon ?? '📜')),
        h(
          'div',
          { class: 'sty-ch-main' },
          h('div', { class: 'sty-kicker' }, t('story.chapterN', { n: ch.order })),
          h('h3', { class: 'sty-ch-title' }, lt(ch.title)),
          status === 'locked' ? null : h('p', { class: 'sty-ch-sum' }, lt(ch.summary)),
          who ? h('div', { class: 'sty-ch-who' }, h('span', { class: 'sty-ch-ava', 'aria-hidden': 'true' }, who.avatar), h('span', {}, `${lt(who.name)} · ${lt(who.role)}`)) : null,
          step && p
            ? h(
                'div',
                { class: 'sty-ch-step' },
                h('div', { class: 'sty-ch-step-t' }, t('story.step.current', { n: p.step + 1, total: ch.steps.length, title: lt(step.title) })),
                h('div', { class: 'sty-prog' }, bar(p.progress / goalNeed(step.goal)), h('span', { class: 'sty-count' }, t('story.step.count', { have: p.progress, need: goalNeed(step.goal) }))),
              )
            : null,
          h('div', { class: `sty-status ${status}` }, statusText(ch)),
        ),
        status === 'locked'
          ? null
          : h(
              'div',
              { class: 'sty-ch-side' },
              h(
                'button',
                {
                  class: `btn ${status === 'done' ? 'gold' : status === 'available' || status === 'active' ? 'primary' : ''}`,
                  'data-open': ch.id,
                  onclick: () => {
                    Sound.ui();
                    if (status === 'available' && beginChapter(ch.id)) ctx.toast(t('story.toast.started', { title: lt(ch.title) }), 'info');
                    go(ch.id);
                  },
                },
                btnLabel,
              ),
            ),
      ),
    );
  }
  const titles = earnedTitles(CHAPTERS, st);
  return h(
    'div',
    { class: 'sty-list' },
    h('p', { class: 'sty-intro' }, t('story.intro')),
    titles.length ? h('div', { class: 'sty-titles pill' }, t('story.done.titles', { list: titles.map((x) => `${x.icon ?? ''} ${lt(x.title)}`.trim()).join(' · ') })) : null,
    CHAPTERS.length ? list : h('p', { class: 'sty-muted' }, t('story.empty')),
    eventsSection(ctx),
    h('p', { class: 'sty-foot' }, t('story.fiction')),
  );
}

function eventsSection(ctx: UiCtx): HTMLElement | null {
  if (!EVENTS.length) return null;
  const day = storyToday();
  const active = activeEvents(EVENTS, day);
  const upcoming = upcomingEvents(EVENTS, day).slice(0, 3);
  return h(
    'section',
    { class: 'glass sty-sec sty-events' },
    h('h3', {}, t('story.events.heading')),
    active.length
      ? h(
          'div',
          { class: 'sty-ev-now' },
          active.map((ev) => {
            const pr = eventProgress(Save.data.events, ev, day);
            return h(
              'button',
              { class: 'btn sty-ev-item', 'data-event': ev.id, onclick: () => (Sound.ui(), openEventCard(ctx, ev.id, () => openStoryScreen(ctx))) },
              h('span', { 'aria-hidden': 'true' }, ev.icon),
              h('span', { class: 'sty-ev-item-t' }, lt(ev.title)),
              pr ? h('span', { class: 'pill' }, pr.done ? '✓' : t('story.step.count', { have: pr.have, need: pr.need })) : null,
            );
          }),
        )
      : h('p', { class: 'sty-muted' }, t('story.events.none')),
    upcoming.length
      ? h(
          'div',
          { class: 'sty-ev-soon' },
          h('div', { class: 'sty-kicker' }, t('story.events.upcoming')),
          h(
            'ul',
            {},
            upcoming.map((x) => h('li', {}, t('story.events.upcomingItem', { icon: x.event.icon, title: lt(x.event.title), dates: eventDates(x.event) }))),
          ),
        )
      : null,
  );
}

// ---------------------------------------------------------------------------
// Một chương
// ---------------------------------------------------------------------------

function dialogBlock(lines: readonly DialogLine[] | undefined, main: string): HTMLElement | null {
  if (!lines?.length) return null;
  return h(
    'div',
    { class: 'sty-dialog' },
    lines.map((l) => {
      const who = CHARACTER_BY_ID.get(l.speaker);
      return h(
        'div',
        { class: `sty-line${l.speaker === main ? '' : ' alt'}`, 'data-speaker': l.speaker },
        h('span', { class: 'sty-ava', 'aria-hidden': 'true' }, who?.avatar ?? '💬'),
        h(
          'div',
          { class: 'sty-bubble' },
          h('b', { class: 'sty-speaker' }, who ? lt(who.name) : l.speaker),
          h('p', {}, lt(l.text), l.status === CAN_XAC_MINH ? h('span', { class: 'sty-unv', title: t('story.unverifiedLine'), 'aria-label': t('story.unverifiedLine'), role: 'img' }, ' 🔎') : null),
        ),
      );
    }),
  );
}

function whereText(goal: StoryGoal, counted: readonly string[]): string {
  const target = goalTarget(goal, counted, REFS.species);
  if (!target) return t('story.step.anywhere');
  const r = REGION_BY_ID.get(target.region);
  const tier = TIER_INFO[target.tier];
  return t('story.step.where', { where: t('story.step.whereTier', { region: r?.name ?? target.region, tier: tier?.name ?? String(target.tier), range: tier?.range ?? '' }) });
}

function diveButtons(ctx: UiCtx, goal: StoryGoal, counted: readonly string[]): HTMLElement[] {
  const target = goalTarget(goal, counted, REFS.species);
  const out: HTMLElement[] = [];
  const lock = target ? tierLock(target.region, target.tier) : null;
  if (target && !lock)
    out.push(
      h(
        'button',
        {
          class: 'btn primary',
          'data-testid': 'story-dive',
          onclick: () => {
            Sound.unlock();
            Sound.ui();
            maybeOnboarding(ctx).then(() => ctx.dive(target.region, target.tier as Tier));
          },
        },
        t('story.btn.dive'),
      ),
    );
  else {
    if (lock) out.push(h('p', { class: 'sty-lock' }, t('story.step.locked', { why: lock })));
    out.push(h('button', { class: 'btn', onclick: () => (Sound.ui(), ctx.map()) }, t('story.btn.map')));
  }
  return out;
}

function taskBox(ctx: UiCtx, ch: StoryChapter, p: ChapterProgress): HTMLElement | null {
  const step = currentStep(ch, p);
  if (!step) return null;
  const g = step.goal;
  const need = goalNeed(g);
  const have = Math.min(need, p.progress);
  const eco = g.kind === 'photo_ecosystem' ? ECOSYSTEM_BY_ID.get(g.ecosystem) : undefined;
  const timed = g.kind === 'dives' || g.kind === 'no_coral_dive' || g.kind === 'night_dive';
  return h(
    'div',
    { class: 'sty-task', 'data-step': step.id },
    h('div', { class: 'sty-kicker' }, t('story.step.task')),
    h('p', { class: 'sty-task-text' }, lt(step.task)),
    h('div', { class: 'sty-prog' }, bar(have / need), h('span', { class: 'sty-count', 'data-testid': 'story-progress' }, t('story.step.count', { have, need }))),
    g.kind === 'photo_list'
      ? h(
          'div',
          { class: 'sty-species' },
          g.species.map((id) => {
            const got = p.counted.includes(id);
            const name = SPECIES_BY_ID.get(id)?.nameVi ?? id;
            return h('span', { class: `sty-sp${got ? ' got' : ''}`, 'data-species': id, title: got ? t('story.step.speciesGot') : t('story.step.speciesTodo') }, `${got ? '✓' : '📷'} ${name}`);
          }),
        )
      : null,
    eco ? h('p', { class: 'sty-hint' }, t('story.step.eco', { icon: ECOSYSTEM_ICON[eco.id] ?? '', name: eco.name })) : null,
    h('p', { class: 'sty-hint' }, whereText(g, p.counted)),
    timed ? h('p', { class: 'sty-hint sty-muted' }, t('story.step.minDive', { n: MIN_DIVE_SECONDS })) : null,
    h('div', { class: 'sty-actions' }, ...diveButtons(ctx, g, p.counted)),
  );
}

function stepsTracker(ch: StoryChapter, p: ChapterProgress | undefined): HTMLElement {
  const cur = p ? Math.min(p.step, ch.steps.length) : -1;
  return h(
    'ol',
    { class: 'sty-steps', 'aria-label': t('story.step.steps') },
    ch.steps.map((s, i) => {
      const state = i < cur ? 'done' : i === cur ? 'now' : 'todo';
      return h(
        'li',
        { class: `sty-step ${state}`, 'data-step': s.id },
        h('span', { class: 'sty-step-dot', 'aria-hidden': 'true' }, state === 'done' ? '✓' : String(i + 1)),
        h('span', { class: 'sty-step-t' }, state === 'todo' ? t('story.step.future', { n: i + 1 }) : lt(s.title)),
      );
    }),
  );
}

function rewardBox(ctx: UiCtx, ch: StoryChapter, go: (id: string | null) => void, rerender: () => void): HTMLElement {
  const status = chapterStatus(CHAPTERS, Save.data.story, ch.id);
  const next = nextChapters(CHAPTERS, ch.id);
  const rw = ch.reward;
  return h(
    'div',
    { class: 'sty-reward', 'data-testid': 'story-reward' },
    h('h3', {}, t('story.done.heading')),
    h(
      'div',
      { class: 'sty-reward-row' },
      h('span', { class: 'pill sty-green' }, t('story.done.green', { n: rw.green })),
      h('span', { class: 'pill' }, t('story.done.titleLine', { icon: rw.icon ?? '🏅', title: lt(rw.title) })),
    ),
    status === 'done'
      ? h(
          'button',
          {
            class: 'btn gold',
            'data-testid': 'story-claim',
            onclick: () => {
              const r = claimChapterReward(ch.id);
              if (r) {
                Sound.discover(false);
                ctx.toast(t('story.done.claimedToast', { n: r.green, title: lt(r.title) }), 'ach');
              }
              rerender();
            },
          },
          t('story.btn.claim'),
        )
      : h('div', { class: 'sty-ok' }, t('story.done.claimed')),
    rw.unlockText ? h('p', { class: 'sty-muted' }, lt(rw.unlockText)) : null,
    status === 'claimed' && next.length
      ? h(
          'div',
          { class: 'sty-actions' },
          next.map((n) =>
            h(
              'button',
              {
                class: 'btn primary',
                'data-open': n.id,
                onclick: () => {
                  Sound.ui();
                  if (beginChapter(n.id)) ctx.toast(t('story.toast.started', { title: lt(n.title) }), 'info');
                  go(n.id);
                },
              },
              t('story.btn.next'),
            ),
          ),
        )
      : null,
    status === 'claimed' && next.length ? h('p', { class: 'sty-ok' }, next.map((n) => t('story.done.unlocked', { n: n.order, title: lt(n.title) })).join(' · ')) : null,
    !next.length ? h('p', { class: 'sty-muted' }, t('story.done.coming')) : null,
  );
}

function chapterView(ctx: UiCtx, ch: StoryChapter, go: (id: string | null) => void, rerender: () => void): HTMLElement {
  const st = Save.data.story;
  const status = chapterStatus(CHAPTERS, st, ch.id);
  const p = st.chapters[ch.id];
  const who = CHARACTER_BY_ID.get(ch.character);
  const main = ch.character;
  const step = currentStep(ch, p);
  const idx = p ? Math.min(p.step, ch.steps.length) : 0;
  const prev = idx > 0 ? ch.steps[idx - 1] : undefined;

  const current = h('section', { class: 'glass sty-sec sty-current', 'data-status': status });
  if (status === 'locked') {
    current.appendChild(h('p', {}, statusText(ch)));
  } else if (status === 'available') {
    current.append(
      h('div', { class: 'sty-kicker' }, t('story.step.label', { n: 1, total: ch.steps.length })),
      h('h3', {}, lt(ch.steps[0].title)),
      dialogBlock(ch.steps[0].dialog, main) ?? '',
      h(
        'div',
        { class: 'sty-actions' },
        h(
          'button',
          {
            class: 'btn primary',
            'data-testid': 'story-start',
            onclick: () => {
              Sound.ui();
              if (beginChapter(ch.id)) ctx.toast(t('story.toast.started', { title: lt(ch.title) }), 'info');
              rerender();
            },
          },
          t('story.btn.start'),
        ),
      ),
    );
  } else if (step && p) {
    if (prev?.doneDialog?.length) current.append(h('div', { class: 'sty-kicker sty-prev' }, t('story.step.prevReport')), dialogBlock(prev.doneDialog, main)!);
    current.append(h('div', { class: 'sty-kicker' }, t('story.step.label', { n: idx + 1, total: ch.steps.length })), h('h3', {}, lt(step.title)));
    const d = dialogBlock(step.dialog, main);
    if (d) current.appendChild(d);
    const box = taskBox(ctx, ch, p);
    if (box) current.appendChild(box);
  } else {
    const last = ch.steps[ch.steps.length - 1];
    const d = dialogBlock(last?.doneDialog, main);
    if (d) current.appendChild(d);
    current.appendChild(rewardBox(ctx, ch, go, rerender));
  }

  // các bước đã xong: đọc lại hội thoại
  const doneSteps = p ? ch.steps.slice(0, idx) : [];
  const log = doneSteps.length
    ? h(
        'section',
        { class: 'glass sty-sec sty-log' },
        h('h3', {}, t('story.step.log')),
        doneSteps.map((s, i) =>
          h('details', { class: 'sty-log-item', 'data-step': s.id }, h('summary', {}, t('story.step.doneItem', { n: i + 1, title: lt(s.title) })), dialogBlock(s.dialog, main), dialogBlock(s.doneDialog, main)),
        ),
      )
    : null;

  return h(
    'div',
    { class: 'sty-chapter-view', 'data-chapter': ch.id },
    h(
      'header',
      { class: 'glass sty-hero' },
      who ? h('div', { class: 'sty-hero-ava', 'aria-hidden': 'true' }, who.avatar) : null,
      h(
        'div',
        { class: 'sty-hero-main' },
        h('div', { class: 'sty-kicker' }, t('story.chapterN', { n: ch.order })),
        h('h2', { class: 'sty-hero-title' }, `${ch.icon ?? ''} ${lt(ch.title)}`.trim()),
        who ? h('div', { class: 'sty-hero-who', 'data-testid': 'story-character' }, h('b', {}, lt(who.name)), ' · ', lt(who.role)) : null,
        h('p', { class: 'sty-ch-sum' }, lt(ch.summary)),
        unverified(ch) ? h('div', { class: 'sty-unverified' }, t('story.unverified')) : null,
      ),
    ),
    stepsTracker(ch, p),
    current,
    log,
    h('div', { class: 'sty-actions sty-bottom' }, h('button', { class: 'btn ghost', onclick: () => (Sound.ui(), go(null)) }, t('story.btn.list'))),
    h('p', { class: 'sty-foot' }, t('story.fiction')),
  );
}
