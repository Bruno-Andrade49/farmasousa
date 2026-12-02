import { BUSINESS, DAY_NAMES, fmtRange, openStatus, waLink } from './data';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/** Set by the FAB block below; the scroll handler calls it when the hero text fades away. */
let syncFab: () => void = () => {};
let heroGone = false;

/* ---------- Links (also hard-coded in the HTML; this keeps a single source of truth) ---------- */
$$<HTMLAnchorElement>('[data-wa]').forEach((a) => (a.href = waLink(a.dataset.waMsgAttr)));
$$<HTMLAnchorElement>('[data-maps]').forEach((a) => (a.href = BUSINESS.maps));
$$<HTMLAnchorElement>('[data-ig]').forEach((a) => (a.href = BUSINESS.instagram));
$$<HTMLAnchorElement>('[data-fb]').forEach((a) => (a.href = BUSINESS.facebook));
$$('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

/* ---------- Open / closed status (Cabaceiras time) drives the labels, the hours list, the week and the facade ---------- */
const hoursList = $('[data-hours]');
const hoursToday = $('[data-hours-today]');
const where = $('[data-where]');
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
    // the facade follows the real status: open = day, closed = night
    where?.classList.toggle('night', !st.open);
    $$('[data-sign]').forEach((el) => (el.textContent = st.open ? 'ABERTO' : 'FECHADO'));
  }
  if (st.day !== lastDay) {
    lastDay = st.day;
    const week = $$('[data-week] span');
    week.forEach((d, i) => d.classList.toggle('today', i === (st.day === 0 ? 6 : st.day - 1)));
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
    if (hoursToday) hoursToday.innerHTML = `<small>Hoje</small><b>${DAY_NAMES[st.day]}</b><span>${fmtRange(st.day)}</span>`;
  }
}
renderStatus();
setInterval(renderStatus, 60_000);

/* ---------- Mobile menu: a sheet that drops from the top; scroll locked, focus trapped ---------- */
const root = document.documentElement;
const nav = $('[data-nav]');
const menuBtn = $<HTMLButtonElement>('[data-menu-toggle]');
const menu = $('[data-menu]');
const scrim = $('[data-scrim]');
if (nav && menuBtn && menu) {
  const isOpen = () => menuBtn.getAttribute('aria-expanded') === 'true';
  const setOpen = (open: boolean) => {
    if (open) root.style.setProperty('--drawer-top', `${Math.round(nav.getBoundingClientRect().bottom)}px`);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    root.classList.toggle('is-menu-open', open);
    menu.toggleAttribute('inert', !open);
  };
  menuBtn.addEventListener('click', () => setOpen(!isOpen()));
  scrim?.addEventListener('click', () => setOpen(false));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setOpen(false)));
  // the drawer only exists below 960px: close it if the window grows past that
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => {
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
  // equal-width tabs keep the indicator size fixed, so only its transform ever animates
  const measure = () => {
    buttons.forEach((b) => (b.style.minWidth = ''));
    if (!window.matchMedia('(min-width: 768px)').matches) return; // phones: 2x2 grid, columns size the tabs
    const w = Math.max(...buttons.map((b) => b.offsetWidth));
    buttons.forEach((b) => (b.style.minWidth = `${w}px`));
  };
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
    if (tabList.scrollWidth > tabList.clientWidth) {
      tabList.scrollTo({ left: btn.offsetLeft - (tabList.clientWidth - btn.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    }
    if (viaKeyboard) btn.focus();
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
  const replace = () => {
    measure();
    place(current());
  };
  new ResizeObserver(replace).observe(tabList);
  document.fonts.ready.then(replace);
}

/* ---------- Farmácia Popular pills: on phones a tap hops the pill and opens its full examples ---------- */
{
  const cells = $$('[data-pill]');
  const setCell = (cell: HTMLElement, open: boolean) => {
    cell.classList.toggle('is-open', open);
    $('.pill__tap', cell)?.setAttribute('aria-expanded', String(open));
  };
  cells.forEach((cell) => {
    const tap = $<HTMLButtonElement>('.pill__tap', cell);
    const pill = $('.pill', cell);
    if (!tap || !pill) return;
    tap.addEventListener('click', () => {
      const open = tap.getAttribute('aria-expanded') !== 'true';
      cells.forEach((c) => c !== cell && setCell(c, false));
      setCell(cell, open);
      if (!reduced) {
        pill.classList.remove('is-hop');
        void pill.offsetWidth;
        pill.classList.add('is-hop');
      }
    });
    pill.addEventListener('animationend', () => pill.classList.remove('is-hop'));
  });
}

/* ---------- Section headings: words rise out of a mask, like the hero H1 (once, when they enter the screen) ---------- */
if (!reduced) {
  const heads = $$('[data-split]');
  let n = 0;
  const walk = (node: Node) => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of (ch.textContent ?? '').split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(' ');
            continue;
          }
          const w = document.createElement('span');
          w.className = 'w';
          w.setAttribute('aria-hidden', 'true');
          const inner = document.createElement('span');
          inner.style.setProperty('--i', String(n++));
          inner.textContent = part;
          w.append(inner);
          frag.append(w);
        }
        ch.replaceWith(frag);
      } else if (ch.nodeType === Node.ELEMENT_NODE) walk(ch);
    }
  };
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }),
    { rootMargin: '0px 0px -10% 0px' },
  );
  heads.forEach((h) => {
    h.setAttribute('aria-label', (h.textContent ?? '').replace(/\s+/g, ' ').trim());
    n = 0;
    walk(h);
    h.classList.add('is-split');
    io.observe(h);
  });
}

/* ---------- Dúvidas: accordion below 1080px (animated rows 0fr -> 1fr), plain open grid above ---------- */
{
  const faq = $('[data-faq]');
  if (faq) {
    const items = $$<HTMLDetailsElement>('details.qa', faq);
    const wide = window.matchMedia('(min-width: 1080px)');
    const timers = new WeakMap<HTMLDetailsElement, number>();
    const openItem = (d: HTMLDetailsElement) => {
      window.clearTimeout(timers.get(d));
      d.open = true;
      void d.offsetHeight;
      if (reduced) d.classList.add('is-open');
      else requestAnimationFrame(() => d.classList.add('is-open'));
    };
    const closeItem = (d: HTMLDetailsElement) => {
      d.classList.remove('is-open');
      timers.set(
        d,
        window.setTimeout(() => (d.open = false), reduced ? 0 : 300),
      );
    };
    const apply = () => {
      faq.classList.toggle('is-acc', !wide.matches);
      items.forEach((d, i) => {
        window.clearTimeout(timers.get(d));
        const sum = $<HTMLElement>('summary', d);
        if (sum) sum.tabIndex = wide.matches ? -1 : 0;
        const on = wide.matches || i === 0;
        d.open = on;
        d.classList.toggle('is-open', on);
      });
    };
    items.forEach((d) =>
      $('summary', d)?.addEventListener('click', (e) => {
        e.preventDefault();
        if (wide.matches) return;
        if (d.classList.contains('is-open')) closeItem(d);
        else openItem(d);
      }),
    );
    apply();
    wide.addEventListener('change', apply);
  }
}

/* ---------- Como pedir: from 1080px the scrolled step drives the phone (state, so scrolling back rewinds) ---------- */
{
  const order = $('[data-order]');
  if (order) {
    const steps = $$('[data-step]', order);
    const msgs = $$('[data-msg]', order);
    const setStep = (n: number) => {
      order.dataset.stage = String(n);
      steps.forEach((s, i) => s.classList.toggle('is-active', i === n - 1));
      msgs.forEach((m) => m.classList.toggle('is-on', Number(m.dataset.from) <= n));
    };
    setStep(1);
    // the active step is the last one whose top has passed the middle of the screen (so fast scrolling never skips one)
    const wide = window.matchMedia('(min-width: 1080px)');
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!wide.matches) return;
      const mid = window.innerHeight * 0.5;
      let n = 1;
      steps.forEach((s, i) => {
        if (s.getBoundingClientRect().top <= mid) n = i + 1;
      });
      setStep(n);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // only listen while the block is on screen and wide enough
    let visible = false;
    const sync = () => {
      const on = visible && wide.matches;
      if (on === listening) return;
      listening = on;
      if (on) {
        window.addEventListener('scroll', queue, { passive: true });
        window.addEventListener('resize', queue, { passive: true });
        queue();
      } else {
        window.removeEventListener('scroll', queue);
        window.removeEventListener('resize', queue);
      }
    };
    let listening = false;
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    }).observe(order);
    wide.addEventListener('change', sync);
  }
}

/* ---------- LED crosses: 13x13 SVG fallback (hero, CTA) and the 7x7 sign on the facade ---------- */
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
const facadeLed = $('[data-facade-led]');
if (facadeLed) {
  let dots = '';
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      const on = (x >= 2 && x <= 4) || (y >= 2 && y <= 4);
      dots += `<circle class="led-dot${on ? ' on' : ''}" style="--d:${(Math.hypot(x - 3, y - 3) * 0.15).toFixed(2)}s" cx="${58 + x * 7 + 3.5}" cy="${172 + y * 7 + 3.5}" r="2.6"/>`;
    }
  }
  facadeLed.innerHTML = dots;
}
{
  // pause the blinking while a sign is off screen or the tab is in the background
  const boxes = $$('.ledcard');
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
const heroEl = $('[data-hero]');
const toTop = $('[data-to-top]');
const toTopRing = $<SVGCircleElement>('[data-to-top-ring]');
{
  let shown = false;
  let ringOffset = '';
  let rafId = 0;

  const updateScroll = () => {
    rafId = 0;
    const y = window.scrollY;
    if (heroEl) {
      // the hero text fades out in the first half of the hero scroll: from then on the hero button no longer counts
      const r = heroEl.getBoundingClientRect();
      const p = (-r.top) / Math.max(1, r.height - window.innerHeight);
      const gone = !reduced && (p > 0.5 || r.bottom <= 0);
      if (gone !== heroGone) {
        heroGone = gone;
        syncFab();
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

/* ---------- Nav: highlight the section being read ---------- */
{
  const links = $$<HTMLAnchorElement>('.nav__links a, .drawer__list a');
  const ids = ['servicos', 'farmacia-popular', 'a-loja', 'como-pedir', 'horario', 'duvidas'];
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
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

/* ---------- One-shot triggers: the delivery bike and the facade drawing start when they enter the viewport ---------- */
{
  const roads = $$('[data-road]');
  const scene = $('.scene', where ?? document);
  if (scene && !reduced) scene.classList.add('draw-ready');
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add(e.target.matches('.scene') ? 'is-drawn' : 'is-in');
        io.unobserve(e.target);
      }),
    { threshold: 0.35 },
  );
  roads.forEach((r) => io.observe(r));
  if (scene) io.observe(scene);
}

/* ---------- A loja: filters, arrows and mouse drag over a native scroll-snap carousel ---------- */
{
  const gallery = $<HTMLElement>('[data-gallery]');
  const track = $('[data-track]');
  const prev = $<HTMLButtonElement>('[data-prev]');
  const next = $<HTMLButtonElement>('[data-next]');
  if (gallery && track && prev && next) {
    const shots = $$<HTMLElement>('.shot', track);
    const updateArrows = () => {
      prev.disabled = gallery.scrollLeft <= 2;
      next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2;
    };
    // the photo inside each card drifts up to 6% sideways with the card's place in the carousel (rAF, transform only)
    let pxRaf = 0;
    const shotImgs = shots.map((s) => ({ s, img: $<HTMLElement>('img', s) })).filter((x) => x.img);
    const parallax = () => {
      pxRaf = 0;
      const g = gallery.getBoundingClientRect();
      const gc = g.left + g.width / 2;
      for (const { s, img } of shotImgs) {
        if (!img || s.hidden) continue;
        const r = s.getBoundingClientRect();
        const p = Math.max(-1, Math.min(1, (r.left + r.width / 2 - gc) / (g.width / 2 + r.width / 2)));
        img.style.transform = `translate3d(${(p * 6).toFixed(2)}%,0,0)`;
      }
    };
    const queueParallax = () => {
      if (!reduced && !pxRaf) pxRaf = requestAnimationFrame(parallax);
    };
    gallery.addEventListener('scroll', queueParallax, { passive: true });
    window.addEventListener('resize', queueParallax, { passive: true });
    queueParallax();
    gallery.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows, { passive: true });
    new ResizeObserver(updateArrows).observe(track);
    const stepBy = () => (shots.find((s) => !s.hidden)?.offsetWidth ?? 320) + 16;
    prev.addEventListener('click', () => gallery.scrollBy({ left: -stepBy(), behavior: reduced ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => gallery.scrollBy({ left: stepBy(), behavior: reduced ? 'auto' : 'smooth' }));

    const timers = new Map<HTMLElement, number>();
    const applyFilter = (f: string) => {
      shots.forEach((s) => {
        const cat = s.dataset.cat;
        const show = f === 'all' || cat === f || cat === 'rate';
        window.clearTimeout(timers.get(s));
        if (show && s.hidden) {
          s.hidden = false;
          s.classList.add('is-out');
          void s.offsetWidth;
          s.classList.remove('is-out');
        } else if (show) {
          s.classList.remove('is-out');
        } else if (!s.hidden) {
          s.classList.add('is-out');
          timers.set(
            s,
            window.setTimeout(
              () => {
                s.hidden = true;
                updateArrows();
              },
              reduced ? 0 : 220,
            ),
          );
        }
      });
      gallery.scrollTo({ left: 0 });
      window.setTimeout(
        () => {
          updateArrows();
          queueParallax();
        },
        reduced ? 0 : 240,
      );
    };
    const filters = $$<HTMLButtonElement>('[data-filter]');
    filters.forEach((b) =>
      b.addEventListener('click', () => {
        filters.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
        applyFilter(b.dataset.filter ?? 'all');
      }),
    );

    // mouse drag (touch and trackpads already scroll natively)
    let startX = 0;
    let startLeft = 0;
    let dragging = false;
    let moved = false;
    gallery.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startLeft = gallery.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) {
        moved = true;
        gallery.classList.add('is-drag');
      }
      if (moved) gallery.scrollLeft = startLeft - dx;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      gallery.classList.remove('is-drag');
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    gallery.addEventListener(
      'click',
      (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
        }
      },
      true,
    );
    updateArrows();
  }
}

/* ---------- FAB: step aside where a big WhatsApp button is already on screen ---------- */
const fab = $('.fab');
const fpBadge = $<HTMLAnchorElement>('[data-fp-badge]');
if (fab) {
  const onScreen = new Set<Element>();
  syncFab = () => {
    let away = false;
    onScreen.forEach((el) => {
      if (!(heroGone && el.matches('.cta-pill'))) away = true;
    });
    fab.classList.toggle('is-away', away);
    toTop?.classList.toggle('is-low', away);
    // the Farmácia Popular badge also steps aside so it never covers a main button
    fpBadge?.classList.toggle('is-away', away);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target)));
    syncFab();
  });
  $$('.cta-pill, .act--main, .order__ctas, .fp .btn--light, [data-cta], .footer').forEach((el) => io.observe(el));
}

/* ---------- Floating Farmácia Popular badge: hidden over the hero, docks at #farmacia-popular ---------- */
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
{
  const hero = $('#inicio');
  if (hero && fpBadge) {
    new IntersectionObserver(([entry]) => fpBadge.classList.toggle('is-hero', entry.isIntersecting)).observe(hero);
  }
}

/* ---------- Nav: dark pill while the hero is on screen ---------- */
if (nav && heroEl) {
  new IntersectionObserver(([entry]) => nav.classList.toggle('is-dark', entry.isIntersecting), { rootMargin: '-88px 0px 0px 0px' }).observe(heroEl);
}

/* ---------- Anchors: native smooth scroll (CSS) plus accessible focus on the target ---------- */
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

/* ---------- Hero 3D: the FS+ mark from capsules, only with a real GPU and after the first paint ---------- */
const idle = (cb: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(cb, { timeout: 2500 }) : globalThis.setTimeout(cb, 400));

/** Asks a Web Worker (OffscreenCanvas) whether WebGL is backed by a real GPU; software renderers count as "no GPU". */
function detectGpu(): Promise<boolean> {
  return new Promise((resolve) => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData || !('Worker' in window) || typeof OffscreenCanvas === 'undefined') return resolve(false);
    let done = false;
    const worker = new Worker(new URL('./scene/gpuProbe.worker.ts', import.meta.url), { type: 'module' });
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      worker.terminate();
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(false), 2000);
    worker.onmessage = (e) => finish(e.data === true);
    worker.onerror = () => finish(false);
    worker.postMessage(null);
  });
}

type HeroApi = { setScroll: (v: number) => void };
let heroApi: HeroApi | null = null;
let motionMod: typeof import('./motion') | null = null;
/** Hooks the hero scroll (ScrollTrigger scrub) to the 3D scene once both modules are loaded. */
const wireHeroScroll = () => {
  if (heroApi && motionMod && !reduced) motionMod.bindHeroScroll(heroApi.setScroll);
};

const canvas = $<HTMLCanvasElement>('[data-pills]');
if (canvas && heroEl && !reduced) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      idle(async () => {
        if (!(await detectGpu())) return; // keeps the poster image
        try {
          const { mountPillLogo } = await import('./scene/pillLogo');
          heroApi = await mountPillLogo(canvas, { anchor: $<HTMLElement>('.hero__poster'), onFirstFrame: () => heroEl.classList.add('is-3d') });
          wireHeroScroll();
        } catch {
          // WebGL unavailable: the poster image stays
        }
      }),
    ),
  );
}

/* ---------- Lazy enhancement: GSAP choreography on first interaction ---------- */
let enhanced = false;
const enhanceAC = new AbortController();
const loadEnhancements = () => {
  if (enhanced) return;
  enhanced = true;
  enhanceAC.abort();
  import('./motion')
    .then((mod) => {
      mod.initMotion();
      motionMod = mod;
      wireHeroScroll();
    })
    .catch(() => undefined);
};
for (const ev of ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'scroll'] as const) {
  window.addEventListener(ev, loadEnhancements, { passive: true, once: true, signal: enhanceAC.signal });
}
