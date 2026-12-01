import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

/** Starts smooth scrolling + scroll choreography. Returns the Lenis instance (null when motion is reduced). */
export function initMotion(): Lenis | null {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return null;

  /* ---------- Lenis, driven by the GSAP ticker so ScrollTrigger stays in sync ---------- */
  const lenis = new Lenis({ autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  const mm = gsap.matchMedia();

  /* ---------- #na-loja: the section pins and the gallery slides sideways ---------- */
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    const section = $('[data-store]');
    const gallery = $('[data-gallery]');
    const track = $('[data-track]');
    const bar = $('[data-bar]');
    if (!section || !gallery || !track) return;

    section.classList.add('is-pin');
    gallery.scrollLeft = 0;
    gallery.tabIndex = -1;

    const distance = () =>
      Math.max(0, track.scrollWidth + 2 * parseFloat(getComputedStyle(gallery).paddingLeft) - gallery.clientWidth);
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        // never shorter than 1.5 screens, so the slide stays gentle even when the cards barely overflow
        end: () => `+=${Math.max(distance(), window.innerHeight * 1.5)}`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });
    tl.to(track, { x: () => -distance() }, 0);
    if (bar) tl.to(bar, { scaleX: 1 }, 0);

    return () => {
      section.classList.remove('is-pin');
      gallery.tabIndex = 0;
    };
  });

  /* ---------- Reveals (only for elements still below the fold, so nothing visible flickers) ---------- */
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const isBelowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

    // section labels: the hairline draws itself
    for (const rule of $$('.sec__num .rule')) {
      if (!isBelowFold(rule)) continue;
      gsap.from(rule, {
        scaleX: 0,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: rule, start: 'top 92%', once: true },
      });
    }

    // headings: lines slide up from a mask
    for (const el of $$('[data-split]')) {
      if (!isBelowFold(el)) continue;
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
    }

    for (const el of $$('[data-reveal]')) {
      if (!isBelowFold(el)) continue;
      gsap.from(el, {
        y: 16,
        autoAlpha: 0,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    }

    // list rows (01, 02, 06): stagger up
    for (const list of $$('[data-list]')) {
      if (!isBelowFold(list)) continue;
      gsap.from($$('[data-row]', list), {
        y: 24,
        autoAlpha: 0,
        duration: 0.7,
        stagger: 0.07,
        ease: 'power3.out',
        scrollTrigger: { trigger: list, start: 'top 85%', once: true },
      });
    }

    // photos: clip-path reveal, inner image settles from 1.12 to 1 while scrolling
    for (const ph of $$('[data-photo]')) {
      if (!isBelowFold(ph)) continue;
      gsap.fromTo(
        ph,
        { clipPath: 'inset(100% 0 0 0)' },
        {
          clipPath: 'inset(0% 0 0 0)',
          duration: 1.2,
          ease: 'power4.out',
          scrollTrigger: { trigger: ph, start: 'top 86%', once: true },
        },
      );
      const img = $<HTMLImageElement>('img', ph);
      if (img && !img.hasAttribute('data-parallax')) {
        gsap.fromTo(
          img,
          { scale: 1.12 },
          { scale: 1, ease: 'none', scrollTrigger: { trigger: ph, start: 'top bottom', end: 'center 45%', scrub: true } },
        );
      }
    }

    // facade parallax
    for (const img of $$('[data-parallax]')) {
      const wrap = img.parentElement ?? img;
      gsap.fromTo(
        img,
        { yPercent: -8, scale: 1.18 },
        { yPercent: 8, scale: 1.18, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: true } },
      );
    }

    // chat: the card, then the messages one by one
    for (const chat of $$('[data-chat]')) {
      if (!isBelowFold(chat)) continue;
      gsap
        .timeline({ scrollTrigger: { trigger: chat, start: 'top 75%', once: true } })
        .from(chat, { y: 24, autoAlpha: 0, duration: 0.6, ease: 'power3.out' })
        .from(
          $$('[data-msg]', chat),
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
    }
  });

  ScrollTrigger.sort();
  ScrollTrigger.refresh();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  return lenis;
}
