# Ahmet Adm — Portfolio

React + TypeScript + Three.js + GSAP/ScrollTrigger + Lenis + SCSS, built with Vite.

```bash
npm install
npm run dev            # local dev server
npm run build          # type-check + production build → dist/
npm run build:single   # one self-contained index.html → dist-single/
```

## Edit content
All copy, projects, experience, credentials and contact links live in `src/content.ts`.

- **Project screenshots:** put an image in `public/projects/` and set `image: '/projects/<file>'` on the project.
  `kind: 'mobile'` shows it in a phone frame, `'web'` in a browser frame; `bare: true` shows it without a frame
  (for images that already contain mockups).
- **Portrait:** `public/me.webp` (`site.portrait`), or the looping clip `public/me-loop.*` (`site.portraitVideo`).
  `site.heroVideo` also plays the clip on the right of the hero.
- **Accent colour:** `$accent` in `src/styles/theme.scss` and the two `palette` colours in `src/main.tsx`.

## Structure
```
src/
  content.ts               all copy + project data
  App.tsx                  wires the particle field to scroll (each [data-shape] block morphs it)
  three/
    shapes.ts              particle formations + per-shape placement/accent
    shaders.ts             morph/disperse vertex shader, glow fragment, parallax sparkles
    ParticleField.ts       persistent background (morph, pointer repulsion, scroll spin, image anchoring)
  components/              Loader, Header (+ fullscreen menu), Cursor, SectionIndicator,
                           Hero, Identity, Approach, Work, Experience, Playground (automation lab), Contact
  lib/scroll.ts            Lenis ↔ ScrollTrigger sync, scrollTo, lock
  lib/anim.ts              reusable reveal helpers (masked words, hairlines, fades)
  styles/                  main → type → theme → brand (fonts + type system) → playground
```

## Background field
- `data-shape="name"` on a section morphs the field when the section reaches the middle of the screen;
  `data-shape="a,b"` steps through several formations as the section scrolls by.
- Inside a section, `data-shape-anchor` marks an image the field should sit behind, and `data-shape-avoid`
  marks copy it must stay clear of.
- New formation: add a builder to `builders` and an entry to `shapeMeta` in `three/shapes.ts`, and the name
  to `ShapeName` in `content.ts`.

## Notes
- Fonts (Unbounded, Inter Tight, IBM Plex Mono) are bundled from Fontsource npm packages.
- `prefers-reduced-motion`: no smooth scroll, no dispersal bursts, no spin, no clip autoplay, instant reveals.
- The field pauses when the tab is hidden.
