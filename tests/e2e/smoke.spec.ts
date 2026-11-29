import { expect, test } from '@playwright/test';

/** Smoke test chung: game mở được dưới đường dẫn con /lan-sau-bien-viet/, hiện màn tiêu đề, không lỗi trang. */
test('mở game và thấy màn tiêu đề', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('./');
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
  await expect(page.locator('.menu .btn.primary')).toBeVisible();
  expect(errors).toEqual([]);
});

/** Chữ logo tô bằng nền cắt theo chữ: nền chỉ vẽ trong khung, nên khung phải cao hơn phần chữ có dấu (Ặ, Â). */
test('logo: dấu tiếng Việt không bị cắt', async ({ page }) => {
  await page.goto('./');
  const h1 = page.locator('.title-wrap h1');
  await expect(h1).toBeVisible({ timeout: 60_000 });
  const room = await h1.evaluate((el) => {
    const cs = getComputedStyle(el);
    const g = document.createElement('canvas').getContext('2d')!;
    g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = g.measureText(el.textContent ?? '');
    const lh = parseFloat(cs.lineHeight);
    // đường chân chữ nằm giữa khung dòng theo số đo của phông
    const base = (lh + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    return {
      top: parseFloat(cs.paddingTop) + base - m.actualBoundingBoxAscent,
      bottom: parseFloat(cs.paddingBottom) + lh - base - m.actualBoundingBoxDescent,
    };
  });
  expect(room.top).toBeGreaterThanOrEqual(0);
  expect(room.bottom).toBeGreaterThanOrEqual(0);
});
