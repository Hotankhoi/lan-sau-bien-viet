import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { enEditionHtml, enManifest, readEnMeta } from './en-edition';

const ROOT = process.cwd();
const BASE = '/lan-sau-bien-viet/';
const m = readEnMeta(ROOT, join(ROOT, 'src/themes/bien-viet'));
const built = `<!doctype html>
<html lang="vi">
  <head>
    <title>Lặn Sâu: Sổ tay Biển Việt</title>
    <meta name="description" content="Game giáo dục: 46 loài." />
    <script type="module" crossorigin src="/lan-sau-bien-viet/assets/index-x.js"></script>
  <link rel="manifest" href="/lan-sau-bien-viet/manifest.webmanifest"></head>
  <body><div id="game"></div><div id="ui"></div></body>
</html>`;

describe('bản tiếng Anh <base>en/ (scripts/en-edition.ts)', () => {
  it('chữ lấy từ meta.json tiếng Anh, không còn dấu tiếng Việt, đủ số loài', () => {
    const meta = JSON.parse(readFileSync(join(ROOT, 'src/data/i18n/en/meta.json'), 'utf8')) as { title: string };
    const n = (JSON.parse(readFileSync(join(ROOT, 'src/themes/bien-viet/species.json'), 'utf8')) as unknown[]).length;
    expect(m.title).toBe(meta.title);
    expect(m.shortName).toBe('Deep Dive');
    expect(m.description).toContain(`${n} species`);
    expect(m.description).not.toContain('{n}');
    expect(`${m.title} ${m.description}`).not.toMatch(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  });
  it('index.html → en/index.html: lang, tiêu đề, mô tả, manifest; giữ nguyên mã (script, #game, #ui)', () => {
    const en = enEditionHtml(built, m, BASE);
    expect(en).toContain('<html lang="en">');
    expect(en).toContain(`<title>${m.title}</title>`);
    expect(en).toContain('<meta name="description" content="Educational game: ');
    expect(en).toContain(`href="${BASE}en/manifest.webmanifest"`);
    expect(en).toContain('src="/lan-sau-bien-viet/assets/index-x.js"');
    expect(en).toContain('<div id="game"></div><div id="ui"></div>');
    expect(en).not.toContain('Lặn Sâu');
  });
  it('thoát ký tự HTML; thiếu chỗ cần thay → ném lỗi', () => {
    expect(enEditionHtml(built, { title: 'A <b> & "c"', description: '$1 x', shortName: 'A' }, BASE)).toContain('<title>A &lt;b&gt; &amp; &quot;c&quot;</title>');
    expect(enEditionHtml(built, { title: 'A', description: '$1 x', shortName: 'A' }, BASE)).toContain('content="$1 x"');
    expect(() => enEditionHtml(built.replace('<html lang="vi">', '<html>'), m, BASE)).toThrow();
    expect(() => enEditionHtml(built.replace(/<link rel="manifest"[^>]*>/, ''), m, BASE)).toThrow();
  });
  it('manifest tiếng Anh: tên, start_url và id riêng, cùng scope, biểu tượng theo đường dẫn tuyệt đối', () => {
    const vi = { name: 'Lặn Sâu', short_name: 'Lặn Sâu', lang: 'vi', start_url: BASE, scope: BASE, icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] };
    const en = enManifest(vi, m, BASE);
    expect(en).toMatchObject({ name: m.title, short_name: 'Deep Dive', lang: 'en', start_url: `${BASE}en/`, id: `${BASE}en/`, scope: BASE });
    expect(en.icons).toEqual([{ src: `${BASE}icons/icon-192.png`, sizes: '192x192' }]);
  });
});
