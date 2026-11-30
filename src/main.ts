// Fonts: latin + latin-ext only (pt-BR needs nothing else). Logos are SVG paths, no font needed.
import interLatin from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import interLatinExt from '@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2?url';
import bricoLatin from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2?url';
import bricoLatinExt from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-ext-opsz-normal.woff2?url';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import type { AnimationItem } from 'lottie-web';

import { BUSINESS, DAY_NAMES, fmtRange, openStatus, waLink } from './data';
import { LOTTIES } from './lottie/animations';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText, DrawSVGPlugin);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Run fn once the opening loader has left the screen (immediately if it already has). */
const afterLoader = (fn: () => void) => {
  if (document.documentElement.classList.contains('is-loaded')) fn();
  else window.addEventListener('loader:done', fn, { once: true });
};
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/* ---------- Fonts ---------- */
const LATIN_EXT =
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF';
const LATIN =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
for (const [family, url, range, weight] of [
  ['Inter Variable', interLatin, LATIN, '100 900'],
  ['Inter Variable', interLatinExt, LATIN_EXT, '100 900'],
  ['Bricolage Grotesque Variable', bricoLatin, LATIN, '200 800'],
  ['Bricolage Grotesque Variable', bricoLatinExt, LATIN_EXT, '200 800'],
] as const) {
  const face = new FontFace(family, `url(${url}) format("woff2")`, { weight, display: 'swap', unicodeRange: range });
  document.fonts.add(face);
  face.load().catch(() => undefined);
}

/* ---------- Links (also hard-coded in the HTML; this keeps a single source of truth) ---------- */
$$<HTMLAnchorElement>('[data-wa]').forEach((a) => (a.href = waLink(a.dataset.waMsgAttr)));
$$<HTMLAnchorElement>('[data-maps]').forEach((a) => (a.href = BUSINESS.maps));
$$<HTMLAnchorElement>('[data-ig]').forEach((a) => (a.href = BUSINESS.instagram));
$$<HTMLAnchorElement>('[data-fb]').forEach((a) => (a.href = BUSINESS.facebook));

/* ---------- Open / closed status (Cabaceiras time) ---------- */
const hoursList = $('[data-hours]');
let lastLabel = '';
let lastDay = -1;
function renderStatus() {
  const st = openStatus();
  if (st.label !== lastLabel) {
    lastLabel = st.label;
    $$('[data-door-sign]').forEach((el) => (el.textContent = st.open ? 'ABERTO' : 'FECHADO'));
    $$('[data-status]').forEach((el) => {
      el.classList.toggle('is-open', st.open);
      el.classList.toggle('is-closed', !st.open);
      const label = $('[data-status-label]', el);
      if (label) label.textContent = st.label;
    });
  }
  if (st.day !== lastDay) {
    lastDay = st.day;
    // today's hours depend on the date, not on the open/closed label
    $$('[data-today-hours]').forEach((el) => (el.textContent = fmtRange(st.day)));
  }
  if (hoursList && hoursList.dataset.day !== String(st.day)) {
    hoursList.dataset.day = String(st.day);
    const order = [1, 2, 3, 4, 5, 6, 0];
    hoursList.innerHTML = order
      .map((d) => `<li class="${d === st.day ? 'is-today' : ''}"><b>${DAY_NAMES[d]}</b><span>${fmtRange(d)}</span></li>`)
      .join('');
  }
}
renderStatus();
setInterval(renderStatus, 60_000);

/* ---------- Mobile menu ---------- */
const nav = $('[data-nav]');
const menuBtn = $<HTMLButtonElement>('[data-menu-toggle]');
const menu = $('#menu-secoes');
if (nav && menuBtn && menu) {
  const setOpen = (open: boolean) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav.classList.toggle('is-menu-open', open);
  };
  menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('click', (e) => {
    if (menuBtn.getAttribute('aria-expanded') === 'true' && e.target instanceof Node && !nav.contains(e.target)) {
      setOpen(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      menuBtn.focus();
    }
  });
}

/* ---------- Tabs (documents) — WAI-ARIA tablist ---------- */
const tabList = $('.docs__tabs');
if (tabList) {
  const buttons = $$<HTMLButtonElement>('[role="tab"]', tabList);
  const ind = $('.docs__ind', tabList);
  const current = () => buttons.find((b) => b.getAttribute('aria-selected') === 'true') ?? buttons[0];
  const place = (btn: HTMLElement) => {
    if (!ind) return;
    ind.style.width = `${btn.offsetWidth}px`;
    ind.style.height = `${btn.offsetHeight}px`;
    ind.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`;
  };
  const select = (btn: HTMLButtonElement, viaKeyboard = false) => {
    buttons.forEach((b) => {
      const on = b === btn;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      const id = b.getAttribute('aria-controls');
      const panel = id ? document.getElementById(id) : null;
      if (panel) panel.hidden = !on;
    });
    place(btn);
    if (viaKeyboard) {
      btn.focus();
      btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return; // keyboard-initiated actions are not animated
    }
    const id = btn.getAttribute('aria-controls');
    const panel = id ? document.getElementById(id) : null;
    if (panel && !reduced) {
      gsap.fromTo($$('li', panel), { y: 6, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.22, stagger: 0.03, ease: 'power3.out' });
    }
  };
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => select(b));
    b.addEventListener('keydown', (e) => {
      let next: number | null = null;
      if (e.key === 'ArrowRight') next = (i + 1) % buttons.length;
      else if (e.key === 'ArrowLeft') next = (i - 1 + buttons.length) % buttons.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = buttons.length - 1;
      if (next === null) return;
      e.preventDefault();
      select(buttons[next], true);
    });
  });
  const replace = () => place(current());
  new ResizeObserver(replace).observe(tabList);
  document.fonts.ready.then(replace);
}

/* ---------- Lottie: lazy-load the player, play only while visible ---------- */
type LottieHost = HTMLElement & { _anim?: AnimationItem };
let lottiePlayer: Promise<typeof import('lottie-web').default> | null = null;
const loadLottie = () => (lottiePlayer ??= import('lottie-web/build/player/lottie_light').then((m) => m.default));
const lottieIO = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const el = entry.target as LottieHost;
      const def = LOTTIES[el.dataset.lottie ?? ''];
      if (!def) continue;
      if (entry.isIntersecting && !el._anim && !el.dataset.loading) {
        el.dataset.loading = '1';
        loadLottie().then((lottie) => {
          const anim = lottie.loadAnimation({ container: el, renderer: 'svg', loop: !reduced, autoplay: false, animationData: def.data() });
          el._anim = anim;
          // reduced motion: freeze on the frame where the drawing is complete
          if (reduced) anim.addEventListener('DOMLoaded', () => anim.goToAndStop(def.staticFrame, true));
          else anim.play();
        });
      } else if (el._anim && !reduced) {
        if (entry.isIntersecting) el._anim.play();
        else el._anim.pause();
      }
    }
  },
  { rootMargin: '120px' },
);
$$('[data-lottie]').forEach((el) => lottieIO.observe(el));

/* ---------- Hero LED cross: 13×13 dot matrix (arms 5 dots wide), the ripple starts at the centre ---------- */
const led = $<SVGSVGElement>('[data-led]');
if (led) {
  const NS = 'http://www.w3.org/2000/svg';
  const N = 13;
  const mid = (N - 1) / 2;
  // dots are grouped in concentric rings: the animation runs on ~9 <g>, not on every dot
  const rings = new Map<number, SVGGElement>();
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const inArm = Math.abs(x - mid) <= 2 || Math.abs(y - mid) <= 2;
      if (!inArm) continue;
      const ring = Math.round(Math.hypot(x - mid, y - mid));
      let g = rings.get(ring);
      if (!g) {
        g = document.createElementNS(NS, 'g');
        g.style.setProperty('--d', String(ring));
        rings.set(ring, g);
      }
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', String(x + 0.5));
      c.setAttribute('cy', String(y + 0.5));
      c.setAttribute('r', '0.3');
      g.appendChild(c);
    }
  }
  const frag = document.createDocumentFragment();
  [...rings.keys()].sort((a, b) => a - b).forEach((k) => frag.appendChild(rings.get(k)!));
  led.appendChild(frag);
}
// pause the LED loop while the panel is off screen or the tab is in the background
const heroSection = $('[data-hero]');
const heroPanel = $('[data-hero-panel]');
if (heroSection && heroPanel) {
  let panelVisible = true;
  const syncLed = () => heroSection.classList.toggle('is-off', !panelVisible || document.hidden);
  new IntersectionObserver(([entry]) => {
    panelVisible = entry.isIntersecting;
    syncLed();
  }).observe(heroPanel);
  document.addEventListener('visibilitychange', syncLed);
}

/* ---------- Hero 3D (img2threejs procedural FS+ model), lazy chunk ---------- */
const canvas = $<HTMLCanvasElement>('[data-hero-canvas]');
// Plain objects let GSAP drive the scene before the Three.js chunk arrives.
const hero = { intro: { value: reduced ? 1 : 0 }, scroll: { value: 0 } };
if (canvas) {
  // Download the chunk right away, but build the scene only after the loader is gone and the main
  // thread is idle: the headline paints first (LCP) and the WebGL setup no longer blocks it.
  const scene = import('./scene/heroScene');
  scene.catch(() => undefined); // a failed download is handled in build(); avoid an early unhandledrejection
  const build = () =>
    scene
      .then(({ createHeroScene }) => {
        createHeroScene(canvas, reduced, hero);
        canvas.classList.add('is-on');
        if (!reduced) gsap.fromTo(hero.intro, { value: 0 }, { value: 1, duration: 1.4, ease: 'power3.out' });
      })
      .catch((err) => {
        canvas.remove(); // WebGL unavailable: show the flat SVG mark instead
        document.documentElement.classList.add('no-webgl');
        console.warn('WebGL indisponível', err);
      });
  afterLoader(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(build, { timeout: 900 });
    else setTimeout(build, 150);
  });
}

/* ---------- Scroll progress: top bar + ring around the back-to-top button ---------- */
const progress = $('[data-scroll-progress]');
const toTop = $('[data-to-top]');
const toTopRing = $<SVGCircleElement>('[data-to-top-ring]');
let ringOffset = '';
if (progress || toTopRing) {
  if (progress) gsap.set(progress, { scaleX: 0, transformOrigin: 'left center' });
  const setScale = progress ? gsap.quickSetter(progress, 'scaleX') : null;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      setScale?.(self.progress); // 1:1 with the scroll, no lag
      if (toTopRing) {
        const next = (100 - self.progress * 100).toFixed(1);
        if (next !== ringOffset) {
          ringOffset = next;
          toTopRing.style.strokeDashoffset = next;
        }
      }
    },
  });
}

/* ---------- Back to top: appears after ~one screen of scrolling (click handled by the smooth anchor scroll) ---------- */
if (toTop) {
  let shown = false;
  const syncToTop = () => {
    const next = window.scrollY > window.innerHeight * 0.9;
    if (next === shown) return;
    shown = next;
    toTop.classList.toggle('is-shown', next);
  };
  window.addEventListener('scroll', syncToTop, { passive: true });
  window.addEventListener('resize', syncToTop, { passive: true });
  syncToTop();
}

/* ---------- FAB: step aside where a big WhatsApp button is already on screen ---------- */
const fab = $('.fab');
if (fab) {
  const onScreen = new Set<Element>();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target)));
    const away = onScreen.size > 0;
    fab.classList.toggle('is-away', away);
    toTop?.classList.toggle('is-low', away); // take the FAB's slot instead of floating over empty space
  });
  $$('.hero__ctas, [data-cta], .footer').forEach((el) => io.observe(el));
}

$$('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

/* ---------- Nav: always visible, solid surface after hero top ---------- */
if (nav) {
  let solid = false;
  const syncNav = () => {
    const next = window.scrollY > 60;
    if (next === solid) return;
    solid = next;
    nav.classList.toggle('is-solid', next);
  };
  window.addEventListener('scroll', syncNav, { passive: true });
  window.addEventListener('resize', syncNav, { passive: true });
  syncNav();
}

/* ---------- Smooth anchor scrolling ---------- */
{
  let scrollTween: gsap.core.Tween | null = null;

  const focusTarget = (target: HTMLElement) => {
    const hadTabIndex = target.hasAttribute('tabindex');
    if (!hadTabIndex) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    if (!hadTabIndex) {
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
    }
  };

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
    if (!link || link.target || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.length < 2) return;
    let id = href.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // keep raw id if malformed percent-encoding
    }
    const target = document.getElementById(id);
    if (!target) return;

    e.preventDefault();
    scrollTween?.kill();

    const offsetY = id === 'inicio' ? 0 : (nav?.offsetHeight ?? 72);
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const rawY = id === 'inicio' ? 0 : target.getBoundingClientRect().top + window.scrollY - offsetY;
    const destY = Math.min(maxScroll, Math.max(0, rawY));
    const dist = Math.abs(destY - window.scrollY);

    if (window.location.hash !== href) {
      history.pushState(null, '', href);
    }

    if (dist < 4) {
      focusTarget(target);
      return;
    }

    const duration = gsap.utils.clamp(0.45, 1.1, 0.35 + dist / 3200);
    scrollTween = gsap.to(window, {
      duration,
      scrollTo: {
        y: destY,
        autoKill: true,
        onAutoKill: () => {
          scrollTween = null;
        },
      },
      ease: 'power3.inOut',
      onComplete: () => {
        scrollTween = null;
        focusTarget(target);
      },
    });
  });
}

/* ---------- Motion (GSAP) ---------- */
const mm = gsap.matchMedia();

mm.add(
  { motion: '(prefers-reduced-motion: no-preference)' },
  (ctx) => {
    const { motion } = ctx.conditions as { motion: boolean };

    if (!motion) {
      gsap.set('.hero__copy', { autoAlpha: 1 });
      hero.intro.value = 1;
      return;
    }

    /* HERO entrance — hero element first, total choreography ~1.2s, stagger < 600ms */
    const heroTitle = $('.hero__title');
    const intro = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } });
    // The loader may re-split the title (font load) before it leaves; always play the *current* tween, once.
    let titleTween: gsap.core.Tween | null = null;
    let heroStarted = false;
    afterLoader(() => {
      heroStarted = true;
      gsap.delayedCall(0.15, () => intro.play());
      gsap.delayedCall(0.2, () => titleTween?.play());
    });
    intro
      .set('.hero__copy', { autoAlpha: 1 })
      .from('.hero__seal', { scale: 0.88, rotate: -6, autoAlpha: 0, duration: 0.7, ease: 'back.out(1.3)' }, 0.75)
      .from('[data-hero-fade]', { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.08 }, 0.3);
    if (heroTitle) {
      SplitText.create(heroTitle, {
        type: 'lines,words',
        mask: 'lines',
        linesClass: 'split-line',
        autoSplit: true,
        onSplit(self) {
          // standalone tween: re-splits (resize / font load) never touch the finished intro timeline
          const tween = gsap.from(self.words, { yPercent: 110, duration: 0.9, stagger: 0.04, ease: 'power4.out', paused: true });
          if (heroStarted) tween.progress(1); // re-split after the intro (resize): show final state
          titleTween = tween;
          return tween;
        },
      });
    }

    // Everything below is created in DOM order (top → bottom); ScrollTrigger.sort() guards the rest.

    // #inicio — hero scroll-out (scrub) drives the 3D model
    gsap
      .timeline({ scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: 0.6 } })
      .to(hero.scroll, { value: 1, ease: 'none' }, 0);

    const splitReveal = (el: HTMLElement) =>
      SplitText.create(el, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'split-line',
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 105,
            duration: 0.8,
            stagger: 0.08,
            ease: 'power4.out',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
          });
        },
      });
    const fadeReveal = (el: HTMLElement) =>
      gsap.from(el, { y: 16, autoAlpha: 0, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    const groupReveal = (trigger: Element, items: Element[], opts: gsap.TweenVars = {}) =>
      gsap.from(items, {
        y: 20,
        autoAlpha: 0,
        duration: 0.6,
        stagger: 0.07,
        ease: 'power3.out',
        scrollTrigger: { trigger, start: 'top 82%', once: true },
        ...opts,
      });

    // chat: messages arrive one by one, like a real conversation (stagger budget ~1s is narrative, not UI)
    const chatReveal = (el: Element) => {
      const msgs = $$('[data-msg]', el);
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: 'top 75%', once: true } })
        .from(el, { y: 24, autoAlpha: 0, duration: 0.6, ease: 'power3.out' })
        .from(msgs, { y: 10, scale: 0.96, autoAlpha: 0, duration: 0.35, ease: 'power3.out', stagger: 0.28, transformOrigin: (_i: number, el: Element) => (el.classList.contains('msg--out') ? 'bottom right' : 'bottom left') }, 0.3);
    };

    // facade: the line drawing is traced, then the colour fills in (DrawSVG)
    const facadeReveal = (el: Element) => {
      const lines = $$('.facade__lines path', el);
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: 'top 80%', once: true } })
        .from(lines, { drawSVG: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.06 })
        .from($$('.facade__fill > *, .facade__logo, .facade text', el), { autoAlpha: 0, duration: 0.5, ease: 'power1.out', stagger: 0.03 }, 0.6);
    };

    const nodes = $$('[data-split], [data-reveal], .rows, .fp__list, .steps, [data-chat], .facade, .visit__hours');
    for (const el of nodes) {
      if (el === heroTitle) continue;
      if (el.matches('[data-split]')) splitReveal(el);
      else if (el.matches('[data-reveal]')) fadeReveal(el);
      else if (el.matches('.rows')) groupReveal(el, $$('[data-row]', el));
      else if (el.matches('.fp__list')) groupReveal(el, [...el.children], { stagger: 0.04, y: 12 });
      else if (el.matches('.steps')) groupReveal(el, $$('[data-step]', el), { stagger: 0.1 });
      else if (el.matches('[data-chat]')) chatReveal(el);
      else if (el.matches('.facade')) facadeReveal(el);
      else if (el.matches('.visit__hours')) fadeReveal(el);
    }

    ScrollTrigger.sort(); // refresh order = page order
  },
);

window.addEventListener('load', () => ScrollTrigger.refresh());
document.fonts.ready.then(() => ScrollTrigger.refresh());
