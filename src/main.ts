import type Lenis from 'lenis';
import { BUSINESS, DAY_NAMES, fmtRange, openStatus, waLink } from './data';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/** Smooth-scroll engine, set once motion.ts has loaded (stays null with reduced motion). */
let lenis: Lenis | null = null;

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
    $$('[data-status]').forEach((el) => {
      el.classList.toggle('is-open', st.open);
      el.classList.toggle('is-closed', !st.open);
    });
    $$('[data-status-label]').forEach((el) => (el.textContent = st.label));
    $$('[data-status-short]').forEach((el) => (el.textContent = st.short));
  }
  if (st.day !== lastDay) {
    lastDay = st.day;
    $$('[data-today-hours]').forEach((el) => (el.textContent = fmtRange(st.day)));
  }
  if (hoursList && hoursList.dataset.day !== String(st.day)) {
    hoursList.dataset.day = String(st.day);
    const order = [1, 2, 3, 4, 5, 6, 0];
    hoursList.innerHTML = order
      .map(
        (d) =>
          `<li class="${d === st.day ? 'is-today' : ''}"${d === st.day ? ' aria-current="date"' : ''}><b>${DAY_NAMES[d]}</b><span>${fmtRange(d)}</span></li>`,
      )
      .join('');
  }
}
renderStatus();
setInterval(renderStatus, 60_000);

/* ---------- Mobile menu: full screen, scroll locked, focus trapped ---------- */
const root = document.documentElement;
const nav = $('[data-nav]');
const menuBtn = $<HTMLButtonElement>('[data-menu-toggle]');
const menu = $('[data-menu]');
if (nav && menuBtn && menu) {
  const isOpen = () => menuBtn.getAttribute('aria-expanded') === 'true';
  const setOpen = (open: boolean) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    root.classList.toggle('is-menu-open', open);
    menu.toggleAttribute('inert', !open);
    if (open) lenis?.stop();
    else lenis?.start();
  };
  menuBtn.addEventListener('click', () => setOpen(!isOpen()));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
  // the menu is only a thing below 1080px: close it if the window grows past that
  window.matchMedia('(min-width: 1081px)').addEventListener('change', (e) => {
    if (e.matches && isOpen()) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      setOpen(false);
      menuBtn.focus();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [menuBtn, ...$$<HTMLElement>('a[href]', menu)];
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey && (active === first || !active || !items.includes(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !active || !items.includes(active))) {
      e.preventDefault();
      first.focus();
    }
  });
}

/* ---------- Tabs (documents): WAI-ARIA tablist ---------- */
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

/* ---------- LED cross: 13x13 dot matrix (arms 5 dots wide), used in the hero and in the final CTA ---------- */
$$<SVGSVGElement>('[data-led]').forEach((svg) => {
  let dots = '';
  for (let y = 0; y < 13; y++) {
    for (let x = 0; x < 13; x++) {
      const on = (x >= 4 && x <= 8) || (y >= 4 && y <= 8);
      const d = (Math.hypot(x - 6, y - 6) * 0.12).toFixed(2);
      dots += `<circle cx="${x + 0.5}" cy="${y + 0.5}" r=".36"${on ? ' class="on"' : ''} style="--d:${d}s"/>`;
    }
  }
  svg.innerHTML = dots;
});
{
  // pause the blink while the sign is off screen or the tab is in the background
  const boxes = $$('[data-led-box]');
  const visible = new Set<Element>();
  const sync = () => boxes.forEach((b) => b.classList.toggle('is-off', document.hidden || !visible.has(b)));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    sync();
  });
  boxes.forEach((b) => io.observe(b));
  document.addEventListener('visibilitychange', sync);
}

/* ---------- Scroll-driven UI: progress bar and back-to-top ring (zero-dependency, rAF-throttled) ---------- */
const progress = $('[data-scroll-progress]');
const toTop = $('[data-to-top]');
const toTopRing = $<SVGCircleElement>('[data-to-top-ring]');
{
  let shown = false;
  let ringOffset = '';
  let rafId = 0;

  const updateScroll = () => {
    rafId = 0;
    const y = window.scrollY;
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

/* ---------- Nav: highlight the section being read ---------- */
{
  const links = $$<HTMLAnchorElement>('.nav__links a');
  const sections: (Element | null)[] = [...links.map((a) => document.getElementById(a.hash.slice(1))), $('#duvidas')];
  let currentId: string | null = null;
  const apply = () => links.forEach((a) => a.classList.toggle('is-active', a.hash === `#${currentId}`));
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) currentId = e.target.id;
        else if (currentId === e.target.id) currentId = null;
      }
      apply();
    },
    { rootMargin: '-40% 0px -55% 0px' },
  );
  sections.forEach((s) => s && io.observe(s));
}

/* ---------- Steps (04): the outlined numbers fill in once on screen ---------- */
{
  const steps = $$('[data-step]');
  if (steps.length) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }),
      { rootMargin: '0px 0px -20% 0px' },
    );
    steps.forEach((s) => io.observe(s));
  }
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
    // the Farmácia Popular badge also steps aside so it never covers a main button
    $('[data-fp-badge]')?.classList.toggle('is-away', away);
  });
  $$('.hero__ctas, .order__ctas, [data-cta], .footer').forEach((el) => io.observe(el));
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
  new IntersectionObserver(([entry]) => setDocked(entry.isIntersecting), { rootMargin: '-15% 0px -15% 0px', threshold: 0 }).observe(fpSection);
}

/* ---------- Farmácia Popular badge stays hidden while the hero is on screen ---------- */
{
  const hero = $('#inicio');
  if (hero && fpBadge) {
    new IntersectionObserver(([entry]) => fpBadge.classList.toggle('is-hero', entry.isIntersecting)).observe(hero);
  }
}

/* ---------- Anchors: Lenis scroll (when running) and accessible focus on the target ---------- */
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
  if (lenis) {
    e.preventDefault();
    history.pushState(null, '', href);
    // Lenis honours the html scroll-padding-top, which already clears the sticky nav
    lenis.scrollTo(target);
  }
  const hadTabIndex = target.hasAttribute('tabindex');
  if (!hadTabIndex) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  if (!hadTabIndex) {
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }
});

/* ---------- Lazy enhancement: Lenis + GSAP choreography on first interaction ---------- */
let enhanced = false;
const enhanceAC = new AbortController();
const loadEnhancements = () => {
  if (enhanced) return;
  enhanced = true;
  enhanceAC.abort();
  if (reduced) return;
  import('./motion')
    .then(({ initMotion }) => {
      lenis = initMotion();
      if (menuBtn?.getAttribute('aria-expanded') === 'true') lenis?.stop();
    })
    .catch(() => undefined);
};
for (const ev of ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'scroll'] as const) {
  window.addEventListener(ev, loadEnhancements, { passive: true, once: true, signal: enhanceAC.signal });
}
