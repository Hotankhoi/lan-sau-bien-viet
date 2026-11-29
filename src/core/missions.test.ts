import { describe, expect, it } from 'vitest';
import { MIN_DIVE_SECONDS, MISSIONS_PER_DAY, applyDive, claimAll, claimReward, diveContribution, ensureDaily, generateDaily } from './missions';
import { addDays } from './date';
import { hasKey, t } from './i18n';
import type { DailyState, DiveSummaryLite, MissionDef, MissionGoal } from './types';
import missionsJson from '@theme/missions.json';

const DEFS = missionsJson as MissionDef[];

const dive = (o: Partial<DiveSummaryLite> = {}): DiveSummaryLite => ({
  region: 'mien_trung',
  tier: 1,
  photos: [],
  newSpecies: [],
  trash: 0,
  coralHits: 0,
  seconds: 120,
  startedAt: 0,
  night: false,
  reason: 'surface',
  ...o,
});
const photo = (speciesId: string | null, stars: number, isNew = false) => ({ speciesId, stars, isNew });

/** Định nghĩa nhỏ để kiểm tra logic, độc lập với file dữ liệu */
const def = (id: string, goal: MissionGoal, reward = 10): MissionDef => ({ id, titleKey: `progress.mission.${id}`, goal, reward });
const stateOf = (...ids: string[]): DailyState => ({ day: '20261126', missions: ids.map((id) => ({ id, progress: 0, done: false, claimed: false })) });

describe('generateDaily', () => {
  it('sinh đúng 3 nhiệm vụ khác nhau, tiến độ bắt đầu từ 0', () => {
    const d = generateDaily('20261126', DEFS);
    expect(d.day).toBe('20261126');
    expect(d.missions).toHaveLength(MISSIONS_PER_DAY);
    expect(new Set(d.missions.map((m) => m.id)).size).toBe(MISSIONS_PER_DAY);
    for (const m of d.missions) expect(m).toEqual({ id: m.id, progress: 0, done: false, claimed: false });
  });
  it('cùng ngày → cùng nhiệm vụ (kiểm tra 120 ngày, không phụ thuộc thứ tự file dữ liệu)', () => {
    const reversed = [...DEFS].reverse();
    for (let i = 0; i < 120; i++) {
      const day = addDays('20261101', i);
      const a = generateDaily(day, DEFS);
      expect(generateDaily(day, DEFS)).toEqual(a);
      expect(generateDaily(day, reversed)).toEqual(a);
    }
  });
  it('khác ngày → thường khác nhiệm vụ', () => {
    const days = Array.from({ length: 60 }, (_, i) => addDays('20261201', i));
    const sets = days.map((d) =>
      generateDaily(d, DEFS)
        .missions.map((m) => m.id)
        .sort()
        .join(','),
    );
    // đa số các ngày liền kề khác nhau, và có nhiều tổ hợp khác nhau
    let diffNeighbours = 0;
    for (let i = 1; i < sets.length; i++) if (sets[i] !== sets[i - 1]) diffNeighbours++;
    expect(diffNeighbours).toBeGreaterThan(50);
    expect(new Set(sets).size).toBeGreaterThan(30);
    // mọi nhiệm vụ đều có lúc xuất hiện
    const seen = new Set(Array.from({ length: 365 }, (_, i) => generateDaily(addDays('20270101', i), DEFS).missions.map((m) => m.id)).flat());
    expect([...seen].sort()).toEqual(DEFS.map((d) => d.id).sort());
  });
  it('không có 2 nhiệm vụ cùng loại mục tiêu trong một ngày', () => {
    const kind = new Map(DEFS.map((d) => [d.id, d.goal.kind]));
    for (let i = 0; i < 365; i++) {
      const ms = generateDaily(addDays('20260101', i), DEFS).missions;
      expect(new Set(ms.map((m) => kind.get(m.id))).size).toBe(ms.length);
    }
  });
  it('ít loại mục tiêu hơn số nhiệm vụ → vẫn đủ số nhiệm vụ (cho phép lặp loại)', () => {
    const defs = [def('a', { kind: 'trash', count: 1 }), def('b', { kind: 'trash', count: 2 }), def('c', { kind: 'dives', count: 1 })];
    const d = generateDaily('20261126', defs);
    expect(d.missions.map((m) => m.id).sort()).toEqual(['a', 'b', 'c']);
    expect(generateDaily('20261126', defs.slice(0, 2)).missions).toHaveLength(2);
    expect(generateDaily('20261126', []).missions).toEqual([]);
  });
});

describe('ensureDaily', () => {
  it('cùng ngày giữ nguyên tiến độ, sang ngày mới sinh lại', () => {
    const s = generateDaily('20261126', DEFS);
    s.missions[0].progress = 2;
    expect(ensureDaily(s, '20261126', DEFS)).toBe(s);
    const next = ensureDaily(s, '20261127', DEFS);
    expect(next.day).toBe('20261127');
    expect(next).toEqual(generateDaily('20261127', DEFS));
    expect(ensureDaily(null, '20261126', DEFS)).toEqual(generateDaily('20261126', DEFS));
  });
});

describe('applyDive', () => {
  const defs = [
    def('sp3', { kind: 'photo_species', count: 3 }),
    def('sp_t2', { kind: 'photo_species', count: 2, tier: 2 }),
    def('sp_mt', { kind: 'photo_species', count: 2, region: 'mien_trung' }),
    def('sp_new', { kind: 'photo_species', count: 2, newOnly: true }),
    def('st2', { kind: 'photo_stars', count: 3, minStars: 2 }),
    def('st3', { kind: 'photo_stars', count: 1, minStars: 3 }),
    def('tr', { kind: 'trash', count: 8 }),
    def('dv', { kind: 'dives', count: 2 }),
    def('dv_t2', { kind: 'dives', count: 1, tier: 2, region: 'khoi_xa' }),
    def('nc', { kind: 'no_coral_dive', count: 1 }),
    def('nt', { kind: 'night_dive', count: 1 }),
  ];

  it('photo_species đếm loài KHÁC NHAU trong lượt, bỏ ảnh trượt', () => {
    const d = dive({ photos: [photo('a', 1), photo('a', 3), photo('b', 2), photo(null, 0), photo('c', 0)] });
    expect(diveContribution(defs[0].goal, d)).toBe(2);
  });
  it('photo_species lọc theo tầng/vùng của lượt lặn', () => {
    const t1 = dive({ tier: 1, photos: [photo('a', 2), photo('b', 2)] });
    const t2 = dive({ tier: 2, region: 'khoi_xa', photos: [photo('a', 2), photo('b', 2)] });
    expect(diveContribution(defs[1].goal, t1)).toBe(0);
    expect(diveContribution(defs[1].goal, t2)).toBe(2);
    expect(diveContribution(defs[2].goal, t1)).toBe(2);
    expect(diveContribution(defs[2].goal, t2)).toBe(0);
  });
  it('photo_species newOnly chỉ đếm loài mới', () => {
    const d = dive({ photos: [photo('a', 2, true), photo('a', 3, false), photo('b', 1, false), photo('c', 1, true)], newSpecies: ['a', 'c'] });
    expect(diveContribution(defs[3].goal, d)).toBe(2);
    expect(diveContribution(defs[3].goal, dive({ photos: [photo('b', 3)] }))).toBe(0);
  });
  it('photo_stars đếm số ảnh đạt từ minStars', () => {
    const d = dive({ photos: [photo('a', 2), photo('a', 3), photo('b', 1), photo('c', 3), photo(null, 0)] });
    expect(diveContribution(defs[4].goal, d)).toBe(3);
    expect(diveContribution(defs[5].goal, d)).toBe(2);
  });
  it('trash, dives, no_coral, night', () => {
    expect(diveContribution(defs[6].goal, dive({ trash: 5 }))).toBe(5);
    expect(diveContribution(defs[7].goal, dive())).toBe(1);
    expect(diveContribution(defs[8].goal, dive())).toBe(0);
    expect(diveContribution(defs[8].goal, dive({ tier: 2, region: 'khoi_xa' }))).toBe(1);
    expect(diveContribution(defs[9].goal, dive({ coralHits: 0 }))).toBe(1);
    expect(diveContribution(defs[9].goal, dive({ coralHits: 2 }))).toBe(0);
    expect(diveContribution(defs[10].goal, dive({ night: true }))).toBe(1);
    expect(diveContribution(defs[10].goal, dive({ night: false }))).toBe(0);
  });
  it(`lượt quá ngắn (< ${MIN_DIVE_SECONDS} giây) không tính cho nhiệm vụ đếm lượt`, () => {
    const short = dive({ seconds: MIN_DIVE_SECONDS - 1, night: true });
    expect(diveContribution(defs[7].goal, short)).toBe(0);
    expect(diveContribution(defs[9].goal, short)).toBe(0);
    expect(diveContribution(defs[10].goal, short)).toBe(0);
    expect(diveContribution(defs[7].goal, dive({ seconds: MIN_DIVE_SECONDS }))).toBe(1);
  });
  it('cộng dồn qua nhiều lượt, chặn ở mục tiêu, đánh dấu xong đúng lượt', () => {
    let s = stateOf('tr', 'dv', 'sp3');
    let r = applyDive(s, defs, dive({ trash: 5, photos: [photo('a', 2)] }));
    expect(r.completed).toEqual([]);
    expect(r.state.missions.map((m) => m.progress)).toEqual([5, 1, 1]);
    s = r.state;
    r = applyDive(s, defs, dive({ trash: 6, photos: [photo('b', 2), photo('c', 1), photo('d', 1)] }));
    expect(r.completed.sort()).toEqual(['dv', 'sp3', 'tr']);
    expect(r.state.missions.map((m) => [m.progress, m.done])).toEqual([
      [8, true],
      [2, true],
      [3, true],
    ]);
    // nhiệm vụ đã xong không bị tính "vừa hoàn thành" lần nữa
    r = applyDive(r.state, defs, dive({ trash: 9 }));
    expect(r.completed).toEqual([]);
    expect(r.state.missions[0].progress).toBe(8);
  });
  it('không sửa trạng thái đầu vào; nhiệm vụ không còn trong dữ liệu được giữ nguyên', () => {
    const s = stateOf('tr', 'da_bo');
    const before = structuredClone(s);
    const r = applyDive(s, defs, dive({ trash: 9 }));
    expect(s).toEqual(before);
    expect(r.state.missions[1]).toEqual(before.missions[1]);
    expect(r.completed).toEqual(['tr']);
  });
});

describe('claimReward', () => {
  const defs = [def('tr', { kind: 'trash', count: 2 }, 15), def('dv', { kind: 'dives', count: 1 }, 10)];
  it('chỉ nhận được khi đã xong, và chỉ một lần', () => {
    const s0 = stateOf('tr', 'dv');
    expect(claimReward(s0, defs, 'tr')).toEqual({ state: s0, reward: 0 });
    const s1 = applyDive(s0, defs, dive({ trash: 3, seconds: 5 })).state;
    const r1 = claimReward(s1, defs, 'tr');
    expect(r1.reward).toBe(15);
    expect(r1.state.missions[0].claimed).toBe(true);
    expect(s1.missions[0].claimed).toBe(false);
    const r2 = claimReward(r1.state, defs, 'tr');
    expect(r2.reward).toBe(0);
    expect(r2.state).toBe(r1.state);
    expect(claimReward(r1.state, defs, 'khong_co').reward).toBe(0);
  });
  it('claimAll nhận mọi nhiệm vụ đã xong mà chưa nhận', () => {
    const s = applyDive(stateOf('tr', 'dv'), defs, dive({ trash: 2 })).state;
    const r = claimAll(s, defs);
    expect(r.reward).toBe(25);
    expect(r.claimed).toEqual(['tr', 'dv']);
    expect(claimAll(r.state, defs).reward).toBe(0);
  });
});

describe('src/themes/bien-viet/missions.json', () => {
  it('hợp lệ: ≥ 12 nhiệm vụ, id duy nhất, đủ các loại mục tiêu', () => {
    expect(DEFS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(DEFS.map((d) => d.id)).size).toBe(DEFS.length);
    const kinds = new Set(DEFS.map((d) => d.goal.kind));
    for (const k of ['photo_species', 'photo_stars', 'trash', 'dives', 'no_coral_dive', 'night_dive']) expect(kinds.has(k as MissionGoal['kind'])).toBe(true);
  });
  it('mỗi nhiệm vụ: id hợp lệ, mục tiêu > 0, thưởng > 0, trọng số dương', () => {
    for (const d of DEFS) {
      expect(d.id).toMatch(/^[a-z0-9_]+$/);
      expect(d.goal.count).toBeGreaterThan(0);
      expect(Number.isInteger(d.goal.count)).toBe(true);
      expect(d.reward).toBeGreaterThan(0);
      if (d.weight !== undefined) expect(d.weight).toBeGreaterThan(0);
      if (d.goal.kind === 'photo_stars') expect([2, 3]).toContain(d.goal.minStars);
    }
  });
  it('titleKey trỏ vào progress.mission.<id>, có trong i18n và có tham số {n}', () => {
    for (const d of DEFS) {
      expect(d.titleKey).toBe(`progress.mission.${d.id}`);
      expect(hasKey(d.titleKey), d.titleKey).toBe(true);
      expect(t(d.titleKey)).toContain('{n}');
      expect(t(d.titleKey, { n: d.goal.count })).toContain(String(d.goal.count));
    }
  });
  it('người chơi mới làm được: không đòi vùng ngoài miền Trung, không đòi Tầng 3', () => {
    for (const d of DEFS) {
      const g = d.goal as { region?: string; tier?: number };
      if (g.region) expect(g.region).toBe('mien_trung');
      if (g.tier) expect(g.tier).toBeLessThan(3);
    }
  });
});
