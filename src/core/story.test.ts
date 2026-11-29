import { describe, expect, it } from 'vitest';
import speciesJson from '../themes/bien-viet/species.json';
import ecosystemsJson from '../themes/bien-viet/ecosystems.json';
import themeJson from '../themes/bien-viet/theme.json';
import charactersJson from '../themes/bien-viet/story/characters.json';
import type { DiveSummaryLite, StoryState, Tier } from './types';
import { migrateStory } from './save';
import {
  applyGoal,
  applyStoryDive,
  chapterStatus,
  chapterUnlocked,
  claimChapter,
  currentStep,
  earnedTitles,
  goalNeed,
  goalTarget,
  localText,
  nextChapters,
  sortChapters,
  startChapter,
  stepContribution,
  usableChapters,
  validateChapters,
  validateCharacters,
  type StoryChapter,
  type StoryRefs,
} from './story';

const chapterFiles = import.meta.glob('../themes/bien-viet/story/chapters/*.json', { eager: true, import: 'default' }) as Record<string, StoryChapter>;
const REAL_CHAPTERS = sortChapters(Object.values(chapterFiles));

const REFS: StoryRefs = {
  species: (speciesJson as { id: string; region: string; tier: Tier; ecosystem: string }[]).map((s) => ({ id: s.id, region: s.region, tier: s.tier, ecosystem: s.ecosystem })),
  regions: themeJson.regions.map((r) => ({ id: r.id, tiers: r.tiers as Tier[] })),
  ecosystems: ecosystemsJson.map((e) => e.id),
  characters: charactersJson.map((c) => c.id),
};
const ECO = new Map(REFS.species.map((s) => [s.id, s.ecosystem]));
const ecosystemOf = (id: string) => ECO.get(id);

let clock = 1_800_000_000_000;
function dive(over: Partial<DiveSummaryLite> = {}): DiveSummaryLite {
  clock += 600_000;
  return { region: 'mien_trung', tier: 1, photos: [], newSpecies: [], trash: 0, coralHits: 0, seconds: 120, startedAt: clock, night: false, reason: 'surface', ...over };
}
const photo = (speciesId: string, stars = 2, isNew = false) => ({ speciesId, stars, isNew });

const line = (speaker = 'ts_lam') => ({ speaker, text: { vi: 'Xin chào', en: 'Hello' } });
function chapter(id: string, requires: string | null, order: number, goals: StoryChapter['steps'][number]['goal'][]): StoryChapter {
  return {
    id,
    order,
    character: 'ts_lam',
    requires,
    title: { vi: `Chương ${id}` },
    summary: { vi: 'Tóm tắt' },
    steps: goals.map((goal, i) => ({ id: `b${i}`, title: { vi: `Bước ${i}` }, task: { vi: 'Làm' }, dialog: [line()], goal })),
    reward: { green: 40, title: { vi: 'Danh hiệu', en: 'Title' } },
    reviewed: false,
    scienceStatus: 'CAN_XAC_MINH',
    sources: [],
  };
}

const A = chapter('a', null, 1, [
  { kind: 'photo_ecosystem', ecosystem: 'ran_san_ho', region: 'mien_trung', tier: 1, count: 2 },
  { kind: 'photo_list', species: ['sao_bien_gai', 'trai_tai_tuong'] },
  { kind: 'trash', count: 5, region: 'mien_trung' },
]);
const B = chapter('b', 'a', 2, [{ kind: 'dives', count: 1 }]);
const CHS = [B, A];
const empty = (): StoryState => ({ chapters: {}, active: null });

describe('story – dữ liệu thật của chủ đề bien-viet', () => {
  it('nhân vật hợp lệ và đều hư cấu', () => {
    expect(validateCharacters(charactersJson)).toEqual([]);
  });
  it('mọi chương hợp lệ (loài/vùng/tầng/hệ sinh thái có thật, chơi được với bản đồ hiện có)', () => {
    expect(REAL_CHAPTERS.length).toBeGreaterThanOrEqual(1);
    expect(validateChapters(REAL_CHAPTERS, REFS)).toEqual([]);
    expect(usableChapters(REAL_CHAPTERS, REFS).chapters.map((c) => c.id)).toEqual(REAL_CHAPTERS.map((c) => c.id));
  });
  it('chương 1: điều tra tẩy trắng san hô, mở sẵn, 4–6 bước, có bước lặn không chạm san hô và nhặt rác, chưa duyệt', () => {
    const ch1 = REAL_CHAPTERS[0];
    expect(ch1.requires).toBeNull();
    expect(ch1.steps.length).toBeGreaterThanOrEqual(4);
    expect(ch1.steps.length).toBeLessThanOrEqual(6);
    expect(ch1.steps.map((s) => s.goal.kind)).toEqual(expect.arrayContaining(['no_coral_dive', 'trash']));
    expect(ch1.reviewed).toBe(false);
    expect(ch1.scienceStatus).toBe('CAN_XAC_MINH');
    expect(JSON.stringify(ch1)).toContain('tẩy trắng');
    // chơi được ngay từ đầu: chỉ dùng vùng mở sẵn (miền Trung), không cần tầng 3
    for (const s of ch1.steps) {
      expect(s.goal.region).toBe('mien_trung');
      expect(s.goal.tier ?? 1).toBeLessThan(3);
    }
    // câu khoa học chưa có nguồn trong repo được đánh dấu từng câu
    const flagged = ch1.steps.flatMap((s) => [...s.dialog, ...(s.doneDialog ?? [])]).filter((l) => l.status === 'CAN_XAC_MINH');
    expect(flagged.length).toBeGreaterThanOrEqual(3);
  });
  it('mọi chữ nội dung có cả tiếng Việt và tiếng Anh', () => {
    const texts: unknown[] = [];
    for (const c of REAL_CHAPTERS) {
      texts.push(c.title, c.summary, c.reward.title, c.reward.unlockText ?? c.title);
      for (const s of c.steps) texts.push(s.title, s.task, ...[...s.dialog, ...(s.doneDialog ?? [])].map((l) => l.text));
    }
    for (const x of charactersJson) texts.push(x.name, x.role);
    for (const tx of texts) expect(tx).toEqual({ vi: expect.stringMatching(/\S/), en: expect.stringMatching(/\S/) });
  });
  it('chuỗi mở khóa: chương 2 cần chương 1', () => {
    expect(REAL_CHAPTERS[1]?.requires).toBe(REAL_CHAPTERS[0].id);
    expect(nextChapters(REAL_CHAPTERS, REAL_CHAPTERS[0].id).map((c) => c.id)).toEqual([REAL_CHAPTERS[1].id]);
  });
  it('id chương hợp với khóa lưu của save.ts (migrate giữ nguyên tiến độ)', () => {
    let st = startChapter(empty(), REAL_CHAPTERS, REAL_CHAPTERS[0].id, 1);
    st = applyStoryDive(st, REAL_CHAPTERS, dive({ photos: [photo('ca_khoang_co')] }), { ecosystemOf }).state;
    expect(migrateStory(JSON.parse(JSON.stringify(st)))).toEqual(st);
  });
});

describe('story – kiểm tra lược đồ', () => {
  it('bắt lỗi loài/vùng/tầng/hệ sinh thái không có, nhân vật lạ, requires sai, vòng lặp', () => {
    const bad = chapter('x', 'khong_co', 1, [
      { kind: 'photo_list', species: ['khong_co_loai'] },
      { kind: 'photo_list', species: ['ca_buom_chi'], region: 'mien_trung' },
      { kind: 'dives', count: 1, region: 'mien_trung', tier: 3 },
      { kind: 'photo_ecosystem', ecosystem: 'bien_sau', region: 'mien_trung', count: 1 },
      { kind: 'photo_ecosystem', ecosystem: 'khong_co', count: 1 },
    ]);
    bad.steps[0].dialog = [line('nguoi_la')];
    const errs = validateChapters([bad], REFS).join('\n');
    expect(errs).toContain('khong_co_loai');
    expect(errs).toContain('"ca_buom_chi" không sống');
    expect(errs).toContain('không có tầng 3');
    expect(errs).toContain('không đủ 1');
    expect(errs).toContain('không có hệ sinh thái');
    expect(errs).toContain('nguoi_la');
    expect(errs).toContain('không có chương "khong_co"');
    const loop = [chapter('p', 'q', 1, [{ kind: 'trash', count: 1 }]), chapter('q', 'p', 2, [{ kind: 'trash', count: 1 }])];
    expect(validateChapters(loop, REFS).join('\n')).toContain('vòng lặp');
    expect(usableChapters(loop, REFS).chapters).toEqual([]);
  });
  it('bắt lỗi id/order trùng, thiếu tiếng Việt, phần thưởng sai; usableChapters bỏ chương hỏng và chương phụ thuộc', () => {
    const c1 = chapter('a', null, 1, [{ kind: 'trash', count: 1 }]);
    const c2 = { ...chapter('a', null, 1, [{ kind: 'trash', count: 1 }]), title: { vi: ' ' } };
    const c3 = { ...chapter('Sai ID', null, 3, [{ kind: 'trash', count: 0 }]), reward: { green: -1, title: { vi: 'x' } } };
    const errs = validateChapters([c1, c2, c3], REFS).join('\n');
    expect(errs).toContain('trùng id');
    expect(errs).toContain('trùng order');
    expect(errs).toContain('.title.vi: rỗng');
    expect(errs).toContain('id phải gồm');
    expect(errs).toContain('count: phải là số nguyên');
    expect(errs).toContain('reward.green');
    const brokenParent = { ...chapter('cha', null, 1, [{ kind: 'trash', count: 1 }]), character: 'khong_co' };
    const child = chapter('con', 'cha', 2, [{ kind: 'trash', count: 1 }]);
    const ok = chapter('le', null, 3, [{ kind: 'trash', count: 1 }]);
    expect(usableChapters([brokenParent, child, ok], REFS).chapters.map((c) => c.id)).toEqual(['le']);
  });
  it('nhân vật phải hư cấu, có tên và avatar', () => {
    expect(validateCharacters([{ id: 'x', avatar: '🙂', name: { vi: 'X' }, role: { vi: 'Y' }, fictional: false }]).join()).toContain('hư cấu');
    expect(validateCharacters([])).not.toEqual([]);
  });
});

describe('story – chấm mục tiêu', () => {
  it('localText: thiếu tiếng Anh → tiếng Việt', () => {
    expect(localText({ vi: 'Chào', en: 'Hi' }, 'en')).toBe('Hi');
    expect(localText({ vi: 'Chào' }, 'en')).toBe('Chào');
    expect(localText({ vi: 'Chào', en: '  ' }, 'en')).toBe('Chào');
    expect(localText({ vi: 'Chào', en: 'Hi' }, 'vi')).toBe('Chào');
    expect(localText(undefined, 'vi')).toBe('');
  });
  it('goalNeed: photo_list mặc định cần đủ danh sách, count bị kẹp', () => {
    expect(goalNeed({ kind: 'photo_list', species: ['a', 'b', 'c'] })).toBe(3);
    expect(goalNeed({ kind: 'photo_list', species: ['a', 'b', 'c'], count: 2 })).toBe(2);
    expect(goalNeed({ kind: 'photo_list', species: ['a'], count: 9 })).toBe(1);
    expect(goalNeed({ kind: 'trash', count: 0 })).toBe(1);
  });
  it('lọc vùng/tầng cho mọi loại mục tiêu', () => {
    expect(stepContribution({ kind: 'trash', count: 5, region: 'mien_trung' }, dive({ trash: 3 })).add).toBe(3);
    expect(stepContribution({ kind: 'trash', count: 5, region: 'mien_trung' }, dive({ trash: 3, region: 'bac_bo' })).add).toBe(0);
    expect(stepContribution({ kind: 'no_coral_dive', count: 1, region: 'mien_trung' }, dive({ coralHits: 0 })).add).toBe(1);
    expect(stepContribution({ kind: 'no_coral_dive', count: 1 }, dive({ coralHits: 2 })).add).toBe(0);
    expect(stepContribution({ kind: 'no_coral_dive', count: 1 }, dive({ seconds: 5 })).add).toBe(0); // lượt quá ngắn (MIN_DIVE_SECONDS)
    expect(stepContribution({ kind: 'photo_stars', count: 3, minStars: 2, tier: 2 }, dive({ photos: [photo('x', 3)] })).add).toBe(0);
  });
  it('chụp loài: không đếm trùng, ảnh 0 sao không tính, hệ sinh thái, danh sách, minStars', () => {
    const d = dive({ photos: [photo('ca_khoang_co'), photo('ca_khoang_co', 3), photo('sao_bien_gai', 0), photo('muc_ong'), { speciesId: null, stars: 1, isNew: false }] });
    expect(stepContribution({ kind: 'photo_species', count: 9 }, d)).toEqual({ add: 2, ids: ['ca_khoang_co', 'muc_ong'] });
    expect(stepContribution({ kind: 'photo_species', count: 9 }, d, ['ca_khoang_co']).ids).toEqual(['muc_ong']);
    expect(stepContribution({ kind: 'photo_ecosystem', ecosystem: 'ran_san_ho', count: 3 }, d, [], ecosystemOf).ids).toEqual(['ca_khoang_co']);
    expect(stepContribution({ kind: 'photo_list', species: ['sao_bien_gai', 'ca_khoang_co'] }, d).ids).toEqual(['ca_khoang_co']);
    expect(stepContribution({ kind: 'photo_list', species: ['ca_khoang_co'], minStars: 3 }, dive({ photos: [photo('ca_khoang_co', 2)] })).add).toBe(0);
    const fresh = dive({ photos: [photo('a', 1, true), photo('b', 1, false)], newSpecies: ['c'] });
    expect(stepContribution({ kind: 'photo_species', count: 5, newOnly: true }, fresh).ids.sort()).toEqual(['a', 'c']);
  });
  it('applyGoal: cùng lượt lặn gọi lại không cộng thêm, kẹp ở mức cần', () => {
    const g = { kind: 'trash' as const, count: 5 };
    const d = dive({ trash: 3 });
    const r1 = applyGoal(g, 0, [], d);
    expect(r1).toMatchObject({ progress: 3, changed: true, done: false });
    const r2 = applyGoal(g, r1.progress, r1.counted, d);
    expect(r2).toMatchObject({ progress: 3, changed: false });
    const r3 = applyGoal(g, r1.progress, r1.counted, dive({ trash: 9 }));
    expect(r3).toMatchObject({ progress: 5, done: true });
    expect(r3.counted.filter((x) => x.startsWith('#'))).toHaveLength(1); // chỉ giữ dấu của lượt gần nhất
  });
  it('goalTarget: gợi ý vùng/tầng từ mục tiêu hoặc từ loài còn thiếu', () => {
    expect(goalTarget({ kind: 'trash', count: 5, region: 'mien_trung' }, [], REFS.species)).toEqual({ region: 'mien_trung', tier: 1 });
    expect(goalTarget({ kind: 'photo_list', species: ['ca_vet_dau_gu'] }, [], REFS.species)).toEqual({ region: 'mien_trung', tier: 2 });
    expect(goalTarget({ kind: 'photo_list', species: ['ca_vet_dau_gu', 'ca_buom_chi'] }, ['ca_vet_dau_gu'], REFS.species)).toEqual({ region: 'khoi_xa', tier: 1 });
    expect(goalTarget({ kind: 'photo_list', species: ['ca_vet_dau_gu', 'ca_buom_chi'] }, [], REFS.species)).toBeNull();
    expect(goalTarget({ kind: 'photo_ecosystem', ecosystem: 'bien_sau', count: 2 }, [], REFS.species)).toEqual({ region: 'khoi_xa', tier: 3 });
    expect(goalTarget({ kind: 'dives', count: 1 }, [], REFS.species)).toBeNull();
  });
});

describe('story – tiến độ chương', () => {
  it('chương khóa cho tới khi chương yêu cầu xong; startChapter không mở chương khóa', () => {
    const st = empty();
    expect(chapterStatus(CHS, st, 'a')).toBe('available');
    expect(chapterStatus(CHS, st, 'b')).toBe('locked');
    expect(chapterUnlocked(CHS, st, 'b')).toBe(false);
    expect(startChapter(st, CHS, 'b', 1)).toBe(st);
    expect(startChapter(st, CHS, 'khong_co', 1)).toBe(st);
    const s1 = startChapter(st, CHS, 'a', 1);
    expect(s1.active).toBe('a');
    expect(s1.chapters.a).toEqual({ step: 0, progress: 0, counted: [], startedAt: 1, doneAt: null, claimed: false });
    expect(chapterStatus(CHS, s1, 'a')).toBe('active');
    expect(st.chapters).toEqual({}); // không sửa đầu vào
    // bắt đầu lại chương đang làm không xóa tiến độ
    const s2 = { ...s1, chapters: { a: { ...s1.chapters.a, progress: 1 } }, active: null };
    expect(startChapter(s2, CHS, 'a', 99).chapters.a.progress).toBe(1);
    expect(startChapter(s2, CHS, 'a', 99).active).toBe('a');
  });

  it('chương chưa bắt đầu không nhận tiến độ', () => {
    const st = empty();
    const r = applyStoryDive(st, CHS, dive({ photos: [photo('ca_khoang_co')] }), { ecosystemOf });
    expect(r.state).toBe(st);
    expect(r.progressed).toEqual([]);
  });

  it('đi hết chương: không đếm trùng loài, mỗi lượt xong tối đa một bước, idempotent, nhận thưởng một lần', () => {
    let st = startChapter(empty(), CHS, 'a', 1);
    // bước 0: 2 loài rạn san hô miền Trung tầng 1 – cùng loài 2 lượt chỉ tính 1
    const d1 = dive({ photos: [photo('ca_khoang_co')] });
    let r = applyStoryDive(st, CHS, d1, { ecosystemOf });
    expect(r.progressed).toEqual([{ chapter: 'a', step: 'b0', have: 1, need: 2 }]);
    st = r.state;
    expect(applyStoryDive(st, CHS, d1, { ecosystemOf }).state).toBe(st); // cùng lượt → không đổi
    st = applyStoryDive(st, CHS, dive({ photos: [photo('ca_khoang_co', 3)] }), { ecosystemOf }).state;
    expect(st.chapters.a.progress).toBe(1);
    // lượt ở vùng khác không tính
    st = applyStoryDive(st, CHS, dive({ region: 'bac_bo', photos: [photo('bao_ngu_chin_lo')] }), { ecosystemOf }).state;
    expect(st.chapters.a.progress).toBe(1);
    // xong bước 0 trong lượt có cả sao biển gai + trai tai tượng: bước 1 KHÔNG được tính luôn
    const d2 = dive({ photos: [photo('sao_bien_gai'), photo('trai_tai_tuong')] });
    r = applyStoryDive(st, CHS, d2, { ecosystemOf });
    expect(r.stepsDone).toEqual([{ chapter: 'a', step: 'b0' }]);
    st = r.state;
    expect(st.chapters.a).toMatchObject({ step: 1, progress: 0 });
    expect(currentStep(A, st.chapters.a)?.id).toBe('b1');
    expect(applyStoryDive(st, CHS, d2, { ecosystemOf }).state).toBe(st);
    // bước 1: danh sách 2 loài, qua 2 lượt
    st = applyStoryDive(st, CHS, dive({ photos: [photo('sao_bien_gai')] })).state;
    expect(st.chapters.a.counted).toContain('sao_bien_gai');
    r = applyStoryDive(st, CHS, dive({ photos: [photo('trai_tai_tuong'), photo('sao_bien_gai')] }));
    expect(r.stepsDone).toEqual([{ chapter: 'a', step: 'b1' }]);
    st = r.state;
    expect(st.chapters.a.counted.every((x) => x.startsWith('#'))).toBe(true); // đổi bước → xóa id đã tính
    // chưa xong thì chưa nhận thưởng được
    expect(claimChapter(st, CHS, 'a').reward).toBeNull();
    // bước 2 (cuối): rác ở miền Trung
    r = applyStoryDive(st, CHS, dive({ trash: 7 }), { now: 4242 });
    expect(r.chaptersDone).toEqual(['a']);
    st = r.state;
    expect(st.chapters.a).toMatchObject({ step: 3, doneAt: 4242, claimed: false });
    expect(chapterStatus(CHS, st, 'a')).toBe('done');
    expect(currentStep(A, st.chapters.a)).toBeNull();
    // chương đã xong không đổi
    expect(applyStoryDive(st, CHS, dive({ trash: 9 })).state).toBe(st);
    // mở chương sau
    expect(chapterStatus(CHS, st, 'b')).toBe('available');
    // nhận thưởng một lần
    const c1 = claimChapter(st, CHS, 'a');
    expect(c1.reward?.green).toBe(40);
    expect(chapterStatus(CHS, c1.state, 'a')).toBe('claimed');
    expect(claimChapter(c1.state, CHS, 'a').reward).toBeNull();
    expect(earnedTitles(CHS, c1.state)).toEqual([{ chapter: 'a', icon: undefined, title: { vi: 'Danh hiệu', en: 'Title' } }]);
    expect(st.chapters.a.claimed).toBe(false); // không sửa đầu vào
  });

  it('nhiều chương đang làm cùng nhận tiến độ; chương bị xóa khỏi JSON / bị bớt bước không làm hỏng', () => {
    const X = chapter('x', null, 1, [{ kind: 'trash', count: 2 }]);
    const Y = chapter('y', null, 2, [{ kind: 'trash', count: 5 }]);
    let st = startChapter(startChapter(empty(), [X, Y], 'x', 1), [X, Y], 'y', 1);
    st = { ...st, chapters: { ...st.chapters, ghost: { step: 0, progress: 0, counted: [], startedAt: 1, doneAt: null, claimed: false } } };
    const r = applyStoryDive(st, [X, Y], dive({ trash: 3 }));
    expect(r.chaptersDone).toEqual(['x']);
    expect(r.progressed).toEqual([{ chapter: 'y', step: 'b0', have: 3, need: 5 }]);
    expect(r.state.chapters.ghost).toEqual(st.chapters.ghost);
    // file bị bớt bước: step vượt số bước → coi như xong
    const shrunk: StoryState = { chapters: { x: { step: 4, progress: 0, counted: [], startedAt: 1, doneAt: null, claimed: false } }, active: 'x' };
    expect(chapterStatus([X], shrunk, 'x')).toBe('done');
    expect(claimChapter(shrunk, [X], 'x').reward?.green).toBe(40);
  });
});
