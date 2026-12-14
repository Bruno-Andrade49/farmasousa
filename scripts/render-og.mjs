// Renders the link-preview images (public/og.jpg 1200x630 and public/og-square.jpg 1200x1200) from the site's own
// assets: the hero glass capsule poster, the logo SVG and Poppins. Run it again when the capsule, logo or copy changes,
// then bump the ?v= on og:image in index.html so WhatsApp and Facebook fetch the new picture.
//
//   npm i --no-save puppeteer-core
//   node scripts/render-og.mjs
//   CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" node scripts/render-og.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const puppeteer = (await import(process.env.PUPPETEER_CORE || 'puppeteer-core')).default;
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = (p) => pathToFileURL(path.resolve(p)).href;

const font = (w) => `@font-face{font-family:Poppins;font-weight:${w};src:url(${url(`node_modules/@fontsource/poppins/files/poppins-latin-${w}-normal.woff2`)}) format('woff2')}`;
const pill = url('public/3d/hero-pill-800.webp');
const logo = url('public/brand/farmasousa-logo.svg');
const fp = url('public/brand/farmacia-popular-icon.png');

const css = `${font(400)}${font(500)}
*{margin:0;box-sizing:border-box}
html,body{width:var(--w);height:var(--h);overflow:hidden}
body{font-family:Poppins,sans-serif;color:#0b1f3a;
  background:radial-gradient(80% 90% at 78% 45%,#d6f2e5 0%,#ecf8f2 38%,#f6f7f4 72%);position:relative}
.pill{position:absolute;filter:drop-shadow(0 40px 40px rgba(11,31,58,.14))}
.logo{display:block;height:44px;width:auto;align-self:flex-start}
h1{font-weight:400;letter-spacing:-.02em;line-height:1.04}
h1 b{font-weight:500;color:#0b7f55}
.chips{display:flex;flex-wrap:wrap;gap:12px}
.chip{display:inline-flex;align-items:center;gap:10px;font-size:21px;font-weight:500;padding:11px 18px;border-radius:999px;background:#fff;box-shadow:0 1px 0 rgba(11,31,58,.06),0 8px 24px rgba(11,31,58,.06)}
.chip i{width:10px;height:10px;border-radius:50%;background:#27c58b}
.chip--fp{background:#c6242b;color:#fff}
.chip--fp img{width:26px;height:26px;border-radius:6px;background:#fff;padding:2px}
.place{font-size:22px;color:#3a4d66}`;

const wide = `<div style="position:absolute;left:72px;top:72px;bottom:72px;width:720px;display:flex;flex-direction:column;justify-content:space-between">
  <img class="logo" src="${logo}" alt="">
  <div style="display:flex;flex-direction:column;gap:22px">
    <h1 style="font-size:76px">Sua farmácia em <b>Cabaceiras</b></h1>
    <p class="place">Centro de Cabaceiras (PB), a Roliúde Nordestina</p>
  </div>
  <div class="chips">
    <span class="chip chip--fp"><img src="${fp}" alt="">Farmácia Popular</span>
    <span class="chip"><i></i>Entrega grátis</span>
    <span class="chip"><i></i>WhatsApp</span>
  </div>
</div>
<img class="pill" src="${pill}" alt="" style="height:600px;right:40px;top:16px">`;

const square = `<style>body{background:radial-gradient(70% 60% at 50% 40%,#d6f2e5 0%,#ecf8f2 45%,#f6f7f4 80%)}</style>
<img class="pill" src="${pill}" alt="" style="height:700px;left:50%;top:120px;transform:translateX(-50%)">
<div style="position:absolute;left:80px;right:80px;bottom:80px;display:flex;flex-direction:column;gap:28px;align-items:center;text-align:center">
  <img class="logo" src="${logo}" alt="" style="height:56px;align-self:center">
  <h1 style="font-size:72px">Sua farmácia em <b>Cabaceiras</b></h1>
  <div class="chips" style="justify-content:center">
    <span class="chip chip--fp"><img src="${fp}" alt="">Farmácia Popular</span>
    <span class="chip"><i></i>Entrega grátis</span>
    <span class="chip"><i></i>WhatsApp</span>
  </div>
</div>`;

const jobs = [
  ['public/og.jpg', 1200, 630, wide],
  ['public/og-square.jpg', 1200, 1200, square],
];

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
for (const [out, w, h, body] of jobs) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const tmp = path.join(os.tmpdir(), `farmasousa-og-${w}x${h}.html`);
  fs.writeFileSync(tmp, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>:root{--w:${w}px;--h:${h}px}${css}</style></head><body>${body}</body></html>`);
  await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
  console.log('wrote', out);
}
await browser.close();
