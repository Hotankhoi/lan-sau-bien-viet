/**
 * Đọc hình một loài của một chủ đề bằng Node (cho công cụ chạy ngoài Vite: ảnh nhỏ tools/make-thumbs.ts, xem trước
 * tools/art-preview.ts, sinh bài kiểm tra trước/sau). Cùng thứ tự ưu tiên với registry trong game
 * (src/art/species/index.ts): art/<id>.ts → art/<id>.svg → art/<id>.webp → art/<id>.png → null (game dùng hình tạm).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { CreatureArt } from '../../src/art/contract';
import { artFromImage, artFromSvg, ART_FILE_EXTS, parseArtSpec, type ArtFileExt } from '../../src/theme/art-file';

/** File hình sẽ dùng cho loài (đường dẫn tuyệt đối + đuôi), null = chưa có hình. */
export function findArtFile(root: string, themeId: string, id: string): { path: string; ext: 'ts' | ArtFileExt } | null {
  const dir = join(root, 'src', 'themes', themeId, 'art');
  for (const ext of ['ts', ...ART_FILE_EXTS] as const) {
    const p = join(dir, `${id}.${ext}`);
    if (existsSync(p)) return { path: p, ext };
  }
  return null;
}

/** Loài này có hình thật (không phải hình tạm) không – thay cho existsSync(art/<id>.ts). */
export function hasArtFile(root: string, themeId: string, id: string): boolean {
  return findArtFile(root, themeId, id) !== null;
}

/**
 * Dựng CreatureArt của loài. `species` = mục của loài trong species.json (để đọc "behavior" và "art").
 * Không có hình → null.
 */
export async function loadArtNode(root: string, themeId: string, species: { id: string; behavior?: string; art?: unknown }): Promise<CreatureArt | null> {
  const f = findArtFile(root, themeId, species.id);
  if (!f) return null;
  if (f.ext === 'ts') {
    const mod = (await import(pathToFileURL(f.path).href)) as { default?: CreatureArt; art?: CreatureArt };
    return mod.default ?? mod.art ?? null;
  }
  const spec = parseArtSpec(species.art).spec;
  if (f.ext === 'svg') return artFromSvg({ id: species.id, behavior: species.behavior, spec, svg: readFileSync(f.path, 'utf8') });
  const mime = f.ext === 'png' ? 'image/png' : 'image/webp';
  return artFromImage({ id: species.id, behavior: species.behavior, spec, dataUrl: `data:${mime};base64,${readFileSync(f.path).toString('base64')}` });
}
