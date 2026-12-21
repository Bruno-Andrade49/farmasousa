import type { HeroScene } from './hero3d';
import { capsulePath } from './heroPath';

/**
 * Hero em aparelho com pouca memória: o próprio pôster faz o caminho da cápsula (heroPath.ts),
 * só com transform. Sem three.js; a única diferença é que ela desliza em vez de girar no eixo.
 */
const TILT = 0.62;
const BOX_W = 3 * Math.sin(TILT) + 1.3 * Math.cos(TILT);
const BOX_H = 3 * Math.cos(TILT) + 1.3 * Math.sin(TILT);

export function mountHeroLite(art: HTMLElement, poster: HTMLElement, stage: HTMLElement): HeroScene {
  let target = 0;
  let prog = 0;
  let raf = 0;
  let last = 0;
  const draw = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const from = {
      x: art.offsetLeft + art.offsetWidth / 2,
      y: art.offsetTop + art.offsetHeight / 2,
      len: 3 * Math.min((art.clientWidth * 0.9) / BOX_W, (art.clientHeight * 0.9) / BOX_H),
    };
    const c = capsulePath(prog, w, h, from);
    poster.style.transform = `translate3d(${(c.x - from.x).toFixed(1)}px, ${(c.y - from.y).toFixed(1)}px, 0) rotate(${(c.turn * (90 - (TILT * 180) / Math.PI)).toFixed(2)}deg) scale(${(c.len / from.len).toFixed(4)})`;
  };
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    prog += (target - prog) * Math.min(1, dt * 14);
    if (Math.abs(target - prog) < 0.0005) prog = target;
    draw();
    raf = prog === target ? 0 : requestAnimationFrame(frame); // parada, não gasta nada
  };
  const ro = new ResizeObserver(draw);
  ro.observe(art);
  return {
    setProgress: (p) => {
      target = p;
      if (raf || prog === target) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    wake: () => {},
    hold: () => {},
    relayout: draw,
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      poster.style.transform = '';
    },
  };
}
