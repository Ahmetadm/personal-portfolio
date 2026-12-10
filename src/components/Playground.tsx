import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../lib/scroll';
import { revealFades, revealLines, revealWords } from '../lib/anim';
import { SplitText } from './SplitText';
import { Mess } from './playground/Mess';
import { FixSystem } from './playground/FixSystem';

/** Two small games about the job: untangle a messy setup, or get a broken system flowing again. */
const GAMES = [
  { id: 'mess', label: 'Show me the mess', hint: 'Untangle a client’s problem' },
  { id: 'fix', label: 'Fix the system', hint: 'Get the data flowing again' },
] as const;

export function Playground({ isMobile: _isMobile, reducedMotion }: { isMobile: boolean; reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [game, setGame] = useState<(typeof GAMES)[number]['id']>('mess');

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealWords(root.current!.querySelector('.lab__title'));
      revealLines(root.current);
      revealFades(root.current);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="lab section" id="lab" ref={root} data-shape="lab" data-chapter="Playground" data-idx="04">
      <div className="section__label mono" data-fade>
        <span>node_05</span><span>Playground</span><span className="rule" data-line />
        <span>Interactive</span>
      </div>
      <div className="lab__head">
        <SplitText as="h2" className="lab__title display" text="Got a minute? *Solve something.*" />
        <p className="lab__lede" data-fade>
          Two small games about what I do every day: untangle a messy setup, or get a broken system flowing
          again.
        </p>
      </div>

      <div className="games" role="tablist" aria-label="Games" data-fade>
        {GAMES.map((g) => (
          <button
            key={g.id}
            role="tab"
            aria-selected={game === g.id}
            className={`games__tab ${game === g.id ? 'is-active' : ''}`}
            onClick={() => setGame(g.id)}
            data-cursor
          >
            <span className="games__label">{g.label}</span>
            <span className="games__hint mono">{g.hint}</span>
          </button>
        ))}
      </div>

      {game === 'mess' ? <Mess reducedMotion={reducedMotion} /> : <FixSystem reducedMotion={reducedMotion} />}
    </section>
  );
}
