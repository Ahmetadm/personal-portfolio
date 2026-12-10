import { useLayoutEffect, useRef } from 'react';
import { site, stack } from '../content';
import { gsap } from '../lib/scroll';
import { revealFades, revealLines, revealWords } from '../lib/anim';
import { SplitText } from './SplitText';

export function Identity({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealWords(root.current!.querySelector('.identity__kicker'));
      revealLines(root.current);
      revealFades(root.current);
      // statement brightens word-by-word as you read it
      gsap.fromTo(
        '.identity__statement .w',
        { opacity: 0.12 },
        {
          opacity: 1,
          stagger: 0.12,
          ease: 'none',
          scrollTrigger: { trigger: '.identity__statement', start: 'top 80%', end: 'bottom 45%', scrub: reducedMotion ? false : 0.6 },
        },
      );
      gsap.from('.stack__row', {
        yPercent: reducedMotion ? 0 : 60,
        opacity: 0,
        duration: 1.1,
        stagger: 0.08,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.stack', start: 'top 85%' },
      });
    }, root);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section className="identity section" id="identity" ref={root} data-shape="identity,helix" data-chapter="Identity" data-idx="01">
      <div className="section__label mono" data-fade>
        <span>node_01</span><span>Identity</span><span className="rule" data-line />
      </div>

      <SplitText as="h2" className="identity__kicker display" text="Who *I* am" data-shape-avoid />

      <SplitText
        as="p"
        className="identity__statement"
        data-shape-avoid
        text="I build *web platforms,* mobile apps and *automations* — whatever solves the problem."
      />

      <div className="identity__grid">
        <div className="identity__aside">
          {site.portraitVideo ? (
            <figure className="portrait portrait--video" data-fade data-shape-anchor>
              {/* reduced motion: just the still frame */}
              <video
                key={String(reducedMotion)}
                poster={site.portraitVideo.poster}
                autoPlay={!reducedMotion}
                loop
                muted
                playsInline
                preload={reducedMotion ? 'none' : 'auto'}
                aria-label={`${site.name} turning scattered apps into one connected workflow`}
              >
                {site.portraitVideo.webm && <source src={site.portraitVideo.webm} type="video/webm" />}
                <source src={site.portraitVideo.mp4} type="video/mp4" />
              </video>
              <figcaption className="mono">{site.name}</figcaption>
            </figure>
          ) : site.portrait && (
            <figure className="portrait" data-fade data-shape-anchor>
              <img src={site.portrait} alt={site.name} loading="lazy" />
              <figcaption className="mono">{site.name}</figcaption>
            </figure>
          )}
          <p className="identity__copy" data-fade data-shape-avoid>
          Strong on both sides of the stack — React and Next.js on the front, NestJS, GraphQL and
          PostgreSQL behind it. I hold a BSc in Computer Science, I’m completing an MSc in Software
          Engineering, I’m a certified Graph Developer, and I lecture in React and Next.js at Brainster.
          </p>
        </div>
        <ul className="stack" aria-label="Core stack" data-shape-avoid>
          {stack.map((s, i) => (
            <li className="stack__row" key={s} data-cursor>
              <span className="mono stack__idx">{String(i + 1).padStart(2, '0')}</span>
              <span className="stack__name">{s}</span>
              <span className="stack__arrow" aria-hidden="true">↗</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
