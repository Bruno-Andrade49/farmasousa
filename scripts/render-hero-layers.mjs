// Renders the hero capsule as four stacked layers (public/3d/hero-{cap,glass,glass-empty,cloud}-*.webp) from the
// live scene (src/fx/hero3d.ts). Tablets and phones move these images (src/fx/heroLite.ts) instead of running WebGL.
// cap/glass/glass-empty fill the same box as the poster (render-hero-poster.mjs); cloud uses a box twice as big.
// Run it again whenever the capsule or its pose changes. Needs a real GPU.
//
//   npm i --no-save puppeteer-core
//   node scripts/render-hero-layers.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const puppeteer = (await import(process.env.PUPPETEER_CORE || 'puppeteer-core')).default;
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = path.resolve('public/3d');
const PORT = 5197;

const WIDTHS = { cap: [720, 460], glass: [720, 460], 'glass-empty': [720, 460], cloud: [1000, 640] };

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
      // the other passes run right after this render call, before the frame is shown
      queueMicrotask(() => {
        try {
          const root = scene.children.find((o) => o.isGroup);
          const bg = scene.children.find((o) => o.isMesh && o.material && o.material.isShaderMaterial);
          const [cap, base, grains] = root.children[0].children[0].children;
          const pass = (show) => {
            cap.visible = show.includes('cap');
            base.visible = show.includes('base');
            grains.visible = show.includes('grains');
            renderer.render(scene, camera);
            const color = read();
            root.visible = false;
            renderer.render(scene, camera);
            const back = read();
            root.visible = true;
            bg.visible = false;
            const clear = renderer.getClearColor(new THREE.Color());
            const clearA = renderer.getClearAlpha();
            renderer.setClearColor(0x000000, 1);
            scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
            renderer.render(scene, camera);
            const mask = read();
            scene.overrideMaterial = null;
            bg.visible = true;
            renderer.setClearColor(clear, clearA);
            return { color, back, mask };
          };
          const passes = { cap: pass(['cap']), glass: pass(['base', 'grains']), 'glass-empty': pass(['base']) };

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
          const cut = ({ color, back, mask }, x0, y0, ow, oh) => {
            const img = new ImageData(ow, oh);
            for (let y = 0; y < oh; y++) {
              for (let x = 0; x < ow; x++) {
                const sx = x0 + x;
                const sy = H - 1 - (y0 + y); // readPixels rows start at the bottom
                const o = (y * ow + x) * 4;
                if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
                const i = (sy * W + sx) * 4;
                const al = mask[i] / 255;
                if (al < 1 / 255) continue;
                for (let k = 0; k < 3; k++) img.data[o + k] = Math.max(0, Math.min(255, Math.round((color[i + k] - (1 - al) * back[i + k]) / al)));
                img.data[o + 3] = mask[i];
              }
            }
            const full = document.createElement('canvas');
            full.width = ow;
            full.height = oh;
            full.getContext('2d').putImageData(img, 0, 0);
            return full;
          };
          const shots = {};
          for (const name in passes) shots[name] = cut(passes[name], x0, y0, ow, oh);

          // the scattered granules: placed by hand in a flat ellipse, centred in the frame, half the size of the box
          const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
          const f = 0.48; // the box twice as big takes 96% of the canvas height
          root.position.set(0, 0, 0);
          root.scale.setScalar((visH * f * 0.9) / bh);
          let seed = 7;
          const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
          const spin = root.children[0].children[0];
          root.children[0].rotation.set(0, 0, 0);
          root.children[0].position.set(0, 0, 0);
          spin.rotation.set(0, 0, 0);
          const m = new THREE.Matrix4();
          const N = 110;
          for (let i = 0; i < grains.count; i++) {
            const a = rand() * Math.PI * 2;
            const d = 0.28 + 0.64 * Math.sqrt(rand());
            const s = i < N ? 0.6 + rand() * 0.9 : 0;
            m.makeScale(s, s, s).setPosition(((Math.cos(a) * d * bw) / 0.9) * 0.98, ((Math.sin(a) * d * bh) / 0.9) * 0.98, (rand() - 0.5) * 1.2);
            grains.setMatrixAt(i, m);
          }
          grains.instanceMatrix.needsUpdate = true;
          const ch = Math.round(H * f * 2);
          const cw = Math.round((ch * bw) / bh);
          shots.cloud = cut(pass(['grains']), Math.round((W - cw) / 2), Math.round((H - ch) / 2), cw, ch);
          window.__shot = { gpu, shots };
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
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.evaluateOnNewDocument(capture);
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => (window.__shot && window.__shot !== 'busy') || window.__err, { timeout: 90000 });
  const err = await page.evaluate(() => window.__err);
  if (err) throw new Error(err);
  const gpu = await page.evaluate(() => window.__shot.gpu);
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) throw new Error(`No real GPU (${gpu}): refusing to render.`);
  for (const [name, widths] of Object.entries(WIDTHS)) {
    for (const w of widths) {
      const data = await page.evaluate(
        (name, w) => {
          const full = window.__shot.shots[name];
          const c = document.createElement('canvas');
          c.width = w;
          c.height = Math.round((w * full.height) / full.width);
          const x = c.getContext('2d');
          x.imageSmoothingQuality = 'high';
          x.drawImage(full, 0, 0, c.width, c.height);
          return { url: c.toDataURL('image/webp', 0.82), h: c.height };
        },
        name,
        w,
      );
      const buf = Buffer.from(data.url.split(',')[1], 'base64');
      fs.writeFileSync(path.join(out, `hero-${name}-${w}.webp`), buf);
      console.log(`hero-${name}-${w}.webp: ${w}x${data.h}, ${(buf.length / 1024).toFixed(1)} kB`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
