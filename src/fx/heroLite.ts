import type { HeroScene } from './hero3d';

/**
 * Cápsula da hero em aparelho com pouca memória: a mesma peça do WebGL, em quatro imagens prontas
 * (scripts/render-hero-layers.mjs). Só mexe em transform e opacity, então roda inteira no
 * compositor: sem three.js, sem shaders para compilar e sem tela cheia redesenhada a cada quadro.
 */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// as medidas do modelo em hero3d.ts: a cápsula girada ocupa 90% da caixa do pôster
const TILT = 0.62;
const BOX_W = 3 * Math.sin(TILT) + 1.3 * Math.cos(TILT);
const BOX_H = 3 * Math.cos(TILT) + 1.3 * Math.sin(TILT);
const AX = Math.sin(TILT);
const AY = Math.cos(TILT);

const LAYERS = ['cloud', 'glass-empty', 'glass', 'cap'] as const;

export async function mountHeroLite(art: HTMLElement): Promise<HeroScene> {
  const host = document.createElement('div');
  host.className = 'hero-lite';
  const imgs = LAYERS.map((name) => {
    const img = new Image();
    const cloud = name === 'cloud';
    const [lg, sm] = cloud ? [1000, 640] : [720, 460];
    img.alt = '';
    img.decoding = 'async';
    img.className = `hero-lite__${name}`;
    img.sizes = cloud ? '(min-width: 768px) 900px, 160vw' : '(min-width: 768px) 460px, 70vw';
    img.srcset = `/3d/hero-${name}-${sm}.webp ${sm}w, /3d/hero-${name}-${lg}.webp ${lg}w`;
    host.append(img);
    return img;
  });
  // se alguma imagem falhar, quem chamou fica com o pôster parado
  await Promise.all(imgs.map((i) => i.decode()));
  const [cloud, , glass, cap] = imgs;
  const base = [imgs[1], glass];
  art.prepend(host);

  let unit = 0; // px por unidade do modelo
  let target = 0;
  let prog = 0;
  let raf = 0;
  let last = 0;

  const draw = () => {
    const open = smooth(0.02, 0.28, prog);
    const leave = smooth(0.4, 0.75, prog);
    const fall = smooth(0.6, 0.95, prog);
    const c = (open * 1.25 + leave * 5) * unit;
    const b = (open + leave * 5) * unit;
    host.style.rotate = `${(open * 30).toFixed(2)}deg`;
    cap.style.transform = `translate3d(${(AX * c).toFixed(1)}px, ${(-AY * c).toFixed(1)}px, 0)`;
    for (const el of base) el.style.transform = `translate3d(${(-AX * b).toFixed(1)}px, ${(AY * b).toFixed(1)}px, 0)`;
    glass.style.opacity = (1 - smooth(0.1, 0.26, prog)).toFixed(3);
    cloud.style.opacity = (smooth(0.08, 0.2, prog) * (1 - smooth(0.8, 0.95, prog))).toFixed(3);
    // a nuvem cresce e depois desce junto com a chegada dos serviços (o host está girado 30 graus)
    cloud.style.transform = `translate3d(${(fall * 1.5 * unit).toFixed(1)}px, ${(fall * 2.6 * unit).toFixed(1)}px, 0) scale(${(0.3 + 0.7 * smooth(0.06, 0.5, prog)).toFixed(4)})`;
  };
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    prog += (target - prog) * Math.min(1, dt * 8);
    if (Math.abs(target - prog) < 0.0008) prog = target;
    draw();
    // parada, não gasta nada
    raf = prog === target ? 0 : requestAnimationFrame(frame);
  };
  const ro = new ResizeObserver(() => {
    unit = Math.min((art.clientWidth * 0.9) / BOX_W, (art.clientHeight * 0.9) / BOX_H);
    draw();
  });
  ro.observe(art);

  return {
    setProgress: (p) => {
      target = p;
      if (raf || prog === target) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    wake: () => host.classList.add('is-awake'),
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.remove();
    },
  };
}
