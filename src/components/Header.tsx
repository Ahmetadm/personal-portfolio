import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { navItems, site } from '../content';
import { gsap, lockScroll, scrollToId } from '../lib/scroll';

export function Header({ reducedMotion }: { reducedMotion: boolean }) {
  const [open, setOpen] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline>();

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(overlay.current, { clipPath: 'inset(0% 0% 100% 0%)', visibility: 'hidden' });
      tl.current = gsap
        .timeline({ paused: true })
        .set(overlay.current, { visibility: 'visible' })
        .to(overlay.current, { clipPath: 'inset(0% 0% 0% 0%)', duration: reducedMotion ? 0.01 : 1, ease: 'expo.inOut' })
        .from('.menu__item .menu__main .w', { yPercent: 110, duration: reducedMotion ? 0.01 : 1.1, stagger: 0.06, ease: 'expo.out' }, '-=0.45')
        .from('.menu__idx, .menu__foot > *', { opacity: 0, y: 12, duration: 0.6, stagger: 0.03 }, '-=0.9');
    }, overlay);
    return () => ctx.revert();
  }, [reducedMotion]);

  useEffect(() => {
    if (!tl.current) return;
    if (open) tl.current.timeScale(1).play();
    else tl.current.timeScale(1.6).reverse();
    lockScroll(open);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    setTimeout(() => scrollToId(id), reducedMotion ? 0 : 650);
  };

  return (
    <>
      <header className="header">
        <button className="brand" onClick={() => scrollToId('top')} data-cursor aria-label="adm. — back to top">
          <span className="brand__logo">adm<span className="brand__dot" aria-hidden="true" /></span>
        </button>
        <span className="mono header__mid">Software Engineer / Problem Solver</span>
        <button
          className={`menu-btn ${open ? 'is-open' : ''}`}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="menu"
          data-cursor
        >
          <span className="menu-btn__label mono">
            <span data-text="Close">Menu</span>
          </span>
          <span className="menu-btn__icon" aria-hidden="true"><i /><i /></span>
        </button>
      </header>

      <div className="menu" id="menu" ref={overlay} aria-hidden={!open}>
        <nav className="menu__nav" aria-label="Primary">
          <ol>
            {navItems.map((item) => (
              <li key={item.target} className="menu__item">
                <span className="mono menu__idx">({item.index})</span>
                <button onClick={() => go(item.target)} tabIndex={open ? 0 : -1} data-cursor>
                  <span className="mask menu__main"><span className="w">{item.label}</span></span>
                  <span className="mask menu__ghost" aria-hidden="true"><span className="w"><em>{item.label}</em></span></span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className="menu__foot mono">
          <a href={`mailto:${site.contact.email}`} tabIndex={open ? 0 : -1}>{site.contact.email}</a>
          <a href={site.contact.linkedin} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>LinkedIn ↗</a>
          <span>© {site.year}</span>
        </div>
      </div>
    </>
  );
}
