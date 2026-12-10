import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PlaygroundSim, type Mode } from '../three/PlaygroundSim';
import { gsap } from '../lib/scroll';
import { revealFades, revealLines, revealWords } from '../lib/anim';
import { SplitText } from './SplitText';

const modes: { id: Mode; label: string; hint: string }[] = [
  { id: 'repel', label: 'Repel', hint: 'Push particles away' },
  { id: 'attract', label: 'Attract', hint: 'Pull particles in' },
  { id: 'vortex', label: 'Vortex', hint: 'Spin them into a storm' },
];

function RollLabel({ text }: { text: string }) {
  return (
    <span className="roll" data-text={text}>
      <span>{text}</span>
    </span>
  );
}

export function Playground({ isMobile, reducedMotion }: { isMobile: boolean; reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sim = useRef<PlaygroundSim>();
  const [mode, setMode] = useState<Mode>('repel');
  const [word, setWord] = useState('AHMET');
  const [draft, setDraft] = useState('');

  useEffect(() => {
    const s = new PlaygroundSim(canvas.current!, { isMobile, reducedMotion });
    sim.current = s;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? s.start() : s.stop()), { threshold: 0.05 });
    io.observe(canvas.current!);
    const ro = new ResizeObserver(() => s.resize());
    ro.observe(canvas.current!);
    // re-rasterise once the display font is ready
    document.fonts?.ready.then(() => s.setWord(word));
    return () => { io.disconnect(); ro.disconnect(); s.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, reducedMotion]);

  useEffect(() => { if (sim.current) sim.current.mode = mode; }, [mode]);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealWords(root.current!.querySelector('.lab__title'));
      revealLines(root.current);
      revealFades(root.current);
    }, root);
    return () => ctx.revert();
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = draft.trim();
    if (!w) return;
    setWord(w.toUpperCase());
    sim.current?.setWord(w);
    setDraft('');
  };

  return (
    <section className="lab section" id="lab" ref={root} data-shape="lab" data-chapter="Lab" data-idx="04">
      <div className="section__label mono" data-fade>
        <span>(04)</span><span>Playground</span><span className="rule" data-line />
        <span>Interactive</span>
      </div>
      <div className="lab__head">
        <SplitText as="h2" className="lab__title display" text="Particle *laboratory.*" />
        <p className="lab__lede" data-fade>
          Type a word, then play with it. Every particle is a spring looking for its letter — your cursor
          is the disturbance.
        </p>
      </div>

      <div className="lab__stage" data-cursor-label={mode} data-cursor>
        <canvas ref={canvas} className="lab__canvas" aria-label={`Particles forming the word ${word}`} />
        <span className="lab__corner lab__corner--tl mono" aria-hidden="true">Word / {word}</span>
        <span className="lab__corner lab__corner--tr mono" aria-hidden="true">Mode / {mode}</span>
        <span className="lab__corner lab__corner--bl mono" aria-hidden="true">{isMobile ? 'Drag to interact' : 'Hover · hold to amplify'}</span>
        <span className="lab__corner lab__corner--br mono" aria-hidden="true">{isMobile ? '3,800' : '8,000'} particles</span>
      </div>

      <div className="lab__controls">
        <form className="lab__form" onSubmit={submit}>
          <label className="mono" htmlFor="lab-word">Type a word</label>
          <div className="lab__input">
            <input
              id="lab-word"
              value={draft}
              maxLength={12}
              placeholder={word}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="lab__go" aria-label="Form word" data-cursor>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>

        <div className="lab__group" role="radiogroup" aria-label="Interaction mode">
          <span className="mono lab__group-label">Cursor</span>
          <div className="lab__seg">
            {modes.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={mode === m.id}
                title={m.hint}
                className={`lab__btn ${mode === m.id ? 'is-active' : ''}`}
                onClick={() => setMode(m.id)}
                data-cursor
              >
                <RollLabel text={m.label} />
              </button>
            ))}
          </div>
        </div>

        <div className="lab__group">
          <span className="mono lab__group-label">System</span>
          <div className="lab__seg">
            <button className="lab__btn lab__btn--accent" onClick={() => sim.current?.scatter()} data-cursor>
              <RollLabel text="Scatter" />
            </button>
            <button className="lab__btn" onClick={() => sim.current?.reform()} data-cursor>
              <RollLabel text="Reform" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
