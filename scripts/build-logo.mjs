// Generates the logo SVGs in public/ from real glyph outlines of the FarmaSousa mark/wordmark (Poppins)
// and the BarrosSoftware credit (Space Grotesk), so logos never depend on runtime font loading.
// Run: node scripts/build-logo.mjs
import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';

const nm = (p) => path.resolve('node_modules', p);
const load = (p) => {
  const b = fs.readFileSync(nm(p));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};

const poppins800 = load('@fontsource/poppins/files/poppins-latin-800-normal.woff');
const poppins600 = load('@fontsource/poppins/files/poppins-latin-600-normal.woff');
const grotesk700 = load('@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff');
const grotesk300 = load('@fontsource/space-grotesk/files/space-grotesk-latin-300-normal.woff');

/** Path of `text` scaled so its ink box is `h` tall, ink-left at x, baseline at y. */
function fit(font, text, { x, baseline, capHeight, tracking = 0 }) {
  const size = 1000;
  const probe = font.getPath('H', 0, 0, size).getBoundingBox();
  const cap = -probe.y1; // cap height in px at size 1000
  const s = capHeight / cap;
  const p = font.getPath(text, 0, 0, size, { letterSpacing: tracking });
  const bb = p.getBoundingBox();
  const tx = (v) => +(x + (v - bb.x1) * s).toFixed(2);
  const ty = (v) => +(baseline + v * s).toFixed(2);
  const d = p.commands
    .map((c) => {
      switch (c.type) {
        case 'M':
        case 'L':
          return `${c.type}${tx(c.x)} ${ty(c.y)}`;
        case 'Q':
          return `Q${tx(c.x1)} ${ty(c.y1)} ${tx(c.x)} ${ty(c.y)}`;
        case 'C':
          return `C${tx(c.x1)} ${ty(c.y1)} ${tx(c.x2)} ${ty(c.y2)} ${tx(c.x)} ${ty(c.y)}`;
        default:
          return 'Z';
      }
    })
    .join('');
  return { d, width: +((bb.x2 - bb.x1) * s).toFixed(2), right: +(x + (bb.x2 - bb.x1) * s).toFixed(2) };
}

// Mark: 100×100 tile. Measured on the pharmacy's own posts (img09/img11): FS ink spans ~11%→86%,
// cap height ~56%, baseline ~79%; the "+" disc is centred on the right edge at mid height.
const FS = fit(poppins800, 'FS', { x: 12, baseline: 75, capHeight: 50, tracking: -0.02 });

// Wordmark "FarmaSousa" (storefront version, capital S) in Poppins SemiBold, cap height 100.
const farma = fit(poppins600, 'Farma', { x: 0, baseline: 100, capHeight: 100 });
const gap = 3;
const sousa = fit(poppins600, 'Sousa', { x: farma.right + gap, baseline: 100, capHeight: 100 });
// x-height descenders: none in this word, so the box is 0..100 tall (accents/ascenders not present)

// Barros|Software: bold "Barros", carmine caret, light "Software" (cap height 100)
const barros = fit(grotesk700, 'Barros', { x: 0, baseline: 100, capHeight: 100, tracking: -0.03 });
const caretX = barros.right + 11;
const software = fit(grotesk300, 'Software', { x: caretX + 11 + 11, baseline: 100, capHeight: 100, tracking: -0.03 });

// ---------- static SVG files (header, footer, favicon, social) ----------
const C = { green: '#1DBA80', navy: '#0A2A5E', white: '#FFFFFF', carmim: '#C8102E' };
const plus = (cx, cy) =>
  `<circle cx="${cx}" cy="${cy}" r="18.5" fill="${C.white}"/><circle cx="${cx}" cy="${cy}" r="14.5" fill="${C.navy}"/>` +
  `<path d="M${cx} ${cy - 8}v16M${cx - 8} ${cy}h16" stroke="${C.white}" stroke-width="5" stroke-linecap="round"/>`;
const markBody = `<rect width="100" height="100" rx="22" fill="${C.green}"/><path d="${FS.d}" fill="${C.white}"/>${plus(100, 50)}`;
const svg = (vb, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>
`;
const WS = 0.42; // wordmark cap height relative to the mark (measured on the storefront sign)
const wordX = 132;
// Vertical centring: the word is mostly lowercase, so a cap-height box looks low next to the mark. The word's optical
// centre is the mean of the cap-height centre and the x-height centre, and it is placed on the mark's centre (y = 50).
const probe = (ch) => poppins600.getPath(ch, 0, 0, 1000).getBoundingBox();
const capU = -probe('H').y1; // cap height, font units at size 1000
const xhU = (-probe('x').y1 / capU) * 100; // x-height in word units (cap height = 100, baseline = 100)
const capCentre = 50; // word units, y down: cap top = 0, baseline = 100
const xCentre = 100 - xhU / 2;
const wordCentre = (capCentre + xCentre) / 2;
const wordY = +(50 - WS * wordCentre).toFixed(2);
const word = (farmaFill, sousaFill) =>
  `<g transform="translate(${wordX} ${wordY}) scale(${WS})"><path d="${farma.d}" fill="${farmaFill}"/><path d="${sousa.d}" fill="${sousaFill}"/></g>`;
const fullW = Math.ceil(wordX + sousa.right * WS + 2);
fs.mkdirSync('public/brand', { recursive: true });
fs.writeFileSync('public/brand/farmasousa-mark.svg', svg('-1 -1 121 102', markBody, 'FarmaSousa'));
fs.writeFileSync('public/favicon.svg', svg('-1 -1 121 102', markBody, 'FarmaSousa'));
fs.writeFileSync('public/brand/farmasousa-logo.svg', svg(`-1 -1 ${fullW} 102`, markBody + word(C.green, C.navy), 'FarmaSousa'));
fs.writeFileSync('public/brand/farmasousa-logo-light.svg', svg(`-1 -1 ${fullW} 102`, markBody + word(C.green, C.white), 'FarmaSousa'));
const bw = Math.ceil(software.right + 2);
const barrosBody = (ink) =>
  `<path d="${barros.d}" fill="${ink}"/><rect x="${caretX}" y="-11" width="11" height="117" fill="${C.carmim}"/><path d="${software.d}" fill="${ink}"/>`;
fs.writeFileSync('public/brand/barros-software-light.svg', svg(`0 -14 ${bw} 126`, barrosBody(C.white), 'BarrosSoftware'));
fs.writeFileSync('public/brand/barros-software-dark.svg', svg(`0 -14 ${bw} 126`, barrosBody('#0D0D0F'), 'BarrosSoftware'));

// ink check in SVG units (icon centre y = 50): cap-height centre, x-height centre and their mean
const capC = wordY + WS * capCentre;
const xC = wordY + WS * xCentre;
console.log(`logo centring: x-height/cap = ${(xhU / 100).toFixed(3)}; cap centre ${capC.toFixed(2)}, x centre ${xC.toFixed(2)}, mean ${((capC + xC) / 2).toFixed(2)} vs icon 50 (delta ${(((capC + xC) / 2) - 50).toFixed(2)})`);
console.log('full logo width', fullW);
console.log('FS right', FS.right, 'word width', sousa.right, 'barros width', software.right);
