import { disableAnalytics, enableAnalytics } from '../lib/googleAnalytics';

/**
 * Aviso de cookies (LGPD). Separa os essenciais (o site guarda só a escolha e se a abertura já tocou)
 * dos de medição (Google Analytics), que só ligam depois de "Aceitar"; "Recusar" não liga nada.
 * Não há cookie de publicidade no site, então o aviso não fala em publicidade.
 * A escolha fica no aparelho por um ano. O link "Cookies" do rodapé ([data-consent-open]) abre o
 * aviso de novo para mudar de ideia. Aparece depois da abertura, para não disputar a entrada.
 */
const KEY = 'fs-consent';
const YEAR = 365 * 24 * 60 * 60 * 1000;

type Choice = 'granted' | 'denied';

function saved(): Choice | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null') as { c: Choice; t: number } | null;
    if (v && (v.c === 'granted' || v.c === 'denied') && Date.now() - v.t < YEAR) return v.c;
  } catch {
    /* sem localStorage ou valor estragado: pergunta de novo */
  }
  return null;
}

function save(c: Choice) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ c, t: Date.now() }));
  } catch {
    /* sem localStorage: vale só nesta página */
  }
}

export function initConsent(introDone: Promise<unknown>) {
  let box: HTMLElement | null = null;

  const close = () => {
    if (!box) return;
    const el = box;
    box = null;
    el.classList.remove('is-on');
    window.setTimeout(() => el.remove(), 260);
  };

  const choose = (c: Choice) => {
    save(c);
    if (c === 'granted') enableAnalytics();
    else disableAnalytics();
    close();
  };

  const open = () => {
    if (box) return;
    box = document.createElement('div');
    box.className = 'consent';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Aviso de cookies');
    box.innerHTML = `
      <p class="consent__text">Usamos cookies essenciais para o site funcionar e, se você permitir, cookies de medição para melhorar o site. Você pode mudar isso em “Cookies”, no rodapé. <a href="/privacidade">Saiba mais</a></p>
      <div class="consent__actions">
        <button type="button" class="consent__btn consent__btn--ghost" data-c="denied">Recusar</button>
        <button type="button" class="consent__btn" data-c="granted">Aceitar</button>
      </div>`;
    box.querySelectorAll<HTMLButtonElement>('[data-c]').forEach((b) => b.addEventListener('click', () => choose(b.dataset.c as Choice)));
    document.body.appendChild(box);
    // dois quadros: o navegador pinta o estado inicial antes da entrada
    requestAnimationFrame(() => requestAnimationFrame(() => box?.classList.add('is-on')));
  };

  document.querySelectorAll('[data-consent-open]').forEach((b) => b.addEventListener('click', open));

  const c = saved();
  if (c === 'granted') {
    // quem já aceitou: liga depois do load, para não pesar no carregamento
    if (document.readyState === 'complete') enableAnalytics();
    else window.addEventListener('load', () => enableAnalytics(), { once: true });
    return;
  }
  if (c === 'denied') return;
  introDone.then(() => window.setTimeout(open, 900));
}
