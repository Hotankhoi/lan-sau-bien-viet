/**
 * Ảnh chụp bản nét (IndexedDB trên máy người chơi). Bộ lưu chính (localStorage) chỉ giữ ảnh nhỏ như trước, nên không lo đầy
 * bộ nhớ; ảnh nét chỉ để xem. Ảnh nét gắn với đúng ảnh nhỏ đang lưu (photoSig) – khác nhau thì bỏ, dùng ảnh nhỏ.
 * Trình duyệt chặn IndexedDB: ảnh nét chỉ giữ trong phiên chơi. Không có thông tin cá nhân, không gửi đi đâu.
 */
import { photoSig } from '../core/photoTiles';
import { TEST_MODE } from './testFlag';

const DB = 'lan-sau-photos-v1' + (TEST_MODE ? '_test' : '');
const STORE = 'photos';

interface Row {
  sig: string;
  blob: Blob;
}

const mem = new Map<string, { sig: string; url: string }>();

let dbP: Promise<IDBDatabase | null> | null = null;
function db(): Promise<IDBDatabase | null> {
  dbP ??= new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbP;
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const d = await db();
  if (!d) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = d.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => resolve(undefined);
      tx.onabort = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

function remember(id: string, sig: string, blob: Blob): string {
  const old = mem.get(id);
  const url = URL.createObjectURL(blob);
  mem.set(id, { sig, url });
  if (old) setTimeout(() => URL.revokeObjectURL(old.url), 60_000);
  return url;
}

function dataUrlToBlob(url: string): Blob | null {
  const m = /^data:([^;,]+);base64,/.exec(url);
  if (!m) return null;
  try {
    const bin = atob(url.slice(m[0].length));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: m[1] });
  } catch {
    return null;
  }
}

export const PhotoStore = {
  /** Cất ảnh nét của loài, đi cùng ảnh nhỏ `thumb` vừa ghi vào bộ lưu. */
  put(id: string, thumb: string, hdUrl: string): Promise<unknown> {
    const blob = dataUrlToBlob(hdUrl);
    if (!blob) return Promise.resolve();
    const sig = photoSig(thumb);
    remember(id, sig, blob);
    const row: Row = { sig, blob };
    return run('readwrite', (s) => s.put(row, id));
  },
  /** Địa chỉ ảnh nét đi cùng ảnh nhỏ `thumb`; không có → null. */
  async get(id: string, thumb: string): Promise<string | null> {
    const sig = photoSig(thumb);
    const m = mem.get(id);
    if (m) return m.sig === sig ? m.url : null;
    const row = (await run('readonly', (s) => s.get(id))) as Row | undefined;
    const again = mem.get(id);
    if (again) return again.sig === sig ? again.url : null;
    if (!row || row.sig !== sig || !(row.blob instanceof Blob)) return null;
    return remember(id, sig, row.blob);
  },
  /** Xóa hết ảnh nét (khi người chơi xóa tiến trình). */
  clear(): Promise<unknown> {
    for (const m of mem.values()) URL.revokeObjectURL(m.url);
    mem.clear();
    return run('readwrite', (s) => s.clear());
  },
};
