import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/scroll';

export function Loader({ onDone, reducedMotion }: { onDone: () => void; reducedMotion: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const state = { v: 0 };
      const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
      const fontsReady = Promise.race([fonts ? fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]);

      // count to 86 while assets resolve, then finish
      const intro = gsap.to(state, {
        v: 86,
        duration: reducedMotion ? 0.4 : 1.6,
        ease: 'power2.out',
        onUpdate: () => {
          if (count.current) count.current.textContent = String(Math.round(state.v)).padStart(3, '0');
          if (bar.current) bar.current.style.transform = `scaleX(${state.v / 100})`;
        },
      });

      Promise.all([fontsReady, intro.then()]).then(() => {
        const tl = gsap.timeline({ onComplete: onDone });
        tl.to(state, {
          v: 100,
          duration: 0.5,
          ease: 'power1.inOut',
          onUpdate: () => {
            if (count.current) count.current.textContent = String(Math.round(state.v)).padStart(3, '0');
            if (bar.current) bar.current.style.transform = `scaleX(${state.v / 100})`;
          },
        });
        if (reducedMotion) {
          tl.to(root.current, { opacity: 0, duration: 0.4 });
        } else {
          tl.to('.loader__inner > *', { yPercent: -120, opacity: 0, duration: 0.8, stagger: 0.05, ease: 'expo.in' }, '+=0.1')
            .to(root.current, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, '-=0.25');
        }
        tl.add(() => { if (root.current) root.current.style.display = 'none'; });
      });
    }, root);
    return () => ctx.revert();
  }, [onDone, reducedMotion]);

  return (
    <div className="loader" ref={root} role="status" aria-live="polite" aria-label="Loading portfolio">
      <div className="loader__inner">
        <span className="mono loader__label">Ahmet Adm — Portfolio</span>
        <span className="loader__count" ref={count}>000</span>
        <span className="mono loader__label">Assembling particles</span>
      </div>
      <div className="loader__track"><div className="loader__bar" ref={bar} /></div>
    </div>
  );
}
