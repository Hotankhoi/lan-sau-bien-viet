import { expect, test, type Page } from '@playwright/test';

/** Các lớp giao diện chồng nhau khi lặn: thẻ loài mới, Tạm dừng, Sổ tay, hướng dẫn, gợi ý khung ngắm. */

const SAVE_KEY = 'lan-sau-save-v1_test';
const ID = 'ca_map_vay_den';

type Scene = {
  ready: boolean;
  ended: boolean;
  diver: object | null;
  oxygen: number;
  params: { mode: string };
  session: { photos: { speciesId: string | null; stars: number }[] };
  creatures: { x: number; y: number; sp: { id: string } }[];
  cameras: { main: { zoom: number; worldView: { x: number; y: number } } };
};
type W = { __game: { scale: { width: number }; canvas: HTMLCanvasElement; scene: { getScene(k: string): Scene | null } } };

const oxygen = (page: Page) => page.evaluate(() => (window as unknown as W).__game.scene.getScene('Dive')!.oxygen);

async function startDive(page: Page, opts: { tutorial?: boolean } = {}) {
  const save = JSON.stringify({
    version: 3,
    tutorialDone: !opts.tutorial,
    onboardingDone: true,
    upgrades: { tank: 3, fins: 2, scanner: 1, lamp: 1, sub: 1 },
    stats: { dives: 5, deepestTier: 3 },
    settings: { quality: 'high', tutorial: !!opts.tutorial, compareAutoShow: false },
  });
  await page.addInitScript(
    ([key, s]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, s);
    },
    [SAVE_KEY, save] as const,
  );
  await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  const rotate = page.locator('.rotate-hint:not([hidden]) .rh-close');
  if (await rotate.isVisible()) await rotate.click({ timeout: 5_000 }).catch(() => {});
  await page.locator('.test-banner .tb-tools').click();
  await page.locator('[data-jump="mien_trung:1"]').click();
  await page.waitForFunction(
    () => {
      const sc = (window as unknown as W).__game?.scene.getScene('Dive');
      return !!sc && sc.ready && !!sc.diver && !sc.ended && sc.params.mode === 'dive' && !document.querySelector('.loading');
    },
    undefined,
    { timeout: 150_000 },
  );
}

async function shootShark(page: Page) {
  await page.locator('.test-banner .tb-tools').click();
  await page.locator('.tt-select').selectOption(ID);
  await page.locator('.tt-call').click();
  await expect(page.locator('.test-panel')).toBeHidden();
  await page.waitForFunction((id) => (window as unknown as W).__game.scene.getScene('Dive')!.creatures.at(-1)?.sp.id === id, ID, { timeout: 60_000 });
  const vp = page.viewportSize()!;
  const aim = async () => {
    const p = await page.evaluate((id) => {
      const g = (window as unknown as W).__game;
      const sc = g.scene.getScene('Dive')!;
      const c = [...sc.creatures].reverse().find((o) => o.sp.id === id)!;
      const cam = sc.cameras.main;
      const k = g.canvas.getBoundingClientRect().width / g.scale.width;
      return { x: (c.x - cam.worldView.x) * cam.zoom * k, y: (c.y - cam.worldView.y) * cam.zoom * k };
    }, ID);
    await page.mouse.move(Math.min(vp.width - 12, Math.max(12, p.x)), Math.min(vp.height - 12, Math.max(12, p.y)));
  };
  await expect(async () => {
    await aim();
    await page.mouse.down({ button: 'right' });
    await page.waitForTimeout(500);
    await aim();
    await page.waitForTimeout(150);
    await page.mouse.down({ button: 'left' });
    await page.mouse.up({ button: 'left' });
    await page.mouse.up({ button: 'right' });
    const got = () => page.evaluate((id) => (window as unknown as W).__game.scene.getScene('Dive')!.session.photos.some((q) => q.speciesId === id && q.stars > 0), ID);
    await expect.poll(got, { timeout: 1_500, intervals: [50] }).toBe(true);
  }).toPass({ timeout: 90_000 });
}

test('thẻ loài mới: Esc/Tab không mở màn khác đè lên, game vẫn đứng (oxy không tụt)', async ({ page }) => {
  test.setTimeout(300_000);
  await startDive(page);
  await shootShark(page);
  const card = page.locator('.discover .btn.primary');
  await expect(card).toBeVisible({ timeout: 30_000 });
  const o2 = await oxygen(page);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(1500);
  await expect(page.locator('.pause-menu')).toHaveCount(0);
  await expect(page.locator('.journal-screen')).toHaveCount(0);
  expect(await oxygen(page)).toBeCloseTo(o2, 5);
  await card.click();
  await expect(page.locator('.discover')).toHaveCount(0);
  await expect.poll(() => oxygen(page)).toBeLessThan(o2);
});

test('thẻ loài mới tới lúc đang tạm dừng → đợi tới khi chơi tiếp', async ({ page }) => {
  test.setTimeout(300_000);
  await startDive(page);
  await shootShark(page);
  // Esc ngay sau khi chụp (thẻ hiện sau ~0,5 giây); thẻ kịp hiện trước thì Esc không có tác dụng
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1500);
  if (await page.locator('.pause-menu').count()) {
    await expect(page.locator('.discover')).toHaveCount(0);
    await page.keyboard.press('Escape');
  }
  await expect(page.locator('.discover')).toHaveCount(1, { timeout: 10_000 });
  const o2 = await oxygen(page);
  await page.waitForTimeout(800);
  expect(await oxygen(page)).toBeCloseTo(o2, 5);
});

test('Tạm dừng → Sổ tay: Sổ tay nằm trên, đóng lại thì về màn tạm dừng', async ({ page }) => {
  test.setTimeout(240_000);
  await startDive(page);
  await page.keyboard.press('Escape');
  await page.locator('.pause-menu .btn').nth(1).click();
  await expect(page.locator('.journal-screen')).toBeVisible();
  await expect(page.locator('.pause-menu')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.journal-screen')).toHaveCount(0);
  await expect(page.locator('.pause-menu')).toBeVisible();
  const o2 = await oxygen(page);
  await page.waitForTimeout(700);
  expect(await oxygen(page)).toBeCloseTo(o2, 5);
  await page.locator('.pause-menu .btn.primary').click();
  await expect.poll(() => oxygen(page)).toBeLessThan(o2);
});

test('hướng dẫn không che khung ngắm ở phía dưới màn hình', async ({ page }, info) => {
  test.setTimeout(240_000);
  await startDive(page, { tutorial: true });
  const tut = page.locator('.tutorial');
  await expect(tut).toBeVisible({ timeout: 20_000 });
  const vp = page.viewportSize()!;
  await page.mouse.move(vp.width / 2, vp.height - 120);
  await page.mouse.down({ button: 'right' });
  await expect(async () => {
    const t = (await tut.boundingBox())!;
    const f = (await page.locator('.viewfinder').boundingBox())!;
    expect(t.y >= f.y + f.height || t.y + t.height <= f.y).toBe(true);
  }).toPass({ timeout: 10_000 });
  await page.screenshot({ path: info.outputPath('huong-dan.png') });
  await page.mouse.up({ button: 'right' });
});
