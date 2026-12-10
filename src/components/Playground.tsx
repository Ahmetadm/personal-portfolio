import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap, scrollToId } from '../lib/scroll';
import { revealFades, revealLines, revealWords } from '../lib/anim';
import { site } from '../content';
import { SplitText } from './SplitText';

/**
 * "Show me the mess" — the visitor picks a problem that sounds like theirs, sees it as a
 * knot of tools with crossed wires, and untangles it (or lets me). Once no wires cross,
 * the system snaps into shape and the plan, a real project as proof, and a contact link appear.
 */

type Pt = { x: number; y: number };

// one clean, crossing-free shape every problem resolves into: in → two paths → hub → two paths → out
const CLEAN: Pt[] = [
  { x: 0.1, y: 0.5 }, { x: 0.3, y: 0.2 }, { x: 0.3, y: 0.8 }, { x: 0.51, y: 0.5 },
  { x: 0.71, y: 0.2 }, { x: 0.71, y: 0.8 }, { x: 0.9, y: 0.5 },
];
const EDGES: [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [1, 4], [2, 5]];

interface Problem {
  id: string;
  title: string;
  nodes: string[]; // in CLEAN order: 0 = where it starts, 3 = the hub, 6 = where it should end up
  fix: string;
  steps: string[];
  stack: string[];
  proof: { label: string; target: string };
}

const PROBLEMS: Problem[] = [
  {
    id: 'paper',
    title: 'We retype paper forms by hand',
    nodes: ['Paper forms', 'Scanner', 'Operator', 'AI reader', 'Validation', 'Review queue', 'Your system'],
    fix: 'AI reads the documents, checks the data and hands it to your system. People only look at what the AI isn’t sure about.',
    steps: ['Map the documents and the fields that matter', 'AI reading with Gemini, plus validation rules', 'A review queue for the uncertain cases'],
    stack: ['Gemini · Vertex AI', 'Python', 'React'],
    proof: { label: 'Bank Slips — AI data entry for a bank', target: 'slips' },
  },
  {
    id: 'leads',
    title: 'Leads get lost between our tools',
    nodes: ['Website form', 'Inbox', 'Spreadsheet', 'Automation', 'CRM', 'Slack', 'Sales team'],
    fix: 'One automated flow: every lead lands in the CRM, the right person hears about it, and nobody copies anything by hand.',
    steps: ['Find where leads leak today', 'Connect the tools with n8n', 'Alerts and a fallback so nothing drops'],
    stack: ['n8n', 'HubSpot', 'Webhooks'],
    proof: { label: 'LUNEX — website wired to Classe and HubSpot', target: 'lunex' },
  },
  {
    id: 'legacy',
    title: 'Our internal system is outdated',
    nodes: ['Your team', 'Excel exports', 'Email approvals', 'New platform', 'Database', 'Print jobs', 'Your clients'],
    fix: 'A new platform built around how your team really works, moved over step by step without stopping the business.',
    steps: ['Map the real workflow, not the org chart', 'A modern platform in React and NestJS', 'Migrate in stages, shipped with Docker'],
    stack: ['React', 'NestJS', 'Docker'],
    proof: { label: 'Holzer — rebuilding a print house’s client system', target: 'holzer' },
  },
  {
    id: 'slow',
    title: 'Our platform is slow and hard to change',
    nodes: ['Users', 'Web app', 'Mobile', 'API', 'Database', 'Cache', 'Reports'],
    fix: 'Untangle the architecture, fix what’s actually slow, and make new features cheap to add again.',
    steps: ['Measure where the time really goes', 'Refactor into clean, testable modules', 'Ship faster, with confidence'],
    stack: ['React', 'NestJS', 'GraphQL', 'PostgreSQL'],
    proof: { label: 'Pabau — modular services for clinic software', target: 'pabau' },
  },
  {
    id: 'app',
    title: 'We have an idea for an app',
    nodes: ['Your idea', 'Design', 'First users', 'iOS app', 'Backend', 'Feedback', 'App Store'],
    fix: 'From idea to the App Store: a focused first version people can try, then better with every round of feedback.',
    steps: ['Shape the smallest version worth shipping', 'Design and build it for iOS', 'Launch, measure, improve'],
    stack: ['iOS', 'Backend', 'Analytics'],
    proof: { label: 'Pounce — 5K+ downloads, 4.6★ on the App Store', target: 'pounce' },
  },
];

const cross = (a: Pt, b: Pt, c: Pt, d: Pt) => {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};

/** Indexes of edges that cross another edge (edges sharing a node never count). */
function crossings(pos: Pt[]) {
  const bad = new Set<number>();
  for (let i = 0; i < EDGES.length; i++)
    for (let j = i + 1; j < EDGES.length; j++) {
      const [a, b] = EDGES[i], [c, d] = EDGES[j];
      if (a === c || a === d || b === c || b === d) continue;
      if (cross(pos[a], pos[b], pos[c], pos[d])) { bad.add(i); bad.add(j); }
    }
  return bad;
}

/** A knot: the nodes on a loose ring in shuffled order, retried until it's properly tangled. */
function tangle(): Pt[] {
  for (;;) {
    const order = CLEAN.map((_, i) => i).sort(() => Math.random() - 0.5);
    const pos: Pt[] = [];
    order.forEach((n, k) => {
      const a = (k / order.length) * Math.PI * 2 + Math.random() * 0.3;
      pos[n] = { x: 0.5 + Math.cos(a) * (0.3 + Math.random() * 0.08), y: 0.5 + Math.sin(a) * (0.33 + Math.random() * 0.06) };
    });
    if (crossings(pos).size >= 6) return pos;
  }
}

export function Playground({ isMobile: _isMobile, reducedMotion }: { isMobile: boolean; reducedMotion: boolean }) {
  const root = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);
  const [pick, setPick] = useState(0);
  const [pos, setPos] = useState<Pt[]>(() => tangle());
  const [solved, setSolved] = useState(false);
  const [byMe, setByMe] = useState(false);
  const [moves, setMoves] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      revealWords(root.current!.querySelector('.lab__title'));
      revealLines(root.current);
      revealFades(root.current);
    }, root);
    return () => ctx.revert();
  }, []);

  const p = PROBLEMS[pick];
  const bad = useMemo(() => crossings(pos), [pos]);

  /** Glide every node to the clean layout, then reveal the plan. */
  const settle = useCallback((from: Pt[], mine: boolean) => {
    const t = { v: 0 };
    // narrow boards (phones) get the same shape turned to run top → bottom
    const narrow = (board.current?.clientWidth ?? 999) < 560;
    const clean = narrow ? CLEAN.map((c) => ({ x: c.y, y: c.x })) : CLEAN;
    setSolved(true);
    setByMe(mine);
    gsap.to(t, {
      v: 1,
      duration: reducedMotion ? 0.01 : mine ? 1.4 : 0.8,
      ease: mine ? 'expo.inOut' : 'power3.out',
      onUpdate: () => setPos(from.map((a, i) => ({ x: a.x + (clean[i].x - a.x) * t.v, y: a.y + (clean[i].y - a.y) * t.v }))),
    });
  }, [reducedMotion]);

  // untangled by hand: tidy up and reveal
  useEffect(() => {
    if (!solved && moves > 0 && dragging === null && bad.size === 0) settle(pos, false);
  }, [bad, solved, moves, dragging, pos, settle]);

  const choose = (i: number) => {
    setPick(i);
    setPos(tangle());
    setSolved(false);
    setMoves(0);
  };

  const toBoard = (e: React.PointerEvent) => {
    const r = board.current!.getBoundingClientRect();
    return {
      x: Math.min(0.95, Math.max(0.05, (e.clientX - r.left) / r.width)),
      y: Math.min(0.92, Math.max(0.08, (e.clientY - r.top) / r.height)),
    };
  };
  const onDown = (i: number) => (e: React.PointerEvent) => {
    if (solved) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = i;
    setDragging(i);
  };
  const onMove = (e: React.PointerEvent) => {
    const i = drag.current;
    if (i === null) return;
    const pt = toBoard(e);
    setPos((cur) => cur.map((a, k) => (k === i ? pt : a)));
  };
  const onUp = () => {
    if (drag.current === null) return;
    drag.current = null;
    setDragging(null);
    setMoves((m) => m + 1);
  };

  const mail = `mailto:${site.contact.email}?subject=${encodeURIComponent(`My problem: ${p.title}`)}`;

  return (
    <section className="lab section" id="lab" ref={root} data-shape="lab" data-chapter="Playground" data-idx="04">
      <div className="section__label mono" data-fade>
        <span>node_05</span><span>Playground</span><span className="rule" data-line />
        <span>Interactive</span>
      </div>
      <div className="lab__head">
        <SplitText as="h2" className="lab__title display" text="Show me *the mess.*" />
        <p className="lab__lede" data-fade>
          Pick the problem that sounds like yours. Untangle it yourself — or let me do it. Either way, you’ll see
          how I’d fix it for real.
        </p>
      </div>

      <div className={`mess ${solved ? 'is-solved' : ''} ${reducedMotion ? 'is-still' : ''}`} data-fade>
        <div className="mess__problems" role="tablist" aria-label="Pick a problem">
          {PROBLEMS.map((q, i) => (
            <button
              key={q.id}
              role="tab"
              aria-selected={i === pick}
              className={`mess__chip ${i === pick ? 'is-active' : ''}`}
              onClick={() => choose(i)}
              data-cursor
            >
              <span className="mono">{String(i + 1).padStart(2, '0')}</span> “{q.title}”
            </button>
          ))}
        </div>

        <div className="mess__stage">
          <div className="mess__bar mono">
            <span className={bad.size ? 'is-bad' : 'is-good'}>
              {solved ? 'System clean' : `${bad.size} crossed wire${bad.size === 1 ? '' : 's'}`}
            </span>
            <span>{solved ? (byMe ? 'Fixed by Ahmet' : `Untangled by you in ${moves} moves`) : 'Drag the tools until no wires cross'}</span>
          </div>

          <div className="mess__board" ref={board} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <svg className="mess__wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {EDGES.map(([a, b], i) => (
                <line
                  key={i}
                  className={`mess__wire ${bad.has(i) ? 'is-bad' : ''}`}
                  x1={pos[a].x * 100} y1={pos[a].y * 100} x2={pos[b].x * 100} y2={pos[b].y * 100}
                />
              ))}
            </svg>
            {p.nodes.map((label, i) => (
              <div
                key={`${p.id}-${i}`}
                className={`mess__node ${i === 0 ? 'is-in' : ''} ${i === 6 ? 'is-out' : ''} ${i === 3 ? 'is-hub' : ''} ${dragging === i ? 'is-drag' : ''}`}
                style={{ left: `${pos[i].x * 100}%`, top: `${pos[i].y * 100}%` }}
                onPointerDown={onDown(i)}
                role="img"
                aria-label={label}
                data-cursor
              >
                <i aria-hidden="true" />{label}
              </div>
            ))}
          </div>

          <div className="mess__actions">
            {!solved ? (
              <>
                <button className="mess__btn mess__btn--accent mono" onClick={() => settle(pos, true)} data-cursor>
                  Let Ahmet fix it
                </button>
                <button className="mess__btn mono" onClick={() => choose(pick)} data-cursor>Shuffle</button>
              </>
            ) : (
              <button className="mess__btn mono" onClick={() => choose((pick + 1) % PROBLEMS.length)} data-cursor>
                Try another problem →
              </button>
            )}
          </div>
        </div>

        <aside className="mess__plan" aria-live="polite">
          {solved ? (
            <>
              <span className="mono mess__kicker">How I’d solve it</span>
              <p className="mess__fix">{p.fix}</p>
              <ol className="mess__steps">
                {p.steps.map((s, i) => (
                  <li key={s}><span className="mono">{String(i + 1).padStart(2, '0')}</span>{s}</li>
                ))}
              </ol>
              <ul className="mess__stack mono">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
              <button className="mess__proof" onClick={() => scrollToId(`${p.proof.target}-title`)} data-cursor>
                <span className="mono">Done it before</span>{p.proof.label} ↗
              </button>
              <a className="mess__cta" href={mail} data-cursor>This is my problem →</a>
            </>
          ) : (
            <>
              <span className="mono mess__kicker">The problem</span>
              <p className="mess__fix">“{p.title}.”</p>
              <p className="mess__hint">
                Every tool talks to every other one, and nobody is sure where things break. Untangle it — when no
                wires cross, you’ll see the plan.
              </p>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
