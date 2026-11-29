import { expect, test, type Page } from '@playwright/test';

/**
 * Luồng K (giai đoạn 3, TR5) – đổi ngôn ngữ: Cài đặt → English → trang tải lại, <html lang="en">, tiêu đề tab và chữ của các
 * namespace luồng K (app, meta, classroom, gear, info, tools) hiện tiếng Anh; chuyển lại Tiếng Việt; ?lang=en trên URL cũng đổi được
 * (và bấm "Tiếng Việt" thì bỏ ?lang= nhưng giữ tham số khác). Không khẳng định chữ của namespace cũ bằng tiếng Anh (bản dịch của
 * luồng M chưa gộp) – nút của menu được tìm bằng cả hai thứ tiếng. Chạy cả desktop (1366×768) và mobile (390×844).
 */

const SAVE = 'lan-sau-save-v1';
const LANG = 'lan-sau-lang-v1';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** Bộ lưu thật gieo sẵn (chỉ lần đầu): đã xem giới thiệu + hướng dẫn, chưa ghi nhận loài nào, chưa nâng cấp. */
async function seed(page: Page, key = SAVE) {
  await page.addInitScript(
    ([k]) => {
      if (localStorage.getItem(k)) return;
      // thành tựu "first_dive" đạt lúc 12:00 UTC 15/01/2026 → ngày hiển thị không phụ thuộc múi giờ máy chạy test
      const save = {
        version: 3,
        tutorialDone: true,
        onboardingDone: true,
        achievements: { first_dive: Date.UTC(2026, 0, 15, 12) },
        settings: { quality: 'high', tutorial: false, compareAutoShow: false },
      };
      localStorage.setItem(k, JSON.stringify(save));
    },
    [key] as const,
  );
}

async function waitTitle(page: Page) {
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  // chờ lớp "đang tải" mờ dần rồi biến mất (nó che cả màn hình, chặn bấm)
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 60_000 });
  // điện thoại dọc: đóng gợi ý "xoay ngang" (dải cố định trên cùng, tự ẩn sau 12 giây) để không che nút ngôn ngữ;
  // gợi ý có thể vừa tự ẩn đúng lúc bấm → không coi là lỗi
  const rotate = page.locator('.rotate-hint:not([hidden]) .rh-close');
  if (await rotate.isVisible()) await rotate.click({ timeout: 5_000 }).catch(() => {});
}

const menuBtn = (page: Page, re: RegExp) => page.locator('.menu .btn', { hasText: re });

test.describe('Đổi ngôn ngữ (luồng K)', () => {
  test('Cài đặt → English → tải lại tiếng Anh (bản đồ, nâng cấp, thành tựu…); chuyển lại Tiếng Việt', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await seed(page);
    await page.goto('./');
    await waitTitle(page);

    await test.step('mặc định tiếng Việt: <html lang="vi">, tiêu đề tab, nút VI đang chọn', async () => {
      await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
      await expect(page).toHaveTitle('Lặn Sâu: Sổ tay Biển Việt');
      const quick = page.locator('.lang-quick');
      await expect(quick).toBeVisible();
      await expect(quick.locator('[data-lang="vi"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(quick.locator('[data-lang="en"]')).toHaveAttribute('aria-pressed', 'false');
    });

    await test.step('màn tiêu đề: nút nhỏ VI/EN không che menu, nằm gọn trong màn hình, đủ lớn để chạm', async () => {
      const quick = (await page.locator('.lang-quick').boundingBox())!;
      const menu = (await page.locator('.menu').boundingBox())!;
      const logo = (await page.locator('.logo').boundingBox())!;
      const vw = page.viewportSize()!.width;
      expect(quick.y).toBeGreaterThanOrEqual(logo.y + logo.height - 0.5);
      expect(quick.y + quick.height).toBeLessThanOrEqual(menu.y + 0.5);
      expect(quick.x).toBeGreaterThanOrEqual(0);
      expect(quick.x + quick.width).toBeLessThanOrEqual(vw + 0.5);
      for (const b of await page.locator('.lang-quick [data-lang]').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(vw);
    });

    await test.step('Cài đặt: hàng "🌐 Ngôn ngữ (Language)" với Tiếng Việt (đang chọn) / English', async () => {
      await menuBtn(page, /Cài đặt|Settings/).click();
      const row = page.locator('.setting-row.lang-row');
      await expect(row.locator('label')).toHaveText('🌐 Ngôn ngữ (Language)');
      await expect(row.locator('[data-lang="vi"]')).toHaveText('Tiếng Việt');
      await expect(row.locator('[data-lang="vi"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(row.locator('[data-lang="vi"]')).toHaveClass(/\bon\b/);
      await expect(row.locator('[data-lang="en"]')).toHaveText('English');
      await expect(row.locator('[data-lang="en"]')).toHaveAttribute('aria-pressed', 'false');
      await row.locator('[data-lang="en"]').click();
    });

    await test.step('trang tải lại bằng tiếng Anh: <html lang="en">, tiêu đề tab, lựa chọn được lưu', async () => {
      await expect(page.locator('html')).toHaveAttribute('lang', 'en', { timeout: 60_000 });
      await waitTitle(page);
      await expect(page).toHaveTitle('Deep Dive: Vietnam Sea Field Journal');
      expect(await page.evaluate((k) => localStorage.getItem(k), LANG)).toBe('en');
      expect(page.url()).not.toContain('lang=');
      // đổi sang tiếng Anh ở bản tiếng Việt → sang địa chỉ riêng của bản tiếng Anh <base>en/ (tests/e2e/en-edition.spec.ts)
      expect(new URL(page.url()).pathname).toBe('/lan-sau-bien-viet/en/');
      await expect(page.locator('.lang-quick [data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
    });

    await test.step('Bản đồ bằng tiếng Anh (tiêu đề, tiến độ, nhãn tầng, lý do khóa, nhãn bản đồ)', async () => {
      await page.locator('.menu .btn.primary').click();
      await expect(page.locator('.topbar h2')).toHaveText("🗺️ Map of Vietnam's seas");
      await expect(page.locator('.topbar .pill')).toHaveText('🔬 0 points');
      await expect(page.locator('.map-box svg')).toContainText('Hoang Sa Archipelago');
      await expect(page.locator('.map-box svg')).toContainText('EAST SEA');
      // vùng đã mở (Miền Trung – điểm thứ 2 theo thứ tự theme.json): tiến độ + nhãn tầng
      await page.locator('.map-box .spot').nth(1).dispatchEvent('click');
      await expect(page.locator('.map-side .progress-row span')).toHaveText(/^Recorded 0\/\d+ species$/);
      await expect(page.locator('.map-side .tb-sub').first()).toHaveText(/ · 0\/\d+ species$/);
      // vùng còn khóa (Bắc Bộ, chưa ghi nhận loài nào): lý do khóa bằng tiếng Anh
      await page.locator('.map-box .spot').nth(0).dispatchEvent('click');
      await expect(page.locator('.map-side .box-warn')).toContainText('Record any 6 species to unlock (0/6)');
      await page.locator('.topbar .btn.icon').click();
    });

    await test.step('Nâng cấp + Thành tựu bằng tiếng Anh', async () => {
      await menuBtn(page, /Nâng cấp|Upgrades/).click();
      await expect(page.locator('.topbar h2')).toHaveText('🛠️ Equipment upgrades');
      await expect(page.locator('.ucard h3').first()).toHaveText('Large oxygen tank');
      await expect(page.locator('.ucard').last()).toContainText('Mini submarine “Hải Âu”');
      await expect(page.locator('.ucard').last()).toContainText('Unlock to read the science explanation.');
      await expect(page.locator('.ucard button').first()).toHaveText(/^Upgrade · [\d,.]+ points$/);
      await page.locator('.topbar .btn.icon').click();
      // ngày đạt thành tựu theo kiểu en-GB (ngày/tháng/năm)
      await menuBtn(page, /Thành tựu|Achievements/).click();
      await expect(page.locator('.acard.got').first()).toContainText('Earned on 15/01/2026');
      await page.locator('.topbar .btn.icon').click();
    });

    await test.step('Cài đặt bằng tiếng Anh → Tiếng Việt → tải lại tiếng Việt', async () => {
      await menuBtn(page, /Cài đặt|Settings/).click();
      const row = page.locator('.setting-row.lang-row');
      await expect(row.locator('label')).toHaveText('🌐 Language (Ngôn ngữ)');
      await expect(row.locator('[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
      await row.locator('[data-lang="vi"]').click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'vi', { timeout: 60_000 });
      await waitTitle(page);
      await expect(page).toHaveTitle('Lặn Sâu: Sổ tay Biển Việt');
      expect(new URL(page.url()).pathname).toBe('/lan-sau-bien-viet/');
      expect(await page.evaluate((k) => localStorage.getItem(k), LANG)).toBe('vi');
      await page.locator('.menu .btn.primary').click();
      await expect(page.locator('.topbar h2')).toHaveText('🗺️ Bản đồ biển Việt Nam');
      await expect(page.locator('.map-box svg')).toContainText('Quần đảo Hoàng Sa');
      await page.locator('.topbar .btn.icon').click();
      await menuBtn(page, /Thành tựu|Achievements/).click();
      await expect(page.locator('.acard.got').first()).toContainText('Đạt ngày 15/1/2026');
    });

    expect(errors).toEqual([]);
  });

  test('?lang=en trên URL đổi được; nút "VI" trên màn tiêu đề bỏ ?lang= nhưng giữ ?test=1', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await seed(page, `${SAVE}_test`);
    await page.goto('./?test=1&lang=en');
    await waitTitle(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('Deep Dive: Vietnam Sea Field Journal');
    await expect(page.locator('.test-banner')).toContainText('TEST MODE');
    // ?lang= không ghi vào localStorage
    expect(await page.evaluate((k) => localStorage.getItem(k), LANG)).toBeNull();
    await expect(page.locator('.lang-quick [data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('.lang-quick [data-lang="vi"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi', { timeout: 60_000 });
    await waitTitle(page);
    await expect(page.locator('.test-banner')).toContainText('CHẾ ĐỘ KIỂM THỬ');
    const url = new URL(page.url());
    expect(url.searchParams.get('test')).toBe('1');
    expect(url.searchParams.has('lang')).toBe(false);
    expect(await page.evaluate((k) => localStorage.getItem(k), LANG)).toBe('vi');
    expect(errors).toEqual([]);
  });

  test('Tổng kết lượt lặn + Tạm dừng + Chế độ lớp học bằng tiếng Anh', async ({ page }) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    await seed(page, `${SAVE}_test`);
    await page.addInitScript((k) => localStorage.setItem(k, 'en'), LANG);
    await page.goto('./?test=1');
    await waitTitle(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await test.step('Chế độ lớp học: màn chuẩn bị bằng tiếng Anh', async () => {
      await page.locator('.menu .btn.gold').first().click();
      await expect(page.locator('.prose h3').first()).toHaveText('For teachers');
      await expect(page.locator('.prose')).toContainText('1. Choose a sea region');
      await expect(page.locator('.prose .btn.primary')).toHaveText('🤿 Start the class dive');
      await page.locator('.topbar .btn.icon').click();
    });

    await test.step('lặn (bảng 🧰 "Zone 1"), Tạm dừng bằng tiếng Anh', async () => {
      await page.locator('.test-banner .tb-tools').click();
      await expect(page.locator('.test-panel h3')).toHaveText('🧰 Test tools');
      await expect(page.locator('[data-jump="mien_trung:1"]')).toHaveText('Zone 1');
      await page.locator('[data-jump="mien_trung:1"]').click();
      await page.waitForFunction(
        () => {
          const sc = (window as unknown as { __game: { scene: { getScene(k: string): { ready: boolean; diver: unknown; ended: boolean } | null } } }).__game?.scene.getScene('Dive');
          return !!sc && sc.ready && !!sc.diver && !sc.ended && !document.querySelector('.loading');
        },
        undefined,
        { timeout: 150_000 },
      );
      await page.keyboard.press('Escape');
      await expect(page.locator('.pause-menu h2')).toHaveText('Paused');
      await expect(page.locator('.pause-menu .btn.primary')).toHaveText('Keep diving');
      await page.locator('.pause-menu .btn.primary').click();
      await expect(page.locator('.pause-menu')).toHaveCount(0);
    });

    await test.step('hết oxy → Tổng kết lượt lặn bằng tiếng Anh', async () => {
      await page.evaluate(() => {
        (window as unknown as { __game: { scene: { getScene(k: string): { oxygen: number } } } }).__game.scene.getScene('Dive').oxygen = 0.0005;
      });
      const summary = page.locator('.summary');
      await expect(summary).toBeVisible({ timeout: 30_000 });
      await expect(summary.locator('h2')).toHaveText('🌊 Dive summary');
      await expect(summary).toContainText(/ min \d+ s\. Out of oxygen – you surfaced safely/);
      await expect(summary.locator('.sum-stats .stat .k', { hasText: 'New species' })).toHaveCount(1);
      await expect(summary.locator('.sum-stats .stat .k', { hasText: 'Trash collected' })).toHaveCount(1);
      await expect(summary.locator('.btn.primary')).toHaveText('🤿 Dive again');
    });

    expect(errors).toEqual([]);
  });
});
