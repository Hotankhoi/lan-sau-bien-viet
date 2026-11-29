/**
 * Registry hình sinh vật. Nguồn hình của một loài, theo thứ tự ưu tiên (mục 7 – thêm loài không sửa code):
 *  1. src/themes/<chủ đề>/art/<id>.ts  – hình vẽ bằng code nhiều lớp (CreatureArt, xem src/art/contract.ts)
 *  2. src/themes/<chủ đề>/art/<id>.svg – SVG thường (một lớp thân; engine tự uốn lượn theo kiểu chuyển động)
 *  3. src/themes/<chủ đề>/art/<id>.webp | .png – ảnh nền trong suốt (nhúng vào bản build dạng data URL)
 *  4. hình tạm (src/art/placeholder.ts) – loài chưa có hình
 * Thông số tùy chọn cho 2–3: trường "art" trong species.json (src/theme/art-file.ts – SpeciesArtSpec).
 * File chỉ có hình mà không có loài trong species.json thì bị bỏ qua (npm run check:theme cảnh báo).
 */
import type { CreatureArt } from '../contract';
import { placeholderArt } from '../placeholder';
import { SPECIES_BY_ID } from '../../data/types';
import { artFromImage, artFromSvg, parseArtSpec, pickArtFiles } from '../../theme/art-file';

const modules = import.meta.glob<{ default: CreatureArt }>('@theme/art/*.ts', { eager: true });
/** SVG đọc dạng chuỗi (nhỏ, nằm trong bản build) */
const svgFiles = import.meta.glob<string>('@theme/art/*.svg', { eager: true, query: '?raw', import: 'default' });
/** ảnh đọc dạng data URL base64: đồng bộ như hình vẽ bằng code (SVG vẽ qua thẻ <img>/texture chỉ hiện được ảnh nhúng) */
const imageFiles = import.meta.glob<string>('@theme/art/*.{png,webp}', { eager: true, query: '?inline', import: 'default' });

const registry = new Map<string, CreatureArt>();
for (const mod of Object.values(modules)) {
  if (mod?.default?.id) registry.set(mod.default.id, mod.default);
}

const fileArt = pickArtFiles([...Object.keys(svgFiles), ...Object.keys(imageFiles)]).files;

/** Dựng hình từ file của chủ đề (null = không có file hoặc file hỏng → dùng hình tạm). */
function fromFile(id: string): CreatureArt | null {
  const f = fileArt.get(id);
  const sp = SPECIES_BY_ID.get(id);
  if (!f || !sp) return null;
  const spec = parseArtSpec((sp as { art?: unknown }).art).spec;
  try {
    return f.ext === 'svg' ? artFromSvg({ id, behavior: sp.behavior, spec, svg: svgFiles[f.path] }) : artFromImage({ id, behavior: sp.behavior, spec, dataUrl: imageFiles[f.path] });
  } catch (e) {
    console.warn(String(e), '– dùng hình tạm (chạy npm run check:theme để xem lỗi)');
    return null;
  }
}

export function getArt(id: string): CreatureArt {
  const art = registry.get(id);
  if (art) return art;
  const sp = SPECIES_BY_ID.get(id);
  if (!sp) throw new Error(`Không có loài ${id}`);
  const built = fromFile(id) ?? placeholderArt(sp);
  registry.set(id, built);
  return built;
}

export function hasRealArt(id: string): boolean {
  const a = registry.get(id) ?? (fileArt.has(id) && SPECIES_BY_ID.has(id) ? getArt(id) : undefined);
  return !!a && !a.placeholder;
}
