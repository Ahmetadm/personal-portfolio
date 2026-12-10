import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
const velocityListeners = new Set<(v: number) => void>();

/** Smooth scrolling synced to GSAP's ticker (skipped for reduced motion). */
export function initScroll(reducedMotion: boolean) {
  if (reducedMotion || lenis) return;
  lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
  lenis.on('scroll', (l: Lenis) => {
    ScrollTrigger.update();
    velocityListeners.forEach((fn) => fn(l.velocity));
  });
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function onScrollVelocity(fn: (v: number) => void) {
  velocityListeners.add(fn);
  // native fallback when Lenis is off
  let lastY = window.scrollY;
  const native = () => {
    if (lenis) return;
    fn(window.scrollY - lastY);
    lastY = window.scrollY;
  };
  window.addEventListener('scroll', native, { passive: true });
  return () => {
    velocityListeners.delete(fn);
    window.removeEventListener('scroll', native);
  };
}

export function scrollToId(id: string, immediate = false) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { immediate, duration: 1.8 });
  else el.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
}

export function lockScroll(lock: boolean) {
  if (lenis) (lock ? lenis.stop() : lenis.start());
  document.documentElement.classList.toggle('is-locked', lock);
}

export { gsap, ScrollTrigger };
