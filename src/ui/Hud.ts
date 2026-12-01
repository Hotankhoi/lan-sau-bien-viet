/** HUD khi lặn: oxy, độ sâu, áp suất, điểm, minimap, khung ngắm, cảnh báo, kết quả ảnh. */
import { bus, type HudState, type PhotoResult } from '../game/bus';
import { Input } from '../game/input';
import { SPECIES_BY_ID, RARITY_INFO, DANGER_INFO, REDBOOK_COLOR, CONSERVATION_FALLBACK, isProtected, type Species, sciName } from '../data/types';
import { Save } from '../systems/Save';
import { shouldMove } from '../core/overlap';
import { photoImg } from './photoImg';
import { h, artUrl, stars, fmt, fmt1 } from './dom';
import { touchLayer, touchPauseButton } from './controls';
import type { AchievementDef } from '../systems/Achievement';
import type { AimHud } from '../scenes/DiveScene';
import { t } from '../core/i18n';
import { shiftInside } from '../core/shiftInside';
import { maybeAutoCompare } from './compare';

export function toast(root: HTMLElement, text: string, kind = 'info') {
  let box = root.querySelector('.toasts') as HTMLElement | null;
  if (!box) {
    box = h('div', { class: 'toasts' });
    root.appendChild(box);
  }
  const el = h('div', { class: `toast ${kind}` }, text);
  box.appendChild(el);
  while (box.children.length > 4) box.firstChild!.remove();
  setTimeout(() => el.remove(), 3600);
}

export function rarityBadge(sp: Species) {
  const r = RARITY_INFO[sp.rarity];
  return h('span', { class: `badge r-${sp.rarity}`, style: `color:${r.color}` }, r.name);
}
/** Biểu tượng cuốn sách (đỏ son) cho huy hiệu Sách Đỏ Việt Nam */
export const BOOK_ICON =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 4.5C4 3.7 4.7 3 5.5 3H19v15H6a2 2 0 0 0-2 2z" fill="currentColor"/><path d="M4 20a2 2 0 0 0 2 2h13v-4H6a2 2 0 0 0-2 2z" fill="currentColor" opacity=".55"/><path d="M8 7h8M8 10h6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>';
/** Huy hiệu Sách Đỏ Việt Nam; onClick (nếu có) để hiện giải thích */
export function redBookBadge(onClick?: () => void) {
  const name = t('controls.card.redBook');
  const attrs = { class: 'badge redbook', style: `color:${REDBOOK_COLOR}`, title: onClick ? t('controls.card.redBookInfo') : name, onclick: onClick };
  const b = onClick ? h('button', attrs) : h('span', attrs);
  b.innerHTML = BOOK_ICON;
  b.appendChild(h('span', {}, name + (onClick ? ' ⓘ' : '')));
  return b;
}
export function dangerBadge(sp: Species) {
  const d = DANGER_INFO[sp.danger];
  return h('span', { class: 'badge', style: `color:${d.color}` }, (sp.danger === 'an_toan' ? t('controls.card.safe') : t('controls.card.warn')) + d.name);
}

export class Hud {
  el: HTMLElement;
  private o2: HTMLElement;
  private o2Bar: HTMLElement;
  private o2Txt: HTMLElement;
  private depthM: HTMLElement;
  private atm: HTMLElement;
  private green: HTMLElement;
  private research: HTMLElement;
  private newc: HTMLElement;
  private vf: HTMLElement;
  private vfLabel: HTMLElement;
  private vfName: HTMLElement;
  private vfStars: HTMLElement;
  private vfHint: HTMLElement;
  private vfFocus: HTMLElement;
  private markers: HTMLElement;
  private surf: HTMLElement;
  private flash: HTMLElement;
  private mini: HTMLCanvasElement;
  private lampBtn: HTMLElement;
  private scanBtn: HTMLElement;
  private scanCd: HTMLElement;
  private tut: HTMLElement | null = null;
  /** lúc xét chỗ đặt hướng dẫn gần nhất (ms) */
  private tutAt = 0;
  private popT: number | undefined;
  private offs: (() => void)[] = [];
  private queue: (() => void)[] = [];
  private modalOpen = false;
  private dead = false;
  private lastStars = -1;

  constructor(
    private root: HTMLElement,
    private openJournal: (id?: string) => void,
    openPause: () => void,
    /** màn Tạm dừng hoặc Sổ tay đang mở trên lượt lặn */
    private busy: () => boolean = () => false,
  ) {
    this.o2Bar = h('i');
    this.o2Txt = h('span', { class: 'o2-txt' }, t('controls.hud.pct', { n: 100 }));
    this.o2 = h('div', { class: 'o2' }, h('span', {}, t('controls.hud.o2')), h('div', { class: 'o2-bar' }, this.o2Bar), this.o2Txt);
    this.green = h('span', { class: 'pill', title: t('controls.hud.greenTitle') }, t('controls.hud.green', { n: 0 }));
    this.research = h('span', { class: 'pill', title: t('controls.hud.researchTitle') }, t('controls.hud.research', { n: 0 }));
    this.newc = h('span', { class: 'pill', title: t('controls.hud.newTitle') }, t('controls.hud.newCount', { n: 0 }));
    this.depthM = h('div', { class: 'm' }, '0');
    this.atm = h('div', { class: 'atm' }, t('controls.hud.pressure', { n: fmt1(1) }));
    this.mini = h('canvas', { width: 420, height: 184 });
    this.vfName = h('span', { class: 'vf-name' });
    this.vfStars = h('span', { class: 'vf-stars' });
    this.vfLabel = h('div', { class: 'vf-label' }, this.vfName, this.vfStars);
    this.vfHint = h('div', { class: 'vf-hint' });
    this.vfFocus = h('i');
    this.vf = h('div', { class: 'viewfinder', style: 'opacity:0' }, this.vfLabel, h('div', { class: 'vf-focus' }, this.vfFocus), this.vfHint);
    this.markers = h('div', { class: 'passthru' });
    this.surf = h('div', { class: 'surfacing glass', style: 'display:none' });
    this.flash = h('div', { class: 'flash' });
    this.lampBtn = h('button', { class: 'tool', title: t('controls.hud.lamp'), 'aria-label': t('controls.hud.lamp'), onclick: () => (Input.lampToggle = true) }, '🔦', h('span', { class: 'key' }, 'F'));
    this.scanCd = h('div', { class: 'cd', style: 'transform:scaleY(0)' });
    this.scanBtn = h('button', { class: 'tool', title: t('controls.hud.scan'), 'aria-label': t('controls.hud.scan'), onclick: () => (Input.scan = true) }, '📡', this.scanCd, h('span', { class: 'key' }, 'E'));
    const tools = h(
      'div',
      { class: 'hud-tools' },
      this.lampBtn,
      this.scanBtn,
      h('button', { class: 'tool', title: t('controls.hud.journal'), 'aria-label': t('controls.hud.journal'), onclick: () => this.openJournal() }, '📖', h('span', { class: 'key' }, 'Tab')),
    );
    const tr = h('div', { class: 'hud-tr' }, h('div', { class: 'minimap glass' }, this.mini), h('div', { class: 'depth glass' }, this.depthM, this.atm));
    this.el = h(
      'div',
      { class: 'hud' },
      this.markers,
      this.vf,
      h('div', { class: 'hud-tl glass' }, this.o2, h('div', { class: 'hud-stats' }, this.green, this.research, this.newc)),
      tr,
      tools,
      this.surf,
      this.flash,
    );
    const touch = touchLayer(() => this.openJournal());
    if (touch) {
      this.el.appendChild(touch);
      tr.appendChild(touchPauseButton(openPause));
      this.el.classList.add('has-touch');
    }
    root.appendChild(this.el);

    const on = <T>(ev: string, fn: (a: T) => void) => {
      bus.on(ev, fn);
      this.offs.push(() => bus.off(ev, fn));
    };
    on<HudState>('hud', (s) => this.update(s));
    on<AimHud | null>('aim:hud', (a) => this.aimHud(a));
    on('flash', () => {
      this.flash.classList.remove('go');
      void this.flash.offsetWidth;
      this.flash.classList.add('go');
    });
    on<PhotoResult>('photo', (r) => this.photo(r));
    on<{ text: string; kind: string }>('toast', (x) => toast(this.root, x.text, x.kind));
    on<{ id: string; loss: number }>('danger', (d) => this.enqueue(() => this.danger(d.id, d.loss)));
    on<{ step: number; total: number; text: string } | null>('tutorial', (x) => this.tutorial(x));
    on<AchievementDef>('achievement', (a) => toast(this.root, t('controls.hud.achievement', { icon: a.icon, name: a.name }), 'ach'));
  }

  destroy() {
    this.dead = true;
    this.offs.forEach((f) => f());
    this.el.remove();
    this.tut?.remove();
    this.root.querySelectorAll('.discover, .modal.warn').forEach((n) => n.remove());
    clearTimeout(this.popT);
  }

  /** Đang có thẻ (loài mới, cảnh báo) hoặc màn so sánh mở trên lượt lặn. */
  hasModal(): boolean {
    return this.modalOpen;
  }
  private enqueue(fn: () => void) {
    if (this.dead) return;
    // đang tạm dừng hoặc mở Sổ tay: thẻ đợi tới khi người chơi quay lại lượt lặn
    if (this.modalOpen || this.busy()) this.queue.push(fn);
    else fn();
  }
  private closeModal() {
    this.modalOpen = false;
    if (this.dead || this.busy()) return;
    Input.paused = false;
    this.flushModals();
  }
  /** Mở thẻ đang đợi (gọi khi đóng màn Tạm dừng / Sổ tay). */
  flushModals() {
    if (this.dead || this.modalOpen || this.busy()) return;
    this.queue.shift()?.();
  }

  private update(s: HudState) {
    const pct = Math.max(0, s.oxygen) * 100;
    this.o2Bar.style.width = `${pct}%`;
    this.o2Txt.textContent = t('controls.hud.pct', { n: Math.ceil(pct) });
    this.o2.classList.toggle('low', s.oxygen < 0.25);
    this.depthM.textContent = s.depth.toFixed(0);
    this.depthM.appendChild(h('small', {}, t('controls.hud.depthUnit')));
    this.atm.textContent = t('controls.hud.pressure', { n: fmt1(s.pressure) });
    this.green.textContent = t('controls.hud.green', { n: fmt(s.green) });
    this.research.textContent = t('controls.hud.research', { n: fmt(s.research) });
    this.newc.textContent = t('controls.hud.newCount', { n: s.newCount });
    this.lampBtn.classList.toggle('on', s.lamp);
    this.scanBtn.classList.toggle('locked', !s.hasScanner);
    this.scanCd.style.transform = `scaleY(${s.hasScanner ? 1 - s.scanReady : 0})`;
    if (s.frame) {
      const f = s.frame;
      this.vf.style.cssText = `opacity:1;left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px`;
      this.vfName.textContent = f.label;
      this.vfFocus.style.width = `${f.focus * 100}%`;
      this.vf.classList.toggle('small', f.w < 140);
      // sinh vật sát mép: nhãn và gợi ý của khung ngắm dịch vào trong, không bị cắt
      const vw = this.el.clientWidth;
      const cx = f.x + f.w / 2;
      const label = this.vfName.offsetWidth + this.vfStars.offsetWidth + 8;
      this.vfLabel.style.transform = `translateX(${shiftInside(cx, label, vw)}px)`;
      this.vfHint.style.transform = `translateX(calc(-50% + ${shiftInside(cx, this.vfHint.offsetWidth, vw)}px))`;
    } else {
      this.vf.style.opacity = '0';
      this.aimHud(null);
    }
    this.placeTutorial(s);
    // markers
    const ms = this.markers;
    while (ms.children.length < s.markers.length) ms.appendChild(h('div', { class: 'marker' }));
    while (ms.children.length > s.markers.length) ms.lastChild!.remove();
    s.markers.forEach((m, i) => {
      const el = ms.children[i] as HTMLElement;
      // nhãn cảnh báo rơi vào tên trên khung ngắm → đứng ngay trên tên
      const f = s.frame;
      if (f && m.kind === 'warn' && Math.abs(m.x - f.x - f.w / 2) < 150 && m.y > f.y - 46 && m.y < f.y + 22) m.y = f.y - 42;
      el.className = `marker ${m.kind}${m.kind === 'warn' && m.label && m.label !== DANGER_INFO.can_than.name ? ' d' : ''}`;
      el.style.left = `${m.x}px`;
      el.style.top = `${m.y}px`;
      // 'new' = loài bí ẩn: dấu "?" lấp lánh (DiveScene.emitHud)
      const text = m.kind === 'warn' ? t('controls.danger.marker', { label: m.label ?? '' }) : m.kind === 'new' ? (m.label ?? '?') : '';
      if (el.textContent !== text) el.textContent = text;
      if (m.kind === 'new') el.title = t('controls.mystery.marker');
      else if (el.title) el.title = '';
    });
    if (s.surfacing > 0.02) {
      this.surf.style.display = '';
      this.surf.textContent = t('controls.hud.surfacing', { n: Math.round(s.surfacing * 100) });
    } else this.surf.style.display = 'none';
    this.drawMini(s);
  }

  /** Gợi ý dưới khung ngắm: số sao dự kiến + điều kiện ảnh 3★ (hoặc "chạm lần nữa để chụp"). */
  private aimHud(a: AimHud | null) {
    const stars = a && a.subject ? a.stars : -1;
    if (stars !== this.lastStars) {
      this.lastStars = stars;
      this.vfStars.textContent = stars >= 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
      this.vfStars.className = `vf-stars s${Math.max(0, stars)}`;
    }
    const hint = a ? [a.hint, a.tapAgain ? t('controls.hud.tapAgain') : ''].filter(Boolean).join(' · ') : '';
    if (this.vfHint.textContent !== hint) this.vfHint.textContent = hint;
    this.vf.classList.toggle('ready', !!a && a.stars >= 3);
    this.vf.classList.toggle('locked', !!a && a.locked);
  }

  private drawMini(s: HudState) {
    const c = this.mini;
    if (!c.offsetParent) return; // minimap bị ẩn (màn hẹp) → không vẽ
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const W = c.width;
    const H = c.height;
    const mm = s.minimap;
    const sx = W / mm.W;
    const sy = H / (mm.H + 100);
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(63,193,217,0.35)');
    g.addColorStop(1, 'rgba(6,40,70,0.5)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(0, H);
    mm.ground.forEach((y, i) => ctx.lineTo((i / (mm.ground.length - 1)) * W, y * sy));
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(236,226,194,0.75)';
    ctx.fill();
    for (const d of mm.dots) {
      ctx.fillStyle = d.c;
      ctx.fillRect(d.x * sx - 3, d.y * sy - 3, 6, 6);
    }
    ctx.fillStyle = '#ffc75f';
    ctx.strokeStyle = '#03263a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mm.diverX * sx, mm.diverY * sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  private photo(r: PhotoResult) {
    const old = this.root.querySelector('.photo-pop');
    old?.remove();
    clearTimeout(this.popT);
    const sp = r.speciesId ? SPECIES_BY_ID.get(r.speciesId) : null;
    const pop = h(
      'div',
      { class: 'photo-pop glass', role: 'status' },
      r.photo ? h('img', { src: r.photo, alt: t('controls.photo.alt') }) : null,
      sp
        ? [
            h('div', { class: 'pp-name' }, sp.nameVi),
            h('div', {}, stars(r.stars), ' ', h('b', {}, t('controls.photo.points', { n: r.points })), r.isNew ? h('span', { class: 'pill pp-new' }, t('controls.photo.new')) : null),
          ]
        : h('div', { class: 'pp-name pp-none' }, r.reason ?? t('controls.photo.none')),
    );
    this.el.appendChild(pop);
    this.tutAt = 0;
    this.popT = window.setTimeout(() => pop.remove(), 3200);
    if (sp && r.isNew) {
      const delay = sp.rarity === 'huyen_thoai' ? 1700 : 500;
      setTimeout(() => this.enqueue(() => (isProtected(sp) ? this.discoverProtected(sp, r.photo) : this.discover(sp))), delay);
    }
  }

  private discover(sp: Species) {
    this.modalOpen = true;
    Input.paused = true;
    Input.aim = false;
    const legend = sp.rarity === 'huyen_thoai';
    // sang Sổ tay: thẻ kế tiếp (nếu có) đợi tới khi đóng Sổ tay
    const closeNow = () => {
      wrap.remove();
      this.modalOpen = false;
      Input.paused = false;
    };
    // sau thẻ "Ghi nhận loài mới": tự mở màn "So sánh: Trong game – Ngoài đời" (nếu cài đặt bật)
    const close = () => {
      wrap.remove();
      maybeAutoCompare(this.root, sp.id).then(() => this.closeModal());
    };
    const wrap = h(
      'div',
      { class: `discover${legend ? ' legend' : ''}` },
      h(
        'div',
        { class: 'card3d' },
        h(
          'div',
          { class: 'dcard glass shine' },
          h('div', { class: 'new-tag' }, legend ? t('controls.card.legend') : t('controls.card.new')),
          h('div', { class: 'art' }, h('img', { src: artUrl(sp.id), alt: sp.nameVi })),
          h('h3', {}, sp.nameVi),
          h('div', { class: 'sci' }, sciName(sp)),
          h('div', { class: 'badges', style: 'margin:10px 0' }, rarityBadge(sp), dangerBadge(sp)),
          h('p', { style: 'margin:0 0 14px;color:#cfe9f2' }, sp.funFact),
          h(
            'div',
            { style: 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap' },
            h('button', { class: 'btn primary', onclick: close }, t('controls.card.continue')),
            h(
              'button',
              {
                class: 'btn',
                onclick: () => {
                  closeNow();
                  this.openJournal(sp.id);
                },
              },
              t('controls.card.openJournal'),
            ),
          ),
        ),
      ),
    );
    this.root.appendChild(wrap);
  }

  /** Thẻ đặc biệt viền đỏ son khi ghi nhận lần đầu một loài "Cần bảo vệ". */
  private discoverProtected(sp: Species, photo?: string | null) {
    this.modalOpen = true;
    Input.paused = true;
    Input.aim = false;
    const legend = sp.rarity === 'huyen_thoai';
    const close = () => {
      wrap.remove();
      maybeAutoCompare(this.root, sp.id).then(() => this.closeModal());
    };
    const wrap = h(
      'div',
      { class: `discover protect${legend ? ' legend' : ''}` },
      h(
        'div',
        { class: 'card3d' },
        h(
          'div',
          { class: 'dcard pcard glass' },
          h('div', { class: 'new-tag' }, t('controls.card.protectTag')),
          h('div', { class: 'p-photo' }, photo ? photoImg(sp.id, photo, { alt: t('controls.card.photoAlt', { name: sp.nameVi }) }) : h('img', { src: artUrl(sp.id), alt: sp.nameVi })),
          h('h3', {}, sp.nameVi),
          h('div', { class: 'sci' }, sciName(sp)),
          h('div', { class: 'badges', style: 'margin:10px 0' }, rarityBadge(sp), sp.redBookVN ? redBookBadge() : null),
          h('div', { class: 'p-sec' }, h('h4', {}, t('controls.card.ecoRole')), h('p', {}, sp.ecoRole)),
          h('div', { class: 'p-sec cons' }, h('h4', {}, t('controls.card.conservation')), h('p', {}, sp.conservation ?? CONSERVATION_FALLBACK)),
          h('div', { class: 'p-actions' }, h('button', { class: 'btn primary pledge', onclick: close }, t('controls.card.pledge'))),
        ),
      ),
    );
    this.root.appendChild(wrap);
  }

  private danger(id: string, loss: number) {
    const sp = SPECIES_BY_ID.get(id);
    if (!sp) return;
    this.modalOpen = true;
    Input.paused = true;
    Input.aim = false;
    const close = () => {
      m.remove();
      this.closeModal();
    };
    const m = h(
      'div',
      { class: 'modal warn' },
      h(
        'div',
        { class: 'panel glass warn-card', role: 'alertdialog' },
        h('h3', {}, t('controls.danger.title', { name: sp.nameVi })),
        h('div', { class: 'warn-loss' }, t('controls.danger.loss', { n: Math.round(loss * 100), level: DANGER_INFO[sp.danger].name })),
        h('p', { style: 'margin:0' }, h('b', {}, t('controls.danger.why')), sp.dangerNote ?? sp.description),
        h('div', { class: 'real-life' }, t('controls.danger.realLife')),
        h('div', { class: 'warn-actions' }, h('button', { class: 'btn primary', onclick: close }, t('controls.danger.ok'))),
      ),
    );
    this.root.appendChild(m);
  }

  /** Cảm ứng: gợi ý dưới khung ngắm rơi vào joystick / cụm nút → đưa lên trên khung. */
  private placeHint(s: HudState) {
    const btns = this.el.querySelectorAll('.touch .joy, .touch .tbtn');
    if (!s.frame || !btns.length || !this.vfHint.textContent) return;
    const box = this.el.getBoundingClientRect();
    const f = s.frame;
    const w = this.vfHint.offsetWidth;
    const hh = this.vfHint.offsetHeight;
    const cx = f.x + f.w / 2 + shiftInside(f.x + f.w / 2, w, this.el.clientWidth);
    const below = { x: cx - w / 2, y: f.y + f.h + 24, w, h: hh };
    const above = { x: cx - w / 2, y: f.y - 42 - hh, w, h: hh };
    const obstacles = [...btns, ...(this.tut ? [this.tut] : [])].map((b) => {
      const r = b.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
    });
    const up = this.vf.classList.contains('hint-up');
    if (above.y > 0 && shouldMove(up ? above : below, up ? below : above, obstacles)) this.vf.classList.toggle('hint-up');
    else if (up && !shouldMove(below, above, obstacles)) this.vf.classList.remove('hint-up');
  }

  /** Hướng dẫn đang che khung ngắm/gợi ý hoặc thợ lặn → dời sang đầu kia của màn hình (nếu chỗ kia thoáng hơn). */
  private placeTutorial(s: HudState) {
    const tut = this.tut;
    const now = performance.now();
    if (now - this.tutAt < 350) return;
    this.tutAt = now;
    this.placeHint(s);
    if (!tut) return;
    const box = this.el.getBoundingClientRect();
    // màn ngang thấp và tiết học có chỗ đặt riêng (ui.css)
    if (box.height <= 500 || this.root.querySelector(':scope > .lesson-timer')) {
      tut.classList.remove('flip');
      return;
    }
    const rect = () => {
      const r = tut.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
    };
    const obstacles = [{ x: s.diver.x - 70, y: s.diver.y - 40, w: 140, h: 80 }];
    if (s.frame) {
      const hint = this.vfHint.textContent ? this.vfHint.offsetHeight + 28 : 12;
      obstacles.push({ x: s.frame.x, y: s.frame.y - 34, w: s.frame.w, h: s.frame.h + 34 + hint });
    }
    const pop = this.el.querySelector('.photo-pop')?.getBoundingClientRect();
    if (pop) obstacles.push({ x: pop.left - box.left, y: pop.top - box.top, w: pop.width, h: pop.height });
    const cur = rect();
    tut.classList.toggle('flip');
    if (!shouldMove(cur, rect(), obstacles)) tut.classList.toggle('flip');
  }

  private tutorial(x: { step: number; total: number; text: string } | null) {
    const flip = !!x && !!this.tut?.classList.contains('flip');
    this.tut?.remove();
    this.tut = null;
    if (!x) return;
    this.tut = h(
      'div',
      { class: `tutorial glass${this.el.classList.contains('has-touch') ? ' on-touch' : ''}${flip ? ' flip' : ''}`, role: 'status' },
      h('span', { class: 'step' }, t('controls.tutorial.step', { n: x.step + 1, total: x.total })),
      h('span', { class: 'tut-text' }, x.text),
      h('button', { class: 'btn ghost', onclick: () => bus.emit('tutorial:skip') }, t('controls.tutorial.skip')),
    );
    this.root.appendChild(this.tut);
  }
}

export function speciesFound(): number {
  return Object.keys(Save.data.species).length;
}
