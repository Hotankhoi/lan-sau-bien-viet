/** Điều phối các màn hình giao diện (DOM) trên nền cảnh Phaser. */
import credits from '../data/credits.json';
import { REGIONS, REGION_BY_ID, SPECIES, SPECIES_BY_ID, TIER_INFO, type RegionId, type Tier } from '../data/types';
import { UPGRADES } from '../config';
import { Save } from '../systems/Save';
import { clearSideData } from '../systems/sideData';
import { Sound } from '../systems/Audio';
import { ACHIEVEMENTS, checkAchievements } from '../systems/Achievement';
import { regionFound, regionLock, tierLock, totalFound } from '../systems/Progress';
import { bus, toLite, type DiveSummary } from '../game/bus';
import { Flow } from '../game/flow';
import { Input, preferTouchHints } from '../game/input';
import { h, clear, stars, fmt } from './dom';
import { Hud, toast } from './Hud';
import { Journal } from './Journal';
import { installControls, resetControls } from './controls';
import { vnMapSvg, SPOTS, MAP_W, MAP_H, spotLabelBelow } from './vnmap';
import { THEME_DEFAULT_REGION } from '../theme';
import { classroomSetup, classroomQuiz } from './Classroom';
import type { UiCtx } from './ctx';
import { getLang, t } from '../core/i18n';
import { localeOf } from '../core/lang';
import { langButtons, titleLangSwitch } from './lang';
import { parseAppModeV2 } from '../core/appMode';
import { LocalLog } from '../systems/LocalLog';
import * as Progress from './progress';
import * as Lesson from './lesson';
import * as Pages from './pages';
import { maybeOnboarding, installRotateHint } from './onboarding';
import { openImageCredits } from './compare';
// giai đoạn 2 (docs/HOP_DONG_GD2.md)
import * as Teacher from './teacher';
import * as ClassUi from './class';
import * as Trust from './trust';
import * as Story from './story';
import { quickDiveMenu } from './quickdive';

/** ?research=1: hiện nút "Xuất dữ liệu thử nghiệm" (mục 5.8) */
const RESEARCH = (() => {
  try {
    return new URLSearchParams(window.location.search).get('research') === '1';
  } catch {
    return false;
  }
})();

type Screen = 'title' | 'map' | 'dive' | 'summary' | 'upgrades' | 'achievements' | 'credits' | 'settings' | 'classroom' | 'quiz' | (string & {});

/** Mẹo khi tải lượt lặn: app.tip.1 … app.tip.5 */
const TIPS = [1, 2, 3, 4, 5].map((i) => t(`app.tip.${i}`));

export class App {
  private root: HTMLElement;
  private screen: Screen = 'title';
  private view: HTMLElement | null = null;
  private hud: Hud | null = null;
  private journal: Journal | null = null;
  private pauseEl: HTMLElement | null = null;
  private loadingEl: HTMLElement | null = null;
  /** đã xong lần tải cảnh đầu tiên (sau đó dựng lại cảnh nền dùng lớp chờ trong suốt) */
  private booted = false;
  private selRegion: RegionId = THEME_DEFAULT_REGION;
  /** đang ở Chế độ lớp học: sau lượt lặn sẽ làm bài trắc nghiệm */
  private classMode = false;
  /** đã xử lý chế độ chạy từ URL (?mode=…) chưa */
  private bootDone = false;
  private _ctx: UiCtx | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    installControls((k) => this.hotkey(k));
    bus.on('loading', (p: number) => this.loading(p));
    bus.on('dive:end', (s: DiveSummary) => this.summary(s));
    bus.on('error', (e: string) => toast(this.root, t('app.error', { e }), 'bad'));
    bus.on('achievement', (a: { icon: string; name: string }) => {
      if (this.screen !== 'dive') toast(this.root, t('app.achievementNew', { icon: a.icon, name: a.name }), 'ach');
    });
    if (!Save.available) setTimeout(() => toast(this.root, t('common.storageBlocked'), 'info'), 1500);
    checkAchievements();
    LocalLog.playDay();
    Progress.onAppStart(this.ctx());
    Lesson.registerPwa(this.ctx());
    ClassUi.onAppStart(this.ctx());
    Story.onAppStart(this.ctx());
    installRotateHint(this.root);
  }

  /** Ngữ cảnh cho các mảng giao diện mới (src/ui/ctx.ts) */
  ctx(): UiCtx {
    if (this._ctx) return this._ctx;
    this._ctx = {
      root: this.root,
      show: (name, el) => this.set(name, el),
      topbar: (title, back, ...extra) => this.topbar(title, back, ...extra),
      title: () => this.title(),
      map: () => this.map(),
      dive: (region, tier) => this.dive(region, tier),
      openJournal: (id) => this.openJournal(id),
      toast: (text, kind = 'info') => toast(this.root, text, kind),
      settings: () => this.settings(),
      classroom: () => this.classroom(),
    };
    return this._ctx;
  }

  /** Lần đầu vào màn tiêu đề: xử lý chế độ trong URL (?mode=…, ?join=, ?challenge=). true = đã chuyển sang chế độ khác. */
  private boot(): boolean {
    if (this.bootDone) return false;
    this.bootDone = true;
    const mode = parseAppModeV2(window.location.search);
    if (mode.mode === 'lesson') {
      Lesson.startLesson(this.ctx(), mode);
      return true;
    }
    if (mode.mode === 'projector') {
      Lesson.startProjector(this.ctx());
      return true;
    }
    if (mode.mode === 'pretest' || mode.mode === 'posttest') {
      Pages.startPrePost(this.ctx(), mode.mode);
      return true;
    }
    // giai đoạn 2: mỗi hàm tự xóa tham số của mình khỏi thanh địa chỉ sau khi xử lý (V2_URL_KEYS trong core/appMode.ts)
    switch (mode.mode) {
      case 'join':
        ClassUi.startJoin(this.ctx(), mode.joinCode);
        return true;
      case 'homework':
        ClassUi.startHomework(this.ctx(), mode.joinCode, mode.quizId);
        return true;
      case 'challenge':
        ClassUi.startChallenge(this.ctx(), mode.speciesId, mode.stars);
        return true;
      case 'teacher':
        Teacher.startTeacherMode(this.ctx());
        return true;
      case 'privacy':
        Trust.openPrivacy(this.ctx());
        return true;
      case 'parents':
        Trust.openParentLetter(this.ctx());
        return true;
    }
    return false;
  }

  // ---------- tiện ích ----------
  private set(screen: Screen, el: HTMLElement | null) {
    this.view?.remove();
    this.view = el;
    this.screen = screen;
    if (el) this.root.appendChild(el);
  }

  private topbar(title: string, back: () => void, ...extra: (HTMLElement | null)[]) {
    return h(
      'div',
      { class: 'topbar' },
      h('button', { class: 'btn icon', title: t('common.back'), onclick: () => (Sound.ui(), back()) }, '←'),
      h('h2', {}, title),
      h('div', { class: 'spacer' }),
      ...extra,
    );
  }

  private points() {
    return h('span', { class: 'pill', title: t('common.researchPoints') }, t('app.points', { n: fmt(Save.data.research) }));
  }

  private loading(p: number) {
    if (p >= 1) {
      this.booted = true;
      const el = this.loadingEl;
      this.loadingEl = null;
      if (el) {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 600);
      }
      return;
    }
    if (!this.loadingEl) {
      // dựng lại cảnh nền sau lượt lặn (đã qua lần tải đầu): lớp chờ trong suốt, chỉ một thanh nhỏ dưới đáy – bảng tổng kết
      // vẫn đọc được; vẫn chặn bấm cho tới khi cảnh nền dựng xong (bấm "Lặn tiếp" giữa chừng sẽ khởi động lại cảnh đang dựng dở)
      const background = this.booted && Flow.params?.mode !== 'dive';
      this.loadingEl = h(
        'div',
        { class: background ? 'loading loading-bg' : 'loading', 'aria-busy': 'true' },
        h('div', { style: 'font-size:28px;font-weight:800' }, Flow.params?.mode === 'dive' ? t('app.loading.dive') : t('title.name')),
        h('div', { class: 'bar' }, h('i', { style: 'width:5%' })),
        h('div', { class: 'tip' }, '💡 ' + TIPS[Math.floor(Math.random() * TIPS.length)]),
      );
      this.root.appendChild(this.loadingEl);
    }
    (this.loadingEl.querySelector('.bar i') as HTMLElement).style.width = `${Math.round(p * 100)}%`;
  }

  private hotkey(k: 'journal' | 'pause') {
    if (k === 'journal') {
      if (this.journal) this.journal.close();
      else if (this.screen === 'dive' && this.hud?.hasModal()) return; // thẻ loài mới / cảnh báo đang mở: trả lời thẻ trước
      else if (this.screen === 'dive' || this.screen === 'title' || this.screen === 'map') this.openJournal();
      return;
    }
    if (this.journal) {
      if (!this.journal.back()) this.journal.close();
      return;
    }
    if (this.screen === 'dive' && !(this.hud?.hasModal() && !this.pauseEl)) this.togglePause();
  }

  openJournal(id?: string) {
    if (this.journal) return;
    const wasPaused = Input.paused;
    Input.paused = true;
    resetControls();
    // mở từ màn Tạm dừng: giấu bảng tạm dừng (nó nằm trên Sổ tay), đóng Sổ tay thì hiện lại
    if (this.pauseEl) this.pauseEl.hidden = true;
    this.journal = new Journal(
      this.root,
      () => {
        this.journal = null;
        if (this.pauseEl) this.pauseEl.hidden = false;
        if (this.screen === 'dive' && !this.pauseEl && !wasPaused) {
          Input.paused = false;
          this.hud?.flushModals();
        }
        if (this.screen === 'title') this.title();
      },
      id,
    );
  }

  private togglePause() {
    if (this.pauseEl) {
      this.pauseEl.remove();
      this.pauseEl = null;
      Input.paused = false;
      this.hud?.flushModals();
      return;
    }
    Input.paused = true;
    resetControls();
    const resume = () => this.togglePause();
    this.pauseEl = h(
      'div',
      { class: 'modal' },
      h(
        'div',
        { class: 'panel glass pause-menu' },
        h('h2', { style: 'margin:0 0 6px' }, t('app.pause.title')),
        h('button', { class: 'btn primary', onclick: resume }, t('app.pause.resume')),
        h('button', { class: 'btn', onclick: () => this.openJournal() }, t('title.menu.journal')),
        h('button', {
          class: 'btn',
          onclick: () => {
            resume();
            Input.surfaceHold = false;
            const sc = Flow.params;
            if (sc) bus.emit('force:surface');
          },
        }, t('app.pause.surface')),
        h('div', { style: 'color:#a9c9d6;margin-top:6px' }, t(preferTouchHints() ? 'app.pause.touch' : 'app.pause.keys')),
      ),
    );
    this.root.appendChild(this.pauseEl);
  }

  // ---------- Màn hình tiêu đề ----------
  title() {
    this.hud?.destroy();
    this.hud = null;
    if (Flow.params?.mode !== 'title') Flow.title(this.selRegion);
    if (this.boot()) return;
    const n = totalFound();
    const ctx = this.ctx();
    const el = h(
      'div',
      { class: 'screen' },
      h(
        'div',
        { class: 'title-wrap' },
        h('div', { class: 'logo' }, h('div', { class: 'kicker' }, t('title.kicker')), h('h1', {}, t('title.name')), h('div', { class: 'sub' }, t('title.sub'))),
        titleLangSwitch(() => toast(this.root, t('meta.lang.switching'), 'info')),
        h(
          'div',
          { class: 'menu' },
          h('button', { class: 'btn primary', onclick: () => (Sound.unlock(), Sound.ui(), maybeOnboarding(ctx).then(() => this.map())) }, t('title.menu.dive')),
          h('button', { class: 'btn', onclick: () => (Sound.unlock(), this.openJournal()) }, t('title.menu.journal')),
          h('button', { class: 'btn', onclick: () => (Sound.unlock(), Sound.ui(), Progress.openGoals(ctx)) }, t('title.menu.goals')),
          h('button', { class: 'btn', onclick: () => (Sound.unlock(), Sound.ui(), Story.openStory(ctx)) }, t('title.menu.story')),
          h('button', { class: 'btn', onclick: () => (Sound.unlock(), this.upgrades()) }, t('title.menu.upgrades')),
          h('button', { class: 'btn', onclick: () => (Sound.unlock(), this.achievements()) }, t('title.menu.achievements')),
          h('button', { class: 'btn', onclick: () => (Sound.unlock(), this.settings()) }, t('title.menu.settings')),
          h('button', { class: 'btn gold', onclick: () => (Sound.unlock(), Sound.ui(), this.classroom()) }, t('title.menu.classroom')),
          h('button', { class: 'btn gold', onclick: () => (Sound.unlock(), Sound.ui(), Lesson.openLessonBuilder(ctx)) }, t('title.menu.lesson')),
          h('button', { class: 'btn gold', onclick: () => (Sound.unlock(), Sound.ui(), ClassUi.openClassHub(ctx)) }, t('title.menu.myClass')),
          h('button', { class: 'btn gold', onclick: () => (Sound.unlock(), Sound.ui(), Teacher.openTeacherHub(ctx)) }, t('title.menu.teacher')),
          h('button', { class: 'btn ghost', onclick: () => (Sound.unlock(), Pages.openSources(ctx)) }, t('title.menu.sources')),
          h('button', { class: 'btn ghost', onclick: () => (Sound.unlock(), Pages.openPackages(ctx)) }, t('title.menu.packages')),
          h('button', { class: 'btn ghost', onclick: () => (Sound.unlock(), Trust.openPrivacy(ctx)) }, t('title.menu.privacy')),
          h('button', { class: 'btn ghost', onclick: () => (Sound.unlock(), this.credits()) }, t('title.menu.credits')),
          RESEARCH ? h('button', { class: 'btn ghost', style: 'grid-column:1/-1', onclick: () => Pages.openResearch(ctx) }, t('title.menu.research')) : null,
        ),
        quickDiveMenu(ctx),
        Story.eventBanner(ctx),
        Progress.titlePanel(ctx),
        h(
          'div',
          { class: 'title-foot' },
          h('span', { class: 'pill' }, t('title.foot.species', { n, total: SPECIES.length })),
          h('span', { class: 'pill' }, t('title.foot.research', { n: fmt(Save.data.research) })),
          h('span', { class: 'pill' }, t('title.foot.green', { n: fmt(Save.data.green) })),
        ),
      ),
    );
    this.set('title', el);
  }

  // ---------- Bản đồ ----------
  map() {
    this.classMode = false;
    const side = h('div', { class: 'map-side glass scroll' });
    const box = h('div', { class: 'map-box glass', html: vnMapSvg() });
    const svg = box.querySelector('svg')!;
    const NS = 'http://www.w3.org/2000/svg';
    const spots: Record<string, SVGGElement> = {};
    for (const r of REGIONS) {
      const [x, y] = SPOTS[r.id];
      const locked = !!regionLock(r.id);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'spot');
      g.setAttribute('transform', `translate(${x} ${y})`);
      const col = locked ? '#9aa7b2' : '#4FE3D3';
      const { found, total } = regionFound(r.id);
      g.innerHTML = `<circle class="halo" r="26" fill="${col}" fill-opacity="0.35"/><circle class="core" r="15" fill="${col}" stroke="#03263a" stroke-width="3"/>
        <text y="6" text-anchor="middle" font-size="16">${locked ? '🔒' : '🤿'}</text>
        <g transform="translate(0 ${spotLabelBelow(r.id) ? 42 : -34})"><rect x="-74" y="-16" width="148" height="26" rx="13" fill="#04182b" fill-opacity="0.82" stroke="${col}" stroke-opacity="0.7"/>
        <text y="3" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-weight="700" font-size="14" fill="#eafcff">${r.short} · ${found}/${total}</text></g>`;
      g.addEventListener('click', () => {
        Sound.ui();
        this.selRegion = r.id;
        renderSide();
      });
      g.addEventListener('mouseenter', () => {
        this.selRegion = r.id;
        renderSide();
      });
      svg.appendChild(g);
      spots[r.id] = g;
    }
    svg.setAttribute('viewBox', `0 0 ${MAP_W} ${MAP_H}`);
    const renderSide = () => {
      Object.entries(spots).forEach(([id, g]) => g.classList.toggle('sel', id === this.selRegion));
      const r = REGION_BY_ID.get(this.selRegion)!;
      const lock = regionLock(r.id);
      const { found, total } = regionFound(r.id);
      clear(side);
      side.append(...([
        h('h3', { class: 'region-title' }, r.name),
        h('div', { class: 'mood' }, r.mood),
        h('p', { style: 'margin:0;color:#cfe9f2' }, r.blurb),
        h('div', { class: 'progress-row' }, h('span', {}, t('app.map.found', { found, total })), h('div', { class: 'bar' }, h('i', { style: `width:${(found / total) * 100}%` }))),
        lock ? h('div', { class: 'box-warn' }, '🔒 ', lock) : null,
        h(
          'div',
          { class: 'tier-btns' },
          r.tiers.map((tier: Tier) => {
            const tl = tierLock(r.id, tier);
            const n = SPECIES.filter((s) => s.region === r.id && s.tier === tier);
            const f = n.filter((s) => Save.discovered(s.id)).length;
            const sub = t('app.map.tierSub', { range: TIER_INFO[tier].range, found: f, total: n.length }) + (tier === 3 ? ` · ${t('app.map.subNote')}` : '');
            return h(
              'button',
              { class: 'tier-btn', disabled: !!tl, onclick: () => (Sound.ui(), this.dive(r.id, tier)) },
              h('div', {}, h('div', { class: 'tb-name' }, `${TIER_INFO[tier].name}`), h('div', { class: 'tb-sub' }, tl ? `🔒 ${tl}` : sub)),
              h('span', { class: 'tb-go' }, tl ? '🔒' : '▶'),
            );
          }),
        ),
      ].filter(Boolean) as HTMLElement[]));
    };
    renderSide();
    const el = h('div', { class: 'screen dim' }, this.topbar(t('app.map.title'), () => this.title(), this.points()), h('div', { class: 'map-layout' }, box, side));
    this.set('map', el);
  }

  dive(region: RegionId, tier: Tier) {
    this.set('dive', null);
    resetControls();
    this.hud?.destroy();
    this.hud = new Hud(
      this.root,
      (id) => this.openJournal(id),
      () => this.hotkey('pause'),
      () => !!(this.pauseEl || this.journal),
    );
    Flow.dive(region, tier, { classroom: this.classMode });
  }

  /** Các thao tác cho bảng công cụ kiểm thử (chỉ dùng khi ?test=1) */
  testApi() {
    const leave = () => {
      if (this.journal) this.journal.close();
      this.pauseEl?.remove();
      this.pauseEl = null;
      Input.paused = false;
      this.classMode = false;
    };
    return {
      root: this.root,
      isDiving: () => this.screen === 'dive',
      dive: (region: RegionId, tier: Tier) => {
        leave();
        this.selRegion = region;
        this.dive(region, tier);
      },
      title: () => {
        leave();
        this.title();
      },
      /** vẽ lại màn hiện tại sau khi đổi bộ lưu (chỉ màn tiêu đề/bản đồ) */
      refresh: () => {
        if (!this.view) return; // màn tiêu đề chưa dựng: lúc dựng sẽ đọc bộ lưu mới
        if (this.screen === 'title') this.title();
        else if (this.screen === 'map') this.map();
      },
    };
  }

  // ---------- Chế độ lớp học ----------
  classroom() {
    this.classMode = false;
    const el = classroomSetup(
      (region, tier) => {
        this.classMode = true;
        this.dive(region, tier);
      },
      this.topbar(t('title.menu.classroom'), () => this.title()),
    );
    this.set('classroom', el);
  }

  // ---------- Tổng kết ----------
  private summary(s: DiveSummary) {
    this.hud?.destroy();
    this.hud = null;
    this.pauseEl?.remove();
    this.pauseEl = null;
    Input.paused = false;
    resetControls();
    Flow.title(s.region as RegionId);
    const lite = toLite(s);
    LocalLog.dive(lite);
    if (ClassUi.isHomeworkActive()) {
      this.set('homework-summary', ClassUi.homeworkSummary(this.ctx(), lite));
      return;
    }
    if (Lesson.isLessonActive()) {
      this.set('lesson-summary', Lesson.lessonSummary(this.ctx(), lite));
      return;
    }
    Progress.onDiveEnd(this.ctx(), lite);
    ClassUi.onDiveEnd(this.ctx(), lite);
    Story.onDiveEnd(this.ctx(), lite);
    if (this.classMode) {
      this.set(
        'quiz',
        classroomQuiz(
          s,
          () => this.classroom(),
          () => {
            this.classMode = false;
            this.title();
          },
        ),
      );
      return;
    }
    const reason = s.reason === 'oxygen' ? t('app.summary.oxygen') : t('app.summary.surfaced');
    const best = new Map<string, (typeof s.photos)[number]>();
    for (const p of s.photos) if (p.speciesId && (!best.has(p.speciesId) || best.get(p.speciesId)!.quality < p.quality)) best.set(p.speciesId, p);
    const el = h(
      'div',
      { class: 'screen dim' },
      h(
        'div',
        { class: 'summary glass scroll' },
        h('h2', { style: 'margin:0;font-size:30px' }, t('app.summary.title')),
        h(
          'div',
          { style: 'color:#a9c9d6' },
          t('app.summary.line', { region: REGION_BY_ID.get(s.region as RegionId)?.name ?? s.region, tier: TIER_INFO[s.tier as Tier].name, m: Math.floor(s.seconds / 60), s: s.seconds % 60, reason }),
        ),
        h(
          'div',
          { class: 'sum-stats' },
          [
            [String(s.newSpecies.length), t('app.summary.newSpecies')],
            [`+${fmt(s.research)}`, t('common.researchPoints')],
            [`${s.green >= 0 ? '+' : ''}${s.green}`, t('common.greenPoints')],
            [String(s.trash), t('app.summary.trash')],
          ].map(([v, k]) => h('div', { class: 'stat' }, h('div', { class: 'v' }, v), h('div', { class: 'k' }, k))),
        ),
        s.coralHits ? h('div', { class: 'box-warn' }, t('app.summary.coralHits', { n: s.coralHits })) : h('div', { class: 'science' }, t('app.summary.coralNone')),
        best.size
          ? h(
              'div',
              { class: 'photos' },
              [...best.values()].map((p) => {
                const sp = SPECIES_BY_ID.get(p.speciesId!)!;
                return h('figure', {}, p.photo ? h('img', { src: p.photo, alt: sp.nameVi }) : null, p.isNew ? h('span', { class: 'newtag' }, t('app.summary.newTag')) : null, h('figcaption', {}, sp.nameVi, ' ', stars(p.stars)));
              }),
            )
          : h('div', { style: 'color:#a9c9d6' }, t(preferTouchHints() ? 'app.summary.noPhotosTouch' : 'app.summary.noPhotos')),
        h(
          'div',
          { style: 'display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end' },
          h('button', { class: 'btn', onclick: () => this.openJournal(s.newSpecies[0]) }, t('title.menu.journal')),
          h('button', { class: 'btn', onclick: () => this.upgrades() }, t('title.menu.upgrades')),
          h('button', { class: 'btn', onclick: () => this.map() }, t('app.summary.map')),
          h('button', { class: 'btn primary', onclick: () => this.dive(s.region as RegionId, s.tier as Tier) }, t('app.summary.again')),
        ),
      ),
    );
    this.set('summary', el);
  }

  // ---------- Nâng cấp ----------
  upgrades() {
    const grid = h('div', { class: 'cards scroll' });
    const pts = this.points();
    const render = () => {
      clear(grid);
      pts.textContent = t('app.points', { n: fmt(Save.data.research) });
      for (const u of UPGRADES) {
        const lv = Save.level(u.id);
        const max = u.costs.length;
        const cost = u.costs[lv];
        const can = lv < max && Save.data.research >= cost;
        grid.appendChild(
          h(
            'div',
            { class: 'ucard glass' },
            h('div', { class: 'ic' }, u.icon),
            h('h3', {}, u.name),
            h('div', { class: 'lv' }, Array.from({ length: max }, (_, i) => h('i', { class: i < lv ? 'on' : '' }))),
            h('p', { style: 'margin:0;color:#cfe9f2' }, u.desc),
            u.science && lv > 0 ? h('div', { class: 'science' }, '🔬 ', u.science) : u.science ? h('div', { style: 'color:#a9c9d6' }, t('app.upgrades.locked')) : null,
            h('div', { style: 'flex:1' }),
            lv >= max
              ? h('button', { class: 'btn', disabled: true }, t('app.upgrades.max'))
              : h(
                  'button',
                  {
                    class: `btn ${can ? 'gold' : ''}`,
                    disabled: !can,
                    onclick: () => {
                      Save.update((d) => {
                        d.research -= cost;
                        d.upgrades[u.id] = lv + 1;
                      });
                      Sound.discover(false);
                      toast(this.root, t('app.upgrades.done', { icon: u.icon, name: u.name }), 'good');
                      if (u.science) toast(this.root, '🔬 ' + u.science, 'info');
                      render();
                    },
                  },
                  t('app.upgrades.buy', { n: fmt(cost) }),
                ),
          ),
        );
      }
    };
    render();
    this.set('upgrades', h('div', { class: 'screen dim' }, this.topbar(t('app.upgrades.title'), () => this.title(), pts), grid));
  }

  // ---------- Thành tựu ----------
  achievements() {
    const got = Object.keys(Save.data.achievements).length;
    const grid = h(
      'div',
      { class: 'cards scroll' },
      ACHIEVEMENTS.map((a) => {
        const at = Save.data.achievements[a.id];
        return h(
          'div',
          { class: `acard glass ${at ? 'got' : 'locked'}` },
          h('div', { class: 'ic' }, a.icon),
          h(
            'div',
            {},
            h('div', { style: 'font-weight:800;font-size:18px' }, a.name),
            h('div', { style: 'color:#cfe9f2' }, a.desc),
            at ? h('div', { style: 'color:#ffc75f;font-size:16px' }, t('app.achievements.earned', { date: new Date(at).toLocaleDateString(localeOf(getLang())) })) : null,
          ),
        );
      }),
    );
    this.set('achievements', h('div', { class: 'screen dim' }, this.topbar(t('title.menu.achievements'), () => this.title(), h('span', { class: 'pill' }, `${got}/${ACHIEVEMENTS.length}`)), grid));
  }

  // ---------- Nguồn & AI ----------
  credits() {
    const c = credits as { teamName: string; school: string; members: string[]; advisor: string };
    const members = c.members.filter((m) => m.trim());
    const none = t('about.team.none');
    const el = h(
      'div',
      { class: 'screen dim' },
      this.topbar(t('about.title'), () => this.title()),
      h(
        'div',
        { class: 'prose scroll' },
        h(
          'section',
          { class: 'glass' },
          h('h3', {}, t('about.data.h')),
          h('ul', {}, h('li', {}, t('about.data.iucn')), h('li', {}, t('about.data.fishbase')), h('li', {}, t('about.data.worms')), h('li', {}, t('about.data.redbook'))),
          h('button', { class: 'btn', onclick: () => (Sound.ui(), Pages.openSources(this.ctx())) }, t('about.data.btn')),
        ),
        h(
          'section',
          { class: 'glass' },
          h('h3', {}, t('about.images.h')),
          h('p', {}, t('about.images.art')),
          h('p', {}, t('about.images.photos')),
          h('p', {}, t('about.images.other')),
          h('button', { class: 'btn', onclick: () => (Sound.ui(), openImageCredits(this.ctx(), () => this.credits())) }, t('about.images.btn')),
        ),
        h('section', { class: 'glass' }, h('h3', {}, t('about.ai.h')), h('p', {}, t('about.ai.quote')), h('p', { style: 'margin:0' }, t('about.ai.photos'))),
        h(
          'section',
          { class: 'glass' },
          h('h3', {}, t('about.team.h')),
          h(
            'div',
            { class: 'facts' },
            t('about.team.name'),
            h('b', {}, c.teamName || none),
            t('about.team.school'),
            h('b', {}, c.school || none),
            t('about.team.members'),
            h('b', {}, members.length ? members.join(', ') : none),
            t('about.team.advisor'),
            h('b', {}, c.advisor || none),
          ),
        ),
      ),
    );
    this.set('credits', el);
  }

  // ---------- Cài đặt ----------
  settings() {
    const s = Save.data.settings;
    const range = (val: number, on: (v: number) => void) =>
      h('input', {
        type: 'range',
        min: 0,
        max: 100,
        value: Math.round(val * 100),
        oninput: (e: Event) => on(Number((e.target as HTMLInputElement).value) / 100),
      });
    const qBtn = (q: 'high' | 'low', label: string) =>
      h('button', {
        class: `tab${s.quality === q ? ' on' : ''}`,
        onclick: () => {
          if (Save.data.settings.quality === q) return;
          Save.update((d) => (d.settings.quality = q));
          toast(this.root, t('settings.qualityChanged'), 'info');
          setTimeout(() => location.reload(), 600);
        },
      }, label);
    // Tự mở màn "So sánh: Trong game – Ngoài đời" sau khi ghi nhận loài mới (luồng C) – bật/tắt lại được ở đây
    const autoBtn = (on: boolean) =>
      h('button', {
        class: `tab${(s.compareAutoShow !== false) === on ? ' on' : ''}`,
        onclick: (e: Event) => {
          Save.update((d) => (d.settings.compareAutoShow = on));
          (e.target as HTMLElement).parentElement?.querySelectorAll('.tab').forEach((b, i) => b.classList.toggle('on', (i === 0) === on));
        },
      }, on ? t('settings.on') : t('settings.off'));
    let confirmReset = false;
    const resetBtn = h('button', {
      class: 'btn',
      style: 'border-color:#ff6b6b',
      onclick: () => {
        if (!confirmReset) {
          confirmReset = true;
          resetBtn.textContent = t('settings.resetConfirm');
          return;
        }
        Save.reset();
        clearSideData();
        toast(this.root, t('settings.resetDone'), 'info');
        setTimeout(() => location.reload(), 500);
      },
    }, t('settings.resetBtn'));
    const el = h(
      'div',
      { class: 'screen dim' },
      this.topbar(t('settings.title'), () => this.title()),
      h(
        'div',
        { class: 'prose scroll' },
        h(
          'section',
          { class: 'glass' },
          h('div', { class: 'setting-row lang-row' }, h('label', {}, t('meta.lang.label')), langButtons(false, () => toast(this.root, t('meta.lang.switching'), 'info'))),
          h('div', { class: 'setting-row' }, h('label', {}, t('settings.volume')), range(s.volume, (v) => (Save.update((d) => (d.settings.volume = v)), Sound.setVolume(v, Save.data.settings.music)))),
          h('div', { class: 'setting-row' }, h('label', {}, t('settings.music')), range(s.music, (v) => (Save.update((d) => (d.settings.music = v)), Sound.setVolume(Save.data.settings.volume, v)))),
          h('div', { class: 'setting-row' }, h('label', {}, t('settings.quality')), qBtn('low', t('settings.qualityLow')), qBtn('high', t('settings.qualityHigh'))),
          h('div', { style: 'color:#a9c9d6;padding-top:8px' }, t('settings.qualityHint')),
          h('div', { class: 'setting-row' }, h('label', {}, t('settings.compareAuto')), autoBtn(true), autoBtn(false)),
          h(
            'div',
            { class: 'setting-row' },
            h('label', {}, t('settings.tutorial')),
            h('button', { class: 'tab', onclick: (e: Event) => (Save.update((d) => ((d.settings.tutorial = true), (d.tutorialDone = false), (d.onboardingDone = false))), ((e.target as HTMLElement).textContent = t('settings.tutorialDone'))) }, t('settings.tutorialBtn')),
          ),
          h('div', { class: 'setting-row' }, h('label', {}, t('title.settings.backup')), h('button', { class: 'btn', onclick: () => (Sound.ui(), Progress.openBackup(this.ctx())) }, t('title.settings.backupBtn'))),
          h('div', { class: 'setting-row', style: 'border:none' }, h('label', {}, t('settings.data')), resetBtn),
        ),
      ),
    );
    this.set('settings', el);
  }
}
