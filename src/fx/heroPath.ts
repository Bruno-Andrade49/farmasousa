/**
 * O caminho da cápsula entre a hero e os serviços, em pixels da tela da hero.
 * Ela sai da pose do pôster, deita e cresce no centro; quando a seção seguinte chega por baixo,
 * rola para cima junto com ela (no celular, com um respiro entre as duas), sem escorregar, como se desenrolasse a página.
 */
export const SCROLL = 1.5; // quanto a hero fica presa, em alturas de tela (.hero.is-journey::after no app.css)
export const OVERLAP = 0.85; // quanto a seção seguinte sobe por cima dela (margin-top no app.css)
export const RATIO = 1.3 / 3; // diâmetro / comprimento da cápsula

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** mínimo sem quina: a cápsula não dá tranco quando a seção encosta nela */
const softMin = (a: number, b: number, k: number) => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
};

export interface Pose {
  x: number;
  y: number;
  /** comprimento em px */
  len: number;
  /** 0 = inclinada como no pôster, 1 = deitada */
  turn: number;
  /** giro no próprio eixo, em radianos */
  roll: number;
}

export function capsulePath(p: number, w: number, h: number, from: { x: number; y: number; len: number }): Pose {
  const turn = smooth(0, 0.42, p);
  const len1 = Math.min(w * 0.84, h * 0.66);
  const d1 = len1 * RATIO;
  const start = 1 - OVERLAP / SCROLL; // quando a seção aponta embaixo
  const sectionTop = h * (1 - (OVERLAP * (p - start)) / (1 - start));
  const rest = h * 0.54;
  const pushed = sectionTop - d1 / 2 + (w < 768 ? -48 : 50);
  const y1 = softMin(rest, pushed, h * 0.08);
  const y0 = softMin(rest, 1e6, h * 0.08);
  return {
    x: from.x + (w / 2 - from.x) * turn,
    y: from.y + (y1 - from.y) * turn,
    len: from.len + (len1 - from.len) * turn,
    turn,
    roll: turn * 0.9 + (y0 - y1) / (d1 / 2),
  };
}
