import { initConsent } from './ui/consent';

/** Página de Política de Privacidade e Cookies: só o ano do rodapé e o aviso de cookies (sem abertura, sem 3D). */
document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));
initConsent(Promise.resolve());
