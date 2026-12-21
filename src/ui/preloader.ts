/**
 * Abertura (a da versão anterior, com a cápsula de vidro da hero). Ver o bloco "Abertura" em app.css.
 * 1. A cápsula fechada carrega (00% -> 100%) enquanto chegam as fontes, as metades e o pôster do hero.
 * 2. Em 100%, as metades se afastam e abrem uma janela (cortina de painéis movidos por transform, sem repintar a tela)
 *    que mostra o próprio site ao vivo, um pouco afastado, dentro da cápsula.
 * 3. A janela cresce até cobrir a tela, as metades saem pelas bordas e o site volta a 100%.
 *
 * A contagem só chega a 100% quando `ready` resolve (a cena 3D do hero pronta, ver app.ts), com teto de
 * SCENE_MAX: quem entra encontra a cápsula já montada. Durante a carga não há como pular; clique, toque
 * ou tecla só aceleram a abertura depois que ela começou. Uma vez por sessão (preinit.js põe no-intro
 * nas outras) e nunca com movimento reduzido. No fim limpa o transform do site, para o sticky e o ScrollTrigger.
 */

// medidas das metades renderizadas (public/preloader/capsule-*-1000.webp), em fração do comprimento
const CAP_EDGE = 0.536; // onde acaba a tampa
const GLASS_EDGE = 0.38; // onde começa o vidro
const GLASS_DIA = 0.82; // diâmetro do vidro em fração da altura da imagem

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeInOutQuart = (x: number) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

/** lado do canto da cortina no app.css (.preloader__curtain b) */
const CORNER = 384;

/** contagem mínima, espera máxima pelos arquivos e espera máxima pela cena 3D (ms) */
const MIN_LOAD = 820;
const MAX_WAIT = 2000;
const SCENE_MAX = 9000;
// coreografia da abertura (ms): metades abrem | respiro com o site lá dentro | mergulho até a tela inteira
const SPLIT_END = 800;
const HOLD_END = 1120;
const DIVE_END = 1860;

export function initPreloader(onOpen: () => void, ready: Promise<unknown> = Promise.resolve()): Promise<void> {
  const root = document.documentElement;
  const el = document.querySelector<HTMLElement>('[data-preloader]');
  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true;
    root.classList.add('is-loaded');
    onOpen();
  };
  // sem abertura (segunda visita, movimento reduzido) ou a rede de segurança do CSS já a tirou
  const css = el ? getComputedStyle(el) : null;
  if (!el || !css || css.display === 'none' || css.visibility === 'hidden') {
    el?.remove();
    open();
    return Promise.resolve();
  }
  el.classList.add('is-live');

  const shell = document.querySelector<HTMLElement>('[data-site-shell]');
  const countEl = el.querySelector<HTMLElement>('[data-preloader-count]');
  const barEl = el.querySelector<HTMLElement>('[data-preloader-bar]');
  const leftEl = el.querySelector<HTMLElement>('[data-cap-left]');
  const rightEl = el.querySelector<HTMLElement>('[data-cap-right]');
  const shadowEl = el.querySelector<HTMLElement>('[data-cap-shadow]');
  const rimEl = el.querySelector<HTMLElement>('[data-portal-rim]');
  const panels = [...el.querySelectorAll<HTMLElement>('[data-curtain] i')];
  const corners = [...el.querySelectorAll<HTMLElement>('[data-curtain] b')];
  const capStage = el.querySelector<HTMLElement>('[data-cap-stage]');

  return new Promise<void>((resolve) => {
    let finished = false;
    let phase: 'loading' | 'opening' = 'loading';
    let assetsReady = false;
    let raf = 0;
    const start = performance.now();
    let openStart = 0;
    // o nome FarmaSousa aparece dentro da janela (como na versão anterior) e desliza para o lugar no mergulho
    let originY = window.innerHeight * 0.42;
    let lift = 0;
    let wordW = 0;
    // cápsula deitada (tablet, desktop, celular deitado) ou em pé: a mesma regra do app.css
    const wide = window.matchMedia('(min-width: 768px), (orientation: landscape)');
    // a tela útil é a da própria abertura: window.innerWidth conta a barra de rolagem, e a altura em
    // vh ignora a barra do navegador no tablet. Tudo (cortina, cápsula e janela) usa esta medida.
    const view = () => ({ vw: el.clientWidth, vh: el.clientHeight });

    const imgWait = (img: HTMLImageElement | null) =>
      !img || img.complete
        ? Promise.resolve()
        : new Promise<void>((res) => {
            img.addEventListener('load', () => res(), { once: true });
            img.addEventListener('error', () => res(), { once: true });
          });
    Promise.race([
      Promise.all([
        document.fonts?.ready ?? Promise.resolve(),
        imgWait(el.querySelector('[data-cap-left] img')),
        imgWait(el.querySelector('[data-cap-right] img')),
        imgWait(document.querySelector('[data-hero-poster]')),
      ]),
      new Promise<void>((res) => window.setTimeout(res, MAX_WAIT)),
    ])
      .then(() => Promise.race([ready, new Promise<void>((res) => window.setTimeout(res, SCENE_MAX - MAX_WAIT))]))
      .catch(() => undefined)
      .then(() => (assetsReady = true));

    const startW = view().vw;
    const onResize = () => {
      // tablet girado no meio da abertura: as medidas não valem mais, entra direto no site
      if (phase === 'opening' && Math.abs(view().vw - startW) > 40) skip();
    };
    window.addEventListener('resize', onResize, { passive: true });

    // o site espera atrás da máscara, um pouco afastado dentro da cápsula
    if (shell) {
      shell.style.transformOrigin = `50% ${originY}px`;
      shell.style.transform = 'scale(0.84)';
      // até o fim da abertura o site é uma camada só: sem isto ele inteiro era repintado a cada quadro
      shell.style.willChange = 'transform';
    }

    const setPortal = (x: number, y: number, w: number, h: number, r: number, rim: number) => {
      const { vw, vh } = view();
      const x2 = x + Math.max(0, w);
      const y2 = y + Math.max(0, h);
      // cada painel é do tamanho da tela e encosta num lado da janela: esquerda, direita, cima, baixo
      const at = [[x - vw, 0], [x2, 0], [0, y - vh], [0, y2]];
      panels.forEach((p, i) => (p.style.transform = `translate3d(${at[i][0].toFixed(1)}px, ${at[i][1].toFixed(1)}px, 0)`));
      // os cantos côncavos arredondam a janela no mergulho (1 px por baixo dos painéis, para não abrir fresta)
      const k = r / CORNER;
      const c = [[x - 1, y - 1, 1, 1], [x2 + 1, y - 1, -1, 1], [x - 1, y2 + 1, 1, -1], [x2 + 1, y2 + 1, -1, -1]];
      corners.forEach((p, i) => {
        p.style.transform = `translate3d(${c[i][0].toFixed(1)}px, ${c[i][1].toFixed(1)}px, 0) scale(${(k * c[i][2]).toFixed(4)}, ${(k * c[i][3]).toFixed(4)})`;
        p.style.opacity = r > 0.5 ? '1' : '0';
      });
      if (rimEl && (rim > 0 || rimEl.style.opacity !== '0')) {
        // posição por transform (não conta como deslocamento de layout no CLS); só o tamanho muda
        Object.assign(rimEl.style, {
          transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`,
          width: `${Math.max(0, w).toFixed(1)}px`,
          height: `${Math.max(0, h).toFixed(1)}px`,
          borderRadius: `${Math.max(0, r).toFixed(1)}px`,
          opacity: rim > 0 ? rim.toFixed(3) : '0',
        });
      }
    };

    const cleanup = () => {
      if (finished) return;
      finished = true;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', skip);
      el.removeEventListener('click', skip);
      if (shell) {
        shell.style.transform = '';
        shell.style.transformOrigin = '';
        shell.style.willChange = '';
      }
      open();
      el.remove();
      resolve();
    };
    const skip = () => {
      // pular só vale com a abertura já em curso: antes disso o site ainda não está pronto
      if (finished || phase !== 'opening') return;
      el.classList.add('is-skipping');
      open();
      window.setTimeout(cleanup, 160);
    };

    const opening = (now: number) => {
      if (finished) return;
      const t = now - openStart;
      const { vw, vh } = view();
      const phone = !wide.matches;
      const cx = vw * 0.5;
      const stage = capStage?.getBoundingClientRect();
      // o centro da janela é o centro da cápsula na tela, seja qual for a unidade do CSS
      const cy = stage ? stage.top + stage.height / 2 : vh * (phone ? 0.43 : 0.51);
      const pSplit = easeInOutCubic(clamp01(t / SPLIT_END));
      const pDive = easeInOutQuart(clamp01((t - HOLD_END) / (DIVE_END - HOLD_END)));
      const maxDia = Math.hypot(vw, vh) + 48;

      // a janela vai da borda aberta da tampa até a borda aberta do vidro. A emenda não fica no
      // meio da imagem: a tampa acaba em 53,6% do comprimento e o vidro começa em 38% (por baixo da
      // tampa). As pontas ficam retas, escondidas sob as duas bordas, e só arredondam no mergulho.
      const len = stage ? (phone ? stage.height : stage.width) : phone ? 300 : 440;
      const dia = stage ? (phone ? stage.width : stage.height) : len * 0.452;
      const mid = stage ? (phone ? stage.top + stage.height / 2 : stage.left + stage.width / 2) : phone ? cy : cx;
      const peekHalf = phone ? Math.min(vh * 0.27, Math.max(len * 0.56, 138)) : Math.min(vw * 0.5 - len * 0.5 - 12, Math.max(len * 0.68, 150));
      const split = peekHalf * pSplit;
      const capEdge = mid + (CAP_EDGE - 0.5) * len - split - 3;
      const glassEdge = mid + (GLASS_EDGE - 0.5) * len + split + 2;
      const gapLen = Math.max(0, glassEdge - capEdge);
      const gapMid = (capEdge + glassEdge) / 2;
      const along = gapLen + (maxDia - gapLen) * pDive;
      // primeiro estica no comprimento e só depois engorda: a janela não aparece por trás das metades
      const across = dia * GLASS_DIA + (maxDia - dia * GLASS_DIA) * Math.pow(pDive, 1.6);
      const centerAlong = gapMid + ((phone ? vh * 0.5 : cx) - gapMid) * pDive;
      const portalW = phone ? across : along;
      const portalH = phone ? along : across;

      // as metades (no eixo da cápsula: esquerda/direita, que no celular girado vira cima/baixo)
      // no mergulho cada metade vai presa à sua ponta da janela até sair da tela
      const scale = 1 + 0.44 * pDive;
      const capShift = centerAlong - along / 2 + 3 - mid - (CAP_EDGE - 0.5) * len * scale;
      const glassShift = centerAlong + along / 2 - 2 - mid - (GLASS_EDGE - 0.5) * len * scale;
      const capX = pDive > 0 ? capShift : -split;
      const glassX = pDive > 0 ? glassShift : split;
      const fade = 1 - clamp01((pDive - 0.35) / 0.55);
      if (leftEl) {
        leftEl.style.transform = `translate3d(${capX.toFixed(1)}px, 0, 0) scale(${scale.toFixed(3)})`;
        leftEl.style.opacity = fade.toFixed(3);
      }
      if (rightEl) {
        rightEl.style.transform = `translate3d(${glassX.toFixed(1)}px, 0, 0) scale(${scale.toFixed(3)})`;
        rightEl.style.opacity = fade.toFixed(3);
      }
      if (shadowEl) {
        shadowEl.style.opacity = Math.max(0, (1 - pSplit * 0.65) * (1 - pDive * 1.4)).toFixed(3);
        shadowEl.style.transform = `scaleX(${(1 + pSplit * 0.9).toFixed(3)})`;
      }

      // a janela (faixa reta -> círculo) acompanha as metades
      const r = (Math.min(portalW, portalH) * 0.5) * clamp01(pDive * 2.2);
      const rim = clamp01((pSplit - 0.08) * 1.6) * (1 - clamp01(pDive * 6)); // some logo: sombra interna em tela cheia é cara
      if (phone) setPortal(cx - portalW * 0.5, centerAlong - portalH * 0.5, portalW, portalH, r, rim);
      else {
        const pcy = cy + (vh * 0.5 - cy) * pDive;
        setPortal(centerAlong - portalW * 0.5, pcy - portalH * 0.5, portalW, portalH, r, rim);
      }

      // o site lá dentro chega perto (0,85 -> 1) e o nome sai do centro da janela para o lugar dele
      // no tablet e no desktop o nome inteiro cabe na janela aberta, sem cortar as pontas
      const gapOpen = 2 * peekHalf - (CAP_EDGE - GLASS_EDGE) * len;
      const peek = phone || !wordW ? 0.89 : Math.min(0.89, Math.max(0.4, (gapOpen * 0.88) / wordW));
      const zoom = peek - 0.04 * (1 - pSplit) + (1 - peek) * pDive;
      // a janela fica um pouco à esquerda do meio da tela (a emenda não é central): o nome acompanha
      const slide = phone ? 0 : (gapMid - cx) * (1 - pDive);
      if (shell) shell.style.transform = `translate(${slide.toFixed(1)}px, ${(-lift * (1 - pDive)).toFixed(1)}px) scale(${zoom.toFixed(4)})`;
      if (t >= DIVE_END) return cleanup();
      raf = window.requestAnimationFrame(opening);
    };

    const startOpening = () => {
      if (phase !== 'loading' || finished) return;
      phase = 'opening';
      if (countEl) countEl.textContent = '100%';
      if (barEl) barEl.style.transform = 'scaleX(1)';
      el.classList.add('is-opening');
      // a janela ainda está fechada: dá para trocar a origem sem salto. Mede o nome sem a escala atual.
      const word = document.querySelector('.hero__word');
      if (shell && word) {
        const r = word.getBoundingClientRect();
        const y = (r.top + r.height / 2 - originY) / 0.84 + originY;
        const box = capStage?.getBoundingClientRect();
        const cy = box ? box.top + box.height / 2 : view().vh * 0.5;
        wordW = r.width / 0.84;
        originY = y;
        lift = y - cy;
        shell.style.transformOrigin = `50% ${y.toFixed(1)}px`;
      }
      openStart = performance.now();
      // o nome sobe dentro da janela enquanto a cápsula abre
      window.setTimeout(open, 180);
      raf = window.requestAnimationFrame(opening);
    };

    // a contagem anda sozinha até perto do fim (mais devagar quanto mais perto) e só fecha com tudo pronto
    let shown = 0;
    const loading = (now: number) => {
      if (finished || phase !== 'loading') return;
      const elapsed = now - start;
      const target = assetsReady ? 1 : Math.min(easeOutCubic(clamp01(elapsed / MIN_LOAD)) * 0.7, 0.7) + 0.25 * (1 - Math.exp(-elapsed / 2200));
      shown += (target - shown) * (assetsReady ? 0.16 : 0.08);
      if (assetsReady && target - shown < 0.004) shown = 1;
      if (countEl) countEl.textContent = `${String(Math.round(shown * 100)).padStart(2, '0')}%`;
      if (barEl) barEl.style.transform = `scaleX(${shown.toFixed(4)})`;
      if (shown >= 1 && elapsed >= MIN_LOAD) return startOpening();
      raf = window.requestAnimationFrame(loading);
    };

    el.addEventListener('click', skip);
    window.addEventListener('keydown', skip);
    window.setTimeout(() => phase === 'loading' && startOpening(), SCENE_MAX + 600);
    raf = window.requestAnimationFrame(loading);
  });
}
