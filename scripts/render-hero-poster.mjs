// Renders the hero poster (public/hero/pill-logo.webp and pill-logo-800.webp): the FS+ capsule logo, settled and lit.
// It must run on a machine with a real GPU (software WebGL would give a different, wrong-looking poster).
//
//   npm i --no-save puppeteer-core
//   CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" node scripts/render-hero-poster.mjs
//
// It starts the Vite dev server, opens scripts/poster-render.html (the only place the "still"/"poster" options
// of src/scene/pillLogo.ts work: they are compiled out of the production build) and clips the logo.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';

const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = path.resolve('public/hero');
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ server: { port: 5199, strictPort: true } });
await server.listen();
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  // The page canvas is 1520x950 CSS px (desktop camera). The logo plus margin is 2.6 x 2.24 world units = 640 x 551.5 CSS px.
  for (const [dpr, name] of [[2.5, 'pill-logo.webp'], [1.25, 'pill-logo-800.webp']]) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1520, height: 950, deviceScaleFactor: dpr });
    await page.goto(`http://localhost:5199/scripts/poster-render.html?dpr=${dpr}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__ready === true, { timeout: 20000 });
    await new Promise((r) => setTimeout(r, 800));
    const gpu = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
    });
    if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) throw new Error(`No real GPU (${gpu}): refusing to render the poster`);
    const buf = await page.screenshot({ type: 'webp', quality: 82, omitBackground: true, clip: { x: 760 - 320, y: 475 - 275.75, width: 640, height: 551.5 } });
    fs.writeFileSync(path.join(out, name), buf);
    console.log(`${name}: ${(buf.length / 1024).toFixed(0)} kB on ${gpu}`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
