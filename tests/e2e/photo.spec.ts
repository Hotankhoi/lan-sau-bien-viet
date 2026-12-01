import { expect, test, type Page } from '@playwright/test';

/**
 * Ảnh chụp nét: ảnh xem ở màn so sánh / Sổ tay là bản vẽ lại ở cỡ lớn (không phải ảnh nhỏ phóng to), giữ qua lần tải lại trang,
 * gắn đúng với ảnh nhỏ trong bộ lưu; chụp xong camera và thợ lặn trở lại như cũ.
 */

const SAVE_KEY = 'lan-sau-save-v1_test';
const ID = 'ca_map_vay_den';

type Cam = { zoom: number; originX: number; originY: number; useBounds: boolean; worldView: { x: number; y: number } };
type Scene = {
  ready: boolean;
  ended: boolean;
  diver: { visible: boolean } | null;
  photoHold: boolean;
  params: { mode: string };
  session: { photos: { speciesId: string | null; stars: number }[] };
  creatures: { x: number; y: number; sp: { id: string } }[];
  cameras: { main: Cam };
};
type W = { __game: { scale: { width: number }; canvas: HTMLCanvasElement; scene: { getScene(k: string): Scene | null } } };

async function closeRotateHint(page: Page) {
  const rotate = page.locator('.rotate-hint:not([hidden]) .rh-close');
  if (await rotate.isVisible()) await rotate.click({ timeout: 5_000 }).catch(() => {});
}

const camState = (page: Page) =>
  page.evaluate(() => {
    const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
    const c = sc.cameras.main;
    return { zoom: c.zoom, ox: c.originX, oy: c.originY, bounds: c.useBounds, diver: sc.diver!.visible, hold: sc.photoHold };
  });

test('ảnh chụp nét: so sánh và Sổ tay dùng bản 1200 px, còn sau khi tải lại, không lẫn ảnh khác', async ({ page }, info) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((key) => {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 3,
        tutorialDone: true,
        onboardingDone: true,
        upgrades: { tank: 3, fins: 2, scanner: 1, lamp: 1, sub: 1 },
        stats: { dives: 5, deepestTier: 3 },
        settings: { quality: 'high', tutorial: false, compareAutoShow: true },
      }),
    );
  }, SAVE_KEY);
  await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  await closeRotateHint(page);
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
  const before = await camState(page);

  await test.step('chụp được cá mập vây đen', async () => {
    await page.locator('.test-banner .tb-tools').click();
    await page.locator('.tt-select').selectOption(ID);
    await page.locator('.tt-call').click();
    await expect(page.locator('.test-panel')).toBeHidden();
    await page.waitForFunction((id) => (window as unknown as W).__game.scene.getScene('Dive')!.creatures.at(-1)?.sp.id === id, ID, { timeout: 60_000 });
    const pos = () =>
      page.evaluate((id) => {
        const g = (window as unknown as W).__game;
        const sc = g.scene.getScene('Dive')!;
        const c = [...sc.creatures].reverse().find((o) => o.sp.id === id)!;
        const cam = sc.cameras.main;
        const k = g.canvas.getBoundingClientRect().width / g.scale.width;
        return { x: (c.x - cam.worldView.x) * cam.zoom * k, y: (c.y - cam.worldView.y) * cam.zoom * k };
      }, ID);
    const vp = page.viewportSize()!;
    const clamp = (v: number, max: number) => Math.min(max - 12, Math.max(12, v));
    await expect(async () => {
      let p = await pos();
      await page.mouse.move(clamp(p.x, vp.width), clamp(p.y, vp.height));
      await page.mouse.down({ button: 'right' });
      await page.waitForTimeout(500);
      p = await pos();
      await page.mouse.move(clamp(p.x, vp.width), clamp(p.y, vp.height));
      await page.waitForTimeout(150);
      await page.mouse.down({ button: 'left' });
      await page.mouse.up({ button: 'left' });
      await page.mouse.up({ button: 'right' });
      await page.waitForTimeout(400);
      const got = await page.evaluate((id) => (window as unknown as W).__game.scene.getScene('Dive')!.session.photos.some((q) => q.speciesId === id && q.stars > 0), ID);
      expect(got).toBe(true);
    }).toPass({ timeout: 90_000 });
  });

  await test.step('camera và thợ lặn trở lại như cũ', async () => {
    await expect.poll(async () => (await camState(page)).hold).toBe(false);
    expect(await camState(page)).toEqual(before);
  });

  await test.step('thẻ loài mới → màn so sánh hiện ảnh nét', async () => {
    const card = page.locator('.discover .btn.primary');
    await card.click({ timeout: 30_000 });
    const img = page.locator(`.cmp.compare .cmp-frame.game img`);
    await expect(img).toHaveAttribute('data-hd', '1');
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1200);
    expect(await img.evaluate((i: HTMLImageElement) => i.naturalHeight)).toBe(840);
    await page.screenshot({ path: info.outputPath('so-sanh.png') });
    await page.locator('.cmp-done').click();
  });

  await test.step('bộ lưu chỉ giữ ảnh nhỏ', async () => {
    const thumb = await page.evaluate(([k, id]) => JSON.parse(localStorage.getItem(k)!).species[id].photo as string, [SAVE_KEY, ID] as const);
    expect(thumb.length).toBeLessThan(60_000);
    const w = await page.evaluate(async (src) => {
      const i = new Image();
      i.src = src;
      await i.decode();
      return i.naturalWidth;
    }, thumb);
    expect(w).toBe(480);
  });

  const openCard = async () => {
    await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
    await expect(page.locator('.loading')).toHaveCount(0, { timeout: 60_000 });
    await closeRotateHint(page);
    await page.locator('.menu .btn').nth(1).click();
    await page.locator(`.jcard[data-species="${ID}"], [data-species="${ID}"]`).first().click();
    return page.locator('.qcard .qc-img img');
  };

  await test.step('tải lại trang: Sổ tay vẫn hiện ảnh nét', async () => {
    const img = await openCard();
    await expect(img).toHaveAttribute('data-hd', '1');
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1200);
  });

  await test.step('ảnh nhỏ trong bộ lưu khác đi (khôi phục sao lưu…) → không dùng nhầm ảnh nét cũ', async () => {
    await page.evaluate(
      ([k, id]) => {
        const s = JSON.parse(localStorage.getItem(k)!);
        const c = document.createElement('canvas');
        c.width = 300;
        c.height = 210;
        s.species[id].photo = c.toDataURL('image/jpeg');
        localStorage.setItem(k, JSON.stringify(s));
      },
      [SAVE_KEY, ID] as const,
    );
    const img = await openCard();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(300);
    await page.waitForTimeout(600);
    expect(await img.getAttribute('data-hd')).toBeNull();
  });
  expect(errors).toEqual([]);
});
