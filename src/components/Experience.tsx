import { useLayoutEffect, useRef } from 'react';
import { credentials, experience } from '../content';
import { gsap } from '../lib/scroll';
import { revealFades, revealLines, revealWords } from '../lib/anim';
import { SplitText } from './SplitText';

export function Experience({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealWords(root.current!.querySelector('.exp__title'));
      revealLines(root.current);
      revealFades(root.current);
      root.current!.querySelectorAll('.exp__row').forEach((row) => {
        revealWords(row.querySelector('.exp__name'), { start: 'top 88%', stagger: 0.06 });
      });
      if (!reducedMotion) {
        gsap.fromTo('.exp__spine-fill', { scaleY: 0 }, {
          scaleY: 1, ease: 'none',
          scrollTrigger: { trigger: '.exp__list', start: 'top 70%', end: 'bottom 60%', scrub: true },
        });
      }
    }, root);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section className="exp section" id="experience" ref={root} data-shape="experience,wave" data-chapter="Experience" data-idx="03">
      <div className="section__label mono" data-fade>
        <span>node_04</span><span>Experience</span><span className="rule" data-line />
        <span>Since 2019</span>
      </div>
      <div className="exp__intro">
        <SplitText as="h2" className="exp__title display" text="Building, leading, *teaching.*" />
        <p className="exp__lede" data-fade>
          Full-stack product work since 2019: owning modules end to end, mentoring junior developers and
          interns, and teaching the next generation of front-end developers.
        </p>
      </div>

      <div className="exp__list">
        <span className="exp__spine" aria-hidden="true"><span className="exp__spine-fill" /></span>
        <ol>
          {experience.map((e) => (
            <li className="exp__row" key={e.index} data-cursor>
              <span className="rule exp__rule" data-line />
              <span className="mono exp__idx">{e.period}</span>
              <h3 className="exp__name">
                <SplitText text={e.company} />
                <span className="exp__role" data-fade="0.05">{e.role}</span>
              </h3>
              <p className="exp__body" data-fade="0.1">{e.body}</p>
              <ul className="exp__tags mono" data-fade="0.2">
                {e.tags.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </div>

      <div className="creds">
        {credentials.map((c) => (
          <div className="creds__col" key={c.label} data-fade>
            <span className="mono creds__label">{c.label}</span>
            <ul>
              {c.items.map((it) => <li key={it}>{it}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
