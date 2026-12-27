import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { $, isLightDevice, isPhone, reducedMotion } from './lib/dom';
import { initSmoothScroll, jumpTo, lockScroll } from './lib/scroll';
import { initStatus } from './ui/status';
import { initNav } from './ui/nav';
import { initProgress } from './ui/progress';
import { initPreloader } from './ui/preloader';
import { initFab, initFaq, initGallery, initLinks, initMagnetic, initMarquee, initTabs } from './ui/widgets';
import { bentoLife, finale, heroIntro, heroJourney, orderStory, pageColors, readingHighlight, refreshScroll, reveals, wordFlip } from './fx/motion';
import type { HeroScene } from './fx/hero3d';
import { initConsent } from './ui/consent';
import { initReviews } from './ui/reviews';

inject();
injectSpeedInsights();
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

let progress = 0;
/** o que a rolagem faz agora: nada, adiantar a troca do pôster pela cena, ou mover a cena */
let onScroll = () => {};
const startJourney = () => {
  heroJourney((p) => {
    progress = p;
    onScroll();
  });
  refreshScroll(); // a página ficou mais alta
};

/* A abertura só termina com a cena 3D do hero pronta (ou sem 3D neste aparelho): sceneReady resolve
   em boot3d. Até lá a página não rola, para ninguém descer antes de a cápsula existir. */
let sceneDone = () => {};
const sceneReady = new Promise<void>((res) => (sceneDone = res));
lockScroll(true);
// a abertura recalcula os gatilhos de scroll no fim: durante ela o site estava em escala 0,85
const introDone = initPreloader(heroIntro, sceneReady).then(() => {
  lockScroll(false);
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
initConsent(introDone);
// só depois da abertura: durante ela o site está reduzido e a página não rola
void introDone.then(() => initReviews(refreshScroll));

/* ---------- Troca do pôster pela cena ----------
   O pôster fica por cima da cena até ela aparecer, e os dois são a mesma imagem. Enquanto ele não sai,
   a cena fica parada no primeiro quadro: se ela abrisse antes, apareceriam duas cápsulas. Quem rola
   no meio da troca não espera: ela termina em FAST_MS e só então a cena segue a rolagem. */
const FAST_MS = 140;

function handOff(s: HeroScene, shown: HTMLElement, poster: HTMLElement | null, ms: number) {
  let done = false;
  const release = () => {
    if (done) return;
    done = true;
    onScroll = () => s.setProgress(progress);
    onScroll();
    s.wake();
  };
  const hurry = () => {
    onScroll = () => {};
    const from = getComputedStyle(shown).opacity;
    shown.style.transition = 'none';
    shown.animate({ opacity: [from, '1'] }, { duration: FAST_MS });
    window.setTimeout(() => {
      if (poster) {
        poster.style.transition = 'none';
        poster.style.opacity = '0';
      }
      release();
    }, FAST_MS);
  };
  window.setTimeout(release, ms);
  onScroll = () => {
    if (progress > 0) hurry();
  };
  onScroll();
}

/* ---------- Hero em aparelho com pouca memória: o pôster faz o caminho, sem WebGL ---------- */

async function bootLite(art: HTMLElement, poster: HTMLElement, stage: HTMLElement) {
  sceneDone(); // o pôster já é a imagem: nada a esperar
  await introDone;
  startJourney();
  const { mountHeroLite } = await import('./fx/heroLite');
  const s = mountHeroLite(art, poster, stage);
  onScroll = () => s.setProgress(progress);
  onScroll();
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
  if (!hero || !canvas) return sceneDone();
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (reducedMotion() || conn?.saveData) return sceneDone();
  if (isLightDevice()) {
    const art = $('[data-hero-art]');
    const poster = $('[data-hero-poster]');
    const stage = $('.hero__sticky');
    if (art && poster && stage) await bootLite(art, poster, stage);
    else sceneDone();
    return;
  }
  if (!(await hasRealGpu())) return sceneDone();
  // a cena monta já durante a abertura (é ela que segura os 100%), desenha o primeiro quadro para
  // compilar tudo e fica parada até a abertura acabar: não disputa a GPU com a cápsula da entrada
  let intro = true;
  introDone.then(() => (intro = false));
  const { mountHero } = await import('./fx/hero3d').catch(() => ({ mountHero: null }));
  if (!mountHero) return sceneDone();
  const s = mountHero(canvas, {
    phone: isPhone(),
    anchor: $<HTMLElement>('[data-hero-art]'),
    onReady: () => {
      if (intro) s.hold(true);
      sceneDone();
      introDone.then(() => {
        // só agora: durante a abertura o site está reduzido e a seção de baixo apareceria pulando
        startJourney();
        s.relayout();
        s.hold(false);
        // o canvas aparece por baixo do pôster (os dois são a mesma imagem), o pôster sai e só então a cápsula ganha vida
        hero.classList.add('is-3d');
        handOff(s, canvas, $('[data-hero-poster]'), HANDOFF_MS);
      });
    },
  });
}

const idle = (fn: () => void) =>
  'requestIdleCallback' in window ? (window as Window & { requestIdleCallback: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300);

// com a abertura na tela a cena é a prioridade (a abertura espera por ela); sem abertura, entra quando sobrar tempo
const kick = () => (document.querySelector('.preloader.is-live') ? void boot3d() : idle(boot3d));
if (document.readyState === 'complete') kick();
else window.addEventListener('load', kick, { once: true });

document.fonts?.ready.then(() => refreshScroll());
