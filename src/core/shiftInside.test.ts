import { describe, expect, it } from 'vitest';
import { shiftInside } from './shiftInside';

describe('shiftInside – giữ nhãn khung ngắm trong màn hình', () => {
  it('ở giữa màn: không dịch', () => {
    expect(shiftInside(195, 200, 390)).toBe(0);
  });
  it('sát mép trái: dịch sang phải vừa đủ', () => {
    expect(shiftInside(60, 240, 390)).toBe(68);
  });
  it('sát mép phải: dịch sang trái vừa đủ', () => {
    expect(shiftInside(350, 240, 390)).toBe(-88);
  });
  it('tâm ngoài màn hình vẫn kéo vào trong', () => {
    expect(shiftInside(-50, 100, 390)).toBe(108);
  });
  it('khối rộng hơn màn: canh giữa', () => {
    expect(shiftInside(60, 400, 390)).toBe(135);
  });
});
