// Renders the hero poster (public/3d/hero-pill-*.webp) from the live hero scene (src/fx/hero3d.ts).
// The poster is the scene's first frame: the glass capsule, cut to the exact box the scene fits it into, with a
// real alpha channel. So the intro flight, the static poster and the WebGL capsule are the same picture, and the
// hand-off from the poster to the 3D canvas doesn't jump. Run it again whenever the capsule or its pose changes.
// It must run on a machine with a real GPU (software WebGL gives a wrong-looking glass, so it refuses).
//
//   npm i --no-save puppeteer-core
//   node scripts/render-hero-poster.mjs
//   CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" node scripts/render-hero-poster.mjs
//
// Output (WebP with alpha, quality 82): hero-pill-800/560/400.webp, and hero-pill-m-500/360.webp for phones
// (same pose, fewer grains). The widths match what the capture gives.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const puppeteer = (await import(process.env.PUPPETEER_CORE || 'puppeteer-core')).default;
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = path.resolve('public/3d');
const PORT = 5198;

/** [file prefix, viewport the page is rendered at, widths to export] */
const JOBS = [
  // the same pose on every screen, so one image serves all (the 3D renders at most 1.75x: ~800px here)
  ['hero-pill', { width: 1920, height: 1080, deviceScaleFactor: 2 }, [800, 560, 400]],
  // phones draw fewer grains (src/fx/hero3d.ts), so they get their own poster (the 3D renders 1.5x there)
  ['hero-pill-m', { width: 767, height: 1000, deviceScaleFactor: 2 }, [500, 360]],
];

/** Runs in the page before any of its scripts: catches the scene's first frame and cuts the poster out of it. */
function capture() {
  try {
    sessionStorage.setItem('fs-intro', '1'); // no intro: the hero sits still and the 3D boots as usual
  } catch {}
  const fail = (e) => (window.__err = String(e && e.message ? e.message : e));
  (async () => {
    // the same three.js module instance that src/fx/hero3d.ts gets from the Vite dev server
    const src = await (await fetch('/src/fx/hero3d.ts')).text();
    const dep = src.match(/from\s+["'](\/node_modules\/\.vite\/deps\/three\.js[^"']*)["']/);
    if (!dep) throw new Error('three.js import not found in the served src/fx/hero3d.ts');
    const THREE = await import(dep[1]);
    if (document.querySelector('[data-hero].is-3d')) throw new Error('the 3D started before the capture hook');
    const proto = THREE.Object3D.prototype;
    const original = proto.onAfterRender;
    proto.onAfterRender = function (renderer, scene, camera) {
      original.apply(this, arguments);
      if (window.__shot || !this.isScene || !camera.isPerspectiveCamera || camera.fov !== 28) return;
      window.__shot = 'busy';
      const gl = renderer.getContext();
      const W = gl.drawingBufferWidth;
      const H = gl.drawingBufferHeight;
      const read = () => {
        const b = new Uint8Array(W * H * 4);
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b);
        return b;
      };
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      const color = read(); // capsule + background, as the page shows it
      // the other passes run right after this render call, before the frame is shown
      queueMicrotask(() => {
        try {
          const root = scene.children.find((o) => o.isGroup);
          const bg = scene.children.find((o) => o.isMesh && o.material && o.material.isShaderMaterial);
          root.visible = false;
          renderer.render(scene, camera);
          const back = read(); // background only
          root.visible = true;
          bg.visible = false;
          const clear = renderer.getClearColor(new THREE.Color());
          const clearA = renderer.getClearAlpha();
          renderer.setClearColor(0x000000, 1);
          scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
          renderer.render(scene, camera);
          const mask = read(); // white silhouette = coverage
          scene.overrideMaterial = null;
          bg.visible = true;
          renderer.setClearColor(clear, clearA);

          // the box the scene fits the capsule into (same math as resize() in src/fx/hero3d.ts):
          // the capsule's turned box fills 90% of it, so object-fit: contain on the poster lands on the same pixels
          const canvas = renderer.domElement;
          const pr = W / canvas.clientWidth;
          const c = canvas.getBoundingClientRect();
          const a = document.querySelector('[data-hero-art]').getBoundingClientRect();
          const th = 0.62; // layout.baseZ
          const bw = 3.0 * Math.sin(th) + 1.3 * Math.cos(th); // CAP_L, CAP_D
          const bh = 3.0 * Math.cos(th) + 1.3 * Math.sin(th);
          const px = Math.min((a.width * 0.9) / bw, (a.height * 0.9) / bh);
          const boxW = (bw * px) / 0.9;
          const boxH = (bh * px) / 0.9;
          const x0 = Math.round((a.left + a.width / 2 - c.left - boxW / 2) * pr);
          const y0 = Math.round((a.top + a.height / 2 - c.top - boxH / 2) * pr);
          const ow = Math.round(boxW * pr);
          const oh = Math.round(boxH * pr);

          // un-mix the background from the edge pixels: color = a * capsule + (1 - a) * background
          const img = new ImageData(ow, oh);
          let edge = 0;
          for (let y = 0; y < oh; y++) {
            for (let x = 0; x < ow; x++) {
              const sx = x0 + x;
              const sy = H - 1 - (y0 + y); // readPixels rows start at the bottom
              const o = (y * ow + x) * 4;
              if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
              const i = (sy * W + sx) * 4;
              const al = mask[i] / 255;
              if (x === 0 || y === 0 || x === ow - 1 || y === oh - 1) edge = Math.max(edge, al);
              if (al < 1 / 255) continue;
              for (let k = 0; k < 3; k++) img.data[o + k] = Math.max(0, Math.min(255, Math.round((color[i + k] - (1 - al) * back[i + k]) / al)));
              img.data[o + 3] = mask[i];
            }
          }
          const full = document.createElement('canvas');
          full.width = ow;
          full.height = oh;
          full.getContext('2d').putImageData(img, 0, 0);
          window.__shot = { gpu, ow, oh, edge, full };
        } catch (e) {
          fail(e);
        }
      });
    };
  })().catch(fail);
}

fs.mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl'],
});
try {
  for (const [name, viewport, widths] of JOBS) {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    page.on('pageerror', (e) => console.error(`[${name}] page error:`, e.message));
    await page.evaluateOnNewDocument(capture);
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => (window.__shot && window.__shot !== 'busy') || window.__err, { timeout: 90000 });
    const err = await page.evaluate(() => window.__err);
    if (err) throw new Error(err);
    const info = await page.evaluate(() => {
      const { gpu, ow, oh, edge } = window.__shot;
      return { gpu, ow, oh, edge };
    });
    if (/swiftshader|llvmpipe|software|basic render/i.test(info.gpu)) {
      throw new Error(`No real GPU (${info.gpu}): refusing to render a software-rasterised poster.`);
    }
    if (info.edge > 0.02) console.warn(`[${name}] the capsule touches the edge of its box (alpha ${info.edge.toFixed(2)}): check the crop`);
    for (const w of widths) {
      if (w > info.ow) console.warn(`[${name}] ${w}px is wider than the capture (${info.ow}px): upscaled`);
      const data = await page.evaluate((w) => {
        const { full, ow, oh } = window.__shot;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = Math.round((w * oh) / ow);
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(full, 0, 0, c.width, c.height);
        return { url: c.toDataURL('image/webp', 0.82), h: c.height };
      }, w);
      const buf = Buffer.from(data.url.split(',')[1], 'base64');
      const file = `${name}-${w}.webp`;
      fs.writeFileSync(path.join(out, file), buf);
      console.log(`${file}: ${w}x${data.h}, ${(buf.length / 1024).toFixed(1)} kB (capture ${info.ow}x${info.oh} on ${info.gpu})`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
