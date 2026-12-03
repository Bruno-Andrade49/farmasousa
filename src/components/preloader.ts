/**
 * Preloader inovador de portal em cápsula fotorrealista:
 * 1. A cápsula fechada (render de estúdio em duas metades WebP) carrega (00% -> 100%).
 * 2. Ao completar, as duas metades se abrem horizontalmente e abrem uma janela real
 *    (máscara SVG sincronizada frame a frame) revelando o PRÓPRIO SITE AO VIVO dentro da cápsula.
 * 3. A câmera mergulha para dentro do portal enquanto as metades saem pelas bordas
 *    e o site assume 100% da tela sem cortes.
 *
 * - Respeita `prefers-reduced-motion: reduce` (pula direto).
 * - Clique, toque ou tecla pula imediatamente.
 * - Limpa todos os transforms ao finalizar para preservar `position: sticky` e ScrollTrigger.
 */

export interface PreloaderOptions {
  /** Duração mínima da contagem (ms). */
  minLoadMs?: number;
  /** Tempo máximo esperando assets antes de abrir (ms). */
  maxWaitMs?: number;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeInOutQuart = (x: number) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

export function initPreloader(options: PreloaderOptions = {}): void {
  const root = document.documentElement;
  const el = document.querySelector<HTMLElement>('[data-preloader]');
  const shell = document.querySelector<HTMLElement>('[data-site-shell]');

  if (!el) {
    root.classList.add('is-loaded');
    return;
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    el.remove();
    root.classList.remove('is-preloading');
    root.classList.add('is-loaded');
    return;
  }

  const minLoadMs = options.minLoadMs ?? 820;
  const maxWaitMs = options.maxWaitMs ?? 2000;

  const countEl = el.querySelector<HTMLElement>('[data-preloader-count]');
  const barEl = el.querySelector<HTMLElement>('[data-preloader-bar]');
  const leftEl = el.querySelector<HTMLElement>('[data-cap-left]');
  const rightEl = el.querySelector<HTMLElement>('[data-cap-right]');
  const shadowEl = el.querySelector<HTMLElement>('[data-cap-shadow]');
  const rimEl = el.querySelector<HTMLElement>('[data-portal-rim]');
  const holeEl = el.querySelector<SVGRectElement>('[data-portal-hole]');
  const maskSvg = el.querySelector<SVGSVGElement>('[data-portal-svg]');
  const capStage = el.querySelector<HTMLElement>('[data-cap-stage]');

  let finished = false;
  let phase: 'loading' | 'opening' | 'done' = 'loading';
  let assetsReady = false;
  let rafId = 0;
  const startTime = performance.now();
  let openStart = 0;

  // Aguarda fontes + metades da cápsula + poster 3D da Hero
  const imgWait = (img: HTMLImageElement | null) =>
    !img || img.complete
      ? Promise.resolve()
      : new Promise<void>((res) => {
          img.addEventListener('load', () => res(), { once: true });
          img.addEventListener('error', () => res(), { once: true });
        });

  const leftImg = el.querySelector<HTMLImageElement>('[data-cap-left] img');
  const rightImg = el.querySelector<HTMLImageElement>('[data-cap-right] img');
  const posterImg = document.querySelector<HTMLImageElement>('.hero__poster');

  Promise.race([
    Promise.all([document.fonts?.ready ?? Promise.resolve(), imgWait(leftImg), imgWait(rightImg), imgWait(posterImg)]),
    new Promise<void>((res) => window.setTimeout(res, maxWaitMs)),
  ]).then(() => {
    assetsReady = true;
  });

  // Mantém a viewBox do SVG do portal idêntica à viewport em px reais
  const syncSvgBox = () => {
    if (!maskSvg) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    maskSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
  };
  syncSvgBox();
  window.addEventListener('resize', syncSvgBox, { passive: true });

  // Estado inicial do site por trás da máscara: levemente afastado dentro da cápsula
  if (shell) {
    shell.style.transformOrigin = '50% 42vh';
    shell.style.transform = 'scale(0.84)';
  }

  const setPortalRect = (x: number, y: number, w: number, h: number, r: number, rimOpacity: number) => {
    if (holeEl) {
      holeEl.setAttribute('x', x.toFixed(1));
      holeEl.setAttribute('y', y.toFixed(1));
      holeEl.setAttribute('width', Math.max(0, w).toFixed(1));
      holeEl.setAttribute('height', Math.max(0, h).toFixed(1));
      holeEl.setAttribute('rx', Math.max(0, r).toFixed(1));
      holeEl.setAttribute('ry', Math.max(0, r).toFixed(1));
    }
    if (rimEl) {
      rimEl.style.left = `${x.toFixed(1)}px`;
      rimEl.style.top = `${y.toFixed(1)}px`;
      rimEl.style.width = `${Math.max(0, w).toFixed(1)}px`;
      rimEl.style.height = `${Math.max(0, h).toFixed(1)}px`;
      rimEl.style.borderRadius = `${Math.max(0, r).toFixed(1)}px`;
      rimEl.style.opacity = rimOpacity.toFixed(3);
    }
  };

  const cleanup = () => {
    if (finished) return;
    finished = true;
    phase = 'done';
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', syncSvgBox);
    window.removeEventListener('keydown', skip);
    el.removeEventListener('click', skip);

    if (shell) {
      shell.style.transform = '';
      shell.style.transformOrigin = '';
    }
    root.classList.remove('is-preloading');
    root.classList.add('is-loaded');
    el.setAttribute('aria-hidden', 'true');
    el.remove();
  };

  const skip = () => {
    if (finished) return;
    el.classList.add('is-skipping');
    window.setTimeout(cleanup, 160);
  };

  // Durações da coreografia de abertura (em ms):
  // 0..800ms    -> metades abrem lateralmente, revelando o site AO VIVO dentro do cilindro da cápsula
  // 800..1120ms -> breve respiro para ver o site brilhando dentro da cápsula aberta
  // 1120..1860ms -> mergulho de câmera: portal expande para 100% da tela e metades saem pelas bordas
  const SPLIT_END = 800;
  const HOLD_END = 1120;
  const DIVE_END = 1860;

  const animateOpening = (now: number) => {
    if (finished) return;
    const t = now - openStart;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cx = vw * 0.5;
    const cy = vh * (vw >= 768 ? 0.51 : 0.46);

    // Mede a largura/altura real renderizada da cápsula
    const stageRect = capStage?.getBoundingClientRect();
    const capH = stageRect ? stageRect.height : Math.min(vw * 0.24, 170);
    const capW = stageRect ? stageRect.width : capH * 2.6;

    // Abertura horizontal onde o site aparece "dentro" do tubo da cápsula
    const peekHalfW = Math.min(vw * 0.36, Math.max(capW * 0.68, 150));
    const peekH = capH * 0.9;

    const pSplit = easeInOutCubic(clamp01(t / SPLIT_END));
    const pDive = easeInOutQuart(clamp01((t - HOLD_END) / (DIVE_END - HOLD_END)));

    // 1. Posição das metades fotorrealistas
    const splitX = peekHalfW * pSplit;
    const diveExtraX = (vw * 0.68) * pDive;
    const totalX = splitX + diveExtraX;
    const halfScale = 1 + 0.44 * pDive;
    const halfOpacity = 1 - clamp01((pDive - 0.35) / 0.55);

    if (leftEl) {
      leftEl.style.transform = `translate3d(${(-totalX).toFixed(1)}px, 0, 0) scale(${halfScale.toFixed(3)})`;
      leftEl.style.opacity = halfOpacity.toFixed(3);
    }
    if (rightEl) {
      rightEl.style.transform = `translate3d(${totalX.toFixed(1)}px, 0, 0) scale(${halfScale.toFixed(3)})`;
      rightEl.style.opacity = halfOpacity.toFixed(3);
    }
    if (shadowEl) {
      const shOp = Math.max(0, (1 - pSplit * 0.65) * (1 - pDive * 1.4));
      shadowEl.style.opacity = shOp.toFixed(3);
      shadowEl.style.transform = `scaleX(${(1 + pSplit * 0.9).toFixed(3)})`;
    }

    // 2. Janela/Portal SVG cilíndrica sincronizada exatamente entre as duas metades (sem vazar na emenda)
    // Cresce do centro (0px) encaixada por trás das bordas internas das metades e depois mergulha para 100vw x 100vh
    const overlap = Math.min(10, splitX * 0.25);
    const portalHalfW = splitX > 1 ? splitX + overlap + (vw * 0.56 - splitX) * pDive : 0;
    const portalW = Math.min(vw + 4, portalHalfW * 2);
    const portalH = peekH + (vh + 4 - peekH) * pDive;
    const portalCy = cy + (vh * 0.5 - cy) * pDive;
    const portalX = cx - portalW * 0.5;
    const portalY = portalCy - portalH * 0.5;
    // Cilindro reto encaixado nas metades durante a abertura, arredondando levemente só no início do mergulho
    const portalR = 24 * Math.sin(Math.PI * pDive);
    const rimOpacity = clamp01((pSplit - 0.08) * 1.6) * (1 - clamp01(pDive * 1.6));

    setPortalRect(portalX, portalY, portalW, portalH, portalR, rimOpacity);

    // 3. Site ao vivo dentro da cápsula faz um zoom suave de 0.85 -> 1.0 conforme mergulhamos
    if (shell) {
      const s = 0.85 + 0.04 * pSplit + 0.11 * pDive;
      shell.style.transform = `scale(${s.toFixed(4)})`;
    }

    if (pDive > 0.25 && !root.classList.contains('is-loaded')) {
      root.classList.add('is-loaded');
    }

    if (t >= DIVE_END) {
      cleanup();
      return;
    }

    rafId = window.requestAnimationFrame(animateOpening);
  };

  const startOpening = () => {
    if (phase !== 'loading' || finished) return;
    phase = 'opening';
    if (countEl) countEl.textContent = '100%';
    if (barEl) barEl.style.transform = 'scaleX(1)';
    el.classList.add('is-opening');
    openStart = performance.now();
    rafId = window.requestAnimationFrame(animateOpening);
  };

  const tickLoad = (now: number) => {
    if (finished || phase !== 'loading') return;
    const elapsed = now - startTime;
    const raw = clamp01(elapsed / minLoadMs);
    const eased = easeOutCubic(raw);
    const capped = assetsReady ? eased : Math.min(eased, 0.92);
    const pct = Math.round(capped * 100);

    if (countEl) countEl.textContent = `${String(pct).padStart(2, '0')}%`;
    if (barEl) barEl.style.transform = `scaleX(${capped.toFixed(4)})`;

    if (assetsReady && raw >= 1) {
      startOpening();
      return;
    }

    rafId = window.requestAnimationFrame(tickLoad);
  };

  el.addEventListener('click', skip, { once: true });
  window.addEventListener('keydown', skip, { once: true });

  window.setTimeout(() => {
    if (phase === 'loading' && !finished) startOpening();
  }, maxWaitMs + 350);

  rafId = window.requestAnimationFrame(tickLoad);
}
