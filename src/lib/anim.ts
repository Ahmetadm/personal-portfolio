import { gsap } from './scroll';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Masked word rise for any element containing SplitText words. */
export function revealWords(el: Element | null, opts: { delay?: number; start?: string; stagger?: number } = {}) {
  if (!el) return;
  const words = el.querySelectorAll('.w');
  if (reduced()) {
    gsap.from(words, { opacity: 0, duration: 0.8, scrollTrigger: { trigger: el, start: opts.start ?? 'top 85%' } });
    return;
  }
  gsap.from(words, {
    yPercent: 115,
    rotate: 3,
    duration: 1.3,
    ease: 'expo.out',
    stagger: opts.stagger ?? 0.045,
    delay: opts.delay ?? 0,
    scrollTrigger: { trigger: el, start: opts.start ?? 'top 85%' },
  });
}

/** Hairlines drawing across the layout. */
export function revealLines(scope: Element | null) {
  if (!scope) return;
  scope.querySelectorAll('[data-line]').forEach((line) => {
    gsap.from(line, {
      scaleX: 0,
      transformOrigin: (line as HTMLElement).dataset.line === 'right' ? 'right center' : 'left center',
      duration: reduced() ? 0.01 : 1.6,
      ease: 'expo.inOut',
      scrollTrigger: { trigger: line, start: 'top 92%' },
    });
  });
}

/** Small fades for labels and paragraphs. */
export function revealFades(scope: Element | null) {
  if (!scope) return;
  scope.querySelectorAll('[data-fade]').forEach((el) => {
    gsap.from(el, {
      opacity: 0,
      y: reduced() ? 0 : 24,
      duration: 1.2,
      ease: 'power3.out',
      delay: Number((el as HTMLElement).dataset.fade) || 0,
      scrollTrigger: { trigger: el, start: 'top 90%' },
    });
  });
}
