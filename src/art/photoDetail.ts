/**
 * Texture nét riêng cho ảnh chụp: hình trong game vẽ vừa cỡ màn hình, còn ảnh chụp phóng to nhiều lần → lúc bấm chụp, vẽ lại từ
 * SVG ở cỡ lớn những hình nằm trong khung (game đứng hình rất ngắn dưới chớp đèn), thay vào đúng lúc vẽ ảnh rồi trả lại – hình
 * trong game không đổi. Đã vẽ thì giữ lại cho lần chụp sau (có giới hạn bộ nhớ).
 * Thay texture GPU phía sau cùng một khung hình Phaser (toạ độ UV 0..1) nên không đụng kích thước, vị trí, hoạt hình.
 */
import Phaser from 'phaser';
import { detailFactor } from '../core/photoTiles';
import { drawSvg, loadSvg, rasterSource } from './rasterize';

const MAX_DIM = 1400;
/** tổng số điểm ảnh texture nét giữ lại (≈ 4 byte/điểm) */
const BUDGET = { high: 12_000_000, low: 4_000_000 };
/** lợi dưới mức này thì không vẽ lại */
const MIN_GAIN = 1.3;

export interface DetailWant {
  key: string;
  /** mỗi px texture gốc thành bao nhiêu px trong ảnh */
  pxPerTex: number;
}

interface Ready {
  hdKey: string;
  factor: number;
  px: number;
}

const ready = new Map<string, Ready>();

function trim(textures: Phaser.Textures.TextureManager, budget: number, keep: ReadonlySet<string>) {
  let sum = 0;
  for (const r of ready.values()) sum += r.px;
  for (const [key, r] of [...ready]) {
    if (sum <= budget) break;
    if (keep.has(key)) continue;
    ready.delete(key);
    sum -= r.px;
    textures.remove(r.hdKey);
  }
}

/** Vẽ bản nét cho các hình cần (theo thứ tự ưu tiên), dừng khi hết `budgetMs` – hình chưa kịp thì ảnh dùng hình thường. */
export async function prepareDetail(scene: Phaser.Scene, wants: DetailWant[], quality: 'high' | 'low', budgetMs: number): Promise<void> {
  if (scene.game.renderer.type !== Phaser.WEBGL) return;
  const textures = scene.game.textures;
  const keys = new Set(wants.map((w) => w.key));
  const jobs: { key: string; factor: number; w: number; h: number; svg: string }[] = [];
  for (const want of wants) {
    if (jobs.some((j) => j.key === want.key)) continue;
    const src = rasterSource(want.key);
    if (!src) continue;
    const factor = detailFactor(want.pxPerTex, src.w, src.h, MAX_DIM);
    const have = ready.get(want.key);
    if (have) {
      // dùng gần đây → giữ lại lâu hơn
      ready.delete(want.key);
      ready.set(want.key, have);
    }
    if (factor < MIN_GAIN * (have?.factor ?? 1)) continue;
    const w = Math.round(src.w * factor);
    const h = Math.round(src.h * factor);
    jobs.push({ key: want.key, factor, w, h, svg: src.svg(w, h) });
  }
  const t0 = performance.now();
  const imgs = jobs.map((j) => loadSvg(j.svg));
  for (const [i, j] of jobs.entries()) {
    const img = await imgs[i];
    if (!img) continue;
    if (performance.now() - t0 > budgetMs) break;
    const cv = drawSvg(img, j.w, j.h, true);
    const hdKey = `hd:${j.key}`;
    ready.delete(j.key);
    if (textures.exists(hdKey)) textures.remove(hdKey);
    textures.addCanvas(hdKey, cv);
    ready.set(j.key, { hdKey, factor: j.factor, px: j.w * j.h });
  }
  trim(textures, BUDGET[quality], keys);
}

/** Thay mọi bản nét đang có vào; trả về hàm khôi phục (luôn phải gọi). */
export function swapInDetail(scene: Phaser.Scene): () => void {
  const undo: (() => void)[] = [];
  const tm = scene.game.textures;
  if (scene.game.renderer.type === Phaser.WEBGL) {
    for (const [key, r] of ready) {
      if (!tm.exists(key) || !tm.exists(r.hdKey)) continue;
      const base = tm.get(key).source[0];
      const hd = tm.get(r.hdKey).source[0];
      if (!base?.glTexture || !hd?.glTexture) continue;
      const keep = base.glTexture;
      base.glTexture = hd.glTexture;
      undo.push(() => {
        base.glTexture = keep;
      });
    }
  }
  return () => undo.forEach((f) => f());
}
