import { describe, expect, it } from 'vitest';
import { buildLink, challengeLink, clampChallengeStars, homeworkLink, joinLink, parseAppModeV2, sanitizeQuizId, sanitizeSpeciesId } from './appMode';
import { formatJoinCode, generateJoinCode, isValidJoinCode, normalizeJoinCode, randomId } from './classCode';
import { mulberry32 } from './rng';
import { JOIN_CODE_ALPHABET } from './types';

describe('mã vào lớp', () => {
  it('bảng chữ không có ký tự dễ nhầm 0/O, 1/I/L', () => {
    for (const c of '0O1IL') expect(JOIN_CODE_ALPHABET).not.toContain(c);
    expect(new Set(JOIN_CODE_ALPHABET).size).toBe(JOIN_CODE_ALPHABET.length);
  });
  it('sinh mã 6 ký tự hợp lệ, cùng seed thì cùng mã', () => {
    const a = generateJoinCode(mulberry32(1));
    expect(isValidJoinCode(a)).toBe(true);
    expect(generateJoinCode(mulberry32(1))).toBe(a);
    const many = new Set(Array.from({ length: 500 }, (_, i) => generateJoinCode(mulberry32(i))));
    expect(many.size).toBeGreaterThan(490);
    for (const c of many) expect(isValidJoinCode(c)).toBe(true);
  });
  it('chuẩn hóa mã học sinh gõ', () => {
    expect(normalizeJoinCode(' k7m-2qx ')).toBe('K7M2QX');
    expect(normalizeJoinCode('k7m 2qx 99')).toBe('K7M2QX');
    expect(normalizeJoinCode('ABO1IL')).toBe('AB'); // ký tự dễ nhầm bị bỏ → mã thiếu, không đoán
    expect(normalizeJoinCode(42)).toBe('');
    expect(isValidJoinCode('AB')).toBe(false);
    expect(isValidJoinCode('ABCDE0')).toBe(false);
    expect(formatJoinCode('K7M2QX')).toBe('K7M 2QX');
  });
  it('id ngẫu nhiên đủ dài', () => {
    expect(randomId(mulberry32(3))).toMatch(/^[A-Za-z0-9]{20}$/);
    expect(randomId(mulberry32(3), 28)).toHaveLength(28);
  });
});

describe('parseAppModeV2', () => {
  it('giữ nguyên các chế độ giai đoạn 1', () => {
    expect(parseAppModeV2('')).toEqual({ mode: 'normal' });
    expect(parseAppModeV2('?mode=projector')).toEqual({ mode: 'projector' });
    expect(parseAppModeV2('?mode=pretest')).toEqual({ mode: 'pretest' });
    const l = parseAppModeV2('?mode=lesson&class=10A1&task=mien_trung_3_loai&minutes=20');
    expect(l).toMatchObject({ mode: 'lesson', classCode: '10A1', taskId: 'mien_trung_3_loai', minutes: 20 });
  });
  it('bài về nhà, trang giáo viên, quyền riêng tư, thư phụ huynh', () => {
    expect(parseAppModeV2('?mode=homework&join=k7m2qx&quiz=Quiz_01')).toEqual({ mode: 'homework', joinCode: 'K7M2QX', quizId: 'Quiz_01' });
    expect(parseAppModeV2('?mode=homework')).toEqual({ mode: 'homework', joinCode: '', quizId: '' });
    expect(parseAppModeV2('?mode=TEACHER')).toEqual({ mode: 'teacher' });
    expect(parseAppModeV2('?mode=privacy')).toEqual({ mode: 'privacy' });
    expect(parseAppModeV2('?mode=parents')).toEqual({ mode: 'parents' });
  });
  it('thách đấu: chỉ loài + số sao, số sao kẹp 1–3', () => {
    expect(parseAppModeV2('?challenge=rua_xanh&stars=3')).toEqual({ mode: 'challenge', speciesId: 'rua_xanh', stars: 3 });
    expect(parseAppModeV2('?challenge=Rua_Xanh<script>&stars=9')).toEqual({ mode: 'challenge', speciesId: 'rua_xanhscript', stars: 3 });
    expect(parseAppModeV2('?challenge=rua_xanh')).toEqual({ mode: 'challenge', speciesId: 'rua_xanh', stars: 1 });
    expect(clampChallengeStars('-2')).toBe(1);
    expect(clampChallengeStars('2.5')).toBe(1);
    expect(clampChallengeStars(2)).toBe(2);
  });
  it('vào lớp bằng link', () => {
    expect(parseAppModeV2('?join=K7M-2QX')).toEqual({ mode: 'join', joinCode: 'K7M2QX' });
    expect(parseAppModeV2('?join=')).toEqual({ mode: 'join', joinCode: '' });
  });
  it('làm sạch id', () => {
    expect(sanitizeQuizId(' ab/c..d ')).toBe('abcd');
    expect(sanitizeQuizId('x'.repeat(80))).toHaveLength(40);
    expect(sanitizeSpeciesId('CA KHOANG')).toBe('cakhoang');
  });
});

describe('tạo link', () => {
  const base = 'https://hotankhoi.github.io/lan-sau-bien-viet/?test=1#x';
  it('bỏ query/hash cũ', () => {
    expect(buildLink(base, {})).toBe('https://hotankhoi.github.io/lan-sau-bien-viet/');
    expect(joinLink(base, 'K7M2QX')).toBe('https://hotankhoi.github.io/lan-sau-bien-viet/?join=K7M2QX');
    expect(homeworkLink(base, 'K7M2QX', 'q1')).toBe('https://hotankhoi.github.io/lan-sau-bien-viet/?mode=homework&join=K7M2QX&quiz=q1');
  });
  it('link thách đấu không mang dữ liệu cá nhân', () => {
    const l = challengeLink(base, 'rua_xanh', 7);
    expect(l).toBe('https://hotankhoi.github.io/lan-sau-bien-viet/?challenge=rua_xanh&stars=3');
    expect(Object.fromEntries(new URL(l).searchParams)).toEqual({ challenge: 'rua_xanh', stars: '3' });
    expect(parseAppModeV2(new URL(l).search)).toEqual({ mode: 'challenge', speciesId: 'rua_xanh', stars: 3 });
  });
});
