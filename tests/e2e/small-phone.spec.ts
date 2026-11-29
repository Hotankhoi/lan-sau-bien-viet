import { expect, test } from '@playwright/test';

/** Điện thoại nhỏ (320–360 px): màn tiêu đề, Nâng cấp, Thành tựu, Rạn san hô không tràn ngang; Sổ tay còn chỗ cho danh sách loài – cả hai ngôn ngữ. */
for (const lang of ['en', 'vi'] as const)
  for (const [width, height] of [
    [320, 568],
    [360, 640],
  ] as const)
    test(`${lang} ${width}×${height}: không tràn ngang, Sổ tay còn thấy danh sách loài`, async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile', 'Chỉ dành cho điện thoại');
      await page.setViewportSize({ width, height });
      const open = async () => {
        await page.goto(`./${lang === 'en' ? 'en/' : ''}?test=1`, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
        await expect(page.locator('.loading')).toHaveCount(0, { timeout: 60_000 });
        const rotate = page.locator('.rotate-hint:not([hidden]) .rh-close');
        if (await rotate.isVisible().catch(() => false)) await rotate.tap();
      };
      const fits = async (sel: string) => {
        const r = await page
          .locator(sel)
          .first()
          .evaluate((e) => [e.scrollWidth, e.clientWidth]);
        expect(r[0], sel).toBeLessThanOrEqual(r[1] + 1);
      };
      const menu = (i: number) => page.locator('.menu > .btn').nth(i).tap();
      await open();
      await fits('.screen:has(> .title-wrap)');
      for (const i of [4, 5]) {
        await menu(i);
        await fits('.cards');
        await page.locator('.topbar .btn.icon').first().tap();
      }
      await menu(2);
      await page.locator('[data-tab]').nth(3).tap();
      await fits('.pg-body');
      await page.locator('.topbar .btn.icon').first().tap();
      await menu(1);
      const grid = (await page.locator('.journal-screen .grid-wrap').boundingBox())!;
      expect(Math.min(height, grid.y + grid.height) - grid.y).toBeGreaterThan(height * 0.35);
      // tab ở cuối hàng: bấm được, sau khi chọn vẫn nằm trong màn
      await page.locator('.journal-screen [data-tab="missing"]').tap();
      const tab = (await page.locator('.journal-screen [data-tab="missing"]').boundingBox())!;
      expect(tab.x).toBeGreaterThanOrEqual(0);
      expect(tab.x + tab.width).toBeLessThanOrEqual(width + 1);
    });
