import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/** GSAP scroll choreography: smooth entrance transitions for every section/component + 3D parallax float. */
export function initMotion() {
  const mm = gsap.matchMedia();

  mm.add(
    { motion: '(prefers-reduced-motion: no-preference)', still: '(prefers-reduced-motion: reduce)' },
    (ctx) => {
      const { motion } = ctx.conditions as { motion: boolean; still: boolean };

      // Only animate elements below the fold so visible elements at initial load never flicker
      const isBelowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

      /** Reveals groups of elements once, in batches, as they enter the viewport. */
      const reveal = (
        selector: string,
        opts: { y?: number; scale?: number; duration?: number; stagger?: number; start?: string } = {},
      ) => {
        const els = $$(selector).filter(isBelowFold);
        if (!els.length) return;
        const y = opts.y ?? 22;
        const scale = opts.scale ?? 1;
        gsap.set(els, motion ? { autoAlpha: 0, y, scale } : { autoAlpha: 0 });
        ScrollTrigger.batch(els, {
          start: opts.start ?? 'top 89%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: motion ? (opts.duration ?? 0.6) : 0.2,
              ease: 'power3.out',
              stagger: motion ? (opts.stagger ?? 0.065) : 0,
              overwrite: true,
              clearProps: 'opacity,visibility,transform',
            }),
        });
      };

      // Atalhos (Shortcuts card + staggered items)
      reveal('.quick__grid', { y: 20, scale: 0.985, duration: 0.55 });
      reveal('.quick__grid li', { y: 16, stagger: 0.06, duration: 0.5 });

      // Laboratórios Marquee
      reveal('.labs__head', { y: 18, duration: 0.55 });
      reveal('.marquee__viewport', { y: 20, scale: 0.985, duration: 0.65 });

      // Blocos 3D e superfícies principais
      reveal('.block--mint, .fp-block, .order.block--green, .cta.block--navy', {
        y: 28,
        scale: 0.97,
        duration: 0.72,
        start: 'top 88%',
      });

      // Textos, listas e cards de conteúdo em todas as seções
      reveal('[data-reveal]', { y: 18, duration: 0.55 });
      reveal('[data-item]', { y: 18, stagger: 0.07, duration: 0.55 });
      reveal('#fp-list > li:not(.is-extra), .more, .fp-actions', {
        y: 16,
        stagger: 0.055,
        duration: 0.5,
      });
      reveal('.docs', { y: 24, scale: 0.985, duration: 0.65 });

      // Galeria da loja + avaliação Google
      reveal('.shot', { y: 24, scale: 0.97, stagger: 0.075, duration: 0.6 });
      reveal('.rate', { y: 18, duration: 0.55 });

      // Passos do WhatsApp
      reveal('[data-step]', { y: 18, stagger: 0.08, duration: 0.55 });

      // Horário e FAQ
      reveal('.hours', { y: 24, scale: 0.985, duration: 0.65 });
      reveal('.qa', { y: 16, stagger: 0.055, duration: 0.5 });

      // Rodapé
      reveal('.footer__grid > *, .footer__legal', { y: 18, stagger: 0.06, duration: 0.55, start: 'top 94%' });

      const floatObservers: IntersectionObserver[] = [];
      // 3D objects: ambient float + scroll-scrubbed parallax drift
      if (motion) {
        $$('[data-parallax]').forEach((obj, i) => {
          const trigger = obj.closest<HTMLElement>('.block, .store__head') ?? obj;
          gsap.fromTo(
            obj,
            { yPercent: -10, rotate: -6 },
            {
              yPercent: 10,
              rotate: 6,
              ease: 'none',
              scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
            },
          );
          const img = $<HTMLElement>('[data-float]', obj);
          if (!img) return;
          const dur = 6 + (i % 3);
          const tween = gsap.fromTo(img, { y: -8, rotate: -3 }, { y: 8, rotate: 3, duration: dur, ease: 'sine.inOut', repeat: -1, yoyo: true });
          tween.progress((i * 0.37) % 1);
          tween.pause();
          const io = new IntersectionObserver(([e]) => tween.paused(!e.isIntersecting));
          io.observe(trigger);
          floatObservers.push(io);
        });
      }

      if (!motion) {
        ScrollTrigger.refresh();
        return;
      }
      const stopFloat = () => floatObservers.forEach((io) => io.disconnect());

      ScrollTrigger.refresh();
      return stopFloat;
    },
  );

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}

/** Scrubs the hero: the capsule opens a little more and sinks while the hero scrolls away. */
export function bindHeroScroll(setScroll: (v: number) => void) {
  const hero = $('[data-hero]');
  if (!hero) return;
  ScrollTrigger.create({
    trigger: hero,
    start: 0,
    end: () => `+=${hero.offsetHeight}`,
    scrub: true,
    invalidateOnRefresh: true,
    onUpdate: (self) => setScroll(self.progress),
  });
}
