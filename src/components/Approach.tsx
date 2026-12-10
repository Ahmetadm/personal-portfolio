import { useLayoutEffect, useRef } from 'react';
import { approach } from '../content';
import { gsap } from '../lib/scroll';
import { revealFades, revealLines, revealWords } from '../lib/anim';
import { SplitText } from './SplitText';

/** "How I work" — the problem-solving process drawn as an automation workflow. */
export function Approach({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealWords(root.current!.querySelector('.approach__title'));
      revealLines(root.current);
      revealFades(root.current);
      gsap.from('.node', {
        opacity: 0,
        y: reducedMotion ? 0 : 40,
        duration: 1,
        stagger: 0.12,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.flow', start: 'top 82%' },
      });
      // light the workflow up node by node as you scroll through it
      if (!reducedMotion) {
        gsap.utils.toArray<HTMLElement>('.node').forEach((node) => {
          gsap.to(node, {
            scrollTrigger: {
              trigger: node,
              start: 'top 70%',
              toggleClass: { targets: node, className: 'is-live' },
            },
          });
        });
      }
    }, root);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section className="approach section" id="approach" ref={root} data-shape="cube,galaxy" data-chapter="Approach" data-idx="01">
      <div className="section__label mono" data-fade>
        <span>node_02</span><span>How I work</span><span className="rule" data-line />
        <span>Problem → Solution</span>
      </div>

      <div className="approach__head">
        <SplitText as="h2" className="approach__title display" text="Every project is a *workflow.*" data-shape-avoid />
        <p className="approach__lede" data-fade data-shape-avoid>
          I’m not only a web developer — I’m a problem solver. I start from the problem, not the stack, then
          connect whatever it takes: web, mobile, backend or automation.
        </p>
      </div>

      <ol className="flow" data-shape-avoid>
        {approach.map((a, i) => (
          <li className={`node ${reducedMotion ? 'is-live' : ''}`} key={a.step}>
            <span className="node__port node__port--in" aria-hidden="true" />
            <span className="node__port node__port--out" aria-hidden="true" />
            <span className="mono node__step">
              <i aria-hidden="true">{String(i + 1).padStart(2, '0')}</i>{a.step}
            </span>
            <h3 className="node__title">{a.title}</h3>
            <p className="node__body">{a.body}</p>
            {i < approach.length - 1 && <span className="node__wire" aria-hidden="true"><b /></span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
