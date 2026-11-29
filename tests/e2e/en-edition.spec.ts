import { expect, test, type Page } from '@playwright/test';

/**
 * Bản tiếng Anh có địa chỉ riêng <base>en/ (cho người chơi/ban giám khảo nước ngoài – src/core/lang.ts, scripts/en-edition.ts):
 * mở thẳng là tiếng Anh (cả <html lang>, tiêu đề tab, manifest); nút VI → sang bản tiếng Việt <base>, nút EN → về <base>en/;
 * hai bản chung một bộ lưu (đổi qua lại không mất tiến trình); link vào lớp do giáo viên dùng tiếng Anh tạo ra trỏ về <base>en/.
 */
const BASE = '/lan-sau-bien-viet/';
const SAVE = 'lan-sau-save-v1';
const LANG = 'lan-sau-lang-v1';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|net::ERR/.test(m.text())) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

async function waitTitle(page: Page) {
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('.loading')).toHaveCount(0, { timeout: 60_000 });
  const rotate = page.locator('.rotate-hint:not([hidden]) .rh-close');
  if (await rotate.isVisible()) await rotate.click({ timeout: 5_000 }).catch(() => {});
}

test.beforeEach(async ({ context }) => {
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

test('en/index.html + en/manifest.webmanifest: lang="en", tiêu đề và mô tả tiếng Anh, manifest riêng', async ({ request }) => {
  const html = await (await request.get('en/')).text();
  expect(html).toContain('<html lang="en">');
  expect(html).toContain('<title>Deep Dive: Vietnam Sea Field Journal</title>');
  expect(html).toMatch(/<meta name="description" content="Educational game: [^"]+ 46 species/);
  expect(html).toContain(`<link rel="manifest" href="${BASE}en/manifest.webmanifest">`);
  expect(html).not.toMatch(/Lặn Sâu|Sổ tay/);
  const m = (await (await request.get('en/manifest.webmanifest')).json()) as { name: string; short_name: string; lang: string; start_url: string; scope: string; icons: { src: string }[] };
  expect(m).toMatchObject({ name: 'Deep Dive: Vietnam Sea Field Journal', short_name: 'Deep Dive', lang: 'en', start_url: `${BASE}en/`, scope: BASE });
  for (const i of m.icons) expect((await request.get(i.src)).ok()).toBe(true);
});

test('mở <base>en/ → tiếng Anh; VI → <base> tiếng Việt; EN → <base>en/; tiến trình giữ nguyên', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watchErrors(page);
  const save = JSON.stringify({ version: 3, tutorialDone: true, onboardingDone: true, research: 1234, settings: { quality: 'high', tutorial: false, compareAutoShow: false } });
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v);
    },
    [SAVE, save] as const,
  );
  await page.goto('./en/');
  await waitTitle(page);

  await test.step('bản tiếng Anh: <html lang="en">, tiêu đề tab, chữ màn tiêu đề, nút EN đang chọn; không ghi gì vào localStorage', async () => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('Deep Dive: Vietnam Sea Field Journal');
    await expect(page.locator('.title-wrap h1')).toHaveText('DEEP DIVE');
    await expect(page.locator('.menu .btn.primary')).toHaveText('🤿 Dive now');
    await expect(page.locator('.lang-quick [data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate((k) => localStorage.getItem(k), LANG)).toBeNull();
    await expect(page.locator('.title-foot')).toContainText('1,234 points');
  });

  await test.step('VI → sang bản tiếng Việt <base>, cùng bộ lưu', async () => {
    await page.locator('.lang-quick [data-lang="vi"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi', { timeout: 60_000 });
    await waitTitle(page);
    expect(new URL(page.url()).pathname).toBe(BASE);
    await expect(page).toHaveTitle('Lặn Sâu: Sổ tay Biển Việt');
    await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU');
    await expect(page.locator('.title-foot')).toContainText('1.234 điểm');
    expect(await page.evaluate((k) => localStorage.getItem(k), LANG)).toBe('vi');
  });

  await test.step('EN → về bản tiếng Anh <base>en/', async () => {
    await page.locator('.lang-quick [data-lang="en"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en', { timeout: 60_000 });
    await waitTitle(page);
    expect(new URL(page.url()).pathname).toBe(`${BASE}en/`);
    await expect(page.locator('.title-wrap h1')).toHaveText('DEEP DIVE');
    expect(await page.evaluate((k) => localStorage.getItem(k), LANG)).toBe('en');
    expect(JSON.parse((await page.evaluate((k) => localStorage.getItem(k), SAVE))!).research).toBe(1234);
  });
  expect(errors).toEqual([]);
});

test('<base>en/?lang=vi → tiếng Việt; <base>en/?test=1 giữ chế độ kiểm thử bằng tiếng Anh', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = watchErrors(page);
  await page.goto('./en/?lang=vi');
  await waitTitle(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.locator('.title-wrap h1')).toHaveText('LẶN SÂU');
  await page.goto('./en/?test=1');
  await waitTitle(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.test-banner')).toContainText('TEST MODE');
  expect(errors).toEqual([]);
});

test('giáo viên dùng bản tiếng Anh: link + mã QR vào lớp trỏ về <base>en/?join=', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = watchErrors(page);
  await page.goto('./en/?test=1&backend=fake&mode=teacher');
  await expect(page.locator('[data-act="sign-in"]')).toBeVisible({ timeout: 90_000 });
  await page.locator('[data-act="sign-in"]').click();
  await page.locator('[data-field="class-name"]').fill('Class 7A');
  await page.locator('[data-act="save-class"]').click();
  const codeEl = page.locator('[data-role="join-code"]');
  await expect(codeEl).toBeVisible();
  const code = (await codeEl.textContent())!.replace(/\s+/g, '');
  await expect(page.locator('.th-link').first()).toHaveValue(new RegExp(`/lan-sau-bien-viet/en/\\?join=${code}$`));
  expect(errors).toEqual([]);
});

/**
 * Không lộ chữ tiếng Việt ở các màn chính của bản tiếng Anh (bản rà đầy đủ: tests/e2e/en-audit.spec.ts, chạy khi EN_AUDIT=1).
 * Được giữ có chủ đích: tên game "Lặn Sâu" trên logo, nút "Tiếng Việt", "Ngôn ngữ" trong nhãn chọn ngôn ngữ, tên tàu "Hải Âu",
 * tên sách "Sách Đỏ Việt Nam" (kèm bản dịch).
 */
const VI_LETTERS = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i;
const ALLOWED = ['Lặn Sâu', 'Tiếng Việt', 'Ngôn ngữ', 'Hải Âu', 'Sách Đỏ Việt Nam'];
async function viLeaks(page: Page): Promise<string[]> {
  const texts: string[] = await page.evaluate(() => {
    const out: string[] = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) out.push((n.textContent ?? '').replace(/\s+/g, ' ').trim());
    for (const el of document.querySelectorAll('[title],[aria-label],[placeholder]')) for (const a of ['title', 'aria-label', 'placeholder']) out.push(el.getAttribute(a) ?? '');
    out.push(document.title);
    return out.filter(Boolean);
  });
  return [...new Set(texts.filter((s) => VI_LETTERS.test(ALLOWED.reduce((acc, a) => acc.split(a).join(''), s))))];
}

test('bản tiếng Anh: không lộ chữ tiếng Việt ở màn tiêu đề, Sổ tay (thẻ loài đầy đủ), Mục tiêu, Cài đặt, Nguồn, bản đồ, lượt lặn', async ({ page }) => {
  test.setTimeout(300_000);
  const errors = watchErrors(page);
  await page.goto('./en/?test=1&today=20270608');
  await waitTitle(page);
  const leaks = new Map<string, string[]>();
  const check = async (screen: string) => {
    const l = await viLeaks(page);
    if (l.length) leaks.set(screen, l);
  };
  await check('title');
  // khối "Today's missions" trên màn tiêu đề: tên nhiệm vụ dài tiếng Anh được cắt "…" trong thẻ, không tràn ra ngoài
  const panelOverflow = await page.locator('[data-testid="title-goals"]').evaluate((p) => {
    const r = p.getBoundingClientRect();
    return [...p.querySelectorAll('.pg-chip')].filter((c) => c.getBoundingClientRect().right > r.right + 1).length;
  });
  expect(panelOverflow).toBe(0);
  // dòng nhỏ "Lặn Sâu · Educational game" trên logo nằm gọn một dòng (cả điện thoại)
  expect(await page.locator('.logo .kicker').evaluate((e) => e.getBoundingClientRect().height)).toBeLessThan(32);
  const menu = (re: RegExp) => page.locator('.menu .btn', { hasText: re }).first();
  const back = () => page.locator('.topbar .btn.icon').first().click();

  await menu(/Field Journal/).click();
  await expect(page.locator('.journal-screen')).toBeVisible();
  await check('journal');
  for (const id of ['ca_ngua_den', 'sua_ro', 'rua_xanh']) {
    const card = page.locator(`.scard[data-species="${id}"]`);
    if (!(await card.count())) continue;
    await card.click();
    await page.locator('.qc-more').click();
    await expect(page.locator('.detail.full')).toBeVisible();
    await check(`species:${id}`);
    // tên tiếng Anh không lặp lại dưới tên khoa học (tên hiển thị đã là tên tiếng Anh)
    await expect(page.locator('.detail.full .det-name-en')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
  }
  await page.locator('.journal-screen .btn.icon').first().click();
  await expect(page.locator('.title-wrap h1')).toBeVisible();

  for (const re of [/Goals/, /Settings/, /Sources & Review/, /Upgrades/]) {
    await menu(re).click();
    await page.waitForTimeout(500);
    await check(String(re));
    await back();
    await expect(page.locator('.title-wrap h1')).toBeVisible();
  }
  // Mục tiêu → Huy hiệu: mô tả dài tiếng Anh xuống dòng, không tràn khỏi thẻ
  await menu(/Goals/).click();
  // dòng "hôm nay đã/chưa lặn" của chuỗi ngày: một dòng chữ bình thường (không bị lớp .pg-ok của trang Gói bó còn 22 px)
  const today = page.locator('.pg-screen .pg-ok, .pg-screen .pg-muted').filter({ hasText: /today/i }).first();
  if (await today.count()) expect(await today.evaluate((e) => e.getBoundingClientRect().width)).toBeGreaterThan(100);
  await page.locator('[data-tab="badges"]').click();
  const overflow = await page.locator('.pg-badge .pg-b-desc').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
  expect(overflow).toBe(0);
  await back();

  await page.locator('.menu .btn.primary').click();
  await page.locator('.map-box .spot').nth(1).dispatchEvent('click');
  await check('map');
  await page.locator('.tier-btn:not([disabled])').first().click();
  await page.waitForFunction(
    () => {
      const sc = (window as unknown as { __game: { scene: { getScene(k: string): { ready: boolean; diver: unknown; ended: boolean } | null } } }).__game?.scene.getScene('Dive');
      return !!sc && sc.ready && !!sc.diver && !sc.ended && !document.querySelector('.loading');
    },
    undefined,
    { timeout: 150_000 },
  );
  await page.waitForTimeout(1500);
  await check('dive');
  await page.evaluate(() => {
    (window as unknown as { __game: { scene: { getScene(k: string): { oxygen: number } } } }).__game.scene.getScene('Dive').oxygen = 0.0005;
  });
  await expect(page.locator('.summary')).toBeVisible({ timeout: 60_000 });
  // dựng lại cảnh nền sau lượt lặn: lớp chờ trong suốt (không che bảng tổng kết)
  const bg = page.locator('.loading');
  if (await bg.count()) await expect(bg).toHaveClass(/loading-bg/);
  await check('summary');
  expect(Object.fromEntries(leaks)).toEqual({});
  expect(errors).toEqual([]);
});
