import * as THREE from 'three';
import gsap from 'gsap';
import type { ShapeName } from '../content';
import { buildShapes, shapeMeta } from './shapes';
import { fieldFragment, fieldVertex, sparkleFragment, sparkleVertex } from './shaders';
import { mulberry32 } from './shapes';

export const palette = {
  base: new THREE.Color('#ece6df'),
  accent: new THREE.Color('#ff2bd1'),
  hot: new THREE.Color('#ff8be6'),
};

interface Options {
  reducedMotion: boolean;
  isMobile: boolean;
}

/**
 * One persistent particle system that lives behind the whole page.
 * Sections ask it to morph into new formations; in between, particles
 * disperse along a noise field and re-form.
 */
export class ParticleField {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();
  private inner = new THREE.Group();
  private face = { v: 0 };
  private sway = 0;
  private last = performance.now();
  private material: THREE.ShaderMaterial;
  private geometry = new THREE.BufferGeometry();
  private shapes: Record<ShapeName, Float32Array>;
  private rands: Float32Array;
  private count: number;
  private current: ShapeName = 'hero';
  private raf = 0;
  private pointer = new THREE.Vector2(9, 9);
  private pointerWorld = new THREE.Vector3(99, 99, 0);
  private pointerTarget = 0;
  private lastMove = 0;
  private tilt = new THREE.Vector2();
  private scrollVel = 0;
  private visible = true;
  private opts: Options;
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private morphTween?: gsap.core.Tween;
  private targetScale = 1;
  // When a section has an image, the formation sits behind it and stays clear of the copy
  private anchor: HTMLElement | null = null;
  private avoid: HTMLElement[] = [];
  private anchored = false;
  private sparkles: THREE.Points;
  private sparkleMaterial: THREE.ShaderMaterial;
  private sparkleGeometry = new THREE.BufferGeometry();

  constructor(canvas: HTMLCanvasElement, opts: Options) {
    this.opts = opts;
    this.count = opts.isMobile ? 6000 : 12000;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.camera.position.set(0, 0, 10);

    this.shapes = buildShapes(this.count);
    const r = mulberry32(7);
    this.rands = new Float32Array(this.count);
    const sizes = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      this.rands[i] = r();
      sizes[i] = 0.5 + Math.pow(r(), 3) * 1.9;
    }

    const from = this.shapes.hero.slice();
    const to = this.shapes.hero.slice();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.count * 3), 3));
    this.geometry.setAttribute('aFrom', new THREE.BufferAttribute(from, 3));
    this.geometry.setAttribute('aTo', new THREE.BufferAttribute(to, 3));
    this.geometry.setAttribute('aRand', new THREE.BufferAttribute(this.rands, 1));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);

    const m = shapeMeta.hero;
    this.material = new THREE.ShaderMaterial({
      vertexShader: fieldVertex,
      fragmentShader: fieldFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uMix: { value: 1 },
        uDisperse: { value: opts.reducedMotion ? 0.15 : 1 },
        uMotion: { value: opts.reducedMotion ? 0.2 : 1 },
        uSize: { value: opts.isMobile ? 26 : 34 },
        uPixelRatio: { value: 1 },
        uAccent: { value: m.accent },
        uMouse: { value: this.pointerWorld },
        uMouseStrength: { value: 0 },
        uScrollVel: { value: 0 },
        uOpacity: { value: 0 },
        uColorBase: { value: palette.base },
        uColorAccent: { value: palette.accent },
        uColorHot: { value: palette.hot },
        uClip: { value: new THREE.Vector4(-1e4, -1e4, 1e4, 1e4) },
        uViewH: { value: 1 },
      },
    });

    const points = new THREE.Points(this.geometry, this.material);
    points.frustumCulled = false;
    this.inner.add(points);
    this.group.add(this.inner);
    this.scene.add(this.group);
    this.applyPlacement('hero', 0);

    // Parallax sparkles: a loose layer of tiny stars at several depths that drift with scroll
    const sc = opts.isMobile ? 260 : 650;
    const sp = new Float32Array(sc * 3), sd = new Float32Array(sc), sr = new Float32Array(sc);
    const rs = mulberry32(42);
    for (let i = 0; i < sc; i++) {
      sp[i * 3] = (rs() - 0.5) * 2;     // x, in viewport widths (scaled in the shader)
      sp[i * 3 + 1] = rs();             // y, wrapped in the shader
      sp[i * 3 + 2] = 0;
      sd[i] = Math.pow(rs(), 1.6);      // depth: 0 far … 1 near
      sr[i] = rs();
    }
    this.sparkleGeometry.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.sparkleGeometry.setAttribute('aDepth', new THREE.BufferAttribute(sd, 1));
    this.sparkleGeometry.setAttribute('aRand', new THREE.BufferAttribute(sr, 1));
    this.sparkleMaterial = new THREE.ShaderMaterial({
      vertexShader: sparkleVertex,
      fragmentShader: sparkleFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uAspect: { value: 1 },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 0 },
        uMotion: { value: opts.reducedMotion ? 0 : 1 },
        uColorBase: { value: palette.base },
        uColorAccent: { value: palette.accent },
      },
    });
    this.sparkles = new THREE.Points(this.sparkleGeometry, this.sparkleMaterial);
    this.sparkles.frustumCulled = false;
    this.sparkles.renderOrder = -1;
    this.scene.add(this.sparkles);

    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    window.addEventListener('pointerdown', this.onPointer, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    this.loop();
  }

  /** Fade the field in once the loader leaves. */
  reveal(delay = 0) {
    gsap.to(this.sparkleMaterial.uniforms.uOpacity, { value: 1, duration: 3, delay, ease: 'power2.out' });
    gsap.to(this.material.uniforms.uOpacity, { value: this.opacityFor('hero'), duration: 2.4, delay, ease: 'power2.out' });
    if (!this.opts.reducedMotion) {
      // start dispersed and gather into the hero form
      this.group.scale.setScalar(1.6);
      const t = this.targetScale;
      gsap.to(this.group.scale, { x: t, y: t, z: t, duration: 2.8, delay, ease: 'expo.out' });
      this.material.uniforms.uMix.value = 0.5;
      gsap.to(this.material.uniforms.uMix, { value: 1, duration: 2.6, delay, ease: 'power3.out' });
    }
  }

  /**
   * Morph to a formation. With an `anchor` (an image) the formation follows it on screen
   * and is sized so it never reaches the `avoid` elements (the copy).
   */
  morphTo(name: ShapeName, anchor: HTMLElement | null = null, avoid: HTMLElement[] = []) {
    this.anchor = anchor;
    this.avoid = avoid;
    if (name === this.current) return;
    const u = this.material.uniforms;
    const from = this.geometry.getAttribute('aFrom') as THREE.BufferAttribute;
    const to = this.geometry.getAttribute('aTo') as THREE.BufferAttribute;
    const fa = from.array as Float32Array, ta = to.array as Float32Array;

    // Bake the current (possibly mid-morph) state into aFrom so morphs can chain.
    const mixV = u.uMix.value as number;
    if (mixV >= 0.999) fa.set(ta);
    else {
      for (let i = 0; i < this.count; i++) {
        let m = Math.min(1, Math.max(0, mixV * 1.45 - this.rands[i] * 0.45));
        m = m * m * (3 - 2 * m);
        const j = i * 3;
        fa[j] += (ta[j] - fa[j]) * m;
        fa[j + 1] += (ta[j + 1] - fa[j + 1]) * m;
        fa[j + 2] += (ta[j + 2] - fa[j + 2]) * m;
      }
    }
    ta.set(this.shapes[name]);
    from.needsUpdate = true;
    to.needsUpdate = true;

    this.current = name;
    this.freeSpot = null;
    this.morphTween?.kill();
    u.uMix.value = 0;
    const dur = this.opts.reducedMotion ? 1.2 : 2.2;
    this.morphTween = gsap.to(u.uMix, { value: 1, duration: dur, ease: 'power2.inOut' });
    const meta = shapeMeta[name];
    gsap.to(u.uAccent, { value: meta.accent, duration: dur });
    // on narrow screens shapes sit behind copy, so keep them quieter there
    gsap.to(u.uOpacity, { value: this.opacityFor(name), duration: dur, overwrite: 'auto' });
    if (!this.tracking()) this.applyPlacement(name, dur);

    if (meta.face !== undefined) {
      // swing to the nearest equivalent of the preferred viewing angle
      const cur = this.inner.rotation.y;
      const TAU = Math.PI * 2;
      const target = meta.face + Math.round((cur - meta.face) / TAU) * TAU;
      this.face.v = cur;
      this.sway = 0;
      gsap.to(this.face, { v: target, duration: dur * 1.1, ease: 'power3.inOut', overwrite: true });
    }
  }

  /** The field is atmosphere, not foreground: keep it well under the type. */
  private opacityFor(name: ShapeName) {
    const narrow = this.opts.isMobile || window.innerWidth / window.innerHeight < 1.1;
    return shapeMeta[name].opacity * (narrow ? 0.42 : 0.62);
  }

  private placementFor(name: ShapeName) {
    const m = shapeMeta[name];
    const small = this.opts.isMobile || window.innerWidth / window.innerHeight < 1.1;
    return small ? { x: m.mx, y: m.my, s: m.mScale } : { x: m.x, y: m.y, s: m.scale };
  }

  /**
   * Where the formation should sit to stay behind the anchor image: centred on it, and
   * scaled so its extent stops short of every avoid element beside, above or below it.
   * Returns null while the image is off screen.
   */
  private anchorPlacement() {
    if (!this.anchor) return null;
    const w = window.innerWidth, h = window.innerHeight;
    const r = this.anchor.getBoundingClientRect();
    if (r.bottom < 0 || r.top > h || r.width === 0) {
      this.clipTarget.set(-1e4, -1e4, 1e4, 1e4);
      return null;
    }
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    // a wider gap sideways: rotation and perspective push formations out further horizontally
    const mx = 72, my = 28;
    let hw = r.width / 2 + Math.min(w * 0.2, 320);
    let hh = r.height / 2 + h * 0.3;
    // the copy's side of the image is off limits: particles are faded out past it (see uClip)
    const clip = this.clipTarget.set(-1e4, -1e4, 1e4, 1e4);
    const gap = 24;
    for (const el of this.avoid) {
      const a = el.getBoundingClientRect();
      if (a.width === 0) continue;
      const besideX = a.left >= r.right - 1 || a.right <= r.left + 1;
      const besideY = a.top >= r.bottom - 1 || a.bottom <= r.top + 1;
      if (besideX) {
        hw = Math.min(hw, (a.left >= r.right - 1 ? a.left - cx : cx - a.right) - mx);
        if (a.left >= r.right - 1) clip.z = Math.min(clip.z, a.left - gap);
        else clip.x = Math.max(clip.x, a.right + gap);
      } else if (besideY) {
        hh = Math.min(hh, (a.top >= r.bottom - 1 ? a.top - cy : cy - a.bottom) - my);
        if (a.top >= r.bottom - 1) clip.w = Math.min(clip.w, a.top - gap);
        else clip.y = Math.max(clip.y, a.bottom + gap);
      }
    }
    const k = this.worldPerPx();
    const SPAN = 5.4; // rough diameter of a formation at scale 1, incl. rotation and depth
    const s = Math.max(0.2, Math.min((2 * hw * k) / SPAN, (2 * hh * k) / SPAN));
    return { x: (cx - w / 2) * k, y: -(cy - h / 2) * k, s };
  }

  /** Placement follows the page (an image, or free space around copy) instead of a fixed spot. */
  private tracking() {
    return !!this.anchor || this.avoid.length > 0;
  }

  /**
   * For blocks with copy but no image: keep the formation at its usual spot if that is
   * clear of every avoid element; otherwise move it to the nearest clear space, shrinking
   * it to fit. Each candidate's radius is its distance to the nearest piece of copy.
   */
  private freePlacement() {
    const w = window.innerWidth, h = window.innerHeight;
    const k = this.worldPerPx();
    const SPAN = 5.4;
    const home = this.placementFor(this.current);
    const hx = w / 2 + home.x / k, hy = h / 2 - home.y / k;
    const r0 = (home.s * SPAN) / 2 / k;
    const rects = this.avoidRects().filter((a) => a.bottom > -h * 0.2 && a.top < h * 1.2);
    const margin = 32;
    const clear = (x: number, y: number) => {
      let d = r0;
      for (const a of rects) {
        const dx = Math.max(a.left - x, 0, x - a.right), dy = Math.max(a.top - y, 0, y - a.bottom);
        d = Math.min(d, Math.hypot(dx, dy) - margin);
      }
      // may bleed off the screen edge a little, never most of the way
      d = Math.min(d, x + r0 * 0.35, w - x + r0 * 0.35, y + r0 * 0.35, h - y + r0 * 0.35);
      return d;
    };
    let best = { x: hx, y: hy, r: clear(hx, hy), score: -Infinity };
    if (best.r < r0 * 0.9) {
      const step = Math.max(32, Math.min(w, h) / 14);
      for (let y = step / 2; y < h; y += step)
        for (let x = step / 2; x < w; x += step) {
          const r = clear(x, y);
          if (r < r0 * 0.3) continue;
          // big enough beats close to home, but home still pulls
          const score = r / r0 - (Math.hypot(x - hx, y - hy) / Math.max(w, h)) * 0.9;
          if (score > best.score) best = { x, y, r, score };
        }
      // hysteresis: don't hop between two near-equal spots while scrolling
      if (this.freeSpot && best.score - this.freeSpot.score < 0.08) {
        const r = clear(this.freeSpot.x, this.freeSpot.y);
        if (r >= r0 * 0.3) best = { ...this.freeSpot, r, score: this.freeSpot.score };
      }
      // nowhere clear (e.g. a phone full of copy): stay home as quiet background
      if (best.score === -Infinity) { this.freeSpot = null; return home; }
      this.freeSpot = best;
    } else this.freeSpot = null;
    const r = Math.max(r0 * 0.3, best.r);
    return { x: (best.x - w / 2) * k, y: -(best.y - h / 2) * k, s: (2 * r * k) / SPAN };
  }
  private freeSpot: { x: number; y: number; score: number } | null = null;
  private clipTarget = new THREE.Vector4(-1e4, -1e4, 1e4, 1e4);

  /** Headings and paragraphs are measured by their actual lines of text (their boxes span the full row). */
  private avoidRects() {
    const out: DOMRect[] = [];
    // the fixed header is copy on every screen
    for (const el of document.querySelectorAll('.header > *')) {
      const r = el.getBoundingClientRect();
      if (r.width) out.push(r);
    }
    for (const el of this.avoid) {
      if (/^(H[1-6]|P)$/.test(el.tagName)) {
        this.range.selectNodeContents(el);
        for (const r of this.range.getClientRects()) if (r.width > 1) out.push(r);
      } else {
        const r = el.getBoundingClientRect();
        if (r.width) out.push(r);
      }
    }
    return out;
  }
  private range = document.createRange();

  /** world units per CSS pixel on the z = 0 plane */
  private worldPerPx() {
    return (2 * this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / window.innerHeight;
  }

  private applyPlacement(name: ShapeName, dur: number) {
    const { x, y, s } = this.placementFor(name);
    this.targetScale = s;
    const vars = { duration: dur, ease: 'power3.inOut', overwrite: 'auto' as const };
    if (dur === 0) {
      this.group.position.set(x, y, 0);
      this.group.scale.setScalar(s);
      return;
    }
    gsap.to(this.group.position, { x, y, ...vars });
    gsap.to(this.group.scale, { x: s, y: s, z: s, ...vars });
  }

  setScrollVelocity(v: number) {
    this.scrollVel = v;
  }

  private onPointer = (e: PointerEvent) => {
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    this.lastMove = performance.now();
    this.pointerTarget = 1;
  };

  private onVisibility = () => {
    this.visible = document.visibilityState === 'visible';
    if (this.visible) { this.last = performance.now(); this.loop(); }
    else cancelAnimationFrame(this.raf);
  };

  private resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio, this.opts.isMobile ? 1.5 : 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.material.uniforms.uPixelRatio.value = pr;
    this.material.uniforms.uViewH.value = h;
    this.sparkleMaterial.uniforms.uPixelRatio.value = pr;
    this.sparkleMaterial.uniforms.uAspect.value = w / h;
    if (!this.tracking()) this.applyPlacement(this.current, 0);
  };

  private loop = () => {
    if (!this.visible) return;
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    const u = this.material.uniforms;
    const rm = this.opts.reducedMotion;
    u.uTime.value += dt * (rm ? 0.3 : 1);

    // pointer → world plane through the group's depth
    if (performance.now() - this.lastMove > 1400) this.pointerTarget = 0;
    u.uMouseStrength.value += ((rm ? 0.4 : 1) * this.pointerTarget - u.uMouseStrength.value) * 0.06;
    this.ray.setFromCamera(this.pointer, this.camera);
    this.ray.ray.intersectPlane(this.plane, this.pointerWorld);

    const su = this.sparkleMaterial.uniforms;
    su.uTime.value = u.uTime.value;
    su.uScroll.value = window.scrollY / window.innerHeight;

    // follow the anchor image (or the free space around copy); fall back to the
    // formation's own spot while the image is off screen
    if (this.tracking()) {
      const t = this.anchor ? this.anchorPlacement() ?? this.placementFor(this.current) : this.freePlacement();
      if (!this.anchored) {
        gsap.killTweensOf(this.group.position);
        gsap.killTweensOf(this.group.scale);
        this.anchored = true;
      }
      const f = 1 - Math.pow(0.002, dt);
      const g = this.group;
      g.position.x += (t.x - g.position.x) * f;
      g.position.y += (t.y - g.position.y) * f;
      g.scale.setScalar(g.scale.x + (t.s - g.scale.x) * f);
      this.targetScale = t.s;
    } else if (this.anchored) {
      this.anchored = false;
      this.applyPlacement(this.current, rm ? 1.2 : 2.2);
    }

    // clip window: snap open/closed edges, ease the ones that move with the page
    if (!this.anchor) this.clipTarget.set(-1e4, -1e4, 1e4, 1e4);
    const cl = u.uClip.value as THREE.Vector4;
    const ease = (cur: number, to: number) => (Math.abs(to) > 5e3 || Math.abs(cur) > 5e3 ? to : cur + (to - cur) * Math.min(1, dt * 10));
    cl.set(ease(cl.x, this.clipTarget.x), ease(cl.y, this.clipTarget.y), ease(cl.z, this.clipTarget.z), ease(cl.w, this.clipTarget.w));

    // idle spin + scroll-velocity spin + parallax tilt
    const meta = shapeMeta[this.current];
    this.scrollVel *= 0.92;
    u.uScrollVel.value += (Math.min(Math.abs(this.scrollVel) * 0.02, 1.2) - u.uScrollVel.value) * 0.1;
    if (meta.face !== undefined) {
      this.sway += dt;
      this.inner.rotation.y = this.face.v + Math.sin(this.sway * 0.35) * (rm ? 0 : 0.22);
    } else if (!rm) {
      this.inner.rotation.y += dt * meta.spin + this.scrollVel * 0.00025;
    }
    this.tilt.x += (this.pointer.y * 0.12 - this.tilt.x) * 0.03;
    this.tilt.y += (this.pointer.x * 0.18 - this.tilt.y) * 0.03;
    if (Math.abs(this.pointer.x) < 2) {
      this.group.rotation.x = this.tilt.x * (rm ? 0.3 : 1);
      this.camera.position.x = this.tilt.y * 1.2 * (rm ? 0.3 : 1);
      this.camera.lookAt(0, 0, 0);
    }
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.onPointer);
    window.removeEventListener('pointerdown', this.onPointer);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.geometry.dispose();
    this.material.dispose();
    this.sparkleGeometry.dispose();
    this.sparkleMaterial.dispose();
    this.renderer.dispose();
  }
}
