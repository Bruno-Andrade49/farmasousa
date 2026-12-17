import { $, isLightDevice, isPhone, reducedMotion } from './lib/dom';
import { initSmoothScroll, jumpTo } from './lib/scroll';
import { initStatus } from './ui/status';
import { initNav } from './ui/nav';
import { initProgress } from './ui/progress';
import { initPreloader } from './ui/preloader';
import { initFab, initFaq, initGallery, initLinks, initMagnetic, initMarquee, initTabs } from './ui/widgets';
import { bentoLife, finale, heroIntro, heroJourney, orderStory, pageColors, readingHighlight, refreshScroll, reveals, wordFlip } from './fx/motion';
import type { HeroScene } from './fx/hero3d';

initSmoothScroll();
initLinks();
initStatus();
initNav();
initMarquee();
initTabs();
initFaq();
initGallery();
initFab();
initMagnetic();

let scene: HeroScene | null = null;
let progress = 0;
const startJourney = () => {
  heroJourney((p) => {
    progress = p;
    scene?.setProgress(p);
  });
  refreshScroll(); // a página ficou mais alta
};

// a abertura recalcula os gatilhos de scroll no fim: durante ela o site estava em escala 0,85
const introDone = initPreloader(heroIntro).then(() => {
  refreshScroll();
  // quem chegou por um link com #âncora: o navegador rolou com o site ainda em escala 0,84; agora acerta o lugar
  const id = decodeURIComponent(location.hash.slice(1));
  const target = id && id !== 'inicio' ? document.getElementById(id) : null;
  if (target) jumpTo(target);
});
wordFlip();
reveals();
bentoLife();
readingHighlight();
orderStory();
pageColors();
finale();
initProgress();
document.documentElement.classList.add('is-ready');

/* ---------- Cápsula do hero em aparelho com pouca memória: imagens prontas, sem WebGL ---------- */

async function bootLite(hero: HTMLElement, art: HTMLElement) {
  await introDone;
  startJourney();
  const { mountHeroLite } = await import('./fx/heroLite');
  scene = await mountHeroLite(art);
  scene.setProgress(progress);
  hero.classList.add('is-lite');
  scene.wake();
}

/* ---------- Cena 3D do hero: só com GPU de verdade, sem "economia de dados" e sem movimento reduzido ---------- */

function hasRealGpu(): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const w = new Worker(new URL('./scene/gpuProbe.worker.ts', import.meta.url), { type: 'module' });
      const done = (v: boolean) => {
        w.terminate();
        resolve(v);
      };
      w.onmessage = (e) => done(Boolean(e.data));
      w.onerror = () => done(false);
      setTimeout(() => done(false), 2500);
      w.postMessage(0);
    } catch {
      resolve(false);
    }
  });
}

/** canvas aparecendo (900 ms) + pôster saindo (400 ms): ver .hero__canvas e .hero__poster no app.css */
const HANDOFF_MS = 1300;

async function boot3d() {
  const hero = $('[data-hero]');
  const canvas = $<HTMLCanvasElement>('[data-hero-canvas]');
  if (!hero || !canvas) return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (reducedMotion() || conn?.saveData) return;
  if (isLightDevice()) {
    const art = $('[data-hero-art]');
    // se uma imagem não chegar, o pôster continua no lugar
    if (art) await bootLite(hero, art).catch(() => undefined);
    return;
  }
  if (!(await hasRealGpu())) return;
  // a cena 3D só sobe depois que a cápsula da entrada pousou (não disputa a GPU com o voo)
  await introDone;
  startJourney(); // só agora: durante a abertura o site está reduzido e a seção de baixo apareceria pulando
  const { mountHero } = await import('./fx/hero3d');
  const s = mountHero(canvas, {
    phone: isPhone(),
    anchor: $<HTMLElement>('[data-hero-art]'),
    onReady: () => {
      // o canvas aparece por baixo do pôster (os dois são a mesma imagem), o pôster sai e só então a cápsula ganha vida
      hero.classList.add('is-3d');
      window.setTimeout(() => s.wake(), HANDOFF_MS);
    },
  });
  scene = s;
  scene.setProgress(progress);
}

const idle = (fn: () => void) =>
  'requestIdleCallback' in window ? (window as Window & { requestIdleCallback: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300);

if (document.readyState === 'complete') idle(boot3d);
else window.addEventListener('load', () => idle(boot3d), { once: true });

document.fonts?.ready.then(() => refreshScroll());
