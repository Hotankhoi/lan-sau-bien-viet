/** Màn "🎯 Mục tiêu": Nhiệm vụ hôm nay · Huy hiệu · Cửa hàng Xanh · Rạn san hô của tôi. */
import { Save } from '../../systems/Save';
import { Sound } from '../../systems/Audio';
import { regionLock } from '../../systems/Progress';
import { ECOSYSTEM_BY_ID, ECOSYSTEM_ICON, REGION_BY_ID, SPECIES, SPECIES_BY_ID, TIER_INFO } from '../../data/types';
import { t, getLang } from '../../core/i18n';
import { localeOf } from '../../core/lang';
import { dayKey } from '../../core/date';
import { rumorOfDay } from '../../core/daily';
import { currentStreak, playedToday } from '../../core/streak';
import { missionDef } from '../../core/missions';
import { ruleProgress } from '../../core/badges';
import { levelOf, maxLevel, nextCost, ownedReefPieces } from '../../core/shop';
import { reefStage } from '../../core/reef';
import type { ShopItem } from '../../core/types';
import type { UiCtx } from '../ctx';
import { h, clear, fmt } from '../dom';
import { BADGES, MISSIONS, REEF_STAGES, SHOP_ITEMS, SPECIES_LITE, badgeDesc, badgeName, missionTitle } from './data';
import { buyItem, claimMission, syncDaily } from './state';
import { pieceSvg, reefSvg } from './reefArt';

export type GoalsTab = 'missions' | 'badges' | 'shop' | 'reef';
const TABS: GoalsTab[] = ['missions', 'badges', 'shop', 'reef'];

const tabLabel = (tab: GoalsTab) =>
  ({
    missions: t('progress.goals.tab.missions'),
    badges: t('progress.goals.tab.badges'),
    shop: t('progress.goals.tab.shop'),
    reef: t('progress.goals.tab.reef'),
  })[tab];

const bar = (frac: number, cls = '') => h('div', { class: `bar pg-bar ${cls}`, role: 'presentation' }, h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%` }));

export function openGoals(ctx: UiCtx, tab: GoalsTab = 'missions'): void {
  let current: GoalsTab = TABS.includes(tab) ? tab : 'missions';
  const greenPill = h('span', { class: 'pill pg-green', title: t('common.greenPoints') });
  const tabsRow = h('div', { class: 'tabs pg-tabs', role: 'tablist' });
  const body = h('div', { class: 'pg-body scroll', role: 'tabpanel' });

  const render = () => {
    greenPill.textContent = t('progress.goals.green', { n: fmt(Save.data.green) });
    clear(tabsRow);
    for (const k of TABS)
      tabsRow.appendChild(
        h(
          'button',
          {
            class: `tab${k === current ? ' on' : ''}`,
            role: 'tab',
            'aria-selected': k === current ? 'true' : 'false',
            'data-tab': k,
            onclick: () => {
              if (current === k) return;
              Sound.ui();
              current = k;
              render();
            },
          },
          tabLabel(k),
        ),
      );
    clear(body);
    body.scrollTop = 0;
    const content = current === 'missions' ? missionsTab(ctx) : current === 'badges' ? badgesTab() : current === 'shop' ? shopTab(ctx, render) : reefTab(() => ((current = 'shop'), render()));
    body.appendChild(content);
  };
  render();
  ctx.show('goals', h('div', { class: 'screen dim pg-screen' }, ctx.topbar(t('progress.goals.title'), () => ctx.title(), greenPill), tabsRow, body));
}

// ---------------------------------------------------------------------------
// Nhiệm vụ hôm nay + chuỗi ngày + tin đồn
// ---------------------------------------------------------------------------

function missionsTab(ctx: UiCtx): HTMLElement {
  const daily = syncDaily();
  const list = h('div', { class: 'pg-missions' });
  for (const m of daily.missions) {
    const def = missionDef(MISSIONS, m.id);
    if (!def) continue;
    const need = Math.max(1, def.goal.count);
    const status = m.claimed
      ? h('span', { class: 'pg-status ok' }, t('progress.missions.claimed'))
      : m.done
        ? h(
            'button',
            {
              class: 'btn gold pg-claim',
              onclick: () => {
                const n = claimMission(m.id);
                if (n > 0) {
                  Sound.discover(false);
                  ctx.toast(t('progress.missions.claimedToast', { n }), 'good');
                }
                openGoals(ctx, 'missions');
              },
            },
            t('progress.missions.claim'),
          )
        : null;
    list.appendChild(
      h(
        'div',
        { class: `pg-mission glass${m.done ? ' done' : ''}`, 'data-mission': m.id },
        h('div', { class: 'pg-m-check', 'aria-hidden': 'true' }, m.done ? '✓' : ''),
        h(
          'div',
          { class: 'pg-m-main' },
          h('div', { class: 'pg-m-title' }, missionTitle(m.id) ?? m.id),
          h('div', { class: 'pg-m-row' }, bar(m.progress / need), h('span', { class: 'pg-m-count' }, t('progress.missions.progress', { have: Math.min(m.progress, need), need }))),
        ),
        h('div', { class: 'pg-m-side' }, h('span', { class: 'pill pg-reward' }, t('progress.missions.reward', { n: def.reward })), status),
      ),
    );
  }
  const allDone = daily.missions.length > 0 && daily.missions.every((m) => m.done);
  const today = dayKey();
  const st = Save.data.streak;
  const cur = currentStreak(st, today);
  return h(
    'div',
    { class: 'pg-tab-missions' },
    h(
      'section',
      { class: 'glass pg-sec' },
      h('h3', {}, t('progress.missions.heading')),
      h('p', { class: 'pg-muted' }, t('progress.missions.intro')),
      daily.missions.length ? list : h('p', {}, t('progress.missions.empty')),
      allDone ? h('div', { class: 'science pg-alldone' }, t('progress.missions.allDone')) : null,
      h('div', { class: 'pg-actions' }, h('button', { class: 'btn primary', onclick: () => (Sound.ui(), ctx.map()) }, t('progress.missions.dive'))),
    ),
    h(
      'section',
      { class: 'glass pg-sec pg-streak' },
      h('h3', {}, t('progress.streak.title')),
      h('div', { class: 'pg-streak-row' }, h('span', { class: 'pg-streak-big' }, t('progress.streak.current', { n: cur })), h('span', { class: 'pill' }, t('progress.streak.best', { n: Math.max(st.best, cur) }))),
      h('div', { class: playedToday(st, today) ? 'pg-ok' : 'pg-muted' }, playedToday(st, today) ? t('progress.streak.todayDone') : t('progress.streak.todayTodo')),
      h('p', { class: 'pg-muted' }, t('progress.streak.hint')),
    ),
    rumorSection(today),
  );
}

/** "Tin đồn hôm nay": chưa ghi nhận loài → chỉ nói vùng + tầng + gợi ý hệ sinh thái, KHÔNG lộ tên. */
function rumorSection(today: string): HTMLElement {
  const id = rumorOfDay(today, SPECIES.filter((s) => s.rarity === 'hiem'));
  const sp = id ? SPECIES_BY_ID.get(id) : undefined;
  let text: string;
  let locked: string | null = null;
  if (!sp) text = t('progress.rumor.none');
  else {
    const region = REGION_BY_ID.get(sp.region)?.name ?? sp.region;
    const tier = TIER_INFO[sp.tier]?.name ?? String(sp.tier);
    if (Save.discovered(sp.id)) text = t('progress.rumor.known', { name: sp.nameVi, region, tier });
    else {
      const eco = ECOSYSTEM_BY_ID.get(sp.ecosystem);
      text = t('progress.rumor.unknown', { region, tier, eco: eco ? `${ECOSYSTEM_ICON[sp.ecosystem]} ${eco.name.toLowerCase()}` : sp.ecosystem });
    }
    if (regionLock(sp.region)) locked = t('progress.rumor.locked');
  }
  return h('section', { class: 'glass pg-sec pg-rumor' }, h('h3', {}, t('progress.rumor.title')), h('p', { class: 'pg-rumor-text' }, text), locked ? h('div', { class: 'pg-muted' }, '🔒 ', locked) : null);
}

// ---------------------------------------------------------------------------
// Huy hiệu
// ---------------------------------------------------------------------------

function badgesTab(): HTMLElement {
  const d = Save.data;
  const got = BADGES.filter((b) => d.badges[b.id]).length;
  const grid = h('div', { class: 'pg-badges' });
  for (const b of BADGES) {
    const at = d.badges[b.id];
    const p = ruleProgress(b.rule, d, SPECIES_LITE);
    grid.appendChild(
      h(
        'div',
        { class: `pg-badge glass ${at ? 'got' : 'locked'}`, 'data-badge': b.id },
        h('div', { class: 'pg-b-icon', 'aria-hidden': 'true' }, b.icon),
        h(
          'div',
          { class: 'pg-b-main' },
          h('div', { class: 'pg-b-name' }, badgeName(b)),
          h('div', { class: 'pg-b-desc' }, badgeDesc(b, d)),
          at
            ? h('div', { class: 'pg-b-date' }, t('progress.badges.earnedOn', { date: new Date(at).toLocaleDateString(localeOf(getLang())) }))
            : h('div', { class: 'pg-m-row' }, bar(p.have / p.need), h('span', { class: 'pg-m-count' }, t('progress.missions.progress', { have: p.have, need: p.need }))),
        ),
      ),
    );
  }
  return h(
    'div',
    {},
    h('section', { class: 'glass pg-sec' }, h('div', { class: 'pg-head-row' }, h('h3', {}, t('progress.badges.heading')), h('span', { class: 'pill' }, t('progress.badges.count', { n: got, total: BADGES.length }))), h('p', { class: 'pg-muted' }, t('progress.badges.intro'))),
    grid,
  );
}

// ---------------------------------------------------------------------------
// Cửa hàng Xanh
// ---------------------------------------------------------------------------

function shopCard(ctx: UiCtx, it: ShopItem, rerender: () => void): HTMLElement {
  const lv = levelOf(Save.data.shop, it.id);
  const max = maxLevel(it);
  const cost = nextCost(it, lv);
  const green = Save.data.green;
  const name = t(it.nameKey);
  const can = cost !== null && green >= cost;
  const isReef = it.effect.kind === 'reef_piece';
  const icon = isReef && it.effect.kind === 'reef_piece' ? h('div', { class: 'pg-s-art', html: pieceSvg(it.effect.piece, name) }) : h('div', { class: 'pg-s-icon', 'aria-hidden': 'true' }, it.icon);
  const label = cost === null ? (isReef ? t('progress.shop.owned') : t('progress.shop.max')) : lv === 0 ? t('progress.shop.buy', { n: fmt(cost) }) : t('progress.shop.upgrade', { lv: lv + 1, n: fmt(cost) });
  const btn = h(
    'button',
    {
      class: `btn ${can ? 'gold' : ''} pg-buy`,
      disabled: !can,
      'data-item': it.id,
      onclick: () => {
        const r = buyItem(it);
        if (r.ok) {
          Sound.discover(false);
          ctx.toast(t('progress.shop.bought', { icon: it.icon, name }), 'good');
        } else ctx.toast(r.reason === 'max_level' ? t('progress.shop.failMax') : t('progress.shop.failNotEnough'), 'bad');
        rerender();
      },
    },
    label,
  );
  return h(
    'div',
    { class: `pg-shop-card glass${lv > 0 ? ' owned' : ''}`, 'data-shop': it.id },
    h('div', { class: 'pg-s-top' }, icon, h('div', {}, h('h4', {}, name), !isReef ? h('div', { class: 'lv', title: t('progress.shop.level', { lv, max }) }, Array.from({ length: max }, (_, i) => h('i', { class: i < lv ? 'on' : '' }))) : null)),
    h('p', { class: 'pg-muted' }, t(it.descKey)),
    !isReef && max > 1 ? h('div', { class: 'pg-s-level' }, t('progress.shop.level', { lv, max })) : null,
    h('div', { style: 'flex:1' }),
    btn,
    cost !== null && !can ? h('div', { class: 'pg-s-need' }, t('progress.shop.notEnough', { n: fmt(cost - green) })) : null,
  );
}

function shopTab(ctx: UiCtx, rerender: () => void): HTMLElement {
  const gear = SHOP_ITEMS.filter((i) => i.category === 'gear');
  const reef = SHOP_ITEMS.filter((i) => i.category === 'reef');
  return h(
    'div',
    {},
    h(
      'section',
      { class: 'glass pg-sec' },
      h('div', { class: 'pg-head-row' }, h('h3', {}, t('progress.shop.heading')), h('span', { class: 'pill pg-green' }, t('progress.goals.green', { n: fmt(Save.data.green) }))),
      h('p', { class: 'pg-muted' }, t('progress.shop.intro')),
    ),
    h('h3', { class: 'pg-group' }, t('progress.shop.gear')),
    h('p', { class: 'pg-muted pg-group-note' }, t('progress.shop.gearNote')),
    h('div', { class: 'pg-shop' }, gear.map((it) => shopCard(ctx, it, rerender))),
    h('h3', { class: 'pg-group' }, t('progress.shop.reef')),
    h('p', { class: 'pg-muted pg-group-note' }, t('progress.shop.reefNote')),
    h('div', { class: 'pg-shop' }, reef.map((it) => shopCard(ctx, it, rerender))),
  );
}

// ---------------------------------------------------------------------------
// Rạn san hô của tôi
// ---------------------------------------------------------------------------

function reefTab(toShop: () => void): HTMLElement {
  const total = Save.data.greenTotal;
  const st = reefStage(total, REEF_STAGES);
  const stage = REEF_STAGES[st.index];
  const pieces = ownedReefPieces(Save.data.shop, SHOP_ITEMS);
  const allPieces = SHOP_ITEMS.filter((i) => i.category === 'reef').length;
  const stageName = stage ? t(stage.nameKey) : '';
  return h(
    'div',
    { class: 'pg-tab-reef' },
    h('section', { class: 'glass pg-sec pg-reef-box' }, h('div', { class: 'pg-reef-art', html: reefSvg(st.index, REEF_STAGES.length, pieces, t('progress.reef.svgTitle')) })),
    h(
      'section',
      { class: 'glass pg-sec' },
      h('h3', {}, t('progress.reef.stageLabel', { i: st.index + 1, total: REEF_STAGES.length, name: stageName })),
      st.next
        ? h('div', {}, h('div', { class: 'pg-m-row' }, bar(st.progress), h('span', { class: 'pg-m-count' }, `${fmt(total)}/${fmt(st.next.minGreenTotal)}`)), h('p', { class: 'pg-muted' }, t('progress.reef.next', { n: fmt(st.next.minGreenTotal - total), name: t(st.next.nameKey) })))
        : h('div', { class: 'science' }, t('progress.reef.maxed')),
      h('div', { class: 'pg-reef-facts' }, h('span', { class: 'pill' }, t('progress.reef.total', { n: fmt(total) })), h('span', { class: 'pill' }, t('progress.reef.pieces', { n: pieces.length, total: allPieces }))),
      !pieces.length ? h('p', { class: 'pg-muted' }, t('progress.reef.noPieces')) : null,
      h('p', { class: 'pg-muted' }, t('progress.reef.intro')),
      h('div', { class: 'pg-actions' }, h('button', { class: 'btn', onclick: () => (Sound.ui(), toShop()) }, t('progress.reef.toShop'))),
    ),
  );
}
