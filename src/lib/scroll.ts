import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reducedMotion } from './dom';

gsap.registerPlugin(ScrollTrigger);

/**
 * Rolagem suave. A roda do mouse anda de 100 em 100 px e as animações presas ao scroll
 * pulavam junto; com o Lenis a posição desliza entre um passo e outro. No toque o celular
 * segue com a rolagem nativa (já é contínua), e os links do menu deslizam até a seção
 * nos dois. Quem pediu menos movimento no sistema fica com a rolagem nativa.
 */
let lenis: Lenis | null = null;

export function initSmoothScroll() {
  if (reducedMotion()) return;
  lenis = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 1,
    // a folga do header vem do scroll-padding-top do app.css (o Lenis lê sozinho)
    anchors: { duration: 1.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) },
    autoRaf: false,
  });
  // um relógio só: o GSAP move o Lenis e o ScrollTrigger lê a posição no mesmo quadro
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: 1.4, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

/** pula direto para um elemento (sem animação), mantendo o Lenis em dia */
export function jumpTo(el: HTMLElement) {
  if (lenis) lenis.scrollTo(el, { immediate: true, force: true });
  else el.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
}

/** trava a página por baixo do menu em folha */
export function lockScroll(on: boolean) {
  if (!lenis) return;
  if (on) lenis.stop();
  else lenis.start();
}
