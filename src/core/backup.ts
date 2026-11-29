/**
 * Mã sao lưu tiến trình (mục 5.1) – LUỒNG A sở hữu file này.
 * Định dạng: "LSBV<phiên bản>.<payload base64url>.<crc32 8 ký tự hex>"
 *   payload = JSON → UTF-8 (TextEncoder) → base64url. KHÔNG dùng btoa trực tiếp trên chuỗi có tiếng Việt.
 *   checksum = CRC32 (IEEE) của chính chuỗi payload (các ký tự base64url, mã ASCII).
 * Mã chỉ chứa tiến trình chơi (loài đã ghi nhận, điểm, cài đặt…) – game không lưu tên hay thông tin cá nhân nào.
 */
import { BACKUP_PREFIX, SAVE_VERSION, type BackupResult, type SaveData } from './types';
import { migrate, versionOf } from './save';

// ---------------------------------------------------------------------------
// CRC32 (IEEE 802.3, đa thức đảo 0xEDB88320)
// ---------------------------------------------------------------------------

let CRC_TABLE: Uint32Array | null = null;
function crcTable(): Uint32Array {
  if (CRC_TABLE) return CRC_TABLE;
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  CRC_TABLE = t;
  return t;
}

/** CRC32 (IEEE) của dãy byte – số nguyên không dấu 32 bit. crc32("123456789") = 0xCBF43926. */
export function crc32(bytes: Uint8Array): number {
  const t = crcTable();
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = t[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** CRC32 dạng 8 ký tự hex thường. */
export function crc32Hex(bytes: Uint8Array): string {
  return crc32(bytes).toString(16).padStart(8, '0');
}

// ---------------------------------------------------------------------------
// base64url (RFC 4648 §5, không có dấu "=") – tự viết bảng mã để chạy được cả trình duyệt lẫn Node
// ---------------------------------------------------------------------------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64_INV = (() => {
  const inv = new Int16Array(128).fill(-1);
  for (let i = 0; i < B64.length; i++) inv[B64.charCodeAt(i)] = i;
  return inv;
})();

/** Dãy byte → base64url. */
export function bytesToBase64url(bytes: Uint8Array): string {
  const out: string[] = [];
  let chunk = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    chunk += B64[(n >>> 18) & 63] + B64[(n >>> 12) & 63] + B64[(n >>> 6) & 63] + B64[n & 63];
    if (chunk.length >= 8192) {
      out.push(chunk);
      chunk = '';
    }
  }
  const rest = bytes.length - i;
  if (rest === 1) {
    const n = bytes[i] << 16;
    chunk += B64[(n >>> 18) & 63] + B64[(n >>> 12) & 63];
  } else if (rest === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    chunk += B64[(n >>> 18) & 63] + B64[(n >>> 12) & 63] + B64[(n >>> 6) & 63];
  }
  out.push(chunk);
  return out.join('');
}

/** base64url → dãy byte. Ném lỗi nếu có ký tự lạ hoặc độ dài không hợp lệ. */
export function base64urlToBytes(s: string): Uint8Array {
  if (s.length % 4 === 1) throw new Error('base64url: độ dài không hợp lệ');
  const full = Math.floor(s.length / 4);
  const rest = s.length % 4;
  const out = new Uint8Array(full * 3 + (rest ? rest - 1 : 0));
  const val = (k: number) => {
    const c = s.charCodeAt(k);
    const v = c < 128 ? B64_INV[c] : -1;
    if (v < 0) throw new Error('base64url: ký tự không hợp lệ');
    return v;
  };
  let o = 0;
  let i = 0;
  for (let g = 0; g < full; g++, i += 4) {
    const n = (val(i) << 18) | (val(i + 1) << 12) | (val(i + 2) << 6) | val(i + 3);
    out[o++] = (n >>> 16) & 255;
    out[o++] = (n >>> 8) & 255;
    out[o++] = n & 255;
  }
  if (rest === 2) {
    const n = (val(i) << 18) | (val(i + 1) << 12);
    out[o++] = (n >>> 16) & 255;
  } else if (rest === 3) {
    const n = (val(i) << 18) | (val(i + 1) << 12) | (val(i + 2) << 6);
    out[o++] = (n >>> 16) & 255;
    out[o++] = (n >>> 8) & 255;
  }
  return out;
}

/** Chuỗi bất kỳ (có tiếng Việt, emoji) → UTF-8 → base64url. */
export function utf8ToBase64url(s: string): string {
  return bytesToBase64url(new TextEncoder().encode(s));
}

/** base64url → chuỗi. Ném lỗi nếu sai định dạng base64url hoặc không phải UTF-8 hợp lệ. */
export function base64urlToUtf8(s: string): string {
  return new TextDecoder('utf-8', { fatal: true }).decode(base64urlToBytes(s));
}

const ascii = (s: string) => {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
  return b;
};

// ---------------------------------------------------------------------------
// Mã sao lưu
// ---------------------------------------------------------------------------

export interface EncodeOptions {
  /** bỏ ảnh chụp để mã ngắn (dán/sao chép được); file .txt có thể giữ ảnh */
  stripPhotos?: boolean;
}

/** Bản sao dữ liệu đã bỏ ảnh chụp (mọi trường khác giữ nguyên). */
export function withoutPhotos(data: SaveData): SaveData {
  const species: SaveData['species'] = {};
  for (const [id, rec] of Object.entries(data.species)) {
    const { photo, ...rest } = rec;
    void photo;
    species[id] = rest;
  }
  return { ...data, species };
}

/** SaveData → mã sao lưu "LSBV<v>.<payload>.<crc>". */
export function encodeBackup(data: SaveData, opts: EncodeOptions = {}): string {
  const src = opts.stripPhotos ? withoutPhotos(data) : data;
  const payload = utf8ToBase64url(JSON.stringify(src));
  return `${BACKUP_PREFIX}${SAVE_VERSION}.${payload}.${crc32Hex(ascii(payload))}`;
}

/** checksum chỉ nhận hex thường (đúng như encodeBackup ghi) → sửa bất kỳ ký tự nào cũng bị phát hiện */
const CODE_RE = new RegExp(`^${BACKUP_PREFIX}(\\d{1,4})\\.([A-Za-z0-9_-]+)\\.([0-9a-f]{8})$`);

/**
 * Mã sao lưu → SaveData (đã migrate). Không bao giờ ném lỗi.
 * Mã sai/hỏng/phiên bản mới hơn → { ok: false, error } – người gọi KHÔNG ghi đè gì.
 * Thứ tự kiểm tra: rỗng → định dạng → phiên bản (tiền tố) → checksum → giải mã JSON → phiên bản (bên trong) → migrate.
 */
export function decodeBackup(code: string): BackupResult {
  try {
    // dán từ tin nhắn/tài liệu có thể bị xuống dòng, thêm dấu cách → bỏ mọi khoảng trắng
    const clean = String(code ?? '').replace(/\s+/g, '');
    if (!clean) return { ok: false, error: 'empty' };
    const m = CODE_RE.exec(clean);
    if (!m) return { ok: false, error: 'format' };
    const version = Number(m[1]);
    if (!(version >= 1)) return { ok: false, error: 'format' };
    if (version > SAVE_VERSION) return { ok: false, error: 'version_newer' };
    const payload = m[2];
    if (crc32Hex(ascii(payload)) !== m[3]) return { ok: false, error: 'checksum' };
    let raw: unknown;
    try {
      raw = JSON.parse(base64urlToUtf8(payload));
    } catch {
      return { ok: false, error: 'decode' };
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'decode' };
    const inner = versionOf(raw);
    if (inner > SAVE_VERSION) return { ok: false, error: 'version_newer' };
    // tiền tố không nằm trong checksum → đối chiếu với phiên bản ghi bên trong dữ liệu
    if (inner !== version) return { ok: false, error: 'format' };
    return { ok: true, data: migrate(raw) };
  } catch {
    return { ok: false, error: 'decode' };
  }
}

/** Tên file sao lưu theo ngày giờ máy: "lan-sau-sao-luu-YYYYMMDD.txt" (tiếng Anh: "deep-dive-backup-YYYYMMDD.txt"). */
export function backupFileName(d: Date = new Date(), lang: 'vi' | 'en' = 'vi'): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${lang === 'en' ? 'deep-dive-backup' : 'lan-sau-sao-luu'}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.txt`;
}

/** Tóm tắt một bộ lưu để hiện trước khi khôi phục. */
export interface BackupSummary {
  species: number;
  photos: number;
  green: number;
  greenTotal: number;
  research: number;
  dives: number;
  badges: number;
  streakBest: number;
}

export function summarize(d: SaveData): BackupSummary {
  const recs = Object.values(d.species);
  return {
    species: recs.length,
    photos: recs.filter((r) => !!r.photo).length,
    green: d.green,
    greenTotal: d.greenTotal,
    research: d.research,
    dives: d.stats.dives,
    badges: Object.keys(d.badges).length,
    streakBest: d.streak.best,
  };
}
