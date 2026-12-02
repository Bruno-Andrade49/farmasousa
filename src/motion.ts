import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/** GSAP scroll choreography: fade + 16px rise for content, and floating / parallax / slow spin for the 3D objects. */
export function initMotion() {
  const mm = gsap.matchMedia();

  mm.add({ motion: '(prefers-reduced-motion: no-preference)', still: '(prefers-reduced-motion: reduce)', wide: '(min-width: 1080px)' }, (ctx) => {
    const { motion, wide } = ctx.conditions as { motion: boolean; still: boolean; wide: boolean };

    // Only animate elements still below the fold so nothing already visible flickers when this loads lazily
    const isBelowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

    /** Reveals groups of elements once, in batches, as they enter the viewport. */
    const reveal = (selector: string, opts: { stagger?: number } = {}) => {
      const els = $$(selector).filter(isBelowFold);
      if (!els.length) return;
      gsap.set(els, motion ? { autoAlpha: 0, y: 16 } : { autoAlpha: 0 });
      ScrollTrigger.batch(els, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            duration: motion ? 0.45 : 0.2,
            ease: 'power3.out',
            stagger: motion ? (opts.stagger ?? 0.06) : 0,
            overwrite: true,
            clearProps: 'opacity,visibility,transform',
          }),
      });
    };

    reveal('[data-reveal]');
    reveal('[data-item]');
    // from 1080px the steps are driven by the scroll position (main.ts), so they stay put
    if (!wide) reveal('[data-step]');
    reveal('.hours');

    const floatObservers: IntersectionObserver[] = [];
    // 3D objects: they float in place (ambient) and, scrubbed by the scroll, drift vertically and turn a little
    if (motion) {
      $$('[data-parallax]').forEach((obj, i) => {
        const trigger = obj.closest<HTMLElement>('.block, .store__head') ?? obj;
        gsap.fromTo(
          obj,
          { yPercent: -10, rotate: -6 },
          { yPercent: 10, rotate: 6, ease: 'none', scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } },
        );
        const img = $<HTMLElement>('[data-float]', obj);
        if (!img) return;
        const dur = 6 + (i % 3);
        const tween = gsap.fromTo(img, { y: -8, rotate: -3 }, { y: 8, rotate: 3, duration: dur, ease: 'sine.inOut', repeat: -1, yoyo: true });
        tween.progress((i * 0.37) % 1);
        tween.pause();
        // only the objects on screen float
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

    // the phone: card first, then each message; the pharmacy "types" before answering
    // (from 1080px the conversation follows the scrolled step instead: see main.ts)
    for (const phone of wide ? [] : $$('[data-chat]')) {
      if (!isBelowFold(phone)) continue;
      const msgs = $$('[data-msg]', phone);
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(phone, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' });
      msgs.forEach((msg, i) => {
        const typing = $('.typing', msg);
        const at = i === 0 ? '+=0.1' : '+=0.45';
        tl.fromTo(msg, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power3.out' }, at);
        if (typing) {
          tl.set(typing, { autoAlpha: 1 }).to(typing, { autoAlpha: 0, duration: 0.15, ease: 'power1.in' }, '+=0.9');
        }
      });
      ScrollTrigger.create({ trigger: phone, start: 'top 75%', once: true, onEnter: () => tl.play() });
    }

    ScrollTrigger.refresh();
    return stopFloat;
  });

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
