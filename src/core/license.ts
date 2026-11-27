/**
 * Bộ lọc giấy phép ảnh (mục 5.9) – LUỒNG C sở hữu file này.
 * Nhận: CC0, Public Domain, CC BY, CC BY-SA. Từ chối: mọi biến thể NC, ND, "All rights reserved", không rõ.
 *
 * Nguyên tắc: chỉ nhận khi CHẮC CHẮN là một trong 4 loại trên. Gặp chuỗi lạ (GFDL, "Attribution" của Commons,
 * "No known copyright restrictions" của Flickr Commons, giấy phép riêng, "CC BY 4.0 or GFDL"…) → từ chối.
 */
import type { LicenseCode } from './types';

/** Các bản CC hợp lệ (dùng để dựng link giấy phép). */
const CC_VERSIONS = ['1.0', '2.0', '2.5', '3.0', '4.0'];

/** Có dấu hiệu "phi thương mại" hoặc "không phái sinh" (NC, ND) hay "giữ mọi quyền" → luôn từ chối. */
function hasForbiddenPart(s: string): boolean {
  if (/(^|[^a-z])(nc|nd)([^a-z]|$)/.test(s)) return true;
  if (/non[\s-]?commercial|no[\s-]?deriv|noderiv|all rights reserved|copyright|\(c\)|©/.test(s)) return true;
  return false;
}

/**
 * Phần đuôi sau "CC BY[-SA] x.y" chỉ được là: các số phiên bản khác ("2.5,2.0,1.0"), mã quốc gia 2 chữ ("de", "us"),
 * "igo", "international", "unported", "generic", "migrated". Mọi thứ khác (ví dụ "or GFDL") → không chắc → từ chối.
 */
function tailOk(rest: string): boolean {
  const tokens = rest.split(/[\s,-]+/).filter(Boolean);
  return tokens.every((tk) => /^\d\.\d$/.test(tk) || /^[a-z]{2}$/.test(tk) || ['igo', 'international', 'unported', 'generic', 'migrated'].includes(tk));
}

/** Chuẩn hóa mã/tên giấy phép (iNaturalist "cc-by-sa", Commons "CC BY-SA 4.0", "Public domain"…). */
export function normalizeLicense(raw: string | null | undefined): LicenseCode | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim().toLowerCase().replace(/_/g, '-').replace(/\s+/g, ' ');
  if (!s) return null;
  if (hasForbiddenPart(s)) return null;

  // CC0: iNat "cc0"; Commons "CC0", "CC0 1.0", "CC-zero", "CC0 1.0 Universal Public Domain Dedication"
  if (/^cc[\s-]?0([\s-]1\.0)?([\s-]universal)?([\s-]public domain dedication)?$/.test(s) || s === 'cc-zero' || s === 'cc zero') return 'cc0';

  // Public Domain: iNat "pd"; Commons "Public domain", "PD", "PD-self", "PD-old-70", "PD-USGov-NOAA", "Public Domain Mark 1.0"
  if (s === 'pd' || s === 'pdm' || /^public[\s-]domain$/.test(s) || /^pd-[a-z0-9-]+$/.test(s)) return 'pd';
  if (/^(cc[\s-])?(public domain mark|pd[\s-]mark)([\s-]1\.0)?$/.test(s) || /^cc-pd(-mark|m)?(-1\.0)?$/.test(s)) return 'pd';

  // CC BY-SA kiểm tra trước CC BY (vì "cc-by-sa" cũng bắt đầu bằng "cc-by")
  const sa = s.match(/^cc[\s-]by[\s-]sa(?:[\s-](\d\.\d))?(.*)$/);
  if (sa) return tailOk(sa[2]) ? 'cc-by-sa' : null;
  const by = s.match(/^cc[\s-]by(?:[\s-](\d\.\d))?(.*)$/);
  if (by) return tailOk(by[2]) ? 'cc-by' : null;
  return null;
}

export function isAllowedLicense(raw: string | null | undefined): boolean {
  return normalizeLicense(raw) !== null;
}

/** Lấy số phiên bản ("4.0", "2.5"…) đầu tiên trong chuỗi giấy phép; không có thì null. */
export function licenseVersion(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const m = raw.match(/(\d\.\d)/);
  return m && CC_VERSIONS.includes(m[1]) ? m[1] : null;
}

/** Link giấy phép chuẩn (version mặc định 4.0). */
export function licenseUrl(code: LicenseCode, version = '4.0'): string {
  const v = CC_VERSIONS.includes(version) ? version : '4.0';
  switch (code) {
    case 'cc0':
      return 'https://creativecommons.org/publicdomain/zero/1.0/';
    case 'pd':
      return 'https://creativecommons.org/publicdomain/mark/1.0/';
    case 'cc-by':
      return `https://creativecommons.org/licenses/by/${v}/`;
    case 'cc-by-sa':
      return `https://creativecommons.org/licenses/by-sa/${v}/`;
  }
}

/** Tên giấy phép để hiển thị: "CC BY 4.0", "CC BY-SA 3.0", "CC0 1.0", "Public Domain". */
export function licenseLabel(code: LicenseCode, version = '4.0'): string {
  const v = CC_VERSIONS.includes(version) ? version : '4.0';
  switch (code) {
    case 'cc0':
      return 'CC0 1.0';
    case 'pd':
      return 'Public Domain';
    case 'cc-by':
      return `CC BY ${v}`;
    case 'cc-by-sa':
      return `CC BY-SA ${v}`;
  }
}

/** Link giấy phép (từ API) có khớp với mã đã chuẩn hóa không – chống trường hợp tên một đằng, link một nẻo. */
export function licenseUrlMatches(code: LicenseCode, url: string | null | undefined): boolean {
  if (!url) return false;
  const u = url
    .trim()
    .toLowerCase()
    .replace(/^http:/, 'https:');
  if (!u.startsWith('https://creativecommons.org/')) return false;
  if (code === 'cc0') return /\/publicdomain\/zero\//.test(u);
  if (code === 'pd') return /\/publicdomain\/(mark|zero)\//.test(u);
  if (code === 'cc-by') return /\/licenses\/by\/\d\.\d/.test(u);
  return /\/licenses\/by-sa\/\d\.\d/.test(u);
}
