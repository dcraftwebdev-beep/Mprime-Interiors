import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import SiteLink from '../standalone/SiteLink';

/*
 * The second home section, built from the Daily Hero 39 Figma frame (1440 x 810) and its Instagram preview, with
 * M Prime content.
 * - Every size and position is the frame's, in units of --k (1/1440 of the width). Items at the top keep their
 *   distance from the top, items at the bottom keep theirs from the bottom, and centred items stay centred.
 * - Type and colour follow the project pages: Hanken Grotesk in capitals with one word in Cormorant Garamond italic,
 *   small spaced capitals for labels, light body text, all in white over the photographs; the buttons are the site's.
 * - The background is the preview's camera move, made in Google Flow from the frame's terrace (brand/figma-hero39/flow)
 *   and played as two image sequences on a canvas, tied to the scroll while the section stays pinned:
 *     A (public/assets/escape/seq/a): outside the cliffside villa, pushing in through its doors onto the terrace;
 *     B (public/assets/escape/seq/b): along the terrace, past a wall of bougainvillea, into the cave lounge;
 *     C (public/assets/escape/seq/c): out of the lounge, through its glass door, into the kitchen and living room.
 * - As in the preview: the frame's top row, icons and counter arrive over the villa; the hero (headline, buttons,
 *   glass card, scroll badge) arrives as the camera lands on the terrace and leaves as the flowers wipe across; the
 *   second screen (the M badge in its rings and a centred headline) arrives with the lounge; the third (a headline,
 *   buttons, laid out as the first) arrives as the camera settles in the kitchen, and replays as the kitchen fades
 *   from day to night (hq-kitchen-night). Then the next section wipes in from the top, as Projects goes to Contact.
 */

// clip A is cut to start on the frame nearest the villa still; clip B is whole
const FRAMES = { a: 47, b: 96, c: 124 } as const;
type Leg = keyof typeof FRAMES;
const seq = (set: Leg, i: number) => `/assets/escape/seq/${set}/${String(i + 1).padStart(3, '0')}.webp`;

// the full quality stills (brand/figma-hero39/hq) shown wherever the walk holds still
const HQ = { villa: '/assets/escape/hq-villa.webp', terrace: '/assets/escape/hq-terrace.webp', lounge: '/assets/escape/hq-lounge.webp', kitchen: '/assets/escape/hq-kitchen.webp', night: '/assets/escape/hq-kitchen-night.webp' };
type Still = keyof typeof HQ;

// where each part of the walk sits in the section's scroll (0 = pinned at the top, 1 = about to leave)
const A_START = 0.035; // the villa still holds until here, then clip A plays
const A_END = 0.167;   // clip A lands on the terrace; the terrace still holds with the hero
const B_START = 0.245; // clip B plays from here
const B_END = 0.467;   // to the lounge, which holds with the second screen
const C_START = 0.56;  // clip C walks through to the kitchen
const C_END = 0.7;     // the kitchen holds with the third screen
const N_START = 0.764; // then the evening falls: the day kitchen dissolves into the night one
const N_END = 0.827;   // and the night kitchen holds
const MIX = 0.02;      // each still dissolves into or out of its clip over this much of the scroll
const CHROME_IN = 0, HERO_IN = 0.152, HERO_OUT = 0.334, S2_IN = 0.478, S2_OUT = 0.544, S3_IN = 0.684, NIGHT = 0.796;
// the way out, as the 3D site goes from Projects to Contact (theme.js, its "Home Transition" pass): the next section
// (the story, already pinned underneath) comes in from the top behind a wavy edge that drifts as it goes, while
// this frame and everything on it drops away below. It takes the last screen of scroll, so the walk overlaps the
// next section by that screen plus its own height (see .he-wrap's margin and HomeShowcase's lead).
const W_START = 0.889, W_END = 1;
const SIGN_OUT = 0.004; // the statement bottom left leaves with the first bit of scroll

const SbIn = ({ t }: { t: string }) => (
  <>
    <span className="sb-fill" aria-hidden="true" />
    <span className="sb-inner">
      <span className="sb-content is-main"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
      <span className="sb-content is-clone"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
    </span>
  </>
);

// the card stack on the terrace: each turns to the front in turn
const CARDS = [
  { t: ['Spaces that', 'feel like you'], p: 'Every room drawn around how you live, never lifted from a catalogue.', img: '/assets/home/living-room-blue-velvet-curved-sofa-640.webp' },
  { t: ['Kitchens built', 'for real life'], p: 'Storage, light and worktops planned around the way you cook.', img: '/assets/home/kitchen-yellow-island-green-tiles-640.webp' },
  { t: ['Bedrooms that', 'slow you down'], p: 'Calm colours, soft light and every drawer exactly where you need it.', img: '/assets/home/luxury-hotel-bedroom-interior-design-640.webp' },
  { t: ['Offices people', 'want to be in'], p: 'Workspaces shaped around how your team meets, focuses and grows.', img: '/assets/home/modern-office-workspace-interior-design-640.webp' },
];
type Card = (typeof CARDS)[number];
const DECK_EVERY = 4200; // ms each card stays in front
const DECK_OUT = 750; // ms for the front card to drop away

// a card stack: the front card drops away every few seconds and the next rises into its place; it pauses on hover
// and runs only while its screen is showing
function Deck({ cards, active, n }: { cards: Card[]; active: boolean; n: number }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [out, setOut] = useState<number | null>(null);
  const [parked, setParked] = useState<number | null>(null);
  const hover = useRef(false);
  const orderRef = useRef(order);
  useEffect(() => {
    if (!active || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t2 = 0, t3 = 0;
    const id = window.setInterval(() => {
      if (hover.current || document.hidden) return;
      const o = orderRef.current, front = o[0];
      orderRef.current = [...o.slice(1), front];
      setOrder(orderRef.current);
      setOut(front);
      t2 = window.setTimeout(() => { setOut(null); setParked(front); t3 = window.setTimeout(() => setParked(null), 60); }, DECK_OUT);
    }, DECK_EVERY);
    return () => { window.clearInterval(id); window.clearTimeout(t2); window.clearTimeout(t3); };
  }, [active]);
  return (
    <div className={`he-card-wrap is-${n}`} aria-hidden={!active}
      onPointerEnter={() => { hover.current = true; }} onPointerLeave={() => { hover.current = false; }}>
      <div className="he-deck">
        {cards.map((c, i) => {
          const pos = out === i ? 'out' : String(Math.min(order.indexOf(i), 3));
          return (
            <div key={c.img} className={`he-card${parked === i ? ' is-parked' : ''}`} data-pos={pos} aria-hidden={pos !== '0'}>
              <div className="he-ctext">
                <h3 className="he-ct">{c.t.map((l) => <span key={l}><span>{l}</span></span>)}</h3>
                <p className="he-cp">{c.p}</p>
              </div>
              <div className="he-media">
                <img src={c.img} alt="" loading="lazy" decoding="async" />
              </div>
              <SiteLink href="/projects/" className="he-next" aria-label="See our projects" tabIndex={pos === '0' && active ? 0 : -1}><b /><b /><b /></SiteLink>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function HomeEscape() {
  const root = useRef<HTMLElement>(null);
  const [screen, setScreen] = useState(1);

  useEffect(() => {
    const wrap = root.current!;
    const q = gsap.utils.selector(wrap);
    const stick = q('.he')[0] as HTMLElement;
    const canvas = q('.he-canvas')[0] as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const fill = q('.he-line-fill')[0] as HTMLElement;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // the two image sequences, loaded once the section is near
    const imgs: Record<Leg, (HTMLImageElement | null)[]> = { a: Array(FRAMES.a).fill(null), b: Array(FRAMES.b).fill(null), c: Array(FRAMES.c).fill(null) };
    const stills: Partial<Record<Still, HTMLImageElement>> = {};
    let loading = false;
    const load = () => {
      if (loading) return; loading = true;
      (Object.keys(HQ) as Still[]).forEach((k) => { const im = new Image(); im.decoding = 'async'; im.src = HQ[k]; im.onload = () => { stills[k] = im; dirty = true; kick(); if (k === 'villa') opening(); }; });
      // every fourth frame first, so the whole walk can be drawn early, then the rest
      const order: [Leg, number][] = [];
      for (const step of [8, 4, 2, 1]) for (const set of ['a', 'b', 'c'] as const) for (let i = 0; i < FRAMES[set]; i += step) order.push([set, i]);
      const seen = new Set<string>();
      let n = 0;
      const next = () => {
        while (n < order.length) {
          const [set, i] = order[n++]; const key = set + i;
          if (seen.has(key)) continue; seen.add(key);
          const im = new Image(); im.decoding = 'async'; im.src = seq(set, i);
          im.onload = () => { imgs[set][i] = im; dirty = true; kick(); next(); };
          im.onerror = () => next();
          return;
        }
      };
      for (let k = 0; k < 6; k++) next();
    };
    let opened = false;
    const opening = () => {
      if (opened) return; opened = true;
      if (reduce) return;
      gsap.fromTo(q('.he-bgs'), { scale: 1.14, filter: 'brightness(0.4) saturate(0.7)' },
        { scale: 1, filter: 'brightness(1) saturate(1)', duration: 3, ease: 'expo.out', clearProps: 'filter' });
      gsap.fromTo(q('.he-glint'), { xPercent: -120, autoAlpha: 0 }, { xPercent: 120, autoAlpha: 1, duration: 2.6, ease: 'power2.inOut', delay: 0.5,
        onComplete: () => { gsap.set(q('.he-glint'), { autoAlpha: 0 }); } });
      drift = gsap.fromTo(canvas, { scale: 1 }, { scale: 1.045, duration: 14, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4 });
    };
    let drift: gsap.core.Tween | null = null;

    // the nearest loaded frame
    const frame = (set: Leg, f: number) => {
      const i = Math.round(f);
      for (let d = 0; d < FRAMES[set]; d++) {
        const lo = imgs[set][i - d], hi = imgs[set][i + d];
        if (lo) return lo; if (hi) return hi;
      }
      return null;
    };

    // canvas: cover the screen, at most 1.5 device pixels per css pixel
    let W = 0, H = 0;
    const size = () => {
      const dpr = Math.min(1.5, devicePixelRatio || 1);
      W = canvas.width = Math.round(stick.clientWidth * dpr); H = canvas.height = Math.round(stick.clientHeight * dpr);
      dirty = true;
    };
    const cover = (im: HTMLImageElement, alpha = 1) => {
      const s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.globalAlpha = alpha;
      ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      ctx.globalAlpha = 1;
    };

    // the walk: which frame of which clip shows at a given point of the scroll
    // a clip's frame, with the still before it dissolving out at its start and the still after it dissolving in at its end
    const clip = (set: Leg, p: number, from: number, to: number, before: Still, after: Still) => {
      const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
      const im = frame(set, t * (FRAMES[set] - 1)) || stills[before];
      if (im) cover(im);
      const out = 1 - (p - from) / MIX, inn = 1 - (to - p) / MIX;
      if (out > 0 && stills[before]) cover(stills[before]!, Math.min(1, out));
      if (inn > 0 && stills[after]) cover(stills[after]!, Math.min(1, inn));
    };
    const draw = (p: number) => {
      const still = (k: Still) => { const im = stills[k]; if (im) cover(im); };
      if (p <= A_START) still('villa');
      else if (p < A_END) clip('a', p, A_START, A_END, 'villa', 'terrace');
      else if (p <= B_START) still('terrace');
      else if (p < B_END) clip('b', p, B_START, B_END, 'terrace', 'lounge');
      else if (p <= C_START) still('lounge');
      else if (p < C_END) clip('c', p, C_START, C_END, 'lounge', 'kitchen');
      else {
        still('kitchen');
        const n = (p - N_START) / (N_END - N_START);
        if (n > 0 && stills.night) cover(stills.night, Math.min(1, n));
      }
    };

    // the screens, played forward when their point is passed and back when the scroll returns
    const chrome = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      .fromTo(q('.he-nav > *'), { y: -20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, stagger: 0.08 }, 0)
      .fromTo(q('.he-social > *'), { x: 30, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.1, stagger: 0.08 }, 0.2)
      .fromTo(q('.he-count'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2 }, 0.3);
    // the statement bottom left: on the first screen only, gone as soon as the scroll starts
    const sign = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      .fromTo(q('.he-sign .ln > span'), { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.1 }, 0.45)
      .fromTo(q('.he-sign-big em'), { letterSpacing: '0.3em' }, { letterSpacing: '-0.04em', duration: 1.4, ease: 'expo.inOut' }, 1.15)
      .to(q('.he-sign-big em'), { letterSpacing: '0.3em', duration: 1.1, ease: 'expo.inOut' }, 2.75)
      .to(q('.he-sign-big em'), { letterSpacing: '-0.04em', duration: 1.4, ease: 'expo.inOut' }, 4.05)
      .fromTo(q('.he-sign-rule'), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'expo.inOut' }, 0.8);
    const hero = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      .fromTo(q('.he-main.is-1 .he-h1 .ln > span'), { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.1 }, 0.1)
      .fromTo(q('.he-main.is-1 .he-copy .ln > span'), { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, stagger: 0.06 }, 0.4)
      .fromTo(q('.he-main.is-1 .he-btns > *'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.1 }, 0.55)
      .fromTo(q('.he-card-wrap.is-1 .he-deck'), { y: 80, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.4 }, 0.45)
      .fromTo(q('.he-card-wrap.is-1 .he-ct > span > span, .he-card-wrap.is-1 .he-cp'), { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1, stagger: 0.06 }, 0.8)
      .fromTo(q('.he-scroll'), { scale: 0.4, autoAlpha: 0, transformOrigin: '50% 50%' }, { scale: 0.62, autoAlpha: 1, duration: 1.4 }, 0.5);
    const s2 = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      .fromTo(q('.he-badge i'), { scale: 0.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.6, stagger: 0.12 }, 0)
      .fromTo(q('.he-badge span'), { scale: 0.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.4 }, 0.15)
      .fromTo(q('.he-s2-h .ln > span'), { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.1 }, 0.2)
      .fromTo(q('.he-s2-p .ln > span'), { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, stagger: 0.06 }, 0.45)
      .fromTo(q('.he-s2-cta > *'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1 }, 0.6);
    const s3 = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      .fromTo(q('.he-main.is-3 .he-h1 .ln > span'), { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.1 }, 0.1)
      .fromTo(q('.he-main.is-3 .he-copy .ln > span'), { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, stagger: 0.06 }, 0.4)
      .fromTo(q('.he-main.is-3 .he-btns > *'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.1 }, 0.55);
    gsap.set(q('.he .ln > span, .he-ct > span > span, .he-cp'), { yPercent: 110 });
    gsap.set(q('.he-num-in'), { yPercent: (i: number) => i * 100 });
    const toggle = (tl: gsap.core.Timeline, on: boolean) => {
      if (reduce) { tl.progress(on ? 1 : 0).pause(); return; }
      if (on) tl.timeScale(1).play(); else tl.timeScale(2.2).reverse();
    };

    let shown = 0, target = 0, raf = 0, dirty = true, near = false;
    let st = { sign: false, chrome: false, hero: false, s2: false, s3: false, scr: 1, night: false };
    const read = () => Math.min(1, Math.max(0, -wrap.getBoundingClientRect().top / Math.max(1, wrap.offsetHeight - innerHeight)));
    const apply = (p: number) => {
      const c = p >= CHROME_IN, h = p >= HERO_IN && p < HERO_OUT, two = p >= S2_IN && p < S2_OUT, three = p >= S3_IN;
      const night = p >= NIGHT;
      const scr = three ? 3 : p >= S2_IN ? 2 : 1;
      const sg = p < SIGN_OUT;
      // the banner leaves fast (about half a second) whatever its length
      if (sg !== st.sign) { if (sg || reduce) toggle(sign, sg); else sign.timeScale(Math.max(2.2, sign.progress() * sign.duration() / 0.55)).reverse(); }
      if (c !== st.chrome) toggle(chrome, c);
      if (h !== st.hero) toggle(hero, h);
      if (two !== st.s2) toggle(s2, two);
      if (three !== st.s3) toggle(s3, three);
      else if (three && night !== st.night && !reduce) {
        s3.eventCallback('onReverseComplete', () => { s3.eventCallback('onReverseComplete', null); s3.timeScale(1).play(0); });
        s3.timeScale(2.6).reverse();
      }
      if (scr !== st.scr) {
        setScreen(scr);
        q('.he-num-in').forEach((el, i) => gsap.to(el, { yPercent: (i - (scr - 1)) * 100, duration: 0.8, ease: 'expo.inOut' }));
      }
      st = { sign: sg, chrome: c, hero: h, s2: two, s3: three, scr, night };
      fill.style.transform = `scaleX(${p})`;
    };

    // the edge: a line across the frame, bent by three slow waves, from above the top to below the bottom
    let wipeOn = false;
    const wipe = (p: number, now: number) => {
      const k = Math.min(1, Math.max(0, (p - W_START) / (W_END - W_START)));
      if (k <= 0) {
        if (wipeOn) { wipeOn = false; stick.style.clipPath = ''; stick.style.setProperty('--fall', '0px'); stick.style.visibility = ''; }
        return false;
      }
      wipeOn = true;
      if (k >= 1) { stick.style.visibility = 'hidden'; return false; }
      stick.style.visibility = '';
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; // in and out, as the 3D site's expo
      const amp = 7 * Math.sin(Math.PI * Math.min(1, k * 1.4)); // the bend grows as it starts and flattens at the end
      const edge = -amp + e * (100 + 2 * amp);
      const t = now / 1000;
      const pts: string[] = [];
      for (let i = 0; i <= 32; i++) {
        const x = i / 32;
        const y = edge + amp * (0.55 * Math.sin(x * 5.5 + t * 1.1) + 0.3 * Math.sin(x * 12.5 - t * 1.9 + 1.3) + 0.15 * Math.sin(x * 26 + t * 3.1));
        pts.push(`${(x * 100).toFixed(2)}% ${y.toFixed(2)}%`);
      }
      stick.style.clipPath = `polygon(${pts.join(',')}, 100% 100%, 0% 100%)`;
      stick.style.setProperty('--fall', `${(e * 42).toFixed(2)}vh`);
      return true;
    };

    const tick = () => {
      raf = 0;
      const prev = shown;
      shown += (target - shown) * (reduce ? 1 : 0.14);
      if (Math.abs(target - shown) < 0.0002) shown = target;
      if (shown !== prev || dirty) { dirty = false; draw(shown); apply(shown); }
      // the edge keeps drifting while it is on screen, even when the scroll rests
      const moving = !reduce && wipe(shown, performance.now());
      if (reduce) wipe(shown, 0);
      if (shown !== target || moving) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const onScroll = () => { target = read(); kick(); };
    const onResize = () => { size(); onScroll(); };

    // start loading when the section is two screens away; the stills first, then the frames
    const io = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near) load();
    }, { rootMargin: '200% 0px' });
    io.observe(wrap);

    size();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    onScroll();
    return () => {
      io.disconnect(); cancelAnimationFrame(raf);
      removeEventListener('scroll', onScroll); removeEventListener('resize', onResize);
      [sign, chrome, hero, s2, s3].forEach((t) => t.kill());
      drift?.kill();
    };
  }, []);


  const lines = (s: string) => <span className="ln"><span>{s}</span></span>;

  return (
    <section ref={root} className="he-wrap" aria-label="Designing the art of home">
      <div className="he">
        <div className="he-bgs" aria-hidden="true">
          <canvas className="he-canvas" />
          <div className="he-shade" />
          <div className="he-glint" />
        </div>

        {/* the frame's top row */}
        <div className="he-nav">
          <SiteLink href="/" className="he-wm" aria-label="M Prime Interiors, home"><b>M PRIME</b><span>INTERIORS</span></SiteLink>
        </div>

        {/* screen 1: the hero on the terrace */}
        <div className="he-main is-1" aria-hidden={screen !== 1}>
          <h2 className="he-h1">
            {lines('Designing')}
            <span className="ln"><span>the <em>art</em></span></span>
            {lines('of home')}
          </h2>
          <p className="he-copy">
            {lines('Warm, considered interiors drawn')}
            {lines('in 3D, then built and finished')}
            {lines('by our own studio.')}
          </p>
          <div className="he-btns">
            <SiteLink href="/contact/" className="sb he-b1" data-curtain-title="Contact"><SbIn t="Book a consultation" /></SiteLink>
            <SiteLink href="/projects/" className="sb he-b2" data-curtain-title="Our Projects"><SbIn t="Explore projects" /></SiteLink>
          </div>
        </div>

        <Deck cards={CARDS} active={screen === 1} n={1} />

        {/* the studio's signature, bottom left on every screen */}
        <div className="he-sign">
          <span className="ln"><span className="he-sign-kick">M Prime Interiors</span></span>
          <h1 className="he-sign-big">
            <span className="ln"><span>Homes you&apos;ll</span></span>
            <span className="ln"><span><em>love</em> coming</span></span>
            <span className="ln"><span>back to</span></span>
          </h1>
          <span className="he-sign-rule" aria-hidden="true" />
          <span className="ln"><span className="he-sign-sub">Architecture, construction and interiors,</span></span>
          <span className="ln"><span className="he-sign-sub">designed and built by one studio.</span></span>
        </div>

        <div className="he-scroll" aria-hidden="true">
          <i /><i /><i />
          <svg className="he-ring" viewBox="0 0 160 160">
            <defs><path id="he-arc" d="M80,80 m-62,0 a62,62 0 1,1 124,0 a62,62 0 1,1 -124,0" /></defs>
            <text><textPath href="#he-arc">SCROLL DOWN · SCROLL DOWN · SCROLL DOWN ·</textPath></text>
          </svg>
          <svg className="he-arrow" viewBox="0 0 20 20"><path d="M10 3v14M4 11l6 6 6-6" /></svg>
        </div>

        {/* screen 2: the lounge */}
        <div className="he-s2" aria-hidden={screen !== 2}>
          <div className="he-badge"><i /><i /><span>M</span></div>
          <h2 className="he-s2-h">{lines('Discover a new standard')}<span className="ln"><span>of <em>luxury</em> living</span></span></h2>
          <p className="he-s2-p">{lines('Homes, hotels and stays designed in 3D,')}{lines('then built and finished end to end by our studio.')}</p>
          <div className="he-s2-cta"><SiteLink href="/360/" className="sb he-360" aria-label="360 view" data-curtain-title="360 View"><SbIn t="Walk through in 360" /></SiteLink></div>
        </div>

        {/* screen 3: the kitchen */}
        <div className="he-main is-3" aria-hidden={screen !== 3}>
          <h2 className="he-h1">
            {lines('The kitchen')}
            <span className="ln"><span>is the <em>heart</em></span></span>
            {lines('of home')}
          </h2>
          <p className="he-copy">
            {lines('Islands, storage and light planned')}
            {lines('around the way you cook, gather')}
            {lines('and live, every day.')}
          </p>
          <div className="he-btns">
            <SiteLink href="/contact/" className="sb he-b1" data-curtain-title="Contact"><SbIn t="Plan your kitchen" /></SiteLink>
            <SiteLink href="/projects/" className="sb he-b2" data-curtain-title="Our Projects"><SbIn t="See our kitchens" /></SiteLink>
          </div>
        </div>

        <div className="he-social">
          <a href="https://www.instagram.com/mprime_interiors/" target="_blank" rel="noopener noreferrer" aria-label="M Prime on Instagram">
            <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="4" /><circle cx="10" cy="10" r="3" /><circle cx="14" cy="6" r=".6" fill="#6a3f3c" /></svg>
          </a>
          <SiteLink href="/contact/" aria-label="Write to M Prime">
            <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="4.5" width="15" height="11" rx="2" /><path d="M3 5.5l7 5 7-5" /></svg>
          </SiteLink>
          <SiteLink href="/contact/" aria-label="Visit our studios">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17.5s5.5-5 5.5-9.5a5.5 5.5 0 10-11 0c0 4.5 5.5 9.5 5.5 9.5z" /><circle cx="10" cy="8" r="2" /></svg>
          </SiteLink>
        </div>

        <div className="he-count" aria-label={`Screen ${screen} of 3`}>
          <span className="he-num" aria-hidden="true"><span className="he-num-in">01</span><span className="he-num-in">02</span><span className="he-num-in">03</span></span>
          <span className="he-line" aria-hidden="true"><span className="he-line-fill" /></span>
          <span className="he-of" aria-hidden="true">03</span>
        </div>

        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          {/* the card's media: a rounded box with a notch cut from its bottom right corner (197 x 211, notch 45) */}
          <clipPath id="he-notch" clipPathUnits="objectBoundingBox" transform="scale(0.005076 0.004739)">
            <path d="M30,0H167A30,30 0 0 1 197,30V154A12,12 0 0 1 185,166H164A12,12 0 0 0 152,178V199A12,12 0 0 1 140,211H30A30,30 0 0 1 0,181V30A30,30 0 0 1 30,0Z" />
          </clipPath>
        </svg>
      </div>

      <style jsx global>{`
        /* the section is as tall as the walk; the frame itself stays pinned while you scroll */
        .he-wrap { position: relative; z-index: 2; height: 1000vh; margin-bottom: -200vh; }
        .he > * { translate: 0 var(--fall, 0px); }
        .he { --k: calc(100vw / 1440); --gut: clamp(16px, 2.1vw, 30px); --sans: 'Hanken Grotesk', system-ui, sans-serif; --brown: #6a3f3c; position: sticky; top: 0; height: 100vh; min-height: calc(var(--k) * 640); overflow: hidden; background: #c9a49c; color: #fff; font-family: var(--sans); isolation: isolate; }
        .he { --serif: 'Cormorant Garamond', Georgia, serif; }
        .he em { font-style: normal; }
        .he-label { font: 500 11.2px/1.5 var(--sans); letter-spacing: 0.12em; text-transform: uppercase; }
        .he a { color: inherit; text-decoration: none; }
        .he-bgs, .he-canvas, .he-shade, .he-glint { position: absolute; inset: 0; }
        .he-bgs { z-index: 0; overflow: hidden; }
        .he-canvas { width: 100%; height: 100%; display: block; transform-origin: 40% 55%; }
        .he-glint { inset: -10% auto -10% 0; width: 45%; background: linear-gradient(100deg, transparent, rgba(255, 228, 205, .22) 45%, rgba(255, 240, 225, .3) 50%, rgba(255, 228, 205, .22) 55%, transparent); mix-blend-mode: soft-light; pointer-events: none; visibility: hidden; }
        .he-shade { background: linear-gradient(90deg, rgba(20, 10, 12, .38), rgba(20, 10, 12, .12) 38%, transparent 60%), linear-gradient(0deg, rgba(20, 10, 12, .3), transparent 40%); pointer-events: none; }
        .he-nav { position: absolute; z-index: 10; top: 0; left: 0; right: 0; padding: 18px var(--gut); display: flex; align-items: center; }
        .he-wm { display: flex; align-items: baseline; gap: 10px; color: #fff; font-family: var(--sans); }
        .he-wm b { font: 500 18px/1 var(--sans); letter-spacing: 0.04em; }
        .he-wm span { font: 400 12px/1 var(--sans); letter-spacing: 0.32em; }
        .he-nav > *, .he-social > *, .he-count, .he-scroll, .he-deck, .he-btns > *, .he-badge i, .he-badge span, .he-s2-cta > * { visibility: hidden; }

        .ln { display: block; overflow: hidden; }
        .ln > span { display: block; will-change: transform; }
        .he-main[aria-hidden="true"], .he-card-wrap[aria-hidden="true"], .he-s2[aria-hidden="true"] .he-s2-cta { pointer-events: none; }
        .he-main { position: absolute; z-index: 10; left: calc(var(--k) * 56); top: calc(50% - var(--k) * 177); }
        .he-h1 { margin: 0; font: 500 calc(var(--k) * 64)/1 var(--sans); letter-spacing: -0.04em; }
        .he-h1 .ln, .he-s2-h .ln { padding-top: calc(var(--k) * 4); margin-top: calc(var(--k) * -4); }
        .he-copy { margin: calc(var(--k) * 26) 0 0; font: 400 calc(var(--k) * 16)/1.45 var(--sans); opacity: .9; }
        .he-btns { margin-top: calc(var(--k) * 30); display: flex; gap: 12px; }
        /* the site's round buttons (as in HomeResidence), white on the photograph */
        .he .sb { --t: #212121; --ht: #fff; --hf: #212121; --bg: #fff; position: relative; display: inline-block; border-radius: 9999px; background: var(--bg); overflow: hidden; isolation: isolate; text-decoration: none; -webkit-mask-image: -webkit-radial-gradient(white, black); font-size: clamp(14px, 1vw, 38px); }
        .he .sb-fill { position: absolute; inset: 0; z-index: 0; background: var(--hf); border-radius: inherit; transform: translateY(120%); transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .he .sb-inner { position: relative; z-index: 1; display: block; overflow: hidden; padding: calc(0.95em - 3px) 1.5em; margin: 2px 0 3px; }
        .he .sb-content { display: flex; align-items: center; gap: 0.55em; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .he .sb-content.is-clone { position: absolute; inset: 0; justify-content: center; transform: translateY(-120%); }
        .he .sb-text { color: var(--t); font: 400 1.05em/0.9em var(--sans); white-space: nowrap; }
        .he .sb-icon { width: 0.57em; height: 0.67em; fill: var(--t); transition: transform 0.8s cubic-bezier(0.87, 0, 0.13, 1); }
        .he .is-clone .sb-text { color: var(--ht); }
        .he .is-clone .sb-icon { fill: var(--ht); transform: translateX(-1.8em); }
        .he .sb:hover .sb-fill { transform: translateY(0); }
        .he .sb:hover .is-main { transform: translateY(250%); }
        .he .sb:hover .is-main .sb-icon { transform: translateX(200%); }
        .he .sb:hover .is-clone { transform: translateY(0); }
        .he .sb:hover .is-clone .sb-icon { transform: translateX(0); }
        .he .sb.he-b1 { --bg: #edeee5; --t: #212121; --hf: #212121; --ht: #fff; border: 1px solid #edeee5; }
        .he .sb.he-b2, .he .sb.he-360 { --bg: transparent; --t: #fff; --hf: #fff; --ht: #212121; border: 1px solid rgba(255, 255, 255, 0.8); }

        .he-social { position: absolute; z-index: 10; right: calc(var(--k) * 24); top: calc(50% - var(--k) * 97); display: flex; flex-direction: column; gap: calc(var(--k) * 40); }
        .he-social a { width: calc(var(--k) * 38); height: calc(var(--k) * 38); border-radius: 50%; background: #fff; display: grid; place-items: center; transition: transform .5s cubic-bezier(.19, 1, .22, 1); }
        .he-social a:hover { transform: scale(1.12); }
        .he-social svg { width: calc(var(--k) * 20); height: calc(var(--k) * 20); fill: none; stroke: var(--brown); stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }

        .he-card-wrap { position: absolute; z-index: 10; right: calc(var(--k) * 237); bottom: calc(var(--k) * 45); width: calc(var(--k) * 417); height: calc(var(--k) * 228); }
        .he-deck { position: absolute; inset: 0; }
        .he-card { position: absolute; inset: 0; transform-origin: 50% 0; transition: transform .9s cubic-bezier(.22, 1, .36, 1), opacity .7s ease, background-color .9s ease; border-radius: calc(var(--k) * 40); background: rgba(255, 255, 255, .07); backdrop-filter: blur(calc(var(--k) * 40)); -webkit-backdrop-filter: blur(calc(var(--k) * 40)); }
        .he-card[data-pos="0"] { z-index: 4; }
        .he-card[data-pos="1"] { z-index: 3; transform: translateY(calc(var(--k) * -13)) scale(.767); background-color: rgba(255, 255, 255, .16); }
        .he-card[data-pos="2"] { z-index: 2; transform: translateY(calc(var(--k) * -21)) scale(.58); background-color: rgba(255, 255, 255, .22); }
        .he-card[data-pos="3"] { z-index: 1; transform: translateY(calc(var(--k) * -21)) scale(.58); opacity: 0; }
        .he-card[data-pos="out"] { z-index: 5; transform: translateY(calc(var(--k) * 70)) scale(.94); opacity: 0; transition-duration: .75s, .6s, .75s; transition-timing-function: cubic-bezier(.55, 0, .45, 1), ease, ease; }
        .he-card.is-parked { transition: none; }
        .he-card > * { transition: opacity .5s ease; }
        .he-card:not([data-pos="0"]):not([data-pos="out"]) > * { opacity: 0; transition-duration: .3s; }
        .he-card[data-pos="0"] > * { transition-delay: .25s; }
        .he-ctext { position: absolute; left: calc(var(--k) * 23); top: calc(var(--k) * 51); width: calc(var(--k) * 165); }
        .he-ct { margin: 0; font: 500 calc(var(--k) * 19)/1.05 var(--sans); letter-spacing: -0.02em; }
        .he-ct > span { display: block; overflow: hidden; }
        .he-ct > span > span { display: block; }
        .he-cp { margin: calc(var(--k) * 12) 0 0; font: 400 calc(var(--k) * 13)/1.4 var(--sans); opacity: .85; }
        .he-media { position: absolute; left: calc(var(--k) * 210); top: calc(var(--k) * 7); width: calc(var(--k) * 197); height: calc(var(--k) * 211); clip-path: url(#he-notch); overflow: hidden; }
        .he-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .he-next { position: absolute; left: calc(var(--k) * 362); top: calc(var(--k) * 173); width: calc(var(--k) * 45); height: calc(var(--k) * 45); z-index: 2; }
        .he-next b { position: absolute; width: calc(var(--k) * 4); height: calc(var(--k) * 4); border-radius: 50%; background: #fff; transition: transform .5s cubic-bezier(.19, 1, .22, 1); }
        .he-next b:nth-child(1) { left: calc(var(--k) * 21); top: calc(var(--k) * 15); }
        .he-next b:nth-child(2) { left: calc(var(--k) * 29); top: calc(var(--k) * 24); }
        .he-next b:nth-child(3) { left: calc(var(--k) * 21); top: calc(var(--k) * 32); }
        .he-next:hover b:nth-child(2) { transform: translateX(calc(var(--k) * 3)); }

        .he-scroll { display: none; position: absolute; z-index: 10; left: calc(var(--k) * 300); top: calc(100% - var(--k) * 262); width: calc(var(--k) * 276); height: calc(var(--k) * 276); }
        .he-sign { position: absolute; z-index: 10; left: calc(var(--k) * 56); bottom: calc(var(--k) * 45); pointer-events: none; display: flex; flex-direction: column; align-items: flex-start; }
        .he-sign-kick { font: 500 11.2px/1.5 var(--sans); letter-spacing: 0.12em; text-transform: uppercase; opacity: .85; }
        .he-sign-big { margin: calc(var(--k) * 12) 0 0; font: 500 calc(var(--k) * 64)/1 var(--sans); letter-spacing: -0.04em; }
        .he-sign-big .ln { padding-top: calc(var(--k) * 5); margin-top: calc(var(--k) * -5); }
        .he-sign-big em { display: inline-block; }
        .he-sign-rule { display: block; width: calc(var(--k) * 240); height: 1px; margin: calc(var(--k) * 18) 0 calc(var(--k) * 12); background: rgba(255, 255, 255, .6); transform: scaleX(0); transform-origin: left center; }
        .he-sign-sub { font: 400 calc(var(--k) * 16)/1.45 var(--sans); opacity: .9; }
        .he-scroll i { position: absolute; border: 1px solid #fff; border-radius: 50%; }
        .he-scroll i:nth-child(1) { inset: 0; opacity: .1; }
        .he-scroll i:nth-child(2) { inset: calc(var(--k) * 28.5); opacity: .2; }
        .he-scroll i:nth-child(3) { inset: calc(var(--k) * 54); opacity: .2; }
        .he-ring { position: absolute; left: calc(var(--k) * 58); top: calc(var(--k) * 58); width: calc(var(--k) * 160); height: calc(var(--k) * 160); animation: he-spin 24s linear infinite; }
        .he-ring text { fill: rgba(255, 255, 255, .4); font-family: var(--sans); font-weight: 500; font-size: 11px; letter-spacing: .3em; }
        .he-arrow { position: absolute; left: calc(var(--k) * 128); top: calc(var(--k) * 110); width: calc(var(--k) * 20); height: calc(var(--k) * 20); fill: none; stroke: #fff; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; animation: he-bob 2.2s cubic-bezier(.45, 0, .55, 1) infinite; }
        @keyframes he-spin { to { transform: rotate(360deg); } }
        @keyframes he-bob { 50% { transform: translateY(calc(var(--k) * 6)); } }

        /* screen 2, measured from the preview (1920 wide): rings of 230 and 154, the headline's lines 90 apart */
        .he-s2 { position: absolute; z-index: 10; inset: 0; pointer-events: none; text-align: center; }
        .he-badge { position: absolute; left: 50%; top: calc(50% - var(--k) * 150); width: calc(var(--k) * 230); height: calc(var(--k) * 230); transform: translate(-50%, -50%); }
        .he-badge i { position: absolute; inset: 0; border: 1px solid rgba(255, 255, 255, .7); border-radius: 50%; }
        .he-badge i + i { inset: calc(var(--k) * 38); border-color: rgba(255, 255, 255, .9); }
        .he-badge span { position: absolute; inset: 0; display: grid; place-items: center; font-family: var(--serif); font-style: italic; font-size: calc(var(--k) * 72); line-height: 1; }
        .he-s2-h { position: absolute; left: 0; right: 0; top: calc(50% - var(--k) * 10); margin: 0; font: 500 calc(var(--k) * 54)/1.1 var(--sans); letter-spacing: -0.035em; }
        .he-s2-cta { position: absolute; left: 0; right: 0; top: calc(50% + var(--k) * 218); display: flex; justify-content: center; pointer-events: auto; }
        .he-s2-p { position: absolute; left: 0; right: 0; top: calc(50% + var(--k) * 140); margin: 0; font: 400 calc(var(--k) * 17)/1.5 var(--sans); opacity: .9; }

        /* the frame puts the counter at the bottom right (x 1250); the site's fixed menu box and sound button live there, so it sits a little further left */
        .he-count { position: absolute; z-index: 10; right: calc(var(--k) * 684); bottom: calc(var(--k) * 45); display: flex; align-items: flex-end; }
        .he-s2 ~ .he-count { transition: right .9s cubic-bezier(.19, 1, .22, 1); }
        .he-num { position: relative; display: block; overflow: hidden; width: calc(var(--k) * 62); height: calc(var(--k) * 60); font-family: var(--sans); font-weight: 400; letter-spacing: -0.04em; font-size: calc(var(--k) * 52); line-height: calc(var(--k) * 60); }
        .he-num-in { position: absolute; left: 0; bottom: 0; }
        .he-line { position: relative; width: calc(var(--k) * 73); height: calc(var(--k) * 24); margin: 0 calc(var(--k) * 8) 0 calc(var(--k) * 4); }
        .he-line::before, .he-line-fill { content: ''; position: absolute; left: 0; right: 0; bottom: calc(var(--k) * 12); height: 1px; background: rgba(255, 255, 255, .45); }
        .he-line-fill { display: block; background: #fff; transform: scaleX(0); transform-origin: left center; }
        .he-of { font: 500 11.2px/1 var(--sans); letter-spacing: 0.12em; line-height: 1; padding-bottom: calc(var(--k) * 12); }

        /* phones and narrow tablets */
        @media (max-width: 820px) {
          .he { --k: calc(100vw / 600); min-height: 0; }
          .he-social, .he-scroll { display: none; }
          .he-sign { left: 24px; bottom: auto; top: calc(100% - 64px - var(--k) * 228 - 200px); }
          .he-main { left: 24px; top: 16vh; }
          .he-btns { margin-top: 28px; flex-wrap: wrap; }
          .he-card-wrap { right: auto; left: 50%; transform: translateX(-50%); bottom: 64px; }
          .he-count { right: 20px; bottom: 16px; }
          .he-s2-h { font-size: calc(var(--k) * 44); line-height: calc(var(--k) * 58); }
        }
        @media (prefers-reduced-motion: reduce) { .he-ring, .he-arrow { animation: none; } }
      `}</style>
    </section>
  );
}
