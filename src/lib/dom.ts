export const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Tablet ou celular (mesmo com teclado ou mouse ligado), ou aparelho com pouca memória: fica com a hero leve, sem WebGL. */
export const isLightDevice = () => {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (
    window.matchMedia('(hover: none), (pointer: coarse)').matches ||
    /Android|iPhone|iPad|Mobile/i.test(nav.userAgent) ||
    (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1) || // o iPad se apresenta como Mac
    (nav.deviceMemory ?? 8) <= 4
  );
};
export const isPhone = () => window.matchMedia('(max-width: 767px)').matches;

/** Curvas do design system Dose (iguais às do tokens.css). */
export const EASE = {
  out: [0.23, 1, 0.32, 1] as const,
  inOut: [0.77, 0, 0.175, 1] as const,
  expo: [0.16, 1, 0.3, 1] as const,
  flip: [0.22, 1, 0.36, 1] as const,
};
