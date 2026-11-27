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
