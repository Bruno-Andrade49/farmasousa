/**
 * Componente Marquee infinito para o carrossel de marcas de laboratórios.
 * Implementação nativa em TypeScript + CSS inspirada no componente shadcn Marquee:
 * - Suporta `pauseOnHover`, `direction` ('left' | 'right') e `speed` (segundos)
 * - Duplica o grupo de marcas automaticamente no DOM com `aria-hidden="true"` para loop sem emenda
 * - Pausa automaticamente quando fora da viewport (IntersectionObserver) para economizar bateria/GPU
 * - Respeita `prefers-reduced-motion: reduce` (exibe grade estática limpa)
 */

export interface MarqueeConfig {
  pauseOnHover?: boolean;
  direction?: 'left' | 'right';
  speed?: number;
}

export function initMarquees(): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const roots = document.querySelectorAll<HTMLElement>('[data-marquee]');

  roots.forEach((root) => {
    const track = root.querySelector<HTMLElement>('[data-marquee-track]');
    const group = root.querySelector<HTMLElement>('[data-marquee-group]');
    if (!track || !group) return;

    const pauseOnHover = root.dataset.pauseOnHover !== 'false';
    const direction: MarqueeConfig['direction'] = root.dataset.direction === 'right' ? 'right' : 'left';
    const speed = Number(root.dataset.speed) || 34;

    root.style.setProperty('--duration', `${speed}s`);
    root.classList.toggle('is-pause-hover', pauseOnHover);
    root.classList.toggle('is-reverse', direction === 'right');

    if (reduced) return;

    // Clona o grupo uma vez para deslocamento contínuo de 0% -> -50%
    if (!track.querySelector('[data-marquee-clone]')) {
      const clone = group.cloneNode(true) as HTMLElement;
      clone.removeAttribute('data-marquee-group');
      clone.setAttribute('data-marquee-clone', '');
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('img').forEach((img) => img.setAttribute('alt', ''));
      track.appendChild(clone);
    }

    // Pausa animação quando fora da tela
    const io = new IntersectionObserver(
      ([entry]) => {
        root.classList.toggle('is-offscreen', !entry.isIntersecting);
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(root);
  });
}
