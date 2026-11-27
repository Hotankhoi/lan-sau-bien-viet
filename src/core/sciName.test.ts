import { describe, expect, it } from 'vitest';
import species from '../data/species.json';
import { isExactSpeciesMatch, isSpeciesLevelName, normalizeSciName, titleHasSpeciesName } from './sciName';

describe('normalizeSciName', () => {
  it('chuẩn hóa khoảng trắng, gạch dưới, hoa/thường', () => {
    expect(normalizeSciName('  hippocampus   KUDA ')).toBe('Hippocampus kuda');
    expect(normalizeSciName('Hippocampus_kuda')).toBe('Hippocampus kuda');
    expect(normalizeSciName('Hippocampus kuda')).toBe('Hippocampus kuda');
    expect(normalizeSciName('')).toBe('');
  });
});

describe('isSpeciesLevelName', () => {
  const yes = ['Hippocampus kuda', 'Sousa chinensis', 'Bathynomus jamesi', 'hippocampus kuda', 'Genus novae-guineae'];
  const no = [
    'Hapalochlaena sp.',
    'Hapalochlaena sp',
    'Chironex sp.',
    'Hapalochlaena spp.',
    'Myctophidae',
    'Sternoptychidae',
    'Hippocampus',
    'Haliotis diversicolor squamata',
    'Hippocampus cf. kuda',
    'Hippocampus aff. kuda',
    'Hippocampus × kuda',
    'CAN_XAC_MINH',
    '',
    '   ',
    'Hippocampus k',
    'Hippocampus kuda2',
    '123 abc',
  ];
  for (const n of yes) it(`nhận "${n}"`, () => expect(isSpeciesLevelName(n)).toBe(true));
  for (const n of no) it(`từ chối "${n}"`, () => expect(isSpeciesLevelName(n)).toBe(false));

  it('đúng 4 tên không ở bậc loài trong species.json (bị script tải ảnh bỏ qua)', () => {
    const notSpecies = species.filter((s) => !isSpeciesLevelName(s.nameSci)).map((s) => s.nameSci);
    expect(notSpecies.sort()).toEqual(['Chironex sp.', 'Hapalochlaena sp.', 'Myctophidae', 'Sternoptychidae']);
  });
});

describe('isExactSpeciesMatch', () => {
  const T = 'Hippocampus kuda';
  const cases: [{ name: string; rank: string }, boolean, string][] = [
    [{ name: 'Hippocampus kuda', rank: 'species' }, true, 'đúng tên, đúng bậc'],
    [{ name: 'hippocampus kuda', rank: 'species' }, true, 'khác hoa/thường'],
    [{ name: 'Hippocampus  kuda ', rank: 'species' }, true, 'khoảng trắng thừa'],
    [{ name: 'Hippocampus', rank: 'genus' }, false, 'tên chi'],
    [{ name: 'Syngnathidae', rank: 'family' }, false, 'tên họ'],
    [{ name: 'Hippocampus comes', rank: 'species' }, false, 'loài khác cùng chi'],
    [{ name: 'Hippocampus kelloggi', rank: 'species' }, false, 'loài gần giống'],
    [{ name: 'Hippocampus kuda', rank: 'subspecies' }, false, 'sai bậc'],
    [{ name: 'Hippocampus kuda kuda', rank: 'subspecies' }, false, 'phân loài'],
    [{ name: 'Hippocampus kuda kuda', rank: 'species' }, false, 'tên ba phần dù ghi species'],
    [{ name: 'Hippocampus kudaa', rank: 'species' }, false, 'sai một chữ'],
    [{ name: 'Hippocampus sp.', rank: 'species' }, false, 'sp.'],
    [{ name: '', rank: 'species' }, false, 'rỗng'],
  ];
  for (const [cand, want, why] of cases) it(`${why}: ${cand.name} (${cand.rank}) → ${want}`, () => expect(isExactSpeciesMatch(T, cand)).toBe(want));

  it('đích không ở bậc loài thì không bao giờ khớp', () => {
    expect(isExactSpeciesMatch('Hapalochlaena sp.', { name: 'Hapalochlaena sp.', rank: 'species' })).toBe(false);
    expect(isExactSpeciesMatch('Hapalochlaena sp.', { name: 'Hapalochlaena lunulata', rank: 'species' })).toBe(false);
    expect(isExactSpeciesMatch('Myctophidae', { name: 'Myctophidae', rank: 'family' })).toBe(false);
    expect(isExactSpeciesMatch('CAN_XAC_MINH', { name: 'CAN_XAC_MINH', rank: 'species' })).toBe(false);
  });
});

describe('titleHasSpeciesName (tiêu đề file Commons)', () => {
  const T = 'Hippocampus kuda';
  const yes = [
    'File:Hippocampus kuda (Yellow estuary seahorse).jpg',
    'File:Hal - Hippocampus kuda - 2.jpg',
    'File:Hippocampus_kuda_1.jpg',
    'File:Hippocampus kuda, Kagoshima.jpg',
    'File:Hippocampus kuda.jpg',
    'File:Hippocampus kuda Bali.JPG',
  ];
  const no = [
    'File:Hippocampus comes.jpg',
    'File:Hippocampus kudaa.jpg',
    'File:Hippocampus kuda kuda.jpg',
    'File:Haliotis diversicolor squamata 001.jpg',
    'File:XHippocampus kuda.jpg',
    'File:Aquarium at Amsterdam Zoo.jpg',
    'File:Hippocampus.jpg',
  ];
  for (const s of yes) it(`nhận ${s}`, () => expect(titleHasSpeciesName(s, s.includes('Haliotis') ? 'Haliotis diversicolor' : T)).toBe(true));
  for (const s of no) it(`từ chối ${s}`, () => expect(titleHasSpeciesName(s, s.includes('Haliotis') ? 'Haliotis diversicolor' : T)).toBe(false));
  it('đích không ở bậc loài → false', () => expect(titleHasSpeciesName('File:Hapalochlaena sp. 1.jpg', 'Hapalochlaena sp.')).toBe(false));
});
