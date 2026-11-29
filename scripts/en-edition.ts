/**
 * Bản tiếng Anh có địa chỉ riêng <base>en/ (cho người chơi và ban giám khảo nước ngoài – nhận biết ở src/core/lang.ts).
 * Lúc build (plugin trong vite.config.ts): chép index.html đã dựng thành en/index.html với <html lang="en">, tiêu đề và mô tả
 * tiếng Anh (src/data/i18n/en/meta.json) và manifest riêng en/manifest.webmanifest (tên tiếng Anh, start_url <base>en/).
 * Service worker (vite-plugin-pwa quét dist sau khi ghi) cache trước cả en/index.html → bản tiếng Anh cũng chơi được khi mất mạng.
 * Mã JS/CSS dùng chung với bản tiếng Việt (đường dẫn tuyệt đối theo base) – không build hai lần.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export interface EnMeta {
  title: string;
  description: string;
  shortName: string;
}

const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** index.html (bản tiếng Việt đã dựng) → en/index.html. Thiếu chỗ cần thay → ném lỗi (build dừng, không ra bản tiếng Anh nửa vời). */
export function enEditionHtml(html: string, m: EnMeta, base: string): string {
  const steps: [RegExp, (...g: string[]) => string][] = [
    [/<html lang="vi">/, () => '<html lang="en">'],
    [/<title>[^<]*<\/title>/, () => `<title>${escHtml(m.title)}</title>`],
    [/(<meta name="description" content=")[^"]*(")/, (_, a, b) => `${a}${escHtml(m.description)}${b}`],
    [/(<link rel="manifest" href=")[^"]*(")/, (_, a, b) => `${a}${base}en/manifest.webmanifest${b}`],
  ];
  let out = html;
  for (const [re, fn] of steps) {
    if (!re.test(out)) throw new Error(`Bản tiếng Anh: không tìm thấy ${re} trong index.html`);
    out = out.replace(re, fn);
  }
  return out;
}

/** Manifest của bản tiếng Anh: như bản tiếng Việt nhưng tên/mô tả tiếng Anh, start_url và id riêng; ảnh biểu tượng theo đường dẫn tuyệt đối. */
export function enManifest(vi: Record<string, unknown>, m: EnMeta, base: string): Record<string, unknown> {
  const icons = Array.isArray(vi.icons) ? (vi.icons as { src: string }[]).map((i) => ({ ...i, src: /^(\/|https?:)/.test(i.src) ? i.src : `${base}${i.src}` })) : [];
  return { ...vi, id: `${base}en/`, name: m.title, short_name: m.shortName, description: m.description, lang: 'en', start_url: `${base}en/`, icons };
}

/** Chữ của bản tiếng Anh lấy từ file dịch (không viết tay lần nữa). */
export function readEnMeta(root: string, themeDir: string): EnMeta {
  const meta = JSON.parse(readFileSync(join(root, 'src/data/i18n/en/meta.json'), 'utf8')) as { title: string; description: string };
  const species = JSON.parse(readFileSync(join(themeDir, 'species.json'), 'utf8')) as unknown[];
  const shortName = meta.title.split(':')[0].trim();
  return { title: meta.title, description: meta.description.replace('{n}', String(species.length)), shortName };
}

export function englishEdition(opts: { base: string; root: string; themeDir: string; manifest: Record<string, unknown> }): Plugin {
  return {
    name: 'lan-sau-english-edition',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') return this.error('Bản tiếng Anh: không thấy index.html trong bản build');
      const m = readEnMeta(opts.root, opts.themeDir);
      this.emitFile({ type: 'asset', fileName: 'en/index.html', source: enEditionHtml(String(html.source), m, opts.base) });
      this.emitFile({ type: 'asset', fileName: 'en/manifest.webmanifest', source: JSON.stringify(enManifest(opts.manifest, m, opts.base)) });
    },
  };
}
