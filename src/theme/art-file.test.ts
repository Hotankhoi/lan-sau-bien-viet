import { describe, expect, it } from 'vitest';
import { composeSvg, isBending } from '../art/contract';
import { artFileName, artFromImage, artFromSvg, dataUrlHead, defaultAnimation, imageInfo, parseArtSpec, parseSvgFile, pickArtFiles, prefixSvgIds, sanitizeSvg, svgProblems } from './art-file';

/** PNG 1×1 RGBA thật (67 byte) */
const PNG_1x1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function bytes(...parts: (string | number[])[]): Uint8Array {
  const out: number[] = [];
  for (const p of parts)
    if (typeof p === 'string') for (const c of p) out.push(c.charCodeAt(0));
    else out.push(...p);
  while (out.length < 32) out.push(0);
  return new Uint8Array(out);
}

describe('parseArtSpec – trường "art" trong species.json', () => {
  it('không có → mặc định, không lỗi', () => {
    expect(parseArtSpec(undefined)).toEqual({ spec: {}, errors: [] });
    expect(parseArtSpec(null)).toEqual({ spec: {}, errors: [] });
  });
  it('đọc đủ các trường hợp lệ', () => {
    const r = parseArtSpec({ animation: 'eel', lengthUnits: 400, spineY: 100, cycleHz: 1.2, bendAmp: 0, displayLengthPx: 120, facing: 'left' });
    expect(r.errors).toEqual([]);
    expect(r.spec).toEqual({ animation: 'eel', lengthUnits: 400, spineY: 100, cycleHz: 1.2, bendAmp: 0, displayLengthPx: 120, facing: 'left' });
  });
  it('trường sai bị bỏ qua và báo lỗi tiếng Việt', () => {
    const r = parseArtSpec({ animation: 'bay', lengthUnits: -1, bendAmp: 'x', facing: 'up', mau: 1 });
    expect(r.spec).toEqual({});
    expect(r.errors.join('\n')).toMatch(/art\.animation/);
    expect(r.errors.join('\n')).toMatch(/art\.lengthUnits/);
    expect(r.errors.join('\n')).toMatch(/art\.bendAmp/);
    expect(r.errors.join('\n')).toMatch(/art\.facing/);
    expect(r.errors.join('\n')).toMatch(/art\.mau/);
    expect(parseArtSpec('fish').errors).toHaveLength(1);
    expect(parseArtSpec([1]).errors).toHaveLength(1);
  });
  it('kiểu chuyển động mặc định theo hành vi', () => {
    expect(defaultAnimation('static')).toBe('static');
    expect(defaultAnimation('buried')).toBe('static');
    expect(defaultAnimation('camouflage')).toBe('static');
    expect(defaultAnimation('school')).toBe('fish');
    expect(defaultAnimation(undefined)).toBe('fish');
  });
});

describe('chọn file hình', () => {
  it('tên file → id + đuôi', () => {
    expect(artFileName('/src/themes/x/art/loai_mau_a.svg')).toEqual({ id: 'loai_mau_a', ext: 'svg' });
    expect(artFileName('C:\\a\\art\\loai_b.PNG')).toEqual({ id: 'loai_b', ext: 'png' });
    expect(artFileName('art/loai.webp')).toEqual({ id: 'loai', ext: 'webp' });
    expect(artFileName('art/loai.jpg')).toBeNull();
    expect(artFileName('art/loai.ts')).toBeNull();
    expect(artFileName('art/Loài A.svg')).toBeNull();
  });
  it('ưu tiên svg → webp → png, báo id có nhiều file', () => {
    const { files, duplicates } = pickArtFiles(['art/b.png', 'art/a.png', 'art/a.svg', 'art/b.webp', 'art/c.png', 'art/x.jpg']);
    expect(files.get('a')).toEqual({ path: 'art/a.svg', ext: 'svg' });
    expect(files.get('b')).toEqual({ path: 'art/b.webp', ext: 'webp' });
    expect(files.get('c')).toEqual({ path: 'art/c.png', ext: 'png' });
    expect(files.has('x')).toBe(false);
    expect(duplicates).toEqual(['a', 'b']);
  });
});

describe('đọc SVG', () => {
  it('viewBox, nội dung, thuộc tính gốc', () => {
    const p = parseSvgFile(
      '<?xml version="1.0"?>\n<!-- vẽ tay -->\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="400" height="200" viewBox="0 0 400 200" fill="none"><path d="M0 0L10 10"/></svg>',
    );
    if ('error' in p) throw new Error(p.error);
    expect(p.viewBox).toEqual([0, 0, 400, 200]);
    expect(p.inner).toBe('<path d="M0 0L10 10"/>');
    expect(p.carried).toBe('xmlns:xlink="http://www.w3.org/1999/xlink" fill="none"');
  });
  it('không có viewBox thì dùng width/height (px)', () => {
    const p = parseSvgFile('<svg width="300px" height="120"><rect width="10" height="10"/></svg>');
    expect('error' in p ? null : p.viewBox).toEqual([0, 0, 300, 120]);
  });
  it('báo lỗi khi không đọc được khung', () => {
    expect(parseSvgFile('<div></div>')).toHaveProperty('error');
    expect(parseSvgFile('<svg width="50%" height="10"><rect/></svg>')).toHaveProperty('error');
    expect(parseSvgFile('<svg viewBox="0 0 0 10"><rect/></svg>')).toHaveProperty('error');
    expect(parseSvgFile('<svg viewBox="0 0 10 10"/>')).toHaveProperty('error');
  });
  it('làm sạch: bỏ script, foreignObject, sự kiện, tham chiếu ra ngoài', () => {
    const dirty =
      '<script>alert(1)</script><foreignObject><div/></foreignObject><metadata>x</metadata>' +
      '<path onclick="x()" d="M0 0"/><image href="http://a.b/c.png"/><image xlink:href="#ok"/><use href="#g"/>' +
      '<rect style="fill:url(http://x/y)" fill="url(#grad)"/><image href="data:image/png;base64,AAAA"/><style>@import url(x.css); .a{}</style>';
    const s = sanitizeSvg(dirty);
    expect(s).not.toMatch(/script|foreignObject|metadata|onclick|http:/);
    expect(s).toContain('xlink:href="#ok"');
    expect(s).toContain('href="#g"');
    expect(s).toContain('fill="url(#grad)"');
    expect(s).toContain('fill:none');
    expect(s).toContain('data:image/png;base64,AAAA');
    expect(s).not.toContain('@import');
  });
  it('vấn đề của file SVG: lỗi và cảnh báo', () => {
    expect(svgProblems('<svg viewBox="0 0 10 10"><path d="M0 0"/></svg>')).toEqual({ errors: [], warnings: [] });
    const bad = svgProblems('<svg viewBox="0 0 10 10"><script/><image href="anh.png"/><path onload="x" d="M0 0"/></svg>');
    expect(bad.errors.length).toBe(3);
    expect(svgProblems('<svg viewBox="0 0 10 10"><g/></svg>').errors[0]).toMatch(/không có hình/);
    const warn = svgProblems('<svg viewBox="0 0 100 10"><style>.a{}</style><text>A</text><rect/></svg>');
    expect(warn.errors).toEqual([]);
    expect(warn.warnings.length).toBe(3);
  });
  it('thêm tiền tố id và mọi tham chiếu', () => {
    const s = prefixSvgIds('<defs><linearGradient id="g"/><clipPath id=\'c\'/></defs><style>#g{x:1} #gg{}</style><path fill="url(#g)" clip-path="url(\'#c\')"/><use xlink:href="#g"/><path fill="url(#khac)"/>', 'a__');
    expect(s).toContain('id="a__g"');
    expect(s).toContain("id='a__c'");
    expect(s).toContain('fill="url(#a__g)"');
    expect(s).toContain('clip-path="url(\'#a__c\')"');
    expect(s).toContain('xlink:href="#a__g"');
    expect(s).toContain('#a__g{x:1}');
    expect(s).toContain('#gg{}');
    expect(s).toContain('url(#khac)');
  });
});

describe('đọc kích thước ảnh', () => {
  it('PNG thật trong data URL', () => {
    expect(imageInfo(dataUrlHead(PNG_1x1))).toEqual({ format: 'png', width: 1, height: 1, alpha: true });
  });
  it('WebP VP8X / VP8L / VP8', () => {
    // VP8X: cờ alpha 0x10, rộng-1 = 511 (24 bit LE), cao-1 = 255
    expect(imageInfo(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8X', [10, 0, 0, 0], [0x10, 0, 0, 0], [0xff, 0x01, 0x00], [0xff, 0x00, 0x00]))).toEqual({ format: 'webp', width: 512, height: 256, alpha: true });
    // VP8L: 0x2f rồi 14 bit (rộng-1), 14 bit (cao-1), 1 bit alpha
    const w = 300 - 1;
    const h = 150 - 1;
    const bits = (w | (h << 14) | (1 << 28)) >>> 0;
    expect(imageInfo(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8L', [0, 0, 0, 0], [0x2f, bits & 255, (bits >>> 8) & 255, (bits >>> 16) & 255, (bits >>> 24) & 255]))).toEqual({
      format: 'webp',
      width: 300,
      height: 150,
      alpha: true,
    });
    // VP8 (lossy, không alpha): khung 3 byte + mã bắt đầu 9d 01 2a + rộng/cao 14 bit LE
    expect(imageInfo(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8 ', [0, 0, 0, 0], [0, 0, 0], [0x9d, 0x01, 0x2a], [0x40, 0x01], [0xa0, 0x00]))).toEqual({ format: 'webp', width: 320, height: 160, alpha: false });
  });
  it('không nhận ra → null', () => {
    expect(imageInfo(bytes('GIF89a'))).toBeNull();
    expect(imageInfo(new Uint8Array(4))).toBeNull();
    expect(dataUrlHead('data:image/png,abc')).toHaveLength(0);
  });
});

describe('dựng CreatureArt từ file', () => {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 20 400 200"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><path d="M10 20h400v200z" fill="url(#g)" onclick="x()"/></svg>';
  it('SVG: một lớp thân, khung chuyển về gốc 0,0, id có tiền tố, mặc định uốn như cá', () => {
    const art = artFromSvg({ id: 'loai_a', behavior: 'wander', svg });
    expect(art.viewBox).toEqual([400, 200]);
    expect(art.lengthUnits).toBe(400);
    expect(art.animation).toBe('fish');
    expect(art.placeholder).toBeUndefined();
    expect(art.layers).toHaveLength(1);
    expect(art.layers[0].role).toBe('body');
    expect(isBending(art.layers[0])).toBe(true);
    expect(art.layers[0].svg).toContain('translate(-10 -20)');
    expect(art.layers[0].svg).toContain('id="loai_a__g"');
    expect(art.layers[0].svg).toContain('url(#loai_a__g)');
    expect(art.layers[0].svg).not.toContain('onclick');
    const out = composeSvg(art, { mode: 'card' });
    expect(out.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200"')).toBe(true);
  });
  it('SVG: thông số trong species.json được áp dụng, hướng trái thì lật', () => {
    const art = artFromSvg({ id: 'loai_a', behavior: 'static', svg, spec: { animation: 'eel', lengthUnits: 380, spineY: 90, cycleHz: 1, bendAmp: 12, displayLengthPx: 99, facing: 'left' } });
    expect(art).toMatchObject({ animation: 'eel', lengthUnits: 380, spineY: 90, cycleHz: 1, bendAmp: 12, displayLengthPx: 99 });
    expect(art.layers[0].svg.startsWith('<g transform="translate(400 0) scale(-1 1)">')).toBe(true);
    expect(artFromSvg({ id: 'b', behavior: 'buried', svg }).animation).toBe('static');
  });
  it('SVG hỏng → ném lỗi có tên loài', () => {
    expect(() => artFromSvg({ id: 'hong', svg: '<svg><rect/></svg>' })).toThrow(/hong\.svg/);
  });
  it('ảnh PNG: nhúng data URL, khung = kích thước ảnh', () => {
    const art = artFromImage({ id: 'loai_c', behavior: 'school', dataUrl: PNG_1x1 });
    expect(art.viewBox).toEqual([1, 1]);
    expect(art.layers[0].svg).toContain(`href="${PNG_1x1}"`);
    expect(composeSvg(art, { mode: 'game' })).toContain('<image href="data:image/png;base64,');
    expect(() => artFromImage({ id: 'x', dataUrl: 'data:image/png;base64,AAAA' })).toThrow(/kích thước/);
    expect(() => artFromImage({ id: 'x', dataUrl: 'data:image/jpeg;base64,AAAA', size: { width: 2, height: 2 } })).toThrow(/PNG\/WebP/);
  });
});
