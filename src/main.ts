import type { AnimationItem } from 'lottie-web';
import { BUSINESS, DAY_NAMES, fmtRange, openStatus, waLink } from './data';
import { LOTTIES } from './lottie/animations';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/* ---------- Links (also hard-coded in the HTML; this keeps a single source of truth) ---------- */
$$<HTMLAnchorElement>('[data-wa]').forEach((a) => (a.href = waLink(a.dataset.waMsgAttr)));
$$<HTMLAnchorElement>('[data-maps]').forEach((a) => (a.href = BUSINESS.maps));
$$<HTMLAnchorElement>('[data-ig]').forEach((a) => (a.href = BUSINESS.instagram));
$$<HTMLAnchorElement>('[data-fb]').forEach((a) => (a.href = BUSINESS.facebook));
$$('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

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

/* ---------- Hero LED cross: 13×13 dot matrix (arms 5 dots wide) ---------- */
const led = $<SVGSVGElement>('[data-led]');
if (led) {
  const NS = 'http://www.w3.org/2000/svg';
  const N = 13;
  const mid = (N - 1) / 2;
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

/* ---------- Scroll-driven UI: nav solid, progress bar, back-to-top (zero-dependency, rAF-throttled) ---------- */
const progress = $('[data-scroll-progress]');
const toTop = $('[data-to-top]');
const toTopRing = $<SVGCircleElement>('[data-to-top-ring]');
{
  let solid = false;
  let shown = false;
  let ringOffset = '';
  let rafId = 0;

  const updateScroll = () => {
    rafId = 0;
    const y = window.scrollY;
    if (nav) {
      const nextSolid = y > 60;
      if (nextSolid !== solid) {
        solid = nextSolid;
        nav.classList.toggle('is-solid', nextSolid);
      }
    }
    if (toTop) {
      const nextShown = y > window.innerHeight * 0.9;
      if (nextShown !== shown) {
        shown = nextShown;
        toTop.classList.toggle('is-shown', nextShown);
      }
    }
    if (progress || toTopRing) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, y / max));
      if (progress) progress.style.transform = `scaleX(${pct.toFixed(4)})`;
      if (toTopRing) {
        const next = (100 - pct * 100).toFixed(1);
        if (next !== ringOffset) {
          ringOffset = next;
          toTopRing.style.strokeDashoffset = next;
        }
      }
    }
  };

  const onScroll = () => {
    if (!rafId) rafId = requestAnimationFrame(updateScroll);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateScroll();
}

/* ---------- FAB: step aside where a big WhatsApp button is already on screen ---------- */
const fab = $('.fab');
if (fab) {
  const onScreen = new Set<Element>();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target)));
    const away = onScreen.size > 0;
    fab.classList.toggle('is-away', away);
    toTop?.classList.toggle('is-low', away);
  });
  $$('.hero__ctas, [data-cta], .footer').forEach((el) => io.observe(el));
}

/* ---------- Floating Farmácia Popular badge: follows user across the site, docks at #farmacia-popular ---------- */
const fpBadge = $<HTMLAnchorElement>('[data-fp-badge]');
const fpSection = $('[data-fp-section]');
const fpDock = $('[data-fp-dock]');
if (fpBadge && fpSection) {
  let docked = false;
  const setDocked = (next: boolean) => {
    if (next === docked) return;
    docked = next;
    if (next && document.activeElement === fpBadge) fpBadge.blur();
    fpBadge.classList.toggle('is-docked', next);
    fpBadge.setAttribute('aria-hidden', String(next));
    fpBadge.tabIndex = next ? -1 : 0;
    if (fpDock) fpDock.classList.toggle('is-active', next);
  };
  new IntersectionObserver(
    ([entry]) => setDocked(entry.isIntersecting),
    { rootMargin: '-15% 0px -15% 0px', threshold: 0 },
  ).observe(fpSection);
}

/* ---------- Accessible focus after smooth anchor navigation ---------- */
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
  if (!link || link.target || link.hasAttribute('download')) return;
  const href = link.getAttribute('href');
  if (!href || href.length < 2) return;
  let id = href.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // keep raw id
  }
  const target = document.getElementById(id);
  if (!target) return;
  const hadTabIndex = target.hasAttribute('tabindex');
  if (!hadTabIndex) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  if (!hadTabIndex) {
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }
});

/* ---------- Lazy enhancement: 3D FS+ hero model + GSAP scroll choreography on first interaction ---------- */
const canvas = $<HTMLCanvasElement>('[data-hero-canvas]');
const heroStage = $('[data-hero-stage]');
const hero = { intro: { value: reduced ? 1 : 0 }, scroll: { value: 0 } };
let enhanced = false;

const enhanceAC = new AbortController();
const loadEnhancements = () => {
  if (enhanced) return;
  enhanced = true;
  enhanceAC.abort();

  if (canvas) {
    import('./scene/heroScene')
      .then(({ createHeroScene }) => {
        createHeroScene(canvas, reduced, hero);
        canvas.classList.add('is-on');
        heroStage?.classList.add('is-3d');
        if (!reduced) {
          const start = performance.now();
          const dur = 950;
          const step = (now: number) => {
            const t = Math.min(1, (now - start) / dur);
            hero.intro.value = 1 - Math.pow(1 - t, 3);
            if (t < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      })
      .catch((err) => {
        canvas.remove();
        console.warn('WebGL indisponível', err);
      });
  }

  if (!reduced) {
    import('./motion')
      .then(({ initMotion }) => initMotion(hero))
      .catch(() => undefined);
  }
};

for (const ev of ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'scroll'] as const) {
  window.addEventListener(ev, loadEnhancements, { passive: true, once: true, signal: enhanceAC.signal });
}
