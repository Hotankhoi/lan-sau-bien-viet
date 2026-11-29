import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { composeSvg } from '../../src/art/contract';
import { findArtFile, hasArtFile, loadArtNode } from './node-art';
import { themeTsconfig } from './with-theme';

const ROOT = process.cwd();
const sample = JSON.parse(readFileSync(join(ROOT, 'src/themes/mau-chu-de/species.json'), 'utf8')) as { id: string; behavior: string; art?: unknown }[];
const byId = (id: string) => sample.find((s) => s.id === id)!;

describe('đọc hình loài bằng Node (công cụ ngoài Vite)', () => {
  it('chọn file theo thứ tự .ts → .svg → .webp → .png', () => {
    expect(findArtFile(ROOT, 'bien-viet', 'ca_ngua_den')?.ext).toBe('ts');
    expect(findArtFile(ROOT, 'mau-chu-de', 'loai_mau_a')?.ext).toBe('svg');
    expect(findArtFile(ROOT, 'mau-chu-de', 'loai_mau_c')?.ext).toBe('png');
    expect(findArtFile(ROOT, 'mau-chu-de', 'khong_co')).toBeNull();
    expect(hasArtFile(ROOT, 'mau-chu-de', 'loai_mau_b')).toBe(true);
  });
  it('dựng CreatureArt từ SVG/PNG của chủ đề mẫu với thông số trong species.json', async () => {
    const a = await loadArtNode(ROOT, 'mau-chu-de', byId('loai_mau_a'));
    expect(a).toMatchObject({ id: 'loai_mau_a', viewBox: [512, 256], animation: 'fish', lengthUnits: 512 });
    expect(composeSvg(a!, { mode: 'card' })).toContain('id="loai_mau_a__than"');
    const b = await loadArtNode(ROOT, 'mau-chu-de', byId('loai_mau_b'));
    expect(b).toMatchObject({ viewBox: [320, 200], animation: 'static' });
    const c = await loadArtNode(ROOT, 'mau-chu-de', byId('loai_mau_c'));
    expect(c).toMatchObject({ viewBox: [384, 192], animation: 'fish' });
    expect(c!.layers[0].svg).toContain('scale(-1 1)'); // "facing": "left"
    expect(c!.layers[0].svg).toContain('data:image/png;base64,');
    expect(await loadArtNode(ROOT, 'mau-chu-de', { id: 'khong_co' })).toBeNull();
  });
  it('hình vẽ bằng code (.ts) của chủ đề mặc định vẫn nạp được', async () => {
    const art = await loadArtNode(ROOT, 'bien-viet', { id: 'ca_ngua_den', behavior: 'static' });
    expect(art?.id).toBe('ca_ngua_den');
    expect(art?.placeholder).toBeFalsy();
  });
});

describe('chạy script với chủ đề khác', () => {
  it('tsconfig tạm kế thừa tsconfig gốc và trỏ @theme sang chủ đề đã chọn', () => {
    const cfg = JSON.parse(themeTsconfig('D:\\repo', 'mau-chu-de'));
    expect(cfg.extends).toBe('D:/repo/tsconfig.json');
    expect(cfg.compilerOptions.paths['@theme/*']).toEqual(['D:/repo/src/themes/mau-chu-de/*']);
  });
});
