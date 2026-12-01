/**
 * Lưu tiến trình vào localStorage. Mọi thao tác có try/catch: nếu trình duyệt chặn storage
 * (chế độ ẩn danh, chính sách trường học…), game vẫn chạy bình thường, chỉ không lưu.
 * Định dạng + chuyển đổi phiên bản: src/core/save.ts (logic thuần, có test).
 */
import { defaultSave as coreDefault, migrate } from '../core/save';
import type { SaveData as CoreSaveData, SpeciesRecord as CoreSpeciesRecord } from '../core/types';
import { PhotoStore } from './PhotoStore';
import { TEST_MODE } from './testFlag';

export type SaveData = CoreSaveData;
export type SpeciesRecord = CoreSpeciesRecord;

/**
 * Giữ nguyên tên khóa cũ để đọc được tiến trình của người chơi hiện tại; dữ liệu bên trong ghi `version`.
 * Chế độ kiểm thử (?test=1) dùng khóa riêng – tiến trình thật không bị đọc hay ghi đè.
 */
export const SAVE_KEY_REAL = 'lan-sau-save-v1';
const KEY = TEST_MODE ? SAVE_KEY_REAL + '_test' : SAVE_KEY_REAL;

export function defaultSave(): SaveData {
  return coreDefault();
}

let storageOk = true;
/** đã có dữ liệu lưu từ trước (false = lần đầu mở) */
let hadStored = false;
let data: SaveData = load();
const listeners = new Set<() => void>();

function load(): SaveData {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    hadStored = true;
    return migrate(JSON.parse(raw));
  } catch {
    storageOk = false;
    return defaultSave();
  }
}

/** Xin trình duyệt giữ dữ liệu lâu dài (không bắt buộc thành công). */
function requestPersist() {
  try {
    const st = (navigator as Navigator & { storage?: StorageManager }).storage;
    if (st?.persist) st.persist().catch(() => {});
  } catch {
    /* bỏ qua */
  }
}
requestPersist();

export const Save = {
  get data(): SaveData {
    return data;
  },
  get available(): boolean {
    return storageOk;
  },
  /** true nếu lúc mở game đã có dữ liệu lưu */
  get hadStored(): boolean {
    return hadStored;
  },
  /** Thay toàn bộ dữ liệu (chế độ kiểm thử, khôi phục từ mã sao lưu). Dữ liệu được migrate trước khi dùng. */
  replace(d: SaveData): void {
    data = migrate(d);
    Save.persist();
  },
  persist(): void {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
      storageOk = true;
    } catch {
      // có thể đầy bộ nhớ vì ảnh: thử bỏ bớt ảnh cũ rồi lưu lại
      try {
        const lite = { ...data, species: Object.fromEntries(Object.entries(data.species).map(([k, v]) => [k, { ...v, photo: undefined }])) };
        window.localStorage.setItem(KEY, JSON.stringify(lite));
      } catch {
        storageOk = false;
      }
    }
    listeners.forEach((fn) => fn());
  },
  update(fn: (d: SaveData) => void): void {
    fn(data);
    Save.persist();
  },
  reset(): void {
    data = defaultSave();
    void PhotoStore.clear();
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* bỏ qua */
    }
    listeners.forEach((fn) => fn());
  },
  onChange(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  level(upgrade: string): number {
    return data.upgrades[upgrade] ?? 0;
  },
  discovered(id: string): boolean {
    return !!data.species[id];
  },
  discoveredCount(filter?: (id: string) => boolean): number {
    return Object.keys(data.species).filter((k) => !filter || filter(k)).length;
  },
};
