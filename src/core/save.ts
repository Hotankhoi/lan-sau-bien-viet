/**
 * Dữ liệu lưu: giá trị mặc định + chuyển đổi (migrate) mọi phiên bản cũ về phiên bản hiện tại (mục 4.2).
 * Logic thuần – không đụng localStorage (phần đó ở src/systems/Save.ts).
 *
 * Lịch sử phiên bản:
 *  - v1 (trước giai đoạn 1): { version: 1, research, researchTotal, green, species, upgrades, achievements, stats, settings, tutorialDone }
 *    Một số bản lưu rất cũ có thể thiếu "version" hoặc thiếu vài trường → coi là v1.
 *  - v2 (giai đoạn 1): thêm greenTotal, onboardingDone, daily, streak, badges, shop, metrics, prepost,
 *    stats.nightDives, stats.threeStarPhotos, settings.compareAutoShow.
 *  - v3 (giai đoạn 2): thêm stats.visitedTiers, classLink (lớp đã vào), mystery (loài bí ẩn).
 *    Bản v2 chưa có các trường này → mặc định rỗng; không mất gì của v2.
 *  - v4 (giai đoạn 3): thêm story (tiến độ cốt truyện theo chương), events (sự kiện theo lịch).
 *    Bản v3 chưa có → mặc định rỗng; không mất gì của v3. Ngôn ngữ KHÔNG nằm trong bộ lưu (src/core/i18n.ts).
 */
import {
  CLASS_ID_MIN_LEN,
  JOIN_CODE_LEN,
  NICKNAME_MAX,
  SAVE_VERSION,
  type ChapterProgress,
  type ClassLink,
  type EventState,
  type MysteryState,
  type SaveData,
  type SpeciesRecord,
  type StoryState,
  type Tier,
} from './types';
import { defaultMetrics } from './metrics';

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    research: 0,
    researchTotal: 0,
    green: 0,
    greenTotal: 0,
    species: {},
    upgrades: {},
    achievements: {},
    stats: {
      dives: 0,
      divesByRegion: {},
      trashTotal: 0,
      noCoralStreak: 0,
      touchedDanger: [],
      scanned: [],
      deepestTier: 1,
      photos: 0,
      nightDives: 0,
      threeStarPhotos: 0,
      visitedTiers: [],
    },
    settings: { volume: 0.8, music: 0.6, quality: 'high', tutorial: true, compareAutoShow: true },
    tutorialDone: false,
    onboardingDone: false,
    daily: null,
    streak: { current: 0, best: 0, lastDay: null },
    badges: {},
    shop: {},
    metrics: defaultMetrics(),
    prepost: {},
    classLink: null,
    mystery: [],
    story: defaultStory(),
    events: defaultEvents(),
  };
}

export const defaultStory = (): StoryState => ({ chapters: {}, active: null });
export const defaultEvents = (): EventState => ({ seen: {}, progress: {}, counted: {}, claimed: {} });

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const strArr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const numMap = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (isObj(v)) for (const [k, x] of Object.entries(v)) if (typeof x === 'number' && Number.isFinite(x)) out[k] = x;
  return out;
};

/** Phiên bản ghi trong dữ liệu (thiếu → 1). */
export function versionOf(raw: unknown): number {
  if (!isObj(raw)) return 0;
  const v = raw.version;
  return typeof v === 'number' && Number.isFinite(v) ? v : 1;
}

const TIER_KEY = /^[a-z_]{2,20}:[123]$/;

/** v3: liên kết lớp. Thiếu/sai trường bắt buộc → null (học sinh nhập lại mã lớp, không mất tiến trình chơi). */
export function migrateClassLink(v: unknown): ClassLink | null {
  if (!isObj(v)) return null;
  const s = (x: unknown) => (typeof x === 'string' ? x : '');
  const link: ClassLink = {
    classId: s(v.classId),
    joinCode: s(v.joinCode),
    className: s(v.className).slice(0, 60),
    nickname: s(v.nickname).slice(0, NICKNAME_MAX),
    uid: s(v.uid),
    joinedAt: Math.max(0, num(v.joinedAt, 0)),
    syncedGreen: Math.max(0, num(v.syncedGreen, 0)),
    syncedTrash: Math.max(0, num(v.syncedTrash, 0)),
  };
  if (link.classId.length < CLASS_ID_MIN_LEN || link.joinCode.length !== JOIN_CODE_LEN || !link.nickname || !link.uid) return null;
  return link;
}

/** v3: danh sách loài bí ẩn (bỏ mục hỏng, mỗi loài một mục). */
export function migrateMystery(v: unknown): MysteryState[] {
  if (!Array.isArray(v)) return [];
  const out: MysteryState[] = [];
  for (const m of v) {
    if (!isObj(m) || typeof m.speciesId !== 'string' || !m.speciesId || out.some((x) => x.speciesId === m.speciesId)) continue;
    out.push({
      speciesId: m.speciesId,
      taskId: typeof m.taskId === 'string' ? m.taskId : '',
      unlockedAt: Math.max(0, num(m.unlockedAt, 0)),
      foundAt: typeof m.foundAt === 'number' && Number.isFinite(m.foundAt) ? m.foundAt : null,
    });
  }
  return out;
}

/** id chương/sự kiện hợp lệ: chữ thường, số, gạch dưới/gạch ngang, ":" (khóa "<id>:<năm>"), tối đa 60 ký tự */
const STATE_KEY = /^[a-z0-9_:-]{1,60}$/;

/** v4: tiến độ cốt truyện (bỏ chương hỏng; không kiểm tra chương có trong JSON – chương bị xóa khỏi chủ đề thì bị bỏ qua khi hiển thị). */
export function migrateStory(v: unknown): StoryState {
  const out = defaultStory();
  if (!isObj(v)) return out;
  if (isObj(v.chapters))
    for (const [id, c] of Object.entries(v.chapters)) {
      if (!STATE_KEY.test(id) || !isObj(c)) continue;
      const p: ChapterProgress = {
        step: Math.max(0, Math.floor(num(c.step, 0))),
        progress: Math.max(0, Math.floor(num(c.progress, 0))),
        counted: [...new Set(strArr(c.counted))].slice(0, 200),
        startedAt: Math.max(0, num(c.startedAt, 0)),
        doneAt: typeof c.doneAt === 'number' && Number.isFinite(c.doneAt) ? c.doneAt : null,
        claimed: bool(c.claimed, false),
      };
      out.chapters[id] = p;
    }
  out.active = typeof v.active === 'string' && v.active in out.chapters ? v.active : null;
  return out;
}

/** v4: sự kiện theo lịch (chỉ giữ khóa hợp lệ, số hữu hạn). */
export function migrateEvents(v: unknown): EventState {
  const out = defaultEvents();
  if (!isObj(v)) return out;
  const keyed = (m: Record<string, number>) => Object.fromEntries(Object.entries(m).filter(([k]) => STATE_KEY.test(k)));
  out.seen = keyed(numMap(v.seen));
  out.progress = keyed(numMap(v.progress));
  out.claimed = keyed(numMap(v.claimed));
  if (isObj(v.counted)) for (const [k, arr] of Object.entries(v.counted)) if (STATE_KEY.test(k)) out.counted[k] = [...new Set(strArr(arr))].slice(0, 200);
  return out;
}

function migrateSpecies(v: unknown): Record<string, SpeciesRecord> {
  const out: Record<string, SpeciesRecord> = {};
  if (!isObj(v)) return out;
  for (const [id, r] of Object.entries(v)) {
    if (!isObj(r)) continue;
    const rec: SpeciesRecord = { count: Math.max(1, num(r.count, 1)), bestStars: Math.max(0, Math.min(3, num(r.bestStars, 1))), firstSeen: num(r.firstSeen, 0) };
    if (typeof r.photo === 'string' && r.photo) rec.photo = r.photo;
    out[id] = rec;
  }
  return out;
}

/**
 * Chuyển dữ liệu lưu bất kỳ (v1, v2, thiếu trường, sai kiểu) về SaveData hiện tại.
 * Không bao giờ ném lỗi: dữ liệu hỏng → bộ lưu mặc định (người gọi tự quyết có ghi đè hay không).
 * Phiên bản MỚI HƠN hiện tại cũng được đọc "hết sức có thể" (giữ các trường biết); mã sao lưu kiểm tra riêng.
 */
export function migrate(raw: unknown): SaveData {
  const base = defaultSave();
  if (!isObj(raw)) return base;
  const v = versionOf(raw);
  const stats = isObj(raw.stats) ? raw.stats : {};
  const settings = isObj(raw.settings) ? raw.settings : {};
  const species = migrateSpecies(raw.species);
  const green = Math.max(0, num(raw.green, 0));
  const out: SaveData = {
    ...base,
    research: Math.max(0, num(raw.research, 0)),
    researchTotal: Math.max(0, num(raw.researchTotal, num(raw.research, 0))),
    green,
    // v1 không có tổng Điểm Xanh từng kiếm → ước lượng bằng số đang có
    greenTotal: v >= 2 ? Math.max(green, num(raw.greenTotal, green)) : green,
    species,
    upgrades: numMap(raw.upgrades),
    achievements: numMap(raw.achievements),
    stats: {
      dives: Math.max(0, num(stats.dives, 0)),
      divesByRegion: numMap(stats.divesByRegion),
      trashTotal: Math.max(0, num(stats.trashTotal, 0)),
      noCoralStreak: Math.max(0, num(stats.noCoralStreak, 0)),
      touchedDanger: strArr(stats.touchedDanger),
      scanned: strArr(stats.scanned),
      deepestTier: ([1, 2, 3].includes(num(stats.deepestTier, 1)) ? num(stats.deepestTier, 1) : 1) as Tier,
      photos: Math.max(0, num(stats.photos, 0)),
      nightDives: Math.max(0, num(stats.nightDives, 0)),
      // v1 không đếm ảnh 3 sao → ước lượng bằng số loài đã có ảnh 3 sao
      threeStarPhotos: v >= 2 ? Math.max(0, num(stats.threeStarPhotos, 0)) : Object.values(species).filter((s) => s.bestStars >= 3).length,
      visitedTiers: [...new Set(strArr(stats.visitedTiers).filter((k) => TIER_KEY.test(k)))],
    },
    settings: {
      volume: Math.max(0, Math.min(1, num(settings.volume, base.settings.volume))),
      music: Math.max(0, Math.min(1, num(settings.music, base.settings.music))),
      quality: settings.quality === 'low' ? 'low' : 'high',
      tutorial: bool(settings.tutorial, true),
      compareAutoShow: bool(settings.compareAutoShow, true),
    },
    tutorialDone: bool(raw.tutorialDone, false),
  };
  if (v < 2) {
    // người chơi cũ đã lặn rồi thì không bắt xem lại màn hướng dẫn lần đầu
    out.onboardingDone = out.tutorialDone || out.stats.dives > 0;
    return out;
  }
  // ---- v2 trở lên ----
  out.onboardingDone = bool(raw.onboardingDone, out.tutorialDone || out.stats.dives > 0);
  if (isObj(raw.daily) && typeof raw.daily.day === 'string' && Array.isArray(raw.daily.missions)) {
    out.daily = {
      day: raw.daily.day,
      missions: raw.daily.missions
        .filter(isObj)
        .map((m) => ({ id: String(m.id ?? ''), progress: Math.max(0, num(m.progress, 0)), done: bool(m.done, false), claimed: bool(m.claimed, false) }))
        .filter((m) => m.id),
    };
  }
  if (isObj(raw.streak)) {
    out.streak = { current: Math.max(0, num(raw.streak.current, 0)), best: Math.max(0, num(raw.streak.best, 0)), lastDay: typeof raw.streak.lastDay === 'string' ? raw.streak.lastDay : null };
  }
  out.badges = numMap(raw.badges);
  out.shop = numMap(raw.shop);
  if (isObj(raw.metrics)) {
    const m = raw.metrics;
    out.metrics = {
      firstDay: typeof m.firstDay === 'string' ? m.firstDay : null,
      days: strArr(m.days),
      dives: Math.max(0, num(m.dives, 0)),
      diveLog: Array.isArray(m.diveLog) ? (m.diveLog.filter(isObj) as unknown as SaveData['metrics']['diveLog']) : [],
      readMore: numMap(m.readMore),
    };
  }
  if (isObj(raw.prepost)) out.prepost = raw.prepost as SaveData['prepost'];
  if (v < 3) return out;
  // ---- v3 trở lên ----
  out.classLink = migrateClassLink(raw.classLink);
  out.mystery = migrateMystery(raw.mystery);
  if (v < 4) return out;
  // ---- v4 trở lên ----
  out.story = migrateStory(raw.story);
  out.events = migrateEvents(raw.events);
  return out;
}
