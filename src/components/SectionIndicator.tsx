import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from '../lib/scroll';

/** Fixed editorial marker: current chapter + overall progress. */
export function SectionIndicator() {
  const [label, setLabel] = useState({ idx: '00', name: 'Index' });
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'));
    const triggers = sections.map((el) =>
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => {
          if (self.isActive) setLabel({ idx: el.dataset.idx ?? '00', name: el.dataset.chapter ?? '' });
        },
      }),
    );
    const progress = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        if (bar.current) bar.current.style.transform = `scaleY(${self.progress})`;
      },
    });
    return () => {
      triggers.forEach((t) => t.kill());
      progress.kill();
    };
  }, []);

  return (
    <>
      <div className="chapter mono" aria-hidden="true">
        <span className="chapter__idx" key={label.idx}>{label.idx}</span>
        <span className="chapter__sep" />
        <span className="chapter__name" key={label.name}>{label.name}</span>
      </div>
      <div className="progress" aria-hidden="true"><div ref={bar} className="progress__bar" /></div>
    </>
  );
}
