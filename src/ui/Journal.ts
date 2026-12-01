/**
 * Sổ tay sinh vật (mục 5.4) – LUỒNG C.
 * Lưới thẻ theo vùng + bộ lọc + tab "Cần bảo vệ" + tab "Chưa tìm thấy" (manh mối).
 * Bấm loài đã ghi nhận → THẺ NHANH (ảnh tự chụp, bảo tồn, "Bạn có biết?", số sao) → "Đọc thêm" (thẻ chi tiết + Nguồn)
 * → "So sánh với ảnh thật". Bấm loài chưa ghi nhận → thẻ manh mối (không lộ tên/ảnh).
 * Mọi chữ về loài lấy từ species.json qua toSpeciesView (không bịa); thiếu → "Đang cập nhật".
 */
import {
  SPECIES,
  SPECIES_BY_ID,
  REGIONS,
  REGION_LABEL,
  TIER_INFO,
  RARITY_INFO,
  DANGER_INFO,
  IUCN_INFO,
  BEHAVIOR_HINT,
  ECOSYSTEM_BY_ID,
  ECOSYSTEM_ICON,
  PROTECTED_SPECIES,
  REDBOOK_COLOR,
  REDBOOK_INFO,
  CONSERVATION_FALLBACK,
  isProtected,
  type Species,
  type RegionId,
  type EcosystemId,
  type Iucn,
} from '../data/types';
import contact from '../data/contact.json';
import { getArt } from '../art/species';
import { Save } from '../systems/Save';
import { photoImg } from './photoImg';
import { Sound } from '../systems/Audio';
import { LocalLog } from '../systems/LocalLog';
import { getLang, t } from '../core/i18n';
import { localeOf } from '../core/lang';
import { buildClue, isRedBookProvisional, isUnverified, starTotals, toSpeciesView, RED_BOOK_NO, RED_BOOK_YES } from '../core/species';
import { sourceTitle } from './pages/model';
import { maxStarsFor } from '../core/photoScore';
import type { SpeciesView } from '../core/types';
import { h, clear, artUrl, stars, fmt1 } from './dom';
import { rarityBadge, dangerBadge, BOOK_ICON } from './Hud';
import { ecoChip, ecoPopup } from './Ecosystem';
import { SeaNeeds } from './SeaNeeds';
import { openCompare, closeAllCompare, closeTopCompare } from './compare';
import { shareCardButton } from './class';
import './compare/journal.css';

type Tab = RegionId | 'all' | 'protect' | 'missing';

/** Bản "nhìn" của loài: manh mối ghép từ hệ sinh thái + gợi ý hành vi sẵn có. */
export function speciesView(sp: Species): SpeciesView {
  const eco = ECOSYSTEM_BY_ID.get(sp.ecosystem);
  const clue = buildClue([eco ? t('journal.clue.livesIn', { eco: `${ECOSYSTEM_ICON[sp.ecosystem]} ${eco.name}` }) : '', BEHAVIOR_HINT[sp.behavior]]);
  return toSpeciesView(sp, clue);
}

/** Giá trị chưa xác minh → "Đang cập nhật" */
function shown(v: string | null | undefined): string {
  return isUnverified(v) ? t('common.updating') : String(v);
}

/** Email nhận báo lỗi nội dung (src/data/contact.json). Rỗng/không hợp lệ → ẩn nút. */
function reportEmail(): string {
  const e = String((contact as { contentReportEmail?: string }).contentReportEmail ?? '').trim();
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(e) ? e : '';
}

/** Nhãn Sách Đỏ (có biểu tượng cuốn sách) */
function redBookChip(text: string, title: string, onClick?: () => void): HTMLElement {
  const attrs = { class: 'badge redbook', style: `color:${REDBOOK_COLOR}`, title, onclick: onClick };
  const b = onClick ? h('button', attrs) : h('span', attrs);
  b.innerHTML = BOOK_ICON;
  b.appendChild(h('span', {}, text));
  return b;
}

/** Biểu tượng tình trạng bảo tồn: IUCN + Sách Đỏ (thận trọng với dữ liệu "dự kiến"). */
function consChips(v: SpeciesView, onIucn?: () => void, onRed?: () => void): HTMLElement[] {
  const iu = IUCN_INFO[v.conservation.iucn as Iucn];
  const iucn = iu
    ? h(onIucn ? 'button' : 'span', { class: 'badge qc-iucn', style: `color:${iu.color}`, title: onIucn ? t('journal.cons.iucnTitle') : iu.name, onclick: onIucn }, t('journal.cons.iucn', { name: iu.name }) + (onIucn ? ' ⓘ' : ''))
    : h('span', { class: 'badge qc-iucn muted' }, t('journal.cons.iucnUnknown'));
  let red: HTMLElement;
  if (v.conservation.vnRedBook === RED_BOOK_YES) {
    const prov = isRedBookProvisional(v);
    red = redBookChip((prov ? t('journal.cons.redBookProvisional') : t('journal.cons.redBook')) + (onRed ? ' ⓘ' : ''), prov ? t('journal.cons.redBookProvisionalTitle') : t('journal.cons.redBook'), onRed);
  } else if (v.conservation.vnRedBook === RED_BOOK_NO) red = h('span', { class: 'badge qc-red muted' }, t('journal.cons.redBookNo'));
  else red = h('span', { class: 'badge qc-red muted', title: t('journal.cons.redBookPending') }, t('journal.cons.redBookUnknown'));
  return [iucn, red];
}

export class Journal {
  el: HTMLElement;
  private grid: HTMLElement;
  private progress: HTMLElement;
  private tabsEl: HTMLElement;
  private tab: Tab = 'all';
  private banner: HTMLElement = h('div');
  private sea: SeaNeeds | null = null;
  private f = { tier: '', rarity: '', danger: '', iucn: '' };

  constructor(
    private root: HTMLElement,
    private onClose: () => void,
    initial?: string,
  ) {
    this.grid = h('div', { class: 'grid' });
    this.progress = h('div', { class: 'progress-row' });
    this.tabsEl = h('div', { class: 'tabs', role: 'tablist' });
    const sel = (key: keyof Journal['f'], label: string, opts: [string, string][]) =>
      h(
        'select',
        { 'aria-label': label, onchange: (e: Event) => ((this.f[key] = (e.target as HTMLSelectElement).value), this.render()) },
        h('option', { value: '' }, label),
        opts.map(([v, name]) => h('option', { value: v }, name)),
      );
    const filters = h(
      'div',
      { class: 'filters' },
      sel('tier', t('journal.filter.tier'), [
        ['1', TIER_INFO[1].name],
        ['2', TIER_INFO[2].name],
        ['3', TIER_INFO[3].name],
      ]),
      sel(
        'rarity',
        t('journal.filter.rarity'),
        Object.entries(RARITY_INFO).map(([k, v]) => [k, v.name]),
      ),
      sel(
        'danger',
        t('journal.filter.danger'),
        Object.entries(DANGER_INFO).map(([k, v]) => [k, v.name]),
      ),
      sel(
        'iucn',
        t('journal.filter.iucn'),
        Object.entries(IUCN_INFO).map(([k, v]) => [k, v.name]),
      ),
    );
    this.el = h(
      'div',
      { class: 'screen dim solid journal-screen' },
      h(
        'div',
        { class: 'topbar' },
        h('button', { class: 'btn icon', title: t('journal.close'), 'aria-label': t('journal.close'), onclick: () => this.close() }, '✕'),
        h('h2', {}, t('journal.title')),
        h('button', { class: 'btn sea-btn', onclick: () => (Sound.ui(), this.openSea()) }, t('journal.seaBtn')),
        h('div', { class: 'spacer' }),
        this.progress,
      ),
      h('div', { class: 'journal' }, this.tabsEl, filters, h('div', { class: 'grid-wrap scroll' }, this.grid)),
    );
    root.appendChild(this.el);
    const sp = initial ? SPECIES_BY_ID.get(initial) : undefined;
    if (sp) this.tab = sp.region;
    this.render();
    if (sp) {
      if (Save.discovered(sp.id)) this.quick(sp);
      else this.clue(sp);
    }
  }

  close() {
    closeAllCompare();
    this.el.remove();
    this.root.querySelectorAll('.detail, .eco-pop').forEach((n) => n.remove());
    this.sea?.close();
    this.sea = null;
    this.onClose();
  }

  /**
   * Esc: đóng lớp trên cùng (màn so sánh → bảng hệ sinh thái → "Đọc thêm" → thẻ nhanh/manh mối → màn Biển Đông).
   * Trả về false nếu không còn lớp nào.
   */
  back(): boolean {
    if (closeTopCompare()) return true;
    for (const sel of ['.eco-pop', '.detail']) {
      const all = this.root.querySelectorAll(sel);
      if (all.length) {
        all[all.length - 1].remove();
        return true;
      }
    }
    if (this.sea) {
      this.sea.close();
      this.sea = null;
      return true;
    }
    return false;
  }

  /** Mở màn "Biển Đông cần chúng" (có thể cuộn tới một hệ sinh thái) */
  openSea(focus?: EcosystemId) {
    this.root.querySelectorAll('.eco-pop, .detail').forEach((n) => n.remove());
    this.sea?.close();
    this.sea = new SeaNeeds(this.root, (sp) => this.quick(sp), focus);
    const close = this.sea.close.bind(this.sea);
    this.sea.close = () => {
      close();
      this.sea = null;
    };
  }

  private render() {
    const tabScroll = this.tabsEl.scrollLeft;
    clear(this.tabsEl);
    const missingAll = SPECIES.filter((s) => !Save.discovered(s.id));
    const tabs: [Tab, string][] = [['all', t('journal.tab.all')], ...REGIONS.map((r) => [r.id, r.short] as [Tab, string]), ['protect', t('journal.tab.protect')], ['missing', t('journal.tab.missing')]];
    for (const [id, name] of tabs) {
      const list = this.listOf(id);
      const n = list.filter((s) => Save.discovered(s.id)).length;
      const label = id === 'missing' ? t('journal.tab.missingCount', { name, n: missingAll.length }) : t('journal.tab.count', { name, n, total: list.length });
      this.tabsEl.appendChild(
        h(
          'button',
          { class: `tab${id === 'protect' ? ' protect' : ''}${id === 'missing' ? ' missing' : ''}${this.tab === id ? ' on' : ''}`, role: 'tab', 'aria-selected': this.tab === id ? 'true' : 'false', 'data-tab': id, onclick: () => ((this.tab = id), Sound.ui(), this.render()) },
          label,
        ),
      );
    }
    // màn hẹp: hàng tab cuộn ngang – vẽ lại vẫn giữ chỗ đang cuộn, tab đang chọn luôn thấy được
    this.tabsEl.scrollLeft = tabScroll;
    this.tabsEl.querySelector('.tab.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const all = this.listOf(this.tab);
    // tab "Chưa tìm thấy": tiến độ tính trên toàn bộ loài
    const base = this.tab === 'missing' ? SPECIES : all;
    const found = base.filter((s) => Save.discovered(s.id)).length;
    const pct = base.length ? Math.round((found / base.length) * 100) : 0;
    const st = starTotals(SPECIES, Save.data.species);
    clear(this.progress);
    this.progress.append(
      h('span', { class: 'pill stars-total', title: t('journal.starsTotalTitle') }, t('journal.starsTotal', { got: st.got, max: st.max })),
      h('span', { class: 'pill found-total' }, t('journal.progress', { found, total: base.length, pct })),
      h('div', { class: 'bar' }, h('i', { style: `width:${pct}%` })),
    );
    this.banner.remove();
    if (this.tab === 'protect') {
      this.banner = h(
        'div',
        { class: 'protect-banner' },
        h('div', { class: 'pb-text' }, h('b', {}, t('journal.protectBanner.title', { found, total: all.length })), h('span', {}, t('journal.protectBanner.text'))),
        h('div', { class: 'bar red' }, h('i', { style: `width:${pct}%` })),
      );
      this.tabsEl.after(this.banner);
    } else if (this.tab === 'missing') {
      this.banner = h(
        'div',
        { class: 'missing-banner' },
        all.length ? [h('b', {}, t('journal.missingBanner.title', { n: all.length })), h('span', {}, t('journal.missingBanner.text'))] : h('b', {}, t('journal.missingBanner.done')),
      );
      this.tabsEl.after(this.banner);
    }
    const list = all.filter((s) => (!this.f.tier || String(s.tier) === this.f.tier) && (!this.f.rarity || s.rarity === this.f.rarity) && (!this.f.danger || s.danger === this.f.danger) && (!this.f.iucn || s.iucn === this.f.iucn));
    clear(this.grid);
    list.forEach((sp, i) => this.grid.appendChild(this.card(sp, i)));
    if (!list.length && (this.tab !== 'missing' || all.length)) this.grid.appendChild(h('div', { class: 'grid-empty' }, t('journal.filter.none')));
  }

  private listOf(tab: Tab): Species[] {
    if (tab === 'all') return SPECIES;
    if (tab === 'protect') return PROTECTED_SPECIES;
    if (tab === 'missing') return SPECIES.filter((s) => !Save.discovered(s.id));
    return SPECIES.filter((s) => s.region === tab);
  }

  private card(sp: Species, i: number) {
    const known = Save.discovered(sp.id);
    const rec = Save.data.species[sp.id];
    const open = () => {
      Sound.ui();
      if (known) this.quick(sp);
      else this.clue(sp);
    };
    // tab "Chưa tìm thấy": không lộ cả bóng đen – chỉ dấu "?"
    const thumb = !known && this.tab === 'missing' ? h('div', { class: 'q-bubble', 'aria-hidden': 'true' }, '?') : h('img', { src: artUrl(sp.id), alt: known ? sp.nameVi : t('journal.unknown'), loading: 'lazy', decoding: 'async' });
    const eco = ECOSYSTEM_BY_ID.get(sp.ecosystem);
    return h(
      'div',
      {
        class: `scard${known ? '' : ' unknown'}`,
        role: 'button',
        tabindex: 0,
        'data-species': known ? sp.id : null,
        'aria-label': known ? sp.nameVi : t('journal.unknown'),
        style: `animation-delay:${Math.min(i, 20) * 25}ms`,
        onclick: open,
        onkeydown: (e: Event) => (e as KeyboardEvent).key === 'Enter' && open(),
      },
      h('span', { class: 'rdot', style: `background:${RARITY_INFO[sp.rarity].color};box-shadow:0 0 8px ${RARITY_INFO[sp.rarity].color}` }),
      known && sp.redBookVN ? h('span', { class: 'rb-mark', title: t('journal.cons.redBookProvisional'), style: `color:${REDBOOK_COLOR}`, html: BOOK_ICON }) : null,
      h('div', { class: 'thumb' }, thumb),
      known
        ? [h('div', { class: 'nm' }, sp.nameVi), h('div', { class: 'sci', style: 'font-size:16px' }, shown(sp.nameSci)), h('div', { class: 'card-stars', title: t('journal.starsTitle') }, stars(rec?.bestStars ?? 0, maxStarsFor(sp.behavior)))]
        : [
            h('div', { class: 'nm' }, t('journal.unknownName')),
            h('div', { class: 'hint' }, t('journal.where', { region: REGION_LABEL[sp.region], tier: sp.tier })),
            eco ? h('div', { class: 'hint eco' }, t('journal.clue.livesIn', { eco: `${ECOSYSTEM_ICON[sp.ecosystem]} ${eco.name}` })) : null,
            h('div', { class: 'hint clue' }, shown(BEHAVIOR_HINT[sp.behavior])),
          ],
    );
  }

  /** Lớp phủ dùng chung cho thẻ nhanh / thẻ manh mối / "Đọc thêm". */
  private layer(cls: string, label: string, panel: (close: () => void) => HTMLElement): HTMLElement {
    const close = () => wrap.remove();
    const wrap: HTMLElement = h('div', { class: `detail ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label, onclick: (e: Event) => e.target === wrap && close() }, panel(close));
    this.root.appendChild(wrap);
    (wrap.querySelector('.qc-x') as HTMLElement | null)?.focus({ preventScroll: true });
    return wrap;
  }

  /** THẺ NHANH: tên, ảnh tự chụp (chưa có → hình vẽ), bảo tồn, "Bạn có biết?", số sao + các nút. Không cần cuộn trên 390×844. */
  private quick(sp: Species) {
    this.root.querySelectorAll('.detail').forEach((n) => n.remove());
    const v = speciesView(sp);
    const rec = Save.data.species[sp.id];
    const max = maxStarsFor(sp.behavior);
    const best = Math.min(max, rec?.bestStars ?? 0);
    const email = reportEmail();
    this.layer('qc-wrap', sp.nameVi, (close) =>
      h(
        'div',
        { class: 'qcard glass', 'data-species': sp.id },
        h(
          'div',
          { class: 'qc-head' },
          h('div', { class: 'qc-title' }, h('h2', {}, shown(v.nameVi)), h('div', { class: 'sci' }, shown(v.nameSci))),
          h('button', { class: 'btn icon qc-x', title: t('common.close'), 'aria-label': t('common.close'), onclick: close }, '✕'),
        ),
        h(
          'figure',
          { class: 'qc-photo' },
          h('div', { class: 'qc-img' }, rec?.photo ? photoImg(sp.id, rec.photo, { alt: t('journal.quick.photoAlt', { name: sp.nameVi }) }) : h('img', { class: 'art', src: artUrl(sp.id), alt: t('journal.quick.artAlt', { name: sp.nameVi }) })),
          h('figcaption', {}, rec?.photo ? t('journal.quick.yourPhoto') : t('journal.quick.artwork'), rec?.count ? h('span', { class: 'qc-seen' }, ' · ', t('journal.quick.seen', { n: rec.count })) : null),
        ),
        h('div', { class: 'qc-row' }, h('span', { class: 'qc-stars', title: t('journal.starsTitle') }, stars(best, max), h('b', {}, t('journal.stars', { n: best, max }))), ...consChips(v)),
        h('div', { class: 'qc-fact' }, h('h4', {}, t('journal.quick.fact')), h('p', {}, shown(v.quickFact))),
        h(
          'div',
          { class: 'qc-actions' },
          h('button', { class: 'btn primary qc-more', onclick: () => (Sound.ui(), this.readMore(sp)) }, t('journal.quick.readMore')),
          h('button', { class: 'btn qc-compare', onclick: () => (Sound.ui(), openCompare(this.root, sp.id)) }, t('journal.quick.compare')),
          shareCardButton(sp.id),
          email ? h('a', { class: 'btn ghost qc-report', href: `mailto:${email}?subject=${encodeURIComponent(t('journal.quick.reportSubject', { name: sp.nameVi, id: sp.id }))}` }, t('journal.quick.report')) : null,
        ),
      ),
    );
  }

  /** Thẻ manh mối của loài chưa ghi nhận: không lộ tên, không lộ hình. */
  private clue(sp: Species) {
    this.root.querySelectorAll('.detail').forEach((n) => n.remove());
    const v = speciesView(sp);
    const eco = ECOSYSTEM_BY_ID.get(sp.ecosystem);
    this.layer('qc-wrap', t('journal.unknown'), (close) =>
      h(
        'div',
        { class: 'qcard glass clue-card' },
        h('div', { class: 'qc-head' }, h('div', { class: 'qc-title' }, h('h2', {}, t('journal.unknown')), h('div', { class: 'sci' }, t('journal.unknownName'))), h('button', { class: 'btn icon qc-x', title: t('common.close'), 'aria-label': t('common.close'), onclick: close }, '✕')),
        h('div', { class: 'qc-img q-big', 'aria-hidden': 'true' }, '?'),
        h(
          'div',
          { class: 'facts' },
          t('journal.clue.region'),
          h('b', {}, REGION_LABEL[sp.region]),
          t('journal.clue.tier'),
          h('b', {}, t('journal.detail.tierValue', { name: TIER_INFO[sp.tier].name, range: TIER_INFO[sp.tier].range })),
        ),
        h(
          'div',
          { class: 'qc-fact clue-box' },
          h('h4', {}, t('journal.clue.title')),
          isUnverified(v.clue) ? h('p', {}, t('common.updating')) : h('ul', {}, eco ? h('li', {}, t('journal.clue.livesIn', { eco: `${ECOSYSTEM_ICON[sp.ecosystem]} ${eco.name}` })) : null, BEHAVIOR_HINT[sp.behavior] ? h('li', {}, BEHAVIOR_HINT[sp.behavior]) : null),
        ),
        h('p', { class: 'clue-hint' }, t('journal.clue.hint')),
      ),
    );
  }

  /** "Đọc thêm": nội dung thẻ chi tiết + mục Nguồn. Ghi đo lường cục bộ (LocalLog.readMore). */
  private readMore(sp: Species) {
    LocalLog.readMore(sp.id);
    this.root.querySelector('.detail.full')?.remove();
    const v = speciesView(sp);
    const rec = Save.data.species[sp.id];
    const iu = IUCN_INFO[v.conservation.iucn as Iucn];
    const iucnText = iu ? h('div', { class: 'box-warn', style: `display:none;border-color:${iu.color};background:rgba(255,255,255,0.06)` }, h('b', {}, iu.name + ': '), iu.text) : null;
    const redText = h('div', { class: 'box-redbook', style: 'display:none' }, h('b', {}, t('journal.cons.redBookWhat')), REDBOOK_INFO, isRedBookProvisional(v) ? h('p', { class: 'rb-pending' }, t('journal.cons.redBookPending')) : null);
    const toggle = (el: HTMLElement | null) => el && (el.style.display = el.style.display === 'none' ? '' : 'none');
    const cons = isProtected(sp);
    const sizeText = sp.sizeCm >= 100 ? t('journal.detail.meters', { n: (sp.sizeCm / 100).toLocaleString(localeOf(getLang())) }) : t('journal.detail.cm', { n: sp.sizeCm });
    const usesShared = !(sp.sources && sp.sources.length);
    this.layer('full', sp.nameVi, (close) =>
      h(
        'div',
        { class: 'sheet glass' },
        h(
          'div',
          { class: 'left' },
          h('div', { class: 'bigart' }, h('img', { src: artUrl(sp.id), alt: t('journal.quick.artAlt', { name: sp.nameVi }) })),
          rec?.photo ? h('div', { class: 'best-photo' }, photoImg(sp.id, rec.photo, { alt: t('journal.quick.photoAlt', { name: sp.nameVi }) }), h('div', {}, h('div', { style: 'font-weight:700' }, t('journal.quick.yourPhoto')), stars(rec.bestStars, maxStarsFor(sp.behavior)), h('div', { style: 'color:#a9c9d6' }, t('journal.quick.seen', { n: rec.count })))) : null,
          h('div', { class: 'size-cmp', html: sizeCompare(sp) }),
        ),
        h(
          'div',
          { class: 'right scroll' },
          h(
            'div',
            { style: 'display:flex;gap:10px;align-items:flex-start' },
            h(
              'div',
              { style: 'flex:1;min-width:0' },
              h('h2', {}, shown(v.nameVi)),
              h('div', { class: 'sci', style: 'font-size:18px' }, shown(v.nameSci)),
              // dòng tên tiếng Anh – bỏ khi tên hiển thị đã là tên tiếng Anh (chơi bằng tiếng Anh), tránh lặp tên
              sp.nameEn && sp.nameEn.trim().toLowerCase() !== String(v.nameVi).trim().toLowerCase() ? h('div', { class: 'det-name-en', style: 'color:#a9c9d6' }, shown(sp.nameEn)) : null,
            ),
            h('button', { class: 'btn icon qc-x', title: t('journal.detail.close'), 'aria-label': t('journal.detail.close'), onclick: close }, '✕'),
          ),
          h(
            'div',
            { class: 'badges', style: 'justify-content:flex-start' },
            rarityBadge(sp),
            dangerBadge(sp),
            ...consChips(
              v,
              () => toggle(iucnText),
              () => toggle(redText),
            ),
          ),
          iucnText,
          redText,
          h('div', { class: 'id-box' }, h('h4', {}, t('journal.detail.identify')), h('p', {}, shown(sp.appearance))),
          h(
            'div',
            { class: 'eco-box' },
            h('h4', {}, t('journal.detail.ecoRole')),
            ecoChip(sp.ecosystem, () => ecoPopup(this.root, sp.ecosystem, { label: t('journal.detail.ecoMore'), run: () => this.openSea(sp.ecosystem) })),
            h('p', {}, shown(sp.ecoRole)),
          ),
          h(
            'div',
            { class: 'facts' },
            t('journal.detail.size'),
            h('b', {}, sp.sizeCm > 0 ? sizeText : t('common.updating')),
            t('journal.detail.region'),
            h('b', {}, REGION_LABEL[sp.region]),
            t('journal.detail.tier'),
            h('b', {}, t('journal.detail.tierValue', { name: TIER_INFO[sp.tier].name, range: TIER_INFO[sp.tier].range })),
          ),
          h('div', {}, h('h4', {}, t('journal.detail.description')), h('p', {}, shown(sp.description))),
          h('div', {}, h('h4', {}, t('journal.quick.fact')), h('p', {}, shown(v.quickFact))),
          sp.dangerNote ? h('div', { class: 'box-warn' }, h('h4', { style: 'color:#ff8f8f' }, t('journal.detail.danger')), h('p', {}, sp.dangerNote)) : null,
          cons ? h('div', { class: 'box-cons' }, h('h4', {}, t('journal.cons.message')), h('p', {}, sp.conservation ?? CONSERVATION_FALLBACK)) : null,
          sp.needsVerification ? h('div', { class: 'verify' }, t('journal.detail.verify')) : null,
          h(
            'div',
            { class: 'src-box' },
            h('h4', {}, t('journal.detail.sources')),
            usesShared ? h('p', { class: 'src-note' }, t('journal.detail.sourcesShared')) : null,
            h(
              'ul',
              {},
              v.sources.map((s) => {
                const title = sourceTitle(s);
                return h('li', {}, s.url && /^https:\/\//.test(s.url) ? h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, title) : title);
              }),
            ),
            h('p', { class: 'src-note' }, t('journal.detail.lastVerified', { date: v.conservation.lastVerified ?? t('common.updating') })),
          ),
        ),
      ),
    );
  }
}

/** Hình so sánh kích thước với người thợ lặn cao 1,7 m. */
function sizeCompare(sp: Species): string {
  const W = 460;
  const H = 96;
  const human = 170;
  const art = getArt(sp.id);
  const [vw, vh] = art.viewBox;
  const imgWcm = sp.sizeCm * (vw / art.lengthUnits);
  const imgHcm = (imgWcm * vh) / vw;
  const avail = H - 20;
  // một tỉ lệ chung cho cả người và sinh vật
  const k = Math.min((W - 150) / imgWcm, avail / human, avail / imgHcm);
  const ph = human * k;
  const pw = ph * 0.32;
  const px = 30;
  const py = H - 16;
  const dw = Math.max(5, imgWcm * k);
  const dh = Math.max(4, imgHcm * k);
  const humanSvg = `<g transform="translate(${px} ${py - ph}) scale(${pw / 32} ${ph / 100})" fill="#9fd8e6" fill-opacity="0.85">
    <circle cx="16" cy="9" r="8"/><path d="M6 20Q16 15 26 20L28 56L23 56L22 98L17 98L16 62L15 98L10 98L9 56L4 56Z"/></g>`;
  const note =
    sp.sizeCm > human
      ? t('journal.size.times', { n: fmt1(sp.sizeCm / human) })
      : sp.sizeCm < 20
        ? t('journal.size.hand')
        : t('journal.size.percent', { n: Math.round((sp.sizeCm / human) * 100) });
  const ix = px + pw + 40;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Be Vietnam Pro, sans-serif">
  <line x1="0" y1="${py}" x2="${W}" y2="${py}" stroke="#a9c9d6" stroke-opacity="0.4"/>
  ${humanSvg}
  <text x="${px + pw / 2}" y="${H - 2}" font-size="13" fill="#a9c9d6" text-anchor="middle">${t('journal.size.human')}</text>
  <image href="${artUrl(sp.id)}" x="${ix}" y="${py - dh}" width="${dw}" height="${dh}" preserveAspectRatio="none"/>
  <text x="${ix}" y="${H - 2}" font-size="13" fill="#a9c9d6">${note}</text>
</svg>`;
}

export { REGIONS };
