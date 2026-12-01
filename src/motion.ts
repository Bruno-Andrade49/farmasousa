import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/** GSAP scroll choreography. Corporate UI motion (fade + 16px rise, 450ms) and playful touches only on illustrations. */
export function initMotion() {
  const mm = gsap.matchMedia();

  mm.add({ motion: '(prefers-reduced-motion: no-preference)', still: '(prefers-reduced-motion: reduce)', wide: '(min-width: 1080px)' }, (ctx) => {
    const { motion, wide } = ctx.conditions as { motion: boolean; still: boolean; wide: boolean };

    // Only animate elements still below the fold so nothing already visible flickers when this loads lazily
    const isBelowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

    /** Reveals groups of elements once, in batches, as they enter the viewport. */
    const reveal = (selector: string, opts: { scale?: boolean; stagger?: number } = {}) => {
      const els = $$(selector).filter(isBelowFold);
      if (!els.length) return;
      const from: gsap.TweenVars = motion ? { autoAlpha: 0, y: opts.scale ? 0 : 16, scale: opts.scale ? 0.9 : 1 } : { autoAlpha: 0 };
      gsap.set(els, from);
      ScrollTrigger.batch(els, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: motion ? 0.45 : 0.2,
            ease: opts.scale ? 'back.out(1.4)' : 'power3.out',
            stagger: motion ? (opts.stagger ?? 0.05) : 0,
            overwrite: true,
            clearProps: 'opacity,visibility,transform',
          }),
      });
    };

    reveal('[data-reveal]');
    // below 1080px the four service cards are a sticky stack: they slide over each other instead of fading in
    reveal(wide ? '[data-item]' : '[data-item]:not(.card)');
    reveal('[data-pill]', { scale: true, stagger: 0.04 });
    // from 1080px the steps are driven by the scroll position (main.ts), so they stay put
    if (!wide) reveal('[data-step]');
    reveal('.hours');

    if (!motion) {
      ScrollTrigger.refresh();
      return;
    }

    // services stack: every card that gets covered shrinks 4% and darkens a little per card on top of it
    let unstack = () => {};
    if (!wide) {
      const cards = $$('.bento .card');
      const topOf = (i: number) => 84 + i * 14;
      const covered = cards.map(() => 0);
      const paint = () =>
        cards.forEach((c, i) => {
          let depth = 0;
          for (let j = i + 1; j < cards.length; j++) depth += covered[j];
          c.style.transform = depth ? `scale(${(1 - 0.04 * depth).toFixed(4)})` : '';
          c.style.setProperty('--shade', Math.min(0.4, depth * 0.1).toFixed(3));
        });
      cards.forEach((c, j) => {
        if (!j) return;
        ScrollTrigger.create({
          trigger: c,
          start: () => `top ${topOf(j) + Math.min(c.offsetHeight, 420)}px`,
          end: () => `top ${topOf(j)}px`,
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            covered[j] = self.progress;
            paint();
          },
        });
      });
      unstack = () =>
        cards.forEach((c) => {
          c.style.transform = '';
          c.style.removeProperty('--shade');
        });
    }

    // services: the two chat bubbles arrive one after the other
    for (const box of $$('[data-bubbles]')) {
      if (!isBelowFold(box)) continue;
      const bubbles = $$('[data-bubble]', box);
      gsap.set(bubbles, { autoAlpha: 0, y: 10 });
      ScrollTrigger.create({
        trigger: box,
        start: 'top 85%',
        once: true,
        onEnter: () =>
          gsap.to(bubbles, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power3.out', stagger: 0.7, delay: 0.3, clearProps: 'opacity,visibility,transform' }),
      });
    }

    // how to order: the dashed connectors between the steps draw with the scroll
    for (const seg of $$('[data-seg]')) {
      const li = seg.closest('li');
      if (!li) continue;
      gsap.fromTo(
        seg,
        { clipPath: 'inset(0 0 100% 0)' },
        { clipPath: 'inset(0 0 0% 0)', ease: 'none', scrollTrigger: { trigger: li, start: 'top 70%', end: 'bottom 45%', scrub: true } },
      );
    }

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
    return unstack;
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}

/** Scrubs the hero: the 3D mark follows the scroll progress and the text block rises and fades out in the first half. */
export function bindHeroScroll(setScroll: (v: number) => void) {
  const hero = $('[data-hero]');
  const copy = $('[data-hero-copy]');
  if (!hero) return;
  const span = () => Math.max(1, hero.offsetHeight - window.innerHeight);
  ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => setScroll(self.progress),
  });
  if (copy) {
    gsap.to(copy, {
      y: -60,
      autoAlpha: 0,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: () => `+=${span() * 0.5}`, scrub: true, invalidateOnRefresh: true },
    });
  }
}
