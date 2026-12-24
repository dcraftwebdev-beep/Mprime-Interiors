import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import Router from 'next/router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import NavBar from '../standalone/NavBar';
import SiteLink from '../standalone/SiteLink';
import { attachDomLens } from '../lens/domLens';
import { PROJECTS, pic, vid, clientLink } from '../../content/projects.mjs';
import ImageCompare from '../ui/image-compare';
import { CARDS } from './SketchToSpace';

/**
 * One client's page on Our Clients (/clients/<client name>/), on the flow of the reference studio's work page:
 *
 *  1. A film fills the screen, fixed, easing out of a slight zoom; after a moment the page glides up by half a screen
 *     and the cream panel brings the client's name in large capitals. The name pins near the top and shrinks into a
 *     small header title over 270 px of scroll, and stays there (drawn in difference) for the whole page.
 *  2. Description (the overview, words rising), then credits: the year and a button, the services, and a detail table.
 *  3. The pictures: offset pairs, a centred picture with "The brief" on a blush band, a thin film strip, another pair,
 *     the before and after (where the client has one), the centred picture with "The result".
 *  4. The client's review: their film beside their words.
 *  5. Next client: a label, the next client's picture and name, centred in a row.
 */

type P = (typeof PROJECTS)[number];

const CLIENTS = PROJECTS.filter((p) => p.key !== 'experiment');

/** the client's name on two lines, split where the two halves are closest in length */
function twoLines(name: string): string[] {
  const w = name.split(' ');
  if (w.length < 2) return [name];
  let best = 1, diff = Infinity;
  for (let i = 1; i < w.length; i++) {
    const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
    if (d < diff) { diff = d; best = i; }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}

/* ---------- scramble (the small labels settle letter by letter) ---------- */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
type Scr = HTMLElement & { _sc?: gsap.core.Tween };
function scramble(el: Scr, text: string, duration = 0.8) {
  el._sc?.kill();
  const o = { p: 0 };
  el._sc = gsap.to(o, {
    p: 1, duration, ease: 'none',
    onUpdate: () => {
      const done = Math.floor(o.p * text.length);
      let s = text.slice(0, done);
      for (let i = done; i < text.length; i++) s += /[A-Za-z0-9]/.test(text[i]) ? GLYPHS[(Math.random() * 26) | 0] : text[i];
      el.textContent = s;
    },
    onComplete: () => { el.textContent = text; },
  });
}

/** the site's own pill button: a fill rises on hover while the label rolls over */
function SiteButton({ href, label, dark = false }: { href: string; label: string; dark?: boolean }) {
  const inner = (cls: string) => (
    <span className={`sb-content ${cls}`}>
      <span className="sb-text">{label}</span>
      <svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg>
    </span>
  );
  return (
    <SiteLink className={`sb${dark ? ' sb--dark' : ''}`} href={href} aria-label={label}>
      <span className="sb-fill" aria-hidden="true" />
      <span className="sb-inner">{inner('is-main')}{inner('is-clone')}</span>
    </SiteLink>
  );
}

function Label({ text, className = '' }: { text: string; className?: string }) {
  return <p className={`cw-xs ${className}`}><span className="cw-sr">{text}</span><span data-label="" aria-hidden="true">{text}</span></p>;
}

/** a picture or film in its frame: wipes open on view and drifts a little against the scroll */
function Media({ src, alt, ratio, className = '' }: { src: string; alt: string; ratio: string; className?: string }) {
  const film = /\.mp4$/i.test(src);
  return (
    <figure className={`cw-m ${className}`} style={{ aspectRatio: ratio }} data-reveal="">
      <span className="cw-clip">
        <span className="cw-par" data-parallax="" {...(film ? {} : { 'data-liquid': '' })}>
          {film
            ? <video src={src} muted loop playsInline autoPlay preload="metadata" aria-label={alt} />
            : <img src={src} alt={alt} loading="lazy" decoding="async" />}
        </span>
      </span>
    </figure>
  );
}

export default function ClientPage({ project: p }: { project: P }) {
  const root = useRef<HTMLElement>(null);
  const i = CLIENTS.indexOf(p);
  const next = CLIENTS[(i + 1) % CLIENTS.length];
  const pair = CARDS.find((c) => c.project === p.slug);
  const name = twoLines(String(p.client));
  const nextName = twoLines(String(next.client));
  const details: [string, string][] = [
    ['Project', String(p.title)],
    ['Location', `${p.city}, India`],
    ['Area', p.stats[0][1]],
    ['Duration', p.stats[1][1]],
    ['Handover', String(p.date)],
  ];

  /* 1. hero: the film's zoom, the name shrinking into the header, the glide; then reveals and smooth scroll */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const zoom = el.querySelector<HTMLElement>('.cw-film-zoom');
    const film = el.querySelector<HTMLElement>('.cw-film');
    const video = film?.querySelector('video');
    const body = el.querySelector<HTMLElement>('.cw-body');
    const inner = el.querySelector<HTMLElement>('.cw-title-in');
    const head = el.querySelector<HTMLElement>('.cw-title-h');
    const sub = el.querySelector<HTMLElement>('.cw-title-sub');
    if (!zoom || !film || !body || !inner || !head || !sub) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const off: (() => void)[] = [];
    const tweens: gsap.core.Animation[] = [];
    gsap.registerPlugin(ScrollTrigger);

    const END = 28.5, RANGE = 270, PAD = 60, TOP = 20;
    let base = 180, start = 0, em = 1, filmOn = true;
    const paint = () => {
      const y = scrollY, vh = innerHeight;
      zoom.style.transform = `scale(${1 - (1 - 1 / 1.2) * Math.min(Math.max(y / vh, 0), 1)})`;
      const on = y < vh * 1.2;
      if (on !== filmOn) {
        filmOn = on;
        film.style.visibility = on ? '' : 'hidden';
        if (video) { if (on) video.play().catch(() => {}); else video.pause(); }
      }
      const pr = Math.min(Math.max((y - start) / RANGE, 0), 1);
      head.style.fontSize = `${base + (END - base) * pr}px`;
      inner.style.transform = `translate3d(0, ${-PAD * pr}px, 0)`;
      sub.style.marginTop = `${20 - 17 * pr}px`;
      inner.style.opacity = innerWidth < 768 ? String(1 - Math.min(Math.max((pr - 0.6) / 0.4, 0), 1)) : '';
    };
    const measure = () => {
      // the reference's clamp(64px, 10vw + 100px, 180px), never wider than 90% of the screen
      head.style.fontSize = '100px';
      em = Math.max(...[...head.children].map((c) => (c as HTMLElement).getBoundingClientRect().width)) / 100;
      base = Math.min(Math.max(64, 0.1 * innerWidth + 100), 180, (0.9 * innerWidth) / Math.max(em, 0.01));
      start = body.getBoundingClientRect().top + scrollY - TOP;
      paint();
    };
    measure();
    // measure again once the heading font has really arrived: the fallback font is narrower, so a name sized
    // with it ran off the edge of a phone
    document.fonts?.ready.then(measure);
    document.fonts?.load('700 100px "Hanken Grotesk"').then(measure).catch(() => {});
    document.fonts?.addEventListener?.('loadingdone', measure);
    const late = window.setTimeout(measure, 1200);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', paint, { passive: true });
    off.push(() => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', paint); document.fonts?.removeEventListener?.('loadingdone', measure); clearTimeout(late); });

    // reveal a group when it comes on screen (bottom 8% held back)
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

    if (!still) {
      // labels unscramble in
      const labels = [...el.querySelectorAll<Scr>('[data-label]')];
      labels.forEach((l) => { l.dataset.text = l.textContent || ''; l.style.visibility = 'hidden'; });
      onView(labels, (seen) => seen.forEach((l, k) => {
        const s = l as Scr;
        tweens.push(gsap.delayedCall(k * 0.05, () => { s.style.visibility = ''; scramble(s, s.dataset.text!, 0.8); }));
      }));
      // the description's words rise from 110%, 0.012 s apart
      const words = [...el.querySelectorAll<HTMLElement>('.cw-intro-text .cw-w > span')];
      gsap.set(words, { yPercent: 110 });
      const intro = el.querySelector('.cw-intro-text');
      if (intro) onView([intro], () => { tweens.push(gsap.to(words, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.012 })); });
      // text blocks rise line by line
      const groups = [...el.querySelectorAll<HTMLElement>('[data-lines]')];
      groups.forEach((g) => gsap.set(g.querySelectorAll('[data-line]'), { yPercent: 130 }));
      onView(groups, (seen) => seen.forEach((g) => {
        tweens.push(gsap.to(g.querySelectorAll('[data-line]'), { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06 }));
      }));
      // pictures wipe open from alternate sides and settle from 1.2x
      const media = [...el.querySelectorAll<HTMLElement>('[data-reveal]')];
      media.forEach((m, k) => {
        gsap.set(m.querySelector('.cw-clip'), { clipPath: k % 2 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' });
        gsap.set(m.querySelectorAll('img, video'), { scale: 1.2 });
      });
      onView(media, (seen) => seen.forEach((m) => {
        tweens.push(gsap.to(m.querySelector('.cw-clip'), { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.out' }));
        tweens.push(gsap.to(m.querySelectorAll('img, video'), { scale: 1, duration: 1.2, ease: 'expo.out' }));
      }));
    }
    const drift = still ? [] : [...el.querySelectorAll<HTMLElement>('[data-parallax]')].map((d) =>
      gsap.fromTo(d, { yPercent: -4.5 }, { yPercent: 4.5, ease: 'none', scrollTrigger: { trigger: d.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

    // smooth scroll, and the glide up by about half a screen once the page is in view
    let lenis: Lenis | null = null;
    const tick = (t: number) => lenis?.raf(t * 1000);
    let glideT = 0;
    if (!still) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      const glide = () => { if (scrollY <= 4) lenis?.scrollTo(innerHeight * 0.488, { duration: 1.1, easing: (t: number) => 1 - Math.pow(1 - t, 4) }); };
      const tc = (window as unknown as { __mpTc?: { arrived: boolean; released: boolean } }).__mpTc;
      const later = (ms: number) => { glideT = window.setTimeout(glide, ms); };
      const onRelease = () => later(900);
      if (tc?.arrived && !tc.released) {
        window.addEventListener('mp:tc-release', onRelease, { once: true });
        off.push(() => window.removeEventListener('mp:tc-release', onRelease));
      } else later(1800);
    }
    ScrollTrigger.refresh();

    return () => {
      off.forEach((f) => f());
      tweens.forEach((t) => t.kill());
      drift.forEach((d) => { d.scrollTrigger?.kill(); d.kill(); });
      clearTimeout(glideT);
      gsap.ticker.remove(tick);
      lenis?.destroy();
    };
  }, [p.slug]);

  // the reference's water lens: each section bends toward a fast moving pointer
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const sections = [...el.querySelectorAll<HTMLElement>('section')].filter((s) => !s.parentElement?.closest('section'));
    return attachDomLens(() => sections);
  }, [p.slug]);

  // the next client's film and still are fetched ahead while this story is read (once its end is a screen and a
  // half away, or the moment the cursor reaches the link), so its film is ready the instant it is opened
  useEffect(() => {
    const el = root.current?.querySelector('.cw-next');
    if (!el) return;
    let done = false;
    const warm = () => {
      if (done) return;
      done = true;
      new Image().src = pic(next, 'wide');
      fetch(vid(next), { priority: 'low' } as RequestInit).then((r) => r.blob()).catch(() => {});
    };
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) warm(); }, { rootMargin: '150% 0px' });
    io.observe(el);
    el.addEventListener('pointerenter', warm, true);
    return () => { io.disconnect(); el.removeEventListener('pointerenter', warm, true); };
  }, [p.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // (Keep Scrolling): at the very end of the page, scrolling on fills the line under the name; full, it opens the
  // next client. Let go and it drains back.
  useEffect(() => {
    const sec = root.current?.querySelector<HTMLElement>('.cw-next');
    if (!sec) return;
    let p = 0, raf = 0, gone = false, last = 0;
    const atEnd = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const paint = () => { sec.style.setProperty('--p', p.toFixed(3)); };
    const drain = () => {
      raf = 0;
      if (gone) return;
      if (performance.now() - last > 250) p = Math.max(0, p - 0.03);
      paint();
      if (p > 0) raf = requestAnimationFrame(drain);
    };
    const push = (d: number) => {
      if (gone || !atEnd() || d <= 0) return;
      p = Math.min(1, p + d / 1400);
      last = performance.now();
      paint();
      if (p >= 1) { gone = true; Router.push(clientLink(next)); return; }
      if (!raf) raf = requestAnimationFrame(drain);
    };
    const wheel = (e: WheelEvent) => push(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY);
    let ty = 0;
    const tStart = (e: TouchEvent) => { ty = e.touches[0].clientY; };
    const tMove = (e: TouchEvent) => { const y = e.touches[0].clientY; push((ty - y) * 2); ty = y; };
    addEventListener('wheel', wheel, { passive: true });
    addEventListener('touchstart', tStart, { passive: true });
    addEventListener('touchmove', tMove, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener('wheel', wheel); removeEventListener('touchstart', tStart); removeEventListener('touchmove', tMove); };
  }, [p.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // the header reads light over the film and dark over the cream and blush grounds
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('.site-nav');
    if (!nav) return;
    const under = () => {
      for (const e of document.elementsFromPoint(window.innerWidth / 2, 30)) {
        if (e.closest('.site-nav, #mp-tc, .mpc, .cw-title')) continue;
        if (e.closest('.cw-film')) return 0;
        const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
        if (m && (m[3] === undefined || Number(m[3]) > 0.5)) return 0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2];
      }
      return 0;
    };
    let raf = 0, last = 0;
    const check = (t: number) => {
      raf = requestAnimationFrame(check);
      if (t - last < 100) return;
      last = t;
      nav.classList.toggle('dark', !(under() > 140 && !document.body.classList.contains('has-open-mobile-menu')));
    };
    raf = requestAnimationFrame(check);
    return () => { cancelAnimationFrame(raf); nav.classList.add('dark'); };
  }, []);

  const lines = (text: string) => (
    <div className="cw-note-text" data-lines="">
      <span className="cw-sr">{text}</span>
      <span aria-hidden="true">
        {text.split('. ').map((s, k, a) => (
          <span className="cw-line-mask" key={k}><span data-line="">{s}{k < a.length - 1 ? '.' : ''}</span></span>
        ))}
      </span>
    </div>
  );

  return (
    <main className="cw" ref={root}>
      <style jsx global>{`
        .cw {
          --cream: #edeee5; --blush: #efded9; --rose: #e7bfb9; --ink: #000;
          --sans: 'Hanken Grotesk', system-ui, sans-serif; --serif: 'Cormorant Garamond', Georgia, serif;
          --gut: max(20px, 2.08333vw); --gap: max(10px, 1.04167vw);
          --xs: max(10px, 0.833333vw); --sm: max(13px, 1.25vw); --lg: max(24px, 3.54167vw);
          --ease: cubic-bezier(0.16, 1, 0.3, 1);
          position: relative; z-index: 1; color: var(--ink); font: 400 var(--sm)/1.3 var(--sans); background: var(--cream);
        }
        .cw a { color: inherit; text-decoration: none; }
        .cw-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
        .cw-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--gap); padding-left: var(--gut); padding-right: var(--gut); }
        .cw-xs { margin: 0; font: 400 var(--xs)/1.2 var(--sans); text-transform: uppercase; }

        /* 1. hero */
        .cw-film { position: fixed; inset: 0; z-index: -1; overflow: hidden; background: #000; }
        .cw-film-zoom { position: absolute; left: -10%; top: -10%; width: 120%; height: 120%; will-change: transform; }
        .cw-film video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .cw-film-space { height: 100svh; }
        .cw-body { position: relative; background: var(--cream); }
        .cw-title { position: sticky; top: 20px; z-index: 40; display: flex; justify-content: center; width: 100%; padding: 60px 0; text-align: center; color: #fff; mix-blend-mode: difference; pointer-events: none; }
        .cw-title-in { min-width: 0; will-change: transform; }
        .cw-title-h { display: flex; flex-direction: column; margin: 0; font: 700 180px/0.85 var(--sans); letter-spacing: -0.045em; text-transform: uppercase; white-space: nowrap; }
        .cw-title-h { align-items: center; }
        .cw-title-h > span { display: block; width: max-content; }
        .cw-title-sub { margin-top: 20px; }

        /* 2. description and credits */
        .cw-intro { padding-top: 100px; }
        .cw-span { grid-column: 2 / span 10; }
        .cw-intro-text { margin: 20px 0 0; font: 400 var(--lg)/1 var(--sans); letter-spacing: -0.02em; }
        .cw-w { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: 0.08em; margin-bottom: -0.08em; }
        .cw-w > span { display: inline-block; }
        .cw-credits { padding-top: 160px; padding-bottom: 160px; row-gap: 60px; align-items: start; }
        .cw-cr-a { grid-column: 2 / span 2; display: flex; flex-direction: column; align-items: flex-start; gap: 20px; }
        .cw-cr-a p { margin: 0; }
        .cw-cr-b { grid-column: 4 / span 2; }
        .cw-cr-b ul { list-style: none; margin: 40px 0 0; padding: 0; }
        .cw-cr-c { grid-column: 7 / span 5; }
        .cw-rows { margin-top: 32px; }
        .cw-row { display: grid; grid-template-columns: 1fr 3fr; gap: var(--gap); margin: 0; padding: 0 0 8px; border-bottom: 1px solid var(--ink); }
        .cw-row + .cw-row { margin-top: 16px; }
        .cw-row > span:last-child { text-align: right; }

        /* 3. pictures */
        .cw-m { position: relative; display: block; margin: 0; overflow: hidden; background: #e3d6cf; }
        .cw-clip { position: absolute; inset: 0; display: block; overflow: hidden; }
        .cw-par { position: absolute; left: 0; right: 0; top: -5%; height: 110%; display: block; }
        .cw-par img, .cw-par video { display: block; width: 100%; height: 100%; object-fit: cover; }
        .cw-pair { padding-top: 160px; padding-bottom: 160px; align-items: start; row-gap: var(--gut); }
        .cw-pa { grid-column: 2 / span 3; }
        .cw-pb { grid-column: 7 / span 5; }
        .cw-pc { grid-column: 2 / span 4; }
        .cw-pd { grid-column: 8 / span 4; }
        .cw-band { padding-top: 160px; padding-bottom: 160px; align-items: start; }
        .cw-band.is-blush { background: var(--blush); }
        .cw-band .cw-m { grid-column: 3 / span 8; }
        .cw-band .cw-xs { grid-column: 4 / span 2; margin-top: var(--gut); }
        .cw-note-text { grid-column: 6 / span 4; margin-top: var(--gut); font: 400 var(--sm)/1.25 var(--sans); }
        .cw-line-mask { display: block; overflow: clip; overflow-clip-margin: 0.3em; }
        .cw-line-mask > span { display: block; }
        .cw-strip { padding-top: 40px; padding-bottom: 40px; }
        .cw-strip .cw-m { grid-column: 2 / span 10; }
        /* 3. the project in short (the project page's showcase, fewer pictures) */
        .cp-cols { padding-top: 40px; padding-bottom: 120px; row-gap: 48px; align-items: start; }
        .cp-col-a { grid-column: 2 / span 4; }
        .cp-col-b { grid-column: 8 / span 4; }
        .cp-list { list-style: none; margin: 24px 0 0; padding: 0; font: 500 var(--sm)/1.35 var(--sans); }
        .cp-list li { padding: 10px 0; border-bottom: 1px solid rgba(0, 0, 0, 0.18); }
        .cp-list li span { display: inline-block; min-width: 3.2em; opacity: 0.55; }
        .cp-full { padding-bottom: 120px; }
        .cp-full .cw-m { grid-column: 2 / span 10; }
        .cp-stage { padding-bottom: 120px; align-items: start; }
        .cp-stage-a { grid-column: 2 / span 4; }
        .cp-stage-t { margin: 16px 0 0; font: 400 var(--lg)/1 var(--sans); letter-spacing: -0.02em; }
        .cp-stage .cw-note-text { grid-column: 7 / span 5; margin-top: 0; font-size: max(16px, 1.6vw); line-height: 1.3; }
        .cp-two { padding-bottom: 120px; align-items: start; row-gap: var(--gut); }
        .cp-two-a { grid-column: 2 / span 5; }
        .cp-two-b { grid-column: 7 / span 5; margin-top: 12vw; }
        .cp-bleed { padding-bottom: 120px; }
        .cp-outcome { padding-top: 40px; padding-bottom: 120px; row-gap: 32px; align-items: start; }
        .cp-outcome .cp-outcome-l { grid-column: 2 / span 10; }
        .cp-stats { grid-column: 2 / span 10; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--gap); }
        .cp-stats .cw-xs { opacity: 0.6; }
        .cp-stat-v { margin: 8px 0 0; font: 500 max(22px, 2.4vw)/1.05 var(--sans); letter-spacing: -0.02em; }
        .cp-outcome .cw-note-text { grid-column: 2 / span 6; margin-top: 8px; font-size: max(16px, 1.6vw); line-height: 1.3; }
        .cp-more { padding-top: 120px; padding-bottom: 160px; background: var(--blush); row-gap: 32px; text-align: center; }
        .cp-more-t { grid-column: 3 / span 8; margin: 0; font: 400 var(--lg)/1.05 var(--sans); letter-spacing: -0.02em; }
        .cp-more-b { grid-column: 1 / -1; display: flex; justify-content: center; }
        @media (max-width: 52rem) {
          .cp-cols, .cp-full, .cp-stage, .cp-two, .cp-bleed, .cp-outcome { padding-bottom: 72px; }
          .cp-two-b { margin-top: 0; }
          .cp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 24px; }
          .cp-stage .cw-note-text { margin-top: 20px; }
          .cp-more { padding-top: 80px; padding-bottom: 96px; }
        }
        .cw-ba { padding-top: 160px; padding-bottom: 160px; row-gap: 20px; }
        .cw-ba > * { grid-column: 2 / span 10; }

        /* 4. review */
        .cw-rev { padding-top: 160px; padding-bottom: 160px; background: var(--blush); align-items: center; row-gap: 40px; }
        .cw-rev > .cw-xs { grid-column: 2 / span 10; }
        .cw-rev-film { grid-column: 2 / span 5; position: relative; aspect-ratio: 4 / 3; overflow: hidden; background: #000; }
        .cw-rev-film video { display: block; width: 100%; height: 100%; object-fit: cover; }
        .cw-rev-text { grid-column: 8 / span 4; margin: 0; }
        .cw-rev-text blockquote { margin: 0; font: 400 max(20px, 2.1vw)/1.15 var(--sans); letter-spacing: -0.015em; }
        .cw-rev-text figcaption { display: grid; gap: 2px; margin-top: 28px; }
        .cw-rev-text figcaption span { opacity: 0.6; }

        /* 5. next client */
        .cw-next { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 120px 24px; color: #000; }
        .cw-next-k { font: 400 clamp(44px, 6vw, 120px)/1 'Cormorant Garamond', Georgia, serif; text-transform: uppercase; }
        .cw-next-t { margin: 0 0 clamp(18px, 2vw, 40px); font: 400 clamp(44px, 6vw, 120px)/1 var(--sans); letter-spacing: -0.0167em; text-transform: uppercase; }
        .cw-next-s { font: 400 clamp(13px, 1.3vw, 24px)/1 var(--sans); text-transform: uppercase; }
        .cw-next-bar { display: block; width: min(76vw, 1094px); height: 1px; margin-top: 4px; background: rgba(0, 0, 0, 0.15); overflow: hidden; }
        .cw-next-bar i { display: block; height: 100%; background: #000; transform: scaleX(var(--p, 0)); transform-origin: left; }
        .cw-next-go { display: grid; place-items: center; width: 64px; height: 64px; margin-top: clamp(24px, 2.4vw, 46px); border: 1px solid currentColor; border-radius: 50%; color: inherit; transition: background 0.4s var(--ease), color 0.4s var(--ease); }
        .cw-next-go svg { width: 16px; height: 16px; fill: currentColor; transform: rotate(45deg); }
        .cw-next-go:hover { background: #000; color: #efded9; }

        /* the site's own pill button */
        .cw .sb { --t: #212121; --ht: #fff; --hf: #212121; --bg: #fff; position: relative; display: inline-block; flex: none; border-radius: 9999px; background: var(--bg); overflow: hidden; isolation: isolate; font-size: clamp(14px, 1vw, 38px); -webkit-mask-image: -webkit-radial-gradient(white, black); }
        .cw .sb--dark { --t: #fff; --ht: #212121; --hf: #fff; --bg: #212121; }
        .cw .sb-fill { position: absolute; inset: 0; background: var(--hf); border-radius: inherit; transform: translateY(120%); transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .cw .sb-inner { position: relative; z-index: 1; display: block; overflow: hidden; padding: calc(0.8em - 2px) 1.5em; margin: 2px 0 3px; }
        .cw .sb-content { display: flex; align-items: flex-end; gap: 0.55em; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .cw .sb-content.is-clone { position: absolute; inset: 0; justify-content: center; align-items: center; transform: translateY(-120%); }
        .cw .sb-text { color: var(--t); font: 400 1.05em/0.9em var(--sans); white-space: nowrap; }
        .cw .sb-icon { width: 0.57em; height: 0.67em; fill: var(--t); transition: transform 0.8s cubic-bezier(0.87, 0, 0.13, 1); }
        .cw .is-clone .sb-text { color: var(--ht); }
        .cw .is-clone .sb-icon { fill: var(--ht); transform: translateX(-1.8em); }
        .cw .sb:hover .sb-fill { transform: translateY(0); }
        .cw .sb:hover .is-main { transform: translateY(250%); }
        .cw .sb:hover .is-main .sb-icon { transform: translateX(200%); }
        .cw .sb:hover .is-clone { transform: translateY(0); }
        .cw .sb:hover .is-clone .sb-icon { transform: translateX(0); }

        @media (max-width: 52rem) {
          .cw-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
          .cw-grid > * { grid-column: 1 / -1 !important; }
          .cw-intro { padding-top: 60px; }
          .cw-credits, .cw-pair, .cw-band, .cw-ba, .cw-rev, .cw-next { padding-top: 80px; padding-bottom: 80px; }
          .cw-band .cw-xs, .cw-note-text { margin-top: 20px; }
          .cw-note-text { margin-top: 12px; }
          .cw-pa { width: 70%; }
          .cw-pd { width: 80%; justify-self: end; }
          .cw-next { row-gap: 24px; }

          /* the wide bands (47:15, 8:1) would be thin slivers on a phone: they take the full width at 4:3 there */
          .cw-m.is-wide { width: 100%; aspect-ratio: 4 / 3 !important; }
          .cw-strip { padding-top: 0; padding-bottom: 0; }
          .cw-row { grid-template-columns: auto minmax(0, 1fr); }
        }
      `}</style>

      <NavBar tone="dark" current="/clients/" />
      <h1 className="cw-sr">{p.client}: {p.title}, {p.city}</h1>

      {/* 1 */}
      <div className="cw-film" aria-hidden="true">
        <div className="cw-film-zoom">
          {/* keyed by the film, so opening the next client swaps in a fresh player showing its still at once, never the last client's film */}
          <video key={vid(p)} src={vid(p)} poster={pic(p, 'wide')} muted loop playsInline autoPlay preload="auto" />
        </div>
      </div>
      <div className="cw-film-space" aria-hidden="true" />

      <div className="cw-body">
        <div className="cw-title" aria-hidden="true">
          <div className="cw-title-in">
            <p className="cw-title-h">{name.map((t) => <span key={t}>{t}</span>)}</p>
            <p className="cw-title-sub cw-xs">{p.category} client</p>
          </div>
        </div>

        {/* 2 */}
        <section aria-label="About the project">
          <div className="cw-intro cw-grid">
            <div className="cw-span">
              <Label text="Description" />
              <p className="cw-intro-text">
                <span className="cw-sr">{p.overview}</span>
                <span aria-hidden="true">
                  {String(p.overview).split(' ').map((w, k) => <React.Fragment key={k}>{k > 0 && ' '}<span className="cw-w"><span>{w}</span></span></React.Fragment>)}
                </span>
              </p>
            </div>
          </div>
          <div className="cw-credits cw-grid">
            <div className="cw-cr-a">
              <p>©{p.year}</p>
              <SiteButton href={p.link} label="View project" />
            </div>
            <div className="cw-cr-b">
              <Label text="Services" />
              <ul>{p.services.map((s: string) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div className="cw-cr-c">
              <Label text="Details" />
              <div className="cw-rows">
                {details.map(([k, v]) => <p className="cw-row" key={k}><span>{k}</span><span>{v}</span></p>)}
              </div>
            </div>
          </div>
        </section>

        {/* 3: the project in short, laid out as on its own project page (scope, a stage, its pictures, the outcome),
               with fewer pictures, and the way on to the whole story on the project page */}
        <section className="cp-cols cw-grid" aria-label="Scope and deliverables">
          <div className="cp-col-a">
            <Label text="Scope of work" />
            <ol className="cp-list">
              {p.scope.slice(0, 4).map((s: string, k: number) => <li key={s}><span>{String(k + 1).padStart(2, '0')}</span>{s}</li>)}
            </ol>
          </div>
          <div className="cp-col-b">
            <Label text="Deliverables" />
            <ul className="cp-list">
              {p.deliverables.slice(0, 4).map((s: string) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        </section>

        <section className="cp-full cw-grid" aria-label="The space">
          <Media src={pic(p, 'wide')} alt={`${p.title}, the main room`} ratio="16 / 9" />
        </section>

        <section className="cp-stage cw-grid" aria-label={`Stage ${p.stages[0].n}`}>
          <div className="cp-stage-a">
            <Label text={`Stage ${p.stages[0].n}`} />
            <p className="cp-stage-t">{p.stages[0].title}</p>
          </div>
          {lines(p.stages[0].text)}
        </section>

        <section className="cp-two cw-grid" aria-label="Pictures">
          <Media className="cp-two-a" src={pic(p, 'square', 1)} alt={`${p.title}, materials`} ratio="1 / 1" />
          <Media className="cp-two-b" src={pic(p, 'square', 2)} alt={`${p.title}, a detail`} ratio="1 / 1" />
        </section>

        <section className="cp-bleed" aria-label="The finished room">
          <Media src={pic(p, 'wide', 3)} alt={`${p.title}, finished`} ratio="21 / 9" />
        </section>

        {pair && (
          // the client's room as the first sketch and as finished, with a divider to drag between the two
          <section className="cw-ba cw-grid" aria-label="Before and after">
            <Label text="Before and after" />
            <ImageCompare
              before={<img src={pair.before} alt={pair.alt[0]} loading="lazy" draggable={false} />}
              after={<img src={pair.after} alt={pair.alt[1]} loading="lazy" draggable={false} />}
              labels={pair.labels}
              label={`${p.title}: ${pair.labels[0].toLowerCase()} and ${pair.labels[1].toLowerCase()}`}
              aspectRatio="16 / 9"
              defaultPosition={55}
            />
          </section>
        )}

        <section className="cp-outcome cw-grid" aria-label="Outcome">
          <Label className="cp-outcome-l" text="Outcome" />
          <div className="cp-stats">
            {p.stats.map(([k, v]: string[]) => <div key={k}><p className="cw-xs">{k}</p><p className="cp-stat-v">{v}</p></div>)}
          </div>
          {lines(String(p.outcome))}
        </section>

        <section className="cp-more cw-grid" aria-label="The full project">
          <p className="cp-more-t">This is the short version.<br />The whole story, stage by stage, is on the project page.</p>
          <div className="cp-more-b"><SiteButton href={p.link} label="See full project details" dark /></div>
        </section>

        {/* 4 */}
        <section className="cw-rev cw-grid" aria-label={`${p.client} review`}>
          <Label text="Client review" />
          <div className="cw-rev-film">
            <video src={p.review.video} poster={pic(p, 'land', 1)} controls playsInline preload="none" />
          </div>
          <figure className="cw-rev-text">
            <blockquote>&ldquo;{p.review.quote}&rdquo;</blockquote>
            <figcaption><strong>{p.review.by}</strong><span>{p.review.role}</span></figcaption>
          </figure>
        </section>

        {/* 5 */}
        {/* the project pages' ending, as it is there: Next, the name, (Keep Scrolling), a line that fills as you keep
            scrolling past the end, and the round arrow; when the line is full the next client opens */}
        <section className="cw-next" aria-label="Next client">
          <span className="cw-next-k">Next</span>
          <h2 className="cw-next-t">{next.client}</h2>
          <span className="cw-next-s">(Keep Scrolling)</span>
          <span className="cw-next-bar" aria-hidden="true"><i /></span>
          <Link className="cw-next-go" href={clientLink(next)} data-spa="" aria-label={`Next client: ${next.client}`}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z" /></svg>
          </Link>
        </section>
      </div>
    </main>
  );
}
