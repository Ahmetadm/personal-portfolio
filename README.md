# Ahmet — Creative Developer Portfolio

React + TypeScript + Three.js + GSAP/ScrollTrigger + Lenis + SCSS.

```bash
npm install
npm run dev            # local dev server
npm run build          # type-check + production build → dist/
npm run build:single   # one self-contained index.html → dist-single/
```

## Edit content
All copy, projects, experience, credentials and contact links live in `src/content.ts`.

- **Project screenshots:** put an image in `public/projects/` and set `image: '/projects/<file>'` on the project.
  `kind: 'mobile'` shows it in a phone frame, `'web'` in a browser frame.
- **Portrait:** `public/me.webp`, set via `site.portrait` in `src/content.ts`.
- **Accent colour:** change `$accent` in `src/styles/theme.scss` and the two `palette` colours in `src/main.tsx`.

## Structure
```
src/
  content.ts               all copy + project data
  App.tsx                  wires the field to scroll (each [data-shape] block morphs it)
  three/
    shapes.ts              8 generative formations + per-shape placement/accent
    shaders.ts             simplex-noise morph/disperse vertex shader, glow fragment
    ParticleField.ts       persistent background system (morph, pointer repulsion, scroll spin)
    PlaygroundSim.ts       interactive lab: text sampling, attract / repel / vortex, scatter / reform
  components/              Loader, Header (+ fullscreen menu), Cursor, SectionIndicator,
                           Hero, Identity, Work, Experience, Playground, Contact, SplitText
  lib/scroll.ts            Lenis ↔ ScrollTrigger sync, scrollTo, lock
  lib/anim.ts              reusable reveal helpers (masked words, hairlines, fades)
  styles/main.scss         tokens, layout, responsive + reduced-motion rules
```

## Adding a new formation
1. Write a builder in `three/shapes.ts` returning `Float32Array(n*3)`, add it to `builders` and `shapeMeta`.
2. Add the name to `ShapeName` in `content.ts`.
3. Put `data-shape="yourShape"` on any section — the field morphs when it reaches the middle of the screen.

## Notes
- Fonts (Archivo condensed, Bricolage Grotesque, Instrument Serif, JetBrains Mono) are bundled from Fontsource npm packages.
- `prefers-reduced-motion`: no smooth scroll, no dispersal bursts, no spin, instant reveals.
- Mobile: half the particles, lower pixel ratio, quieter shapes behind copy, touch-drag in the lab.
- The lab only simulates while visible (IntersectionObserver); the field pauses when the tab is hidden.
