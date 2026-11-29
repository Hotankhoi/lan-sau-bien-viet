import { describe, expect, it } from 'vitest';
import { CERT_MIN_SPECIES, certificateFileName, certificateProgress, viDate } from './certificate';
import { challengeMet, challengeTarget, parseChallenge } from './challenge';
import { addNewSpecies, HOMEWORK_DEFAULT_PLACE, HOMEWORK_KEEP_MS, homeworkKey, homeworkPlace, parseHomeworkStored } from './homework';
import { baseOf, stripParams } from './url';
import { foundMysteries, mysteryHints } from './mysteryHint';
import { HOMEWORK_MINUTES, type MysteryState, type RegionId, type Tier } from '../types';
import { challengeLink } from '../appMode';

describe('chứng nhận', () => {
  it('đủ CERT_MIN_SPECIES loài mới được nhận; chưa đủ → tiến độ', () => {
    expect(CERT_MIN_SPECIES).toBe(15);
    expect(certificateProgress(3)).toEqual({ eligible: false, found: 3, need: 15, left: 12 });
    expect(certificateProgress(15)).toEqual({ eligible: true, found: 15, need: 15, left: 0 });
    expect(certificateProgress(46).eligible).toBe(true);
    expect(certificateProgress(Number.NaN)).toMatchObject({ found: 0, eligible: false });
  });
  it('ngày dd/mm/yyyy; tên file không chứa biệt danh', () => {
    const ms = new Date(2026, 10, 7, 9, 30).getTime();
    expect(viDate(ms)).toBe('07/11/2026');
    expect(certificateFileName(ms)).toBe('lan-sau-chung-nhan-20261107.png');
    expect(certificateFileName(ms, 'en')).toBe('deep-dive-certificate-20261107.png');
  });
});

describe('thách đấu', () => {
  it('link chỉ có id loài + số sao', () => {
    const url = new URL(challengeLink('https://x.test/lan-sau-bien-viet/?join=K7M2QX&test=1', 'rua_xanh', 3));
    expect([...url.searchParams.keys()].sort()).toEqual(['challenge', 'stars']);
  });
  it('số sao cần đạt: theo link nhưng không quá số sao tối đa của loài', () => {
    expect(challengeTarget('3', 3)).toBe(3);
    expect(challengeTarget('3', 2)).toBe(2);
    expect(challengeTarget('abc', 3)).toBe(1);
    expect(challengeTarget(9, 3)).toBe(3);
  });
  it('đúng loài và đạt ≥ n sao mới hoàn thành', () => {
    const c = { speciesId: 'rua_xanh', stars: 2 as const };
    expect(challengeMet(c, { speciesId: 'rua_xanh', stars: 2 })).toBe(true);
    expect(challengeMet(c, { speciesId: 'rua_xanh', stars: 3 })).toBe(true);
    expect(challengeMet(c, { speciesId: 'rua_xanh', stars: 1 })).toBe(false);
    expect(challengeMet(c, { speciesId: 'ca_ngua_den', stars: 3 })).toBe(false);
    expect(challengeMet(c, { speciesId: null, stars: 3 })).toBe(false);
    expect(challengeMet(null, { speciesId: 'rua_xanh', stars: 3 })).toBe(false);
  });
  it('đọc thách đấu đã lưu', () => {
    const ok = (id: string) => id === 'rua_xanh';
    expect(parseChallenge({ speciesId: 'rua_xanh', stars: 2, startedAt: 5 }, ok)).toEqual({ speciesId: 'rua_xanh', stars: 2, startedAt: 5 });
    expect(parseChallenge({ speciesId: 'khong_co', stars: 2 }, ok)).toBeNull();
    expect(parseChallenge('rác', ok)).toBeNull();
    expect(parseChallenge({ speciesId: 'rua_xanh', stars: 7 }, ok)).toMatchObject({ stars: 3, startedAt: 0 });
  });
});

describe('bài về nhà', () => {
  const tiersOf = (r: RegionId): readonly Tier[] | undefined => ({ bac_bo: [1, 2], mien_trung: [1, 2], mien_nam: [1, 2], khoi_xa: [1, 2, 3] })[r] as Tier[] | undefined;
  it('vùng/tầng của đề; thiếu/sai → Biển miền Trung tầng 1', () => {
    expect(homeworkPlace({ region: 'khoi_xa', tier: 3 }, tiersOf)).toEqual({ region: 'khoi_xa', tier: 3 });
    expect(homeworkPlace({ region: 'bac_bo', tier: 3 }, tiersOf)).toEqual({ region: 'bac_bo', tier: 1 });
    expect(homeworkPlace({ region: 'bac_bo' }, tiersOf)).toEqual({ region: 'bac_bo', tier: 1 });
    expect(homeworkPlace({}, tiersOf)).toEqual(HOMEWORK_DEFAULT_PLACE);
    expect(homeworkPlace(undefined, tiersOf)).toEqual({ region: 'mien_trung', tier: 1 });
    expect(homeworkPlace({ region: 'sao_hoa' as RegionId, tier: 1 }, tiersOf)).toEqual({ region: 'mien_trung', tier: 1 });
  });
  it('trạng thái lưu tạm: đúng bài, chưa quá hạn, bỏ id hỏng', () => {
    const key = homeworkKey('c'.repeat(20), 'q1');
    const now = 10_000_000;
    expect(parseHomeworkStored({ key, startedAt: now - 60_000, newSpecies: ['rua_xanh', 'rua_xanh', 7, 'BAD ID'], quizPhase: false }, key, now)).toEqual({
      key,
      startedAt: now - 60_000,
      newSpecies: ['rua_xanh'],
      quizPhase: false,
    });
    expect(parseHomeworkStored({ key: 'khac', startedAt: now }, key, now)).toBeNull();
    const old = now - HOMEWORK_MINUTES * 60_000 - HOMEWORK_KEEP_MS - 1;
    expect(parseHomeworkStored({ key, startedAt: old, newSpecies: [] }, key, now)).toBeNull();
    expect(parseHomeworkStored({ key, startedAt: null, quizPhase: true }, key, now)).toMatchObject({ startedAt: null, quizPhase: false });
    expect(parseHomeworkStored(null, key, now)).toBeNull();
  });
  it('cộng loài mới không trùng', () => {
    expect(addNewSpecies(['a'], ['b', 'a', null, 'c', 'b'])).toEqual(['a', 'b', 'c']);
  });
});

describe('xóa tham số khỏi địa chỉ', () => {
  it('xóa tham số giai đoạn 2, giữ test=1 và backend=fake, giữ #hash', () => {
    expect(stripParams('/lan-sau-bien-viet/?test=1&backend=fake&join=K7M2QX')).toBe('/lan-sau-bien-viet/?test=1&backend=fake');
    expect(stripParams('/x/?mode=homework&join=K7M2QX&quiz=q1&test=1#a')).toBe('/x/?test=1#a');
    expect(stripParams('/x/?challenge=rua_xanh&stars=2')).toBe('/x/');
    expect(stripParams('/x/?mode=privacy&research=1')).toBe('/x/?research=1');
    expect(stripParams('/x/')).toBe('/x/');
  });
  it('địa chỉ gốc để tạo link', () => {
    expect(baseOf('https://a.test/lan-sau-bien-viet/?test=1#x')).toBe('https://a.test/lan-sau-bien-viet/');
  });
});

describe('gợi ý loài bí ẩn', () => {
  const byId = (id: string) => (({ rua_xanh: { region: 'mien_nam', tier: 1 }, ca_ngua_den: { region: 'mien_trung', tier: 1 } }) as Record<string, { region: RegionId; tier: Tier }>)[id];
  const st: MysteryState[] = [
    { speciesId: 'rua_xanh', taskId: 't', unlockedAt: 20, foundAt: null },
    { speciesId: 'ca_ngua_den', taskId: 't', unlockedAt: 10, foundAt: null },
    { speciesId: 'da_tim', taskId: 't', unlockedAt: 5, foundAt: 30 },
    { speciesId: 'khong_con', taskId: 't', unlockedAt: 1, foundAt: null },
  ];
  it('chỉ loài đang chờ, kèm vùng/tầng, cũ trước, không có tên', () => {
    const h = mysteryHints(st, byId);
    expect(h).toEqual([
      { speciesId: 'ca_ngua_den', region: 'mien_trung', tier: 1, unlockedAt: 10 },
      { speciesId: 'rua_xanh', region: 'mien_nam', tier: 1, unlockedAt: 20 },
    ]);
  });
  it('ảnh có loài bí ẩn đang chờ (≥ 1 sao) → cần đánh dấu', () => {
    expect(
      foundMysteries(st, [
        { speciesId: 'rua_xanh', stars: 2 },
        { speciesId: 'rua_xanh', stars: 3 },
        { speciesId: 'ca_ngua_den', stars: 0 },
        { speciesId: 'da_tim', stars: 3 },
        { speciesId: null, stars: 1 },
      ]),
    ).toEqual(['rua_xanh']);
  });
});
