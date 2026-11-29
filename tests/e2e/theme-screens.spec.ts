import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';

/**
 * Ảnh màn hình CHỦ ĐỀ MẪU (src/themes/mau-chu-de/) cho báo cáo giai đoạn 3 → docs/anh-giai-doan-3/<project>-10..12-*.jpg
 * Chạy: SCREENS=1 npx playwright test -c playwright.theme.config.ts tests/e2e/theme-screens.spec.ts
 */
test.skip(!process.env.SCREENS || process.env.LAN_SAU_THEME_E2E !== 'mau-chu-de', 'chỉ chạy khi SCREENS=1 với playwright.theme.config.ts');
test.describe.configure({ timeout: 240_000 });

const OUT = 'docs/anh-giai-doan-3';
const IDS = ['loai_mau_a', 'loai_mau_b', 'loai_mau_c'];

async function shot(page: Page, name: string) {
  fs.mkdirSync(OUT, { recursive: true });
  const rotate = page.locator('.rotate-hint:not([hidden]) button');
  if (await rotate.isVisible().catch(() => false)) await rotate.click();
  // chờ thông báo nhỏ (toast) tắt để ảnh không bị che
  await expect
    .poll(() => page.locator('.toast').count(), { timeout: 10_000 })
    .toBe(0)
    .catch(() => {});
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${test.info().project.name}-${name}.jpg`, type: 'jpeg', quality: 72 });
}

test('ảnh màn hình chủ đề mẫu', async ({ page }) => {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript((ids) => {
    if (localStorage.getItem('lan-sau-save-v1')) return;
    const now = Date.now();
    const species = Object.fromEntries(ids.map((id) => [id, { count: 1, bestStars: 1, firstSeen: now }]));
    localStorage.setItem('lan-sau-save-v1', JSON.stringify({ version: 3, tutorialDone: true, onboardingDone: true, species, settings: { tutorial: false, compareAutoShow: false } }));
  }, IDS);
  await page.goto('./');
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  await shot(page, '10-chu-de-mau-tieu-de');

  await page.locator('.menu .btn', { hasText: '📖' }).first().click();
  await page.waitForTimeout(1500);
  await shot(page, '11-chu-de-mau-so-tay');
  await page.locator('.topbar .btn.icon').first().click();

  await page.locator('.menu .btn.primary').click();
  await expect(page.locator('svg .spot')).toHaveCount(1, { timeout: 30_000 });
  await shot(page, '12-chu-de-mau-ban-do');
});
