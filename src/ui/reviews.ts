import { $ } from '../lib/dom';

interface Review {
  author: string;
  authorUrl: string;
  photo: string;
  rating: number;
  when: string;
  text: string;
  url: string;
}
interface ReviewData {
  rating: number;
  total: number;
  url: string;
  reviews: Review[];
}

const POLICY = 'https://support.google.com/contributionpolicy/answer/7422880?hl=pt-BR';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};
const isHttps = (url: string) => url.startsWith('https://');
const link = (url: string, text: string, className = '') => {
  const a = make('a', className, text);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
};
const stars = (rating: number) => {
  const n = Math.max(0, Math.min(5, Math.round(rating)));
  const el = make('span', 'stars');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${rating.toLocaleString('pt-BR')} de 5 estrelas`);
  el.append('★'.repeat(n));
  if (n < 5) el.append(make('span', 'stars__off', '★'.repeat(5 - n)));
  return el;
};

function card(r: Review) {
  const li = make('li', 'rev');
  const who = make('div', 'rev__who');
  if (isHttps(r.photo)) {
    const img = make('img', 'rev__photo');
    img.width = img.height = 40;
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => img.remove());
    img.src = r.photo;
    who.append(img);
  }
  const id = make('div');
  id.append(isHttps(r.authorUrl) ? link(r.authorUrl, r.author, 'rev__name') : make('span', 'rev__name', r.author));
  id.append(make('span', 'rev__when', r.when));
  who.append(id);
  li.append(who, stars(r.rating));
  if (r.text) li.append(make('p', 'rev__text', r.text));
  if (isHttps(r.url)) {
    const a = link(r.url, 'Ver avaliação', 'rev__link');
    a.setAttribute('aria-label', `Ver a avaliação de ${r.author} no Google Maps`);
    li.append(a);
  }
  return li;
}

/**
 * Avaliações do Google ao vivo. Busca só quando a pessoa chega perto da seção (cada busca conta na cota do Google).
 * Sem resposta, fica o cartão do HTML: ele não traz número nenhum, para nunca mostrar nota velha.
 */
export function initReviews(onResize: () => void) {
  const box = $('[data-reviews]');
  if (!box) return;
  const load = async () => {
    try {
      const res = await fetch('/api/reviews');
      if (!res.ok) return;
      const data = (await res.json()) as ReviewData;
      if (!(data.rating > 0) || !(data.total > 0)) return;

      $('[data-reviews-rating]', box)!.textContent = data.rating.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      $('[data-reviews-stars]', box)!.replaceChildren(stars(data.rating));
      $('[data-reviews-total]', box)!.textContent = `${data.total.toLocaleString('pt-BR')} ${data.total === 1 ? 'avaliação' : 'avaliações'} no `;
      $('[data-reviews-score]', box)!.hidden = false;
      $('[data-reviews-intro]', box)!.hidden = true;
      if (isHttps(data.url)) $<HTMLAnchorElement>('[data-reviews-all]', box)!.href = data.url;

      if (data.reviews.length) {
        $('[data-reviews-list]', box)!.replaceChildren(...data.reviews.map(card));
        const note = $('[data-reviews-note]', box)!;
        note.replaceChildren(
          'Até 5 avaliações, na ordem de relevância definida pelo Google. O Google não verifica as avaliações, mas procura e remove conteúdo falso quando identifica. ',
          link(POLICY, 'Saiba mais'),
        );
        $('[data-reviews-more]', box)!.hidden = false;
      }
      onResize(); // a seção cresceu: os gatilhos de rolagem abaixo dela mudam de lugar
    } catch {
      // sem API (prévia local, rede fora): fica o convite para ver no Google
    }
  };
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      void load();
    },
    { rootMargin: '100% 0px' },
  );
  io.observe(box);
}
