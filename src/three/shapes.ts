import type { ShapeName } from '../content';

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
type Rand = () => number;
type V3 = [number, number, number];
const gauss = (r: Rand) => {
  const u = Math.max(r(), 1e-6);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r());
};

function rotateX(arr: Float32Array, a: number) {
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < arr.length; i += 3) {
    const y = arr[i + 1], z = arr[i + 2];
    arr[i + 1] = y * c - z * s;
    arr[i + 2] = y * s + z * c;
  }
}
function rotateZ(arr: Float32Array, a: number) {
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i], y = arr[i + 1];
    arr[i] = x * c - y * s;
    arr[i + 1] = x * s + y * c;
  }
}

/** HERO — a connected system: nodes on a sphere wired to their nearest neighbours. */
function network(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const N = 64, R = 2.3;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const nodes: V3[] = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, rad = Math.sqrt(1 - y * y), th = golden * i;
    const rr = R * (0.9 + r() * 0.2);
    nodes.push([Math.cos(th) * rad * rr, y * rr, Math.sin(th) * rad * rr]);
  }
  const edges: [number, number][] = [];
  nodes.forEach((a, i) => {
    const d = nodes
      .map((b, j) => [j, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2] as [number, number])
      .filter(([j]) => j !== i)
      .sort((p, q) => p[1] - q[1]);
    for (let k = 0; k < 3; k++) if (d[k][0] > i) edges.push([i, d[k][0]]);
  });
  for (let i = 0; i < n; i++) {
    let p: V3;
    if (r() < 0.34) {
      const c = nodes[Math.floor(r() * N)];
      const s = 0.07 + r() * 0.05;
      p = [c[0] + gauss(r) * s, c[1] + gauss(r) * s, c[2] + gauss(r) * s];
    } else {
      const [a, b] = edges[Math.floor(r() * edges.length)];
      const t = r();
      const A = nodes[a], B = nodes[b];
      p = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
      p = [p[0] + gauss(r) * 0.012, p[1] + gauss(r) * 0.012, p[2] + gauss(r) * 0.012];
    }
    out.set(p, i * 3);
  }
  return out;
}

/** IDENTITY — a (2,3) torus knot ribbon: a single continuous thought. */
function torusKnot(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const p = 2, q = 3;
  for (let i = 0; i < n; i++) {
    const t = r() * TAU;
    const rr = Math.cos(q * t) + 2.2;
    const cx = rr * Math.cos(p * t), cy = rr * Math.sin(p * t), cz = -Math.sin(q * t);
    const spread = 0.12 + Math.abs(gauss(r)) * 0.12;
    const a = r() * TAU;
    out[i * 3] = (cx + Math.cos(a) * spread) * 0.72;
    out[i * 3 + 1] = (cy + Math.sin(a) * spread) * 0.72;
    out[i * 3 + 2] = (cz * 1.1 + (r() - 0.5) * spread) * 0.72;
  }
  rotateX(out, -0.5);
  return out;
}

/** ADUVI — an ordered business lattice: grid lines over a gentle wave. */
function lattice(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const size = 2.9, lines = 12;
  const wave = (x: number, z: number) => 0.35 * Math.sin(x * 0.9 + z * 0.4) + 0.2 * Math.cos(z * 1.3);
  for (let i = 0; i < n; i++) {
    const k = r();
    let x: number, z: number, jitter = 0.015;
    if (k < 0.72) {
      const line = Math.floor(r() * lines) / (lines - 1);
      const along = r();
      if (r() < 0.5) { x = (line - 0.5) * 2 * size; z = (along - 0.5) * 2 * size; }
      else { z = (line - 0.5) * 2 * size; x = (along - 0.5) * 2 * size; }
    } else if (k < 0.92) {
      const gx = Math.floor(r() * lines) / (lines - 1), gz = Math.floor(r() * lines) / (lines - 1);
      x = (gx - 0.5) * 2 * size; z = (gz - 0.5) * 2 * size; jitter = 0.09;
    } else {
      x = (r() - 0.5) * 2 * size; z = (r() - 0.5) * 2 * size; jitter = 0.6;
    }
    out[i * 3] = x + gauss(r) * jitter;
    out[i * 3 + 1] = wave(x, z) + gauss(r) * jitter;
    out[i * 3 + 2] = z + gauss(r) * jitter;
  }
  rotateX(out, 0.62);
  rotateZ(out, -0.18);
  return out;
}

/** LUNEX — a modular bento of section components. */
function modules(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const blocks = [
    [0, 0, 4, 2], [4, 0, 2, 1], [4, 1, 2, 1],
    [0, 2, 2, 2], [2, 2, 2, 1], [2, 3, 1, 1], [3, 3, 1, 1], [4, 2, 2, 2],
  ];
  const per = blocks.map(([, , w, h]) => 2 * (w + h));
  const total = per.reduce((a, b) => a + b, 0);
  const U = 0.82, gap = 0.08;
  for (let i = 0; i < n; i++) {
    let pick = r() * total, b = 0;
    while (pick > per[b] && b < blocks.length - 1) { pick -= per[b]; b++; }
    const [bx, by, bw, bh] = blocks[b];
    const x0 = bx * U + gap, y0 = by * U + gap, w = bw * U - gap * 2, h = bh * U - gap * 2;
    let x: number, y: number;
    const k = r();
    if (k < 0.6) {
      const t = r() * 2 * (w + h);
      if (t < w) { x = x0 + t; y = y0; }
      else if (t < w + h) { x = x0 + w; y = y0 + (t - w); }
      else if (t < 2 * w + h) { x = x0 + (t - w - h); y = y0 + h; }
      else { x = x0; y = y0 + (t - 2 * w - h); }
    } else if (k < 0.88) {
      const rows = Math.max(2, Math.round(bh * 3));
      x = x0 + w * 0.12 + r() * w * (r() < 0.5 ? 0.76 : 0.45);
      y = y0 + h * 0.2 + (Math.floor(r() * rows) / rows) * h * 0.65;
    } else {
      x = x0 + r() * w; y = y0 + r() * h;
    }
    const depth = ((b * 37) % 5) * 0.16;
    out[i * 3] = x - 3 * U + gauss(r) * 0.01;
    out[i * 3 + 1] = -(y - 2 * U) + gauss(r) * 0.01;
    out[i * 3 + 2] = depth - 0.3 + gauss(r) * 0.015;
  }
  rotateX(out, 0.18);
  return out;
}

/** AUTOMATIONS — an n8n-style workflow: square nodes joined by curved wires. */
function workflow(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const nodes: [number, number][] = [[-2.8, 0], [-1.2, 1.1], [-1.2, -1.1], [0.4, 0], [2.0, 1.3], [2.0, 0], [2.0, -1.3]];
  const links: [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [3, 6]];
  const S = 0.36;
  const bez = (a: [number, number], b: [number, number], t: number): [number, number] => {
    const x0 = a[0] + S, x3 = b[0] - S, mx = (x0 + x3) / 2;
    const u = 1 - t;
    const x = u * u * u * x0 + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * x3;
    const y = u * u * u * a[1] + 3 * u * u * t * a[1] + 3 * u * t * t * b[1] + t * t * t * b[1];
    return [x, y];
  };
  for (let i = 0; i < n; i++) {
    const k = r();
    let x: number, y: number, z = gauss(r) * 0.02;
    if (k < 0.5) {
      // node outline (rounded square) + ports
      const [cx, cy] = nodes[Math.floor(r() * nodes.length)];
      const t = r() * 4, side = Math.floor(t), f = t - side;
      const e = S * (r() < 0.85 ? 1 : 0.6);
      if (side === 0) { x = cx - e + f * 2 * e; y = cy + e; }
      else if (side === 1) { x = cx + e; y = cy + e - f * 2 * e; }
      else if (side === 2) { x = cx + e - f * 2 * e; y = cy - e; }
      else { x = cx - e; y = cy - e + f * 2 * e; }
      x += gauss(r) * 0.01; y += gauss(r) * 0.01;
    } else if (k < 0.62) {
      // node core glyph
      const [cx, cy] = nodes[Math.floor(r() * nodes.length)];
      x = cx + gauss(r) * 0.09; y = cy + gauss(r) * 0.09; z += 0.05;
    } else {
      const [a, b] = links[Math.floor(r() * links.length)];
      [x, y] = bez(nodes[a], nodes[b], r());
      x += gauss(r) * 0.012; y += gauss(r) * 0.012;
    }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
  }
  return out;
}

/** PABAU — analytics: a field of rising bars with a trend line above. */
function bars(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const cols = 7, rows = 3, gap = 0.62, w = 0.36;
  const height = (c: number, rw: number) => 0.5 + c * 0.42 + Math.sin(c * 1.7 + rw) * 0.35 + rw * 0.15;
  for (let i = 0; i < n; i++) {
    let x: number, y: number, z: number;
    if (r() < 0.86) {
      const c = Math.floor(r() * cols), rw = Math.floor(r() * rows);
      const h = height(c, rw);
      const cx = (c - (cols - 1) / 2) * gap, cz = (rw - (rows - 1) / 2) * gap;
      const k = r();
      if (k < 0.5) {
        // vertical edges
        const ex = r() < 0.5 ? -w / 2 : w / 2, ez = r() < 0.5 ? -w / 2 : w / 2;
        x = cx + ex; z = cz + ez; y = r() * h;
      } else if (k < 0.85) {
        // top face outline
        const t = r() * 4, s = Math.floor(t), f = t - s - 0.5;
        x = cx + (s % 2 === 0 ? f * w : (s === 1 ? w / 2 : -w / 2));
        z = cz + (s % 2 === 1 ? f * w : (s === 0 ? w / 2 : -w / 2));
        y = h;
      } else {
        x = cx + (r() - 0.5) * w; z = cz + (r() - 0.5) * w; y = r() * h;
      }
      y -= 1.6;
    } else {
      // trend line hovering over the front row
      const t = r();
      const c = t * (cols - 1);
      x = (c - (cols - 1) / 2) * gap;
      y = height(c, 0) - 1.6 + 0.45;
      z = -((rows - 1) / 2) * gap - 0.2;
    }
    out[i * 3] = x + gauss(r) * 0.01;
    out[i * 3 + 1] = y + gauss(r) * 0.01;
    out[i * 3 + 2] = z + gauss(r) * 0.01;
  }
  rotateX(out, 0.32);
  return out;
}

/** HEROIC — progressive overload: stacked rings whose radius and density increase. */
function progression(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const sets = 7;
  for (let i = 0; i < n; i++) {
    if (r() < 0.84) {
      const s = Math.min(sets - 1, Math.floor(Math.pow(r(), 0.7) * sets));
      const prog = s / (sets - 1);
      const R = 0.55 + prog * 1.9;
      const a = r() * TAU;
      const thick = 0.04 + prog * 0.06;
      out[i * 3] = Math.cos(a) * R + gauss(r) * thick;
      out[i * 3 + 1] = -2.1 + prog * 4.2 + gauss(r) * thick * 0.6;
      out[i * 3 + 2] = Math.sin(a) * R + gauss(r) * thick;
    } else {
      const t = r();
      const a = t * TAU * 3.5;
      const R = 0.55 + t * 1.9;
      out[i * 3] = Math.cos(a) * R + gauss(r) * 0.03;
      out[i * 3 + 1] = -2.1 + t * 4.2;
      out[i * 3 + 2] = Math.sin(a) * R + gauss(r) * 0.03;
    }
  }
  rotateX(out, 0.38);
  return out;
}

/** POUNCE — a slingshot climb: arcs bouncing between two walls, past platforms. */
function bounce(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const W = 1.5, H = 2.6, hops = 6;
  const plats: [number, number][] = [];
  for (let h = 0; h <= hops; h++) {
    const side = h % 2 === 0 ? -1 : 1;
    plats.push([side * (W - 0.55), -H + (h / hops) * 2 * H]);
  }
  for (let i = 0; i < n; i++) {
    const k = r();
    let x: number, y: number;
    if (k < 0.18) {
      // walls
      x = (r() < 0.5 ? -W : W) + gauss(r) * 0.012;
      y = -H - 0.3 + r() * (2 * H + 0.6);
    } else if (k < 0.38) {
      // platforms
      const [px, py] = plats[Math.floor(r() * plats.length)];
      x = px + (r() - 0.5) * 0.8; y = py - 0.08 + gauss(r) * 0.012;
    } else if (k < 0.48) {
      // the ball at the top of its flight
      const a = r() * TAU, rr = Math.sqrt(r()) * 0.17;
      x = Math.cos(a) * rr + 0.2; y = H + 0.35 + Math.sin(a) * rr;
    } else {
      // trajectory arcs between platforms
      const h = Math.floor(r() * hops), t = r();
      const [x0, y0] = plats[h], [x1, y1] = plats[h + 1];
      x = x0 + (x1 - x0) * t;
      y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 0.55;
      x += gauss(r) * 0.015; y += gauss(r) * 0.015;
    }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = gauss(r) * 0.05;
  }
  return out;
}

/** EXPERIENCE — a long, flowing stream: a timeline that twists through space. */
function stream(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = r() * 2 - 1;
    const x = t * 8;
    const twist = t * Math.PI * 2.5;
    const band = gauss(r) * 0.32;
    const yC = Math.sin(t * 3.2) * 0.7;
    out[i * 3] = x;
    out[i * 3 + 1] = yC + Math.cos(twist) * band + gauss(r) * 0.03;
    out[i * 3 + 2] = Math.sin(twist) * band * 1.6 + gauss(r) * 0.05;
  }
  return out;
}

/** LAB — ambient dust surrounding the playground. */
function dust(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, b = Math.acos(2 * r() - 1);
    const R = 5 + r() * 5;
    out[i * 3] = Math.sin(b) * Math.cos(a) * R * 1.4;
    out[i * 3 + 1] = Math.sin(b) * Math.sin(a) * R;
    out[i * 3 + 2] = Math.cos(b) * R - 2;
  }
  return out;
}

/** CONTACT — a portal: a thin luminous ring with an inner spiral. */
function portal(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.62) {
      const a = r() * TAU, R = 2.7 + gauss(r) * 0.05;
      out[i * 3] = Math.cos(a) * R;
      out[i * 3 + 1] = Math.sin(a) * R;
      out[i * 3 + 2] = gauss(r) * 0.06;
    } else if (k < 0.92) {
      const t = r();
      const arm = Math.floor(r() * 3);
      const a = t * TAU * 1.6 + (arm * TAU) / 3;
      const R = 0.15 + t * 2.4;
      out[i * 3] = Math.cos(a) * R + gauss(r) * 0.06;
      out[i * 3 + 1] = Math.sin(a) * R + gauss(r) * 0.06;
      out[i * 3 + 2] = -t * 0.8 + gauss(r) * 0.05;
    } else {
      const a = r() * TAU, R = 3.1 + Math.abs(gauss(r)) * 0.9;
      out[i * 3] = Math.cos(a) * R;
      out[i * 3 + 1] = Math.sin(a) * R;
      out[i * 3 + 2] = gauss(r) * 0.4;
    }
  }
  return out;
}

/** HELIX — two intertwined strands with rungs: growth, step by step. */
function helix(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const H = 5.4, R = 1.05, turns = 2.4;
  for (let i = 0; i < n; i++) {
    const t = r();
    const a = t * TAU * turns, y = (t - 0.5) * H;
    if (r() < 0.78) {
      const s = r() < 0.5 ? 0 : Math.PI;
      out[i * 3] = Math.cos(a + s) * R + gauss(r) * 0.05;
      out[i * 3 + 1] = y + gauss(r) * 0.05;
      out[i * 3 + 2] = Math.sin(a + s) * R + gauss(r) * 0.05;
    } else {
      // rungs between the strands, snapped to a regular step
      const ts = Math.round(t * 28) / 28, as = ts * TAU * turns, k = r() * 2 - 1;
      out[i * 3] = Math.cos(as) * R * k + gauss(r) * 0.02;
      out[i * 3 + 1] = (ts - 0.5) * H + gauss(r) * 0.02;
      out[i * 3 + 2] = Math.sin(as) * R * k + gauss(r) * 0.02;
    }
  }
  rotateZ(out, -0.35);
  return out;
}

/** GALAXY — a flattened spiral: many small ideas orbiting one core. */
function galaxy(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const arms = 4;
  for (let i = 0; i < n; i++) {
    if (r() < 0.12) {
      const g = 0.35;
      out[i * 3] = gauss(r) * g; out[i * 3 + 1] = gauss(r) * g * 0.6; out[i * 3 + 2] = gauss(r) * g;
      continue;
    }
    const d = Math.pow(r(), 0.7) * 3;
    const arm = Math.floor(r() * arms);
    const a = (arm * TAU) / arms + d * 1.25 + gauss(r) * 0.18;
    const spread = 0.06 + d * 0.06;
    out[i * 3] = Math.cos(a) * d + gauss(r) * spread;
    out[i * 3 + 1] = gauss(r) * 0.08 * (3.2 - d) * 0.5;
    out[i * 3 + 2] = Math.sin(a) * d + gauss(r) * spread;
  }
  rotateX(out, 0.9);
  rotateZ(out, 0.25);
  return out;
}

/** CUBE — a wireframe cube with a nested core: structure before code. */
function cube(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const corners: V3[] = [];
  for (let c = 0; c < 8; c++) corners.push([c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]);
  const edges: [number, number][] = [];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) edges.push([a, a | bit]);
  for (let i = 0; i < n; i++) {
    const [ia, ib] = edges[Math.floor(r() * edges.length)];
    const A = corners[ia], B = corners[ib], t = r();
    const S = r() < 0.7 ? 1.75 : 0.85; // outer and inner cube
    const j = S > 1 ? 0.03 : 0.02;
    out[i * 3] = (A[0] + (B[0] - A[0]) * t) * S + gauss(r) * j;
    out[i * 3 + 1] = (A[1] + (B[1] - A[1]) * t) * S + gauss(r) * j;
    out[i * 3 + 2] = (A[2] + (B[2] - A[2]) * t) * S + gauss(r) * j;
  }
  rotateX(out, 0.55);
  rotateZ(out, 0.4);
  return out;
}

/** WAVE — a rippling field of lines: momentum over time. */
function wave(n: number, r: Rand) {
  const out = new Float32Array(n * 3);
  const W = 3.4, rows = 18;
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 2 * W;
    const z = ((Math.floor(r() * rows) / (rows - 1)) - 0.5) * 2 * 2.2;
    const d = Math.sqrt(x * x + z * z);
    out[i * 3] = x + gauss(r) * 0.01;
    out[i * 3 + 1] = Math.sin(d * 2.1) * 0.45 * Math.exp(-d * 0.18) + gauss(r) * 0.02;
    out[i * 3 + 2] = z + gauss(r) * 0.02;
  }
  rotateX(out, 0.5);
  return out;
}

const builders: Record<ShapeName, (n: number, r: Rand) => Float32Array> = {
  hero: network,
  identity: torusKnot,
  aduvi: lattice,
  lunex: modules,
  automation: workflow,
  heroic: progression,
  pounce: bounce,
  pabau: bars,
  experience: stream,
  lab: dust,
  contact: portal,
  helix,
  galaxy,
  cube,
  wave,
};

export interface ShapeMeta {
  x: number; y: number;
  mx: number; my: number;
  scale: number; mScale: number;
  opacity: number;
  spin: number;
  accent: number;
  face?: number;
}

export const shapeMeta: Record<ShapeName, ShapeMeta> = {
  hero:       { x: 1.6,  y: 0.2,  mx: 0,   my: 1.0,  scale: 1,    mScale: 0.6,  opacity: 0.8,  spin: 0.06, accent: 0.16 },
  identity:   { x: 3.0,  y: -0.2, mx: 0.4, my: -1.4, scale: 0.95, mScale: 0.62, opacity: 0.8,  spin: 0.1,  accent: 0.16 },
  aduvi:      { x: -2.9, y: -0.1, mx: 0,   my: 1.4,  scale: 0.8,  mScale: 0.55, opacity: 0.85, spin: 0.05, accent: 0.12, face: 0.35 },
  lunex:      { x: 2.8,  y: 0,    mx: 0,   my: 1.4,  scale: 0.95, mScale: 0.6,  opacity: 0.85, spin: 0.05, accent: 0.14, face: -0.45 },
  automation: { x: 2.6,  y: 0,    mx: 0,   my: 1.4,  scale: 0.85, mScale: 0.5,  opacity: 0.9,  spin: 0.05, accent: 0.3,  face: -0.3 },
  heroic:     { x: 2.8,  y: 0,    mx: 0,   my: 1.4,  scale: 0.92, mScale: 0.6,  opacity: 0.85, spin: 0.14, accent: 0.3 },
  pounce:     { x: -2.8, y: 0,    mx: 0,   my: 1.3,  scale: 0.9,  mScale: 0.55, opacity: 0.9,  spin: 0.05, accent: 0.24, face: -0.2 },
  pabau:      { x: -2.6, y: 0,    mx: 0,   my: 1.3,  scale: 0.95, mScale: 0.55, opacity: 0.85, spin: 0.06, accent: 0.2,  face: 0.5 },
  experience: { x: 0,    y: -0.4, mx: 0,   my: -0.4, scale: 1,    mScale: 0.6,  opacity: 0.5,  spin: 0.0,  accent: 0.12, face: 0 },
  lab:        { x: 0,    y: 0,    mx: 0,   my: 0,    scale: 1,    mScale: 0.8,  opacity: 0.35, spin: 0.02, accent: 0.08 },
  contact:    { x: 2.6,  y: 0.1,  mx: 0,   my: 0.6,  scale: 0.95, mScale: 0.62, opacity: 0.9,  spin: 0.04, accent: 0.24, face: 0.25 },
  helix:      { x: 3.0,  y: 0,    mx: 0.4, my: -1.2, scale: 0.9,  mScale: 0.55, opacity: 0.85, spin: 0.12, accent: 0.2 },
  galaxy:     { x: 2.6,  y: -0.2, mx: 0,   my: 1.2,  scale: 0.95, mScale: 0.6,  opacity: 0.85, spin: 0.08, accent: 0.22 },
  cube:       { x: 2.8,  y: 0.1,  mx: 0,   my: 1.2,  scale: 0.9,  mScale: 0.55, opacity: 0.85, spin: 0.1,  accent: 0.16 },
  wave:       { x: 0,    y: -0.6, mx: 0,   my: -0.6, scale: 1,    mScale: 0.6,  opacity: 0.5,  spin: 0.02, accent: 0.14, face: 0 },
};

export function buildShapes(n: number) {
  const out = {} as Record<ShapeName, Float32Array>;
  (Object.keys(builders) as ShapeName[]).forEach((k, i) => {
    out[k] = builders[k](n, mulberry32(1337 + i * 101));
  });
  return out;
}
