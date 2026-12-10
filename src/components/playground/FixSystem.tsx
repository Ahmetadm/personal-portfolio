import { useCallback, useEffect, useMemo, useState } from 'react';
import { scrollToId } from '../../lib/scroll';

/**
 * "Fix the system": a pipe puzzle. A broken system sits on a grid of tiles; rotate them
 * until data flows from the problem to every output. Levels are generated as a random
 * spanning tree (so every tile matters and a solution always exists), then scrambled.
 */

// connection bits: N, E, S, W
const N = 1, E = 2, S = 4, W = 8;
const DIRS = [
  { bit: N, dx: 0, dy: -1, opp: S },
  { bit: E, dx: 1, dy: 0, opp: W },
  { bit: S, dx: 0, dy: 1, opp: N },
  { bit: W, dx: -1, dy: 0, opp: E },
];
const rot = (m: number, turns: number) => {
  let r = m;
  for (let i = 0; i < ((turns % 4) + 4) % 4; i++) r = ((r << 1) | (r >> 3)) & 15;
  return r;
};

interface LevelDef {
  title: string;
  story: string;
  cols: number;
  rows: number;
  sinks: { row: number; label: string }[];
  source: number;
  locked: number; // how many tiles are "legacy" and can't be turned
}

const LEVELS: LevelDef[] = [
  { title: 'The form that never arrives', story: 'Leads are submitted, but nothing reaches the CRM. Reconnect the path.', cols: 4, rows: 3, source: 1, sinks: [{ row: 1, label: 'CRM' }], locked: 0 },
  { title: 'Legacy in the way', story: 'Some parts are legacy — locked, can’t be touched. Route around them.', cols: 5, rows: 4, source: 0, sinks: [{ row: 3, label: 'Report' }], locked: 4 },
  { title: 'Ship it everywhere', story: 'One backend, two products. Both web and mobile need the data.', cols: 6, rows: 4, source: 2, sinks: [{ row: 0, label: 'Web' }, { row: 3, label: 'Mobile' }], locked: 3 },
];

interface Tile { mask: number; turns: number; locked: boolean }
interface Level { def: LevelDef; tiles: Tile[]; path: Set<number> }

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random spanning tree over the grid, plus the source and sink openings; then scramble. */
function build(def: LevelDef, seed: number): Level {
  const r = mulberry32(seed);
  const { cols, rows } = def;
  const at = (x: number, y: number) => y * cols + x;
  const masks = new Array(cols * rows).fill(0);
  const seen = new Set<number>([at(0, def.source)]);
  const stack = [at(0, def.source)];
  while (stack.length) {
    const c = stack[stack.length - 1];
    const x = c % cols, y = Math.floor(c / cols);
    const next = DIRS.filter((d) => {
      const nx = x + d.dx, ny = y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen.has(at(nx, ny));
    });
    if (!next.length) { stack.pop(); continue; }
    const d = next[Math.floor(r() * next.length)];
    const n = at(x + d.dx, y + d.dy);
    masks[c] |= d.bit;
    masks[n] |= d.opp;
    seen.add(n);
    stack.push(n);
  }
  masks[at(0, def.source)] |= W;
  def.sinks.forEach((s) => { masks[at(cols - 1, s.row)] |= E; });

  // the solution path: cells between the source and each sink
  const parent = new Map<number, number>([[at(0, def.source), -1]]);
  const queue = [at(0, def.source)];
  while (queue.length) {
    const c = queue.shift()!;
    const x = c % cols, y = Math.floor(c / cols);
    for (const d of DIRS) {
      if (!(masks[c] & d.bit)) continue;
      const nx = x + d.dx, ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const n = at(nx, ny);
      if (!parent.has(n)) { parent.set(n, c); queue.push(n); }
    }
  }
  const path = new Set<number>();
  def.sinks.forEach((s) => {
    for (let c = at(cols - 1, s.row); c !== -1; c = parent.get(c)!) path.add(c);
  });

  // legacy tiles sit off the main path, already correct, and can't be turned
  const offPath = masks.map((_, i) => i).filter((i) => !path.has(i));
  const locked = new Set<number>();
  while (locked.size < Math.min(def.locked, offPath.length)) locked.add(offPath[Math.floor(r() * offPath.length)]);

  let tiles: Tile[];
  do {
    tiles = masks.map((mask, i) => ({ mask, locked: locked.has(i), turns: locked.has(i) ? 0 : Math.floor(r() * 4) }));
  } while (flow({ def, tiles, path }).solved);
  return { def, tiles, path };
}

/** Which tiles the data reaches from the source, and whether every sink is fed. */
function flow(level: Level) {
  const { def, tiles } = level;
  const { cols, rows } = def;
  const conn = (i: number) => rot(tiles[i].mask, tiles[i].turns);
  const start = def.source * cols;
  const lit = new Set<number>();
  if (conn(start) & W) {
    lit.add(start);
    const queue = [start];
    while (queue.length) {
      const c = queue.shift()!;
      const x = c % cols, y = Math.floor(c / cols);
      for (const d of DIRS) {
        if (!(conn(c) & d.bit)) continue;
        const nx = x + d.dx, ny = y + d.dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const n = ny * cols + nx;
        if (!lit.has(n) && conn(n) & d.opp) { lit.add(n); queue.push(n); }
      }
    }
  }
  const fed = def.sinks.map((s) => {
    const i = s.row * cols + cols - 1;
    return lit.has(i) && !!(conn(i) & E);
  });
  return { lit, fed, solved: fed.every(Boolean) };
}

/** True when a tile points the way its solution does (a straight pipe turned 180° counts too). */
const isRight = (t: Tile) => rot(t.mask, t.turns) === t.mask;

function Pipe({ mask }: { mask: number }) {
  const ends = DIRS.filter((d) => mask & d.bit).map((d) => [50 + d.dx * 50, 50 + d.dy * 50]);
  const single = ends.length === 1;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {ends.map(([x, y], k) => (
        <g key={k}>
          <line className="fix__pipe-bed" x1="50" y1="50" x2={x} y2={y} />
          <line className="fix__pipe" x1="50" y1="50" x2={x} y2={y} />
        </g>
      ))}
      {single ? <rect className="fix__node" x="36" y="36" width="28" height="28" rx="6" /> : <circle className="fix__joint" cx="50" cy="50" r="7" />}
    </svg>
  );
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function FixSystem({ reducedMotion }: { reducedMotion: boolean }) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [seed, setSeed] = useState(7);
  const [level, setLevel] = useState(() => build(LEVELS[0], 7));
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [doneAt, setDoneAt] = useState<number | null>(null);
  const [flash, setFlash] = useState<number | null>(null);

  useEffect(() => {
    setLevel(build(LEVELS[levelIdx], seed + levelIdx * 31));
    setMoves(0);
    setHints(0);
    setStart(null);
    setDoneAt(null);
  }, [levelIdx, seed]);

  const state = useMemo(() => flow(level), [level]);
  const solved = state.solved;

  // clock runs from the first move until the system is restored
  useEffect(() => {
    if (start === null || doneAt !== null) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [start, doneAt]);
  useEffect(() => {
    if (solved && start !== null && doneAt === null) setDoneAt(Date.now());
  }, [solved, start, doneAt]);

  const turn = useCallback((i: number, dir = 1) => {
    if (solved) return;
    setLevel((l) => {
      if (l.tiles[i].locked) return l;
      const tiles = l.tiles.slice();
      tiles[i] = { ...tiles[i], turns: tiles[i].turns + dir };
      return { ...l, tiles };
    });
    setMoves((m) => m + 1);
    setStart((s) => s ?? Date.now());
  }, [solved]);

  const hint = () => {
    if (solved) return;
    const i = [...level.path].find((k) => !level.tiles[k].locked && !isRight(level.tiles[k]));
    if (i === undefined) return;
    setLevel((l) => {
      const tiles = l.tiles.slice();
      const t = tiles[i];
      // turn forward to the nearest correct orientation
      let turns = t.turns;
      while (rot(t.mask, turns) !== t.mask) turns++;
      tiles[i] = { ...t, turns };
      return { ...l, tiles };
    });
    setHints((h) => h + 1);
    setMoves((m) => m + 1);
    setStart((s) => s ?? Date.now());
    setFlash(i);
    window.setTimeout(() => setFlash(null), 900);
  };

  const { def } = level;
  const last = levelIdx === LEVELS.length - 1;
  const secs = start === null ? 0 : Math.round(((doneAt ?? now) - start) / 1000);

  return (
    <div
      className={`fix ${reducedMotion ? 'is-still' : ''} ${solved ? 'is-solved' : ''}`}
      style={{ '--cols': def.cols } as React.CSSProperties}
      data-fade
    >
      <div className="fix__bar">
        <div className="fix__levels" role="tablist" aria-label="Levels">
          {LEVELS.map((l, i) => (
            <button
              key={l.title}
              role="tab"
              aria-selected={i === levelIdx}
              className={`fix__level mono ${i === levelIdx ? 'is-active' : ''}`}
              onClick={() => setLevelIdx(i)}
              data-cursor
            >
              {String(i + 1).padStart(2, '0')}
            </button>
          ))}
        </div>
        <div className="fix__brief">
          <strong>{def.title}</strong>
          <span>{def.story}</span>
        </div>
        <dl className="fix__stats mono">
          <div><dt>Moves</dt><dd>{moves}</dd></div>
          <div><dt>Time</dt><dd>{fmt(secs)}</dd></div>
        </dl>
      </div>

      <div className="fix__board">
        <div
          className="fix__grid"
          style={{ gridTemplateColumns: `auto repeat(${def.cols}, var(--tile)) auto`, gridTemplateRows: `repeat(${def.rows}, var(--tile))` }}
        >
          <span className="fix__port fix__port--in mono" style={{ gridColumn: 1, gridRow: def.source + 1 }}>
            Problem <i aria-hidden="true" />
          </span>
          {level.tiles.map((t, i) => {
            const x = i % def.cols, y = Math.floor(i / def.cols);
            return (
              <button
                key={i}
                className={`fix__tile ${state.lit.has(i) ? 'is-lit' : ''} ${t.locked ? 'is-locked' : ''} ${flash === i ? 'is-hint' : ''}`}
                style={{ gridColumn: x + 2, gridRow: y + 1 }}
                onClick={() => turn(i)}
                onContextMenu={(e) => { e.preventDefault(); turn(i, -1); }}
                disabled={t.locked || solved}
                aria-label={`${t.locked ? 'Locked legacy piece' : 'Rotate piece'}, row ${y + 1}, column ${x + 1}${state.lit.has(i) ? ', connected' : ''}`}
                data-cursor
              >
                <span className="fix__spin" style={{ transform: `rotate(${t.turns * 90}deg)` }}>
                  <Pipe mask={t.mask} />
                </span>
                {t.locked && <span className="fix__lock mono" aria-hidden="true">legacy</span>}
              </button>
            );
          })}
          {def.sinks.map((s, k) => (
            <span
              key={s.label}
              className={`fix__port fix__port--out mono ${state.fed[k] ? 'is-fed' : ''}`}
              style={{ gridColumn: def.cols + 2, gridRow: s.row + 1 }}
            >
              <i aria-hidden="true" /> {s.label}
            </span>
          ))}
        </div>

        <div className="fix__result" aria-live="polite">
          {solved && (
            <>
              <p className="fix__win">
                <span className="mono">System restored</span>
                {moves} moves · {fmt(secs)}{hints ? ` · ${hints} hint${hints > 1 ? 's' : ''}` : ''}
              </p>
              {last ? (
                <p className="fix__outro">
                  Every system is back online. That’s the job — with real ones.{' '}
                  <button className="fix__link" onClick={() => scrollToId('contact')} data-cursor>Got a problem? →</button>
                </p>
              ) : (
                <button className="fix__btn fix__btn--accent mono" onClick={() => setLevelIdx(levelIdx + 1)} data-cursor>
                  Next level →
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="fix__controls">
        <span className="fix__help mono">Click or tap to turn · right-click turns back · locked pieces can’t move</span>
        <div className="fix__actions">
          <button className="fix__btn mono" onClick={hint} disabled={solved} data-cursor>Hint</button>
          <button className="fix__btn mono" onClick={() => setSeed((s) => s + 1)} data-cursor>New puzzle</button>
        </div>
      </div>
    </div>
  );
}
