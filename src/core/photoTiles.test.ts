import { describe, expect, it } from 'vitest';
import { detailFactor, PHOTO_SIZE, PHOTO_THUMB, photoSig, photoTiles, zoomOrigin } from './photoTiles';

describe('photoTiles', () => {
  it('ảnh vừa canvas → một ô', () => {
    expect(photoTiles(1200, 840, 1920, 970)).toEqual([{ x: 0, y: 0, w: 1200, h: 840 }]);
  });
  it.each([
    [390, 844],
    [844, 390],
    [1366, 768],
    [320, 240],
  ])('canvas %i×%i: phủ kín ảnh, không chồng, không vượt canvas', (cw, ch) => {
    const tiles = photoTiles(1200, 840, cw, ch);
    expect(tiles.reduce((s, t) => s + t.w * t.h, 0)).toBe(1200 * 840);
    for (const t of tiles) {
      expect(t.w).toBeLessThanOrEqual(cw);
      expect(t.h).toBeLessThanOrEqual(ch);
      expect(t.x + t.w).toBeLessThanOrEqual(1200);
      expect(t.y + t.h).toBeLessThanOrEqual(840);
    }
  });
  it('cỡ ảnh và ảnh nhỏ cùng tỉ lệ khung ngắm 300:210', () => {
    for (const s of [PHOTO_SIZE.high, PHOTO_SIZE.low, PHOTO_THUMB]) expect(s.w / s.h).toBeCloseTo(300 / 210, 5);
  });
});

describe('zoomOrigin', () => {
  it.each([
    [960, 1.24, 4, 300],
    [195, 0.55, 3.1, 40],
    [683, 1, 5, 0],
    [390, 1.1, 2, 700],
  ])('phép phóng quanh gốc mới trùng phép phóng thuần túy (o=%f z=%f k=%f f=%f)', (o, z, k, f) => {
    const q = zoomOrigin(o, z, k, f)!;
    for (const p of [-500, 0, 123.4, 2000]) expect(q + k * z * (p - q)).toBeCloseTo(k * (o + z * (p - o) - f), 6);
  });
  it('k·z = 1 → null', () => expect(zoomOrigin(100, 0.5, 2, 10)).toBeNull());
});

describe('photoSig / detailFactor', () => {
  it('khác nội dung → khác dấu; cùng nội dung → cùng dấu', () => {
    expect(photoSig('data:a')).toBe(photoSig('data:a'));
    expect(photoSig('data:a')).not.toBe(photoSig('data:b'));
  });
  it('không dưới 1, không vượt cỡ tối đa', () => {
    expect(detailFactor(0.4, 100, 50, 1600)).toBe(1);
    expect(detailFactor(6, 100, 50, 1600)).toBe(6);
    expect(detailFactor(40, 100, 50, 1600)).toBe(16);
  });
});
