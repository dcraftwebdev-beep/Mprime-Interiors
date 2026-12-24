import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import SiteLink from '../standalone/SiteLink';

/*
 * The film of a home, lived in. No section of its own:
 * - A small still with a play button sits at the bottom left while the residence hero shows its tower.
 * - Only clicking it grows it out of that corner to cover the screen and plays it; scrolling never opens it, so the page
 *   scrolls straight on into the next section.
 * - When the film ends (or is closed) it shrinks back into the corner and the residence is there again.
 * Its pill buttons use the residence's .sb styles (:is(.hr, .hv, .mpj) .sb in HomeResidence.tsx).
 */

const INK = '#212121';
const BG = '#edeee5';
const SRC = '/assets/hero/mprime-hero.mp4';
const POSTER = '/assets/hero/mprime-hero-poster.webp';
const R = 14; // the small still's corner radius

const SbIn = ({ t }: { t: string }) => (
  <>
    <span className="sb-fill" aria-hidden="true" />
    <span className="sb-inner">
      <span className="sb-content is-main"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
      <span className="sb-content is-clone"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
    </span>
  </>
);

const Play = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg>
);

export default function HomeVideoHero() {
  const mini = useRef<HTMLButtonElement>(null);
  const full = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);   // the small still is on screen
  const [open, setOpen] = useState(false);     // the film covers the screen
  const api = useRef<{ play: () => void; close: () => void }>({ play: () => {}, close: () => {} });

  useEffect(() => {
    const html = document.documentElement;
    const wrap = document.querySelector('.hr-wrap') as HTMLElement | null;   // the residence hero's scroll
    const hr = document.querySelector('.hr') as HTMLElement | null;
    const box = full.current!, v = vid.current!, m = mini.current!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isOpen = false, busy = false;
    let tl: gsap.core.Timeline | null = null;

    const endY = () => (wrap ? wrap.offsetTop + wrap.offsetHeight - innerHeight : 0);
    // the corner the film grows out of and shrinks back into
    const corner = () => {
      const r = m.getBoundingClientRect();
      return `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round ${R}px)`;
    };

    // while the film covers the screen, the page under it stays put
    const hold = (e: Event) => { if (isOpen || busy) e.preventDefault(); };
    const key = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') close();
      if ([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key) && !(e.target as HTMLElement)?.closest?.('a, button')) e.preventDefault();
    };
    addEventListener('wheel', hold, { passive: false });
    addEventListener('touchmove', hold, { passive: false });
    addEventListener('keydown', key);

    const play = () => {
      if (isOpen || busy) return;
      isOpen = true; busy = true; setOpen(true);
      tl?.kill();
      v.currentTime = 0;
      v.play().catch(() => {});
      gsap.set(box, { visibility: 'visible', clipPath: corner() });
      if (reduce) { gsap.set(box, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }); busy = false; return; }
      tl = gsap.timeline({ onComplete: () => { busy = false; } })
        .to(box, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 1.25, ease: 'expo.inOut' }, 0)
        .fromTo(v, { scale: 1.35 }, { scale: 1, duration: 1.6, ease: 'expo.inOut' }, 0)
        .fromTo(box.querySelectorAll('.hv-in'), { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, 0.85)
        .fromTo(box.querySelectorAll('.hv-ui'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 1);
    };

    const close = () => {
      if (!isOpen || busy) return;
      busy = true; tl?.kill();
      const done = () => {
        v.pause(); gsap.set(box, { visibility: 'hidden' });
        isOpen = false; busy = false; setOpen(false); sync();
      };
      if (reduce) { done(); return; }
      tl = gsap.timeline({ onComplete: done })
        .to(box.querySelectorAll('.hv-in, .hv-ui'), { autoAlpha: 0, duration: 0.35, ease: 'power2.in' }, 0)
        .to(box, { clipPath: corner(), duration: 1.1, ease: 'expo.inOut' }, 0.15)
        .to(v, { scale: 1.35, duration: 1.1, ease: 'expo.inOut' }, 0.15);
    };
    api.current = { play, close };

    const tick = () => { if (bar.current && v.duration) bar.current.style.transform = `scaleX(${v.currentTime / v.duration})`; };
    v.addEventListener('timeupdate', tick);
    v.addEventListener('ended', close);

    // the still shows while the tower is on screen (not during the loader, the floor plan or the rooms)
    const sync = () => {
      const y = scrollY;
      setShown(!html.classList.contains('hm-loading') && hr?.dataset.at === 'tower' && y < endY() + 2);
    };

    const onScroll = () => sync();
    addEventListener('scroll', onScroll, { passive: true });
    const mo = new MutationObserver(sync);
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    if (hr) mo.observe(hr, { attributes: true, attributeFilter: ['data-at'] });
    sync();

    return () => {
      tl?.kill(); mo.disconnect();
      v.removeEventListener('timeupdate', tick); v.removeEventListener('ended', close);
      removeEventListener('scroll', onScroll); removeEventListener('wheel', hold); removeEventListener('touchmove', hold); removeEventListener('keydown', key);
    };
  }, []);

  return (
    <>
      {/* the small still, bottom right */}
      <button ref={mini} type="button" className={`hv-mini${shown && !open ? ' on' : ''}`} aria-label="Play the film" onClick={() => api.current.play()}>
        <img src={POSTER} alt="" />
        <span className="hv-mini-p"><Play /></span>
        <span className="hv-mini-t"><b>The film</b><i>0:39</i></span>
      </button>

      {/* the film, grown out of that corner to cover the screen */}
      <div ref={full} className="hv" role="dialog" aria-modal="true" aria-label="A home, lived in" aria-hidden={!open}>
        <video ref={vid} className="hv-vid" src={SRC} poster={POSTER} muted playsInline preload="metadata" />
        <div className="hv-shade" aria-hidden="true" />
        <div className="hv-text">
          <span className="hv-m"><p className="hv-k hv-in">M Prime Interiors · Lived in</p></span>
          <span className="hv-m"><h2 className="hv-t hv-in">Homes made<br />for living.</h2></span>
          <span className="hv-m"><span className="hv-cta hv-in">
            <SiteLink className="sb hv-main" href="/projects/" data-curtain-title="Our Projects"><SbIn t="View our works" /></SiteLink>
            <SiteLink className="sb hv-line" href="/contact/" data-curtain-title="Contact"><SbIn t="Plan a home like this" /></SiteLink>
          </span></span>
        </div>
        <button type="button" className="hv-x hv-ui" aria-label="Close the film" onClick={() => api.current.close()}>
          <span>Close</span><i aria-hidden="true" />
        </button>
        <span className="hv-bar hv-ui" aria-hidden="true"><span ref={bar} /></span>
      </div>

      <style jsx global>{`
        .hv-mini { position: fixed; z-index: 35; left: calc(2rem + 40px + 14px); /* clear of the music button in the corner */ bottom: calc(clamp(16px, 2.1vw, 30px) + env(safe-area-inset-bottom));
          width: clamp(190px, 15vw, 260px); aspect-ratio: 16 / 9; padding: 0; border: 0; border-radius: ${R}px; overflow: hidden; background: ${INK}; cursor: pointer; isolation: isolate;
          opacity: 0; visibility: hidden; transform: translateY(14px) scale(0.96); transform-origin: 0 100%;
          transition: opacity 0.5s ease, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), visibility 0s linear 0.5s; }
        .hv-mini.on { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
        .hv-mini img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; transform: scale(1.02); transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1); }
        .hv-mini::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, rgba(33, 33, 33, 0.65) 0%, rgba(33, 33, 33, 0) 60%); }
        .hv-mini:hover img { transform: scale(1.1); }
        .hv-mini-p { position: absolute; z-index: 1; left: 50%; top: 50%; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; display: grid; place-items: center;
          background: ${BG}; color: ${INK}; transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
        .hv-mini-p svg { width: 16px; height: 16px; fill: currentColor; margin-left: 2px; }
        .hv-mini:hover .hv-mini-p { transform: scale(1.15); }
        .hv-mini-t { position: absolute; z-index: 1; left: 12px; right: 12px; bottom: 10px; display: flex; justify-content: space-between; align-items: baseline;
          font: 500 10px/1 'Hanken Grotesk', system-ui, sans-serif; letter-spacing: 0.16em; text-transform: uppercase; color: #fff; }
        .hv-mini-t i { font-style: normal; letter-spacing: 0.04em; opacity: 0.75; font-variant-numeric: tabular-nums; }

        .hv { --gut: clamp(16px, 2.1vw, 30px); position: fixed; inset: 0; z-index: 95; overflow: hidden; background: ${INK}; color: #fff; visibility: hidden;
          font: 400 16px/1.3 'Hanken Grotesk', system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
        .hv-vid { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
        .hv-shade { position: absolute; inset: 0; pointer-events: none;
          background: linear-gradient(0deg, rgba(33, 33, 33, 0.7) 0%, rgba(33, 33, 33, 0) 50%), linear-gradient(180deg, rgba(33, 33, 33, 0.45) 0%, rgba(33, 33, 33, 0) 22%); }
        .hv-text { position: absolute; left: var(--gut); right: var(--gut); bottom: calc(var(--gut) + 22px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 18px; }
        .hv-m { display: block; overflow: hidden; padding-bottom: 0.08em; }
        .hv-k { margin: 0; font-size: 12px; font-weight: 500; letter-spacing: 0.16em; text-transform: uppercase; color: rgba(255, 255, 255, 0.75); }
        .hv-t { margin: 0; font: 500 clamp(48px, 7vw, 120px)/0.86 'Hanken Grotesk', system-ui, sans-serif; letter-spacing: -0.04em; color: ${BG}; }
        .hv-cta { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 6px; }
        .hv .sb.hv-main { --bg: ${BG}; --t: ${INK}; --hf: ${INK}; --ht: #fff; border: 1px solid ${BG}; }
        .hv .sb.hv-line { --bg: transparent; --t: #fff; --hf: #fff; --ht: ${INK}; border: 1px solid rgba(255, 255, 255, 0.8); }
        .hv-x { position: absolute; top: calc(var(--gut) + env(safe-area-inset-top)); right: var(--gut); display: flex; align-items: center; gap: 12px; padding: 0; border: 0; background: none; color: #fff; cursor: pointer;
          font: 500 11px/1 'Hanken Grotesk', system-ui, sans-serif; letter-spacing: 0.18em; text-transform: uppercase; }
        .hv-x i { position: relative; width: 38px; height: 38px; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.6); transition: background 0.3s ease, border-color 0.3s ease, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
        .hv-x i::before, .hv-x i::after { content: ''; position: absolute; left: 50%; top: 50%; width: 12px; height: 1.5px; margin: -0.75px 0 0 -6px; background: currentColor; transform: rotate(45deg); }
        .hv-x i::after { transform: rotate(-45deg); }
        .hv-x:hover i { background: #fff; border-color: #fff; color: ${INK}; transform: rotate(90deg); }
        .hv-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgba(255, 255, 255, 0.18); }
        .hv-bar span { position: absolute; inset: 0; background: ${BG}; transform: scaleX(0); transform-origin: 0 50%; }

        @media (max-width: 820px) {
          .hv-mini { width: 150px; bottom: calc(clamp(16px, 2.1vw, 30px) + 140px + env(safe-area-inset-bottom)); }
          .hv-mini-p { width: 32px; height: 32px; margin: -16px 0 0 -16px; }
          .hv-mini-p svg { width: 13px; height: 13px; }
          .hv-mini-t { left: 9px; right: 9px; bottom: 8px; font-size: 9px; }
          .hv-text { bottom: calc(var(--gut) + 30px + env(safe-area-inset-bottom)); }
          .hv-cta .sb { font-size: 13px; }
          .hv-x span { display: none; }
        }
        @media (prefers-reduced-motion: reduce) { .hv-mini, .hv-mini img, .hv-mini-p { transition: none; } }
      `}</style>
    </>
  );
}
