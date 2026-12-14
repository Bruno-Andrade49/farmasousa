import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, reducedMotion } from '../lib/dom';

/**
 * Progresso da leitura: barra fina no topo da tela e botão de voltar ao topo
 * com um anel que enche junto com a página. O botão aparece depois do hero.
 */
export function initProgress() {
  const bar = document.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('span');
  bar.append(fill);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'totop';
  btn.setAttribute('aria-label', 'Voltar ao topo');
  btn.innerHTML =
    '<svg class="totop__ring" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" pathLength="100" /><circle class="totop__val" cx="26" cy="26" r="24" pathLength="100" /></svg>' +
    '<svg class="totop__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5.5M5.5 12 12 5.5l6.5 6.5" /></svg>';
  const val = btn.querySelector<SVGCircleElement>('.totop__val')!;
  document.body.append(bar, btn);

  let shown = false;
  const set = (p: number) => {
    fill.style.transform = `scaleX(${p})`;
    val.style.strokeDashoffset = String(100 - p * 100);
    const on = window.scrollY > window.innerHeight * 0.9;
    if (on !== shown) {
      shown = on;
      btn.classList.toggle('is-on', on);
    }
  };
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (st) => set(st.progress),
    onRefresh: (st) => set(st.progress),
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    // quem usa teclado continua no começo da página, não perdido no rodapé
    $<HTMLElement>('.nav__logo')?.focus({ preventScroll: true });
  });
}
