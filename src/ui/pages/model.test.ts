import { describe, expect, it } from 'vitest';
import reviewersJson from '../../data/reviewers.json';
import { PROJECT_SOURCES } from '../../core/species';
import { hasKey, t } from '../../core/i18n';
import { REGIONS, SPECIES } from '../../data/types';
import { groupByRegion, lastVerifiedOf, normalizeReviewer, PACKAGES, packageKeys, reviewerFor, safeHref, speciesSources } from './model';

describe('người thẩm định', () => {
  it('file reviewers.json hiện để trống → mọi loài "Đang chờ thẩm định" (null)', () => {
    for (const s of SPECIES) expect(reviewerFor(reviewersJson, s.id)).toBeNull();
  });
  it('không tự điền tên: rỗng / sai kiểu → null', () => {
    expect(normalizeReviewer(null)).toBeNull();
    expect(normalizeReviewer('  ')).toBeNull();
    expect(normalizeReviewer({ name: '' })).toBeNull();
    expect(normalizeReviewer(42)).toBeNull();
  });
  it('chuỗi hoặc đối tượng; loài riêng ưu tiên hơn người thẩm định chung', () => {
    const file = { global: 'Người A', species: { rua_xanh: { name: 'Người B', role: 'GV Sinh', date: '2027-01-02' } } };
    expect(reviewerFor(file, 'rua_xanh')).toEqual({ name: 'Người B', role: 'GV Sinh', date: '2027-01-02' });
    expect(reviewerFor(file, 'bo_bien')).toEqual({ name: 'Người A' });
  });
});

describe('nguồn và ngày cập nhật', () => {
  it('thiếu sources riêng → nguồn chung của dự án', () => {
    expect(speciesSources({})).toEqual({ sources: PROJECT_SOURCES, shared: true });
    expect(speciesSources({ sources: [{ title: ' ' }] }).shared).toBe(true);
    expect(speciesSources({ sources: [{ title: 'FishBase – Chelonia mydas', url: 'https://www.fishbase.se' }] })).toEqual({
      sources: [{ title: 'FishBase – Chelonia mydas', url: 'https://www.fishbase.se' }],
      shared: false,
    });
  });
  it('lastVerified: null / rỗng / sai → null', () => {
    expect(lastVerifiedOf({})).toBeNull();
    expect(lastVerifiedOf({ lastVerified: null })).toBeNull();
    expect(lastVerifiedOf({ lastVerified: 'không rõ' })).toBeNull();
    expect(lastVerifiedOf({ lastVerified: '2027-01-02' })?.getFullYear()).toBe(2027);
  });
  it('safeHref chỉ nhận http(s)', () => {
    expect(safeHref('https://www.iucnredlist.org')).toBe('https://www.iucnredlist.org/');
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref(undefined)).toBeNull();
  });
  it('nhóm theo vùng đủ 46 loài, đúng thứ tự vùng', () => {
    const g = groupByRegion(SPECIES, REGIONS);
    expect(g.map((x) => x.region)).toEqual(REGIONS.map((r) => r.id));
    expect(g.reduce((s, x) => s + x.items.length, 0)).toBe(SPECIES.length);
  });
});

describe('trang Các gói', () => {
  it('đủ 4 gói theo thứ tự Cơ bản, Lớp học, Trường học, Trưng bày', () => {
    expect(PACKAGES.map((p) => p.id)).toEqual(['basic', 'class', 'school', 'exhibit']);
  });
  it('mọi khóa i18n đều có chuỗi tiếng Việt', () => {
    expect(packageKeys().filter((k) => !hasKey(k))).toEqual([]);
  });
  it('không có giá tiền trong chuỗi các gói', () => {
    const txt = [...packageKeys(), 'pages.packages.intro', 'pages.packages.free', 'pages.packages.contact'].map((k) => t(k)).join('\n');
    expect(txt).not.toMatch(/\d\s*(đ|đồng|vnđ|vnd|k)(?!\p{L})|\$|(?<!\p{L})giá(?!\p{L})/iu);
    // không bịa email / địa chỉ liên hệ
    expect(txt).not.toMatch(/@|https?:/);
  });
});
