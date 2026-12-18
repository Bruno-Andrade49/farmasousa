import { animate, press } from 'motion';
import { BUSINESS, waLink } from '../data';
import { $, $$, EASE, finePointer, reducedMotion } from '../lib/dom';

/** Links reais vêm de data.ts (uma fonte só). */
export function initLinks() {
  $$<HTMLAnchorElement>('[data-wa]').forEach((a) => (a.href = waLink(a.dataset.waMsg)));
  $$<HTMLAnchorElement>('[data-maps]').forEach((a) => (a.href = BUSINESS.maps));
  $$<HTMLAnchorElement>('[data-ig]').forEach((a) => (a.href = BUSINESS.instagram));
  $$<HTMLAnchorElement>('[data-fb]').forEach((a) => (a.href = BUSINESS.facebook));
  $$('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));
}

/** Controle segmentado em cápsula (abas de documentos), com teclado. */
export function initTabs() {
  $$('[data-tabs]').forEach((wrap) => {
    const tabs = $$<HTMLButtonElement>('[role="tab"]', wrap);
    const ind = $('[data-seg-ind]', wrap);
    const place = () => {
      const on = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
      if (!on || !ind) return;
      ind.style.width = `${on.offsetWidth}px`;
      ind.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    const select = (tab: HTMLButtonElement, focus = false) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls')!);
        if (panel) panel.hidden = !on;
        if (on && panel && !reducedMotion()) {
          animate(panel, { opacity: [0, 1], transform: ['translateY(6px)', 'translateY(0)'] }, { duration: 0.32, ease: EASE.out });
        }
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      place();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (e.key === 'Home') select(tabs[0], true);
        else if (e.key === 'End') select(tabs[tabs.length - 1], true);
        else if (d) select(tabs[(i + d + tabs.length) % tabs.length], true);
      });
    });
    new ResizeObserver(place).observe(wrap);
    document.fonts?.ready.then(place);
    place();
  });
}

/** Acordeão com altura animada; o conteúdo continua em <details> (funciona sem JS). */
export function initFaq() {
  $$<HTMLDetailsElement>('[data-faq] details').forEach((d) => {
    const summary = $('summary', d)!;
    const body = $('.qa__a', d)!;
    let busy = false;
    summary.addEventListener('click', (e) => {
      if (reducedMotion()) return;
      e.preventDefault();
      if (busy) return;
      busy = true;
      if (d.open) {
        animate(body, { height: [`${body.offsetHeight}px`, '0px'], opacity: [1, 0] }, { duration: 0.28, ease: EASE.out }).then(() => {
          d.open = false;
          body.style.height = '';
          body.style.opacity = '';
          busy = false;
        });
      } else {
        d.open = true;
        const h = body.scrollHeight;
        animate(body, { height: ['0px', `${h}px`], opacity: [0, 1] }, { duration: 0.42, ease: EASE.out }).then(() => {
          body.style.height = '';
          busy = false;
        });
      }
    });
  });
}

/** Galeria da loja: arrastar com o mouse, setas, teclado; no toque é o scroll nativo com snap. */
export function initGallery() {
  const g = $('[data-gallery]');
  if (!g) return;
  const prev = $<HTMLButtonElement>('[data-prev]');
  const next = $<HTMLButtonElement>('[data-next]');
  const step = () => ($('.shot', g)?.getBoundingClientRect().width ?? 400) + 14;
  const sync = () => {
    const max = g.scrollWidth - g.clientWidth - 2;
    if (prev) prev.disabled = g.scrollLeft <= 2;
    if (next) next.disabled = g.scrollLeft >= max;
  };
  prev?.addEventListener('click', () => g.scrollBy({ left: -step(), behavior: 'smooth' }));
  next?.addEventListener('click', () => g.scrollBy({ left: step(), behavior: 'smooth' }));
  g.addEventListener('scroll', sync, { passive: true });
  g.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') g.scrollBy({ left: step(), behavior: 'smooth' });
    if (e.key === 'ArrowLeft') g.scrollBy({ left: -step(), behavior: 'smooth' });
  });
  sync();

  let down = false;
  let moved = false;
  let x0 = 0;
  let s0 = 0;
  g.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    down = true;
    moved = false;
    x0 = e.clientX;
    s0 = g.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) > 4) {
      moved = true;
      g.classList.add('is-drag');
    }
    if (moved) g.scrollLeft = s0 - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    if (moved) {
      g.classList.remove('is-drag');
      // deixa o snap assentar no card mais próximo
      const i = Math.round(g.scrollLeft / step());
      g.scrollTo({ left: i * step(), behavior: 'smooth' });
    }
  });
}

/** Faixa de laboratórios: repete os itens o bastante para nunca faltar logo em qualquer tela. */
export function initMarquee() {
  $$('[data-marquee]').forEach((m) => {
    const track = $<HTMLElement>('.marquee__track', m);
    const baseGroup = $<HTMLElement>('.marquee__group', m);
    if (!track || !baseGroup) return;

    $$('img', baseGroup).forEach((img) => img.removeAttribute('loading'));
    const baseItems = Array.from(baseGroup.children).map((li) => li.cloneNode(true) as HTMLElement);
    const BASE_DURATION_S = 36;

    const build = () => {
      track.innerHTML = '';
      const half = document.createElement('ul');
      half.className = 'marquee__group';
      baseItems.forEach((li) => half.appendChild(li.cloneNode(true)));
      track.appendChild(half);

      const singleWidth = Math.max(half.getBoundingClientRect().width, 600);
      const viewportWidth = Math.max(m.clientWidth || window.innerWidth, 1280);
      // Cada metade sempre ultrapassa a largura da tela com folga, garantindo loop infinito sem vazios
      const repeatsPerHalf = Math.max(2, Math.ceil((viewportWidth + 480) / singleWidth));

      for (let r = 1; r < repeatsPerHalf; r++) {
        baseItems.forEach((li) => {
          const cloneLi = li.cloneNode(true) as HTMLElement;
          cloneLi.setAttribute('aria-hidden', 'true');
          $$('img', cloneLi).forEach((img) => img.setAttribute('alt', ''));
          half.appendChild(cloneLi);
        });
      }

      const secondHalf = half.cloneNode(true) as HTMLElement;
      secondHalf.setAttribute('aria-hidden', 'true');
      $$('img', secondHalf).forEach((img) => img.setAttribute('alt', ''));
      track.appendChild(secondHalf);

      track.style.animationDuration = `${BASE_DURATION_S * repeatsPerHalf}s`;
    };

    build();

    let lastWidth = m.clientWidth;
    new ResizeObserver(() => {
      const w = m.clientWidth;
      if (Math.abs(w - lastWidth) > 80) {
        lastWidth = w;
        build();
      }
    }).observe(m);
  });
}

/** Botão do WhatsApp fixo no celular: aparece depois do hero, some sobre o CTA final. */
export function initFab() {
  const fab = $('[data-fab]');
  const hero = $('[data-hero]');
  const final = $('[data-final]');
  if (!fab || !hero) return;
  let heroVisible = true;
  let finalVisible = false;
  const sync = () => fab.classList.toggle('is-on', !heroVisible && !finalVisible);
  new IntersectionObserver(([e]) => {
    heroVisible = e.isIntersecting;
    sync();
  }, { rootMargin: '0px 0px -40% 0px' }).observe(hero);
  if (final)
    new IntersectionObserver(([e]) => {
      finalVisible = e.isIntersecting;
      sync();
    }).observe(final);
}

/** CTA magnético (só mouse): segue o ponteiro com mola e volta ao soltar. */
export function initMagnetic() {
  if (!finePointer() || reducedMotion()) return;
  $$('[data-magnetic]').forEach((el) => {
    const spring = { type: 'spring' as const, stiffness: 220, damping: 18, mass: 0.6 };
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * 0.22;
      const y = (e.clientY - (r.top + r.height / 2)) * 0.32;
      animate(el, { x, y }, spring);
    });
    el.addEventListener('pointerleave', () => animate(el, { x: 0, y: 0 }, spring));
    press(el, () => {
      animate(el, { scale: 0.97 }, { duration: 0.14, ease: EASE.out });
      return () => animate(el, { scale: 1 }, { duration: 0.2, ease: EASE.out });
    });
  });
}
