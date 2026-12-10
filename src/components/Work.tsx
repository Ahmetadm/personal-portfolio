import { useLayoutEffect, useRef } from 'react';
import { projects, type Project } from '../content';
import { gsap } from '../lib/scroll';
import { revealFades, revealLines, revealWords } from '../lib/anim';
import { SplitText } from './SplitText';

function ProjectPanel({ p, reducedMotion }: { p: Project; reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealWords(root.current!.querySelector('.project__title'), { stagger: 0.03, start: 'top 80%' });
      revealLines(root.current);
      revealFades(root.current);
      gsap.from('.project__points li', {
        opacity: 0,
        x: reducedMotion ? 0 : p.align === 'left' ? -24 : 24,
        duration: 1,
        stagger: 0.07,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.project__points', start: 'top 88%' },
      });
      if (!reducedMotion) {
        // giant index drifts at a different speed — depth without cards
        gsap.fromTo('.project__num', { yPercent: 30 }, {
          yPercent: -30, ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      }
    }, root);
    return () => ctx.revert();
  }, [p.align, reducedMotion]);

  return (
    <article
      className={`project project--${p.align} project--${p.id}${p.image ? ' has-media' : ''}`}
      ref={root}
      data-shape={p.shape}
      data-chapter={`Work — ${p.title}`}
      data-idx={`02.${p.index}`}
      aria-labelledby={`${p.id}-title`}
    >
      <span className="project__num" aria-hidden="true">{p.index}</span>

      <div className="project__body" data-shape-avoid>
        <div className="project__meta mono" data-fade>
          <span>run {p.index}/{String(projects.length).padStart(2, '0')}</span>
          <span>{p.kicker}</span>
          <span className="rule" data-line={p.align === 'right' ? 'right' : 'left'} />
        </div>

        <h3 className="project__title display" id={`${p.id}-title`}>
          <SplitText text={p.title} />
          {p.subtitle && (
            <span className="project__subtitle"><SplitText text={`*${p.subtitle.split(' ').join('* *')}*`} /></span>
          )}
        </h3>

        <p className="project__summary" data-fade>{p.summary}</p>

        {p.stats && (
          <dl className="project__stats" data-fade>
            {p.stats.map((s) => (
              <div key={s.label}><dt className="mono">{s.label}</dt><dd>{s.value}</dd></div>
            ))}
          </dl>
        )}

        <div className="project__cols">
          <div>
            <span className="mono project__label" data-fade>{p.listLabel}</span>
            <ol className="project__points">
              {p.points.map((pt, i) => (
                <li key={pt}><span className="mono">{String(i + 1).padStart(2, '0')}</span>{pt}</li>
              ))}
            </ol>
          </div>
          <div className="project__side" data-fade="0.15">
            <span className="mono project__label">Focus</span>
            <ul className="project__tags mono">
              {p.tags.map((t) => <li key={t}>{t}</li>)}
            </ul>
            {p.flow && (
              <div className="mini-flow" aria-label="Workflow">
                {p.flow.map((f, i) => (
                  <span key={f} className="mini-flow__step">
                    <span className="mini-flow__node mono">{f}</span>
                    {i < p.flow!.length - 1 && <span className="mini-flow__wire" aria-hidden="true" />}
                  </span>
                ))}
              </div>
            )}
            {p.note && (
              <p className="project__note"><span className="dot-accent" />{p.note}</p>
            )}
            {p.links && (
              <div className="project__links">
                {p.links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="pill" data-cursor>
                    <span className="mono">{l.label}</span><span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {p.image && (
        <figure className={`project__media device device--${p.bare ? 'bare' : p.kind === 'mobile' ? 'phone' : 'browser'}`} data-fade="0.2" data-shape-anchor>
          {p.kind !== 'mobile' && !p.bare && (
            <div className="device__bar" aria-hidden="true">
              <i /><i /><i />
              <span className="device__url mono">
                {p.links?.find((l) => l.label.includes('.'))?.label ?? p.title}
              </span>
            </div>
          )}
          <div className="device__screen">
            <img src={p.image} alt={`${p.title} screenshot`} loading="lazy" />
          </div>
        </figure>
      )}

      <div className="project__visual-cap mono" aria-hidden="true" data-fade="0.3">
        <span>Fig. {p.index}</span>
        <span>Generative identity — {p.title}</span>
      </div>
    </article>
  );
}

export function Work({ reducedMotion }: { reducedMotion: boolean }) {
  const head = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealWords(head.current!.querySelector('.work__title'), { stagger: 0.06 });
      revealFades(head.current);
      revealLines(head.current);
      if (!reducedMotion) {
        gsap.to('.work__marquee-inner', {
          xPercent: -50, ease: 'none',
          scrollTrigger: { trigger: head.current, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      }
    }, head);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section className="work section" id="work">
      <div className="work__head" ref={head} data-chapter="Work" data-idx="02">
        <div className="section__label mono" data-fade>
          <span>node_03</span><span>Selected Work</span><span className="rule" data-line />
          <span>{String(projects.length).padStart(2, '0')} Projects</span>
        </div>
        <SplitText as="h2" className="work__title display" text="Web, mobile, *automation.*" />
        <div className="work__marquee" aria-hidden="true">
          <div className="work__marquee-inner">
            {[...projects, ...projects, ...projects, ...projects].map((p, i) => (
              <span key={i}>{p.title} <em>✦</em> </span>
            ))}
          </div>
        </div>
      </div>
      {projects.map((p) => <ProjectPanel key={p.id} p={p} reducedMotion={reducedMotion} />)}
    </section>
  );
}
