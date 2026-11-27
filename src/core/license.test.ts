import { describe, expect, it } from 'vitest';
import { isAllowedLicense, licenseLabel, licenseUrl, licenseUrlMatches, licenseVersion, normalizeLicense } from './license';
import type { LicenseCode } from './types';

/** [chuỗi từ API, mã mong đợi] – null = phải từ chối */
const CASES: [string | null | undefined, LicenseCode | null][] = [
  // iNaturalist license_code
  ['cc0', 'cc0'],
  ['cc-by', 'cc-by'],
  ['cc-by-sa', 'cc-by-sa'],
  ['pd', 'pd'],
  ['CC-BY', 'cc-by'],
  ['cc-by-nc', null],
  ['cc-by-nd', null],
  ['cc-by-nc-sa', null],
  ['cc-by-nc-nd', null],
  ['cc-by-sa-nc', null],
  // Commons LicenseShortName
  ['CC0', 'cc0'],
  ['CC0 1.0', 'cc0'],
  ['CC0 1.0 Universal Public Domain Dedication', 'cc0'],
  ['CC-zero', 'cc0'],
  ['Public domain', 'pd'],
  ['Public Domain', 'pd'],
  ['PD', 'pd'],
  ['PD-self', 'pd'],
  ['PD-old-70', 'pd'],
  ['PD-USGov-NOAA', 'pd'],
  ['Public Domain Mark 1.0', 'pd'],
  ['CC BY 4.0', 'cc-by'],
  ['CC BY 2.0', 'cc-by'],
  ['CC BY 3.0 us', 'cc-by'],
  ['cc-by-2.5', 'cc-by'],
  ['CC BY-SA 3.0', 'cc-by-sa'],
  ['CC BY-SA 4.0', 'cc-by-sa'],
  ['CC BY-SA 3.0 IGO', 'cc-by-sa'],
  ['CC BY-SA 2.5 de', 'cc-by-sa'],
  ['CC BY-SA 3.0 migrated', 'cc-by-sa'],
  ['CC BY-SA 2.5,2.0,1.0', 'cc-by-sa'],
  ['cc-by-sa-4.0', 'cc-by-sa'],
  ['  CC  BY-SA   4.0  ', 'cc-by-sa'],
  ['CC BY-NC 4.0', null],
  ['CC BY-NC-SA 2.0', null],
  ['CC BY-ND 4.0', null],
  ['CC BY-NC-ND 3.0', null],
  ['Creative Commons Attribution-NonCommercial 4.0', null],
  ['Attribution-NoDerivs', null],
  // không rõ / không phải 4 loại được nhận
  ['', null],
  ['   ', null],
  [null, null],
  [undefined, null],
  ['All rights reserved', null],
  ['(c) someone, all rights reserved', null],
  ['© 2020 Someone', null],
  ['Copyrighted free use', null],
  ['GFDL', null],
  ['CC BY-SA 3.0 or GFDL', null],
  ['Attribution', null],
  ['No restrictions', null],
  ['No known copyright restrictions', null],
  ['FAL', null],
  ['ccby', null],
  ['unknown', null],
  ['không rõ', null],
];

describe('normalizeLicense', () => {
  for (const [raw, want] of CASES) {
    it(`${JSON.stringify(raw)} → ${want ?? 'từ chối'}`, () => {
      expect(normalizeLicense(raw)).toBe(want);
      expect(isAllowedLicense(raw)).toBe(want !== null);
    });
  }
  it('không bao giờ nhận chuỗi chứa NC hoặc ND', () => {
    for (const base of ['cc-by', 'CC BY', 'cc-by-sa', 'CC BY-SA']) for (const bad of ['-nc', '-nd', '-nc-sa', '-nc-nd', ' NC', ' ND']) expect(normalizeLicense(base + bad)).toBeNull();
  });
});

describe('licenseVersion / licenseUrl / licenseLabel', () => {
  it('đọc phiên bản', () => {
    expect(licenseVersion('CC BY-SA 3.0')).toBe('3.0');
    expect(licenseVersion('cc-by')).toBeNull();
    expect(licenseVersion('CC BY 9.9')).toBeNull();
  });
  it('dựng link chuẩn', () => {
    expect(licenseUrl('cc-by')).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(licenseUrl('cc-by-sa', '3.0')).toBe('https://creativecommons.org/licenses/by-sa/3.0/');
    expect(licenseUrl('cc0')).toBe('https://creativecommons.org/publicdomain/zero/1.0/');
    expect(licenseUrl('pd')).toBe('https://creativecommons.org/publicdomain/mark/1.0/');
    expect(licenseUrl('cc-by', 'lạ')).toBe('https://creativecommons.org/licenses/by/4.0/');
  });
  it('tên hiển thị', () => {
    expect(licenseLabel('cc-by', '2.0')).toBe('CC BY 2.0');
    expect(licenseLabel('cc-by-sa')).toBe('CC BY-SA 4.0');
    expect(licenseLabel('cc0')).toBe('CC0 1.0');
    expect(licenseLabel('pd')).toBe('Public Domain');
  });
  it('link từ API phải khớp loại giấy phép', () => {
    expect(licenseUrlMatches('cc-by', 'https://creativecommons.org/licenses/by/3.0')).toBe(true);
    expect(licenseUrlMatches('cc-by', 'http://creativecommons.org/licenses/by/2.0/')).toBe(true);
    expect(licenseUrlMatches('cc-by', 'https://creativecommons.org/licenses/by-sa/3.0')).toBe(false);
    expect(licenseUrlMatches('cc-by-sa', 'https://creativecommons.org/licenses/by-sa/4.0')).toBe(true);
    expect(licenseUrlMatches('cc-by-sa', 'https://creativecommons.org/licenses/by-nc-sa/4.0')).toBe(false);
    expect(licenseUrlMatches('cc0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.en')).toBe(true);
    expect(licenseUrlMatches('cc-by', 'https://example.com/licenses/by/4.0')).toBe(false);
    expect(licenseUrlMatches('cc-by', '')).toBe(false);
  });
});
