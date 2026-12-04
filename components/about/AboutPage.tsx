import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import SiteLink from '../standalone/SiteLink';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import NavBar from '../standalone/NavBar';
import { attachDomLens } from '../lens/domLens';
import { PROJECTS, pic, clientLink } from '../../content/projects.mjs';

/**
 * About (/about/), on the flow and motion of a studio "about" page, in M Prime's own words, colours and fonts.
 *
 *  1. Hero (the reference's work page): a film fills the screen, fixed, and eases out of a slight zoom as the page
 *     scrolls; after a moment the page glides up by half a screen on its own, bringing up the cream panel with
 *     "M PRIME STUDIO" in large capitals. The title pins 20 px from the top and shrinks into a small header title over
 *     the next 270 px of scroll, then stays there for the whole page, drawn in difference so it reads on any ground.
 *  2. Description and credits: a label and a large paragraph whose words rise into place, then a row with the year
 *     and a button, what we do, and a short studio table.
 *  3. Showreel: a label, then the film across ten of twelve columns on a half dark, half cream ground, a "Play" tag
 *     following the cursor and the film opening full screen on click.
 *  4. About us: the statement rises line by line, four lists of what we do, labels unscramble.
 *  5. Clients (in place of awards): a large title and one row per client; rows rise, unscramble and fill on hover.
 *  6. Closing lines and two large buttons that slide in from the sides as you reach the end.
 * The whole page bends with the speed of the scroll: section edges arc and the content curves, then settles.
 */

const CLIENTS = PROJECTS.filter((p) => p.key !== 'experiment');
const REEL = '/dummy/video-1.mp4';
const YEAR = '2026';
// the film behind the hero (placeholder footage)
const HERO_FILM = '/assets/about/mprime-about.mp4';
const TITLE = ['M PRIME', 'STUDIO'];
const INTRO = 'M PRIME is an architecture, construction and interior design studio. We draw every space in 3D first, then build and furnish it ourselves, so the home, workplace or stay you approved on screen is the one you walk into.';
const DOES = ['Architecture', 'Construction', 'Interior Design', 'Custom Furniture', '3D Visualisation', 'Turnkey Handover'];
const STUDIO: [string, string, string][] = [
  ['3 cities', 'Coimbatore, Madurai, Chennai', 'Tamil Nadu'],
  ['3D', 'Design first', 'Every project'],
  ['1 team', 'Site to cushion', 'Turnkey'],
];

const ABOUT_LINES = [
  'M PRIME© is an architecture,',
  'construction and interior',
  'design studio in Coimbatore,',
  'Madurai and Chennai. We design',
  'homes, workplaces and stays',
  'in 3D, then build them, from',
  'site to cushion.',
];

const SERVICES: [string, string[]][] = [
  ['Architectural design', ['Concept Design', 'Planning and Approvals', 'Elevations', 'Working Drawings', '3D Visualisation']],
  ['Construction', ['New Builds', 'Structural Works', 'Renovations', 'Site Supervision', 'Turnkey Handover']],
  ['Interior design', ['Space Planning', 'Residential Interiors', 'Commercial Interiors', 'Hospitality Interiors', 'Lighting Design']],
  ['Custom furniture', ['Kitchens', 'Wardrobes', 'Joinery', 'Loose Furniture', 'Soft Furnishings']],
];

const CLOSING: React.ReactNode[] = [
  <>©M PRIME <em>Studio</em></>,
  <>ONE TEAM FROM</>,
  <>FIRST LINE TO LAST CUSHION.</>,
  <>M PRIME <em>Architecture</em>,</>,
  <>M PRIME <em>Construction</em>,</>,
  <>M PRIME <em>Interiors</em>.</>,
];

/* ---------- scramble ---------- */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const swapFor = (ch: string) => (/[0-9]/.test(ch) ? DIGITS : /[A-Z]/.test(ch) ? GLYPHS : /[a-z]/.test(ch) ? GLYPHS.toLowerCase() : '');
type Scr = HTMLElement & { _sc?: gsap.core.Tween };

/** letters run through other glyphs and settle from left to right on the real text */
function scramble(el: Scr, text: string, duration = 0.8) {
  el._sc?.kill();
  const o = { p: 0 };
  el._sc = gsap.to(o, {
    p: 1, duration, ease: 'none',
    onUpdate: () => {
      const done = Math.floor(o.p * text.length);
      let s = text.slice(0, done);
      for (let i = done; i < text.length; i++) {
        const pool = swapFor(text[i]);
        s += pool ? pool[(Math.random() * pool.length) | 0] : text[i];
      }
      el.textContent = s;
    },
    onComplete: () => { el.textContent = text; },
  });
}


// the map for the bend: a smooth arc across the width, grey (no shift) at the edges and brightest green in the middle,
// so the middle of each section moves more than its sides. Drawn once in the browser, wide enough to stay smooth.
function bendMap() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 2;
  const x = c.getContext('2d')!;
  const img = x.createImageData(1024, 2);
  for (let i = 0; i < 1024; i++) {
    const u = i / 1023;
    const g = Math.round(128 + 127 * 0.5 * (1 + Math.cos(Math.PI * (2 * u - 1))));
    for (let r = 0; r < 2; r++) { const k = (r * 1024 + i) * 4; img.data[k] = 128; img.data[k + 1] = g; img.data[k + 2] = 128; img.data[k + 3] = 255; }
  }
  x.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * The site's own button (the engine's .btn--regular .btn--fill): a pill with the label and a small arrow.
 * On hover a fill rises from the bottom while the label drops away and a copy rolls in from above, its arrow sliding in.
 */
function SiteButton({ href, label, dark = false, className = '' }: { href: string; label: string; dark?: boolean; className?: string }) {
  const inner = (cls: string) => (
    <span className={`sb-content ${cls}`}>
      <span className="sb-text">{label}</span>
      <svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg>
    </span>
  );
  const kids = (
    <>
      <span className="sb-fill" aria-hidden="true" />
      <span className="sb-inner">{inner('is-main')}{inner('is-clone')}</span>
    </>
  );
  const cls = `sb${dark ? ' sb--dark' : ''} ${className}`;
  // the 3D pages (Projects, Contact) run their own engine, so SiteLink loads them in full
  return <SiteLink className={cls} href={href} aria-label={label}>{kids}</SiteLink>;
}

/* ---------- the page ---------- */

export default function AboutPage() {
  const root = useRef<HTMLElement>(null);
  const [film, setFilm] = useState<null | { src: string; label: string }>(null);

  /* 1. hero: the film's zoom, the title shrinking into the header, and the glide up on arrival */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const zoom = el.querySelector<HTMLElement>('.ab-film-zoom');
    const film = el.querySelector<HTMLElement>('.ab-film');
    const video = film?.querySelector('video');
    const body = el.querySelector<HTMLElement>('.ab-body');
    const inner = el.querySelector<HTMLElement>('.ab-title-in');
    const head = el.querySelector<HTMLElement>('.ab-title-h');
    const sub = el.querySelector<HTMLElement>('.ab-title-sub');
    if (!zoom || !film || !body || !inner || !head || !sub) return;
    const END = 28.5, RANGE = 270, PAD = 60, TOP = 20;
    let base = 180, start = 0, em = 1;
    const measure = () => {
      // the title's size: the reference's clamp(64px, 10vw + 100px, 180px), and never wider than 90% of the screen
      head.style.fontSize = '100px';
      em = Math.max(...[...head.children].map((c) => (c as HTMLElement).getBoundingClientRect().width)) / 100;
      base = Math.min(Math.max(64, 0.1 * innerWidth + 100), 180, (0.9 * innerWidth) / Math.max(em, 0.01));
      start = body.getBoundingClientRect().top + scrollY - TOP;
      paint();
    };
    let filmOn = true;
    const paint = () => {
      const y = scrollY, vh = innerHeight;
      // the film: from 1.2x down to 1x across the first screen of scroll, hidden once the panel covers it
      const z = Math.min(Math.max(y / vh, 0), 1);
      zoom.style.transform = `scale(${1 - (1 - 1 / 1.2) * z})`;
      const on = y < vh * 1.2;
      if (on !== filmOn) {
        filmOn = on;
        film.style.visibility = on ? '' : 'hidden';
        if (video) { if (on) video.play().catch(() => {}); else video.pause(); }
      }
      // the title: from its full size to the header size over 270 px once it reaches the top
      const p = Math.min(Math.max((y - start) / RANGE, 0), 1);
      head.style.fontSize = `${base + (END - base) * p}px`;
      inner.style.transform = `translate3d(0, ${-PAD * p}px, 0)`;
      sub.style.marginTop = `${20 - 17 * p}px`;
      // on phones the logo sits in the middle of the header, so the small title fades out as it gets there
      inner.style.opacity = innerWidth < 768 ? String(1 - Math.min(Math.max((p - 0.6) / 0.4, 0), 1)) : '';
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', paint, { passive: true });

    // the glide: once the page is in view, it scrolls up by about half a screen on its own (unless the reader already has)
    let glideT = 0;
    const glide = () => {
      if (scrollY > 4) return;
      window.dispatchEvent(new CustomEvent('ab:glide', { detail: innerHeight * 0.488 }));
    };
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tc = (window as unknown as { __mpTc?: { arrived: boolean; released: boolean } }).__mpTc;
    const later = (ms: number) => { glideT = window.setTimeout(glide, ms); };
    const onRelease = () => later(900);
    if (!still) {
      if (tc?.arrived && !tc.released) window.addEventListener('mp:tc-release', onRelease, { once: true });
      else later(1800);
    }
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', paint);
      window.removeEventListener('mp:tc-release', onRelease);
      clearTimeout(glideT);
    };
  }, []);

  /* 2 to 6: reveals, pulses, smooth scroll and the scroll bend */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const off: (() => void)[] = [];
    const tweens: gsap.core.Animation[] = [];
    gsap.registerPlugin(ScrollTrigger);

    // reveal a group of targets when they come on screen (bottom 8% held back)
    const onView = (targets: Element[], fn: (seen: Element[]) => void) => {
      if (!targets.length) return;
      const io = new IntersectionObserver((es) => {
        const seen = es.filter((e) => e.isIntersecting).map((e) => e.target);
        if (!seen.length) return;
        seen.forEach((s) => io.unobserve(s));
        fn(seen);
      }, { rootMargin: '0px 0px -8% 0px' });
      targets.forEach((t) => io.observe(t));
      off.push(() => io.disconnect());
    };

    el.querySelectorAll<Scr>('[data-scramble]').forEach((s) => { s.dataset.text = s.textContent || ''; });

    if (!still) {
      // labels: unscramble in, then flicker once every eight seconds while on screen
      const labels = [...el.querySelectorAll<Scr>('[data-label]')];
      labels.forEach((l) => { l.dataset.text = l.textContent || ''; l.style.visibility = 'hidden'; });
      onView(labels, (seen) => seen.forEach((l, i) => {
        const s = l as Scr;
        tweens.push(gsap.delayedCall(i * 0.05, () => { s.style.visibility = ''; scramble(s, s.dataset.text!, 0.8); s.dataset.ready = String(performance.now() + 8000); }));
      }));
      const pulse = window.setInterval(() => {
        const now = performance.now();
        labels.forEach((l) => {
          const r = l.getBoundingClientRect();
          if (!l.dataset.ready || now < Number(l.dataset.ready) || r.bottom < 0 || r.top > innerHeight) return;
          l.dataset.ready = String(now + 8000);
          scramble(l, l.dataset.text!, 0.5);
        });
      }, 800);
      off.push(() => clearInterval(pulse));

      // the description: its words rise from 110% into place, 0.8 s, 0.012 s apart
      const words = [...el.querySelectorAll<HTMLElement>('.ab-intro-text .ab-w > span')];
      gsap.set(words, { yPercent: 110 });
      const intro = el.querySelector('.ab-intro-text');
      if (intro) onView([intro], () => { tweens.push(gsap.to(words, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.012 })); });

      // pictures wipe open from alternate sides and settle from 120%: in the text half a second after the words, 0.6 s;
      // the showreel 1.2 s
      const media = [...el.querySelectorAll<HTMLElement>('[data-media-reveal]')];
      media.forEach((m, i) => {
        gsap.set(m.querySelector('.ab-media-clip'), { clipPath: i % 2 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' });
        gsap.set(m.querySelectorAll('img, video'), { scale: 1.2 });
      });
      onView(media, (seen) => seen.forEach((m) => {
        const film = (m as HTMLElement).dataset.mediaReveal === 'reel';
        const d = film ? 1.2 : 0.6;
        const delay = film ? 0 : 0.5;
        tweens.push(gsap.to(m.querySelector('.ab-media-clip'), { clipPath: 'inset(0% 0% 0% 0%)', duration: d, ease: 'expo.out', delay }));
        tweens.push(gsap.to(m.querySelectorAll('img, video'), { scale: 1, duration: d, ease: 'expo.out', delay }));
      }));

      // statements and lists rise line by line: 130% to 0, 0.8 s, 0.08 s apart
      const groups = [...el.querySelectorAll<HTMLElement>('[data-lines]')];
      groups.forEach((g) => gsap.set(g.querySelectorAll('[data-line]'), { yPercent: 130 }));
      onView(groups, (seen) => seen.forEach((g) => {
        tweens.push(gsap.to(g.querySelectorAll('[data-line]'), { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.08 }));
      }));

      // client rows: up from 24 px and in, and their text unscrambles
      const rise = [...el.querySelectorAll<HTMLElement>('[data-rise]')];
      gsap.set(rise, { y: 24, opacity: 0 });
      onView(rise, (seen) => {
        tweens.push(gsap.to(seen, { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06 }));
        seen.forEach((r, i) => tweens.push(gsap.delayedCall(i * 0.06, () => r.querySelectorAll<Scr>('[data-scramble]').forEach((s) => scramble(s, s.dataset.text!, 0.8)))));
      });
    }

    // client rows: text flickers again on hover
    el.querySelectorAll<HTMLElement>('.ab-row').forEach((row) => {
      const go = () => fine && row.querySelectorAll<Scr>('[data-scramble]').forEach((s) => scramble(s, s.dataset.text!, 0.5));
      row.addEventListener('mouseenter', go);
      off.push(() => row.removeEventListener('mouseenter', go));
    });

    // closing buttons: in from 60 px either side as the end of the page arrives; their text unscrambles on hover
    let st: ScrollTrigger | null = null;
    const [b1, b2] = [...el.querySelectorAll<HTMLElement>('.ab-btn')];
    if (!still && b1 && b2) {
      // (a shorter slide on phones, where the two buttons nearly fill the row and 60 px would put them off the screen)
      const far = innerWidth < 768 ? 12 : 60;
      gsap.set(b1, { x: -far }); gsap.set(b2, { x: far });
      st = ScrollTrigger.create({
        trigger: el.querySelector('.ab-btns'), start: 'top bottom', end: 'bottom bottom', scrub: true,
        onUpdate: (s) => { const n = gsap.utils.interpolate(far, 0, s.progress); gsap.set(b1, { x: -n }); gsap.set(b2, { x: n }); },
      });
    }
    // films and pictures drift a little inside their frames against the scroll
    const drift = still ? [] : [...el.querySelectorAll<HTMLElement>('[data-parallax]')].map((p) =>
      gsap.fromTo(p, { yPercent: -4.5 }, { yPercent: 4.5, ease: 'none', scrollTrigger: { trigger: p.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

    // smooth scroll, and the bend: the sections curve with the scroll speed and settle when it stops
    let lenis: Lenis | null = null;
    const tick = (t: number) => lenis?.raf(t * 1000);
    const disp = el.querySelector('#ab-bend-map');
    el.querySelector('#ab-bend-img')?.setAttribute('href', bendMap());
    let bend = 0;
    const bendTick = () => {
      const v = lenis ? lenis.velocity : 0;
      const aim = Math.max(-90, Math.min(90, v * 2.2));
      bend += (aim - bend) * 0.14;
      if (Math.abs(bend) < 0.4) {
        if (el.classList.contains('is-bending')) { el.classList.remove('is-bending'); disp?.setAttribute('scale', '0'); }
        return;
      }
      if (!el.classList.contains('is-bending')) el.classList.add('is-bending');
      disp?.setAttribute('scale', bend.toFixed(1));
    };
    if (!still) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      const toGlide = (e: Event) => lenis?.scrollTo((e as CustomEvent<number>).detail, { duration: 1.1, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
      window.addEventListener('ab:glide', toGlide);
      off.push(() => window.removeEventListener('ab:glide', toGlide));
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      if (fine) gsap.ticker.add(bendTick);
    }
    ScrollTrigger.refresh();

    return () => {
      off.forEach((f) => f());
      tweens.forEach((t) => t.kill());
      st?.kill();
      drift.forEach((d) => { d.scrollTrigger?.kill(); d.kill(); });
      gsap.ticker.remove(tick);
      gsap.ticker.remove(bendTick);
      el.classList.remove('is-bending');
      lenis?.destroy();
    };
  }, []);

  // the "Play" tag follows the cursor over the showreel
  const tag = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const frame = root.current?.querySelector<HTMLElement>('.ab-reel-frame');
    const t = tag.current;
    if (!frame || !t || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const xTo = gsap.quickTo(t, 'x', { duration: 0.5, ease: 'expo.out' });
    const yTo = gsap.quickTo(t, 'y', { duration: 0.5, ease: 'expo.out' });
    const move = (e: PointerEvent) => { const r = frame.getBoundingClientRect(); xTo(e.clientX - r.left); yTo(e.clientY - r.top); };
    const enter = (e: PointerEvent) => { const r = frame.getBoundingClientRect(); gsap.set(t, { x: e.clientX - r.left, y: e.clientY - r.top }); frame.classList.add('is-over'); };
    const leave = () => frame.classList.remove('is-over');
    frame.addEventListener('pointermove', move);
    frame.addEventListener('pointerenter', enter);
    frame.addEventListener('pointerleave', leave);
    return () => {
      frame.removeEventListener('pointermove', move);
      frame.removeEventListener('pointerenter', enter);
      frame.removeEventListener('pointerleave', leave);
    };
  }, []);

  // the reference's water lens over the whole page: each section bends toward a fast moving pointer
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const sections = [...el.querySelectorAll<HTMLElement>('section')].filter((s) => !s.parentElement?.closest('section'));
    return attachDomLens(() => sections);
  }, []);

  // the header reads light on the black sections and turns dark over the light ones (the #edeee5 and yellow sections):
  // the colour under the header's middle decides, checked as the page scrolls
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('.site-nav');
    if (!nav) return;
    const under = () => {
      const y = 30;
      for (const e of document.elementsFromPoint(window.innerWidth / 2, y)) {
        if (e.closest('.site-nav, #mp-tc, .mpc')) continue;
        if (e.closest('.ab-film')) return 0;
        const cs = getComputedStyle(e);
        const m = cs.backgroundColor.match(/[\d.]+/g);
        if (m && (m[3] === undefined || Number(m[3]) > 0.5)) return 0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2];
        // the showreel's band is black on top, light below: its top half is what sits under the header there
        if (cs.backgroundImage.includes('gradient')) { const r = e.getBoundingClientRect(); return y < r.top + r.height / 2 ? 0 : 255; }
      }
      return 0;
    };
    let raf = 0, last = 0;
    const check = (t: number) => {
      raf = requestAnimationFrame(check);
      if (t - last < 100) return;
      last = t;
      // dark text unless the side menu is open (its own panel decides then)
      const light = under() > 140 && !document.body.classList.contains('has-open-mobile-menu');
      nav.classList.toggle('dark', !light);
    };
    raf = requestAnimationFrame(check);
    return () => { cancelAnimationFrame(raf); nav.classList.add('dark'); };
  }, []);

  useEffect(() => {
    if (!film) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFilm(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [film]);

  return (
    <main className="ab" ref={root}>
      <style jsx global>{`
        .ab {
          --dark: #000; --cream: #edeee5; --blush: #efded9; --rose: #e7bfb9; --ink: #000; /* the reference About page: black and its #edeee5 background, with our own light pink as the accent */
          --sans: 'Hanken Grotesk', system-ui, sans-serif; --serif: 'Cormorant Garamond', Georgia, serif;
          --gut: max(20px, 2.08333vw); --gap: max(10px, 1.04167vw);
          --xs: max(10px, 0.833333vw); --sm: max(13px, 1.25vw); --lg: max(24px, 3.54167vw); --xl: max(58px, 12.5vw);
          --ease: cubic-bezier(0.16, 1, 0.3, 1);
          position: relative; z-index: 1; color: var(--ink); font: 400 var(--sm)/1.3 var(--sans); background: var(--cream);
        }
        .ab a { color: inherit; text-decoration: none; }
        .ab em { font-family: var(--serif); font-style: italic; font-weight: 400; letter-spacing: -0.01em; }
        .ab-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
        .ab-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--gap); padding-left: var(--gut); padding-right: var(--gut); }
        .ab-span { grid-column: 2 / span 10; }
        .ab-xs { font: 400 var(--xs)/1.2 var(--sans); text-transform: uppercase; }
        .ab-arrow { width: 0.62em; height: 0.62em; fill: currentColor; transition: transform 0.5s var(--ease); }
        [data-solid] { position: relative; isolation: isolate; }
        .ab.is-bending [data-solid] { filter: url(#ab-bend); }

        /* 1. hero: the fixed film, the space it shows through, the cream body and the pinned title */
        .ab-film { position: fixed; inset: 0; z-index: -1; overflow: hidden; background: #000; }
        .ab-film-zoom { position: absolute; left: -10%; top: -10%; width: 120%; height: 120%; transform-origin: 50% 50%; will-change: transform; }
        .ab-film video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .ab-film-space { height: 100svh; }
        .ab-body { position: relative; background: var(--cream); }
        .ab-title { position: sticky; top: 20px; z-index: 40; display: flex; justify-content: center; width: 100%; padding: 60px 0; text-align: center; color: #fff; mix-blend-mode: difference; pointer-events: none; }
        .ab-title-in { min-width: 0; will-change: transform; }
        .ab-title-h { display: flex; flex-direction: column; margin: 0; font: 700 180px/0.85 var(--sans); letter-spacing: -0.045em; text-transform: uppercase; white-space: nowrap; }
        .ab-title-h > span { display: block; }
        .ab-title-sub { margin: 20px 0 0; }

        /* 2. description and credits */
        .ab-hero { background: var(--cream); }
        .ab-intro { padding-top: 100px; }
        .ab-intro-text { margin: 20px 0 0; font: 400 var(--lg)/1 var(--sans); letter-spacing: -0.02em; }
        .ab-w { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: 0.08em; margin-bottom: -0.08em; }
        .ab-w > span { display: inline-block; }
        .ab-credits { padding-top: 160px; padding-bottom: 160px; row-gap: 60px; align-items: start; }
        .ab-cr-a { grid-column: 2 / span 2; display: flex; flex-direction: column; align-items: flex-start; gap: 20px; }
        .ab-cr-year { margin: 0; font: 400 var(--sm)/1.3 var(--sans); }
        .ab-cr-b { grid-column: 4 / span 2; }
        .ab-cr-b ul { list-style: none; margin: 40px 0 0; padding: 0; font: 400 var(--sm)/1.3 var(--sans); }
        .ab-cr-c { grid-column: 7 / span 5; }
        .ab-cr-rows { margin-top: 32px; }
        .ab-cr-row { display: grid; grid-template-columns: 1fr 2fr 1fr; gap: var(--gap); padding: 0 0 8px; border-bottom: 1px solid rgba(0, 0, 0, 0.25); font: 400 var(--sm)/1.3 var(--sans); }
        .ab-cr-row + .ab-cr-row { margin-top: 16px; }
        .ab-cr-row > span:last-child { text-align: right; }

        /* pictures and films in a frame (the showreel) */
        .ab-media-clip { position: relative; display: block; width: 100%; height: 100%; overflow: hidden; }
        .ab-media-par { position: absolute; left: 0; right: 0; top: -5%; height: 110%; display: block; }
        .ab-media-par img, .ab-media-par video { display: block; width: 100%; height: 100%; object-fit: cover; }

        /* 3. showreel */
        .ab-reel-head { background: var(--dark); color: #fff; padding-top: 80px; padding-bottom: 80px; margin-top: -1px; }
        .ab-reel-head .ab-xs { text-align: center; }
        .ab-reel-body { background: linear-gradient(to bottom, var(--dark) 50%, var(--cream) 50%); margin-top: -1px; }
        .ab-reel-frame { position: relative; display: block; width: 100%; aspect-ratio: 16 / 9; padding: 0; border: 0; background: #000; cursor: pointer; overflow: hidden; }
        .ab-reel-frame .ab-media-clip { position: absolute; inset: 0; }
        .ab-reel-frame video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .ab-reel-cap { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; padding: clamp(12px, 1.6vw, 24px); color: #fff; font: 400 var(--sm)/1 var(--sans); pointer-events: none; }
        .ab-play { position: absolute; left: 0; top: 0; z-index: 2; padding: 8px 16px; border-radius: 4px; background: var(--rose); color: var(--ink); font: 400 13px/1 var(--sans); pointer-events: none; translate: -50% -50%; opacity: 0; scale: 0.5; transition: opacity 0.3s, scale 0.5s var(--ease); }
        .ab-reel-frame.is-over .ab-play { opacity: 1; scale: 1; }
        @media (hover: none) { .ab-play { left: 50%; top: 50%; opacity: 1; scale: 1; } }
        @keyframes ab-ping { 0% { transform: scale(1); opacity: 0.8; } 100% { transform: scale(2.1); opacity: 0; } }
        @keyframes ab-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes ab-rise { from { opacity: 0; transform: translateY(40px) scale(0.94); } to { opacity: 1; transform: none; } }
        .ab-modal { animation: ab-fade 0.4s ease both; }
        .ab-modal video { animation: ab-rise 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.05s both; }
        .ab-modal { position: fixed; inset: 0; z-index: 200; display: grid; place-items: center; background: rgba(0, 0, 0, 0.94); padding: var(--gut); }
        .ab-modal video { width: min(100%, 1400px); max-height: 86vh; background: #000; }
        .ab-close { position: absolute; top: 18px; right: 18px; padding: 10px 16px; border: 0; border-radius: 4px; background: var(--rose); color: var(--ink); font: 400 13px/1 var(--sans); cursor: pointer; }

        /* 4. about us */
        .ab-about { padding-top: 160px; padding-bottom: 160px; }
        .ab-about-main { grid-column: 2 / span 6; }
        .ab-statement { margin-top: 20px; font: 400 var(--lg)/1 var(--sans); letter-spacing: -0.02em; }
        .ab-line-mask { display: block; overflow: clip; overflow-clip-margin: 0.35em; }
        .ab-line-mask > span { display: block; }
        .ab-col { display: flex; flex-direction: column; }
        .ab-col-a { grid-column: 8 / span 2; }
        .ab-col-b { grid-column: 10 / span 2; }
        .ab-list { margin: 20px 0 0; padding: 0; list-style: none; font-size: var(--sm); line-height: 1.25; }
        .ab-col .ab-group + .ab-group { margin-top: 80px; }
        .ab-accent-link { align-self: flex-start; margin-top: 80px; }

        /* 5. clients */
        .ab-clients { background: var(--blush); padding-top: 160px; padding-bottom: 160px; }
        .ab-big { grid-column: 2 / span 10; display: flex; align-items: baseline; gap: 0.28em; margin: 0 0 80px; font: 400 var(--xl)/0.9 var(--sans); letter-spacing: -0.05em; text-transform: uppercase; }
        .ab-big .ab-line-mask { display: inline-block; }
        .ab-big em { letter-spacing: -0.02em; }
        .ab-rows { grid-column: 2 / span 10; margin-top: 20px; }
        .ab-row { position: relative; isolation: isolate; display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); column-gap: var(--gap); margin: 0 calc(var(--gap) * -0.5); padding: 16px calc(var(--gap) * 0.5) 6px; border-bottom: 1px solid var(--ink); font-size: var(--sm); overflow: hidden; transition: color 0.35s; }
        .ab-row > :nth-child(1) { grid-column: span 2; }
        .ab-row > :nth-child(2) { grid-column: span 3; }
        .ab-row > :nth-child(3) { grid-column: span 3; }
        .ab-row > :nth-child(4) { grid-column: span 2; text-align: right; }
        .ab-row::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--dark); transform: translateY(100%); transition: transform 0.35s var(--ease); }
        .ab-row:hover { color: var(--cream); }
        .ab-row:hover::before { transform: translateY(0); }

        /* 6. closing */
        .ab-end { overflow-x: clip; background: var(--blush); padding-top: 160px; padding-bottom: 160px; }
        .ab-end-text { grid-column: 2 / span 10; display: flex; flex-direction: column; text-align: center; font: 400 max(30px, 4.6vw)/1 var(--sans); letter-spacing: -0.03em; }
        .ab-end-text em { text-transform: uppercase; }
        .ab-btns { grid-column: 2 / span 10; display: flex; justify-content: center; flex-wrap: wrap; gap: 12px; margin-top: 80px; }

        /* the site's own button */
        .sb { --t: #212121; --ht: #fff; --hf: #212121; --bg: #fff; position: relative; display: inline-block; flex: none; border-radius: 9999px; background: var(--bg); overflow: hidden; isolation: isolate; text-decoration: none; -webkit-mask-image: -webkit-radial-gradient(white, black); }
        .sb--dark { --t: #fff; --ht: #212121; --hf: #fff; --bg: #212121; }
        .sb-fill { position: absolute; inset: 0; z-index: 0; background: var(--hf); border-radius: inherit; transform: translateY(120%); transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .sb-inner { position: relative; z-index: 1; display: block; overflow: hidden; padding: calc(0.8rem - 2px) 1.5rem; margin: 2px 0 3px; }
        .sb-content { display: flex; align-items: flex-end; gap: 0.55rem; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .sb-content.is-clone { position: absolute; inset: 0; justify-content: center; align-items: center; transform: translateY(-120%); }
        .sb-text { color: var(--t); font: 400 1.05rem/0.9rem var(--sans); white-space: nowrap; }
        .sb-icon { width: 0.57rem; height: 0.67rem; fill: var(--t); transition: transform 0.8s cubic-bezier(0.87, 0, 0.13, 1); }
        .is-clone .sb-text { color: var(--ht); }
        .is-clone .sb-icon { fill: var(--ht); transform: translateX(-1.8rem); }
        .sb:hover .sb-fill { transform: translateY(0); }
        .sb:hover .is-main { transform: translateY(250%); }
        .sb:hover .is-main .sb-icon { transform: translateX(200%); }
        .sb:hover .is-clone { transform: translateY(0); }
        .sb:hover .is-clone .sb-icon { transform: translateX(0); }
        .ab { --rem: clamp(14px, 1vw, 38px); }
        .ab .sb { font-size: var(--rem); }
        .ab .sb-inner { padding: calc(0.8em - 2px) 1.5em; }
        .ab .sb-content { gap: 0.55em; }
        .ab .sb-text { font-size: 1.05em; line-height: 0.9em; }
        .ab .sb-icon { width: 0.57em; height: 0.67em; }
        .ab .is-clone .sb-icon { transform: translateX(-1.8em); }

        @media (max-width: 52rem) {
          .ab-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
          .ab-span, .ab-about-main, .ab-col-a, .ab-col-b, .ab-big, .ab-rows, .ab-end-text, .ab-btns { grid-column: 1 / -1; }
          .ab-intro { padding-top: 60px; }
          .ab-credits { padding-top: 80px; padding-bottom: 80px; }
          .ab-cr-a, .ab-cr-b, .ab-cr-c { grid-column: 1 / -1; }
          .ab-accent-link { margin-top: 40px; }
          .ab-clients, .ab-end { padding-top: 40px; padding-bottom: 60px; }
          .ab-big { margin-bottom: 40px; }
          .ab-row { grid-template-columns: 3.2rem minmax(0, 1fr) auto; }
          .ab-row > :nth-child(n) { grid-column: auto; }
          .ab-row > :nth-child(3) { display: none; }
          .ab-btns { margin-top: 40px; }
          .ab-reel-frame { aspect-ratio: 4 / 5; }
          .ab-credits { row-gap: 48px; }
          .ab-cr-b ul { margin-top: 20px; }
          .ab-cr-row { grid-template-columns: 3.6rem minmax(0, 1fr) auto; }
          .ab-reel-head { padding-top: 56px; padding-bottom: 56px; }
          .ab-about { padding-top: 80px; padding-bottom: 80px; }
          /* the service lists sit below the statement with room between them, never against it */
          .ab-col-a { margin-top: 56px; }
          .ab-col-b { margin-top: 48px; }
          .ab-col .ab-group + .ab-group { margin-top: 48px; }
          .ab-accent-link { margin-top: 40px; }
          /* the statement's lines are set for the wide desktop column: on a narrow screen it reads as one paragraph */
          .ab-statement .ab-line-mask, .ab-statement .ab-line-mask > span { display: inline; }
          /* the closing keeps its set lines, sized so the longest (FIRST LINE TO LAST CUSHION.) fits the width */
          .ab-end-text { font-size: calc((100vw - 40px) / 15.5); }
          .ab-end-text .ab-line-mask > span { white-space: nowrap; }
          /* the showreel's caption: smaller, one line each, the two ends apart */
          .ab-reel-cap { gap: 12px; font-size: 12px; }
          .ab-reel-cap > span { white-space: nowrap; }
          .ab-end { padding-bottom: 140px; } /* (the closing buttons clear the chat button in the corner) */
        }
      `}</style>

      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <filter id="ab-bend" x="0" y="-0.25" width="1" height="1.5" colorInterpolationFilters="sRGB">
          <feImage id="ab-bend-img" x="0%" y="-25%" width="100%" height="150%" preserveAspectRatio="none" result="map" />
          <feDisplacementMap id="ab-bend-map" in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <NavBar tone="dark" current="/about/" />
      <h1 className="ab-sr">About M Prime: architecture, construction and interior design</h1>

      {/* 1 */}
      <div className="ab-film" aria-hidden="true">
        <div className="ab-film-zoom">
          {/* the still: the film's first frame, so the top is never black while the film loads; data-tc-wait: the page
              change loader stays up until the film can play */}
          <video src={HERO_FILM} poster="/assets/about/hero-film-poster.webp" muted loop playsInline autoPlay preload="auto" data-tc-wait="" />
        </div>
      </div>
      <div className="ab-film-space" aria-hidden="true" />

      <div className="ab-body">
      <div className="ab-title" aria-hidden="true">
        <div className="ab-title-in">
          <p className="ab-title-h">{TITLE.map((t) => <span key={t}>{t}</span>)}</p>
          <p className="ab-title-sub ab-xs">About</p>
        </div>
      </div>

      {/* 2 */}
      <section className="ab-hero" aria-label="About M Prime">
        <div className="ab-intro ab-grid">
          <div className="ab-span">
            <p className="ab-xs"><span className="ab-sr">Description</span><span data-label="" aria-hidden="true">Description</span></p>
            <p className="ab-intro-text">
              <span className="ab-sr">{INTRO}</span>
              <span aria-hidden="true">
                {INTRO.split(' ').map((w, i) => <React.Fragment key={i}>{i > 0 && ' '}<span className="ab-w"><span>{w}</span></span></React.Fragment>)}
              </span>
            </p>
          </div>
        </div>
        <div className="ab-credits ab-grid">
          <div className="ab-cr-a">
            <p className="ab-cr-year">©{YEAR}</p>
            <SiteButton href="/projects/" label="View projects" />
          </div>
          <div className="ab-cr-b">
            <p className="ab-xs"><span className="ab-sr">What we do</span><span data-label="" aria-hidden="true">What we do</span></p>
            <ul>{DOES.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <div className="ab-cr-c">
            <p className="ab-xs"><span className="ab-sr">Studio</span><span data-label="" aria-hidden="true">Studio</span></p>
            <div className="ab-cr-rows">
              {STUDIO.map((r) => (
                <p className="ab-cr-row" key={r[0]}>{r.map((c) => <span key={c}>{c}</span>)}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3 */}
      <section aria-label="Showreel">
        <div className="ab-reel-head ab-grid" data-solid="">
          <p className="ab-xs ab-span"><span className="ab-sr">Play showreel</span><span data-label="" aria-hidden="true">Play showreel</span></p>
        </div>
        <div className="ab-reel-body ab-grid" data-solid="">
          <div className="ab-span">
            <button type="button" className="ab-reel-frame" data-media-reveal="reel" onClick={() => setFilm({ src: REEL, label: 'Showreel' })} aria-label="Play the M Prime showreel">
              <span className="ab-media-clip">
                <span className="ab-media-par" data-parallax="">
                  <video src={REEL} muted loop playsInline autoPlay preload="metadata" />
                </span>
              </span>
              <span className="ab-play" ref={tag}>Play</span>
              <span className="ab-reel-cap"><span>Design. Build. Furnish.</span><span>M Prime Showreel {YEAR}</span></span>
            </button>
          </div>
        </div>
      </section>
      {film && (
        <div className="ab-modal" role="dialog" aria-modal="true" aria-label={film.label} onClick={() => setFilm(null)}>
          <video src={film.src} controls autoPlay playsInline onClick={(e) => e.stopPropagation()} />
          <button type="button" className="ab-close" onClick={() => setFilm(null)}>Close</button>
        </div>
      )}

      {/* 4 */}
      <section className="ab-about ab-grid" data-solid="" aria-label="About us">
        <div className="ab-about-main">
          <p className="ab-xs"><span className="ab-sr">About us</span><span data-label="" aria-hidden="true">About us</span></p>
          <p className="ab-statement" data-lines="">
            {ABOUT_LINES.map((l, k) => (
              <React.Fragment key={l}>{k > 0 && ' '}<span className="ab-line-mask"><span data-line="">{l}</span></span></React.Fragment>
            ))}
          </p>
        </div>
        {[SERVICES.slice(0, 2), SERVICES.slice(2)].map((col, c) => (
          <div className={`ab-col ${c ? 'ab-col-b' : 'ab-col-a'}`} key={c}>
            {col.map(([name, items]) => (
              <div className="ab-group" key={name}>
                <p className="ab-xs"><span className="ab-sr">{name}</span><span data-label="" aria-hidden="true">{name}</span></p>
                <ul className="ab-list" data-lines="">
                  {items.map((s) => <li className="ab-line-mask" key={s}><span data-line="">{s}</span></li>)}
                </ul>
              </div>
            ))}
            {c === 0 && <SiteButton className="ab-accent-link" href="/projects/" label="View all Projects" />}
          </div>
        ))}
      </section>

      {/* 5 */}
      <section className="ab-clients ab-grid" data-solid="" aria-label="Our clients">
        <h2 className="ab-big" data-lines="">
          <span className="ab-line-mask"><span data-line="">Clients</span></span>
          <span className="ab-line-mask"><span data-line=""><em>{CLIENTS.length}</em></span></span>
        </h2>
        <p className="ab-xs ab-span"><span className="ab-sr">Our clients</span><span data-label="" aria-hidden="true">Our clients</span></p>
        <div className="ab-rows">
          {CLIENTS.map((p) => (
            <Link className="ab-row" href={clientLink(p)} data-spa="" data-rise="" key={p.slug}>
              <span data-scramble="">{p.year}</span>
              <span data-scramble="">{p.client}</span>
              <span data-scramble="">{p.title}</span>
              <span data-scramble="">{p.city}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 6 */}
      <section className="ab-end ab-grid" data-solid="" aria-label="Work with us">
        <div className="ab-end-text" data-lines="">
          {CLOSING.map((l, i) => (
            <span className="ab-line-mask" key={i}><span data-line="">{l}</span></span>
          ))}
        </div>
        <div className="ab-btns">
          <SiteButton className="ab-btn" href="/contact/" label="Get in Touch" dark />
          <SiteButton className="ab-btn" href="/projects/" label="View all Projects" />
        </div>
      </section>
      </div>
    </main>
  );
}

// a picture for the page's share card
export const ABOUT_IMAGE = pic(CLIENTS[0], 'wide');
