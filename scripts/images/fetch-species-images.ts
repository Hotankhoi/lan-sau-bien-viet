/**
 * Tải ẢNH THẬT có giấy phép mở cho từng loài (mục 5.9). Chạy tay, KHÔNG chạy lúc build:
 *
 *   npx tsx scripts/images/fetch-species-images.ts                 → mọi loài hợp lệ
 *   npx tsx scripts/images/fetch-species-images.ts --only rua_xanh → chỉ một loài (có thể lặp lại/ngăn bằng dấu phẩy)
 *   npx tsx scripts/images/fetch-species-images.ts --html-only     → chỉ dựng lại docs/DUYET_ANH.html
 *
 * Nguồn 1: iNaturalist (taxa → taxon_photos rồi default_photo); nguồn 2: Wikimedia Commons (thể loại đúng tên loài,
 * rồi tìm kiếm). Chỉ nhận CC0 / Public Domain / CC BY / CC BY-SA (src/core/license.ts) và tên khớp CHÍNH XÁC bậc loài
 * (src/core/sciName.ts). Tối đa 1 request/giây cho mỗi máy chủ; lỗi tạm thời thì chờ rồi thử lại 3 lần.
 *
 * Ảnh tải về là dữ liệu không tin cậy: chỉ lưu vào scripts/images/.cache/ (đã gitignore), chỉ xử lý bằng sharp.
 * Kết quả: public/species/<id>.webp (800 px) + <id>-thumb.webp (240 px, < 30 KB), src/themes/bien-viet/image-credits.json,
 * scripts/images/report.json (ứng viên + lý do thiếu ảnh), docs/DUYET_ANH.html (trang duyệt cho người thật).
 * Loài đã có `verifiedByHuman: true` không bao giờ bị tải lại.
 */
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSpeciesLevelName } from '../../src/core/sciName';
import type { ImageCredit } from '../../src/core/types';
import {
  MAX_CANDIDATES,
  RateLimiter,
  USER_AGENT,
  buildCredit,
  commonsCandidates,
  inatCandidates,
  inatPickTaxon,
  mergeCandidates,
  renderReviewHtml,
  retryDelayMs,
  type Candidate,
  type Picked,
  type Report,
  type ReportEntry,
} from './lib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CACHE = join(ROOT, 'scripts', 'images', '.cache');
const OUT_DIR = join(ROOT, 'public', 'species');
const CREDITS = join(ROOT, 'src', 'data', 'image-credits.json');
const REPORT = join(ROOT, 'scripts', 'images', 'report.json');
const REVIEW = join(ROOT, 'docs', 'DUYET_ANH.html');
const INAT = 'https://api.inaturalist.org/v1';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const MAX_BYTES = 25 * 1024 * 1024;
const THUMB_MAX = 30_000;

interface SpeciesLite {
  id: string;
  nameVi: string;
  nameSci: string;
}

/** Ảnh bị loại tay: trang nguồn → lý do (khóa bắt đầu bằng "_" là ghi chú) */
const EXCLUDED: Record<string, string> = Object.fromEntries(Object.entries(readJson<Record<string, string>>(join(ROOT, 'scripts', 'images', 'exclude.json'), {})).filter(([k]) => !k.startsWith('_')));

const limiter = new RateLimiter(1100);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class HttpError extends Error {
  constructor(
    public status: number,
    url: string,
  ) {
    super(`HTTP ${status} ${url}`);
  }
}

/** GET có giới hạn tần suất theo máy chủ + thử lại khi lỗi mạng / 429 / 5xx. */
async function get(url: string, accept: string): Promise<Response> {
  const host = new URL(url).host;
  for (let attempt = 0; ; attempt++) {
    await limiter.wait(host);
    let res: Response | null = null;
    let err: unknown = null;
    try {
      res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: accept }, redirect: 'follow', signal: AbortSignal.timeout(30_000) });
    } catch (e) {
      err = e;
    }
    if (res && res.ok) return res;
    const retryable = !res || res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= 3) throw res ? new HttpError(res.status, url) : err;
    const wait = retryDelayMs(attempt + 1, res?.headers.get('retry-after'));
    console.log(`   … ${res ? `HTTP ${res.status}` : 'lỗi mạng'} – chờ ${Math.round(wait / 1000)} s rồi thử lại (${attempt + 1}/3)`);
    await sleep(wait);
  }
}

async function getJson(url: string): Promise<unknown> {
  const res = await get(url, 'application/json');
  return res.json();
}

/** Tải ảnh (dữ liệu không tin cậy) → Buffer, kiểm tra loại + dung lượng. */
async function getImage(url: string): Promise<Buffer> {
  const res = await get(url, 'image/jpeg,image/png,image/webp');
  const type = res.headers.get('content-type') ?? '';
  if (!/^image\/(jpeg|png|webp)/i.test(type)) throw new Error(`không phải ảnh (${type})`);
  const len = Number(res.headers.get('content-length') ?? 0);
  if (len > MAX_BYTES) throw new Error('ảnh quá lớn');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_BYTES || buf.length < 1000) throw new Error('dung lượng ảnh bất thường');
  return buf;
}

// ---------------------------------------------------------------------------
// Nguồn
// ---------------------------------------------------------------------------

async function fromInat(sci: string): Promise<Picked> {
  const search = (await getJson(`${INAT}/taxa?${new URLSearchParams({ q: sci, per_page: '10' })}`)) as { results?: unknown };
  const taxon = inatPickTaxon(search?.results, sci);
  if (!taxon) return { ok: [], rejected: [{ source: 'inaturalist', ref: sci, reason: 'không có taxon bậc loài trùng khớp chính xác' }] };
  const detail = (await getJson(`${INAT}/taxa/${taxon.id}`)) as { results?: unknown[] };
  return inatCandidates(detail?.results?.[0], sci);
}

const COMMONS_PROPS = {
  format: 'json',
  prop: 'imageinfo',
  iiprop: 'url|extmetadata|mime|size',
  iiurlwidth: '1280',
  iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Categories|Assessments',
  iiextmetadatalanguage: 'en',
};

async function fromCommons(sci: string): Promise<Picked> {
  const cat = (await getJson(`${COMMONS}?${new URLSearchParams({ action: 'query', generator: 'categorymembers', gcmtitle: `Category:${sci}`, gcmtype: 'file', gcmlimit: '50', ...COMMONS_PROPS })}`)) as {
    query?: { pages?: unknown };
  };
  const a = commonsCandidates(cat?.query?.pages, sci);
  if (a.ok.length >= MAX_CANDIDATES) return a;
  const s = (await getJson(`${COMMONS}?${new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: `"${sci}" filetype:bitmap`, gsrnamespace: '6', gsrlimit: '30', ...COMMONS_PROPS })}`)) as {
    query?: { pages?: unknown };
  };
  const b = commonsCandidates(s?.query?.pages, sci);
  const seen = new Set(a.ok.map((c) => c.sourceUrl));
  const ok = [...a.ok, ...b.ok.filter((c) => !seen.has(c.sourceUrl))].sort((x, y) => y.score - x.score);
  const refs = new Set<string>();
  const rejected = [...a.rejected, ...b.rejected].filter((r) => !refs.has(r.ref) && refs.add(r.ref));
  return { ok, rejected };
}

// ---------------------------------------------------------------------------
// Xử lý ảnh (chỉ bằng sharp)
// ---------------------------------------------------------------------------

async function toWebp(buf: Buffer, px: number, quality: number): Promise<Buffer> {
  return sharp(buf, { failOn: 'error', limitInputPixels: 120_000_000 }).rotate().resize({ width: px, height: px, fit: 'inside', withoutEnlargement: true }).webp({ quality, effort: 5 }).toBuffer();
}

async function checkImage(buf: Buffer): Promise<void> {
  const meta = await sharp(buf, { failOn: 'error', limitInputPixels: 120_000_000 }).metadata();
  if (!meta.format || !['jpeg', 'png', 'webp'].includes(meta.format)) throw new Error(`định dạng lạ: ${meta.format}`);
  if (!meta.width || !meta.height || Math.min(meta.width, meta.height) < 300) throw new Error('ảnh quá nhỏ');
}

async function writeMain(id: string, buf: Buffer) {
  const big = await toWebp(buf, 800, 80);
  let q = 72;
  let thumb = await toWebp(buf, 240, q);
  while (thumb.length >= THUMB_MAX && q > 30) {
    q -= 8;
    thumb = await toWebp(buf, 240, q);
  }
  if (thumb.length >= THUMB_MAX) throw new Error('không nén được ảnh nhỏ dưới 30 KB');
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, `${id}.webp`), big);
  writeFileSync(join(OUT_DIR, `${id}-thumb.webp`), thumb);
  return { big: big.length, thumb: thumb.length };
}

// ---------------------------------------------------------------------------
// Chạy
// ---------------------------------------------------------------------------

function readJson<T>(path: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function removeImages(id: string) {
  rmSync(join(OUT_DIR, `${id}.webp`), { force: true });
  rmSync(join(OUT_DIR, `${id}-thumb.webp`), { force: true });
}

async function processSpecies(sp: SpeciesLite, prev: ImageCredit | undefined): Promise<{ entry: ReportEntry; credit?: ImageCredit; keepPrev?: boolean }> {
  const base: ReportEntry = { id: sp.id, nameVi: sp.nameVi, nameSci: sp.nameSci, status: 'none', candidates: [], rejectedCount: { inaturalist: 0, wikimedia: 0 }, rejectedSample: [] };
  if (prev?.verifiedByHuman) {
    console.log(`✔ ${sp.id}: đã được người duyệt – giữ nguyên`);
    return { entry: { ...base, status: 'kept_verified' }, credit: prev };
  }
  if (!isSpeciesLevelName(sp.nameSci)) {
    console.log(`⤼ ${sp.id}: bỏ qua – "${sp.nameSci}" không phải tên bậc loài`);
    return { entry: { ...base, status: 'skipped_not_species', reason: `Tên khoa học "${sp.nameSci}" không ở bậc loài (chi/họ/"sp.") → không thể tìm ảnh đúng loài. Cần nhóm xác định loài cụ thể.` } };
  }
  console.log(`→ ${sp.id} (${sp.nameSci})`);
  let inat: Picked;
  let commons: Picked = { ok: [], rejected: [] };
  try {
    inat = await fromInat(sp.nameSci);
    if (inat.ok.length < MAX_CANDIDATES) commons = await fromCommons(sp.nameSci);
  } catch (e) {
    console.log(`   ✗ lỗi API: ${String(e)}`);
    return { entry: { ...base, status: 'error', reason: `Lỗi khi gọi API: ${String(e)}` }, credit: prev, keepPrev: true };
  }
  const rejected = [...inat.rejected, ...commons.rejected];
  base.rejectedCount = { inaturalist: inat.rejected.length, wikimedia: commons.rejected.length };
  base.rejectedSample = rejected.slice(0, 8).map((r) => `${r.source === 'inaturalist' ? 'iNat' : 'Commons'} · ${r.ref} – ${r.reason}`);
  // ghép: ảnh chính ưu tiên iNat; Commons bổ sung ứng viên phụ cho người duyệt
  // bỏ các ảnh đã bị loại tay (scripts/images/exclude.json: xác chết, máu… không phù hợp học sinh)
  const excluded = (c: Candidate) => {
    const why = EXCLUDED[c.sourceUrl];
    if (why) base.rejectedSample.push(`${c.source === 'inaturalist' ? 'iNat' : 'Commons'} · ${c.sourceUrl} – loại tay: ${why}`);
    return !!why;
  };
  const pool = mergeCandidates(
    inat.ok.filter((c) => !excluded(c)),
    commons.ok.filter((c) => !excluded(c)),
    MAX_CANDIDATES + 3,
  );
  const chosen: Candidate[] = [];
  let mainBuf: Buffer | null = null;
  const dir = join(CACHE, sp.id);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const previews: (string | undefined)[] = [];
  for (const c of pool) {
    if (chosen.length >= MAX_CANDIDATES) break;
    try {
      const buf = await getImage(c.imageUrl);
      await checkImage(buf);
      const n = chosen.length + 1;
      writeFileSync(join(dir, `cand-${n}.bin`), buf);
      writeFileSync(join(dir, `cand-${n}.webp`), await toWebp(buf, 320, 70));
      previews.push(`scripts/images/.cache/${sp.id}/cand-${n}.webp`);
      if (!mainBuf) mainBuf = buf;
      chosen.push(c);
    } catch (e) {
      console.log(`   ✗ bỏ ứng viên ${c.sourceUrl}: ${String(e)}`);
      base.rejectedSample.push(`${c.source === 'inaturalist' ? 'iNat' : 'Commons'} · ${c.sourceUrl} – tải/đọc ảnh lỗi: ${String(e)}`);
    }
  }
  base.candidates = chosen.map((c, i) => ({ source: c.source, sourceUrl: c.sourceUrl, author: c.author, license: c.license, licenseCode: c.licenseCode, licenseUrl: c.licenseUrl, title: c.title, preview: previews[i] }));
  if (!mainBuf || !chosen.length) {
    removeImages(sp.id);
    console.log(`   ⚠ không có ảnh hợp lệ (${rejected.length} ứng viên bị loại)`);
    return {
      entry: {
        ...base,
        status: 'none',
        reason: `Không có ảnh nào đạt điều kiện (giấy phép CC0/PD/CC BY/CC BY-SA, đúng tên loài, ảnh chụp thật). iNaturalist loại ${inat.rejected.length}, Commons loại ${commons.rejected.length}.`,
      },
    };
  }
  const sizes = await writeMain(sp.id, mainBuf);
  const credit = buildCredit(sp.id, chosen[0], new Date().toISOString());
  console.log(`   ✔ ${chosen[0].source} · ${chosen[0].license} · ${Math.round(sizes.big / 1024)} KB + thumb ${Math.round(sizes.thumb / 1024)} KB (${chosen.length} ứng viên)`);
  return { entry: { ...base, status: 'ok' }, credit };
}

function writeOutputs(species: SpeciesLite[], credits: Map<string, ImageCredit>, report: Report) {
  const ordered = species.map((s) => credits.get(s.id)).filter((c): c is ImageCredit => !!c);
  writeFileSync(CREDITS, JSON.stringify(ordered, null, 2) + '\n');
  const entries = new Map(report.entries.map((e) => [e.id, e]));
  report.entries = species.map((s) => entries.get(s.id)).filter((e): e is ReportEntry => !!e);
  writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n');
  writeFileSync(REVIEW, renderReviewHtml(report, ordered));
}

async function main() {
  const args = process.argv.slice(2);
  const only = new Set<string>();
  args.forEach((a, i) => {
    if (a === '--only' && args[i + 1]) args[i + 1].split(',').forEach((x) => x.trim() && only.add(x.trim()));
  });
  const species = readJson<SpeciesLite[]>(join(ROOT, 'src', 'data', 'species.json'), []);
  if (!species.length) throw new Error('Không đọc được src/themes/bien-viet/species.json');
  for (const id of only) if (!species.some((s) => s.id === id)) throw new Error(`Không có loài "${id}"`);
  const credits = new Map(readJson<ImageCredit[]>(CREDITS, []).map((c) => [c.speciesId, c]));
  const report = readJson<Report>(REPORT, { generatedAt: '', entries: [] });

  if (args.includes('--html-only')) {
    writeOutputs(species, credits, report);
    console.log('✔ đã dựng lại docs/DUYET_ANH.html');
    return;
  }

  mkdirSync(CACHE, { recursive: true });
  const todo = species.filter((s) => !only.size || only.has(s.id));
  const entries = new Map(report.entries.map((e) => [e.id, e]));
  for (const sp of todo) {
    const r = await processSpecies(sp, credits.get(sp.id));
    entries.set(sp.id, r.entry);
    if (r.credit) credits.set(sp.id, r.credit);
    else if (!r.keepPrev) credits.delete(sp.id);
    // ghi dần để dừng giữa chừng vẫn không mất kết quả
    writeOutputs(species, credits, { generatedAt: new Date().toISOString(), entries: [...entries.values()] });
  }
  // dọn ảnh mồ côi (không có mục ghi nguồn)
  const ok = [...credits.values()].length;
  for (const sp of species) if (!credits.has(sp.id) && existsSync(join(OUT_DIR, `${sp.id}.webp`))) removeImages(sp.id);
  console.log(`\nXong: ${ok}/${species.length} loài có ảnh. Xem docs/DUYET_ANH.html và scripts/images/report.json`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
