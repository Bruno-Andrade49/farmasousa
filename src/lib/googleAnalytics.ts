/**
 * Google Analytics 4 (propriedade da FarmaSousa, fluxo farmasousacab.com.br).
 * A CSP do site não aceita script inline, então o trecho que o Google manda colar no <head> vive aqui:
 * a fila dataLayer começa já, e o gtag.js só baixa depois do load, para não pesar no carregamento.
 * Conta só nos endereços de produção: localhost e as prévias da Vercel ficam de fora.
 * Sem sinais do Google e sem personalização de anúncios: só as métricas de visita.
 */
const GA_ID = 'G-142MT3S5WQ';
const HOSTS = ['farmasousacab.com.br', 'www.farmasousacab.com.br', 'farmasousa.vercel.app'];

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

export function initGoogleAnalytics() {
  if (!HOSTS.includes(location.hostname)) return;
  const w = window as GtagWindow;
  w.dataLayer = w.dataLayer || [];
  // o gtag.js espera o objeto arguments na fila, não um array
  w.gtag = function () {
    w.dataLayer!.push(arguments);
  };
  w.gtag('js', new Date());
  w.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });

  const load = () => {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
  };
  if (document.readyState === 'complete') window.setTimeout(load, 0);
  else window.addEventListener('load', () => window.setTimeout(load, 0), { once: true });
}
