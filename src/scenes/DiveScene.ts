/**
 * Cảnh lặn: thợ lặn, sinh vật, máy ảnh, oxy, san hô, rác, sinh vật nguy hiểm.
 * mode 'title' dùng làm nền động cho màn hình tiêu đề (không có thợ lặn, camera tự trôi).
 */
import Phaser from 'phaser';
import { CONFIG } from '../config';
import { SPECIES, SPECIES_BY_ID, RARITY_INFO, DANGER_INFO, speciesOf, type RegionId, type Species, type Tier } from '../data/types';
import shopData from '../data/shop.json';
import { getArt } from '../art/species';
import { displayLengthFor } from '../art/contract';
import { buildCreature, buildStatic } from '../art/rasterize';
import diverArt from '../art/diver';
import subArt from '../art/submarine';
import { TRASH } from '../art/trash';
import { CreatureView } from '../entities/CreatureView';
import { World } from '../systems/World';
import { Creature, updateCreature, type DiverInfo } from '../systems/Behavior';
import { WaterFX } from '../shaders/WaterFX';
import { Save } from '../systems/Save';
import { Sound } from '../systems/Audio';
import { checkAchievements } from '../systems/Achievement';
import { bus, type DiveSummary, type HudState, type PhotoResult } from '../game/bus';
import { Input, preferTouchHints } from '../game/input';
import { View } from '../game/view';
import { rng } from '../art/style-bible';
import { TEST_MODE, TestOpts } from '../systems/testFlag';
import { dayKey, diveSeed, isNight } from '../core/date';
import { hashSeed } from '../core/rng';
import { isActiveNow, rumorOfDay, RARE_SPAWN_CHANCE, RUMOR_SPAWN_CHANCE } from '../core/daily';
import { CENTER_ZONE, MIN_FILL, MIN_VISIBLE, scorePhoto, specialFor } from '../core/photoScore';
import { gearBonus } from '../core/shop';
import { t } from '../core/i18n';
import type { PhotoScoreInput, ShopItem, SpecialKind, Stars } from '../core/types';
import {
  creatureSpeedFactor,
  expandHitArea,
  fitFrameWidth,
  frameAt,
  FRAME_ASPECT,
  HIT_SCALE,
  intersectArea,
  isInFrame,
  LENS_MIN_W,
  MACRO_MIN_W,
  MIN_TOUCH_PX,
  photoInput,
  specialActive,
  unionRect,
  type Rect,
} from '../core/aim';

export interface DiveParams {
  region: RegionId;
  tier: Tier;
  mode: 'dive' | 'title';
}

/** Gợi ý dưới khung ngắm (sự kiện 'aim:hud' gửi cho HUD). */
export interface AimHud {
  /** có sinh vật trong khung không */
  subject: boolean;
  /** số sao dự kiến nếu chụp ngay */
  stars: number;
  /** gợi ý (đã dịch): điều kiện 3★, "đưa vào giữa khung"… */
  hint: string;
  /** khung đang bám theo sinh vật được chạm chọn */
  locked: boolean;
  /** hiện "chạm lần nữa để chụp" */
  tapAgain: boolean;
}

interface Trash {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  phase: number;
  taken: boolean;
}

interface Mote {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  par: number;
}

/** Kết quả chấm một khung ảnh */
interface Grade {
  c: Creature | null;
  stars: Stars;
  /** điểm phụ 0..1 để so hai ảnh cùng số sao */
  q: number;
  input: PhotoScoreInput | null;
  special?: SpecialKind;
  reason?: string;
}

/** Thiết bị mua bằng Điểm Xanh (luồng A điền src/data/shop.json) */
const SHOP_ITEMS: readonly ShopItem[] = (shopData as { items?: ShopItem[] }).items ?? [];

/** Các bước hướng dẫn trong lượt lặn đầu. Bước có hai bản (bàn phím / cảm ứng) đọc theo thiết bị. */
const TUTORIAL = ['move', 'aim', 'photo', 'calm', 'trash', 'surface'] as const;
type TutorialId = (typeof TUTORIAL)[number];
const DEVICE_STEPS = new Set<TutorialId>(['move', 'aim', 'photo', 'surface']);
function tutorialText(id: TutorialId): string {
  if (DEVICE_STEPS.has(id)) return t(`controls.tutorial.${preferTouchHints() ? 'touch' : 'keys'}.${id}`);
  return t(`controls.tutorial.${id}`);
}

const toRect = (r: Phaser.Geom.Rectangle): Rect => ({ x: r.x, y: r.y, w: r.width, h: r.height });

export class DiveScene extends Phaser.Scene {
  params!: DiveParams;
  world!: World;
  ready = false;
  fx: WaterFX | null = null;
  creatures: Creature[] = [];
  trash: Trash[] = [];
  motes: Mote[] = [];
  rays: Phaser.GameObjects.Image[] = [];
  diver: CreatureView | null = null;
  dx = 0;
  dy = 0;
  dvx = 0;
  dvy = 0;
  stillTime = 0;
  oxygen = 1;
  oxygenMax = CONFIG.oxygen.baseSeconds;
  lampOn = false;
  lampAng = 0;
  aiming = false;
  aimFocus = 0;
  photoCooldown = 0;
  scanCooldown = 0;
  surfaceT = 0;
  hurtT = 0;
  slowmo = 1;
  slowmoT = 0;
  elapsed = 0;
  /** thời điểm bắt đầu lượt (ms, giờ máy) */
  startedAt = 0;
  /** lượt lặn ban đêm theo giờ máy */
  night = false;
  /** seed của lượt (theo ngày + số lượt đã lặn) */
  seed = 0;
  /** loài "tin đồn hôm nay" */
  rumorId: string | null = null;
  /** thiết bị mua bằng Điểm Xanh */
  gear = { oxygenSec: 0, lampMul: 1, speedMul: 1 };
  ended = false;
  hudT = 0;
  lowO2Beep = 0;
  bubbleT = 0;
  bubbles!: Phaser.GameObjects.Particles.ParticleEmitter;
  sand!: Phaser.GameObjects.Particles.ParticleEmitter;
  sandT = 0;
  scanRing: Phaser.GameObjects.Graphics | null = null;
  scanR = 0;
  session = { photos: [] as PhotoResult[], newSpecies: [] as string[], research: 0, green: 0, trash: 0, coralHits: 0, dangerHits: [] as string[] };
  tutorialStep = -1;
  tutorialMoved = 0;
  tutorialT = 0;
  camDriftX = 0;
  titleY = 0;
  /** sinh vật đang được "ngắm nhanh" bằng một lần chạm (cảm ứng) */
  lock: Creature | null = null;
  lockT = 0;
  /** chiều rộng khung ngắm hiện tại (đơn vị thế giới) – co giãn mượt theo sinh vật */
  frameW = 0;
  /** khung ngắm (thế giới) của khung hình hiện tại khi đang ngắm */
  private aimFrame: Rect | null = null;
  private creatureOf = new Map<Phaser.GameObjects.GameObject, Creature>();
  private offs: (() => void)[] = [];

  constructor() {
    super('Dive');
  }

  init(p: DiveParams) {
    this.params = p;
    this.ready = false;
    this.ended = false;
    this.creatures = [];
    this.trash = [];
    this.motes = [];
    this.rays = [];
    this.shadows = new Map();
    this.creatureOf = new Map();
    this.diver = null;
    this.oxygen = 1;
    this.elapsed = 0;
    this.startedAt = Date.now();
    this.night = isNight(new Date(this.startedAt));
    this.surfaceT = 0;
    this.session = { photos: [], newSpecies: [], research: 0, green: 0, trash: 0, coralHits: 0, dangerHits: [] };
    this.lampOn = p.tier >= 2;
    this.slowmo = 1;
    this.tutorialStep = -1;
    this.lock = null;
    this.lockT = 0;
    this.frameW = 0;
    this.aimFrame = null;
    this.aiming = false;
  }

  create() {
    const cam = this.cameras.main;
    cam.setBackgroundColor('#04182b');
    if (this.game.renderer.type === Phaser.WEBGL) {
      const r = this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
      if (!r.pipelines.postPipelineClasses.has('WaterFX')) r.pipelines.addPostPipeline('WaterFX', WaterFX);
      cam.setPostPipeline(WaterFX);
      this.fx = cam.getPostPipeline(WaterFX) as WaterFX;
    }
    this.events.once('shutdown', () => this.cleanup());
    this.setup().catch((e) => {
      console.error(e);
      bus.emit('error', String(e));
    });
  }

  private cleanup() {
    this.offs.forEach((f) => f());
    this.offs = [];
    this.input.off('pointerdown', this.onTap, this);
    Sound.stopAmbient();
  }

  private async setup() {
    const p = this.params;
    const quality = Save.data.settings.quality;
    const day = dayKey(new Date(this.startedAt));
    // lượt lặn: seed theo ngày + số lượt đã lặn (cả lớp cùng ngày, cùng lượt thứ n thấy cùng bản đồ); nền tiêu đề: ngẫu nhiên
    this.seed = p.mode === 'dive' ? diveSeed(day, Save.data.stats.dives, p.region, p.tier) : (Date.now() & 0xffff) + p.tier * 101;
    this.rumorId = rumorOfDay(day, SPECIES.filter((s) => s.rarity === 'hiem'));
    this.gear = gearBonus(Save.data.shop ?? {}, SHOP_ITEMS);
    this.world = new World(this, p.region, p.tier, this.seed);
    bus.emit('loading', 0.1);
    await this.world.build(quality);
    bus.emit('loading', 0.45);
    this.makeSharedTextures();
    this.makeRays();
    this.makeMotes();
    await this.spawnCreatures(this.seed);
    bus.emit('loading', 0.85);
    await this.spawnTrash(this.seed);
    if (p.mode === 'dive') await this.spawnDiver();
    const cam = this.cameras.main;
    const camTop = p.tier === 1 ? -260 : 0;
    cam.setBounds(0, camTop, this.world.W, this.world.H + 330 - camTop);
    this.applyZoom();
    if (p.mode === 'title') {
      this.camDriftX = 600 + Math.random() * 1500;
      this.titleY = this.world.groundY(this.camDriftX) - 250;
      cam.centerOn(this.camDriftX, this.titleY);
    } else {
      cam.centerOn(this.dx, this.dy);
      Sound.startAmbient((p.tier - 1) / 2);
      // chạm vào sinh vật (cảm ứng) = ngắm nhanh vào nó; chạm lần nữa = chụp
      this.input.setTopOnly(false);
      this.input.on('pointerdown', this.onTap, this);
    }
    const onResize = () => this.applyZoom();
    window.addEventListener('resize', onResize);
    this.offs.push(() => window.removeEventListener('resize', onResize));
    const skip = () => this.setTutorial(TUTORIAL.length);
    bus.on('tutorial:skip', skip);
    this.offs.push(() => bus.off('tutorial:skip', skip));
    const force = (reason?: 'timeout') => this.diver && this.endDive(reason === 'timeout' ? 'timeout' : 'surface');
    bus.on('force:surface', force);
    this.offs.push(() => bus.off('force:surface', force));
    if (p.mode === 'dive' && !Save.data.tutorialDone && Save.data.settings.tutorial && p.region === 'mien_trung' && p.tier === 1) this.setTutorial(0);
    this.ready = true;
    bus.emit('loading', 1);
    bus.emit('dive:ready', p);
  }

  applyZoom() {
    const dpr = View.dpr;
    const w = Math.round(View.cssW * dpr);
    const h = Math.round(View.cssH * dpr);
    if (this.scale.width !== w || this.scale.height !== h) this.scale.resize(w, h);
    this.cameras.main.setZoom(View.baseZoom * dpr * (this.params.mode === 'title' ? 0.9 : 1));
    for (const c of this.creatures) this.updateHitArea(c);
  }

  /** Số CSS px của một đơn vị thế giới (zoom camera / dpr). */
  pxPerUnit(): number {
    return this.cameras.main.zoom / View.dpr;
  }

  // ---------------- Dựng ----------------

  private makeSharedTextures() {
    if (!this.textures.exists('dot')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(8, 8, 8);
      g.generateTexture('dot', 16, 16);
      g.clear();
      g.lineStyle(2, 0xffffff, 0.9);
      g.strokeCircle(12, 12, 10);
      g.fillStyle(0xffffff, 0.25);
      g.fillCircle(12, 12, 10);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(8, 8, 3);
      g.generateTexture('bubble', 24, 24);
      g.destroy();
    }
    if (!this.textures.exists('shadow')) {
      const c = this.textures.createCanvas('shadow', 128, 48)!;
      const ctx = c.getContext();
      const g = ctx.createRadialGradient(64, 24, 2, 64, 24, 62);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.scale(1, 48 / 128);
      ctx.fillRect(0, 0, 128, 128);
      c.refresh();
    }
    if (!this.textures.exists('ray')) {
      const c = this.textures.createCanvas('ray', 128, 512)!;
      const ctx = c.getContext();
      const gx = ctx.createLinearGradient(0, 0, 128, 0);
      gx.addColorStop(0, 'rgba(255,255,255,0)');
      gx.addColorStop(0.5, 'rgba(255,255,240,1)');
      gx.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gx;
      ctx.fillRect(0, 0, 128, 512);
      ctx.globalCompositeOperation = 'destination-in';
      const gy = ctx.createLinearGradient(0, 0, 0, 512);
      gy.addColorStop(0, 'rgba(0,0,0,1)');
      gy.addColorStop(0.55, 'rgba(0,0,0,0.75)');
      gy.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gy;
      ctx.fillRect(0, 0, 128, 512);
      c.refresh();
    }
    this.bubbles = this.add.particles(0, 0, 'bubble', {
      lifespan: 2600,
      speedY: { min: -150, max: -90 },
      speedX: { min: -18, max: 18 },
      scale: { start: 0.25, end: 0.6 },
      alpha: { start: 0.85, end: 0 },
      emitting: false,
    });
    this.bubbles.setDepth(26);
    this.sand = this.add.particles(0, 0, 'dot', {
      lifespan: 1500,
      speedY: { min: -46, max: -12 },
      speedX: { min: -30, max: 30 },
      scale: { start: 0.5, end: 2.6 },
      alpha: { start: 0.32, end: 0 },
      tint: 0xe6dcc0,
      emitting: false,
    });
    this.sand.setDepth(19);
  }

  private makeRays() {
    const t = this.params.tier;
    if (t === 3) return;
    const r = rng(77);
    const n = 28;
    for (let i = 0; i < n; i++) {
      const front = i % 3 === 0;
      const img = this.add.image(((i + r()) / n) * this.world.W, -30, 'ray').setOrigin(0.5, 0);
      img.setBlendMode(Phaser.BlendModes.ADD);
      img.setDisplaySize(110 + r() * 260, (t === 1 ? this.world.H * 0.9 : 900) + r() * 400);
      img.setRotation(-0.24 + r() * 0.12);
      img.setAlpha((t === 1 ? 0.2 : 0.06) * (front ? 0.45 : 1));
      img.setDepth(front ? 14 : -40);
      img.setData('phase', r() * 6);
      img.setData('base', img.alpha);
      img.setData('rot', img.rotation);
      this.rays.push(img);
    }
  }

  private makeMotes() {
    const t = this.params.tier;
    const n = Save.data.settings.quality === 'high' ? (t === 1 ? 90 : 140) : 50;
    const r = rng(5);
    for (let i = 0; i < n; i++) {
      const par = 0.6 + r() * 0.7;
      const img = this.add.image(0, 0, 'dot').setDepth(par > 1.1 ? 30 : 14);
      const size = t === 1 ? 1.5 + r() * 2.5 : 1.2 + r() * 2.2;
      img.setDisplaySize(size * par, size * par);
      img.setAlpha(t === 1 ? 0.25 + r() * 0.3 : 0.35 + r() * 0.4);
      img.setTint(t === 3 ? 0xcfe8ff : 0xe8fff8);
      this.motes.push({ img, x: r() * 2000, y: r() * 1200, vx: (r() - 0.5) * 6, vy: t === 1 ? (r() - 0.5) * 6 : 6 + r() * 10, par });
    }
  }

  private pickSpecies(seed: number): { sp: Species; n: number }[] {
    const p = this.params;
    const r = rng(hashSeed(seed, 'species'));
    // loài chỉ hoạt động ban đêm/ban ngày (activeTime) – chưa xác minh = "both" nên luôn có mặt
    const pool = speciesOf(p.region, p.tier).filter((sp) => isActiveNow(sp.activeTime, this.night));
    if (!pool.length) return [];
    const total = CONFIG.spawn.creaturesPerDive[p.tier];
    const picks: { sp: Species; n: number }[] = [];
    const groupOf = (sp: Species) => {
      if (sp.id === 'ca_khoang_co') return 2 + Math.floor(r() * 2);
      if (sp.behavior !== 'school') return 1;
      return sp.sizeCm >= 100 ? 3 + Math.floor(r() * 2) : 5 + Math.floor(r() * 4);
    };
    /** số lần tối đa một loài được chọn (loài to/đàn thì ít hơn để không chật màn hình) */
    const cap = (sp: Species) => (sp.rarity === 'huyen_thoai' ? 1 : sp.rarity === 'hiem' ? 1 : sp.behavior === 'school' ? (sp.sizeCm >= 100 ? 1 : 2) : sp.sizeCm >= 150 ? 2 : sp.id === 'ca_khoang_co' ? 4 : 3);
    const used = new Map<string, number>();
    const add = (sp: Species) => {
      used.set(sp.id, (used.get(sp.id) ?? 0) + 1);
      picks.push({ sp, n: groupOf(sp) });
    };
    // bảo đảm mỗi loài thường/ít gặp xuất hiện ít nhất 1 lần; loài hiếm 65%, loài "tin đồn hôm nay" cao hơn hẳn
    for (const sp of pool) {
      if (sp.rarity === 'thuong_gap' || sp.rarity === 'it_gap') add(sp);
      else if (sp.rarity === 'hiem' && r() < (sp.id === this.rumorId ? RUMOR_SPAWN_CHANCE : RARE_SPAWN_CHANCE)) add(sp);
    }
    const legend = pool.filter((s) => s.rarity === 'huyen_thoai');
    const dives = Save.data.stats.divesByRegion[p.region] ?? 0;
    const chance = CONFIG.spawn.legendaryChance + Math.min(0.35, dives * 0.06);
    if (legend.length && (r() < chance || p.mode === 'title')) add(legend[Math.floor(r() * legend.length)]);
    const count = () => picks.reduce((a, q) => a + q.n, 0);
    for (let guard = 0; guard < 200 && count() < total; guard++) {
      const avail = pool.filter((s) => s.rarity !== 'huyen_thoai' && (used.get(s.id) ?? 0) < cap(s));
      if (!avail.length) break;
      const wsum = avail.reduce((a, s) => a + RARITY_INFO[s.rarity].weight, 0);
      let k = r() * wsum;
      let chosen = avail[0];
      for (const s of avail) {
        k -= RARITY_INFO[s.rarity].weight;
        if (k <= 0) {
          chosen = s;
          break;
        }
      }
      add(chosen);
    }
    return picks;
  }

  private async spawnCreatures(seed: number) {
    const picks = this.pickSpecies(seed);
    const r = rng(hashSeed(seed, 'creatures'));
    const W = this.world.W;
    const anemones = [...this.world.anemones];
    let ai = 0;
    for (const { sp, n } of picks) {
      const art = getArt(sp.id);
      const built = await buildCreature(this, art, displayLengthFor(sp.sizeCm, art));
      const groupSize = n;
      let x = 400 + r() * (W - 800);
      if (sp.id === 'ca_khoang_co' && anemones.length) {
        const a = anemones[ai++ % anemones.length];
        x = a.x;
      }
      if (sp.behavior === 'camouflage' && this.world.rocks.length) {
        const rock = this.world.rocks[Math.floor(r() * this.world.rocks.length)];
        x = rock.x + (r() < 0.5 ? -1 : 1) * (rock.r + 30);
      }
      // vùng an toàn quanh điểm xuất phát: không sinh loài nguy hiểm sát thợ lặn
      if ((sp.danger === 'nguy_hiem' || sp.danger === 'cuc_ky_nguy_hiem') && Math.abs(x - 700) < 480) x += 960;
      const gy = this.world.groundY(x);
      const hab = CONFIG.habitat[sp.id];
      const group: Creature[] = [];
      for (let i = 0; i < groupSize; i++) {
        const gx = x + (r() - 0.5) * (sp.id === 'ca_khoang_co' ? 90 : 160);
        let y: number;
        const ground = this.world.groundY(gx);
        if (sp.behavior === 'static' || sp.behavior === 'camouflage' || sp.behavior === 'buried') y = ground - 10;
        else if (sp.id === 'ca_khoang_co') y = gy - 70 - r() * 60;
        else if (hab) y = ground - 45 - art.viewBox[1] * 0.02 - r() * hab;
        else y = Phaser.Math.Clamp(ground - 130 - r() * Math.min(700, ground * 0.6), 160, ground - 110);
        const view = new CreatureView(this, gx, y, built);
        view.setDepth(sp.behavior === 'buried' ? 9 : 15 + r() * 2);
        const c = new Creature(sp, view, gx, y);
        c.passCooldown = 6 + r() * 10;
        if (hab) c.roamY = Math.max(30, hab * 0.5);
        if (sp.id === 'ca_khoang_co') {
          c.homeX = x;
          c.homeY = gy - 85;
          c.roamX = 75;
          c.roamY = 40;
        }
        if (groupSize > 1 && sp.behavior === 'school') {
          c.group = group;
          group.push(c);
        }
        view.face(r() < 0.5 ? 1 : -1, true);
        this.addCreature(c);
      }
    }
  }

  /** Đưa sinh vật vào cảnh + bật vùng nhận chạm mở rộng (chỉ lượt lặn). */
  private addCreature(c: Creature) {
    this.creatures.push(c);
    if (this.params.mode !== 'dive') return;
    const v = c.view;
    // Container của Phaser 3.90: hit area tính trong hệ toạ độ có gốc ở góc trên-trái khung setSize (đã cộng displayOrigin)
    v.setInteractive(new Phaser.Geom.Rectangle(0, 0, v.width, v.height), Phaser.Geom.Rectangle.Contains);
    this.creatureOf.set(v, c);
    this.updateHitArea(c);
  }

  /** Vùng chạm = hình vẽ × HIT_SCALE, tối thiểu MIN_TOUCH_PX CSS px (đổi theo zoom). */
  private updateHitArea(c: Creature) {
    const hit = c.view.input?.hitArea as Phaser.Geom.Rectangle | undefined;
    if (!hit) return;
    const r = expandHitArea({ x: 0, y: 0, w: c.view.width, h: c.view.height }, { scale: HIT_SCALE, minPx: MIN_TOUCH_PX, pxPerUnit: this.pxPerUnit() });
    hit.setTo(r.x, r.y, r.w, r.h);
  }

  /**
   * Chế độ kiểm thử: gọi một con của loài bất kỳ xuất hiện ngay trước mặt thợ lặn.
   * Trả về false nếu chưa vào lượt lặn.
   */
  async spawnTest(id: string): Promise<boolean> {
    const sp = SPECIES_BY_ID.get(id);
    if (!TEST_MODE || !sp || !this.ready || !this.diver || this.ended) return false;
    const art = getArt(sp.id);
    const built = await buildCreature(this, art, displayLengthFor(sp.sizeCm, art));
    if (!this.diver || this.ended) return false;
    const f = this.diver.facing;
    const view = new CreatureView(this, 0, 0, built);
    const dist = 240 + Math.min(320, view.halfW);
    const x = Phaser.Math.Clamp(this.dx + f * dist, 200, this.world.W - 200);
    const ground = this.world.groundY(x);
    const onBottom = sp.behavior === 'static' || sp.behavior === 'camouflage' || sp.behavior === 'buried';
    const y = onBottom ? ground - 10 : Phaser.Math.Clamp(this.dy, 160, ground - 110);
    view.setPosition(x, y);
    view.setDepth(16);
    const c = new Creature(sp, view, x, y);
    c.hidden = 0; // không vùi/ẩn để xem rõ ngay
    const hab = CONFIG.habitat[sp.id];
    if (hab) c.roamY = Math.max(30, hab * 0.5);
    view.face(-f as 1 | -1, true);
    this.addCreature(c);
    return true;
  }

  private async spawnTrash(seed: number) {
    const r = rng(hashSeed(seed, 'trash'));
    const n = this.params.tier === 3 ? 4 : CONFIG.spawn.trashPerDive;
    for (let i = 0; i < n; i++) {
      const t = TRASH[Math.floor(r() * TRASH.length)];
      const key = await buildStatic(this, `trash:${t.id}`, { viewBox: t.viewBox, defs: '', svg: t.svg }, t.sizePx * 2.2, (t.sizePx * 2.2 * t.viewBox[1]) / t.viewBox[0]);
      const x = 300 + r() * (this.world.W - 600);
      const gy = this.world.groundY(x);
      const onBottom = t.id === 'net' || r() < 0.3;
      const y = onBottom ? gy - 18 : 160 + r() * (gy - 380);
      const img = this.add.image(x, y, key).setDepth(18);
      img.setDisplaySize(t.sizePx, (t.sizePx * t.viewBox[1]) / t.viewBox[0]);
      img.setData('name', t.name);
      this.trash.push({ img, x, y, vx: onBottom ? 0 : (r() - 0.5) * 12, phase: r() * 6, taken: false });
    }
  }

  private async spawnDiver() {
    const sub = this.params.tier === 3;
    const built = await buildCreature(this, sub ? subArt : diverArt, sub ? 250 : 190);
    this.diver = new CreatureView(this, 0, 0, built);
    this.diver.setDepth(20);
    this.dx = 700;
    this.dy = Math.max(120, this.world.groundY(700) - 520);
    this.dvx = 0;
    this.dvy = 40;
    const tankLv = Save.level('tank');
    this.oxygenMax = CONFIG.oxygen.baseSeconds + tankLv * CONFIG.oxygen.perTankLevel + Math.max(0, this.gear.oxygenSec);
  }

  // ---------------- Hướng dẫn ----------------

  private setTutorial(step: number) {
    this.tutorialStep = step;
    this.tutorialT = 0;
    if (step >= TUTORIAL.length) {
      bus.emit('tutorial', null);
      if (!Save.data.tutorialDone) Save.update((d) => (d.tutorialDone = true));
      return;
    }
    bus.emit('tutorial', { step, total: TUTORIAL.length, text: tutorialText(TUTORIAL[step]) });
  }

  private tutorialTick(dt: number) {
    if (this.tutorialStep < 0 || this.tutorialStep >= TUTORIAL.length) return;
    this.tutorialT += dt;
    const id = TUTORIAL[this.tutorialStep];
    let done = false;
    if (id === 'move') done = this.tutorialMoved > 350;
    else if (id === 'aim') done = this.aiming && this.tutorialT > 0.5;
    else if (id === 'photo') done = this.session.photos.length > 0;
    else done = this.tutorialT > 7;
    if (done) this.setTutorial(this.tutorialStep + 1);
  }

  // ---------------- Chạm để ngắm (cảm ứng) ----------------

  /**
   * Chạm (không phải chuột) lên cảnh lặn: chạm vào sinh vật = khung ngắm bám theo nó;
   * chạm lần nữa vào chính nó = chụp; chạm vào chỗ trống = thôi ngắm. Chuột/bàn phím giữ nguyên như cũ.
   */
  private onTap(p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
    if (!p.wasTouch || this.params.mode !== 'dive' || !this.diver || this.ended || Input.paused) return;
    Input.usingTouch = true;
    Input.keyboardUsed = false;
    let best: Creature | null = null;
    let bestD = Infinity;
    for (const o of over) {
      const c = this.creatureOf.get(o);
      if (!c || !c.identifiable || !c.view.visible) continue;
      const d = Math.hypot(c.x - p.worldX, c.y - p.worldY) / Math.max(20, c.view.halfW);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    if (!best) {
      if (this.lock) this.lock = null;
      return;
    }
    if (best === this.lock) {
      Input.shoot = true;
      return;
    }
    this.lock = best;
    this.lockT = 0;
    Sound.ui();
  }

  // ---------------- Vòng lặp ----------------

  update(time: number, deltaMs: number) {
    if (!this.ready) return;
    const realDt = Math.min(0.05, deltaMs / 1000);
    if (Input.paused && this.params.mode === 'dive') {
      this.updateFx(time);
      return;
    }
    if (this.slowmoT > 0) {
      this.slowmoT -= realDt;
      if (this.slowmoT <= 0) this.slowmo = 1;
    }
    const dt = realDt * this.slowmo;
    this.elapsed += dt;
    const cam = this.cameras.main;

    if (this.params.mode === 'dive' && this.diver && !this.ended) this.updateDiver(dt);
    else this.aiming = false;
    if (this.params.mode === 'title') {
      this.camDriftX += dt * 28;
      if (this.camDriftX > this.world.W - 900) this.camDriftX = 600;
      // bám theo đáy để rạn luôn nằm ở nửa dưới màn hình
      const targetY = this.world.groundY(this.camDriftX) - 250 + Math.sin(time * 0.0002) * 40;
      this.titleY += (targetY - this.titleY) * Math.min(1, dt * 0.8);
      cam.centerOn(this.camDriftX, this.titleY);
    }
    // khung ngắm của khung hình này (sinh vật trong khung bơi chậm lại)
    this.aimFrame = this.aiming ? toRect(this.frameRects().world) : null;

    const info: DiverInfo = this.diver
      ? { x: this.dx, y: this.dy, vx: this.dvx, vy: this.dvy, speed: Math.hypot(this.dvx, this.dvy), stillTime: this.stillTime, lampOn: this.lampOn, lampAng: this.lampAng, lampRange: this.lampRange(), lampCone: this.lampCone() }
      : { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0, stillTime: 0, lampOn: false, lampAng: 0, lampRange: 0, lampCone: 0 };

    const viewL = cam.worldView.x - 300;
    const viewR = cam.worldView.right + 300;
    for (const c of this.creatures) {
      const near = c.x > viewL - 600 && c.x < viewR + 600;
      if (!near && c.sp.behavior !== 'fast_pass') {
        c.view.setVisible(false);
        continue;
      }
      const inFrame = !!this.aimFrame && c.view.visible && isInFrame(c.rect, this.aimFrame);
      const cdt = dt * creatureSpeedFactor(this.aiming, inFrame);
      const res = updateCreature(c, info, this.world, cdt, time);
      if (res.scaredRare && this.params.mode === 'dive') {
        this.addGreen(CONFIG.green.scareRare, t('controls.dive.scareRare', { name: c.sp.nameVi }));
      }
      c.view.setPosition(c.x, c.y);
      const onScreen = c.x > viewL && c.x < viewR;
      if (c.sp.behavior !== 'fast_pass') c.view.setVisible(onScreen);
      if (c.view.visible) c.view.tick(cdt);
      this.shadowFor(c.uid, c.x, c.y, c.view.halfW, c.view.visible && c.hidden < 0.5 && c.sp.behavior !== 'camouflage' ? c.view.alpha : 0);
      if (this.diver && !this.ended) this.checkDanger(c);
    }
    if (this.diver) this.shadowFor('diver', this.dx, this.dy, 85, this.ended ? 0 : 1);

    this.updateTrash(dt, time);
    this.world.update(cam, time, dt);
    this.updateMotes(dt, cam);
    for (const ray of this.rays) {
      const ph = ray.getData('phase') as number;
      ray.alpha = (ray.getData('base') as number) * (0.55 + 0.45 * Math.sin(time * 0.0005 + ph));
      ray.rotation = (ray.getData('rot') as number) + Math.sin(time * 0.00021 + ph * 1.7) * 0.025;
    }
    if (this.scanRing) {
      this.scanR += dt * 900;
      this.scanRing.clear();
      this.scanRing.lineStyle(4, 0x4fe3d3, Math.max(0, 1 - this.scanR / 560));
      this.scanRing.strokeCircle(this.dx, this.dy, this.scanR);
      if (this.scanR > 560) {
        this.scanRing.destroy();
        this.scanRing = null;
      }
    }
    this.updateFx(time);
    if (this.params.mode === 'dive') {
      this.tutorialTick(realDt);
      this.hudT -= realDt;
      if (this.hudT <= 0) {
        this.hudT = 1 / 20;
        this.emitHud();
      }
    }
  }

  private shadows = new Map<string, Phaser.GameObjects.Image>();
  /** Bóng đổ mềm lên đáy khi ở gần đáy (rõ nhất ở Tầng 1). */
  private shadowFor(id: string, x: number, y: number, halfW: number, vis: number) {
    const gy = this.world.groundY(x);
    const hgt = gy - y;
    const k = this.params.tier === 1 ? 0.3 : this.params.tier === 2 ? 0.16 : 0;
    const a = vis * k * Math.max(0, 1 - hgt / 240);
    let img = this.shadows.get(id);
    if (a <= 0.01) {
      img?.setVisible(false);
      return;
    }
    if (!img) {
      img = this.add.image(0, 0, 'shadow').setDepth(10.5).setTint(0x06243a);
      this.shadows.set(id, img);
    }
    const grow = 1 + hgt / 300;
    const slope = (this.world.groundY(x + 20) - this.world.groundY(x - 20)) / 40;
    img.setVisible(true).setPosition(x + 14, gy + 6).setAlpha(a).setRotation(Math.atan(slope));
    img.setDisplaySize(halfW * 1.7 * grow, Math.max(8, halfW * 0.34 * grow));
  }

  lampRange() {
    return (Save.level('lamp') ? CONFIG.lamp.rangeHi : CONFIG.lamp.range) * Math.max(0.5, this.gear.lampMul);
  }
  lampCone() {
    return Save.level('lamp') ? CONFIG.lamp.coneHi : CONFIG.lamp.cone;
  }

  private updateDiver(dt: number) {
    const d = CONFIG.diver;
    const finsLv = Save.level('fins');
    // ---- điều khiển ----
    let ix = Input.moveX + Input.stickX;
    let iy = Input.moveY + Input.stickY;
    const il = Math.hypot(ix, iy);
    if (il > 1) {
      ix /= il;
      iy /= il;
    }
    const sprint = Input.sprint && il > 0.1 && !this.aiming;
    const maxSpeed = (sprint ? d.sprintSpeed : d.maxSpeed) * (1 + finsLv * 0.12) * Math.max(0.5, this.gear.speedMul) * (this.aiming ? 0.55 : 1);
    this.dvx += ix * d.accel * (sprint ? 1.4 : 1) * dt;
    this.dvy += iy * d.accel * (sprint ? 1.4 : 1) * dt;
    const drag = Math.exp(-d.drag * dt * (il > 0.1 ? 0.6 : 1));
    this.dvx *= drag;
    this.dvy *= drag;
    const sp = Math.hypot(this.dvx, this.dvy);
    if (sp > maxSpeed) {
      this.dvx *= maxSpeed / sp;
      this.dvy *= maxSpeed / sp;
    }
    // trôi nhẹ khi đứng yên
    this.dvy += Math.sin(this.elapsed * 0.9) * 2 * dt;
    this.dx += this.dvx * dt;
    this.dy += this.dvy * dt;
    this.tutorialMoved += sp * dt;
    // ---- va chạm biên, mặt nước, đáy, đá ----
    const W = this.world.W;
    this.dx = Phaser.Math.Clamp(this.dx, 80, W - 80);
    const minY = this.params.tier === 1 ? 40 : 60;
    if (this.dy < minY) {
      this.dy = minY;
      this.dvy = Math.max(0, this.dvy);
    }
    const gy = this.world.groundY(this.dx) - 40;
    if (this.dy > gy) {
      this.dy = gy;
      this.dvy = Math.min(0, this.dvy) * 0.3;
    }
    for (const rock of this.world.rocks) {
      const ox = this.dx - rock.x;
      const oy = this.dy - rock.y;
      const dd = Math.hypot(ox, oy);
      const minD = rock.r + d.radius;
      if (dd < minD && dd > 0.01) {
        this.dx = rock.x + (ox / dd) * minD;
        this.dy = rock.y + (oy / dd) * minD;
        const vn = (this.dvx * ox + this.dvy * oy) / dd;
        if (vn < 0) {
          this.dvx -= (vn * ox) / dd;
          this.dvy -= (vn * oy) / dd;
        }
      }
    }
    // ---- san hô ----
    for (const c of this.world.corals) {
      const nx = (this.dx - c.ex) / (c.erx + d.radius * 0.6);
      const ny = (this.dy - c.ey) / (c.ery + d.radius * 0.6);
      if (nx * nx + ny * ny < 1 && c.hitT <= 0) {
        c.hitT = 2.5;
        this.session.coralHits++;
        this.addGreen(CONFIG.green.coralHit, t('controls.dive.coral'));
        Sound.coral();
        bus.emit('coral');
        this.dvx *= -0.4;
        this.dvy *= -0.4;
      }
    }
    // ---- hướng & tư thế ----
    const speedNow = Math.hypot(this.dvx, this.dvy);
    this.stillTime = speedNow < 25 ? this.stillTime + dt : 0;
    if (!this.aiming && Math.abs(this.dvx) > 15) this.diver!.face(this.dvx > 0 ? 1 : -1);
    if (this.aiming) {
      const ax = this.aimPoint().x;
      if (Math.abs(ax - this.dx) > 30) this.diver!.face(ax > this.dx ? 1 : -1);
    }
    const tilt = Phaser.Math.Clamp(Math.atan2(this.dvy, Math.abs(this.dvx) + 60) * 0.7, -0.6, 0.6) * (this.params.tier === 3 ? 0.35 : 1);
    this.diver!.rotation += (tilt * this.diver!.facing - this.diver!.rotation) * Math.min(1, dt * 4);
    this.diver!.intensity = 0.4 + Math.min(2, speedNow / 150);
    this.diver!.setPosition(this.dx, this.dy);
    this.diver!.tick(dt);
    // ---- camera ----
    const cam = this.cameras.main;
    const lead = this.dvx * 0.5;
    const tx = this.dx + lead;
    const ty = this.dy + this.dvy * 0.3;
    const cx = cam.midPoint.x + (tx - cam.midPoint.x) * Math.min(1, dt * 3);
    const cy = cam.midPoint.y + (ty - cam.midPoint.y) * Math.min(1, dt * 3);
    cam.centerOn(cx, cy);
    // ---- bong bóng thở ----
    this.bubbleT -= dt;
    if (this.bubbleT <= 0) {
      this.bubbleT = sprint ? 1.2 : 2.6 + Math.random();
      const hx = this.dx + this.diver!.facing * (this.params.tier === 3 ? -130 : 80);
      this.bubbles.explode(4 + Math.floor(Math.random() * 4), hx, this.dy - 8);
      if (Math.random() < 0.5) Sound.bubble();
    }
    // ---- cát cuộn khi chân vịt quạt sát đáy ----
    if (speedNow > 90 && this.dy > this.world.groundY(this.dx) - 80) {
      this.sandT -= dt;
      if (this.sandT <= 0) {
        this.sandT = 0.09;
        const sx = this.dx - this.diver!.facing * 75;
        this.sand.explode(2, sx, this.world.groundY(sx) - 4);
      }
    }
    // ---- đèn ----
    if (Input.lampToggle) {
      Input.lampToggle = false;
      this.lampOn = !this.lampOn;
      Sound.ui();
    }
    const mouseRecent = !Input.usingTouch && performance.now() - Input.pointerMovedAt < 2500;
    const aimP = this.aiming || (mouseRecent && this.lampOn) ? this.aimPoint() : null;
    const targetAng = aimP ? Math.atan2(aimP.y - this.dy, aimP.x - this.dx) : this.diver!.facing > 0 ? Math.atan2(this.dvy * 0.3, 1) : Math.atan2(this.dvy * 0.3, -1);
    this.lampAng = Phaser.Math.Angle.RotateTo(this.lampAng, targetAng, dt * 5);
    // ---- quét ----
    if (this.scanCooldown > 0) this.scanCooldown -= dt;
    if (Input.scan) {
      Input.scan = false;
      this.doScan();
    }
    // ---- máy ảnh ----
    this.updateLock(dt);
    this.photoCooldown -= dt;
    const wasAiming = this.aiming;
    this.aiming = Input.aim || !!this.lock;
    if (this.aiming) this.aimFocus = Math.min(1, this.aimFocus + dt * 2.2 * (speedNow < 60 ? 1 : 0.4));
    else this.aimFocus = 0;
    if (this.aiming) this.updateFrameFit(wasAiming ? dt : 1);
    else this.frameW = 0;
    if (Input.shoot && (wasAiming || this.aiming) && this.photoCooldown <= 0) this.takePhoto();
    Input.shoot = false;
    // ---- oxy ----
    const mul = (sprint ? CONFIG.oxygen.sprintMul * (1 - finsLv * 0.12) : 1) * CONFIG.oxygen.tierMul[this.params.tier];
    this.oxygen -= (dt * mul) / this.oxygenMax;
    if (TEST_MODE && TestOpts.infiniteO2) this.oxygen = 1;
    if (this.oxygen < CONFIG.oxygen.lowThreshold) {
      this.lowO2Beep -= dt;
      if (this.lowO2Beep <= 0) {
        this.lowO2Beep = 1.6;
        Sound.lowOxygen();
      }
    }
    if (this.hurtT > 0) this.hurtT -= dt;
    // ---- nổi lên ----
    if (Input.surfaceHold) this.surfaceT += dt;
    else this.surfaceT = Math.max(0, this.surfaceT - dt * 2);
    if (this.surfaceT >= 1) this.endDive('surface');
    else if (this.oxygen <= 0) {
      this.oxygen = 0;
      this.endDive('oxygen');
    }
  }

  /** Bỏ "ngắm nhanh" khi sinh vật không còn nhìn thấy/nhận diện được, ra khỏi màn hình hoặc quá lâu không chụp. */
  private updateLock(dt: number) {
    const c = this.lock;
    if (!c) return;
    this.lockT += dt;
    const v = this.cameras.main.worldView;
    const off = c.x < v.x - 40 || c.x > v.right + 40 || c.y < v.y - 40 || c.y > v.bottom + 40;
    if (!c.identifiable || !c.view.visible || off || this.lockT > 12) this.lock = null;
  }

  /** Tâm khung ngắm (toạ độ thế giới). */
  aimPoint(): Phaser.Math.Vector2 {
    if (this.lock) return new Phaser.Math.Vector2(this.lock.x, this.lock.y);
    const cam = this.cameras.main;
    const recentMouse = !Input.usingTouch && performance.now() - Input.pointerMovedAt < 2500;
    if (recentMouse) {
      const dpr = View.dpr;
      return cam.getWorldPoint(Input.pointerX * dpr, Input.pointerY * dpr);
    }
    const f = this.diver?.facing ?? 1;
    return new Phaser.Math.Vector2(this.dx + f * 250, this.dy - 10);
  }

  /** Giới hạn chiều rộng khung (đơn vị thế giới): [ống kính, vừa màn hình]; mặc định = khung 300×210 CSS px cũ. */
  private frameLimits() {
    const ppu = this.pxPerUnit();
    const minW = Save.level('macro') > 0 ? MACRO_MIN_W : LENS_MIN_W;
    const maxW = Math.max(minW, Math.min(View.cssW - 16, (View.cssH - 120) * FRAME_ASPECT) / ppu);
    const defW = Phaser.Math.Clamp(CONFIG.photo.frameW / ppu, minW, maxW);
    return { minW, maxW, defW };
  }

  /**
   * Khung ngắm tự "lấy khung" theo sinh vật gần tâm nhất (như máy ảnh thật zoom vào chủ thể):
   * khung co lại vừa sinh vật nên ảnh chụp to rõ; sinh vật lệch tâm thì khung phải rộng ra.
   * Với loài bơi đàn, chủ thể là cả đàn trong vùng ngắm.
   */
  private updateFrameFit(dt: number) {
    const { minW, maxW, defW } = this.frameLimits();
    const p = this.aimPoint();
    const search = frameAt(p.x, p.y, defW);
    let subject: Rect | null = null;
    if (this.lock) subject = this.subjectRect(this.lock, search);
    else {
      let bestD = Infinity;
      for (const c of this.creatures) {
        if (!c.view.visible || !c.identifiable) continue;
        const b = c.rect;
        if (!isInFrame(b, search)) continue;
        const d = Math.hypot(c.x - p.x, c.y - p.y);
        if (d < bestD) {
          bestD = d;
          subject = this.subjectRect(c, search);
        }
      }
    }
    const target = subject ? fitFrameWidth(subject, p.x, p.y, { minW, maxW }) : defW;
    this.frameW = this.frameW > 0 ? this.frameW + (target - this.frameW) * Math.min(1, dt * 7) : target;
  }

  /** Khung bao của chủ thể: một con, hoặc cả đàn cùng loài nằm trong vùng `area`. */
  private subjectRect(c: Creature, area: Rect): Rect {
    if (c.sp.behavior !== 'school') return c.rect;
    const members = this.creatures.filter((o) => o.sp.id === c.sp.id && o.view.visible && o.identifiable && (o === c || isInFrame(o.rect, area))).map((o) => o.rect);
    return unionRect(members) ?? c.rect;
  }

  /** Khung ngắm theo px CSS (cho DOM) và theo thế giới. */
  frameRects() {
    const cam = this.cameras.main;
    const p = this.aimPoint();
    const dpr = View.dpr;
    const ppu = this.pxPerUnit();
    const worldW = this.frameW > 0 ? this.frameW : this.frameLimits().defW;
    const fw = worldW * ppu;
    const fh = fw / FRAME_ASPECT;
    // toạ độ màn hình (CSS px) của tâm
    const sx = ((p.x - cam.worldView.x) * cam.zoom) / dpr;
    const sy = ((p.y - cam.worldView.y) * cam.zoom) / dpr;
    const cx = Phaser.Math.Clamp(sx, fw / 2 + 8, View.cssW - fw / 2 - 8);
    const cy = Phaser.Math.Clamp(sy, fh / 2 + 8, View.cssH - fh / 2 - 8);
    const screen = { x: cx - fw / 2, y: cy - fh / 2, w: fw, h: fh };
    const k = dpr / cam.zoom;
    const world = new Phaser.Geom.Rectangle(cam.worldView.x + screen.x * k, cam.worldView.y + screen.y * k, fw * k, fh * k);
    return { screen, world };
  }

  /**
   * Chấm khung ảnh theo luật sao mới (core/photoScore.scorePhoto): chọn chủ thể cho nhiều sao nhất
   * (bằng sao thì chọn con gần tâm, to rõ hơn).
   */
  private grade(frameP: Phaser.Geom.Rectangle): Grade {
    const frame = toRect(frameP);
    let best: Grade = { c: null, stars: 0, q: 0, input: null, reason: t('controls.photo.none') };
    const speed = Math.hypot(this.dvx, this.dvy);
    for (const c of this.creatures) {
      if (!c.view.visible || !c.identifiable) continue;
      if (intersectArea(c.rect, frame) <= 0) continue;
      const subject = this.subjectRect(c, frame);
      const special = specialFor(c.sp.behavior);
      const base = photoInput(subject, frame, special, false);
      if (!base.captured) continue;
      const same = this.creatures.filter((o) => o.sp.id === c.sp.id && o.view.visible && o.identifiable && isInFrame(o.rect, frame)).length;
      const on = specialActive(special, {
        alarm: c.alarm,
        fleeing: c.fleeT > 0,
        sameSpeciesInFrame: same,
        x: c.x,
        y: c.y,
        vx: c.vx,
        vy: c.vy,
        flipping: c.view.flipping,
        diverX: this.dx,
        diverY: this.dy,
        diverSpeed: speed,
        approachMode: c.approachMode,
        fill: base.fill,
        hidden: c.hidden,
        litAmt: c.litAmt,
      });
      const input: PhotoScoreInput = { ...base, specialActive: !!special && on };
      const stars = scorePhoto(input);
      const q = (1 - input.centerOffset) * 0.45 + Math.min(1, input.fill / 0.3) * 0.3 + input.visibleFrac * 0.25;
      if (stars > best.stars || (stars === best.stars && q > best.q)) best = { c, stars, q, input, special };
    }
    if (!best.c && this.creatures.some((c) => c.sp.behavior === 'camouflage' && c.revealT <= 0 && frameP.contains(c.x, c.y))) best.reason = t(preferTouchHints() ? 'controls.photo.camoTouch' : 'controls.photo.camoKeys');
    return best;
  }

  /** Gợi ý hiện dưới khung ngắm cho kết quả chấm hiện tại. */
  private hintFor(g: Grade): string {
    if (!g.c || !g.input) return '';
    if (g.stars >= 3) return t('controls.hint.ready');
    if (g.stars === 2) return g.special ? t(`controls.hint.${g.special}`) : '';
    const i = g.input;
    if (i.fill < MIN_FILL && Save.level('macro') === 0) return t('controls.hint.small');
    if (i.visibleFrac < MIN_VISIBLE) return t('controls.hint.partial');
    if (i.centerOffset > CENTER_ZONE) return t('controls.hint.center');
    return '';
  }

  private takePhoto() {
    this.photoCooldown = CONFIG.photo.cooldown;
    const { screen, world } = this.frameRects();
    const g = this.grade(world);
    this.lock = null; // chụp xong thì thôi "ngắm nhanh": chạm lần nữa để chọn lại
    Sound.shutter();
    bus.emit('flash');
    const dpr = View.dpr;
    const cap = (cb: (url: string) => void) => {
      this.game.renderer.snapshotArea(Math.round(screen.x * dpr), Math.round(screen.y * dpr), Math.max(1, Math.round(screen.w * dpr)), Math.max(1, Math.round(screen.h * dpr)), (img) => {
        try {
          const cv = document.createElement('canvas');
          cv.width = 300;
          cv.height = 210;
          const ctx = cv.getContext('2d')!;
          ctx.drawImage(img as HTMLImageElement, 0, 0, 300, 210);
          cb(cv.toDataURL('image/jpeg', 0.78));
        } catch {
          cb('');
        }
      });
    };
    cap((photo) => {
      const res: PhotoResult = { speciesId: null, stars: 0, points: 0, isNew: false, photo, quality: 0, reason: g.reason };
      if (g.c && g.stars > 0) {
        const sp = g.c.sp;
        const stars = g.stars;
        const known = Save.discovered(sp.id) || this.session.newSpecies.includes(sp.id);
        // Điểm Nghiên cứu giữ công thức cũ: điểm theo độ hiếm × hệ số theo số sao
        const base = RARITY_INFO[sp.rarity].points * CONFIG.photo.starMul[stars];
        const points = Math.round(known ? base * CONFIG.photo.repeatFactor : base);
        res.speciesId = sp.id;
        res.stars = stars;
        res.points = points;
        res.quality = stars + Math.min(0.99, g.q);
        res.reason = undefined;
        res.isNew = !Save.discovered(sp.id);
        this.session.research += points;
        if (res.isNew) this.session.newSpecies.push(sp.id);
        Save.update((d) => {
          d.research += points;
          d.researchTotal += points;
          d.stats.photos++;
          if (stars >= 3) d.stats.threeStarPhotos++;
          const rec = d.species[sp.id];
          if (!rec) d.species[sp.id] = { count: 1, bestStars: stars, photo, firstSeen: Date.now() };
          else {
            rec.count++;
            // sao cũ không bao giờ bị hạ; ảnh chỉ thay khi bằng hoặc nhiều sao hơn
            if (stars >= rec.bestStars) {
              rec.bestStars = stars;
              rec.photo = photo;
            }
          }
        });
        if (res.isNew && sp.rarity === 'huyen_thoai') {
          this.slowmo = 0.25;
          this.slowmoT = 2.2;
        }
        if (res.isNew) Sound.discover(sp.rarity === 'huyen_thoai');
      }
      this.session.photos.push(res);
      bus.emit('photo', res);
      checkAchievements();
    });
  }

  private doScan() {
    if (!Save.level('scanner')) {
      bus.emit('toast', { text: t(preferTouchHints() ? 'controls.dive.scanLockedTouch' : 'controls.dive.scanLockedKeys'), kind: 'info' });
      return;
    }
    if (this.scanCooldown > 0) return;
    this.scanCooldown = 6;
    Sound.scan();
    this.scanR = 0;
    this.scanRing?.destroy();
    this.scanRing = this.add.graphics().setDepth(27);
    let found = 0;
    for (const c of this.creatures) {
      const dist = Math.hypot(c.x - this.dx, c.y - this.dy);
      if (dist > 560) continue;
      if (c.sp.behavior === 'camouflage' && c.revealT <= 0) {
        c.revealT = 25;
        found++;
        if (!Save.data.stats.scanned.includes(c.sp.id)) Save.update((d) => d.stats.scanned.push(c.sp.id));
      }
      if (c.sp.behavior === 'buried') {
        c.revealT = 10;
        found++;
      }
    }
    bus.emit('toast', { text: found ? t('controls.dive.scanFound', { n: found }) : t('controls.dive.scanNone'), kind: found ? 'good' : 'info' });
    checkAchievements();
  }

  private checkDanger(c: Creature) {
    const sp = c.sp;
    const dist = Math.hypot(c.x - this.dx, c.y - this.dy);
    if (sp.danger === 'nguy_hiem' || sp.danger === 'cuc_ky_nguy_hiem') {
      if (dist < c.radius + CONFIG.diver.radius * 0.7 && c.contactCooldown <= 0 && c.active) {
        c.contactCooldown = CONFIG.danger.contactCooldown;
        const loss = DANGER_INFO[sp.danger].oxygenLoss;
        this.oxygen = Math.max(0.001, this.oxygen - loss);
        const l = dist || 1;
        this.dvx = ((this.dx - c.x) / l) * CONFIG.danger.knockback;
        this.dvy = ((this.dy - c.y) / l) * CONFIG.danger.knockback;
        this.hurtT = 0.8;
        this.cameras.main.shake(260, 0.006);
        Sound.warn();
        this.session.dangerHits.push(sp.id);
        if (!Save.data.stats.touchedDanger.includes(sp.id)) Save.update((d) => d.stats.touchedDanger.push(sp.id));
        bus.emit('danger', { id: sp.id, loss });
        c.alarm = 1.2;
      }
    }
  }

  private updateTrash(dt: number, time: number) {
    for (const tr of this.trash) {
      if (tr.taken) continue;
      tr.x += tr.vx * dt;
      const bob = Math.sin(time * 0.001 + tr.phase) * 6;
      tr.img.setPosition(tr.x, tr.y + bob);
      tr.img.rotation = Math.sin(time * 0.0007 + tr.phase) * 0.25;
      if (this.diver && !this.ended && Math.hypot(tr.x - this.dx, tr.y + bob - this.dy) < 60) {
        tr.taken = true;
        this.session.trash++;
        Save.update((d) => d.stats.trashTotal++);
        this.addGreen(CONFIG.green.trash, t('controls.dive.trash', { name: String(tr.img.getData('name')) }));
        Sound.pickup();
        bus.emit('trash:pick');
        this.tweens.add({ targets: tr.img, scale: 0, alpha: 0, y: tr.y - 40, duration: 380, onComplete: () => tr.img.destroy() });
        checkAchievements();
      }
    }
  }

  private addGreen(v: number, text: string) {
    if (this.params.mode !== 'dive') return;
    this.session.green += v;
    Save.update((d) => {
      d.green = Math.max(0, d.green + v);
      if (v > 0) d.greenTotal += v;
    });
    bus.emit('toast', { text: t('controls.dive.green', { v: `${v > 0 ? '+' : ''}${v}`, text }), kind: v > 0 ? 'good' : 'bad' });
  }

  private updateMotes(dt: number, cam: Phaser.Cameras.Scene2D.Camera) {
    const v = cam.worldView;
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const wx = v.x + ((((m.x - v.x * (m.par - 1)) % (v.width + 100)) + (v.width + 100)) % (v.width + 100)) - 50;
      const wy = v.y + ((((m.y - v.y * (m.par - 1)) % (v.height + 100)) + (v.height + 100)) % (v.height + 100)) - 50;
      m.img.setPosition(wx, wy);
    }
  }

  private updateFx(time: number) {
    const fx = this.fx;
    if (!fx) return;
    const cam = this.cameras.main;
    const p = fx.params;
    const t = this.params.tier;
    const focusY = this.diver ? this.dy : cam.midPoint.y;
    const depth = this.world.depthAt(focusY);
    const absorb = t === 1 ? Math.min(0.35, depth / 90) : t === 2 ? Math.min(0.92, 0.35 + (depth - 30) / 140) : 0.95;
    p.absorb = absorb;
    p.dark = t === 1 ? 0 : t === 2 ? Math.min(0.3, (depth - 30) / 420) : 0.86;
    // ban đêm (theo giờ máy): nước Tầng 1–2 tối hơn một chút, nắng lấp lánh yếu đi
    const nightDim = this.night && this.params.mode === 'dive' && t < 3;
    if (nightDim) p.dark = Math.max(p.dark, t === 1 ? 0.22 : 0.32);
    p.emissive = t === 3 ? 1 : 0;
    p.water = this.world.waterRGB();
    p.fog = t === 1 ? 0.06 : t === 2 ? 0.18 : 0.12;
    p.lampOn = this.diver && this.lampOn ? 1 : 0;
    const zoom = cam.zoom;
    // đầu đèn nằm phía trước thân (máy ảnh của thợ lặn / đèn pha của tàu)
    const f = this.diver?.facing ?? 1;
    const sub = t === 3;
    p.lampX = (this.dx + f * (sub ? 105 : 62) - cam.worldView.x) * zoom;
    p.lampY = (this.dy + (sub ? 24 : 6) - cam.worldView.y) * zoom;
    p.selfX = (this.dx - cam.worldView.x) * zoom;
    p.selfY = (this.dy - cam.worldView.y) * zoom;
    p.haloR = (sub ? 250 : 170) * zoom;
    p.lampAng = this.lampAng;
    p.lampRange = this.lampRange() * zoom;
    p.lampCone = this.lampCone();
    p.caustic = Save.data.settings.quality === 'high' ? (t === 1 ? Math.max(0.05, 0.42 - depth / 70) : t === 2 ? 0.05 : 0) * (nightDim ? 0.35 : 1) : 0;
    p.scrollX = cam.worldView.x * zoom;
    p.scrollY = cam.worldView.y * zoom;
    p.zoom = zoom;
    p.wobble = Save.data.settings.quality === 'high' ? 1 : 0;
    p.vignette = this.params.mode === 'title' ? 0.35 : 0.5;
    p.hurt = Math.max(0, this.hurtT);
    p.lowO2 = this.diver && this.oxygen < CONFIG.oxygen.lowThreshold ? 0.5 + 0.5 * Math.sin(time * 0.008) : 0;
    p.aim = this.aiming ? 1 : 0;
  }

  private emitHud() {
    const cam = this.cameras.main;
    const dpr = View.dpr;
    const toScreen = (x: number, y: number) => ({ x: ((x - cam.worldView.x) * cam.zoom) / dpr, y: ((y - cam.worldView.y) * cam.zoom) / dpr });
    const depth = this.world.depthAt(this.dy);
    const markers: HudState['markers'] = [];
    for (const c of this.creatures) {
      if (!c.view.visible || !c.identifiable) continue;
      const dist = Math.hypot(c.x - this.dx, c.y - this.dy);
      if (c.sp.danger !== 'an_toan' && dist < 300) {
        const s = toScreen(c.x, c.y - c.view.halfH - 18);
        markers.push({ x: s.x, y: s.y, kind: 'warn', label: DANGER_INFO[c.sp.danger].name });
      }
      if (c.sp.behavior === 'camouflage' && c.revealT > 0) {
        const s = toScreen(c.x, c.y);
        markers.push({ x: s.x, y: s.y, kind: 'scan' });
      }
    }
    let frame: HudState['frame'];
    let aim: AimHud | null = null;
    if (this.aiming && !this.ended) {
      const fr = this.frameRects();
      const g = this.grade(fr.world);
      frame = { ...fr.screen, focus: this.aimFocus, label: g.c ? (Save.discovered(g.c.sp.id) ? g.c.sp.nameVi : t('controls.hud.newSpecies')) : '' };
      aim = { subject: !!g.c, stars: g.stars, hint: this.hintFor(g), locked: !!this.lock, tapAgain: !!this.lock };
    }
    const ground: number[] = [];
    for (let i = 0; i < 64; i++) ground.push(this.world.groundY((i / 63) * this.world.W));
    const hud: HudState = {
      oxygen: this.oxygen,
      depth,
      pressure: 1 + depth / 10,
      green: Save.data.green,
      research: this.session.research,
      newCount: this.session.newSpecies.length,
      lamp: this.lampOn,
      scanReady: this.scanCooldown > 0 ? 1 - this.scanCooldown / 6 : 1,
      hasScanner: Save.level('scanner') > 0,
      aiming: this.aiming,
      surfacing: this.surfaceT,
      sprint: Input.sprint,
      frame,
      markers,
      minimap: {
        diverX: this.dx,
        diverY: this.dy,
        W: this.world.W,
        H: this.world.H,
        ground,
        dots: this.trash.filter((tr) => !tr.taken).map((tr) => ({ x: tr.x, y: tr.y, c: '#7CFFB2' })),
      },
    };
    bus.emit('hud', hud);
    bus.emit('aim:hud', aim);
  }

  private endDive(reason: 'surface' | 'oxygen' | 'timeout') {
    if (this.ended) return;
    this.ended = true;
    Input.aim = false;
    this.lock = null;
    const p = this.params;
    const night = this.night;
    Save.update((d) => {
      d.stats.dives++;
      if (night) d.stats.nightDives++;
      d.stats.divesByRegion[p.region] = (d.stats.divesByRegion[p.region] ?? 0) + 1;
      d.stats.noCoralStreak = this.session.coralHits === 0 ? d.stats.noCoralStreak + 1 : 0;
      if (p.tier > d.stats.deepestTier) d.stats.deepestTier = p.tier;
    });
    checkAchievements();
    const summary: DiveSummary = { region: p.region, tier: p.tier, ...this.session, reason, seconds: Math.round(this.elapsed), startedAt: this.startedAt, night };
    // hiệu ứng nổi lên
    this.bubbles.explode(30, this.dx, this.dy);
    this.tweens.add({ targets: this.diver, y: this.dy - 400, alpha: 0, duration: 1400, ease: 'Sine.easeIn' });
    this.cameras.main.fadeOut(1400, 220, 245, 255);
    Sound.stopAmbient();
    this.time.delayedCall(1450, () => bus.emit('dive:end', summary));
  }
}

export function speciesName(id: string): string {
  return SPECIES_BY_ID.get(id)?.nameVi ?? id;
}
