import { describe, expect, it } from 'vitest';
import { defaultSave, migrate, versionOf } from './save';
import { SAVE_VERSION } from './types';

/** Bản lưu đúng định dạng game trước giai đoạn 1 (khóa "lan-sau-save-v1", version 1). */
const V1 = {
  version: 1,
  research: 1234,
  researchTotal: 2000,
  green: 85,
  species: {
    ca_khoang_co: { count: 4, bestStars: 3, photo: 'data:image/jpeg;base64,AAAA', firstSeen: 1762700000000 },
    sao_bien_gai: { count: 1, bestStars: 2, firstSeen: 1762700001000 },
  },
  upgrades: { tank: 2, scanner: 1 },
  achievements: { first_dive: 1762700000000 },
  stats: { dives: 7, divesByRegion: { mien_trung: 7 }, trashTotal: 31, noCoralStreak: 2, touchedDanger: ['ca_mao_tien'], scanned: [], deepestTier: 2, photos: 15 },
  settings: { volume: 0.5, music: 0.3, quality: 'low', tutorial: false },
  tutorialDone: true,
};

describe('migrate', () => {
  it('dữ liệu rỗng/hỏng → bộ lưu mặc định', () => {
    expect(migrate(null)).toEqual(defaultSave());
    expect(migrate('abc')).toEqual(defaultSave());
    expect(migrate([1, 2])).toEqual(defaultSave());
  });
  it('v1 → v2 giữ nguyên toàn bộ tiến trình cũ', () => {
    const m = migrate(structuredClone(V1));
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.research).toBe(1234);
    expect(m.researchTotal).toBe(2000);
    expect(m.green).toBe(85);
    expect(m.species).toEqual(V1.species);
    expect(m.upgrades).toEqual(V1.upgrades);
    expect(m.achievements).toEqual(V1.achievements);
    expect(m.stats.dives).toBe(7);
    expect(m.stats.touchedDanger).toEqual(['ca_mao_tien']);
    expect(m.settings.quality).toBe('low');
    expect(m.tutorialDone).toBe(true);
  });
  it('v1 → v2 điền trường mới hợp lý', () => {
    const m = migrate(structuredClone(V1));
    expect(m.greenTotal).toBe(85);
    expect(m.stats.nightDives).toBe(0);
    expect(m.stats.threeStarPhotos).toBe(1);
    expect(m.settings.compareAutoShow).toBe(true);
    expect(m.onboardingDone).toBe(true);
    expect(m.daily).toBeNull();
    expect(m.streak).toEqual({ current: 0, best: 0, lastDay: null });
  });
  it('bản lưu rất cũ thiếu version được coi là v1', () => {
    const { version, ...old } = structuredClone(V1);
    void version;
    expect(versionOf(old)).toBe(1);
    expect(migrate(old).species).toEqual(V1.species);
  });
  it('v2 → v2 không đổi', () => {
    const m = migrate(structuredClone(V1));
    m.streak = { current: 3, best: 5, lastDay: '20261125' };
    m.shop = { o2_reserve: 1 };
    expect(migrate(structuredClone(m))).toEqual(m);
  });
});

describe('migrate – dữ liệu lỗi, sai kiểu', () => {
  it('không sửa dữ liệu đầu vào', () => {
    const raw = structuredClone(V1);
    migrate(raw);
    expect(raw).toEqual(V1);
  });
  it('chạy lại nhiều lần cho cùng kết quả (idempotent)', () => {
    const once = migrate(structuredClone(V1));
    expect(migrate(structuredClone(once))).toEqual(once);
    expect(migrate(JSON.parse(JSON.stringify(once)))).toEqual(once);
  });
  it('đọc đúng chuỗi JSON như đang nằm trong localStorage "lan-sau-save-v1"', () => {
    const stored = JSON.stringify(V1);
    const m = migrate(JSON.parse(stored));
    expect(m.species.ca_khoang_co.photo).toBe('data:image/jpeg;base64,AAAA');
    expect(m.stats.divesByRegion).toEqual({ mien_trung: 7 });
  });
  it('số sai kiểu/âm/NaN → giá trị an toàn', () => {
    const m = migrate({ version: 1, research: 'nhiều', green: -20, researchTotal: NaN, stats: { dives: -3, trashTotal: '9', deepestTier: 7 }, settings: { volume: 5, music: -1, quality: 'ultra', tutorial: 'có' } });
    expect(m.research).toBe(0);
    expect(m.green).toBe(0);
    expect(m.greenTotal).toBe(0);
    expect(m.researchTotal).toBe(0);
    expect(m.stats.dives).toBe(0);
    expect(m.stats.trashTotal).toBe(0);
    expect(m.stats.deepestTier).toBe(1);
    expect(m.settings).toEqual({ volume: 1, music: 0, quality: 'high', tutorial: true, compareAutoShow: true });
  });
  it('bản ghi loài hỏng bị bỏ, bản ghi thiếu trường được điền', () => {
    const m = migrate({ version: 1, species: { a: null, b: 'x', c: { bestStars: 9 }, d: { count: 0, bestStars: -1, photo: '' } } });
    expect(Object.keys(m.species).sort()).toEqual(['c', 'd']);
    expect(m.species.c).toEqual({ count: 1, bestStars: 3, firstSeen: 0 });
    expect(m.species.d).toEqual({ count: 1, bestStars: 0, firstSeen: 0 });
  });
  it('mảng/bản đồ chứa giá trị lạ bị lọc', () => {
    const m = migrate({ version: 1, upgrades: { tank: 2, fins: 'x' }, stats: { touchedDanger: ['a', 3, null], divesByRegion: { mien_trung: 2, bac_bo: 'x' } } });
    expect(m.upgrades).toEqual({ tank: 2 });
    expect(m.stats.touchedDanger).toEqual(['a']);
    expect(m.stats.divesByRegion).toEqual({ mien_trung: 2 });
  });
  it('v2: nhiệm vụ hỏng bị lọc, chuỗi ngày sai kiểu dùng mặc định', () => {
    const m = migrate({
      ...defaultSave(),
      daily: { day: '20261126', missions: [{ id: 'trash_8', progress: 3, done: false, claimed: false }, { progress: 2 }, 'x', { id: 'dives_2', progress: -4, done: 'yes' }] },
      streak: 'hỏng',
      shop: { o2_reserve: 1, lamp_battery: 'x' },
      badges: { trash_25: 1, x: null },
    });
    expect(m.daily).toEqual({
      day: '20261126',
      missions: [
        { id: 'trash_8', progress: 3, done: false, claimed: false },
        { id: 'dives_2', progress: 0, done: false, claimed: false },
      ],
    });
    expect(m.streak).toEqual({ current: 0, best: 0, lastDay: null });
    expect(m.shop).toEqual({ o2_reserve: 1 });
    expect(m.badges).toEqual({ trash_25: 1 });
  });
  it('v2: daily sai cấu trúc → null (sinh lại nhiệm vụ hôm nay)', () => {
    expect(migrate({ ...defaultSave(), daily: { day: 20261126, missions: [] } }).daily).toBeNull();
    expect(migrate({ ...defaultSave(), daily: { day: '20261126' } }).daily).toBeNull();
  });
  it('v2: greenTotal không bao giờ nhỏ hơn số Điểm Xanh đang có', () => {
    expect(migrate({ ...defaultSave(), green: 50, greenTotal: 10 }).greenTotal).toBe(50);
    expect(migrate({ ...defaultSave(), green: 50, greenTotal: 120 }).greenTotal).toBe(120);
  });
  it('phiên bản mới hơn vẫn đọc được các trường đã biết', () => {
    const m = migrate({ ...defaultSave(), version: SAVE_VERSION + 1, research: 77, futureField: { a: 1 } });
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.research).toBe(77);
    expect((m as unknown as Record<string, unknown>).futureField).toBeUndefined();
  });
});

describe('migrate – v2 → v3 (giai đoạn 2)', () => {
  /** Bản lưu v2 đúng như game giai đoạn 1 (đang chạy công khai) ghi ra – chưa có visitedTiers, classLink, mystery. */
  function v2Save(): Record<string, unknown> {
    const d = defaultSave() as unknown as Record<string, unknown>;
    d.version = 2;
    delete d.classLink;
    delete d.mystery;
    const st = { ...(d.stats as Record<string, unknown>) };
    delete st.visitedTiers;
    d.stats = { ...st, dives: 9, trashTotal: 40, nightDives: 1 };
    d.species = { ca_khoang_co: { count: 4, bestStars: 3, firstSeen: 1762700000000, photo: 'data:image/jpeg;base64,AAAA' } };
    d.green = 35;
    d.greenTotal = 120;
    d.streak = { current: 2, best: 4, lastDay: '20261126' };
    d.shop = { o2_reserve: 1 };
    d.badges = { first_photo: 1762700000000 };
    return d;
  }
  it('giữ nguyên mọi tiến trình v2, trường mới mặc định rỗng', () => {
    const raw = v2Save();
    const m = migrate(structuredClone(raw));
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.species).toEqual(raw.species);
    expect(m.green).toBe(35);
    expect(m.greenTotal).toBe(120);
    expect(m.streak).toEqual(raw.streak);
    expect(m.shop).toEqual(raw.shop);
    expect(m.badges).toEqual(raw.badges);
    expect(m.stats.dives).toBe(9);
    expect(m.stats.visitedTiers).toEqual([]);
    expect(m.classLink).toBeNull();
    expect(m.mystery).toEqual([]);
  });
  it('v2 có sẵn trường lạ tên classLink/mystery (không thể có thật) vẫn bị bỏ qua', () => {
    const raw = { ...v2Save(), classLink: { classId: 'x'.repeat(20), joinCode: 'ABCDEF', nickname: 'An', uid: 'u1' }, mystery: [{ speciesId: 'rua_xanh' }] };
    const m = migrate(raw);
    expect(m.classLink).toBeNull();
    expect(m.mystery).toEqual([]);
  });
  it('v3 → v3 không đổi (idempotent)', () => {
    const m = defaultSave();
    m.stats.visitedTiers = ['mien_trung:1', 'mien_trung:2'];
    m.classLink = { classId: 'abcdefghijklmnopqrst', joinCode: 'K7M2QX', className: '10A1', nickname: 'Cá Heo 07', uid: 'anon-1', joinedAt: 1762700000000, syncedGreen: 50, syncedTrash: 4 };
    m.mystery = [{ speciesId: 'rua_xanh', taskId: 'mien_trung_3_loai', unlockedAt: 1762700000000, foundAt: null }];
    expect(migrate(structuredClone(m))).toEqual(m);
    expect(migrate(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });
  it('v3 hỏng: classLink thiếu trường bắt buộc → null; mystery bỏ mục hỏng và trùng; visitedTiers lọc khóa sai', () => {
    const m = migrate({
      ...defaultSave(),
      classLink: { classId: 'ngan', joinCode: 'K7M2QX', nickname: 'An', uid: 'u' },
      mystery: [null, { speciesId: '' }, { speciesId: 'rua_xanh', foundAt: 'x' }, { speciesId: 'rua_xanh' }, 'sai'],
      stats: { ...defaultSave().stats, visitedTiers: ['mien_trung:1', 'mien_trung:1', 'x', 'bac_bo:9', 3] },
    });
    expect(m.classLink).toBeNull();
    expect(m.mystery).toEqual([{ speciesId: 'rua_xanh', taskId: '', unlockedAt: 0, foundAt: null }]);
    expect(m.stats.visitedTiers).toEqual(['mien_trung:1']);
  });
});

describe('migrate – v3 → v4 (giai đoạn 3)', () => {
  /** Bản lưu v3 đúng như game giai đoạn 2 ghi ra – chưa có story, events. */
  function v3Save(): Record<string, unknown> {
    const d = defaultSave() as unknown as Record<string, unknown>;
    d.version = 3;
    delete d.story;
    delete d.events;
    d.species = { ca_khoang_co: { count: 4, bestStars: 3, firstSeen: 1762700000000, photo: 'data:image/jpeg;base64,AAAA' } };
    d.green = 35;
    d.greenTotal = 120;
    d.stats = { ...(d.stats as Record<string, unknown>), dives: 9, visitedTiers: ['mien_trung:1'] };
    d.classLink = { classId: 'abcdefghijklmnopqrst', joinCode: 'K7M2QX', className: '10A1', nickname: 'Cá Heo 07', uid: 'anon-1', joinedAt: 1762700000000, syncedGreen: 50, syncedTrash: 4 };
    d.mystery = [{ speciesId: 'rua_xanh', taskId: 'mien_trung_3_loai', unlockedAt: 1762700000000, foundAt: null }];
    return d;
  }
  it('giữ nguyên mọi tiến trình v3 (kể cả lớp đã vào, loài bí ẩn), story/events mặc định rỗng', () => {
    const raw = v3Save();
    const m = migrate(structuredClone(raw));
    expect(m.version).toBe(4);
    expect(m.species).toEqual(raw.species);
    expect(m.green).toBe(35);
    expect(m.greenTotal).toBe(120);
    expect(m.stats.visitedTiers).toEqual(['mien_trung:1']);
    expect(m.classLink).toEqual(raw.classLink);
    expect(m.mystery).toEqual(raw.mystery);
    expect(m.story).toEqual({ chapters: {}, active: null });
    expect(m.events).toEqual({ seen: {}, progress: {}, counted: {}, claimed: {} });
  });
  it('v3 có sẵn trường lạ tên story/events (không thể có thật) vẫn bị bỏ qua', () => {
    const m = migrate({ ...v3Save(), story: { chapters: { c1: { step: 3 } }, active: 'c1' }, events: { claimed: { 'x:2027': 1 } } });
    expect(m.story).toEqual({ chapters: {}, active: null });
    expect(m.events.claimed).toEqual({});
  });
  it('v4 → v4 không đổi (idempotent)', () => {
    const m = defaultSave();
    m.story = {
      chapters: { ch1_tay_trang: { step: 2, progress: 1, counted: ['sao_bien_gai'], startedAt: 1762700000000, doneAt: null, claimed: false } },
      active: 'ch1_tay_trang',
    };
    m.events = { seen: { 'tuan_le_bien_dao:2027': 1780000000000 }, progress: { 'tuan_le_bien_dao:2027': 2 }, counted: { 'tuan_le_bien_dao:2027': ['rua_xanh', 'ca_ngua_den'] }, claimed: {} };
    expect(migrate(structuredClone(m))).toEqual(m);
    expect(migrate(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });
  it('v4 hỏng: chương/khóa sai bị bỏ, số âm/không hữu hạn được làm sạch, active trỏ chương không có → null', () => {
    const m = migrate({
      ...defaultSave(),
      story: {
        chapters: { 'Sai Ten': { step: 1 }, ok: { step: -3, progress: 'x', counted: ['a', 'a', 5], doneAt: 'no', claimed: 'yes' }, rong: null },
        active: 'khong_co',
      },
      events: { seen: { 'a:2027': 5, 'KHÓA SAI': 1 }, progress: { 'a:2027': Infinity }, counted: { 'a:2027': ['x', 'x'], 'b b': ['y'] }, claimed: 'x' },
    });
    expect(m.story.chapters).toEqual({ ok: { step: 0, progress: 0, counted: ['a'], startedAt: 0, doneAt: null, claimed: false } });
    expect(m.story.active).toBeNull();
    expect(m.events).toEqual({ seen: { 'a:2027': 5 }, progress: {}, counted: { 'a:2027': ['x'] }, claimed: {} });
  });
});
