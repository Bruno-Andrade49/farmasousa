import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);

const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

export function initMotion(hero: { intro: { value: number }; scroll: { value: number } }) {
  const mm = gsap.matchMedia();

  mm.add({ motion: '(prefers-reduced-motion: no-preference)' }, (ctx) => {
    const { motion } = ctx.conditions as { motion: boolean };
    if (!motion) {
      hero.intro.value = 1;
      return;
    }

    // #inicio — hero scroll-out (scrub) drives the 3D model
    gsap
      .timeline({ scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: 0.6 } })
      .to(hero.scroll, { value: 1, ease: 'none' }, 0);

    // Only animate elements still below the fold so nothing already visible flickers when lazy-loaded
    const isBelowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

    const splitReveal = (el: HTMLElement) => {
      if (!isBelowFold(el)) return;
      SplitText.create(el, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'split-line',
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 105,
            duration: 0.8,
            stagger: 0.08,
            ease: 'power4.out',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
          });
        },
      });
    };

    const fadeReveal = (el: HTMLElement) => {
      if (!isBelowFold(el)) return;
      gsap.from(el, {
        y: 16,
        autoAlpha: 0,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    };

    const groupReveal = (trigger: Element, items: Element[], opts: gsap.TweenVars = {}) => {
      if (!isBelowFold(trigger)) return;
      gsap.from(items, {
        y: 20,
        autoAlpha: 0,
        duration: 0.6,
        stagger: 0.07,
        ease: 'power3.out',
        scrollTrigger: { trigger, start: 'top 82%', once: true },
        ...opts,
      });
    };

    const chatReveal = (el: Element) => {
      if (!isBelowFold(el)) return;
      const msgs = $$('[data-msg]', el);
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: 'top 75%', once: true } })
        .from(el, { y: 24, autoAlpha: 0, duration: 0.6, ease: 'power3.out' })
        .from(
          msgs,
          {
            y: 10,
            scale: 0.96,
            autoAlpha: 0,
            duration: 0.35,
            ease: 'power3.out',
            stagger: 0.28,
            transformOrigin: (_i: number, msg: Element) => (msg.classList.contains('msg--out') ? 'bottom right' : 'bottom left'),
          },
          0.3,
        );
    };

    const facadeReveal = (el: Element) => {
      if (!isBelowFold(el)) return;
      const lines = $$('.facade__lines path', el);
      gsap
        .timeline({ scrollTrigger: { trigger: el, start: 'top 80%', once: true } })
        .from(lines, { drawSVG: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.06 })
        .from(
          $$('.facade__fill > *, .facade__logo, .facade text', el),
          { autoAlpha: 0, duration: 0.5, ease: 'power1.out', stagger: 0.03 },
          0.6,
        );
    };

    const nodes = $$('[data-split], [data-reveal], .rows, .fp__list, .steps, [data-chat], .facade, .visit__hours');
    for (const el of nodes) {
      if (el.classList.contains('hero__title')) continue;
      if (el.matches('[data-split]')) splitReveal(el);
      else if (el.matches('[data-reveal]')) fadeReveal(el);
      else if (el.matches('.rows')) groupReveal(el, $$('[data-row]', el));
      else if (el.matches('.fp__list')) groupReveal(el, [...el.children], { stagger: 0.04, y: 12 });
      else if (el.matches('.steps')) groupReveal(el, $$('[data-step]', el), { stagger: 0.1 });
      else if (el.matches('[data-chat]')) chatReveal(el);
      else if (el.matches('.facade')) facadeReveal(el);
      else if (el.matches('.visit__hours')) fadeReveal(el);
    }

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  });
}
