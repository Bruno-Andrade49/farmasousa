import { animate, inView, stagger } from 'motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, EASE, finePointer, isPhone, reducedMotion } from '../lib/dom';

gsap.registerPlugin(ScrollTrigger);

const RM = reducedMotion();

/* ---------------------------------------------------------------
   Utilitário: quebra um elemento de texto em palavras mascaradas
---------------------------------------------------------------- */
function splitWords(el: HTMLElement, cls = 'w') {
  const text = el.textContent?.trim().replace(/\s+/g, ' ') ?? '';
  el.textContent = '';
  const out: HTMLElement[] = [];
  text.split(' ').forEach((word, i, arr) => {
    const w = document.createElement('span');
    w.className = cls;
    if (cls === 'w') {
      const inner = document.createElement('span');
      inner.textContent = word;
      w.appendChild(inner);
      out.push(inner);
    } else {
      w.textContent = word;
      out.push(w);
    }
    el.appendChild(w);
    if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return out;
}

/* ---------------------------------------------------------------
   Entrada do hero (sem preloader: o título é o LCP e já está no HTML)
---------------------------------------------------------------- */
export function heroIntro() {
  const title = $('[data-hero-title]');
  const lines = $$('.ln > span', title ?? document);
  const rest = $$('[data-hero-in]');
  if (RM) {
    title?.classList.add('is-in');
    rest.forEach((el) => el.classList.add('is-in'));
    return;
  }
  title?.classList.add('is-in');
  animate(lines, { transform: ['translateY(108%)', 'translateY(0%)'] }, { duration: 1.1, ease: EASE.expo, delay: stagger(0.08, { startDelay: 0.1 }) });
  rest.forEach((el) => el.classList.add('is-in'));
  // sobe por uma fenda (clip-path de baixo para cima) em vez de aparecer pela opacidade:
  // o texto e o botão nunca ficam meio transparentes, então o contraste está sempre certo,
  // inclusive se o Lighthouse medir no meio da entrada. A folga de 50% não corta a sombra.
  animate(
    rest,
    { clipPath: ['inset(150% -50% -50% -50%)', 'inset(-50% -50% -50% -50%)'], transform: ['translateY(18px)', 'translateY(0px)'] },
    { duration: 0.9, ease: EASE.out, delay: stagger(0.07, { startDelay: 0.45 }) },
  ).then(() => rest.forEach((el) => (el.style.clipPath = '')));
}

/* ---------------------------------------------------------------
   Troca de palavras com máscara ("Aqui tem ...")
---------------------------------------------------------------- */
export function wordFlip() {
  const flip = $('[data-flip]');
  if (!flip) return;
  const words = $$('.flip__w', flip);
  let i = 0;
  let timer = 0;
  const tick = () => {
    const cur = words[i];
    i = (i + 1) % words.length;
    const nxt = words[i];
    cur.classList.remove('is-on');
    cur.classList.add('is-out');
    nxt.classList.add('is-on');
    window.setTimeout(() => {
      // volta para baixo sem transição, fora da máscara
      cur.style.transition = 'none';
      cur.classList.remove('is-out');
      void cur.offsetWidth;
      cur.style.transition = '';
    }, 760);
  };
  const start = () => {
    if (!timer) timer = window.setInterval(tick, 2600);
  };
  const stop = () => {
    clearInterval(timer);
    timer = 0;
  };
  inView(flip, () => {
    start();
    return stop;
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}

/* ---------------------------------------------------------------
   Títulos com palavras subindo e blocos com fade
---------------------------------------------------------------- */
export function reveals() {
  $$('[data-split]').forEach((el) => {
    const words = splitWords(el);
    inView(
      el,
      () => {
        el.classList.add('is-in');
        if (RM) return;
        animate(words, { transform: ['translateY(105%)', 'translateY(0%)'] }, { duration: 0.95, ease: EASE.expo, delay: stagger(0.045) });
      },
      { margin: '0px 0px -12% 0px' },
    );
  });

  $$('[data-reveal]').forEach((el) => {
    inView(
      el,
      () => {
        el.classList.add('is-in');
        if (RM) return;
        animate(el, { opacity: [0, 1], transform: ['translateY(16px)', 'translateY(0px)'] }, { duration: 0.8, ease: EASE.out });
      },
      { margin: '0px 0px -10% 0px' },
    );
  });

  // bento: os tiles entram em cascata irregular (30–80 ms)
  const bento = $('.bento');
  const tiles = $$('[data-tile]');
  if (bento && tiles.length) {
    inView(
      bento,
      () => {
        tiles.forEach((t) => t.classList.add('is-in'));
        if (RM) return;
        const delays = [0, 0.05, 0.09, 0.12, 0.16, 0.19, 0.22, 0.26];
        tiles.forEach((t, k) =>
          animate(t, { opacity: [0, 1], transform: ['translateY(28px) scale(0.98)', 'translateY(0px) scale(1)'] }, { duration: 0.9, ease: EASE.expo, delay: delays[k] ?? 0.24 }).then(() => ((t as HTMLElement).style.transform = '')),
        );
        const bars = $$('.week i');
        animate(bars, { transform: ['scaleY(0)', 'scaleY(1)'] }, { duration: 0.7, ease: EASE.out, delay: stagger(0.05, { startDelay: 0.35 }) });
      },
      { margin: '0px 0px -15% 0px' },
    );
  }

  // fotos da loja: revelação por clip-path
  // amount baixo: no celular a próxima foto só aparece na beirada, e precisa estar lá para convidar a deslizar
  $$('.shot').forEach((s) => inView(s, () => s.classList.add('is-in'), { amount: 0.08 }));

  // fachada: desenho do traço e depois a cor
  const scene = $('[data-scene]');
  if (scene) inView(scene, () => scene.classList.add('is-in'), { amount: 0.3 });

  // Farmácia Popular: indicações em cascata
  const grid = $('[data-fp-grid]');
  if (grid && !RM) {
    const items = $$('li', grid);
    items.forEach((li) => (li.style.opacity = '0'));
    inView(grid, () => {
      animate(items, { opacity: [0, 1], transform: ['translateY(18px)', 'translateY(0px)'] }, { duration: 0.7, ease: EASE.out, delay: stagger(0.04) });
    }, { margin: '0px 0px -10% 0px' });
  }
}

/* ---------------------------------------------------------------
   Serviços: cada cartão tem um movimento próprio, que só roda com ele na tela (.is-live no app.css).
   Com mouse o cartão inclina; com toque, os que não são link respondem ao dedo.
---------------------------------------------------------------- */
export function bentoLife() {
  const tiles = $$<HTMLElement>('[data-tile]');
  const chat = $('[data-mini-chat]');
  const sets = chat ? $$<HTMLElement>('.mini-chat__set', chat) : [];
  if (RM) {
    if (sets[0]) $$<HTMLElement>('.mini-chat__b', sets[0]).forEach((b) => (b.style.opacity = '1'));
    return;
  }

  tiles.forEach((tile) => {
    inView(
      tile,
      () => {
        tile.classList.add('is-live');
        return () => tile.classList.remove('is-live');
      },
      { amount: 0.3 },
    );
    if (finePointer()) {
      tile.addEventListener('pointermove', (e) => {
        const r = tile.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        // cartão largo inclina menos: a borda dele anda mais
        const k = Math.min(1, 320 / r.width) * 9;
        tile.style.transform = `perspective(900px) rotateX(${(-y * k).toFixed(2)}deg) rotateY(${(x * k).toFixed(2)}deg) translateY(-4px)`;
      });
      tile.addEventListener('pointerleave', () => (tile.style.transform = ''));
    } else if (!tile.querySelector('.tile__hit')) {
      tile.addEventListener('click', () => {
        tile.classList.remove('is-poked');
        void tile.offsetWidth;
        tile.classList.add('is-poked');
        window.setTimeout(() => tile.classList.remove('is-poked'), 1400);
      });
    }
  });

  // conversa do WhatsApp: duas perguntas que se revezam, com o "digitando" antes da resposta
  if (!chat || !sets.length) return;
  inView(
    chat,
    () => {
      let timers: number[] = [];
      const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
      const play = (n: number) => {
        timers = [];
        const set = sets[n];
        const [a, b, reply] = $$<HTMLElement>('.mini-chat__b', set);
        const dots = $<HTMLElement>('.mini-chat__dots', set);
        at(250, () => a.classList.add('is-on'));
        at(1050, () => b.classList.add('is-on'));
        at(1800, () => dots?.classList.add('is-on'));
        at(3100, () => {
          dots?.classList.remove('is-on');
          reply.classList.add('is-on');
        });
        at(7400, () => clear(set));
        at(7700, () => play((n + 1) % sets.length));
      };
      const clear = (set: HTMLElement) => $$('.is-on', set).forEach((el) => el.classList.remove('is-on'));
      play(0);
      return () => {
        timers.forEach(clearTimeout);
        sets.forEach(clear);
      };
    },
    { amount: 0.3 },
  );
}

/* ---------------------------------------------------------------
   Leitura que acende palavra por palavra (scroll)
---------------------------------------------------------------- */
export function readingHighlight() {
  $$('[data-read]').forEach((el) => {
    const words = splitWords(el, 'rw');
    if (RM) {
      words.forEach((w) => w.classList.add('is-lit'));
      return;
    }
    ScrollTrigger.create({
      trigger: el,
      start: 'top 82%',
      end: 'bottom 48%',
      scrub: true,
      onUpdate: (self) => {
        const n = Math.round(self.progress * words.length);
        words.forEach((w, k) => w.classList.toggle('is-lit', k < n));
      },
    });
  });
}

/* ---------------------------------------------------------------
   Como pedir: a conversa avança conforme as etapas
---------------------------------------------------------------- */
export function orderStory() {
  const phone = $('[data-chat]');
  const steps = $$('[data-step]');
  if (!phone || !steps.length) return;
  const msgs = $$<HTMLElement>('.msg', phone);
  const typing = $('.msg--typing', phone);
  let stage = 0;
  let timers: number[] = [];
  const clear = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
  const show = (m: HTMLElement, on: boolean) => m.classList.toggle('is-show', on);

  const setStage = (n: number) => {
    if (n === stage) return;
    clear();
    // o "digitando…" é passageiro: se a etapa muda no meio, o timer que o escondia foi
    // cancelado e ele ficava preso entre as respostas
    if (typing) show(typing, false);
    const prev = stage;
    stage = n;
    phone.dataset.stage = String(n);
    steps.forEach((s) => s.classList.toggle('is-on', Number(s.dataset.step) === n));
    msgs.forEach((m) => {
      if (Number(m.dataset.at) > n) show(m, false);
    });
    const group = (k: number) => msgs.filter((m) => Number(m.dataset.at) === k && m !== typing);
    let t = 0;
    for (let k = 1; k <= n; k++) {
      if (k <= prev) {
        group(k).forEach((m) => show(m, true));
        continue;
      }
      if (k === 2 && typing && !RM) {
        later(() => show(typing, true), t);
        t += 1000;
        later(() => show(typing, false), t);
      }
      group(k).forEach((m) => {
        later(() => show(m, true), t);
        t += RM ? 0 : 420;
      });
    }
  };

  const mm = gsap.matchMedia();
  mm.add('(min-width: 960px)', () => {
    // uma linha por etapa, sem faixas sobrepostas: ao passar, entra na etapa; ao voltar, sai dela.
    // A primeira começa mais cedo, para o celular não aparecer vazio na tela.
    steps.forEach((s, i) => {
      const k = Number(s.dataset.step);
      ScrollTrigger.create({
        trigger: s,
        start: i === 0 ? 'top 85%' : 'top 62%',
        end: 'max',
        onEnter: () => setStage(k),
        onLeaveBack: () => setStage(k - 1),
      });
    });
  });
  mm.add('(max-width: 959px)', () => {
    // no celular o telefone vem logo depois do título: toca a conversa inteira quando aparece,
    // e as etapas abaixo dele acendem junto (CSS lê o data-stage)
    const stop = inView(phone, () => {
      // timers próprios: setStage() limpa os timers das mensagens
      setStage(1);
      window.setTimeout(() => setStage(2), 1400);
      window.setTimeout(() => setStage(3), 4400);
      stop();
    }, { amount: 0.4 });
  });
}

/* ---------------------------------------------------------------
   Passagem da hero para os serviços. A hero ganha altura (.is-journey no app.css) e o conteúdo dela
   fica preso com position: sticky, sem pin por script: no toque o pin treme. Só é ligada quando a
   cápsula animada vai mesmo aparecer; sem ela a hero continua com uma tela só.
---------------------------------------------------------------- */
export function heroJourney(onProgress: (p: number) => void) {
  const hero = $('[data-hero]');
  const sticky = $('.hero__sticky');
  if (!hero || !sticky) return;
  const next = hero.nextElementSibling!;
  const before = next.getBoundingClientRect().top;
  const past = window.scrollY > hero.offsetHeight * 0.9;
  const root = document.documentElement;
  // quem já tinha passado da hero continua vendo o mesmo trecho. O ajuste automático do navegador
  // fica desligado nesse instante: o Safari não tem, e nos outros os dois somariam
  root.style.overflowAnchor = 'none';
  hero.classList.add('is-journey');
  if (past) window.scrollBy({ top: next.getBoundingClientRect().top - before, behavior: 'instant' as ScrollBehavior });
  requestAnimationFrame(() => requestAnimationFrame(() => (root.style.overflowAnchor = '')));
  const range = () => `+=${hero.offsetHeight - sticky.offsetHeight}`;
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: range, invalidateOnRefresh: true, onUpdate: (self) => onProgress(self.progress), onRefresh: (self) => onProgress(self.progress) });
  // a entrada (Motion) anima os filhos; aqui só os contêineres, para as duas não brigarem pelo mesmo elemento
  gsap
    .timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: range, scrub: 0.4, invalidateOnRefresh: true } })
    // o nome e o rodapé sobem em velocidades diferentes, os dois mais rápido que a cápsula (parallax)
    .fromTo('.hero__word', { y: 0 }, { y: () => -window.innerHeight * 0.3, ease: 'power1.in', duration: 0.26, immediateRender: false }, 0)
    .fromTo('.hero__foot', { y: 0 }, { y: () => -window.innerHeight * 0.18, ease: 'power1.in', duration: 0.26, immediateRender: false }, 0)
    .fromTo(['.hero__foot', '.hero__word'], { autoAlpha: 1 }, { autoAlpha: 0, ease: 'none', duration: 0.12, stagger: 0.03, immediateRender: false }, 0.09)
    .to({}, { duration: 0.01 }, 0.99);
  // com mouse, o nome desliza um pouco para o lado oposto: ele é a camada da frente
  const name = $('.hero__word .ln'); // a linha inteira, com a máscara junto: senão a borda corta as letras
  if (!name || !finePointer()) return;
  const x = gsap.quickTo(name, 'x', { duration: 0.9, ease: 'power3' });
  const y = gsap.quickTo(name, 'y', { duration: 0.9, ease: 'power3' });
  window.addEventListener(
    'pointermove',
    (e) => {
      if (window.scrollY > window.innerHeight) return;
      x((0.5 - e.clientX / window.innerWidth) * 26);
      y((0.5 - e.clientY / window.innerHeight) * 12);
    },
    { passive: true },
  );
}

/* ---------------------------------------------------------------
   Chamada final: a cápsula fica inteira dentro da frase e acompanha o mouse. O giro no eixo vem de uma
   folha de quadros prontos (scripts/render-capsule-roll.mjs); a inclinação é CSS. No toque, quem gira é a rolagem.
---------------------------------------------------------------- */
const ROLL = { cols: 5, frames: 25 };
export function finale() {
  const sec = $('[data-final]');
  const cap = sec && $('[data-fcap]', sec);
  const canvas = cap && $<HTMLCanvasElement>('canvas', cap);
  const ctx = canvas?.getContext('2d');
  if (!sec || !cap || !canvas || !ctx || RM) return;
  const lines = $$('.finale__ln > span:not(.fcap)', sec);
  inView(
    $('.finale__title', sec)!,
    () => {
      animate(lines, { transform: ['translateY(112%)', 'translateY(0%)'] }, { duration: 1.1, ease: EASE.expo, delay: stagger(0.09) });
      animate(cap, { opacity: [0, 1] }, { duration: 0.9, ease: EASE.out, delay: 0.25 });
    },
    { amount: 0.15 },
  );

  const mouse = finePointer();
  let frames: ImageBitmap[] = [];
  let asked = false;
  const goal = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let raf = 0;
  let last = 0;
  let live = false;
  const draw = () => {
    const f = ((now.y + 1) / 2) * (ROLL.frames - 1);
    const i = Math.min(ROLL.frames - 2, Math.floor(f));
    const at = (k: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.drawImage(frames[k], 0, 0, canvas.width, canvas.height);
    };
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    at(i, 1);
    if (f > i) at(i + 1, f - i); // entre dois quadros, mistura: o giro não anda aos pulos
    canvas.style.transform = `perspective(900px) translate3d(${(now.x * 10).toFixed(2)}px, ${(now.y * 5).toFixed(2)}px, 0) rotateY(${(now.x * 16).toFixed(2)}deg) rotateZ(${(now.x * 4).toFixed(2)}deg)`;
    cap.style.setProperty('--sx', `${(-now.x * 12).toFixed(1)}px`);
  };
  const frame = (t: number) => {
    const k = 1 - Math.exp(-Math.min((t - last) / 1000, 0.05) * 5);
    last = t;
    now.x += (goal.x - now.x) * k;
    now.y += (goal.y - now.y) * k;
    const done = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) < 0.002;
    draw();
    raf = done ? 0 : requestAnimationFrame(frame);
  };
  const go = () => {
    if (!live || raf || !frames.length) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const clamp = gsap.utils.clamp(-1, 1);
  if (mouse)
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!live) return;
        const r = cap.getBoundingClientRect();
        goal.x = clamp((e.clientX - r.left - r.width / 2) / (window.innerWidth * 0.5));
        goal.y = clamp((e.clientY - r.top - r.height / 2) / (window.innerHeight * 0.5));
        go();
      },
      { passive: true },
    );
  else
    ScrollTrigger.create({
      trigger: cap,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        goal.y = 1 - self.progress * 2;
        go();
      },
    });
  // decodifica fora da thread principal e recorta já no tamanho da tela: a rolagem não para para isso
  const load = async () => {
    try {
      const res = await fetch(window.innerWidth < 768 ? '/3d/capsule-roll-300.webp' : '/3d/capsule-roll-600.webp');
      const sheet = await createImageBitmap(await res.blob());
      const fw = sheet.width / ROLL.cols;
      const fh = sheet.height / Math.ceil(ROLL.frames / ROLL.cols);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.min(fw, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.round((canvas.width * fh) / fw);
      const cut: ImageBitmap[] = [];
      for (let k = 0; k < ROLL.frames; k++)
        cut.push(
          await createImageBitmap(sheet, (k % ROLL.cols) * fw, Math.floor(k / ROLL.cols) * fh, fw, fh, {
            resizeWidth: canvas.width,
            resizeHeight: canvas.height,
            resizeQuality: 'high',
          }),
        );
      sheet.close();
      frames = cut;
      draw();
      cap.classList.add('is-live'); // o quadro parado sai, entra o canvas na mesma pose
      go();
    } catch {
      // sem a folha, fica a cápsula parada
    }
  };
  const io = new IntersectionObserver(
    ([e]) => {
      live = e.isIntersecting;
      if (!live || asked) return;
      asked = true;
      void load();
    },
    { rootMargin: '40% 0px' },
  );
  io.observe(sec);
}

/* ---------------------------------------------------------------
   Cores da página: um degradê só, do topo ao rodapé, atrás de tudo.
   Cada seção com data-bg tem a sua cor; entre uma e outra ela se desfaz aos poucos no espaço vazio que
   separa os conteúdos, então nenhum texto fica sobre cor misturada. O degradê rola com a página: nada é
   calculado durante a rolagem, só quando a altura de alguma seção muda.
---------------------------------------------------------------- */
const DARK = new Set(['red-600', 'navy-900']);
/** tom de passagem das cores fortes, para o meio do degradê não ficar acinzentado */
const VIA: Record<string, string> = { 'red-600': '#eba49d', 'navy-900': '#8ea6cb' };

export function pageColors() {
  const secs = $$<HTMLElement>('[data-bg]');
  if (secs.length < 2) return;
  const root = document.documentElement;
  const css = getComputedStyle(root);
  const meta = $<HTMLMetaElement>('meta[name="theme-color"]');
  const flow = document.createElement('div');
  flow.className = 'bgflow';
  flow.setAttribute('aria-hidden', 'true');
  document.body.prepend(flow);
  root.classList.add('has-bgflow');
  const items = secs.map((el) => {
    const name = el.dataset.bg || 'paper';
    return { el, name, color: css.getPropertyValue(`--${name}`).trim() };
  });

  // offsetTop ignora transform: vale também com o site reduzido durante a abertura
  const topOf = (el: HTMLElement) => {
    let y = 0;
    for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
    return y;
  };
  let tops: number[] = [];
  let painted = '';
  const paint = () => {
    const vh = window.innerHeight;
    tops = items.map((i) => topOf(i.el));
    // faixas: cor lisa onde não há passagem, degradê só na emenda (bem mais barato que um degradê da página inteira)
    const bands: { y: number; bg: string }[] = [{ y: 0, bg: items[0].color }];
    for (let i = 1; i < items.length; i++) {
      const a = items[i - 1];
      const b = items[i];
      if (a.color === b.color) continue;
      const strong = DARK.has(a.name) || DARK.has(b.name);
      // com cor forte, o degradê cabe no respiro entre os dois conteúdos; entre claras pode ser mais longo
      const above = strong ? parseFloat(getComputedStyle(a.el).paddingBottom) - 8 : vh * 0.32;
      const below = strong ? parseFloat(getComputedStyle(b.el).paddingTop) - 28 : vh * 0.32;
      const y0 = tops[i] - above;
      const size = above + below;
      const via = VIA[a.name] || VIA[b.name];
      const stops: string[] = [];
      const N = 20;
      for (let k = 0; k <= N; k++) {
        const x = k / N;
        const t = x * x * (3 - 2 * x); // entra e sai devagar: sem faixa visível nas pontas
        const mix = (c1: string, c2: string, q: number) => `color-mix(in oklab, ${c2} ${(q * 100).toFixed(1)}%, ${c1})`;
        // curva de Bézier entre as três cores: passa perto do tom do meio sem marcar uma faixa nele
        const c = via ? mix(mix(a.color, via, t), mix(via, b.color, t), t) : mix(a.color, b.color, t);
        stops.push(`${c} ${(x * 100).toFixed(1)}%`);
      }
      bands.push({ y: Math.round(y0), bg: `linear-gradient(${stops.join(', ')})` }, { y: Math.round(y0 + size), bg: b.color });
    }
    const foot = $('.footer');
    const end = foot ? topOf(foot) + foot.offsetHeight : document.body.offsetHeight;
    const next = JSON.stringify([bands, end]);
    if (next === painted) return;
    painted = next;
    flow.style.height = `${end}px`;
    flow.replaceChildren(
      ...bands.map((b, k) => {
        const d = document.createElement('div');
        d.style.cssText = `top:${b.y}px;height:${(bands[k + 1]?.y ?? end) - b.y}px;background:${b.bg}`;
        return d;
      }),
    );
  };

  // o tom (html[data-tone]) é a cor da seção que ocupa a tela: ajusta a barra, o botão fixo e a cor do navegador
  let tone = '';
  const update = () => {
    const y = window.scrollY + window.innerHeight * 0.5;
    let k = 0;
    while (k + 1 < tops.length && tops[k + 1] <= y) k++;
    if (items[k].name === tone) return;
    tone = items[k].name;
    root.dataset.tone = tone;
    meta?.setAttribute('content', items[k].color);
  };
  const sync = () => {
    paint();
    update();
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: sync });
  let raf = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(sync);
  });
  items.forEach((i) => ro.observe(i.el)); // ex.: uma dúvida que abre empurra as emendas de baixo
}

export function refreshScroll() {
  ScrollTrigger.refresh();
}
export { isPhone };
