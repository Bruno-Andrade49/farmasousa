/**
 * Abertura (a da versão anterior, com a cápsula de vidro da hero). Ver o bloco "Abertura" em app.css.
 * 1. A cápsula fechada carrega (00% -> 100%) enquanto chegam as fontes, as metades e o pôster do hero.
 * 2. Em 100%, as metades se afastam e abrem uma janela (máscara SVG acompanhando quadro a quadro)
 *    que mostra o próprio site ao vivo, um pouco afastado, dentro da cápsula.
 * 3. A janela cresce até cobrir a tela, as metades saem pelas bordas e o site volta a 100%.
 *
 * Clique, toque ou tecla pula. Uma vez por sessão (preinit.js põe no-intro nas outras) e nunca
 * com movimento reduzido. No fim limpa o transform do site, para o sticky e o ScrollTrigger.
 * Devolve uma promessa que resolve no fim: a cena 3D só sobe depois, para não disputar a GPU.
 */

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeInOutQuart = (x: number) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

/** contagem mínima e espera máxima pelos arquivos (ms) */
const MIN_LOAD = 820;
const MAX_WAIT = 2000;
// coreografia da abertura (ms): metades abrem | respiro com o site lá dentro | mergulho até a tela inteira
const SPLIT_END = 800;
const HOLD_END = 1120;
const DIVE_END = 1860;

export function initPreloader(onOpen: () => void): Promise<void> {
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
  const holeEl = el.querySelector<SVGRectElement>('[data-portal-hole]');
  const maskSvg = el.querySelector<SVGSVGElement>('[data-portal-svg]');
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
    ]).then(() => (assetsReady = true));

    // a viewBox da máscara acompanha a tela em pixels reais
    const syncSvgBox = () => maskSvg?.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
    syncSvgBox();
    window.addEventListener('resize', syncSvgBox, { passive: true });

    // o site espera atrás da máscara, um pouco afastado dentro da cápsula
    if (shell) {
      shell.style.transformOrigin = `50% ${originY}px`;
      shell.style.transform = 'scale(0.84)';
    }

    const setPortal = (x: number, y: number, w: number, h: number, r: number, rim: number) => {
      if (holeEl) {
        holeEl.setAttribute('x', x.toFixed(1));
        holeEl.setAttribute('y', y.toFixed(1));
        holeEl.setAttribute('width', Math.max(0, w).toFixed(1));
        holeEl.setAttribute('height', Math.max(0, h).toFixed(1));
        holeEl.setAttribute('rx', Math.max(0, r).toFixed(1));
        holeEl.setAttribute('ry', Math.max(0, r).toFixed(1));
      }
      if (rimEl) {
        // posição por transform (não conta como deslocamento de layout no CLS); só o tamanho muda
        Object.assign(rimEl.style, {
          transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`,
          width: `${Math.max(0, w).toFixed(1)}px`,
          height: `${Math.max(0, h).toFixed(1)}px`,
          borderRadius: `${Math.max(0, r).toFixed(1)}px`,
          opacity: rim.toFixed(3),
        });
      }
    };

    const cleanup = () => {
      if (finished) return;
      finished = true;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncSvgBox);
      window.removeEventListener('keydown', skip);
      if (shell) {
        shell.style.transform = '';
        shell.style.transformOrigin = '';
      }
      open();
      el.remove();
      resolve();
    };
    const skip = () => {
      if (finished) return;
      el.classList.add('is-skipping');
      open();
      window.setTimeout(cleanup, 160);
    };

    const opening = (now: number) => {
      if (finished) return;
      const t = now - openStart;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const phone = vw < 768;
      const cx = vw * 0.5;
      const cy = vh * (phone ? 0.43 : 0.51);
      const stage = capStage?.getBoundingClientRect();
      const pSplit = easeInOutCubic(clamp01(t / SPLIT_END));
      const pDive = easeInOutQuart(clamp01((t - HOLD_END) / (DIVE_END - HOLD_END)));
      const maxDia = Math.hypot(vw, vh) + 48;

      let portalW = 0;
      let portalH = 0;
      let shift = 0;
      if (phone) {
        // em pé: abre na vertical, janela em pílula alta que vira círculo
        const capDia = stage ? stage.width : Math.min(vw * 0.3, 118);
        const capLen = stage ? stage.height : capDia * 2.6;
        const peekHalf = Math.min(vh * 0.27, Math.max(capLen * 0.56, 138));
        const split = peekHalf * pSplit;
        shift = split + vh * 0.62 * pDive;
        const overlap = Math.min(10, split * 0.25);
        const baseH = split > 1 ? (split + overlap) * 2 : 0;
        portalW = capDia * 0.9 + (maxDia - capDia * 0.9) * pDive;
        portalH = baseH + (maxDia - baseH) * pDive;
      } else {
        // deitada: abre para os lados, janela em pílula larga que vira círculo
        const capH = stage ? stage.height : Math.min(vw * 0.24, 170);
        const capW = stage ? stage.width : capH * 2.6;
        const peekHalf = Math.min(vw * 0.36, Math.max(capW * 0.68, 150));
        const split = peekHalf * pSplit;
        shift = split + vw * 0.68 * pDive;
        const overlap = Math.min(10, split * 0.25);
        const baseW = split > 1 ? (split + overlap) * 2 : 0;
        portalW = baseW + (maxDia - baseW) * pDive;
        portalH = capH * 0.9 + (maxDia - capH * 0.9) * pDive;
      }

      // as metades (no eixo da cápsula: esquerda/direita, que no celular girado vira cima/baixo)
      const scale = 1 + 0.44 * pDive;
      const fade = 1 - clamp01((pDive - 0.35) / 0.55);
      if (leftEl) {
        leftEl.style.transform = `translate3d(${(-shift).toFixed(1)}px, 0, 0) scale(${scale.toFixed(3)})`;
        leftEl.style.opacity = fade.toFixed(3);
      }
      if (rightEl) {
        rightEl.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0) scale(${scale.toFixed(3)})`;
        rightEl.style.opacity = fade.toFixed(3);
      }
      if (shadowEl) {
        shadowEl.style.opacity = Math.max(0, (1 - pSplit * 0.65) * (1 - pDive * 1.4)).toFixed(3);
        shadowEl.style.transform = `scaleX(${(1 + pSplit * 0.9).toFixed(3)})`;
      }

      // a janela (pílula -> círculo) acompanha as metades
      const pcy = cy + (vh * 0.5 - cy) * pDive;
      const r = Math.min(portalW, portalH) * 0.5;
      const rim = clamp01((pSplit - 0.08) * 1.6) * (1 - clamp01(pDive * 1.45));
      setPortal(cx - portalW * 0.5, pcy - portalH * 0.5, portalW, portalH, r, rim);

      // o site lá dentro chega perto (0,85 -> 1) e o nome sai do centro da janela para o lugar dele
      if (shell) shell.style.transform = `translateY(${(-lift * (1 - pDive)).toFixed(1)}px) scale(${(0.85 + 0.04 * pSplit + 0.11 * pDive).toFixed(4)})`;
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
        const cy = window.innerHeight * (window.innerWidth < 768 ? 0.43 : 0.51);
        originY = y;
        lift = y - cy;
        shell.style.transformOrigin = `50% ${y.toFixed(1)}px`;
      }
      openStart = performance.now();
      // o nome sobe dentro da janela enquanto a cápsula abre
      window.setTimeout(open, 180);
      raf = window.requestAnimationFrame(opening);
    };

    const loading = (now: number) => {
      if (finished || phase !== 'loading') return;
      const raw = clamp01((now - start) / MIN_LOAD);
      const p = assetsReady ? easeOutCubic(raw) : Math.min(easeOutCubic(raw), 0.92);
      if (countEl) countEl.textContent = `${String(Math.round(p * 100)).padStart(2, '0')}%`;
      if (barEl) barEl.style.transform = `scaleX(${p.toFixed(4)})`;
      if (assetsReady && raw >= 1) return startOpening();
      raf = window.requestAnimationFrame(loading);
    };

    el.addEventListener('click', skip, { once: true });
    window.addEventListener('keydown', skip, { once: true });
    window.setTimeout(() => phase === 'loading' && startOpening(), MAX_WAIT + 350);
    raf = window.requestAnimationFrame(loading);
  });
}
