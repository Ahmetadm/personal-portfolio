import * as THREE from 'three';
import { playFragment, playVertex } from './shaders';
import { palette } from './ParticleField';
import { mulberry32 } from './shapes';

export type Mode = 'attract' | 'repel' | 'vortex';

/**
 * Interactive particle lab. CPU-integrated springs in pixel space,
 * rendered through a single THREE.Points draw call.
 */
export class PlaygroundSim {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  private geometry = new THREE.BufferGeometry();
  private material: THREE.ShaderMaterial;
  private n: number;
  private pos: Float32Array;
  private vel: Float32Array;
  private tgt: Float32Array;
  private speed: Float32Array;
  private home: Float32Array; // ambient float position for spare particles
  private isSpare: Uint8Array;
  private w = 1;
  private h = 1;
  private raf = 0;
  private running = false;
  private pointer = { x: 0, y: 0, active: false, down: false };
  private formStrength = 1;
  private scatterUntil = 0;
  private word = 'AHMET';
  private time = 0;
  private last = performance.now();
  mode: Mode = 'repel';

  constructor(private canvas: HTMLCanvasElement, private opts: { isMobile: boolean; reducedMotion: boolean }) {
    this.n = opts.isMobile ? 3800 : 8000;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.pos = new Float32Array(this.n * 3);
    this.vel = new Float32Array(this.n * 2);
    this.tgt = new Float32Array(this.n * 2);
    this.home = new Float32Array(this.n * 2);
    this.speed = new Float32Array(this.n);
    this.isSpare = new Uint8Array(this.n);
    const rand = new Float32Array(this.n);
    const r = mulberry32(99);
    for (let i = 0; i < this.n; i++) rand[i] = r();

    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aSpeed', new THREE.BufferAttribute(this.speed, 1).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
    this.material = new THREE.ShaderMaterial({
      vertexShader: playVertex,
      fragmentShader: playFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: 1 },
        uSize: { value: opts.isMobile ? 4.2 : 4.4 },
        uTime: { value: 0 },
        uColorBase: { value: palette.base },
        uColorAccent: { value: palette.accent },
        uColorHot: { value: palette.hot },
      },
    });
    const pts = new THREE.Points(this.geometry, this.material);
    pts.frustumCulled = false;
    this.scene.add(pts);

    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointerleave', this.onLeave);
    this.resize();
    // start scattered so the first reveal is a formation
    for (let i = 0; i < this.n; i++) {
      this.pos[i * 3] = (r() - 0.5) * this.w * 1.4;
      this.pos[i * 3 + 1] = (r() - 0.5) * this.h * 1.4;
    }
    this.setWord(this.word);
  }

  resize = () => {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    const pr = Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(this.w, this.h, false);
    this.camera.left = -this.w / 2; this.camera.right = this.w / 2;
    this.camera.top = this.h / 2; this.camera.bottom = -this.h / 2;
    this.camera.updateProjectionMatrix();
    this.material.uniforms.uPixelRatio.value = pr;
    if (this.word) this.setWord(this.word);
  };

  /** Rasterise the word to an offscreen canvas and sample filled pixels as targets. */
  setWord(word: string) {
    this.word = word.trim().slice(0, 14) || ' ';
    const cw = Math.floor(this.w), ch = Math.floor(this.h);
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const family = `"Archivo Variable", "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    const setFont = (px: number) => {
      ctx.font = `condensed 800 ${px}px ${family}`;
      if ('fontStretch' in ctx) (ctx as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = 'condensed';
    };
    let size = ch * 0.7;
    setFont(size);
    const measured = ctx.measureText(this.word).width;
    const maxW = cw * 0.86;
    if (measured > maxW) size *= maxW / measured;
    setFont(size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(this.word.toUpperCase(), cw / 2, ch / 2 + size * 0.04);
    const data = ctx.getImageData(0, 0, cw, ch).data;

    const pts: number[] = [];
    const step = Math.max(2, Math.round(Math.sqrt((cw * ch * 0.16) / this.n)));
    for (let y = 0; y < ch; y += step) {
      for (let x = 0; x < cw; x += step) {
        if (data[(y * cw + x) * 4 + 3] > 140) pts.push(x - cw / 2, ch / 2 - y);
      }
    }
    const r = mulberry32(this.word.length * 977 + this.word.charCodeAt(0));
    const count = pts.length / 2;
    // shuffle so particles travel to random letters (more beautiful transitions)
    const order = Array.from({ length: this.n }, (_, i) => i).sort(() => r() - 0.5);
    for (let k = 0; k < this.n; k++) {
      const i = order[k];
      if (count && k < Math.max(count, this.n * 0.82)) {
        const j = (k % count) * 2;
        this.tgt[i * 2] = pts[j] + (r() - 0.5) * step * 0.9;
        this.tgt[i * 2 + 1] = pts[j + 1] + (r() - 0.5) * step * 0.9;
        this.isSpare[i] = 0;
      } else {
        this.isSpare[i] = 1;
        const a = r() * Math.PI * 2, rad = Math.min(cw, ch) * (0.35 + r() * 0.6);
        this.home[i * 2] = Math.cos(a) * rad * 1.3;
        this.home[i * 2 + 1] = Math.sin(a) * rad * 0.7;
      }
    }
    // a little kick so the change reads as motion
    this.kick(2.5);
  }

  private kick(power: number) {
    for (let i = 0; i < this.n; i++) {
      this.vel[i * 2] += (Math.random() - 0.5) * power;
      this.vel[i * 2 + 1] += (Math.random() - 0.5) * power;
    }
  }

  scatter() {
    this.scatterUntil = performance.now() + 1600;
    for (let i = 0; i < this.n; i++) {
      const a = Math.random() * Math.PI * 2;
      const p = 6 + Math.random() * 22;
      this.vel[i * 2] += Math.cos(a) * p;
      this.vel[i * 2 + 1] += Math.sin(a) * p;
    }
  }

  reform() {
    this.scatterUntil = 0;
    this.formStrength = 1;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.loop();
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private onMove = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = e.clientX - rect.left - rect.width / 2;
    this.pointer.y = rect.height / 2 - (e.clientY - rect.top);
    this.pointer.active = e.pointerType === 'mouse' ? true : this.pointer.down;
  };
  private onDown = (e: PointerEvent) => {
    this.pointer.down = true;
    this.onMove(e);
    this.pointer.active = true;
  };
  private onUp = () => {
    this.pointer.down = false;
  };
  private onLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') this.pointer.active = false;
  };

  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min((now - this.last) / 16.667, 3);
    this.last = now;
    this.time += dt * 0.016;
    this.material.uniforms.uTime.value = this.time;

    const scattering = now < this.scatterUntil;
    const targetForm = scattering ? 0 : 1;
    this.formStrength += (targetForm - this.formStrength) * 0.05 * dt;

    const P = this.pointer;
    const R = Math.min(this.w, this.h) * (this.opts.isMobile ? 0.3 : 0.22);
    const pressBoost = P.down ? 1.8 : 1;
    const k = 0.014 * this.formStrength;
    const damp = Math.pow(scattering ? 0.975 : 0.88, dt);
    const t = this.time;

    for (let i = 0; i < this.n; i++) {
      const ix = i * 3, iv = i * 2;
      const x = this.pos[ix], y = this.pos[ix + 1];
      let ax: number, ay: number;
      if (this.isSpare[i]) {
        // ambient orbiters drift on a slow field
        const hx = this.home[iv] + Math.sin(t * 0.6 + i) * 18;
        const hy = this.home[iv + 1] + Math.cos(t * 0.5 + i * 1.3) * 18;
        ax = (hx - x) * 0.002; ay = (hy - y) * 0.002;
      } else {
        ax = (this.tgt[iv] - x) * k;
        ay = (this.tgt[iv + 1] - y) * k;
        // breathing shimmer
        ax += Math.sin(t * 2 + y * 0.03) * 0.02;
        ay += Math.cos(t * 2 + x * 0.03) * 0.02;
      }

      if (P.active) {
        const dx = x - P.x, dy = y - P.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) + 0.001;
          const f = (1 - d / R) * pressBoost;
          const nx = dx / d, ny = dy / d;
          if (this.mode === 'repel') {
            ax += nx * f * 3.2; ay += ny * f * 3.2;
          } else if (this.mode === 'attract') {
            ax -= nx * f * 2.2; ay -= ny * f * 2.2;
            ax += -ny * f * 0.4; ay += nx * f * 0.4;
          } else {
            ax += -ny * f * 3.4 - nx * f * 0.9;
            ay += nx * f * 3.4 - ny * f * 0.9;
          }
        }
      }

      let vx = (this.vel[iv] + ax * dt) * damp;
      let vy = (this.vel[iv + 1] + ay * dt) * damp;
      this.vel[iv] = vx; this.vel[iv + 1] = vy;
      this.pos[ix] = x + vx * dt;
      this.pos[ix + 1] = y + vy * dt;
      const sp = Math.sqrt(vx * vx + vy * vy);
      this.speed[i] += (sp - this.speed[i]) * 0.2;
    }

    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.aSpeed as THREE.BufferAttribute).needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.stop();
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
