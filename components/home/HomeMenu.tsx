import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import SiteLink from '../standalone/SiteLink';
import { SITE_MENU } from '../standalone/siteLinks';

/**
 * The home page's menu, built the way the reference's is: a small black box at the bottom right holding two short
 * lines. Hovering it (or a tap) grows the box into a large rounded panel with the pages in big type; leaving it shrinks
 * the panel back. Timings follow the reference: the box grows over .6 to .9s (expo out), the links slide in from the
 * right .025s apart from .15s, the close mark slides in from the left, and closing plays the same timeline back at 1.7x.
 */
// on the home page only the three main pages, like the reference's Works, About and Let's talk
const HOME_LINKS = ['/projects/', '/about/', '/contact/'].map((h) => SITE_MENU.find((l) => l.href === h)!);
const LIGHT = '#edeee5';
type MenuLink = { href: string; label: string };
// the menu speaks in full phrases rather than one-word labels
const MENU_WORDS: Record<string, string> = {
  '/': 'Home',
  '/about/': 'About M Prime',
  '/projects/': 'Our Projects',
  '/process/': 'Our Work Process',
  '/clients/': 'Our Clients',
  '/design-your-space/': 'Design Your Space',
  '/symphony-of-spaces/': 'Symphony of Spaces',
  '/contact/': 'Contact Us',
  '/world/': 'World of M Prime',
};

/**
 * corner "bottom": the home page's box, fixed at the bottom right. corner "top": every other page's, sitting in the
 * header's top right corner and opening down and to the left, with every page of the site in slightly smaller type.
 * onLink lets a page take over a click (the 3D pages move between their own pages without a page load).
 */
export default function HomeMenu({ corner = 'bottom', links = HOME_LINKS, current, onLink, linkAttrs, inHeader, headerSel }: {
  corner?: 'top' | 'bottom';
  links?: MenuLink[];
  current?: string;
  onLink?: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => boolean | void;
  linkAttrs?: (href: string) => Record<string, string>;
  // pages the header already shows as links: left out of the menu (768 px and up) while those header links are on screen
  inHeader?: string[];
  headerSel?: string;
} = {}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const root = wrap.current!;
    const q = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as unknown as T;
    const qa = <T extends Element = HTMLElement>(s: string) => Array.from(root.querySelectorAll(s)) as unknown as T[];
    const box = q('.hmm-box');
    const panel = q('.hmm-panel');
    const btn = q<HTMLButtonElement>('.hmm-btn');
    const lines = qa('.hmm-line');
    const close = q<HTMLButtonElement>('.hmm-close');
    const closeMark = q('.hmm-close svg');
    const links = qa<HTMLAnchorElement>('.hmm-link');
    const hi = q('.hmm-hi');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const ease = 'expo.out';

    let size = { width: 0, height: 0 };
    const measure = () => { size = { width: panel.offsetWidth, height: panel.offsetHeight }; };
    measure();

    gsap.set(box, { width: 60, height: 40, borderRadius: 3 });
    gsap.set(links, { x: 40 });
    gsap.set(close, { x: -60 });

    const n = links.length;
    const linksEnd = reduce ? 0 : 0.15 + (n - 1) * 0.025 + 0.65;
    const d = reduce ? 0 : 0.65;
    const tl = gsap.timeline({
      paused: true,
      onReverseComplete: () => {
        root.classList.remove('is-open');
        gsap.to(lines, { x: 0, duration: reduce ? 0 : 0.2, ease, stagger: reduce ? 0 : 0.08 });
      },
    });
    const grow = gsap.to(box, {
      width: () => size.width, height: () => size.height, borderRadius: 10,
      duration: reduce ? 0 : Math.max(0.6, linksEnd), ease, immediateRender: false,
    });
    tl.add(grow, 0);
    links.forEach((a, i) => tl.to(a, { x: 0, duration: d, ease }, reduce ? 0 : 0.15 + 0.025 * i));
    tl.to(close, { x: 0, duration: d, ease }, reduce ? 0 : Math.max(0, linksEnd - 0.65));

    let isOpen = false;
    let wait: gsap.core.Tween | null = null;
    // the header's own links are on screen (wide screens, page not scrolled): the menu leaves those pages out
    const headerShown = () => {
      const h = headerSel ? document.querySelector<HTMLElement>(headerSel) : null;
      if (!h || !window.matchMedia('(min-width: 768px)').matches) return false;
      const cs = getComputedStyle(h), r = h.getBoundingClientRect();
      return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.1 && r.width > 0;
    };
    const doOpen = () => {
      if (isOpen) return;
      isOpen = true;
      setOpen(true);
      root.classList.toggle('hmm--trim', headerShown());
      root.classList.add('is-open');
      document.body.classList.add('hm-menu-open');
      measure();
      grow.invalidate();
      // the two lines leave to the left as the box opens
      gsap.killTweensOf(lines);
      gsap.to(lines, { x: -size.width, duration: reduce ? 0 : 0.75, ease, stagger: reduce ? 0 : 0.08 });
      wait?.kill();
      if (reduce) { tl.timeScale(1).play(); return; }
      wait = gsap.delayedCall(0.15, () => { wait = null; tl.timeScale(1).play(); });
    };
    const doClose = () => {
      if (!isOpen) return;
      isOpen = false;
      setOpen(false);
      document.body.classList.remove('hm-menu-open');
      wait?.kill(); wait = null;
      hideHi(true);
      if (root.contains(document.activeElement)) btn.focus({ preventScroll: true });
      if (tl.time() === 0) tl.eventCallback('onReverseComplete')?.();
      else tl.timeScale(1.7).reverse();
      gsap.killTweensOf(closeMark, 'rotation');
      gsap.set(closeMark, { rotation: 0 });
    };

    // the light block that slides behind the link under the pointer, turning its letters dark (difference blend)
    let hiOn = false;
    const toLink = (a: HTMLElement) => {
      // a link sized to its words (the home box) grows to the left by the arrow that opens in front of it
      const ar = a.querySelector<HTMLElement>('.hmm-ar');
      const grows = ar && getComputedStyle(a.parentElement!.parentElement!).alignItems !== 'stretch';
      const extra = grows ? Math.max(0, parseFloat(getComputedStyle(a).fontSize) * 1.05 - ar!.offsetWidth) : 0;
      const box = { top: a.offsetTop, left: a.offsetLeft - extra, width: a.offsetWidth + extra, height: a.offsetHeight };
      gsap.killTweensOf(hi);
      if (!hiOn) {
        hiOn = true;
        gsap.set(hi, { ...box, autoAlpha: 1, clipPath: 'inset(0% 100% 0% 0%)' });
        gsap.to(hi, { clipPath: 'inset(0% 0% 0% 0%)', duration: reduce ? 0 : 0.5, ease });
      } else gsap.to(hi, { ...box, clipPath: 'inset(0% 0% 0% 0%)', duration: reduce ? 0 : 0.5, ease });
    };
    function hideHi(now = false) {
      if (!hiOn) return;
      hiOn = false;
      gsap.killTweensOf(hi);
      if (now) gsap.set(hi, { autoAlpha: 0 });
      else gsap.to(hi, { clipPath: 'inset(0% 0% 0% 100%)', duration: reduce ? 0 : 0.5, ease, onComplete: () => { gsap.set(hi, { autoAlpha: 0 }); } });
    }
    const nav = q('.hmm-nav');

    const onEnter = () => { if (canHover.matches) doOpen(); };
    const onLeave = () => { if (canHover.matches) doClose(); };
    const onBtn = () => (isOpen ? doClose() : doOpen());
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') doClose(); };
    const onSpin = () => { gsap.killTweensOf(closeMark, 'rotation'); gsap.fromTo(closeMark, { rotation: 0 }, { rotation: 360, duration: reduce ? 0 : 0.6, ease }); };
    const onNavLeave = () => hideHi();
    const enters = links.map((a) => { const f = () => toLink(a); a.addEventListener('mouseenter', f); a.addEventListener('focus', f); return () => { a.removeEventListener('mouseenter', f); a.removeEventListener('focus', f); }; });
    const onResize = () => { measure(); grow.invalidate(); if (isOpen) gsap.set(box, { width: size.width, height: size.height, borderRadius: 10 }); };
    // a tap outside the open panel closes it (touch screens have no mouseleave)
    const onDoc = (e: PointerEvent) => { if (isOpen && !box.contains(e.target as Node)) doClose(); };
    // mouseleave alone can be missed (a fast flick, the pointer leaving the window, a layer above the box), so any
    // mouse move outside the open panel's area closes it too. The panel's own rect is the full open size even while
    // the box is still growing, so moving into the area that is about to open does not close it.
    const onMove = (e: PointerEvent) => {
      if (!isOpen || e.pointerType !== 'mouse' || !canHover.matches) return;
      const r = panel.getBoundingClientRect();
      if (e.clientX < r.left - 2 || e.clientX > r.right + 2 || e.clientY < r.top - 2 || e.clientY > r.bottom + 2) doClose();
    };
    const onOut = (e: MouseEvent) => { if (!e.relatedTarget && canHover.matches) doClose(); };

    closeRef.current = doClose;
    box.addEventListener('mouseenter', onEnter);
    box.addEventListener('mouseleave', onLeave);
    btn.addEventListener('click', onBtn);
    close.addEventListener('click', doClose);
    close.addEventListener('mouseenter', onSpin);
    nav.addEventListener('mouseleave', onNavLeave);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerdown', onDoc);
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseout', onOut);
    window.addEventListener('blur', doClose);
    document.fonts?.ready.then(onResize);

    return () => {
      box.removeEventListener('mouseenter', onEnter);
      box.removeEventListener('mouseleave', onLeave);
      btn.removeEventListener('click', onBtn);
      close.removeEventListener('click', doClose);
      close.removeEventListener('mouseenter', onSpin);
      nav.removeEventListener('mouseleave', onNavLeave);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerdown', onDoc);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseout', onOut);
      window.removeEventListener('blur', doClose);
      enters.forEach((k) => k());
      wait?.kill();
      tl.kill();
      document.body.classList.remove('hm-menu-open');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={wrap} className={`hmm${corner === 'top' ? ' hmm--top' : ''}`} data-cursor="hide">
      <div className="hmm-box">
        <div className="hmm-panel" aria-hidden={!open} inert={!open}>
          <button type="button" className="hmm-close" aria-label="Close menu">
            <svg viewBox="0 0 100 100" aria-hidden="true"><line x1="10" y1="10" x2="90" y2="90" /><line x1="90" y1="10" x2="10" y2="90" /></svg>
          </button>
          <nav className="hmm-nav" aria-label="Main">
            <span className="hmm-hi" aria-hidden="true" />
            {links.map((l) => (
              <span key={l.href} className="hmm-row" data-dup={inHeader?.includes(l.href) ? '' : undefined}>
                <SiteLink
                  href={l.href}
                  className="hmm-link"
                  {...(linkAttrs?.(l.href) ?? {})}
                  aria-current={current && l.href === current ? 'page' : undefined}
                  onClick={(e) => { if (onLink?.(e, l.href)) closeRef.current?.(); }}
                >
                  <span className="hmm-ar" aria-hidden="true">{'⮡'}</span>{MENU_WORDS[l.href] ?? l.label}
                </SiteLink>
              </span>
            ))}
          </nav>
        </div>
        <button type="button" className="hmm-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
          <span className="hmm-line" />
          <span className="hmm-line" />
        </button>
      </div>

      <style jsx global>{`
        .hmm { position: fixed; right: var(--gut, 24px); bottom: var(--gut, 24px); z-index: 40; }
        .hmm-box { position: relative; width: 60px; height: 40px; border-radius: 3px; background: #111; overflow: hidden; }
        .hmm-panel {
          position: absolute; right: 0; bottom: 0; box-sizing: border-box;
          width: max-content; max-width: calc(100vw - 2 * var(--gut, 24px));
          padding: 20px 20px 56px 32px; display: flex; flex-direction: column; gap: 20px; color: ${LIGHT};
        }
        .hmm-close { align-self: flex-start; width: 40px; height: 40px; margin: -10px 0 0 -10px; padding: 10px; border: 0; background: none; cursor: pointer; }
        .hmm-close svg { display: block; width: 100%; height: 100%; overflow: visible; }
        .hmm-close line { stroke: ${LIGHT}; stroke-width: 15; stroke-linecap: butt; }
        .hmm-nav { position: relative; display: flex; flex-direction: column; align-items: flex-end; }
        .hmm-row { display: block; overflow: hidden; }
        .hmm-link {
          display: block; padding: 0 6px; color: ${LIGHT}; text-decoration: none; text-align: right;
          font: 300 clamp(26px, 2.4vw, 40px)/1.18 var(--sans, system-ui), sans-serif; letter-spacing: -0.02em;
        }
        .hmm-link:focus-visible { outline: none; }
        /* the Contact page's arrow: under the pointer an arrow opens in front of the name, pushing it along */
        .hmm-ar { display: inline-block; width: 0; overflow: hidden; vertical-align: top; opacity: 0; transition: width 0.8s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s; }
        .hmm-link:hover .hmm-ar, .hmm-link:focus-visible .hmm-ar { width: 1.05em; opacity: 1; }
        .hmm-hi { position: absolute; z-index: 1; left: 0; top: 0; width: 0; height: 0; background: ${LIGHT}; mix-blend-mode: difference; pointer-events: none; visibility: hidden; opacity: 0; border-radius: 2px; }
        .hmm-btn {
          position: absolute; right: 0; bottom: 0; z-index: 2; width: 60px; height: 40px; padding: 0; border: 0;
          background: #111; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
        }
        .hmm.is-open .hmm-btn { pointer-events: none; }
        /* the site's chat button sits just above the menu box: it steps aside while the panel is open */
        body.hm-menu-open .mpc-launch, body.hm-menu-open .mpc-hello { opacity: 0 !important; pointer-events: none !important; }
        .hmm-line { display: block; width: 30px; height: 2px; background: ${LIGHT}; }
        /* the other pages: in the header's top right corner, opening down and to the left */
        .hmm.hmm--top { position: relative; right: auto; bottom: auto; width: 60px; height: 40px; z-index: 90; flex: none; }
        .hmm--top .hmm-box { position: absolute; top: 0; right: 0; }
        .hmm--top .hmm-panel { top: 0; bottom: auto; min-width: 300px; padding: 22px 22px 26px; gap: 18px; }
        .hmm--top .hmm-nav { align-items: stretch; }
        .hmm--trim .hmm-row[data-dup] { display: none; }
        .hmm--top .hmm-btn { top: 0; bottom: auto; }
        .hmm--top .hmm-link { text-align: left; font-weight: 400; font-size: clamp(20px, 1.5vw, 26px); line-height: 1.25; letter-spacing: -0.01em; padding: 7px 10px; }
        .hmm--top .hmm-link[aria-current='page'] { opacity: 0.45; }
      `}</style>
    </div>
  );
}
