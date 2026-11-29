import { expect, test, type Page } from '@playwright/test';
import species from '../../src/themes/bien-viet/species.json' with { type: 'json' };

/**
 * Luồng F – thử thách khi lặn (mục 6.1): chạm san hô bị trừ Điểm Xanh đúng MỘT lần trong thời gian chờ;
 * hết oxy → tự nổi lên, GIỮ NGUYÊN ảnh và rác; nút Lặn nhanh (tầng đã khám phá, tôn trọng khóa) + loài bí ẩn.
 * Chạy cả desktop (1366×768) và mobile (390×844). Dùng ?test=1 (bộ lưu kiểm thử riêng, gieo sẵn) + bảng 🧰.
 * Tải cảnh lặn là phần chậm nhất → mỗi bài chỉ tải một lượt lặn, các bước nằm trong test.step.
 */

const SAVE_KEY = 'lan-sau-save-v1_test';

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

type Creature = { x: number; y: number; sp: { id: string; nameVi: string; danger: string }; view: { visible: boolean; halfH: number }; identifiable: boolean };
type Coral = { ex: number; ey: number };
type Scene = {
  ready: boolean;
  ended: boolean;
  diver: unknown;
  dx: number;
  dy: number;
  dvx: number;
  dvy: number;
  oxygen: number;
  elapsed: number;
  mysteryId: string | null;
  params: { region: string; tier: number; mode: string };
  session: { photos: { speciesId: string | null; stars: number }[]; trash: number; coralHits: number; green: number };
  creatures: Creature[];
  trash: { x: number; y: number; taken: boolean }[];
  world: { corals: Coral[]; rocks: { x: number; y: number; r: number }[]; groundY(x: number): number };
  cameras: { main: { zoom: number; worldView: { x: number; y: number }; centerOn(x: number, y: number): void } };
};
type W = { __game: { scale: { width: number }; canvas: HTMLCanvasElement; scene: { getScene(k: string): Scene | null } } };

/** Bộ lưu kiểm thử gieo sẵn (khóa riêng của ?test=1): đã xem hướng dẫn, nâng cấp tối đa. */
async function seedSave(page: Page, extra: Record<string, unknown> = {}) {
  await page.addInitScript(
    ([key, more]) => {
      if (localStorage.getItem(key)) return;
      const save = {
        version: 3,
        tutorialDone: true,
        onboardingDone: true,
        green: 100,
        upgrades: { tank: 3, fins: 2, macro: 1, scanner: 1, lamp: 1, sub: 1 },
        stats: { dives: 5, deepestTier: 3 },
        settings: { quality: 'high', tutorial: false, compareAutoShow: false },
        ...more,
      };
      localStorage.setItem(key, JSON.stringify(save));
    },
    [SAVE_KEY, extra] as const,
  );
}

const readSave = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), SAVE_KEY);

async function waitDiveReady(page: Page) {
  await page.waitForFunction(
    () => {
      const sc = (window as unknown as W).__game?.scene.getScene('Dive');
      return !!sc && sc.ready && !!sc.diver && !sc.ended && sc.params.mode === 'dive' && !document.querySelector('.loading');
    },
    undefined,
    { timeout: 150_000 },
  );
}

async function openTitle(page: Page) {
  await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
}

/** Lặn ngay qua nút "Nhảy nhanh" của bảng 🧰 */
async function jumpDive(page: Page, jump: string) {
  await page.locator('.test-banner .tb-tools').click();
  await page.locator(`[data-jump="${jump}"]`).click();
  await waitDiveReady(page);
}

async function summon(page: Page, id: string) {
  const before = await page.evaluate(() => (window as unknown as W).__game.scene.getScene('Dive')!.creatures.length);
  await page.locator('.test-banner .tb-tools').click();
  await page.locator('.tt-select').selectOption(id);
  await page.locator('.tt-call').click();
  await page.waitForFunction((n) => (window as unknown as W).__game.scene.getScene('Dive')!.creatures.length > n, before, { timeout: 60_000 });
  await expect(page.locator('.test-panel')).toBeHidden();
}

async function lastCreatureOnScreen(page: Page) {
  return page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const sc = g.scene.getScene('Dive')!;
    const c = sc.creatures[sc.creatures.length - 1];
    const cam = sc.cameras.main;
    const k = g.canvas.getBoundingClientRect().width / g.scale.width;
    return { x: (c.x - cam.worldView.x) * cam.zoom * k, y: (c.y - cam.worldView.y) * cam.zoom * k, name: c.sp.nameVi };
  });
}

test.describe('Thử thách khi lặn (luồng F)', () => {
  test('san hô trừ Điểm Xanh đúng một lần trong thời gian chờ; hết oxy tự nổi lên, giữ ảnh và rác', async ({ page }, info) => {
    test.setTimeout(360_000);
    const errors = watchErrors(page);
    const mobile = info.project.name === 'mobile';
    // cá mập vây đen đã có trong Sổ tay → chụp không bật thẻ "loài mới" (chặn màn hình)
    await seedSave(page, { species: { ca_map_vay_den: { count: 1, bestStars: 1, firstSeen: 1 } } });
    await openTitle(page);
    await jumpDive(page, 'mien_trung:1');

    await test.step('tầng vừa lặn được ghi vào stats.visitedTiers', async () => {
      expect((await readSave(page)).stats.visitedTiers).toContain('mien_trung:1');
    });

    await test.step('chạm san hô: trừ đúng 3 Điểm Xanh một lần, chờ ≥ 3 giây mới trừ tiếp', async () => {
      const green0 = (await readSave(page)).green as number;
      expect(green0).toBe(100);
      // giữ thợ lặn nằm trong một khóm san hô (xa sinh vật nguy hiểm) cho tới khi bị trừ lần thứ hai
      const r = await page.evaluate(
        () =>
          new Promise<{ hits: { t: number; green: number }[]; timeout: boolean }>((resolve) => {
            const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
            const danger = sc.creatures.filter((c) => c.sp.danger === 'nguy_hiem' || c.sp.danger === 'cuc_ky_nguy_hiem');
            // khóm san hô xa sinh vật nguy hiểm nhất và không sát đá (đá đẩy thợ lặn ra)
            const far = (c: Coral) => Math.min(1e9, ...danger.map((d) => Math.hypot(d.x - c.ex, d.y - c.ey)));
            const ok = sc.world.corals.filter((c) => sc.world.rocks.every((r) => Math.hypot(r.x - c.ex, r.y - c.ey) > r.r + 80));
            const coral = (ok.length ? ok : sc.world.corals).reduce((a, b) => (far(b) > far(a) ? b : a));
            const read = () => (JSON.parse(localStorage.getItem('lan-sau-save-v1_test') ?? '{}').green as number) ?? -1;
            const hits: { t: number; green: number }[] = [];
            let last = sc.session.coralHits;
            const t0 = performance.now();
            const tick = () => {
              // lỡ chạm sinh vật nguy hiểm → đóng thẻ cảnh báo để chơi tiếp
              (document.querySelector('.modal.warn .btn.primary') as HTMLElement | null)?.click();
              sc.dx = coral.ex;
              sc.dy = coral.ey;
              sc.dvx = 0;
              sc.dvy = 0;
              if (sc.session.coralHits !== last) {
                last = sc.session.coralHits;
                hits.push({ t: sc.elapsed, green: read() });
              }
              if (hits.length >= 2) return resolve({ hits, timeout: false });
              if (performance.now() - t0 > 40_000) return resolve({ hits, timeout: true });
              requestAnimationFrame(tick);
            };
            tick();
          }),
      );
      expect(r.timeout).toBe(false);
      expect(r.hits).toHaveLength(2);
      // lần 1: trừ đúng 3; trong suốt thời gian chờ không bị trừ thêm; lần 2 cách lần 1 ít nhất 3 giây (giờ trong game)
      expect(r.hits[0].green).toBe(green0 - 3);
      expect(r.hits[1].t - r.hits[0].t).toBeGreaterThanOrEqual(3 - 0.06);
      expect(r.hits[1].green).toBe(green0 - 6);
      await expect(page.locator('.toast', { hasText: 'Đừng chạm san hô' }).first()).toBeAttached();
      // bơi ra khỏi san hô
      await page.evaluate(() => {
        const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
        sc.dx = 700;
        sc.dy = Math.max(120, sc.world.groundY(700) - 520);
        sc.cameras.main.centerOn(sc.dx, sc.dy);
      });
    });

    await test.step('chụp được một sinh vật', async () => {
      await summon(page, 'ca_map_vay_den');
      await page.waitForTimeout(400);
      // máy bận (cả bộ e2e chạy cùng lúc) → sinh vật đã bơi đi giữa lúc đọc vị trí và lúc chạm → chạm vào nước trống = thôi ngắm.
      // Thử ngắm + chụp tối đa 3 lần; điều cần kiểm (ảnh có tên loài) giữ nguyên.
      const pop = page.locator('.photo-pop .pp-name');
      for (let attempt = 0; attempt < 3 && !(await pop.count()); attempt++) {
        let pos = await lastCreatureOnScreen(page);
        if (mobile) {
          await page.touchscreen.tap(pos.x, pos.y);
          await page.waitForTimeout(700);
          pos = await lastCreatureOnScreen(page);
          await page.touchscreen.tap(pos.x, pos.y);
        } else {
          await page.mouse.move(pos.x, pos.y);
          await page.mouse.down({ button: 'right' });
          await page.waitForTimeout(700);
          pos = await lastCreatureOnScreen(page);
          await page.mouse.move(pos.x, pos.y);
          await page.waitForTimeout(150);
          await page.mouse.down({ button: 'left' });
          await page.mouse.up({ button: 'left' });
          await page.mouse.up({ button: 'right' });
        }
        await pop.waitFor({ timeout: 5000 }).catch(() => {});
      }
      await expect(pop).not.toHaveClass(/pp-none/);
      // nếu khung bắt được một loài khác chưa có trong Sổ tay → đóng thẻ ghi nhận để chơi tiếp
      await page.waitForTimeout(2000);
      const card = page.locator('.discover .btn.primary');
      if (await card.count()) await card.first().click();
      await expect.poll(() => page.evaluate(() => (window as unknown as W).__game.scene.getScene('Dive')!.session.photos.filter((p) => p.speciesId && p.stars > 0).length)).toBeGreaterThanOrEqual(1);
    });

    await test.step('nhặt được rác', async () => {
      const picked = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
            const danger = sc.creatures.filter((c) => c.sp.danger === 'nguy_hiem' || c.sp.danger === 'cuc_ky_nguy_hiem');
            const far = (t: { x: number; y: number }) => Math.min(1e9, ...danger.map((d) => Math.hypot(d.x - t.x, d.y - t.y)));
            const tr = sc.trash.filter((t) => !t.taken).reduce((a, b) => (far(b) > far(a) ? b : a));
            let n = 0;
            const tick = () => {
              (document.querySelector('.modal.warn .btn.primary') as HTMLElement | null)?.click();
              sc.dx = tr.x;
              sc.dy = tr.y;
              sc.dvx = 0;
              sc.dvy = 0;
              if (sc.session.trash > 0 || ++n > 600) return resolve(sc.session.trash);
              requestAnimationFrame(tick);
            };
            tick();
          }),
      );
      expect(picked).toBeGreaterThanOrEqual(1);
    });

    await test.step('hết oxy: tự nổi lên an toàn, tổng kết còn nguyên ảnh và rác, tiến trình được lưu', async () => {
      const before = await page.evaluate(() => {
        const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
        return { photos: sc.session.photos.filter((p) => p.speciesId && p.stars > 0).map((p) => p.speciesId!), trash: sc.session.trash };
      });
      const save0 = await readSave(page);
      await page.evaluate(() => {
        (window as unknown as W).__game.scene.getScene('Dive')!.oxygen = 0.0005;
      });
      const summary = page.locator('.summary');
      await expect(summary).toBeVisible({ timeout: 30_000 });
      await expect(summary).toContainText('Hết oxy');
      // ảnh: mỗi loài đã chụp có một ô trong tổng kết
      await expect(summary.locator('.photos figure')).toHaveCount(new Set(before.photos).size);
      const trashStat = summary.locator('.sum-stats .stat', { hasText: 'Rác đã nhặt' }).locator('.v');
      await expect(trashStat).toHaveText(String(before.trash));
      const save = await readSave(page);
      expect(save.stats.dives).toBe(save0.stats.dives + 1);
      expect(save.stats.trashTotal).toBeGreaterThanOrEqual(before.trash);
      for (const id of before.photos) expect(save.species[id]).toBeTruthy();
      expect(save.species.ca_map_vay_den.count).toBeGreaterThanOrEqual(1);
    });

    expect(errors).toEqual([]);
  });

  test('Lặn nhanh: chỉ tầng đã khám phá và không bị khóa; bấm là lặn thẳng; loài bí ẩn xuất hiện có dấu "?"', async ({ page }) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    // đã lặn Miền Trung T2 + Khơi xa T3 (Khơi xa còn khóa: chưa đủ 24 loài); có loài ghi nhận ở Miền Trung T1
    await seedSave(page, {
      stats: { dives: 5, deepestTier: 3, visitedTiers: ['mien_trung:2', 'khoi_xa:3'] },
      species: { ca_khoang_co: { count: 1, bestStars: 1, firstSeen: 1 } },
      mystery: [{ speciesId: 'rua_doi_moi', taskId: 'mien_trung_3_loai', unlockedAt: 1, foundAt: null }],
    });
    await openTitle(page);

    await test.step('hàng Lặn nhanh: đúng các tầng, nút ≥ 48 px, gọn, không tràn ngang', async () => {
      const row = page.locator('.quickdive');
      await expect(row).toBeVisible();
      const keys = await row.locator('[data-qd]').evaluateAll((els) => els.map((e) => e.getAttribute('data-qd')));
      expect(keys).toEqual(['mien_trung:1', 'mien_trung:2']);
      for (const b of await row.locator('[data-qd]').all()) {
        const box = (await b.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(48);
        expect(box.height).toBeGreaterThanOrEqual(48);
      }
      const rb = (await row.boundingBox())!;
      expect(rb.height).toBeLessThan(80);
      const vw = page.viewportSize()!.width;
      expect(rb.x).toBeGreaterThanOrEqual(0);
      expect(rb.x + rb.width).toBeLessThanOrEqual(vw + 0.5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(vw);
      // màn tiêu đề (dọc 390×844 lẫn 1366×768) cuộn được tới hàng Lặn nhanh
      const scrollable = await page.evaluate(() => {
        const s = document.querySelector('.title-wrap')?.parentElement as HTMLElement;
        return getComputedStyle(s).overflowY;
      });
      expect(['auto', 'scroll']).toContain(scrollable);
      await row.scrollIntoViewIfNeeded();
      await expect(row.locator('[data-qd="mien_trung:1"]')).toBeInViewport();
    });

    await test.step('bấm Miền Trung T1 → lặn thẳng xuống đó (không qua bản đồ)', async () => {
      await page.locator('[data-qd="mien_trung:1"]').click();
      await waitDiveReady(page);
      const p = await page.evaluate(() => (window as unknown as W).__game.scene.getScene('Dive')!.params);
      expect(p).toMatchObject({ region: 'mien_trung', tier: 1, mode: 'dive' });
      await expect(page.locator('.map-layout')).toHaveCount(0);
      expect((await readSave(page)).stats.visitedTiers).toEqual(expect.arrayContaining(['mien_trung:1', 'mien_trung:2', 'khoi_xa:3']));
    });

    await test.step('loài bí ẩn có mặt trong lượt và có dấu "?" lấp lánh', async () => {
      const has = await page.evaluate(() => {
        const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
        return { id: sc.mysteryId, present: sc.creatures.some((c) => c.sp.id === 'rua_doi_moi') };
      });
      expect(has).toEqual({ id: 'rua_doi_moi', present: true });
      await expect(page.locator('.toast', { hasText: 'loài bí ẩn' }).first()).toBeAttached({ timeout: 10_000 });
      // đưa thợ lặn + camera tới cạnh nó (đứng yên → loài nhút nhát không bỏ chạy)
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
            const c = sc.creatures.find((q) => q.sp.id === 'rua_doi_moi')!;
            let n = 0;
            const tick = () => {
              sc.dx = c.x - 260;
              sc.dy = c.y;
              sc.dvx = 0;
              sc.dvy = 0;
              sc.cameras.main.centerOn(c.x - 130, c.y);
              if (++n > 40) return resolve();
              requestAnimationFrame(tick);
            };
            tick();
          }),
      );
      const mark = page.locator('.hud .marker.new');
      await expect(mark.first()).toBeVisible({ timeout: 15_000 });
      await expect(mark.first()).toHaveText('?');
    });

    expect(errors).toEqual([]);
  });

  test('Lặn nhanh: mở hết 9 tầng thì hàng vẫn gọn trong khung, không đẩy menu tràn ra ngoài', async ({ page }, info) => {
    const errors = watchErrors(page);
    const mobile = info.project.name === 'mobile';
    const all = ['bac_bo:1', 'bac_bo:2', 'mien_trung:1', 'mien_trung:2', 'mien_nam:1', 'mien_nam:2', 'khoi_xa:1', 'khoi_xa:2', 'khoi_xa:3'];
    // 24 loài + bình oxy cấp 2 + tàu lặn + đèn → mọi vùng/tầng đều mở
    const found = Object.fromEntries((species as { id: string }[]).slice(0, 24).map((s) => [s.id, { count: 1, bestStars: 1, firstSeen: 1 }]));
    await seedSave(page, { stats: { dives: 9, deepestTier: 3, visitedTiers: all }, species: found });
    await openTitle(page);
    const row = page.locator('.quickdive');
    await expect(row).toBeVisible();
    expect(await row.locator('[data-qd]').evaluateAll((els) => els.map((e) => e.getAttribute('data-qd')))).toEqual(all);
    const vw = page.viewportSize()!.width;
    for (const sel of ['.title-wrap .menu', '.quickdive']) {
      const b = (await page.locator(sel).boundingBox())!;
      expect(b.x, sel).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width, sel).toBeLessThanOrEqual(vw + 0.5);
    }
    expect((await row.boundingBox())!.height).toBeLessThan(80);
    // màn tiêu đề không bị cuộn ngang
    const sx = await page.evaluate(() => {
      const s = document.querySelector('.title-wrap')!.parentElement as HTMLElement;
      return s.scrollWidth - s.clientWidth;
    });
    expect(sx).toBeLessThanOrEqual(1);
    // hàng dài hơn màn hình dọc → danh sách tự cuộn ngang bên trong hàng; nút cuối vẫn tới được (cả desktop)
    if (mobile) expect(await row.locator('.qd-list').evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await row.scrollIntoViewIfNeeded();
    const last = row.locator('[data-qd="khoi_xa:3"]');
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    const lb = (await last.boundingBox())!;
    expect(lb.x + lb.width).toBeLessThanOrEqual(vw + 0.5);
    expect(await page.evaluate(() => (document.querySelector('.title-wrap')!.parentElement as HTMLElement).scrollLeft)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('Lặn nhanh: chưa khám phá tầng nào thì không hiện', async ({ page }) => {
    const errors = watchErrors(page);
    await seedSave(page, { stats: { dives: 0 } });
    await openTitle(page);
    await expect(page.locator('.title-wrap .menu')).toBeVisible();
    await expect(page.locator('.quickdive')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
