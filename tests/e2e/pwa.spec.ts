import { expect, test } from '@playwright/test';

/** PWA (mục 5.5): manifest đúng base, service worker cache trước → mất mạng vẫn mở được game. */
const BASE = '/lan-sau-bien-viet/';

// Phông Google (bên thứ ba) có thể làm sự kiện "load" chậm – service worker chỉ đăng ký sau "load" → chặn trong test.
test.beforeEach(async ({ context }) => {
  // máy chạy nhiều trình duyệt cùng lúc (các luồng song song) có thể rất chậm → gấp 3 thời gian chờ
  test.slow();
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

test('manifest.webmanifest có scope/start_url = base và được gắn vào trang', async ({ page, request }) => {
  const res = await request.get('manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const m = (await res.json()) as { scope: string; start_url: string; display: string; icons: { src: string }[] };
  expect(m.scope).toBe(BASE);
  expect(m.start_url).toBe(BASE);
  expect(m.display).toBe('standalone');
  expect(m.icons.length).toBeGreaterThan(0);
  for (const i of m.icons) expect((await request.get(i.src)).ok()).toBe(true);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', `${BASE}manifest.webmanifest`);
  // bản tiếng Anh <base>en/ có manifest riêng (start_url riêng, cùng scope)
  const en = (await (await request.get('en/manifest.webmanifest')).json()) as { scope: string; start_url: string };
  expect(en.scope).toBe(BASE);
  expect(en.start_url).toBe(`${BASE}en/`);
});

test('service worker: lần đầu cache xong → mất mạng tải lại vẫn thấy màn tiêu đề (và link tiết học)', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const title = page.locator('.title-wrap h1');
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(title).toHaveText('LẶN SÂU', { timeout: 60_000 });
  // onOfflineReady → toast
  await expect(page.locator('.toast', { hasText: 'Đã sẵn sàng chơi khi mất mạng' })).toBeVisible({ timeout: 60_000 });
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(new URL(scope).pathname).toBe(BASE);

  // registerType "prompt" không clientsClaim → tải lại một lần để service worker điều khiển trang
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30_000 });
  await expect(title).toHaveText('LẶN SÂU', { timeout: 60_000 });

  await context.setOffline(true);
  try {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(title).toHaveText('LẶN SÂU', { timeout: 60_000 });
    await expect(page.locator('.menu .btn.primary')).toBeVisible();
    await page.goto('./?mode=lesson&class=10A1&task=mien_trung_3_loai&minutes=15', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.lesson-intro .lesson-task-title')).toHaveText('Nhà thám hiểm rạn san hô miền Trung', { timeout: 60_000 });
    // bản tiếng Anh <base>en/ cũng đã được cache trước (en/index.html), kể cả khi có tham số (trang dự phòng + nhận biết theo đường dẫn)
    await page.goto('./en/', { waitUntil: 'domcontentloaded' });
    await expect(title).toHaveText('DEEP DIVE', { timeout: 60_000 });
    await expect(page).toHaveTitle('Deep Dive: Vietnam Sea Field Journal');
    await page.goto('./en/?test=1', { waitUntil: 'domcontentloaded' });
    await expect(title).toHaveText('DEEP DIVE', { timeout: 60_000 });
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  } finally {
    await context.setOffline(false);
  }
  expect(errors).toEqual([]);
});

test('chế độ kiểm thử ?test=1 vẫn chạy bình thường khi có PWA', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU', { timeout: 60_000 });
  await expect(page.locator('.test-banner')).toContainText('CHẾ ĐỘ KIỂM THỬ');
  // link tiết học trong chế độ kiểm thử cũng mở được
  await page.goto('./?test=1&mode=lesson&task=bac_bo_3_loai', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.lesson-intro .lesson-task-title')).toHaveText('Khám phá Vịnh Bắc Bộ', { timeout: 60_000 });
  expect(errors).toEqual([]);
});
