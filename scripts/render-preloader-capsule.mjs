// Renders the two capsule halves of the opening (public/preloader/capsule-{cap,glass}-*.webp) from the live
// hero scene (src/fx/hero3d.ts): the same glass capsule, lying down with the mint cap on the left, closed.
// Each file is the whole capsule box with only its own half in it (real alpha), so the opening stacks them
// in the same box and pulls them apart. Run it again whenever the capsule changes. Needs a real GPU.
//
//   npm i --no-save puppeteer-core
//   node scripts/render-preloader-capsule.mjs
//
// Output (WebP with alpha, quality 86): capsule-cap-1000/640.webp, capsule-glass-1000/640.webp
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const puppeteer = (await import(process.env.PUPPETEER_CORE || 'puppeteer-core')).default;
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = path.resolve('public/preloader');
const PORT = 5199;
const WIDTHS = [1000, 640];

/** Runs in the page before its scripts: on the scene's first frame, poses the capsule and renders each half. */
function capture() {
  try {
    sessionStorage.setItem('fs-intro', '1'); // no opening: the 3D boots as usual
  } catch {}
  const fail = (e) => (window.__err = String(e && e.message ? e.message : e));
  (async () => {
    const src = await (await fetch('/src/fx/hero3d.ts')).text();
    const dep = src.match(/from\s+["'](\/node_modules\/\.vite\/deps\/three\.js[^"']*)["']/);
    if (!dep) throw new Error('three.js import not found in the served src/fx/hero3d.ts');
    const THREE = await import(dep[1]);
    const proto = THREE.Object3D.prototype;
    const original = proto.onAfterRender;
    proto.onAfterRender = function (renderer, scene, camera) {
      original.apply(this, arguments);
      if (window.__shot || !this.isScene || !camera.isPerspectiveCamera || camera.fov !== 28) return;
      window.__shot = 'busy';
      queueMicrotask(() => {
        try {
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
          // scene graph of src/fx/hero3d.ts: root > rig > spin > [cap, base, grains]
          const root = scene.children.find((o) => o.isGroup);
          const bg = scene.children.find((o) => o.isMesh && o.material && o.material.isShaderMaterial);
          const rig = root.children[0];
          const spin = rig.children[0];
          const [cap, base, grains] = spin.children;
          // lying down in the middle of the frame, cap to the left, a slight tilt toward the camera
          const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
          const visW = visH * camera.aspect;
          root.position.set(0, 0, 0);
          root.scale.setScalar((0.6 * visW) / 3.0);
          rig.rotation.set(0.16, 0, Math.PI / 2);
          rig.position.set(0, 0, 0);
          spin.rotation.set(0, 0, 0);
          if (bg.material.uniforms.uShadow) bg.material.uniforms.uShadow.value.set(0, 0, 1);

          const pass = (show) => {
            cap.visible = show === 'cap';
            base.visible = grains.visible = show === 'glass';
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
          const halves = { cap: pass('cap'), glass: pass('glass') };
          cap.visible = base.visible = grains.visible = true;

          // one box around the whole capsule, with a small margin
          let x0 = W, y0 = H, x1 = 0, y1 = 0;
          for (const h of Object.values(halves)) {
            for (let y = 0; y < H; y++) {
              for (let x = 0; x < W; x++) {
                if (h.mask[(y * W + x) * 4] > 2) {
                  if (x < x0) x0 = x;
                  if (x > x1) x1 = x;
                  if (y < y0) y0 = y;
                  if (y > y1) y1 = y;
                }
              }
            }
          }
          const pad = Math.round((x1 - x0) * 0.02);
          x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
          const ow = x1 - x0 + 1;
          const oh = y1 - y0 + 1;
          const shots = {};
          for (const [name, h] of Object.entries(halves)) {
            const img = new ImageData(ow, oh);
            for (let y = 0; y < oh; y++) {
              for (let x = 0; x < ow; x++) {
                const sx = x0 + x;
                const sy = y1 - y; // readPixels rows start at the bottom
                const i = (sy * W + sx) * 4;
                const o = (y * ow + x) * 4;
                const al = h.mask[i] / 255;
                if (al < 1 / 255) continue;
                // un-mix the background from the edges: color = a * capsule + (1 - a) * background
                for (let k = 0; k < 3; k++) img.data[o + k] = Math.max(0, Math.min(255, Math.round((h.color[i + k] - (1 - al) * h.back[i + k]) / al)));
                img.data[o + 3] = h.mask[i];
              }
            }
            const c = document.createElement('canvas');
            c.width = ow;
            c.height = oh;
            c.getContext('2d').putImageData(img, 0, 0);
            shots[name] = c;
          }
          window.__shot = { gpu, ow, oh, shots };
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
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.evaluateOnNewDocument(capture);
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => (window.__shot && window.__shot !== 'busy') || window.__err, { timeout: 90000 });
  const err = await page.evaluate(() => window.__err);
  if (err) throw new Error(err);
  const info = await page.evaluate(() => ({ gpu: window.__shot.gpu, ow: window.__shot.ow, oh: window.__shot.oh }));
  if (/swiftshader|llvmpipe|software|basic render/i.test(info.gpu)) throw new Error(`No real GPU (${info.gpu}): refusing to render.`);
  for (const name of ['cap', 'glass']) {
    for (const w of WIDTHS) {
      const data = await page.evaluate(
        (name, w) => {
          const { shots, ow, oh } = window.__shot;
          const c = document.createElement('canvas');
          c.width = w;
          c.height = Math.round((w * oh) / ow);
          const x = c.getContext('2d');
          x.imageSmoothingQuality = 'high';
          x.drawImage(shots[name], 0, 0, c.width, c.height);
          return { url: c.toDataURL('image/webp', 0.86), h: c.height };
        },
        name,
        w,
      );
      const buf = Buffer.from(data.url.split(',')[1], 'base64');
      const file = `capsule-${name}-${w}.webp`;
      fs.writeFileSync(path.join(out, file), buf);
      console.log(`${file}: ${w}x${data.h}, ${(buf.length / 1024).toFixed(1)} kB (capture ${info.ow}x${info.oh} on ${info.gpu})`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
