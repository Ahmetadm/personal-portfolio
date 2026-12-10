import { useLayoutEffect, useRef } from 'react';
import { site } from '../content';
import { gsap, scrollToId } from '../lib/scroll';
import { revealFades, revealLines } from '../lib/anim';
import { SplitText } from './SplitText';

export function Contact({ reducedMotion }: { reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealLines(root.current);
      revealFades(root.current);
      gsap.from('.contact__title .w', {
        yPercent: reducedMotion ? 0 : 120,
        opacity: reducedMotion ? 0 : 1,
        rotate: reducedMotion ? 0 : 4,
        duration: 1.6,
        stagger: 0.07,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.contact__title', start: 'top 80%' },
      });
    }, root);
    return () => ctx.revert();
  }, [reducedMotion]);

  const links = [
    { label: 'Email', value: site.contact.email, href: `mailto:${site.contact.email}` },
    { label: 'LinkedIn', value: 'in/ahmetadem', href: site.contact.linkedin },
  ];

  return (
    <section className="contact section" id="contact" ref={root} data-shape="contact" data-chapter="Contact" data-idx="05">
      <div className="section__label mono" data-fade>
        <span>node_06</span><span>Contact</span><span className="rule" data-line />
        <span>Open to new roles</span>
      </div>

      <SplitText as="h2" className="contact__title" text="Got a hard problem? *Let’s solve it.*" data-shape-avoid />

      <ul className="contact__links" data-shape-avoid>
        {links.map((l) => (
          <li key={l.label} data-fade>
            <a
              href={l.href}
              target={l.href.startsWith('http') ? '_blank' : undefined}
              rel="noreferrer"
              data-cursor
            >
              <span className="mono">{l.label}</span>
              <span className="contact__value">{l.value}</span>
              <span className="contact__arrow" aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>

      <footer className="footer mono">
        <span>© {site.year} {site.name}</span>
        <span>Built with React, Three.js & GSAP</span>
        <button onClick={() => scrollToId('top')} data-cursor>Back to top ↑</button>
      </footer>
    </section>
  );
}
