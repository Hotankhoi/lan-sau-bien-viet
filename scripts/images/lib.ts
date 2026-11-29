/**
 * Phần logic thuần của script tải ảnh thật (mục 5.9): chọn ứng viên từ JSON của API, kiểm tra giấy phép / tên loài,
 * dựng mục ghi nguồn và trang duyệt. Không gọi mạng, không đọc/ghi file → có unit test (lib.test.ts).
 */
import { licenseLabel, licenseUrl, licenseUrlMatches, licenseVersion, normalizeLicense } from '../../src/core/license';
import { isExactSpeciesMatch, isSpeciesLevelName, normalizeSciName, titleHasSpeciesName } from '../../src/core/sciName';
import type { ImageCredit, LicenseCode } from '../../src/core/types';

export const USER_AGENT = 'LanSauBienViet/1.0 (+https://hotankhoi.github.io/lan-sau-bien-viet/)';
export const CHANGES_NOTE = 'Đã thu nhỏ và chuyển sang WebP';
/** Số ứng viên tối đa mỗi loài (ứng viên 1 = ảnh chính) */
export const MAX_CANDIDATES = 3;
export const ALLOWED_CODES: LicenseCode[] = ['cc0', 'pd', 'cc-by', 'cc-by-sa'];

export interface Candidate {
  source: 'inaturalist' | 'wikimedia';
  /** URL ảnh để tải (iNat: cỡ large; Commons: bản thu nhỏ 1280 px) */
  imageUrl: string;
  /** trang gốc của ảnh: https://www.inaturalist.org/photos/<id> hoặc trang File: trên Commons */
  sourceUrl: string;
  author: string;
  /** tên giấy phép hiển thị ("CC BY 4.0") */
  license: string;
  licenseCode: LicenseCode;
  licenseUrl: string;
  /** tên file (Commons) hoặc mã ảnh (iNat) để người duyệt nhận ra */
  title: string;
  score: number;
}

export interface Rejected {
  source: 'inaturalist' | 'wikimedia';
  ref: string;
  reason: string;
}

export interface Picked {
  ok: Candidate[];
  rejected: Rejected[];
}

// ---------------------------------------------------------------------------
// Chuỗi
// ---------------------------------------------------------------------------

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Bỏ địa chỉ email khỏi dòng tác giả (không hiển thị thông tin liên lạc cá nhân trong game cho học sinh); giữ nguyên tên. */
export function dropEmails(s: string): string {
  return s
    .replace(/\(?\s*(mailto:)?[\w.+-]+@[\w-]+(\.[\w-]+)+\s*\)?/gi, ' ')
    .replace(/\s+([,;])/g, '$1')
    .replace(/[\s,;:–-]+$/g, '')
    .replace(/^[\s,;:–-]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Bỏ thẻ HTML + giải mã thực thể cơ bản (tên tác giả trên Commons thường là một thẻ <a>). */
export function stripHtml(s: unknown): string {
  return String(s ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') {
        const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/** Thoát ký tự HTML (dùng khi viết trang duyệt – dữ liệu từ API là không tin cậy). */
export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Chỉ nhận URL https (hoặc http) tuyệt đối; còn lại trả về '' để không bao giờ ghi "javascript:"… vào trang. */
export function safeUrl(u: unknown): string {
  const s = String(u ?? '').trim();
  if (s.startsWith('//')) return 'https:' + s;
  return /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : '';
}

// ---------------------------------------------------------------------------
// iNaturalist
// ---------------------------------------------------------------------------

export interface InatTaxonLite {
  id: number;
  name: string;
  rank: string;
  is_active?: boolean;
}

/** Từ kết quả /v1/taxa?q=…: chọn đúng 1 taxon bậc loài, tên khớp chính xác, còn hiệu lực. */
export function inatPickTaxon(results: unknown, target: string): InatTaxonLite | null {
  if (!Array.isArray(results)) return null;
  const hits = (results as InatTaxonLite[]).filter((r) => r && typeof r.id === 'number' && r.is_active !== false && isExactSpeciesMatch(target, r));
  // trùng tên (hiếm) → không đoán
  return hits.length === 1 ? hits[0] : null;
}

interface InatPhoto {
  id?: number;
  license_code?: string | null;
  attribution?: string;
  url?: string;
  large_url?: string;
  medium_url?: string;
  original_dimensions?: { width?: number; height?: number };
  flags?: unknown[];
}

/** Câu attribution của iNat có khớp mã giấy phép không ("(c) X, some rights reserved (CC BY)…"). */
export function inatAttributionConsistent(code: LicenseCode, attribution: string): boolean {
  const a = attribution.toLowerCase();
  if (/all rights reserved/.test(a)) return false;
  if (/\(cc[\s-]by[^)]*\b(nc|nd)\b/.test(a)) return false;
  if (code === 'cc0') return /\(cc0\)|no rights reserved/.test(a);
  if (code === 'cc-by') return /\(cc by\)/.test(a);
  if (code === 'cc-by-sa') return /\(cc by-sa\)/.test(a);
  // "pd" của iNat thực chất là "no known copyright restrictions" → không đủ rõ ràng (xem inatPhotoToCandidate)
  return /public domain/.test(a) && !/no known copyright restrictions/.test(a);
}

function inatPhotoToCandidate(p: InatPhoto, order: number): Candidate | { reason: string } {
  const code = normalizeLicense(p.license_code ?? '');
  if (!code) return { reason: `giấy phép không được nhận: ${p.license_code ?? 'all rights reserved'}` };
  // Quyết định thận trọng: mã "pd" của iNaturalist = "no known copyright restrictions" (không phải giấy phép rõ ràng,
  // hay gặp ở tranh vẽ cổ được tải lên như ảnh) → từ chối, giống cách từ chối "No known copyright restrictions" của Commons.
  if (code === 'pd') return { reason: 'iNaturalist "pd" (no known copyright restrictions) – trạng thái bản quyền không rõ ràng' };
  // giữ nguyên văn, chỉ gộp khoảng trắng/xuống dòng thừa
  const attribution = dropEmails(String(p.attribution ?? ''));
  if (!attribution) return { reason: 'thiếu attribution' };
  if (!inatAttributionConsistent(code, attribution)) return { reason: `attribution không khớp giấy phép (${code})` };
  if (Array.isArray(p.flags) && p.flags.length) return { reason: 'ảnh đang bị gắn cờ trên iNaturalist' };
  if (typeof p.id !== 'number') return { reason: 'thiếu mã ảnh' };
  const base = safeUrl(p.large_url) || safeUrl(p.url ? p.url.replace(/\/square\.(\w+)(\?.*)?$/, '/large.$1') : '') || safeUrl(p.medium_url);
  if (!base) return { reason: 'thiếu URL ảnh' };
  const w = p.original_dimensions?.width ?? 0;
  const hgt = p.original_dimensions?.height ?? 0;
  if (w && hgt && Math.min(w, hgt) < 300) return { reason: `ảnh quá nhỏ (${w}×${hgt})` };
  // iNaturalist dùng bộ giấy phép CC 4.0
  const version = '4.0';
  return {
    source: 'inaturalist',
    imageUrl: base,
    sourceUrl: `https://www.inaturalist.org/photos/${p.id}`,
    author: attribution,
    license: licenseLabel(code, version),
    licenseCode: code,
    licenseUrl: licenseUrl(code, version),
    title: `iNaturalist photo ${p.id}`,
    score: 100 - order,
  };
}

/**
 * Từ /v1/taxa/<id>: lấy taxon_photos (theo thứ tự iNat), rồi default_photo. Chỉ nhận ảnh gắn với chính taxon đó
 * (hoặc một taxon bậc loài cùng tên) – ảnh của phân loài/taxon con bị từ chối.
 */
export function inatCandidates(taxon: unknown, target: string): Picked {
  const out: Picked = { ok: [], rejected: [] };
  if (!taxon || typeof taxon !== 'object') return out;
  const t = taxon as { id?: number; name?: string; rank?: string; taxon_photos?: { taxon_id?: number; taxon?: { name?: string; rank?: string }; photo?: InatPhoto }[]; default_photo?: InatPhoto };
  if (!isExactSpeciesMatch(target, { name: String(t.name ?? ''), rank: String(t.rank ?? '') })) {
    out.rejected.push({ source: 'inaturalist', ref: String(t.name ?? '?'), reason: 'taxon không khớp chính xác tên loài' });
    return out;
  }
  const seen = new Set<number>();
  const list: { photo?: InatPhoto; ok: boolean; why?: string }[] = [];
  for (const tp of t.taxon_photos ?? []) {
    const sameTaxon = tp.taxon_id === t.id || (tp.taxon && isExactSpeciesMatch(target, { name: String(tp.taxon.name ?? ''), rank: String(tp.taxon.rank ?? '') }));
    list.push({ photo: tp.photo, ok: !!sameTaxon, why: sameTaxon ? undefined : `ảnh của taxon khác (${tp.taxon?.name ?? tp.taxon_id})` });
  }
  if (t.default_photo) list.push({ photo: t.default_photo, ok: true });
  let order = 0;
  for (const it of list) {
    const p = it.photo;
    if (!p || typeof p.id !== 'number' || seen.has(p.id)) continue;
    seen.add(p.id);
    const ref = `https://www.inaturalist.org/photos/${p.id}`;
    if (!it.ok) {
      out.rejected.push({ source: 'inaturalist', ref, reason: it.why! });
      continue;
    }
    const c = inatPhotoToCandidate(p, order++);
    if ('reason' in c) out.rejected.push({ source: 'inaturalist', ref, reason: c.reason });
    else out.ok.push(c);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Wikimedia Commons
// ---------------------------------------------------------------------------

/** Ảnh không phải ảnh chụp sinh vật sống / không phù hợp trẻ em / có thể do AI tạo → loại. */
const EXCLUDE =
  /\b(maps?|range|distribution|diagrams?|drawings?|illustrations?|plates?|lithographs?|engravings?|paintings?|artworks?|stamps?|logos?|skeletons?|specimens?|museums?|fossils?|herbarium|dried|markets?|food|dish(es)?|cuisine|cooked|dead|carcass(es)?|stranded|bycatch|caught|fishing|fisher(y|ies)|signs?|x-ray|scans?|anatomy|eggs?|larva[el]?|embryos?|svg|charts?|cladograms?|taxidermy|preserved|jar|formalin|sashimi|soup|restaurant|fig|figure|parasites?|cestoda|trawl(ed|ing)?|dissect(ed|ion)?|sketch(es)?|watercolou?r|woodcut|clipart|cartoon)\b/i;
/** Ảnh có vẻ là mẫu vật trong phòng thí nghiệm / khảo sát → hạ điểm (vẫn giữ làm ứng viên phụ cho người duyệt). */
const SPECIMENISH = /ifremer|laborator|measur|immature|juvenile|collection|aquarium tank/i;
const EXCLUDE_CAT =
  /freshwater and marine image bank|biodiversity heritage library|artworks|scientific illustrations|ai-generated|artificial intelligence|midjourney|dall-e|stable diffusion|generated by ai|computer-generated|3d render|cgi/i;
const PREFER = /underwater|reef|wild|snorkel|diving|in situ|in the wild/i;
const CAPTIVE = /aquarium|zoo|captivity|captive/i;

export interface CommonsPage {
  title?: string;
  index?: number;
  imageinfo?: {
    mime?: string;
    width?: number;
    height?: number;
    url?: string;
    thumburl?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, { value?: unknown } | undefined>;
  }[];
}

function md(ii: NonNullable<CommonsPage['imageinfo']>[number], key: string): string {
  return stripHtml(ii.extmetadata?.[key]?.value ?? '');
}

function commonsPageToCandidate(p: CommonsPage, target: string): Candidate | { reason: string } {
  const title = String(p.title ?? '');
  const ii = p.imageinfo?.[0];
  if (!ii) return { reason: 'không có imageinfo' };
  if (ii.mime !== 'image/jpeg') return { reason: `không phải ảnh chụp JPEG (${ii.mime ?? '?'})` };
  const w = ii.width ?? 0;
  const hgt = ii.height ?? 0;
  if (w < 640 || hgt < 400) return { reason: `ảnh quá nhỏ (${w}×${hgt})` };
  const cats = md(ii, 'Categories')
    .split('|')
    .map((c) => c.trim())
    .filter(Boolean);
  const exactCat = cats.some((c) => c === normalizeSciName(target));
  const inTitle = titleHasSpeciesName(title, target);
  if (!exactCat && !inTitle) return { reason: 'không thuộc thể loại / tiêu đề đúng tên loài' };
  const text = `${title} ${cats.join(' | ')}`;
  if (EXCLUDE_CAT.test(text)) return { reason: 'thể loại cho thấy hình vẽ/tranh/ảnh AI' };
  const bad = text.match(EXCLUDE);
  if (bad) return { reason: `không phải ảnh sinh vật sống phù hợp ("${bad[0]}")` };
  const rawLicense = md(ii, 'LicenseShortName');
  const code = normalizeLicense(rawLicense);
  if (!code) return { reason: `giấy phép không được nhận: ${rawLicense || 'không rõ'}` };
  const apiUrl = md(ii, 'LicenseUrl');
  if (apiUrl && !licenseUrlMatches(code, apiUrl)) return { reason: `link giấy phép không khớp (${apiUrl})` };
  const author = dropEmails(md(ii, 'Artist'));
  if (!author || /^(unknown|anonymous|không rõ)\b/i.test(author)) return { reason: 'không rõ tác giả' };
  const imageUrl = safeUrl(ii.thumburl) || safeUrl(ii.url);
  const sourceUrl = safeUrl(ii.descriptionurl);
  if (!imageUrl || !sourceUrl) return { reason: 'thiếu URL' };
  const version = licenseVersion(rawLicense) ?? (code === 'cc-by' || code === 'cc-by-sa' ? null : '4.0');
  if (!version) return { reason: `không rõ phiên bản giấy phép: ${rawLicense}` };
  const assess = md(ii, 'Assessments');
  let score = 0;
  if (/featured|quality|valued|poty/i.test(assess)) score += 5;
  if (exactCat) score += 3;
  if (inTitle) score += 1;
  if (PREFER.test(text)) score += 2;
  if (CAPTIVE.test(text)) score -= 1;
  if (SPECIMENISH.test(text)) score -= 2;
  if (w >= hgt) score += 0.5;
  score += Math.min(w, 4000) / 4000;
  return {
    source: 'wikimedia',
    imageUrl,
    sourceUrl,
    author: author.slice(0, 200),
    license: licenseLabel(code, version),
    licenseCode: code,
    licenseUrl: code === 'cc0' || code === 'pd' ? licenseUrl(code) : licenseUrl(code, version),
    title: title.replace(/^File:/, ''),
    score,
  };
}

/** Từ các trang File: (query.pages) của Commons → ứng viên hợp lệ, xếp theo điểm giảm dần. */
export function commonsCandidates(pages: unknown, target: string): Picked {
  const out: Picked = { ok: [], rejected: [] };
  if (!isSpeciesLevelName(target)) return out;
  const list: CommonsPage[] = Array.isArray(pages) ? pages : pages && typeof pages === 'object' ? Object.values(pages as Record<string, CommonsPage>) : [];
  const seen = new Set<string>();
  for (const p of list) {
    const key = String(p?.title ?? '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const c = commonsPageToCandidate(p, target);
    if ('reason' in c) out.rejected.push({ source: 'wikimedia', ref: key, reason: c.reason });
    else out.ok.push(c);
  }
  out.ok.sort((a, b) => b.score - a.score);
  return out;
}

/** Ghép ứng viên: iNat trước (đúng thứ tự iNat), Commons bổ sung cho đủ MAX_CANDIDATES; bỏ trùng URL nguồn. */
export function mergeCandidates(inat: Candidate[], commons: Candidate[], max = MAX_CANDIDATES): Candidate[] {
  const out: Candidate[] = [];
  const seen = new Set<string>();
  for (const c of [...inat, ...commons]) {
    if (out.length >= max) break;
    if (seen.has(c.sourceUrl)) continue;
    seen.add(c.sourceUrl);
    out.push(c);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Ghi nguồn + trang duyệt
// ---------------------------------------------------------------------------

export function buildCredit(speciesId: string, c: Candidate, retrievedAt: string): ImageCredit {
  return {
    speciesId,
    file: `species/${speciesId}.webp`,
    thumb: `species/${speciesId}-thumb.webp`,
    author: c.author,
    license: c.license,
    licenseCode: c.licenseCode,
    licenseUrl: c.licenseUrl,
    sourceUrl: c.sourceUrl,
    source: c.source,
    changes: CHANGES_NOTE,
    retrievedAt,
    verifiedByHuman: false,
  };
}

/** Các trường bắt buộc của một mục ghi nguồn còn thiếu/sai (rỗng = hợp lệ). */
export function creditProblems(c: Partial<ImageCredit>): string[] {
  const p: string[] = [];
  for (const k of ['speciesId', 'file', 'thumb', 'author', 'license', 'licenseUrl', 'sourceUrl', 'changes', 'retrievedAt'] as const) if (typeof c[k] !== 'string' || !String(c[k]).trim()) p.push(`thiếu ${k}`);
  if (!ALLOWED_CODES.includes(c.licenseCode as LicenseCode)) p.push(`licenseCode không được phép: ${c.licenseCode}`);
  if (c.source !== 'inaturalist' && c.source !== 'wikimedia') p.push(`source sai: ${c.source}`);
  if (typeof c.verifiedByHuman !== 'boolean') p.push('thiếu verifiedByHuman');
  if (c.licenseCode && c.licenseUrl && !licenseUrlMatches(c.licenseCode as LicenseCode, c.licenseUrl)) p.push('licenseUrl không khớp licenseCode');
  if (c.sourceUrl && !/^https:\/\/(www\.inaturalist\.org\/photos\/\d+|commons\.wikimedia\.org\/wiki\/File:)/.test(c.sourceUrl)) p.push('sourceUrl không phải trang iNaturalist/Commons');
  if (c.speciesId && c.file !== `species/${c.speciesId}.webp`) p.push('file không đúng quy ước');
  if (c.speciesId && c.thumb !== `species/${c.speciesId}-thumb.webp`) p.push('thumb không đúng quy ước');
  if (c.retrievedAt && Number.isNaN(Date.parse(c.retrievedAt))) p.push('retrievedAt không phải ISO');
  return p;
}

export type SpeciesStatus = 'ok' | 'kept_verified' | 'skipped_not_species' | 'none' | 'error';

export interface ReportEntry {
  id: string;
  nameVi: string;
  nameSci: string;
  status: SpeciesStatus;
  /** lý do bỏ qua / thiếu ảnh / lỗi */
  reason?: string;
  /** ứng viên đã chọn (ứng viên 1 = ảnh chính); `preview` = ảnh xem trước trong scripts/images/.cache/ (không commit) */
  candidates: (Omit<Candidate, 'score' | 'imageUrl'> & { preview?: string })[];
  /** số ứng viên bị loại theo nguồn */
  rejectedCount: { inaturalist: number; wikimedia: number };
  /** vài lý do bị loại tiêu biểu (để người duyệt hiểu vì sao thiếu ảnh) */
  rejectedSample: string[];
}

export interface Report {
  generatedAt: string;
  entries: ReportEntry[];
}

const STATUS_VI: Record<SpeciesStatus, string> = {
  ok: 'Có ảnh – chờ người duyệt',
  kept_verified: 'Đã được người duyệt (giữ nguyên)',
  skipped_not_species: 'Bỏ qua – tên khoa học không ở bậc loài',
  none: 'Chưa có ảnh hợp lệ',
  error: 'Lỗi mạng/API – thử lại sau',
};

/** Trang duyệt ảnh (mở bằng trình duyệt từ thư mục docs/; đường dẫn ảnh tương đối ../public/…). */
export function renderReviewHtml(report: Report, credits: ImageCredit[]): string {
  const byId = new Map(credits.map((c) => [c.speciesId, c]));
  const have = report.entries.filter((e) => byId.has(e.id)).length;
  const link = (u: string, text: string) => {
    const s = safeUrl(u);
    return s ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>` : esc(text);
  };
  const cards = report.entries
    .map((e) => {
      const c = byId.get(e.id);
      const main = c ? `<img src="../public/${esc(c.file)}" alt="${esc(e.nameVi)}" loading="lazy">` : `<div class="none">Chưa có ảnh thật – đang cập nhật</div>`;
      const meta = c
        ? `<dl><dt>Tác giả</dt><dd>${esc(c.author)}</dd><dt>Giấy phép</dt><dd>${link(c.licenseUrl, c.license)}</dd><dt>Nguồn</dt><dd>${link(c.sourceUrl, c.source === 'inaturalist' ? 'iNaturalist' : 'Wikimedia Commons')}</dd><dt>Thay đổi</dt><dd>${esc(c.changes)}</dd><dt>Ngày lấy</dt><dd>${esc(c.retrievedAt.slice(0, 10))}</dd><dt>Đã duyệt</dt><dd>${c.verifiedByHuman ? '✅ Có' : '⏳ Chưa'}</dd></dl>`
        : '';
      const alts = e.candidates
        .slice(c ? 1 : 0)
        .map(
          (a, i) =>
            `<li>${a.preview ? `<img src="../${esc(a.preview)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span>Ứng viên ${i + (c ? 2 : 1)}: ${link(a.sourceUrl, a.title)} — ${esc(a.author)} — ${link(a.licenseUrl, a.license)}</span></li>`,
        )
        .join('');
      const why = e.reason ? `<p class="why">${esc(e.reason)}</p>` : '';
      const sample =
        !c && e.rejectedSample.length
          ? `<details><summary>Vì sao bị loại (${e.rejectedCount.inaturalist + e.rejectedCount.wikimedia})</summary><ul>${e.rejectedSample.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></details>`
          : '';
      return `<article class="card ${c ? 'has' : 'miss'}" id="${esc(e.id)}">
  <div class="photo">${main}</div>
  <h2>${esc(e.nameVi)}</h2>
  <p class="sci"><i>${esc(e.nameSci)}</i> · <code>${esc(e.id)}</code></p>
  <p class="status">${esc(c?.verifiedByHuman && e.status === 'ok' ? STATUS_VI.kept_verified : STATUS_VI[e.status])}</p>
  ${why}${meta}
  ${alts ? `<h3>Ứng viên khác</h3><ul class="alts">${alts}</ul>` : ''}${sample}
</article>`;
    })
    .join('\n');
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Duyệt ảnh thật – Lặn Sâu: Sổ tay Biển Việt</title>
<style>
:root{color-scheme:light dark;font-family:system-ui,sans-serif}
body{margin:0;padding:16px;background:#0b1e2d;color:#eafcff}
header{max-width:1200px;margin:0 auto 16px}
h1{margin:0 0 6px;font-size:24px}
.note{color:#a9c9d6;margin:4px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;max-width:1200px;margin:0 auto}
.card{background:#12324a;border:1px solid #2c5876;border-radius:14px;padding:12px;overflow-wrap:anywhere}
.card.miss{border-color:#8a5a00}
.photo{aspect-ratio:4/3;background:#06131e;border-radius:10px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.photo img{width:100%;height:100%;object-fit:contain}
.none{color:#ffc75f;padding:16px;text-align:center}
h2{margin:10px 0 2px;font-size:19px}
h3{margin:10px 0 4px;font-size:15px;color:#4fe3d3}
.sci{margin:0;color:#a9c9d6}
.status{margin:6px 0;font-weight:700}
.why{color:#ffc75f;margin:4px 0}
dl{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:6px 0;font-size:14px}
dt{color:#a9c9d6}dd{margin:0}
a{color:#7fdcff}
.alts{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:6px;font-size:13px}
.alts li{display:flex;gap:8px;align-items:center}
.alts img{width:96px;height:72px;object-fit:cover;border-radius:6px;flex:none}
details{font-size:13px;color:#a9c9d6;margin-top:6px}
</style>
</head>
<body>
<header>
<h1>Duyệt ảnh thật của loài (${have}/${report.entries.length} loài có ảnh)</h1>
<p class="note">Sinh tự động bởi <code>scripts/images/fetch-species-images.ts</code> lúc ${esc(report.generatedAt)}. Chỉ nhận giấy phép CC0, Public Domain, CC BY, CC BY-SA.</p>
<p class="note">Người duyệt: kiểm tra ảnh đúng loài, tác giả và giấy phép trên trang nguồn; đúng thì đặt <code>"verifiedByHuman": true</code> cho loài đó trong <code>src/themes/bien-viet/image-credits.json</code> (chạy lại script sẽ không tải lại loài đã duyệt). Ảnh ứng viên khác chỉ xem được trên máy đã chạy script (thư mục <code>scripts/images/.cache/</code> không đưa vào git) – luôn có link tới trang gốc.</p>
</header>
<main class="grid">
${cards}
</main>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Giới hạn tần suất (≤ 1 request/giây cho mỗi máy chủ)
// ---------------------------------------------------------------------------

export class RateLimiter {
  private next = new Map<string, number>();
  constructor(
    private minGapMs = 1100,
    private now: () => number = Date.now,
    private sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
  ) {}
  /** Chờ tới lượt của máy chủ `host` rồi giữ chỗ cho lượt sau. */
  async wait(host: string): Promise<void> {
    const t = this.now();
    const at = Math.max(t, this.next.get(host) ?? 0);
    this.next.set(host, at + this.minGapMs);
    if (at > t) await this.sleep(at - t);
  }
}

/** Thời gian chờ trước lần thử lại thứ `attempt` (1, 2, 3…): theo Retry-After nếu có (tối đa 60 s), không thì 3 s, 10 s, 30 s. */
export function retryDelayMs(attempt: number, retryAfter?: string | null): number {
  const ra = retryAfter ? Number(retryAfter) : NaN;
  if (Number.isFinite(ra) && ra >= 0) return Math.min(60, ra) * 1000;
  return [3000, 10000, 30000][Math.min(attempt, 3) - 1] ?? 30000;
}
