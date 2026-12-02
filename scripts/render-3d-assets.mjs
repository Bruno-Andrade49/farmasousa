// Renders the pre-rendered 3D images in public/3d/: the hero poster, the section objects and the small icons.
// All of them are procedural Three.js objects (scripts/render-3d.js + src/scene/*) lit like the live hero scene.
// It must run on a machine with a real GPU: software WebGL (SwiftShader) gives a wrong-looking render, so the script
// refuses to write anything in that case.
//
//   npm i --no-save puppeteer-core
//   node scripts/render-3d-assets.mjs                 # everything
//   node scripts/render-3d-assets.mjs tablet cross    # only some objects
//   CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" node scripts/render-3d-assets.mjs
//
// Output (WebP with alpha, quality 82):
//   hero-capsule.webp (1100x880) and hero-capsule-550.webp
//   <object>-1200.webp and <object>-600.webp    for capsule-red, tablet, bottle, cross, scooter-box
//   <icon>-256.webp and <icon>-128.webp         for ic-chat, ic-pill, ic-clock, ic-card, ic-truck, ic-pin, ic-phone
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';

const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = path.resolve('public/3d');
const PORT = 5199;

/** [name, [[width, height, file suffix], ...]] */
const JOBS = [
  ['hero-capsule', [[1100, 880, ''], [550, 440, '-550']]],
  ['capsule-red', [[1200, 1200, '-1200'], [600, 600, '-600']]],
  ['tablet', [[1200, 1200, '-1200'], [600, 600, '-600']]],
  ['bottle', [[1200, 1200, '-1200'], [600, 600, '-600']]],
  ['cross', [[1200, 1200, '-1200'], [600, 600, '-600']]],
  ['scooter-box', [[1200, 1200, '-1200'], [600, 600, '-600']]],
  ...['ic-chat', 'ic-pill', 'ic-clock', 'ic-card', 'ic-truck', 'ic-pin', 'ic-phone'].map((n) => [n, [[256, 256, '-256'], [128, 128, '-128']]]),
];
const only = process.argv.slice(2);
const jobs = only.length ? JOBS.filter(([n]) => only.includes(n)) : JOBS;
if (!jobs.length) throw new Error(`Nothing to render for: ${only.join(', ')}`);

fs.mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl'],
});
try {
  for (const [name, sizes] of jobs) {
    for (const [w, h, suffix] of sizes) {
      const page = await browser.newPage();
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
      page.on('pageerror', (e) => console.error(`[${name}] page error:`, e.message));
      await page.goto(`http://localhost:${PORT}/scripts/render-3d.html?obj=${name}&w=${w}&h=${h}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__ready === true || window.__error, { timeout: 30000 });
      const state = await page.evaluate(() => ({ error: window.__error, gpu: window.__gpu }));
      if (state.error) throw new Error(state.error);
      if (/swiftshader|llvmpipe|software|basic render/i.test(state.gpu)) {
        throw new Error(`No real GPU (${state.gpu}): refusing to render software-rasterised images. Run this on a machine with a GPU.`);
      }
      const buf = await page.screenshot({ type: 'webp', quality: 82, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
      const file = `${name}${suffix}.webp`;
      fs.writeFileSync(path.join(out, file), buf);
      console.log(`${file}: ${w}x${h}, ${(buf.length / 1024).toFixed(1)} kB on ${state.gpu}`);
      await page.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
