import { expect, test, type Page } from '@playwright/test';

/**
 * Luồng L – khung dùng lại (mục 7): chủ đề MẪU src/themes/mau-chu-de/ (một thư mục dữ liệu, không sửa code engine)
 * build bằng VITE_THEME=mau-chu-de chạy được: màn tiêu đề, Sổ tay hiện đúng 3 loài mẫu với hình lấy từ FILE
 * (A, B: art/<id>.svg; C: art/<id>.png), cảnh lặn dựng được texture từ các file đó (A uốn thân, B hình cứng, C ảnh PNG).
 * Chỉ chạy bằng: npx playwright test -c playwright.theme.config.ts (cổng 4313). Cả desktop (1366×768) và mobile (390×844).
 */
test.skip(process.env.LAN_SAU_THEME_E2E !== 'mau-chu-de', 'chỉ chạy với playwright.theme.config.ts (chủ đề mẫu)');
test.describe.configure({ timeout: 240_000 });

const SAVE_KEY = 'lan-sau-save-v1';
const TEST_SAVE_KEY = 'lan-sau-save-v1_test';
const IDS = ['loai_mau_a', 'loai_mau_b', 'loai_mau_c'];

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** Bộ lưu gieo sẵn: đã xem hướng dẫn, đã ghi nhận cả 3 loài mẫu (để Sổ tay hiện hình). */
async function seed(page: Page, key: string) {
  await page.addInitScript(
    ([k, ids]) => {
      if (localStorage.getItem(k)) return;
      const now = Date.now();
      const species = Object.fromEntries(ids.map((id) => [id, { count: 1, bestStars: 1, firstSeen: now }]));
      const save = { version: 3, tutorialDone: true, onboardingDone: true, species, upgrades: { tank: 3, fins: 2, macro: 1, scanner: 1, lamp: 1, sub: 1 }, settings: { tutorial: false, compareAutoShow: false } };
      localStorage.setItem(k, JSON.stringify(save));
    },
    [key, IDS] as const,
  );
}

test('chủ đề mẫu: màn tiêu đề mở được, đếm đúng 3 loài, không lỗi trang', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, SAVE_KEY);
  await page.goto('./');
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('.title-foot .pill').first()).toContainText('3/3');
  expect(errors).toEqual([]);
});

test('chủ đề mẫu: màn Bản đồ và Chế độ lớp học đọc vùng từ theme.json (không lỗi trang)', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, SAVE_KEY);
  await page.goto('./');
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  // Bản đồ: một điểm lặn cho vùng duy nhất của chủ đề mẫu (vị trí từ regions[].map)
  await page.locator('.menu .btn.primary').click();
  await expect(page.locator('svg .spot')).toHaveCount(1, { timeout: 30_000 });
  await page.locator('.topbar .btn.icon').first().click();
  await expect(page.locator('.title-wrap h1')).toBeVisible();
  // Chế độ lớp học: vùng mặc định = defaultRegion của chủ đề mẫu
  await page.getByRole('button', { name: '🏫 Chế độ lớp học', exact: true }).click();
  await expect(page.locator('.class-region')).toHaveCount(1);
  await expect(page.locator('.class-region.on')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('chủ đề mẫu: Sổ tay hiện 3 loài với hình lấy từ file svg/png (không phải hình tạm)', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, SAVE_KEY);
  await page.goto('./');
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  await page.locator('.menu .btn', { hasText: 'Sổ tay' }).click();
  await expect(page.locator('.journal-screen')).toBeVisible();
  await expect(page.locator('.scard')).toHaveCount(3);
  const src = async (id: string) => decodeURIComponent((await page.locator(`.scard[data-species="${id}"] img`).first().getAttribute('src')) ?? '');
  const a = await src('loai_mau_a');
  expect(a).toContain('data:image/svg+xml');
  expect(a).toContain('id="loai_mau_a__than"'); // id trong file SVG đã có tiền tố của loài
  expect(a).not.toContain('tam_loai_mau_a'); // không phải hình tạm (src/art/placeholder.ts)
  expect(await src('loai_mau_b')).toContain('id="loai_mau_b__mai"');
  const c = await src('loai_mau_c');
  expect(c).toContain('data:image/png;base64,');
  expect(c).toContain('scale(-1 1)'); // art.facing = "left" → engine lật cho đầu quay sang phải
  // hình hiện ra thật (ảnh SVG giải mã được, có kích thước)
  for (const id of IDS) {
    const ok = await page
      .locator(`.scard[data-species="${id}"] img`)
      .first()
      .evaluate(async (img: HTMLImageElement) => {
        if (!img.complete) await new Promise((r) => img.addEventListener('load', r, { once: true }));
        return img.naturalWidth > 0;
      });
    expect(ok, `hình ${id} hiện được`).toBe(true);
  }
  // thẻ nhanh của loài C (ảnh PNG) mở được
  await page.locator('.scard[data-species="loai_mau_c"]').click();
  await expect(page.locator('.quick-card, .qc-img').first()).toBeVisible();
  expect(errors).toEqual([]);
});

type View = { rope?: unknown; bodyImg?: unknown; built: { body: { key: string } | null; art: { id: string; animation: string } } };
type Scene = {
  ready: boolean;
  ended: boolean;
  diver: unknown;
  params: { region: string; tier: number; mode: string };
  creatures: { sp: { id: string }; view: View }[];
  spawnTest(id: string): Promise<boolean>;
  textures: { get(k: string): { getSourceImage(): HTMLCanvasElement } };
};
type W = { __game: { scene: { getScene(k: string): Scene | null } } };

async function diveTo(page: Page, region: string, tier: number) {
  await page.locator('.tb-tools').click();
  await page.locator(`[data-jump="${region}:${tier}"]`).click();
  await page.waitForFunction(
    ([r, t]) => {
      const sc = (window as unknown as W).__game?.scene.getScene('Dive');
      return !!sc && sc.ready && !!sc.diver && !sc.ended && sc.params.mode === 'dive' && sc.params.region === r && sc.params.tier === t && !document.querySelector('.loading');
    },
    [region, tier] as const,
    { timeout: 150_000 },
  );
}

/** Gọi loài ra trước mặt (chế độ kiểm thử) rồi đọc texture thân: kiểu hiển thị + số điểm ảnh không trong suốt. */
async function summonAndInspect(page: Page, id: string) {
  return page.evaluate(async (sid) => {
    const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
    if (!(await sc.spawnTest(sid))) return null;
    const c = [...sc.creatures].reverse().find((x) => x.sp.id === sid)!;
    const key = c.view.built.body!.key;
    const cv = sc.textures.get(key).getSourceImage();
    const g = cv.getContext('2d')!;
    const data = g.getImageData(0, 0, cv.width, cv.height).data;
    let opaque = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 20) opaque++;
    return { animation: c.view.built.art.animation, rope: !!c.view.rope, image: !!c.view.bodyImg, w: cv.width, h: cv.height, frac: opaque / (cv.width * cv.height) };
  }, id);
}

test('chủ đề mẫu: cảnh lặn dựng texture từ file – A (SVG, uốn thân), B (SVG, hình cứng), C (PNG)', async ({ page }) => {
  const errors = watchErrors(page);
  await seed(page, TEST_SAVE_KEY);
  await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  await diveTo(page, 'vung_mau', 1);
  const a = await summonAndInspect(page, 'loai_mau_a');
  expect(a).toMatchObject({ animation: 'fish', rope: true });
  expect(a!.frac, 'thân loài A có hình').toBeGreaterThan(0.25);
  const b = await summonAndInspect(page, 'loai_mau_b');
  expect(b).toMatchObject({ animation: 'static', rope: false, image: true });
  expect(b!.frac).toBeGreaterThan(0.25);
  await diveTo(page, 'vung_mau', 2);
  const c = await summonAndInspect(page, 'loai_mau_c');
  expect(c).toMatchObject({ animation: 'fish', rope: true });
  expect(c!.frac, 'ảnh PNG nhúng trong SVG vẽ được lên texture').toBeGreaterThan(0.25);
  expect(errors).toEqual([]);
});
