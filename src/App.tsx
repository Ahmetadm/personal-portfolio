import { useCallback, useEffect, useRef, useState } from 'react';
import type { ShapeName } from './content';
import type { ParticleField } from './three/ParticleField';
import { initScroll, onScrollVelocity, ScrollTrigger } from './lib/scroll';
import { useIsMobile, useReducedMotion } from './hooks/useMedia';
import { Loader } from './components/Loader';
import { Header } from './components/Header';
import { Cursor } from './components/Cursor';
import { SectionIndicator } from './components/SectionIndicator';
import { Hero } from './components/Hero';
import { Identity } from './components/Identity';
import { Approach } from './components/Approach';
import { Work } from './components/Work';
import { Experience } from './components/Experience';
import { Playground } from './components/Playground';
import { Contact } from './components/Contact';

export default function App() {
  const reducedMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [loaded, setLoaded] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<ParticleField>();

  const revealed = useRef(false);

  // The persistent background particle field. three.js is loaded on demand so the page
  // (and its text) paints first; if the loader finished before it arrived, fade it in now.
  useEffect(() => {
    let f: ParticleField | undefined;
    let off = () => {};
    let cancelled = false;
    import('./three/ParticleField').then(({ ParticleField }) => {
      if (cancelled) return;
      try {
        f = new ParticleField(canvas.current!, { reducedMotion, isMobile });
      } catch {
        document.documentElement.classList.add('no-webgl');
        return;
      }
      field.current = f;
      off = onScrollVelocity((v) => f!.setScrollVelocity(v));
      if (revealed.current) f.reveal(0);
    });
    return () => { cancelled = true; off(); f?.dispose(); field.current = undefined; };
  }, [reducedMotion, isMobile]);

  useEffect(() => { initScroll(reducedMotion); }, [reducedMotion]);

  // Each [data-shape] block asks the field to morph while it's centred on screen.
  // A comma-separated list ("a,b,c") steps through its shapes as the block scrolls by.
  // Neighbouring zones overlap, so on every change pick the active block nearest (or
  // containing) the viewport centre — otherwise scrolling back up leaves the field on
  // the lower section's shape.
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-shape]'));
    const shapes = els.map((el) => el.dataset.shape!.split(',').map((s) => s.trim()) as ShapeName[]);
    // Filled before any trigger can fire: ScrollTrigger.create may call onToggle immediately
    const triggers: ScrollTrigger[] = [];
    const sync = () => {
      const mid = window.innerHeight / 2;
      let best = -1, bestDist = Infinity;
      triggers.forEach((t, i) => {
        if (!t.isActive) return;
        const r = els[i].getBoundingClientRect();
        const d = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0;
        if (d < bestDist) { bestDist = d; best = i; }
      });
      if (best < 0) return;
      const list = shapes[best];
      // a block with an image keeps its formation behind [data-shape-anchor], clear of [data-shape-avoid]
      const anchor = els[best].querySelector<HTMLElement>('[data-shape-anchor]');
      const avoid = Array.from(els[best].querySelectorAll<HTMLElement>('[data-shape-avoid]'));
      field.current?.morphTo(list[Math.min(list.length - 1, Math.floor(triggers[best].progress * list.length))], anchor, avoid);
    };
    els.forEach((el) =>
      triggers.push(ScrollTrigger.create({ trigger: el, start: 'top 60%', end: 'bottom 40%', onToggle: sync, onUpdate: sync })),
    );
    return () => triggers.forEach((t) => t.kill());
  }, [reducedMotion, isMobile]);

  const onLoaded = useCallback(() => {
    setLoaded(true);
    document.documentElement.classList.add('is-loaded');
    revealed.current = true;
    field.current?.reveal(0);
    ScrollTrigger.refresh();
  }, []);

  return (
    <>
      <canvas ref={canvas} className="field" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <Loader onDone={onLoaded} reducedMotion={reducedMotion} />
      <Cursor />
      <Header reducedMotion={reducedMotion} />
      <SectionIndicator />
      <main>
        <Hero loaded={loaded} reducedMotion={reducedMotion} />
        <Identity reducedMotion={reducedMotion} />
        <Approach reducedMotion={reducedMotion} />
        <Work reducedMotion={reducedMotion} />
        <Experience reducedMotion={reducedMotion} />
        <Playground isMobile={isMobile} reducedMotion={reducedMotion} />
        <Contact reducedMotion={reducedMotion} />
      </main>
    </>
  );
}
