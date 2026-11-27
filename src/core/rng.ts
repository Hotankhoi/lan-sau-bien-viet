/** Số ngẫu nhiên có seed (mục 4.3). Logic thuần – không phụ thuộc Phaser/DOM. */

/** PRNG mulberry32: trả về hàm sinh số trong [0, 1). Cùng seed → cùng dãy số. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Băm chuỗi/số thành seed 32 bit (FNV-1a). */
export function hashSeed(...parts: (string | number)[]): number {
  let h = 0x811c9dc5;
  const s = parts.join('|');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Xáo trộn (Fisher–Yates) – trả về mảng mới, không sửa mảng gốc. */
export function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Chọn ngẫu nhiên có trọng số; mảng rỗng → undefined. */
export function weightedPick<T>(items: readonly T[], weight: (x: T) => number, rand: () => number): T | undefined {
  const total = items.reduce((s, x) => s + Math.max(0, weight(x)), 0);
  if (!items.length || total <= 0) return items[0];
  let k = rand() * total;
  for (const x of items) {
    k -= Math.max(0, weight(x));
    if (k < 0) return x;
  }
  return items[items.length - 1];
}

/** Chọn n phần tử khác nhau (theo trọng số) – dùng cho nhiệm vụ hằng ngày. */
export function pickDistinct<T>(items: readonly T[], n: number, weight: (x: T) => number, rand: () => number): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < n && pool.length) {
    const x = weightedPick(pool, weight, rand)!;
    out.push(x);
    pool.splice(pool.indexOf(x), 1);
  }
  return out;
}
