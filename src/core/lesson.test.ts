import { describe, expect, it } from 'vitest';
import species from '../data/species.json';
import { hasKey } from './i18n';
import {
  LESSON_MINUTES_DEFAULT,
  LESSON_TASKS,
  buildLessonUrl,
  buildModeUrl,
  clampMinutes,
  emptyTally,
  findLessonTask,
  formatClock,
  goalProgress,
  lessonError,
  lessonSpecies,
  makeProjectorQuestions,
  parseAppMode,
  remainingSeconds,
  reviveTally,
  sanitizeClassCode,
  sanitizeTaskId,
  taskDescKey,
  type LessonTally,
  type QuizSpecies,
} from './lesson';
import type { LessonParams, LessonTask } from './types';

const IDS = ['mien_trung_3_loai', 'mien_trung_nhat_rac', 'mien_trung_anh_dep', 'bac_bo_3_loai', 'mien_nam_co_bien', 'khoi_xa_ran_vong'];
const BASE = 'https://hotankhoi.github.io/lan-sau-bien-viet/';

const lesson = (search: string) => {
  const m = parseAppMode(search);
  expect(m.mode).toBe('lesson');
  return m as LessonParams;
};

describe('lesson-tasks.json', () => {
  it('giữ nguyên 6 id đã chốt', () => {
    expect(LESSON_TASKS.map((t) => t.id)).toEqual(IDS);
  });
  it('mỗi nhiệm vụ có tiêu đề + mô tả + mục tiêu trong i18n', () => {
    for (const t of LESSON_TASKS) {
      expect(hasKey(t.titleKey), t.titleKey).toBe(true);
      expect(hasKey(taskDescKey(t)), taskDescKey(t)).toBe(true);
      expect(hasKey(`lesson.goal.${t.goal.kind}`)).toBe(true);
    }
  });
  it('mục tiêu làm được: đủ loài ở đúng vùng/tầng, số phút trong [5, 45]', () => {
    for (const t of LESSON_TASKS) {
      expect(t.minutes).toBeGreaterThanOrEqual(5);
      expect(t.minutes).toBeLessThanOrEqual(45);
      const pool = (species as { region: string; tier: number }[]).filter((s) => s.region === t.region && s.tier === t.tier);
      expect(pool.length, t.id).toBeGreaterThan(0);
      if (t.goal.kind === 'photo_species' || t.goal.kind === 'photo_stars') expect(t.goal.count, t.id).toBeLessThanOrEqual(pool.length);
    }
  });
});

describe('sanitizeClassCode', () => {
  it('viết hoa, chỉ A–Z 0–9 và gạch', () => {
    expect(sanitizeClassCode('10a1')).toBe('10A1');
    expect(sanitizeClassCode('  k12-toan ')).toBe('K12-TOAN');
    expect(sanitizeClassCode('10A1<script>')).toBe('10A1SCRIPT');
    expect(sanitizeClassCode('a&b=c?d#e/f')).toBe('ABCDEF');
  });
  it('bỏ dấu tiếng Việt, khoảng trắng → gạch', () => {
    expect(sanitizeClassCode('Lớp 10A1')).toBe('LOP-10A1');
    expect(sanitizeClassCode('Đội 2')).toBe('DOI-2');
    expect(sanitizeClassCode('10__A   1')).toBe('10-A-1');
    expect(sanitizeClassCode('--10A1--')).toBe('10A1');
  });
  it('tối đa 12 ký tự, không để gạch ở cuối sau khi cắt', () => {
    expect(sanitizeClassCode('ABCDEFGHIJKLMNOP')).toBe('ABCDEFGHIJKL');
    expect(sanitizeClassCode('ABCDEFGHIJK-LMN')).toBe('ABCDEFGHIJK');
    expect(sanitizeClassCode('ABCDEFGHIJK-LMN').length).toBeLessThanOrEqual(12);
  });
  it('rỗng / emoji / không phải chuỗi → rỗng', () => {
    expect(sanitizeClassCode('')).toBe('');
    expect(sanitizeClassCode('🐠🐠')).toBe('');
    expect(sanitizeClassCode(undefined as unknown as string)).toBe('');
  });
});

describe('sanitizeTaskId + clampMinutes', () => {
  it('id nhiệm vụ: chữ thường, số, gạch dưới', () => {
    expect(sanitizeTaskId(' Mien_Trung_3_Loai ')).toBe('mien_trung_3_loai');
    expect(sanitizeTaskId('../../etc')).toBe('etc');
    expect(sanitizeTaskId('x'.repeat(80)).length).toBe(40);
  });
  it('số phút kẹp [5, 45], làm tròn, sai → mặc định', () => {
    expect(clampMinutes('15')).toBe(15);
    expect(clampMinutes('1')).toBe(5);
    expect(clampMinutes('0')).toBe(5);
    expect(clampMinutes('-20')).toBe(5);
    expect(clampMinutes('100')).toBe(45);
    expect(clampMinutes('15.6')).toBe(16);
    expect(clampMinutes('abc')).toBe(LESSON_MINUTES_DEFAULT);
    expect(clampMinutes('15abc')).toBe(LESSON_MINUTES_DEFAULT);
    expect(clampMinutes('')).toBe(LESSON_MINUTES_DEFAULT);
    expect(clampMinutes(null, 10)).toBe(10);
    expect(clampMinutes('Infinity')).toBe(LESSON_MINUTES_DEFAULT);
    expect(clampMinutes(Number.NaN, 99)).toBe(45);
  });
});

describe('parseAppMode', () => {
  it('link tiết học đầy đủ', () => {
    expect(parseAppMode('?mode=lesson&class=10A1&task=mien_trung_3_loai&minutes=15')).toEqual({
      mode: 'lesson',
      classCode: '10A1',
      taskId: 'mien_trung_3_loai',
      minutes: 15,
    });
  });
  it('không có dấu ? và thứ tự tham số khác vẫn đọc được', () => {
    expect(lesson('task=bac_bo_3_loai&minutes=20&mode=lesson').taskId).toBe('bac_bo_3_loai');
  });
  it('thiếu minutes → số phút gợi ý của nhiệm vụ; nhiệm vụ lạ → 15', () => {
    expect(lesson('?mode=lesson&task=mien_trung_nhat_rac').minutes).toBe(10);
    expect(lesson('?mode=lesson&task=khong_co').minutes).toBe(15);
  });
  it('minutes ngoài khoảng / sai được kẹp', () => {
    expect(lesson('?mode=lesson&task=mien_trung_3_loai&minutes=1').minutes).toBe(5);
    expect(lesson('?mode=lesson&task=mien_trung_3_loai&minutes=999').minutes).toBe(45);
    expect(lesson('?mode=lesson&task=mien_trung_3_loai&minutes=mười').minutes).toBe(15);
    expect(lesson('?mode=lesson&task=mien_trung_nhat_rac&minutes=').minutes).toBe(10);
  });
  it('mã lớp được làm sạch, thiếu → rỗng', () => {
    expect(lesson('?mode=lesson&task=mien_trung_3_loai&class=l%E1%BB%9Bp%2010a1').classCode).toBe('LOP-10A1');
    expect(lesson('?mode=lesson&task=mien_trung_3_loai&class=%3Cb%3E1%3C%2Fb%3E').classCode).toBe('B1B');
    expect(lesson('?mode=lesson&task=mien_trung_3_loai').classCode).toBe('');
  });
  it('task thiếu / lạ / ký tự lạ vẫn trả về lesson để giao diện báo lỗi', () => {
    const a = lesson('?mode=lesson');
    expect(a.taskId).toBe('');
    expect(lessonError(a)).toBe('no_task');
    const b = lesson('?mode=lesson&task=<script>alert(1)</script>');
    expect(b.taskId).toBe('scriptalert1script');
    expect(lessonError(b)).toBe('unknown_task');
    expect(lessonError(lesson('?mode=lesson&task=MIEN_TRUNG_3_LOAI'))).toBeNull();
  });
  it('mode viết hoa / có khoảng trắng', () => {
    expect(parseAppMode('?mode=LESSON&task=bac_bo_3_loai').mode).toBe('lesson');
    expect(parseAppMode('?mode=%20Projector%20').mode).toBe('projector');
  });
  it('các chế độ khác', () => {
    expect(parseAppMode('?mode=projector')).toEqual({ mode: 'projector' });
    expect(parseAppMode('?mode=pretest')).toEqual({ mode: 'pretest' });
    expect(parseAppMode('?mode=posttest')).toEqual({ mode: 'posttest' });
    expect(parseAppMode('')).toEqual({ mode: 'normal' });
    expect(parseAppMode('?test=1')).toEqual({ mode: 'normal' });
    expect(parseAppMode('?mode=hack')).toEqual({ mode: 'normal' });
    expect(parseAppMode('?mode=')).toEqual({ mode: 'normal' });
  });
  it('nhận danh sách nhiệm vụ riêng', () => {
    const tasks: LessonTask[] = [{ id: 'thu', region: 'bac_bo', tier: 1, titleKey: 'x', goal: { kind: 'trash', count: 1 }, minutes: 30 }];
    expect(lesson('?mode=lesson&task=thu').minutes).toBe(15);
    const m = parseAppMode('?mode=lesson&task=thu', tasks) as LessonParams;
    expect(m.minutes).toBe(30);
    expect(lessonError(m, tasks)).toBeNull();
    expect(findLessonTask('thu', tasks)?.region).toBe('bac_bo');
  });
});

describe('buildLessonUrl', () => {
  it('tạo link đúng thứ tự, mã hóa đúng', () => {
    expect(buildLessonUrl(BASE, { classCode: '10A1', taskId: 'mien_trung_3_loai', minutes: 15 })).toBe(`${BASE}?mode=lesson&class=10A1&task=mien_trung_3_loai&minutes=15`);
  });
  it('làm sạch tham số, bỏ class khi rỗng', () => {
    expect(buildLessonUrl(BASE, { classCode: 'lớp 10a1&x=1', taskId: 'Bac_Bo_3_Loai', minutes: 2 })).toBe(`${BASE}?mode=lesson&class=LOP-10A1X1&task=bac_bo_3_loai&minutes=5`);
    expect(buildLessonUrl(BASE, { classCode: '', taskId: 'mien_nam_co_bien', minutes: 50 })).toBe(`${BASE}?mode=lesson&task=mien_nam_co_bien&minutes=45`);
  });
  it('giữ tham số khác + #hash, thay tham số tiết học cũ', () => {
    expect(buildLessonUrl('/lan-sau-bien-viet/?lang=vi&mode=projector#x', { classCode: '10A1', taskId: 'bac_bo_3_loai', minutes: 15 })).toBe(
      '/lan-sau-bien-viet/?mode=lesson&class=10A1&task=bac_bo_3_loai&minutes=15&lang=vi#x',
    );
  });
  it('đọc lại đúng (khứ hồi)', () => {
    for (const t of LESSON_TASKS) {
      const url = buildLessonUrl(BASE, { classCode: 'K12-SINH', taskId: t.id, minutes: 20 });
      const m = parseAppMode(new URL(url).search);
      expect(m).toEqual({ mode: 'lesson', classCode: 'K12-SINH', taskId: t.id, minutes: 20 });
      expect(lessonError(m as LessonParams)).toBeNull();
    }
  });
  it('link chế độ khác', () => {
    expect(buildModeUrl(BASE, 'projector')).toBe(`${BASE}?mode=projector`);
    expect(buildModeUrl(`${BASE}?mode=lesson&task=x&class=Y&minutes=5&test=1`, null)).toBe(`${BASE}?test=1`);
    expect(buildModeUrl(`${BASE}?mode=lesson&task=x`, null)).toBe(BASE);
  });
});

describe('đồng hồ', () => {
  const start = 1_700_000_000_000;
  it('remainingSeconds: đầy đủ lúc bắt đầu, giảm dần, không âm', () => {
    expect(remainingSeconds(start, 15, start)).toBe(900);
    expect(remainingSeconds(start, 15, start + 1)).toBe(900);
    expect(remainingSeconds(start, 15, start + 1000)).toBe(899);
    expect(remainingSeconds(start, 15, start + 899_001)).toBe(1);
    expect(remainingSeconds(start, 15, start + 900_000)).toBe(0);
    expect(remainingSeconds(start, 15, start + 3_600_000)).toBe(0);
  });
  it('remainingSeconds: đồng hồ lùi / số lạ', () => {
    expect(remainingSeconds(start, 5, start - 60_000)).toBe(300);
    expect(remainingSeconds(Number.NaN, 5, start)).toBe(300);
    expect(remainingSeconds(start, -3, start)).toBe(0);
  });
  it('formatClock', () => {
    expect(formatClock(900)).toBe('15:00');
    expect(formatClock(125)).toBe('02:05');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(-4)).toBe('00:00');
    expect(formatClock(59.9)).toBe('00:59');
    expect(formatClock(2700)).toBe('45:00');
  });
});

describe('tiến độ nhiệm vụ', () => {
  const tally = (over: Partial<LessonTally> = {}): LessonTally => ({ ...emptyTally(), ...over });
  const ph = (speciesId: string, stars: number, isNew = false) => ({ speciesId, stars, isNew, region: 'mien_trung' as const, tier: 1 as const });

  it('photo_species: đếm loài khác nhau', () => {
    const t = tally({ photos: [ph('a', 1), ph('a', 3), ph('b', 2)] });
    expect(goalProgress({ kind: 'photo_species', count: 3 }, t)).toEqual({ value: 2, target: 3, done: false });
    t.photos.push(ph('c', 1));
    expect(goalProgress({ kind: 'photo_species', count: 3 }, t)).toEqual({ value: 3, target: 3, done: true });
  });
  it('photo_species: lọc vùng/tầng/loài mới', () => {
    const t = tally({ photos: [ph('a', 1, true), { ...ph('b', 1), tier: 2 }, { ...ph('c', 1), region: 'bac_bo' }] });
    expect(goalProgress({ kind: 'photo_species', count: 5, tier: 1 }, t).value).toBe(2);
    expect(goalProgress({ kind: 'photo_species', count: 5, region: 'mien_trung' }, t).value).toBe(2);
    expect(goalProgress({ kind: 'photo_species', count: 5, newOnly: true }, t).value).toBe(1);
  });
  it('photo_stars: loài khác nhau đạt đủ sao', () => {
    const t = tally({ photos: [ph('a', 2), ph('a', 3), ph('b', 1), ph('c', 2)] });
    expect(goalProgress({ kind: 'photo_stars', count: 2, minStars: 2 }, t)).toEqual({ value: 2, target: 2, done: true });
    expect(goalProgress({ kind: 'photo_stars', count: 2, minStars: 3 }, t)).toEqual({ value: 1, target: 2, done: false });
  });
  it('rác, lượt lặn, không chạm san hô, lặn đêm; value không vượt target', () => {
    const t = tally({ trash: 7, dives: 2, coralFreeDives: 1, nightDives: 0 });
    expect(goalProgress({ kind: 'trash', count: 5 }, t)).toEqual({ value: 5, target: 5, done: true });
    expect(goalProgress({ kind: 'dives', count: 3 }, t).value).toBe(2);
    expect(goalProgress({ kind: 'no_coral_dive', count: 1 }, t).done).toBe(true);
    expect(goalProgress({ kind: 'night_dive', count: 1 }, t).done).toBe(false);
  });
  it('lessonSpecies + reviveTally', () => {
    const t = tally({ photos: [ph('b', 1), ph('a', 2), ph('b', 3)], trash: 2 });
    expect(lessonSpecies(t)).toEqual(['b', 'a']);
    expect(reviveTally(JSON.parse(JSON.stringify(t)))).toEqual(t);
    expect(reviveTally(null)).toEqual(emptyTally());
    const bad = reviveTally({ trash: -3, dives: 'x', photos: [null, { speciesId: '' }, { speciesId: 'z', stars: 9, tier: 7 }] });
    expect(bad.trash).toBe(0);
    expect(bad.dives).toBe(0);
    expect(bad.photos).toEqual([{ speciesId: 'z', stars: 3, isNew: false, region: undefined, tier: undefined }]);
  });
});

describe('câu hỏi chiếu chung', () => {
  const pool: QuizSpecies[] = (species as QuizSpecies[]).map((s) => ({ id: s.id, nameVi: s.nameVi, region: s.region, funFact: s.funFact }));
  const make = (region: QuizSpecies['region'] | 'all', count: number, seed: number) => makeProjectorQuestions(pool, { region, count, seed, stem: 'Đây là loài gì?' });

  it('cùng seed → cùng bộ câu; khác seed → khác', () => {
    expect(make('all', 10, 42)).toEqual(make('all', 10, 42));
    expect(make('all', 10, 42).map((q) => q.speciesId)).not.toEqual(make('all', 10, 43).map((q) => q.speciesId));
  });
  it('4 lựa chọn khác nhau, đáp án đúng là tên loài, giải thích = funFact, chưa duyệt', () => {
    for (const q of make('all', 46, 7)) {
      const sp = pool.find((s) => s.id === q.speciesId)!;
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options[q.answer]).toBe(sp.nameVi);
      expect(q.explanation).toBe(sp.funFact);
      expect(q.reviewed).toBe(false);
      expect(q.stem).toBe('Đây là loài gì?');
    }
  });
  it('đáp án nhiễu cùng vùng khi vùng đủ loài', () => {
    for (const region of ['bac_bo', 'mien_trung', 'mien_nam', 'khoi_xa'] as const) {
      const names = new Set(pool.filter((s) => s.region === region).map((s) => s.nameVi));
      const qs = make(region, 5, 3);
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        expect(pool.find((s) => s.id === q.speciesId)!.region).toBe(region);
        for (const o of q.options) expect(names.has(o)).toBe(true);
      }
    }
  });
  it('vùng ít loài → lấy thêm đáp án nhiễu từ vùng khác; số câu không vượt số loài', () => {
    const tiny = pool.filter((s) => s.region !== 'bac_bo').concat(pool.filter((s) => s.region === 'bac_bo').slice(0, 2));
    const qs = makeProjectorQuestions(tiny, { region: 'bac_bo', count: 10, seed: 1, stem: '?' });
    expect(qs).toHaveLength(2);
    for (const q of qs) expect(new Set(q.options).size).toBe(4);
    expect(makeProjectorQuestions([], { region: 'all', count: 5, seed: 1, stem: '?' })).toEqual([]);
  });
  it('id câu không trùng', () => {
    const ids = make('all', 46, 9).map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
