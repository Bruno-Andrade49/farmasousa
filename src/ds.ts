import { initStatus } from './ui/status';
import { initFaq, initTabs } from './ui/widgets';
import { $$ } from './lib/dom';

initStatus();
initTabs();
initFaq();
document.documentElement.classList.add('is-ready');

// demonstração das curvas: cada clique alterna a bolinha de um lado para o outro
$$<HTMLButtonElement>('[data-curves] button').forEach((b) => b.addEventListener('click', () => b.classList.toggle('is-on')));
