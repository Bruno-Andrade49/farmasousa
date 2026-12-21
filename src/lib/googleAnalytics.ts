/**
 * Google Analytics 4 (propriedade da FarmaSousa, fluxo farmasousacab.com.br).
 * Só liga depois que a pessoa aceita os cookies (src/ui/consent.ts). A CSP do site não aceita script
 * inline, então o trecho que o Google manda colar no <head> vive aqui. Conta só nos endereços de
 * produção: localhost e as prévias da Vercel ficam de fora. Sem sinais do Google e sem personalização
 * de anúncios: só as métricas de visita.
 */
const GA_ID = 'G-142MT3S5WQ';
const HOSTS = ['farmasousacab.com.br', 'www.farmasousacab.com.br', 'farmasousa.vercel.app'];

type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; [k: `ga-disable-${string}`]: boolean };

let loaded = false;

/** liga o Analytics (uma vez por página) */
export function enableAnalytics() {
  if (!HOSTS.includes(location.hostname)) return;
  const w = window as unknown as GtagWindow;
  w[`ga-disable-${GA_ID}`] = false;
  if (loaded) {
    w.gtag?.('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  loaded = true;
  w.dataLayer = w.dataLayer || [];
  // o gtag.js espera o objeto arguments na fila, não um array
  w.gtag = function () {
    w.dataLayer!.push(arguments);
  };
  w.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  w.gtag('js', new Date());
  w.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

/** desliga o Analytics e apaga os cookies dele (quem aceitou e depois recusou pelo rodapé) */
export function disableAnalytics() {
  const w = window as unknown as GtagWindow;
  w[`ga-disable-${GA_ID}`] = true;
  w.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  const host = location.hostname.replace(/^www\./, '');
  document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((name) => name === '_ga' || name.startsWith('_ga_'))
    .forEach((name) => {
      for (const domain of ['', `; domain=${host}`, `; domain=.${host}`]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    });
}
