// Renders the closing section's capsule (public/3d/capsule-roll-*.webp) from the live scene (src/fx/hero3d.ts):
// lying down, rolling on its own axis from -50 to +50 degrees, 25 frames in a 5 x 5 sheet with transparent background.
// The page picks the frame from the mouse (finale in src/fx/motion.ts). "still" is the middle frame, shown until the sheet loads.
// Run it again whenever the capsule changes. Needs a real GPU.
//
//   npm i --no-save puppeteer-core
//   node scripts/render-capsule-roll.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const puppeteer = (await import(process.env.PUPPETEER_CORE || 'puppeteer-core')).default;
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = path.resolve('public/3d');
const PORT = 5197;

const COLS = 5;
const FRAMES = 25;
const RANGE = (50 * Math.PI) / 180;

/** Runs in the page before any of its scripts: catches the scene's first frame and cuts the poster out of it. */
function capture({ frames, range }) {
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
          scene.children.forEach((o) => o.isInstancedMesh && (o.visible = false)); // the loose spheres of the hero
          const rig = root.children[0];
          const spin = rig.children[0];
          camera.position.set(0, 0, 10);
          camera.lookAt(0, 0, 0);
          const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
          const scale = (visH * 0.62) / 1.3; // the diameter takes 62% of the canvas height, so the whole length fits
          root.position.set(0, 0, 0);
          root.scale.setScalar(scale);
          rig.position.set(0, 0, 0);
          rig.rotation.set(0, 0, -Math.PI / 2);
          bg.material.uniforms.uCap.value.set(0.5, 0.5);
          bg.material.uniforms.uShadow.value.set(5, 0.1, 0.1); // no contact shadow under the glass
          const px = (H * 0.62) / 1.3;
          const ow = Math.round(3.0 * px * 1.1);
          const oh = Math.round((ow * 274) / 600);
          const x0 = Math.round((W - ow) / 2);
          const y0 = Math.round((H - oh) / 2);
          const render = () => {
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
            // un-mix the background from the edge pixels: color = a * capsule + (1 - a) * background
            const img = new ImageData(ow, oh);
            for (let y = 0; y < oh; y++)
              for (let x = 0; x < ow; x++) {
                const sx = x0 + x;
                const sy = H - 1 - (y0 + y);
                if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
                const i = (sy * W + sx) * 4;
                const o = (y * ow + x) * 4;
                const al = mask[i] / 255;
                if (al < 1 / 255) continue;
                for (let k = 0; k < 3; k++) img.data[o + k] = Math.max(0, Math.min(255, Math.round((color[i + k] - (1 - al) * back[i + k]) / al)));
                img.data[o + 3] = mask[i];
              }
            const full = document.createElement('canvas');
            full.width = ow;
            full.height = oh;
            full.getContext('2d').putImageData(img, 0, 0);
            return full;
          };
          const shots = [];
          for (let i = 0; i < frames; i++) {
            spin.rotation.y = -range + (2 * range * i) / (frames - 1);
            shots.push(render());
          }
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
  await page.evaluateOnNewDocument(capture, { frames: FRAMES, range: RANGE });
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => (window.__shot && window.__shot !== 'busy') || window.__err, { timeout: 90000 });
  const err = await page.evaluate(() => window.__err);
  if (err) throw new Error(err);
  const gpu = await page.evaluate(() => window.__shot.gpu);
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) throw new Error(`No real GPU (${gpu}): refusing to render.`);
  const save = async (name, w, cols, list) => {
    const data = await page.evaluate(
      (w, cols, list) => {
        const h = Math.round((w * 274) / 600);
        const c = document.createElement('canvas');
        c.width = w * cols;
        c.height = h * Math.ceil(list.length / cols);
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        list.forEach((f, i) => x.drawImage(window.__shot.shots[f], (i % cols) * w, Math.floor(i / cols) * h, w, h));
        return c.toDataURL('image/webp', 0.8);
      },
      w,
      cols,
      list,
    );
    const buf = Buffer.from(data.split(',')[1], 'base64');
    fs.writeFileSync(path.join(out, `${name}.webp`), buf);
    console.log(`${name}.webp: ${(buf.length / 1024).toFixed(1)} kB`);
  };
  const all = [...Array(FRAMES).keys()];
  await save('capsule-roll-600', 600, COLS, all);
  await save('capsule-roll-300', 300, COLS, all);
  await save('capsule-roll-still', 600, 1, [(FRAMES - 1) / 2]);
} finally {
  await browser.close();
  await server.close();
}
