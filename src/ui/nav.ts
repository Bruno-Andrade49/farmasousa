import { $, $$ } from '../lib/dom';
import { lockScroll } from '../lib/scroll';

/** Barra flutuante sempre visível; marca a seção atual; menu em folha no celular. */
export function initNav() {
  const nav = $('[data-nav]');
  if (!nav) return;

  // A barra de cima fica no fluxo da página e o header flutua logo abaixo dela:
  // enquanto ela sai da tela, o header sobe junto, até parar a 10px do topo.
  const util = $('[data-util]');
  if (util) {
    let last = -1;
    const follow = () => {
      const y = Math.round(Math.min(window.scrollY, util.offsetHeight));
      if (y === last) return;
      last = y;
      nav.style.transform = y ? `translateY(${-y}px)` : '';
    };
    follow();
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', follow, { passive: true });
  }

  // seção ativa
  const links = $$<HTMLAnchorElement>('.nav__links a');
  const byId = new Map(links.map((a) => [a.getAttribute('href')!.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.remove('is-active'));
        byId.get(e.target.id)?.classList.add('is-active');
      });
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  byId.forEach((_, id) => {
    const s = document.getElementById(id);
    if (s) io.observe(s);
  });

  // menu em folha
  const btn = $<HTMLButtonElement>('[data-menu-open]');
  const sheet = $('[data-menu]');
  if (!btn || !sheet) return;
  const root = document.documentElement;
  const setOpen = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    sheet.classList.toggle('is-open', open);
    sheet.toggleAttribute('inert', !open);
    root.style.overflow = open ? 'hidden' : '';
    lockScroll(open);
    if (open) $<HTMLAnchorElement>('a', sheet)?.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
  $$('[data-menu-close], [data-menu-link]', sheet).forEach((el) => el.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet.classList.contains('is-open')) {
      setOpen(false);
      btn.focus();
    }
  });
  window.matchMedia('(min-width: 1100px)').addEventListener('change', (m) => m.matches && setOpen(false));
}
