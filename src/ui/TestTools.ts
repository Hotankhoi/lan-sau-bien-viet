/**
 * Chế độ kiểm thử (?test=1): dải cam "CHẾ ĐỘ KIỂM THỬ" + bảng công cụ (phím F9 hoặc nút trên dải cam).
 * Chỉ được tải khi bật chế độ kiểm thử; mọi thay đổi chỉ nằm trong bộ lưu kiểm thử.
 */
import { REGIONS, SPECIES, SPECIES_BY_ID, TIER_INFO, isProtected, type RegionId, type Tier } from '../data/types';
import { Save } from '../systems/Save';
import { TestOpts } from '../systems/testFlag';
import { fullSave, emptySave, fillTestPhotos, cancelTestPhotos } from '../systems/TestData';
import { Flow } from '../game/flow';
import { bus } from '../game/bus';
import { h } from './dom';
import { toast } from './Hud';
import { t } from '../core/i18n';
import type { DiveScene } from '../scenes/DiveScene';

export interface TestApi {
  root: HTMLElement;
  isDiving: () => boolean;
  dive: (region: RegionId, tier: Tier) => void;
  title: () => void;
  refresh: () => void;
}

const OPTS_KEY = 'lan-sau-test-opts';

export function installTestTools(api: TestApi) {
  try {
    Object.assign(TestOpts, JSON.parse(localStorage.getItem(OPTS_KEY) ?? '{}'));
  } catch {
    /* bỏ qua */
  }
  const saveOpts = () => {
    try {
      localStorage.setItem(OPTS_KEY, JSON.stringify(TestOpts));
    } catch {
      /* bỏ qua */
    }
  };

  const progress = h('span', { class: 'tb-progress' });
  const status = h('div', { class: 'tt-status', role: 'status' });
  const say = (text: string) => {
    status.textContent = text;
  };

  const startPhotos = () =>
    fillTestPhotos((done, total) => {
      progress.textContent = done < total ? ` · ${t('tools.photos', { done, total })}` : '';
    });

  // lần đầu mở ?test=1: tạo bộ lưu "đã có tất cả"
  if (!Save.hadStored) {
    Save.replace(fullSave(Save.data));
    api.refresh();
  }
  startPhotos();

  // ---------- gọi loài ----------
  const scene = () => Flow.scene<DiveScene>();
  const summon = async (id: string) => {
    const sp = SPECIES_BY_ID.get(id);
    if (!sp) return;
    const sc = scene();
    if (api.isDiving() && sc?.ready) {
      const ok = await sc.spawnTest(id);
      say(ok ? t('tools.summoned', { name: sp.nameVi }) : t('tools.summonFail'));
      if (ok) close();
      return;
    }
    // chưa lặn: vào đúng vùng/tầng của loài rồi gọi ra khi lượt lặn sẵn sàng
    say(t('tools.diving', { region: REGIONS.find((r) => r.id === sp.region)?.short ?? sp.region, tier: sp.tier, name: sp.nameVi }));
    bus.once('dive:ready', () => setTimeout(() => scene()?.spawnTest(id), 400));
    close();
    api.dive(sp.region, sp.tier);
  };
  /** Gọi một loài và xóa nó khỏi Sổ tay kiểm thử để khi chụp hiện thẻ ghi nhận đặc biệt */
  const summonFresh = (list: string[], label: string) => {
    if (!list.length) return;
    const id = list[Math.floor(Math.random() * list.length)];
    Save.update((d) => {
      delete d.species[id];
    });
    toast(api.root, t('tools.fresh', { label, name: SPECIES_BY_ID.get(id)!.nameVi }), 'info');
    summon(id);
  };

  // ---------- bảng ----------
  const jump = h(
    'div',
    { class: 'tt-jump' },
    REGIONS.map((r) =>
      h(
        'div',
        { class: 'tt-row' },
        h('span', { class: 'tt-reg' }, r.short),
        r.tiers.map((tr) => h('button', { class: 'btn tt-btn', 'data-jump': `${r.id}:${tr}`, title: `${r.name} · ${TIER_INFO[tr].name}`, onclick: () => (close(), api.dive(r.id, tr)) }, t('tools.tier', { n: tr }))),
      ),
    ),
  );

  const o2 = h('input', { type: 'checkbox', class: 'tt-o2' }) as HTMLInputElement;
  o2.checked = TestOpts.infiniteO2;
  o2.addEventListener('change', () => {
    TestOpts.infiniteO2 = o2.checked;
    saveOpts();
    say(o2.checked ? t('tools.o2On') : t('tools.o2Off'));
  });

  const select = h(
    'select',
    { class: 'tt-select', 'aria-label': t('tools.pick') },
    REGIONS.map((r) =>
      h(
        'optgroup',
        { label: r.name },
        SPECIES.filter((s) => s.region === r.id).map((s) => h('option', { value: s.id }, `${s.nameVi} · T${s.tier}${s.rarity === 'huyen_thoai' ? ' ★' : ''}${s.redBookVN ? ' 📕' : ''}`)),
      ),
    ),
  ) as HTMLSelectElement;

  // ưu tiên loài huyền thoại KHÔNG thuộc nhóm cần bảo vệ để thấy đúng thẻ vàng "★ LOÀI HUYỀN THOẠI ★"
  // (loài vừa huyền thoại vừa cần bảo vệ sẽ hiện thẻ viền đỏ son, giống nút Sách Đỏ)
  const legendAll = SPECIES.filter((s) => s.rarity === 'huyen_thoai');
  const legendPlain = legendAll.filter((s) => !isProtected(s));
  const legends = (legendPlain.length ? legendPlain : legendAll).map((s) => s.id);
  const redbook = SPECIES.filter((s) => s.redBookVN && s.rarity !== 'huyen_thoai' && isProtected(s)).map((s) => s.id);

  const panel = h(
    'div',
    { class: 'test-panel glass scroll', role: 'dialog', 'aria-label': t('tools.panel'), hidden: true },
    h('div', { class: 'tt-head' }, h('h3', {}, t('tools.head')), h('span', { class: 'tt-key' }, 'F9'), h('button', { class: 'btn icon tt-close', title: t('common.close'), onclick: () => close() }, '✕')),
    h('h4', {}, t('tools.jump')),
    jump,
    h('h4', {}, t('tools.dive')),
    h('label', { class: 'tt-toggle' }, o2, ' ', t('tools.o2')),
    h('div', { class: 'tt-summon' }, select, h('button', { class: 'btn primary tt-call', onclick: () => summon(select.value) }, t('tools.call'))),
    h('p', { class: 'tt-note' }, t('tools.callNote')),
    h('h4', {}, t('tools.special')),
    h(
      'div',
      { class: 'tt-grid' },
      h('button', { class: 'btn gold tt-legend', onclick: () => summonFresh(legends, t('tools.legend')) }, t('tools.legendBtn')),
      h('button', { class: 'btn tt-redbook', onclick: () => summonFresh(redbook, t('tools.redbook')) }, t('tools.redbookBtn')),
    ),
    h('p', { class: 'tt-note' }, t('tools.specialNote')),
    h('h4', {}, t('tools.save')),
    h(
      'div',
      { class: 'tt-grid' },
      h(
        'button',
        {
          class: 'btn tt-reset-empty',
          onclick: () => {
            cancelTestPhotos();
            progress.textContent = '';
            Save.replace(emptySave(Save.data));
            close();
            api.title();
            toast(api.root, t('tools.emptyDone'), 'info');
          },
        },
        t('tools.emptyBtn'),
      ),
      h(
        'button',
        {
          class: 'btn tt-reset-full',
          onclick: () => {
            Save.replace(fullSave(Save.data));
            startPhotos();
            close();
            api.title();
            toast(api.root, t('tools.fullDone'), 'info');
          },
        },
        t('tools.fullBtn'),
      ),
    ),
    status,
    h('p', { class: 'tt-note' }, t('tools.note')),
  );

  const open = () => {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
  };
  function close() {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }
  const toggle = () => (panel.hidden ? open() : close());

  const btn = h('button', { class: 'tb-tools', title: t('tools.btnTitle'), 'aria-expanded': 'false', onclick: () => toggle() }, '🧰');
  const banner = h('div', { class: 'test-banner' }, h('span', {}, t('tools.banner')), progress, btn);

  document.body.append(banner, panel);
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'F9') {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }
    },
    true,
  );
  // phím trong bảng (chọn loài…) không được điều khiển thợ lặn
  panel.addEventListener('keydown', (e) => e.key !== 'F9' && e.key !== 'Escape' && e.stopPropagation());
}
