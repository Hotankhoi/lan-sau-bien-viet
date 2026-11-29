import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/**
 * Đo khung hình (FPS) trong lượt lặn – luồng B, mục 5.2 (kết quả ghi vào docs/HIEU_NANG.md).
 * Không chạy mặc định (chỉ khi đặt PERF=1) vì số đo phụ thuộc máy:
 *   PERF=1 PW_PORT=4182 npx playwright test tests/e2e/controls-perf.spec.ts
 * Mỗi lượt đo: vào ?test=1, đặt chất lượng Cao/Thấp, lặn Miền Trung tầng 1, bơi qua lại PERF_SEC giây (mặc định 12),
 * đếm khung bằng requestAnimationFrame. Thêm PERF_NOGPU=1 để chạy với --disable-gpu (WebGL qua SwiftShader/phần mềm).
 * Thêm PERF_CURRENT=1 (luồng F) để đặt thợ lặn vào giữa một vùng dòng chảy trước khi đo (vệt nước luôn trên màn hình – trường hợp nặng nhất).
 * Kết quả JSON: test-results/perf/<project>-<quality>[-nogpu][-current].json
 */
const SEC = Number(process.env.PERF_SEC ?? 12);
const NOGPU = !!process.env.PERF_NOGPU;
const CURRENT = !!process.env.PERF_CURRENT;

test.skip(!process.env.PERF, 'Đặt PERF=1 để đo FPS');
if (NOGPU) test.use({ launchOptions: { args: ['--disable-gpu'] } });

type G = {
  __game: {
    loop: { actualFps: number };
    renderer: { type: number; maxTextures?: number; gl?: WebGLRenderingContext };
    textures: { getTextureKeys(): string[] };
    scene: { getScene(k: string): { ready: boolean; diver: unknown; ended: boolean; creatures: unknown[] } | null };
  };
};

/** Bộ lưu kiểm thử gieo sẵn (khóa riêng của ?test=1) với chất lượng đồ họa cần đo; không có loài nào nên không phải dựng ảnh mẫu. */
async function setQuality(page: Page, q: 'high' | 'low') {
  await page.addInitScript((quality) => {
    const key = 'lan-sau-save-v1_test';
    if (localStorage.getItem(key)) return;
    const save = {
      version: 2,
      tutorialDone: true,
      onboardingDone: true,
      upgrades: { tank: 3, fins: 2, macro: 1, scanner: 1, lamp: 1, sub: 1 },
      stats: { dives: 5, deepestTier: 3 },
      settings: { quality, tutorial: false },
    };
    localStorage.setItem(key, JSON.stringify(save));
  }, q);
  await page.goto('./?test=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.title-wrap h1')).toBeVisible({ timeout: 60_000 });
}

for (const quality of ['high', 'low'] as const) {
  test(`FPS khi lặn – chất lượng ${quality === 'high' ? 'Cao' : 'Thấp'}`, async ({ page }, info) => {
    test.setTimeout(180_000);
    await setQuality(page, quality);
    await page.locator('.test-banner .tb-tools').click();
    await page.locator('[data-jump="mien_trung:1"]').click();
    await page.waitForFunction(
      () => {
        const sc = (window as unknown as G).__game?.scene.getScene('Dive');
        return !!sc && sc.ready && !!sc.diver && !sc.ended && !document.querySelector('.loading');
      },
      undefined,
      { timeout: 90_000 },
    );
    await page.waitForTimeout(1500); // bỏ qua giây đầu (tải ảnh, biên dịch shader)
    const zone = CURRENT
      ? await page.evaluate(() => {
          type Sc = { currents: { x: number; y: number }[]; dx: number; dy: number; dvx: number; dvy: number };
          const sc = (window as unknown as G).__game.scene.getScene('Dive') as unknown as Sc;
          const z = sc.currents[0];
          if (!z) return false;
          sc.dx = z.x;
          sc.dy = z.y;
          sc.dvx = 0;
          sc.dvy = 0;
          return true;
        })
      : false;
    if (CURRENT) expect(zone, 'lượt lặn phải có vùng dòng chảy').toBe(true);

    // bơi qua lại trong lúc đo để camera, sinh vật, hạt nước đều chạy
    const swim = (async () => {
      const keys = ['KeyD', 'KeyS', 'KeyA', 'KeyW'];
      const end = Date.now() + SEC * 1000;
      for (let i = 0; Date.now() < end; i++) {
        const k = keys[i % keys.length];
        await page.keyboard.down(k);
        await page.waitForTimeout(1500);
        await page.keyboard.up(k);
      }
    })();
    const stats = await page.evaluate(
      (sec) =>
        new Promise<{ frames: number; avgFps: number; p95Ms: number; p99Ms: number; worstMs: number; phaserFps: number[] }>((resolve) => {
          const g = (window as unknown as G).__game;
          const times: number[] = [];
          const phaserFps: number[] = [];
          let last = performance.now();
          const start = last;
          let lastSample = start;
          const tick = (now: number) => {
            times.push(now - last);
            last = now;
            if (now - lastSample >= 1000) {
              phaserFps.push(Math.round(g.loop.actualFps * 10) / 10);
              lastSample = now;
            }
            if (now - start < sec * 1000) requestAnimationFrame(tick);
            else {
              const sorted = [...times].sort((a, b) => a - b);
              const q = (p: number) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] * 10) / 10;
              resolve({ frames: times.length, avgFps: Math.round((times.length / ((now - start) / 1000)) * 10) / 10, p95Ms: q(0.95), p99Ms: q(0.99), worstMs: Math.round(sorted[sorted.length - 1] * 10) / 10, phaserFps });
            }
          };
          requestAnimationFrame(tick);
        }),
      SEC,
    );
    await swim;
    const meta = await page.evaluate(
      () =>
        new Promise<Record<string, unknown>>((resolve) => {
          const g = (window as unknown as G).__game;
          const sc = g.scene.getScene('Dive');
          const probe = document.createElement('canvas').getContext('webgl');
          const ext = probe?.getExtension('WEBGL_debug_renderer_info');
          const base = {
            renderer: g.renderer.type === 2 ? 'WebGL' : 'Canvas',
            gpu: ext && probe ? String(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'không rõ',
            maxTextures: g.renderer.maxTextures ?? null,
            textures: g.textures.getTextureKeys().length,
            creatures: sc?.creatures.length ?? 0,
            dpr: window.devicePixelRatio,
            viewport: `${window.innerWidth}×${window.innerHeight}`,
          };
          // đếm lệnh vẽ WebGL trung bình mỗi khung trong 60 khung (chỉ để đo, trả lại hàm gốc ngay sau đó)
          const gl = g.renderer.gl;
          if (!gl) return resolve({ ...base, drawCallsPerFrame: null });
          const de = gl.drawElements.bind(gl);
          const da = gl.drawArrays.bind(gl);
          let calls = 0;
          gl.drawElements = (...a: Parameters<WebGLRenderingContext['drawElements']>) => (calls++, de(...a));
          gl.drawArrays = (...a: Parameters<WebGLRenderingContext['drawArrays']>) => (calls++, da(...a));
          // lần 2: cho camera bỏ qua mọi sinh vật (cameraFilter) để biết phần lệnh vẽ do sinh vật gây ra – đánh giá texture atlas.
          // (không dùng setVisible: cảnh tự bật/tắt hiển thị theo màn hình mỗi khung)
          type View = { cameraFilter: number; rope?: { pipeline?: { name?: string } } | null };
          const views = ((sc?.creatures ?? []) as { view: View }[]).map((c) => c.view);
          const ropes = views.filter((v) => v.rope);
          let prevFilter: number[] = [];
          let frames = 0;
          let withCreatures = 0;
          const tick = () => {
            frames++;
            if (frames === 60) {
              withCreatures = calls / 60;
              calls = 0;
              prevFilter = views.map((v) => v.cameraFilter);
              views.forEach((v) => (v.cameraFilter = 0xffffffff));
            }
            if (frames < 120) return requestAnimationFrame(tick);
            const without = calls / 60;
            views.forEach((v, i) => (v.cameraFilter = prevFilter[i]));
            gl.drawElements = de;
            gl.drawArrays = da;
            resolve({
              ...base,
              drawCallsPerFrame: Math.round(withCreatures * 10) / 10,
              drawCallsNoCreatures: Math.round(without * 10) / 10,
              creaturesWithRope: ropes.length,
              ropePipeline: ropes[0]?.rope?.pipeline?.name ?? null,
            });
          };
          requestAnimationFrame(tick);
        }),
    );
    const out = { project: info.project.name, quality, noGpu: NOGPU, inCurrent: CURRENT, seconds: SEC, ...stats, ...meta };
    console.log('PERF', JSON.stringify(out));
    mkdirSync('test-results/perf', { recursive: true });
    writeFileSync(`test-results/perf/${info.project.name}-${quality}${NOGPU ? '-nogpu' : ''}${CURRENT ? '-current' : ''}.json`, JSON.stringify(out, null, 2));
    expect(stats.frames).toBeGreaterThan(SEC * 5);
  });
}
