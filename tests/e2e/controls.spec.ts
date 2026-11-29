import { expect, test, type Page } from '@playwright/test';

/**
 * Luồng B – điều khiển & cảnh lặn (mục 5.2): nút chạm ≥ 48 px, HUD không tràn ở 390×844,
 * joystick, chạm để ngắm + chụp, sinh vật trong khung chậm lại, hướng dẫn lần đầu, gợi ý xoay ngang.
 * Chạy cả project desktop (1366×768, chuột + phím) và mobile (390×844, cảm ứng).
 * Lượt lặn dùng ?test=1 (bộ lưu kiểm thử riêng) + bảng công cụ 🧰 để vào lặn và gọi loài ra trước mặt.
 * Mỗi project chỉ tải cảnh lặn MỘT lần (các bước nằm trong test.step) vì tải cảnh lặn là phần chậm nhất.
 */

/** Lỗi trình duyệt (console error + pageerror) trong suốt bài test */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

type W = {
  __game: {
    scale: { width: number };
    canvas: HTMLCanvasElement;
    scene: { getScene(k: string): Scene | null };
  };
};
type Creature = { x: number; y: number; sp: { id: string; nameVi: string }; view: { visible: boolean; halfW: number }; identifiable: boolean };
type Scene = {
  ready: boolean;
  ended: boolean;
  diver: unknown;
  dx: number;
  dy: number;
  aiming: boolean;
  lock: Creature | null;
  aimFrame: { x: number; y: number; w: number; h: number } | null;
  creatures: Creature[];
  cameras: { main: { zoom: number; worldView: { x: number; y: number } } };
};

const scene = (page: Page) => page.evaluate(() => !!(window as unknown as W).__game?.scene.getScene('Dive'));

async function waitDiveReady(page: Page) {
  await page.waitForFunction(
    () => {
      const sc = (window as unknown as W).__game?.scene.getScene('Dive');
      return !!sc && sc.ready && !!sc.diver && !sc.ended && !document.querySelector('.loading');
    },
    undefined,
    { timeout: 150_000 },
  );
}

/**
 * Bộ lưu kiểm thử gieo sẵn (khóa riêng của ?test=1, không đụng tiến trình thật): đã xem hướng dẫn, nâng cấp tối đa,
 * CHƯA có loài nào – để chế độ kiểm thử không phải dựng 46 ảnh mẫu (rất nặng, làm trễ sự kiện "load" hàng phút).
 */
async function seedTestSave(page: Page) {
  await page.addInitScript(() => {
    const key = 'lan-sau-save-v1_test';
    if (localStorage.getItem(key)) return;
    const save = {
      version: 2,
      tutorialDone: true,
      onboardingDone: true,
      upgrades: { tank: 3, fins: 2, macro: 1, scanner: 1, lamp: 1, sub: 1 },
      stats: { dives: 5, deepestTier: 3 },
      settings: { quality: 'high', tutorial: false },
    };
    localStorage.setItem(key, JSON.stringify(save));
  });
}

/** Vào chế độ kiểm thử rồi lặn ngay vùng/tầng (qua nút "Nhảy nhanh" của bảng 🧰) */
async function testDive(page: Page, jump = 'mien_trung:1') {
  await seedTestSave(page);
  await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
  await page.locator('.test-banner .tb-tools').click();
  await page.locator(`[data-jump="${jump}"]`).click();
  await waitDiveReady(page);
}

/** Gọi một loài ra trước mặt thợ lặn (bảng 🧰 → chọn loài → Gọi ra) */
async function summon(page: Page, id: string) {
  const before = await page.evaluate(() => (window as unknown as W).__game.scene.getScene('Dive')!.creatures.length);
  await page.locator('.test-banner .tb-tools').click();
  await page.locator('.tt-select').selectOption(id);
  await page.locator('.tt-call').click();
  await page.waitForFunction((n) => (window as unknown as W).__game.scene.getScene('Dive')!.creatures.length > n, before, { timeout: 60_000 });
  await expect(page.locator('.test-panel')).toBeHidden();
}

/** Vị trí màn hình (CSS px) của con sinh vật vừa gọi ra (con cuối danh sách) */
async function lastCreatureOnScreen(page: Page) {
  return page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const sc = g.scene.getScene('Dive')!;
    const c = sc.creatures[sc.creatures.length - 1];
    const cam = sc.cameras.main;
    const k = g.canvas.getBoundingClientRect().width / g.scale.width;
    return { x: (c.x - cam.worldView.x) * cam.zoom * k, y: (c.y - cam.worldView.y) * cam.zoom * k, name: c.sp.nameVi, visible: c.view.visible && c.identifiable };
  });
}

/** Trong tối đa ~2 giây: đang ngắm và tâm con vừa gọi nằm trong khung ngắm (→ nó được làm chậm 50%) */
async function calledCreatureInAimFrame(page: Page) {
  return page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        const sc = (window as unknown as W).__game.scene.getScene('Dive')!;
        const c = sc.creatures[sc.creatures.length - 1];
        let n = 0;
        const tick = () => {
          const f = sc.aimFrame;
          if (sc.aiming && f && c.x >= f.x && c.x <= f.x + f.w && c.y >= f.y && c.y <= f.y + f.h) return resolve(true);
          if (++n > 120) return resolve(false);
          requestAnimationFrame(tick);
        };
        tick();
      }),
  );
}

/** Đo HUD: nút nhỏ hơn 48×48, khối tràn màn hình, khối chồng lên nhau */
function hudReport(page: Page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };
    const small = [...document.querySelectorAll('#ui .hud button, #ui .tutorial button, #ui .rotate-hint button')]
      .filter(visible)
      .map((b) => ({ cls: b.className, r: b.getBoundingClientRect() }))
      .filter((x) => x.r.width < 48 || x.r.height < 48)
      .map((x) => `${x.cls} ${Math.round(x.r.width)}×${Math.round(x.r.height)}`);
    const boxes: Record<string, DOMRect> = {};
    for (const sel of ['.hud-tl', '.hud-tr', '.hud-pause', '.hud-tools', '.joy', '.tbtns']) {
      const el = document.querySelector(`#ui .hud ${sel}`);
      if (el && visible(el)) boxes[sel] = el.getBoundingClientRect();
    }
    const outside = Object.entries(boxes)
      .filter(([, r]) => r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5)
      .map(([k, r]) => `${k} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
    const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const keys = Object.keys(boxes);
    const overlaps: string[] = [];
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) if (hit(boxes[keys[i]], boxes[keys[j]])) overlaps.push(`${keys[i]} × ${keys[j]}`);
    return { small, outside, overlaps, buttons: document.querySelectorAll('#ui .hud button').length, boxes: keys, scrollW: document.documentElement.scrollWidth, vw };
  });
}

test.describe('Điều khiển & cảnh lặn (luồng B)', () => {
  test('hướng dẫn lần đầu: hiện một lần, có Tiếp và Bỏ qua, chữ theo thiết bị', async ({ page }, info) => {
    const errors = watchErrors(page);
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
    await page.locator('.menu .btn.primary').click();
    const onb = page.locator('.onb');
    await expect(onb).toBeVisible();
    await expect(page.locator('.onb-skip')).toBeVisible();
    await expect(onb.locator('.onb-count')).toHaveText(/1\/5/);
    const text = (await onb.locator('.onb-text').textContent()) ?? '';
    if (info.project.name === 'mobile') expect(text).toContain('joystick');
    else expect(text).toContain('W A S D');
    for (const sel of ['.onb-skip', '.onb-next']) {
      const b = (await page.locator(sel).boundingBox())!;
      expect(b.width).toBeGreaterThanOrEqual(48);
      expect(b.height).toBeGreaterThanOrEqual(48);
    }
    await page.locator('.onb-next').click();
    await expect(onb.locator('.onb-count')).toHaveText(/2\/5/);
    await expect(page.locator('.onb-skip')).toBeVisible();
    await page.locator('.onb-skip').click();
    await expect(onb).toHaveCount(0);
    await expect(page.locator('.map-layout')).toBeVisible();
    // lần sau không hiện lại
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 90_000 });
    await page.locator('.menu .btn.primary').click();
    await expect(page.locator('.map-layout')).toBeVisible();
    await expect(page.locator('.onb')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('gợi ý xoay ngang ở màn dọc: dải nhỏ, có nút đóng, không chặn menu', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'Chỉ hiện trên thiết bị cảm ứng ở màn dọc');
    const errors = watchErrors(page);
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    const hint = page.locator('.rotate-hint');
    await expect(hint).toBeVisible({ timeout: 90_000 });
    const box = (await hint.boundingBox())!;
    expect(box.height).toBeLessThan(80);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    const close = (await page.locator('.rotate-hint .rh-close').boundingBox())!;
    expect(close.width).toBeGreaterThanOrEqual(48);
    expect(close.height).toBeGreaterThanOrEqual(48);
    // nút "Lặn ngay" vẫn bấm được trong lúc dải đang hiện (dải không phủ lên)
    const dive = (await page.locator('.menu .btn.primary').boundingBox())!;
    expect(dive.y >= box.y + box.height || dive.y + dive.height <= box.y).toBe(true);
    // không che tên trò chơi; sang trang khác (vd. Quyền riêng tư, bài kiểm tra) thì ẩn
    const logo = (await page.locator('.logo').boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(logo.y + logo.height);
    await page.locator('.rotate-hint .rh-close').tap();
    await expect(hint).toBeHidden();
    await page.goto('./?mode=pretest', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.pp-start')).toBeVisible({ timeout: 60_000 });
    await expect(hint).not.toHaveAttribute('hidden', /.*/); // đang trong 12 giây nhắc – chỉ bị ẩn vì không phải màn tiêu đề/lặn
    await expect(hint).toBeHidden();
    // Sổ tay mở đè lên màn tiêu đề cũng vậy
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(hint).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.loading')).toHaveCount(0, { timeout: 60_000 });
    await page.locator('.menu > .btn').nth(1).tap();
    await expect(page.locator('.journal-screen')).toBeVisible();
    await expect(hint).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('lặn: HUD vừa màn hình, di chuyển, ngắm (sinh vật chậm lại) và chụp được một sinh vật', async ({ page }, info) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    const mobile = info.project.name === 'mobile';
    await testDive(page);
    expect(await scene(page)).toBe(true);

    await test.step('HUD: mọi nút ≥ 48×48 CSS px, không tràn, không chồng nhau', async () => {
      const r = await hudReport(page);
      expect(r.buttons).toBeGreaterThan(0);
      if (mobile) expect(r.boxes).toEqual(expect.arrayContaining(['.hud-pause', '.joy', '.tbtns']));
      expect(r.small).toEqual([]);
      expect(r.outside).toEqual([]);
      expect(r.overlaps).toEqual([]);
      expect(r.scrollW).toBeLessThanOrEqual(r.vw);
    });

    await test.step(mobile ? 'kéo joystick sang phải thì thợ lặn bơi sang phải' : 'giữ phím D thì thợ lặn bơi sang phải', async () => {
      const sceneX = () => page.evaluate(() => (window as unknown as W).__game.scene.getScene('Dive')!.dx);
      const x0 = await sceneX();
      if (mobile) {
        // sự kiện chạm thật (CDP) – giống ngón tay kéo trên joystick
        const joy = (await page.locator('.hud .joy').boundingBox())!;
        const cx = joy.x + joy.width / 2;
        const cy = joy.y + joy.height / 2;
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 1 }] });
        for (let i = 1; i <= 10; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + i * 6, y: cy, id: 1 }] });
          await page.waitForTimeout(30);
        }
        await page.waitForTimeout(1500);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await cdp.detach();
      } else {
        await page.keyboard.down('KeyD');
        await page.waitForTimeout(1500);
        await page.keyboard.up('KeyD');
      }
      await expect.poll(sceneX).toBeGreaterThan(x0 + 60);
    });

    // cá mập vây đen: bơi tự do, không gây mất oxy khi chạm
    await summon(page, 'ca_map_vay_den');
    await page.waitForTimeout(300);
    let pos = await lastCreatureOnScreen(page);
    expect(pos.visible).toBe(true);

    await test.step(mobile ? 'chạm vào sinh vật = ngắm nhanh; nó chậm lại trong khung' : 'giữ chuột phải trên sinh vật = ngắm; nó chậm lại trong khung', async () => {
      if (mobile) {
        await page.touchscreen.tap(pos.x, pos.y);
        await expect.poll(() => page.evaluate(() => !!(window as unknown as W).__game.scene.getScene('Dive')!.lock)).toBe(true);
        await expect(page.locator('.viewfinder')).toHaveClass(/locked/);
      } else {
        await page.mouse.move(pos.x, pos.y);
        await page.mouse.down({ button: 'right' });
      }
      await expect(page.locator('.viewfinder')).toHaveCSS('opacity', '1');
      // loài chưa ghi nhận thì khung ghi "??? Loài mới!", đã ghi nhận thì ghi tên loài
      await expect(page.locator('.viewfinder .vf-name')).toHaveText(/\S/);
      expect(await calledCreatureInAimFrame(page)).toBe(true);
    });

    await test.step(mobile ? 'chạm lần nữa = chụp' : 'bấm chuột trái = chụp', async () => {
      await page.waitForTimeout(400);
      pos = await lastCreatureOnScreen(page);
      const pop = page.locator('.photo-pop');
      if (mobile) {
        await page.touchscreen.tap(pos.x, pos.y);
        // máy bận (cả bộ e2e chạy cùng lúc) → sinh vật đã bơi khỏi chỗ chạm = chạm nước trống (thôi ngắm).
        // Ngắm lại + chụp, tối đa 3 lần (như dive.spec); điều cần kiểm giữ nguyên.
        for (let attempt = 1; attempt < 3; attempt++) {
          if (
            await pop.waitFor({ timeout: 5000 }).then(
              () => true,
              () => false,
            )
          )
            break;
          pos = await lastCreatureOnScreen(page);
          await page.touchscreen.tap(pos.x, pos.y);
          await page.waitForTimeout(500);
          pos = await lastCreatureOnScreen(page);
          await page.touchscreen.tap(pos.x, pos.y);
        }
      } else {
        await page.mouse.move(pos.x, pos.y);
        await page.waitForTimeout(150);
        await page.mouse.down({ button: 'left' });
        await page.mouse.up({ button: 'left' });
        await page.mouse.up({ button: 'right' });
      }
      await expect(pop).toBeVisible();
      // ảnh có tên loài (không phải "chưa thấy sinh vật nào"); thường là con vừa gọi, nhưng nếu con khác
      // trong khung được nhiều sao hơn thì ảnh ghi tên con đó – vẫn là một lần chụp đúng
      const nameEl = pop.locator('.pp-name');
      await expect(nameEl).not.toHaveClass(/pp-none/);
      await expect(nameEl).toHaveText(/\S/);
      const got = (await nameEl.textContent()) ?? '';
      if (got !== pos.name) info.annotations.push({ type: 'note', description: `Ảnh ghi "${got}" thay vì "${pos.name}"` });
      await expect(pop.locator('.stars')).toBeVisible();
      expect(await pop.locator('.stars span:not(.off)').count()).toBeGreaterThanOrEqual(1);
    });

    if (mobile) {
      await test.step('xoay ngang (844×390): HUD vẫn vừa màn hình, nút vẫn ≥ 48 px, không còn gợi ý xoay', async () => {
        await page.setViewportSize({ width: 844, height: 390 });
        await page.waitForTimeout(600);
        const r = await hudReport(page);
        expect(r.small).toEqual([]);
        expect(r.outside).toEqual([]);
        expect(r.overlaps).toEqual([]);
        expect(r.scrollW).toBeLessThanOrEqual(r.vw);
        await expect(page.locator('.rotate-hint')).toBeHidden();
      });
    }

    expect(errors).toEqual([]);
  });

  test('Tạm dừng + tổng kết không ảnh: điện thoại mở bằng nút ⏸ và hướng dẫn chạm; máy tính mở bằng Esc và hướng dẫn phím', async ({ page }, info) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    const mobile = info.project.name === 'mobile';
    await testDive(page);
    const rotate = page.locator('.rotate-hint:not([hidden]) .rh-close');
    if (await rotate.isVisible().catch(() => false)) await rotate.tap();
    const pause = page.locator('.pause-menu');
    const paused = () => page.evaluate(() => (window as unknown as W).__game.scene.getScene('Dive')!.dx);

    if (mobile) await page.locator('.hud-pause').tap();
    else {
      await expect(page.locator('.hud-pause')).toHaveCount(0);
      await page.keyboard.press('Escape');
    }
    await expect(pause).toBeVisible();
    await expect(pause).toContainText(mobile ? 'Chạm sinh vật: ngắm' : 'WASD');
    await expect(pause).not.toContainText(mobile ? 'WASD' : 'Joystick');
    // đang tạm dừng: thợ lặn đứng yên
    const x0 = await paused();
    await page.waitForTimeout(800);
    expect(await paused()).toBe(x0);
    await pause.locator('.btn.primary').click();
    await expect(pause).toHaveCount(0);

    if (mobile) {
      // giữ nút Nổi lên 1 giây bằng ngón tay thật (CDP) → hết lượt lặn
      const b = (await page.locator('.t-surface').boundingBox())!;
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }] });
      await page.locator('.summary').waitFor({ timeout: 60_000 });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    } else {
      await page.keyboard.down('KeyQ');
      await page.locator('.summary').waitFor({ timeout: 60_000 });
      await page.keyboard.up('KeyQ');
    }
    await expect(page.locator('.summary')).toContainText(mobile ? 'chạm vào một sinh vật' : 'giữ Space');
    await expect(page.locator('.summary')).not.toContainText(mobile ? 'Space' : 'chạm vào một sinh vật');
    expect(errors).toEqual([]);
  });
});
