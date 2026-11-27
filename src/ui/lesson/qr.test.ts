import { describe, expect, it } from 'vitest';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { buildLessonUrl, buildModeUrl, LESSON_TASKS } from '../../core/lesson';
import { qrDataUrl, qrRgba } from './qr';

const BASE = 'https://hotankhoi.github.io/lan-sau-bien-viet/';
const decode = (text: string, scale?: number) => {
  const img = qrRgba(text, scale);
  return jsQR(img.data, img.width, img.height)?.data;
};

describe('mã QR tiết học giải ra đúng URL', () => {
  it('link có mã lớp (nhiều tham số nối bằng &)', () => {
    const url = buildLessonUrl(BASE, { classCode: '10A1', taskId: 'mien_trung_3_loai', minutes: 15 });
    expect(url).toContain('&');
    expect(decode(url)).toBe(url);
  });
  it('link không có mã lớp, mã lớp có gạch nối, mọi nhiệm vụ', () => {
    for (const t of LESSON_TASKS) {
      for (const classCode of ['', 'K12-SINH-2']) {
        const url = buildLessonUrl(BASE, { classCode, taskId: t.id, minutes: t.minutes });
        expect(decode(url)).toBe(url);
      }
    }
  });
  it('link có ký tự & và %-mã hóa trong tham số khác, localhost', () => {
    const url = buildLessonUrl('http://127.0.0.1:4184/lan-sau-bien-viet/?ghi_chu=a%26b&x=1', { classCode: 'lớp 10a1', taskId: 'bac_bo_3_loai', minutes: 45 });
    expect(url).toContain('ghi_chu=a%26b');
    expect(decode(url)).toBe(url);
    expect(new URL(decode(url)!).searchParams.get('ghi_chu')).toBe('a&b');
  });
  it('link chế độ chiếu chung; ô nhỏ (3 px) vẫn đọc được', () => {
    const url = buildModeUrl(BASE, 'projector');
    expect(decode(url, 3)).toBe(url);
  });
  it('ảnh PNG mà giao diện hiển thị cũng giải ra đúng URL', async () => {
    const url = buildLessonUrl(BASE, { classCode: '10A1', taskId: 'mien_nam_co_bien', minutes: 20 });
    const dataUrl = await qrDataUrl(url, 400);
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    const { data, info } = await sharp(Buffer.from(dataUrl.split(',')[1], 'base64'))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(url);
  });
});
