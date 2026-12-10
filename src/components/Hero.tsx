import { useLayoutEffect, useRef } from 'react';
import { site } from '../content';
import { gsap } from '../lib/scroll';
import { SplitText } from './SplitText';

export function Hero({ loaded, reducedMotion }: { loaded: boolean; reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);

  // Intro timeline after the loader
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      if (!loaded) {
        gsap.set('.hero__name .w, .hero__role .w', { yPercent: 115 });
        gsap.set('[data-hero-fade]', { opacity: 0, y: reducedMotion ? 0 : 16 });
        return;
      }
      const d = reducedMotion ? 0.01 : 1;
      gsap
        .timeline({ delay: 0.15 })
        .to('.hero__name .w', { yPercent: 0, duration: 1.6 * d, ease: 'expo.out', stagger: 0.08 })
        .to('.hero__role .w', { yPercent: 0, duration: 1.3 * d, ease: 'expo.out', stagger: 0.035 }, '-=1.25')
        .to('[data-hero-fade]', { opacity: 1, y: 0, duration: 1.2 * d, ease: 'power3.out', stagger: 0.08 }, '-=1');
    }, root);
    return () => ctx.revert();
  }, [loaded, reducedMotion]);

  // Scroll-out: typography drifts apart as the particles leave
  useLayoutEffect(() => {
    if (reducedMotion) return;
    const ctx = gsap.context(() => {
      const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.hero__name', { yPercent: -35, opacity: 0.1, ease: 'none', scrollTrigger: st });
      // Spread the words with transforms, not letter-spacing, so the name never re-wraps
      gsap.to('.hero__name .mask', {
        xPercent: (i: number, _el: Element, all: Element[]) => (i - (all.length - 1) / 2) * 12,
        ease: 'none',
        scrollTrigger: st,
      });
      gsap.to('.hero__role', { yPercent: -80, opacity: 0, ease: 'none', scrollTrigger: st });
      gsap.to('.hero__bottom', { y: -80, opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '40% top' } });
      gsap.to('.hero__video', { yPercent: 18, opacity: 0, ease: 'none', scrollTrigger: st });
    }, root);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section className="hero" id="top" ref={root} data-shape="hero" data-chapter="Index" data-idx="00">
      {site.heroVideo && site.portraitVideo && (
        <div className="hero__video" aria-hidden="true" data-shape-anchor>
          <video
            key={String(reducedMotion)}
            poster={site.portraitVideo.poster}
            autoPlay={!reducedMotion}
            loop
            muted
            playsInline
          >
            {site.portraitVideo.webm && <source src={site.portraitVideo.webm} type="video/webm" />}
            <source src={site.portraitVideo.mp4} type="video/mp4" />
          </video>
        </div>
      )}
      <div className="hero__meta mono" data-hero-fade>
        <span>node_00</span>
        <span>Start</span>
        <span className="hero__meta-line" />
        <span>Open to projects · {site.year}</span>
      </div>

      <h1 className="hero__title">
        <SplitText text={site.name} className="hero__name" data-shape-avoid />
        <span className="hero__dash" data-hero-fade aria-hidden="true">—</span>
        <SplitText className="hero__role" text={site.role} data-shape-avoid />
      </h1>

      <div className="hero__bottom">
        <p className="hero__intro" data-hero-fade>{site.intro}</p>
        <div className="scroll-ind mono" data-hero-fade aria-hidden="true">
          <span>Scroll</span>
          <span className="scroll-ind__track"><span className="scroll-ind__dot" /></span>
          <span>to explore</span>
        </div>
        <div className="hero__hint mono" data-hero-fade>
          <span className="dot-accent" /> Move your cursor through the particles
        </div>
      </div>
    </section>
  );
}
