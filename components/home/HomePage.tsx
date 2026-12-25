import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import HomeMenu from './HomeMenu';
import HomeJourney from './HomeJourney';
import SiteLink from '../standalone/SiteLink';
import { createStripGL, type GLCard, type GLText } from './stripGL';
import { PROJECTS } from '../../content/projects.mjs';

/**
 * The home page. Its flow:
 *  1. Loader: a dark arched panel rises over the page, M PRIME and INTERIORS rise inside it (the serif word unscrambles
 *     and glitches now and then), a counter runs to 100 while the strip's photos load, then the words leave upward and
 *     the arched panel lifts off the top while the page slides up into place.
 *  2. A strip of projects across the top 60%: it drifts on its own, follows the wheel and drag with inertia, and bows
 *     sideways when it moves fast. Photos step up in height from left to right and slide inside their frames as they
 *     pass. On hover a photo zooms, its name and category unscramble beneath it and "View project" follows the pointer.
 *  3. Below: the giant M PRIME wordmark on the left, the title and description on the right, the 360 view button, and
 *     a footer bar.
 */

const BG = '#edeee5'; // the reference's own page colour
// the strip's own drift, px a second
const DRIFT = 70;
// the hairline between photos, px
const GAP = 1;
const INK = '#212121';

// the welcome words (the client's own), one sentence a line so each can rise on its own
const DESC = [
  'We create a better future through the power of design, your imagination and our craftsmanship with ethnic ideas.',
  'We delight our clients beyond their expectations with splendid work, exceptional service and tremendous customer care, which always welcomes people to visit us again and again.',
];

// the strip's photos (public/assets/home), in an order where neighbours differ in room, colour and light;
// each with a description for search and screen readers
const SLIDES: { file: string; alt: string }[] = [
  { file: 'modern-dining-room-interior-design', alt: 'Modern dining room with grey upholstered chairs, pendant lights and an arched doorway' },
  { file: 'living-room-blue-velvet-curved-sofa', alt: 'Living room with a curved blue velvet sofa, a green lacquer coffee table and a mustard swivel chair' },
  { file: 'restaurant-entrance-interior-design', alt: 'Warmly lit restaurant entrance with wooden tables, plants and a marquee sign' },
  { file: 'cafe-green-banquette-coral-counter', alt: 'Sunny cafe with a lime velvet banquette, yellow bentwood chairs and a coral tiled coffee counter' },
  { file: 'luxury-hotel-bedroom-interior-design', alt: 'Luxury bedroom with a crystal chandelier, quilted bed and lit display shelves' },
  { file: 'kitchen-yellow-island-green-tiles', alt: 'Kitchen with a curved yellow island, terrazzo top, red bar stools and green glazed tiles' },
  { file: 'modern-office-workspace-interior-design', alt: 'Modern office workspace with wooden flooring, ergonomic chairs and overhead storage' },
  { file: 'foyer-green-velvet-sofa-yellow-door', alt: 'Foyer with a curved green velvet sofa, a lacquered yellow door and a blue glazed urn' },
  { file: 'classic-luxury-living-room-interior', alt: 'Classic luxury living room with carved wood panels, crystal sconces and velvet chairs' },
  { file: 'office-yellow-meeting-pod-interior', alt: 'Open office with green desk chairs, a glass meeting room and a yellow upholstered meeting pod' },
  { file: 'restaurant-seating-interior-design', alt: 'Restaurant seating with cane chairs, round wooden tables and a cove lit ceiling' },
  { file: 'hotel-room-headboard-wall-panelling', alt: 'Hotel room headboard wall with fluted panels, wood strips and warm reading lights' },
  { file: 'stained-glass-cafe-interior-design', alt: 'Cafe interior seen through a colourful stained glass partition' },
  { file: 'commercial-lobby-false-ceiling-design', alt: 'Commercial lobby with a sculpted white false ceiling and lime green lounge chairs' },
  { file: 'cafe-banquette-seating-mural-wall', alt: 'Cafe banquette seating beside a hand painted floral mural wall' },
  { file: 'warm-cafe-corner-interior-lighting', alt: 'Quiet cafe corner with a wooden table, a potted plant and soft window light' },
];

type Item = { title: string; category: string; link: string; src: string; small: string; alt: string };
const ITEMS: Item[] = PROJECTS.map((p, i: number) => {
  const sl = SLIDES[i % SLIDES.length];
  return {
    title: String(p.title),
    category: String(p.category),
    link: p.link,
    src: `/assets/home/${sl.file}.webp`,
    // a 640px copy for phones
    small: `/assets/home/${sl.file}-640.webp`,
    alt: sl.alt,
  };
});

// the photos' shown width: about 80% of a phone screen (the photo slides inside a frame 30% wider), 40% on larger screens
const SIZES = '(max-width: 767px) 80vw, 40vw';

// heights of a photo by its place in the strip, in columns from the left edge (from one column off screen)
const STEPS = [60, 70, 80, 90, 100];
const STEPS_MOBILE = [80, 90, 100];
function step(d: number, t: number[], from = -1) {
  const last = from + t.length - 1;
  const c = Math.min(Math.max(d, from), last);
  const i = Math.floor(c);
  const j = Math.min(i + 1, last);
  const a = t[i - from];
  return a + (t[j - from] - a) * (c - i);
}

/* ---------- scramble ---------- */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
type Scr = HTMLElement & { _sc?: gsap.core.Tween };
function scramble(el: Scr, text: string, duration = 0.8, delay = 0) {
  el._sc?.kill();
  const o = { p: 0 };
  // only the word's own letters, so it reads as that word settling, never as random letters
  const pool = Array.from(new Set(text.toUpperCase().replace(/[^A-Z0-9]/g, ''))).join('') || GLYPHS;
  el._sc = gsap.to(o, {
    p: 1, duration, delay, ease: 'none',
    onUpdate: () => {
      const done = Math.floor(o.p * text.length);
      let s = text.slice(0, done);
      for (let i = done; i < text.length; i++) s += /[A-Za-z0-9]/.test(text[i]) ? pool[(Math.random() * pool.length) | 0] : text[i];
      el.textContent = s;
    },
    onComplete: () => { el.textContent = text; },
  });
}

// the map for the bow: brightest in the middle of the height, grey at the top, bottom and the far left and right
function bowMap(w: number, h: number) {
  const W = 256, H = 128;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const img = g.createImageData(W, H);
  const edge = 90 / Math.max(w, 1);
  const ss = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  for (let y = 0; y < H; y++) {
    const sy = Math.sin((Math.PI * (y + 0.5)) / H);
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const e = ss(0, edge, u) * ss(0, edge, 1 - u);
      const k = (y * W + x) * 4;
      img.data[k] = Math.round(255 * (0.5 + 0.5 * sy * e));
      img.data[k + 1] = 128;
      img.data[k + 2] = 128;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  void h;
  return c.toDataURL();
}

// the water lens for the page's text: the same soft spot the WebGL pass draws over the photos (a 520px gaussian, the
// pixels pulled in toward the pointer), stored as a displacement map: red and green carry the pull, grey is still
export const LENS_R = 520, LENS_EXT = 1.5;
function lensMap() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  const peak = 0.5 * Math.exp(-0.5); // the largest pull, at half the radius
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const u = (((x + 0.5) / S) * 2 - 1) * LENS_EXT, v = (((y + 0.5) / S) * 2 - 1) * LENS_EXT;
      const sp = Math.exp(-2 * (u * u + v * v));
      const k = (y * S + x) * 4;
      img.data[k] = Math.round(255 * (0.5 + (0.5 * u * sp) / peak));
      img.data[k + 1] = Math.round(255 * (0.5 + (0.5 * v * sp) / peak));
      img.data[k + 2] = 128;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

export default function HomePage() {
  const root = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState('');

  // the first screen stays fixed and the journey below (HomeJourney) scrolls up over it, so the page scrolls again:
  // it starts at the top on every visit
  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const el = root.current!;
    const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as unknown as T;
    const qa = <T extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll(s)) as unknown as T[];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const desk = window.matchMedia('(min-width: 768px)');
    // a phone opens without the loader and without WebGL: the page is drawn from the first paint and its entrance runs
    // in CSS (the phone rules in the styles below), so nothing waits for this script
    const phone = !desk.matches;
    if (!phone) el.classList.add('hm-desk');
    const killers: (() => void)[] = [];

    /* ---------- the strip ---------- */
    const strip = q('.hm-strip');
    const cards = qa('.hm-card');
    const frames = qa('.hm-card-frame');
    const media = qa('.hm-card-media');
    const caps = qa('.hm-card-cap');
    const n = cards.length;
    let W = 0, H = 0, col = 0, total = 0, off = 0;
    let pos = 0, target = 0, speed = 0, dir = 1, hovered = -1, held = false, dragging = false, thrown: gsap.core.Tween | null = null;
    let started = false, bow = 0, lastPos = 0, vel = 0;
    const lay: { x: number; h: number; v: number }[] = [];
    let drawGL: ((dt: number) => void) | null = null;
    const steps = () => (desk.matches ? STEPS : STEPS_MOBILE);

    function measure() {
      W = strip.clientWidth;
      H = strip.clientHeight;
      if (desk.matches) { col = Math.round(W / 3.45); off = 0; }
      else {
        const gut = 16, gap = 8;
        col = Math.round(((W - 2 * gut - 3 * gap) / 4) * 3 + 3 * gap);
        off = gut;
      }
      total = n * col;
      setMap(bowMap(W, H));
      layout();
    }
    function layout() {
      if (!total) return;
      const t = steps();
      const b = ((pos % total) + total) % total;
      for (let i = 0; i < n; i++) {
        let x = i * col - b;
        x = ((x % total) + total) % total;
        if (x > total - col) x -= total; // one column waiting off the left edge
        const d = x / col;
        // the photos stop short of the strip's foot, so the hover caption under even the tallest one shows
        const cap = desk.matches ? Math.min(70, H * 0.13) : 0;
        const h = (step(d, t) / 100) * (H - cap);
        const v = 0.2 * 0.15 * col * (1 - 2 * Math.min(Math.max((W - x) / (W + col), 0), 1));
        lay[i] = { x: x + off, h, v };
        cards[i].style.transform = `translate3d(${x + off}px,0,0)`;
        cards[i].style.width = `${col}px`;
        frames[i].style.height = `${h}px`;
        // the caption follows the frame's foot by a transform, so a frame changing height moves no layout
        if (caps[i]) caps[i].style.transform = `translate3d(0,${h}px,0)`;
        media[i].style.transform = `translate3d(${v}px,0,0)`;
        media[i].style.height = `${H}px`;
      }
    }

    // the bow: the strip bends sideways in the middle when it moves fast
    const disp = q<SVGFEDisplacementMapElement>('#hm-bow feDisplacementMap');
    let bowOn = false;
    function bend(dt: number) {
      const goal = Math.max(-1, Math.min(1, (Math.sign(vel) * Math.max(Math.abs(vel) - 260, 0)) / 900));
      const rate = Math.abs(goal) > Math.abs(bow) ? 0.3 : 0.08;
      bow += (goal - bow) * (1 - Math.pow(1 - rate, dt));
      const on = Math.abs(bow) > 0.004;
      if (drawGL) return; // WebGL draws the bow itself
      if (on !== bowOn) { bowOn = on; strip.style.filter = on ? 'url(#hm-bow)' : ''; }
      // a moving strip carries the far side of the bow behind it
      if (on && disp) disp.setAttribute('scale', String(-120 * bow));
    }

    // the frame loop, guarded: one bad frame must not stop GSAP's ticker (and with it every animation on the page)
    function tick(t: number, dms: number) {
      try { frame(t, dms); } catch (err) {
        (window as unknown as { __hmTickError?: unknown }).__hmTickError = err;
        console.error('[home] frame:', err);
      }
    }
    function frame(_t: number, dms: number) {
      const dt = Math.min(dms, 64) / (1000 / 60);
      const sec = Math.min(dms, 64) / 1000;
      if (started && !dragging && !thrown) {
        const goal = hovered >= 0 || held ? 0 : DRIFT * dir;
        speed += (goal - speed) * (1 - Math.pow(0.95, dt));
        target += speed * sec;
      }
      pos += (target - pos) * (1 - Math.pow(0.85, dt));
      if (sec > 0) vel = vel * 0.5 + ((pos - lastPos) / sec) * 0.5;
      lastPos = pos;
      bend(dt);
      layout();
      if (drawGL) {
        // a WebGL failure must never stop the page: drop back to the plain images
        try { drawGL(dt); } catch (err) {
          drawGL = null;
          el.classList.remove('gl-on');
          (window as unknown as { __hmGLError?: unknown }).__hmGLError = err;
          console.error('[home] WebGL off:', err);
        }
      }
    }

    // a phone: the observer's first call measures, after the first layout, so this start-up task forces none
    if (!phone) measure();
    const ro = new ResizeObserver(measure);
    ro.observe(strip);
    gsap.ticker.add(tick);
    killers.push(() => { ro.disconnect(); gsap.ticker.remove(tick); thrown?.kill(); });

    // wheel: either axis moves the strip and turns the drift that way
    let wsum = 0;
    const onWheel = (e: WheelEvent) => {
      if (document.body.classList.contains('hm-menu-open') || (e.target as Element).closest?.('.hm-film')) return;
      // up and down scroll the page (the journey below); a sideways swipe or shift + wheel moves the strip
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || window.scrollY > 2) return;
      e.preventDefault();
      const d = e.deltaX;
      const k = e.deltaMode === 1 ? 32 : 1;
      thrown?.kill(); thrown = null;
      target += d * k;
      // the drift turns to the way the visitor last moved it (the reference: only past 6px)
      wsum = Math.sign(d) === Math.sign(wsum) ? wsum + d * k : d * k;
      if (Math.abs(wsum) > 6) dir = Math.sign(wsum);
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    killers.push(() => window.removeEventListener('wheel', onWheel));

    // drag, with a throw on release
    let sx = 0, st = 0, moved = 0, lx = 0, lt = 0, v = 0;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true; moved = 0; thrown?.kill(); thrown = null;
      sx = lx = e.clientX; st = target; lt = performance.now(); v = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = e.clientX - sx;
      moved = Math.max(moved, Math.abs(dx));
      target = st - dx * (desk.matches ? 1.4 : 1.8);
      if (now > lt) v = 0.6 * v + 0.4 * (-(e.clientX - lx) / (now - lt)) * 1000; // px/s
      lx = e.clientX; lt = now;
      if (moved > 6) el.classList.add('is-dragging');
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('is-dragging');
      if (moved < 6) return;
      if (Math.abs(st - target) > 6) dir = Math.sign(target - st);
      const add = Math.max(-4 * col, Math.min(4 * col, 0.26 * v));
      const to = target + add;
      const o = { t: target };
      thrown = gsap.to(o, {
        t: to, duration: Math.min(1.8, Math.max(0.9, 0.9 + 0.0009 * Math.abs(add))), ease: 'expo.out',
        onUpdate: () => { target = o.t; },
        onComplete: () => { thrown = null; speed = 0; },
      });
    };
    // a drag is not a click on the photo under it
    const onClick = (e: MouseEvent) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } };
    strip.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    strip.addEventListener('click', onClick, true);
    const noDrag = (e: Event) => e.preventDefault();
    strip.addEventListener('dragstart', noDrag);
    killers.push(() => {
      strip.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      strip.removeEventListener('click', onClick, true);
      strip.removeEventListener('dragstart', noDrag);
    });

    // hover: zoom, the name and category unscramble in, and the "View project" tag follows the pointer
    const tag = q('.hm-tag');
    const fine = !phone && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    // the tag and the captions only on a screen with a pointer (on a phone both are hidden): GSAP reads styles to set
    // them up, which would force the whole page's styles at start-up
    const tx = fine ? gsap.quickTo(tag, 'x', { duration: 0.5, ease: 'power3' }) : () => {};
    const ty = fine ? gsap.quickTo(tag, 'y', { duration: 0.5, ease: 'power3' }) : () => {};
    // captions start below their masks (set here, so GSAP owns the transform)
    if (!phone) gsap.set(qa('.hm-card-cap [data-line]'), { yPercent: 110 });
    el.classList.add('hm-ready');
    killers.push(() => el.classList.remove('hm-ready'));
    cards.forEach((c, i) => {
      const lines = Array.from(c.querySelectorAll<Scr>('.hm-card-cap [data-line]'));
      const enter = () => {
        if (!fine || dragging) return;
        hovered = i;
        c.classList.add('is-on');
        gsap.killTweensOf(lines);
        gsap.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.34, stagger: 0.07, ease: 'expo.out' });
        lines.forEach((l, k) => scramble(l, l.dataset.text || '', 0.34, k * 0.07));
      };
      const leave = () => {
        if (hovered === i) hovered = -1;
        c.classList.remove('is-on');
        gsap.killTweensOf(lines);
        gsap.to(lines, { yPercent: 110, duration: 0.22, ease: 'power2.in' });
      };
      c.addEventListener('pointerenter', enter);
      c.addEventListener('pointerleave', leave);
      killers.push(() => { c.removeEventListener('pointerenter', enter); c.removeEventListener('pointerleave', leave); });
    });
    // the tag shows only while the pointer is on a photo itself (not the caption or the space under the strip), checked
    // on every move and, as the strip drifts under a still pointer, a few times a second
    let tagOn = false;
    let px = -1;
    let py = -1;
    const setTag = (on: boolean) => {
      if (on === tagOn) return;
      tagOn = on;
      gsap.killTweensOf(tag, 'opacity,visibility,scale');
      if (on) gsap.to(tag, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'power3.out' });
      else gsap.to(tag, { autoAlpha: 0, scale: 0.6, duration: 0.22, ease: 'power2.in' });
    };
    const overPhoto = (t: EventTarget | null) => !dragging && t instanceof Element && !!t.closest('.hm-card-frame');
    const follow = (e: PointerEvent) => {
      px = e.clientX; py = e.clientY;
      tx(px); ty(py);
      if (fine) setTag(overPhoto(e.target));
    };
    const recheck = () => { if (fine && px >= 0) setTag(overPhoto(document.elementFromPoint(px, py))); };
    const outOfPage = (e: PointerEvent) => { if (!e.relatedTarget) { px = -1; setTag(false); } };
    const tagTimer = window.setInterval(recheck, 200);
    window.addEventListener('pointermove', follow);
    document.addEventListener('pointerout', outOfPage);
    const offTag = () => setTag(false);
    window.addEventListener('blur', offTag);
    killers.push(() => { window.removeEventListener('blur', offTag); window.removeEventListener('pointermove', follow); document.removeEventListener('pointerout', outOfPage); clearInterval(tagTimer); });
    // a finger on the strip holds the drift
    const hold = () => { held = true; };
    const release = () => { held = false; };
    strip.addEventListener('pointerdown', hold);
    window.addEventListener('pointerup', release);
    killers.push(() => { strip.removeEventListener('pointerdown', hold); window.removeEventListener('pointerup', release); });

    /* ---------- the wordmark: fitted to its six columns ---------- */
    const mark = q('.hm-mark');
    const markText = q('.hm-mark-text');
    const sub = q('.hm-mark-sub');
    const fit = () => {
      markText.style.fontSize = '100px';
      const w = markText.scrollWidth;
      if (!w) return;
      const fs = (100 * mark.clientWidth) / w;
      markText.style.fontSize = `${fs}px`;
      // INTERIORS under it: the serif, spaced out to the wordmark's width
      sub.style.fontSize = `${Math.max(14, fs * 0.4)}px`;
      sub.style.letterSpacing = '0px';
      const n = (sub.textContent || '').length;
      const nat = sub.scrollWidth;
      const goal = mark.clientWidth - fs * 0.04;
      if (n > 1 && nat) sub.style.letterSpacing = `${Math.max(0, (goal - nat) / (n - 1))}px`;
    };
    // a phone's CSS already fits it; the observer's first call checks it after the first layout
    if (!phone) fit();
    const ro2 = new ResizeObserver(fit);
    ro2.observe(mark);
    document.fonts?.ready.then(fit);
    killers.push(() => ro2.disconnect());

    // letters lean away from the pointer as it passes over the wordmark
    const letters = fine ? qa('.hm-mark-l') : [];
    const pushers = letters.map((l) => gsap.quickTo(l, 'y', { duration: 0.6, ease: 'power3' }));
    const onMark = (e: PointerEvent) => {
      letters.forEach((l, i) => {
        const r = l.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const near = Math.max(0, 1 - Math.abs(dx) / 1.6);
        pushers[i](-near * near * r.height * 0.12);
      });
    };
    const offMark = () => pushers.forEach((p) => p(0));
    mark.addEventListener('pointermove', onMark);
    mark.addEventListener('pointerleave', offMark);
    killers.push(() => { mark.removeEventListener('pointermove', onMark); mark.removeEventListener('pointerleave', offMark); });

    /* ---------- WebGL: the photos and the wordmark through the water lens (as on the reference site) ---------- */
    const canvas = q<HTMLCanvasElement>('.hm-gl');
    const rgb: [number, number, number] = [0xed / 255, 0xee / 255, 0xe5 / 255];
    const glr = reduce || phone ? null : createStripGL(canvas, rgb);
    // the click ring (the reference's surface pulse): 0.9s, opens out, a project opens 0.55s in
    let pulse: { x: number; y: number; at: number } | null = null;
    if (glr) {
      el.classList.add('gl-on');
      const imgs = qa<HTMLImageElement>('.hm-card img');
      const gltexts = qa('[data-gl-text]');
      let VW = 0, VH = 0;
      const size = () => {
        VW = el.clientWidth; VH = el.clientHeight;
        glr.resize(VW, VH, Math.min(window.devicePixelRatio || 1, 2));
      };
      size();
      const ro3 = new ResizeObserver(size);
      ro3.observe(el);
      killers.push(() => { ro3.disconnect(); glr.destroy(); el.classList.remove('gl-on'); });

      // each word drawn once into a canvas at its size (redrawn when the size changes)
      const keyOf = (t: HTMLElement) => {
        const cs = getComputedStyle(t);
        return [t.textContent, cs.fontWeight, cs.fontSize, cs.fontFamily, cs.letterSpacing, cs.lineHeight, Math.min(window.devicePixelRatio || 1, 2)].join('|');
      };
      const PAD = 0.3; // room either side for glyphs that overhang their box
      const paint = (t: HTMLElement, key: string) => {
        const cs = getComputedStyle(t);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = t.offsetWidth, h = t.offsetHeight;
        const fsz = parseFloat(cs.fontSize);
        const px = fsz * PAD;
        const c = document.createElement('canvas');
        c.width = Math.ceil((w + 2 * px) * dpr); c.height = Math.ceil((h + 2 * px) * dpr);
        const g = c.getContext('2d')!;
        g.scale(dpr, dpr);
        g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        try { (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; } catch { /* older browsers */ }
        g.fillStyle = INK;
        g.textBaseline = 'alphabetic';
        const txt = t.textContent || '';
        const m = g.measureText(txt);
        const A = m.fontBoundingBoxAscent ?? fsz * 0.9, D = m.fontBoundingBoxDescent ?? fsz * 0.25;
        const L = cs.lineHeight === 'normal' ? A + D : parseFloat(cs.lineHeight);
        g.fillText(txt, px, px + (L - (A + D)) / 2 + A);
        glr.uploadText(key, c);
      };
      const keys = new Map<HTMLElement, string>();
      // each photo is decoded off the main thread first, then handed to WebGL one a frame, so no frame does all of them
      const asked = new Set<number>(), decoded = new Set<number>();
      const prepare = (i: number) => {
        const im = imgs[i];
        if (asked.has(i) || !im.complete || !im.naturalWidth) return;
        asked.add(i);
        const ok = () => { decoded.add(i); };
        if (im.decode) im.decode().then(ok, ok); else ok();
      };

      // the same lens over the page's own text (welcome copy, captions, button, footer): an SVG displacement that
      // follows the pointer, switched on only while the lens is showing, so the text stays crisp the rest of the time
      const lf = q<SVGFilterElement>('#hm-lens');
      const lImg = lf.querySelector('feImage')!;
      const lDisp = lf.querySelector('feDisplacementMap')!;
      lImg.setAttribute('href', lensMap());
      const ext = LENS_R * LENS_EXT;
      lImg.setAttribute('width', String(2 * ext));
      lImg.setAttribute('height', String(2 * ext));
      const pageEl = q('.hm-page');
      let lensOn = false;
      const lensDOM = (s: number) => {
        const on = s > 0.0015;
        if (on !== lensOn) { lensOn = on; pageEl.style.filter = on ? 'url(#hm-lens)' : ''; }
        if (!on) return;
        const r = pageEl.getBoundingClientRect();
        lImg.setAttribute('x', String(mx - r.left - ext));
        lImg.setAttribute('y', String(my - r.top - ext));
        // a map value of 1 pulls by half the scale; the strongest pull of the WebGL lens is s * .303R
        lDisp.setAttribute('scale', String(-2 * s * 0.5 * Math.exp(-0.5) * LENS_R));
      };
      killers.push(() => { pageEl.style.filter = ''; });

      // pointer speed drives the lens (the reference: strength .14 at full speed, a 520px soft spot)
      let mx = -9999, my = -9999, lmx = 0, lmy = 0, seen = false, pspeed = 0, lens = 0;
      const onPointer = (e: PointerEvent) => { mx = e.clientX; my = e.clientY; if (!seen) { seen = true; lmx = mx; lmy = my; } };
      window.addEventListener('pointermove', onPointer);
      killers.push(() => window.removeEventListener('pointermove', onPointer));

      drawGL = (dt) => {
        const sec = dt / 60;
        const d = seen ? Math.hypot(mx - lmx, my - lmy) : 0;
        pspeed = sec > 0 && sec <= 0.1 ? 0.5 * pspeed + (d / sec) * 0.5 : 0;
        if (pspeed < 1) pspeed = 0;
        lmx = mx; lmy = my;
        const h = Math.pow(Math.min(pspeed / 2000, 1), 3);
        lens += (h - lens) * (1 - Math.pow(0.9, dt));
        if (h === 0 && lens < 0.01) lens = 0;

        const sr = strip.getBoundingClientRect();
        const list: GLCard[] = [];
        let sent = false;
        for (let i = 0; i < n; i++) {
          const L = lay[i];
          if (!L) continue;
          const x = sr.left + L.x;
          if (x > VW || x + col < 0) continue;
          prepare(i);
          if (!sent && decoded.has(i) && glr.upload(i, imgs[i])) sent = true;
          const z = (cards[i] as HTMLElement & { _z?: number });
          z._z = (z._z ?? 1) + ((hovered === i ? 1.08 : 1) - (z._z ?? 1)) * (1 - Math.pow(0.92, dt));
          list.push({ tex: i, x, y: sr.top, w: col - GAP, h: L.h, mx: x - 0.15 * col + L.v, mw: 1.3 * col, mh: H, zoom: z._z });
        }
        const texts: GLText[] = [];
        for (const t of gltexts) {
          const key = keyOf(t);
          if (keys.get(t) !== key) { keys.set(t, key); if (!glr.hasText(key)) paint(t, key); }
          const b = t.getBoundingClientRect();
          const fsz = parseFloat(t.style.fontSize || getComputedStyle(t).fontSize) || 16;
          const px = fsz * PAD;
          const clipEl = t.parentElement!;
          const cr = clipEl.getBoundingClientRect();
          // the wordmark's masks are open at the sides and a little above (their clip-path), INTERIORS' is a plain box
          const open = clipEl.hasAttribute('data-gl-open');
          const clip: [number, number, number, number] = open ? [0, cr.top - cr.height * 0.1, VW, cr.height * 1.1] : [cr.left, cr.top, cr.width, cr.height];
          texts.push({ key, x: b.left - px, y: b.top - px, w: t.offsetWidth + 2 * px, h: t.offsetHeight + 2 * px, clip });
        }
        let pl: { x: number; y: number; radius: number; width: number; amplitude: number } | null = null;
        if (pulse) {
          const e = (performance.now() - pulse.at) / 1000;
          if (e > 0.9) pulse = null;
          else {
            const a = Math.min(e / 0.06, 1), o = 1 - Math.min(Math.max((e - 0.06) / 0.84, 0), 1);
            pl = { x: pulse.x, y: pulse.y, radius: 80 + 400 * (1 - Math.pow(1 - e / 0.9, 3)), width: 0.32, amplitude: 45 * a * o * o };
          }
        }
        glr.render({ cards: list, texts, pointer: [mx, my], radius: 520, strength: 0.14 * lens, curveX: 60 * bow, pulse: pl });
        lensDOM(0.14 * lens);
      };

      // a click on a photo: the ring runs out from the pointer, then the project opens
      let passing = false;
      const onOpen = (e: MouseEvent) => {
        const a = (e.target as Element).closest?.('.hm-card') as HTMLAnchorElement | null;
        if (!a || passing || moved > 6 || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        pulse = { x: e.clientX, y: e.clientY, at: performance.now() };
        hovered = -1;
        gsap.delayedCall(0.55, () => { passing = true; a.click(); passing = false; });
      };
      // on the window, ahead of the page curtain's own click handler (curtain.js), which would leave at once
      window.addEventListener('click', onOpen, true);
      killers.push(() => window.removeEventListener('click', onOpen, true));
    }

    // the photos past the first four start once the page has loaded, so they never share the first photo's bandwidth
    // (lazy in the markup; switched to eager here, as the strip's clipping would otherwise hold them until in view)
    const rest = () => qa<HTMLImageElement>('.hm-card img').forEach((im) => { if (im.loading === 'lazy') im.loading = 'eager'; });
    if (document.readyState === 'complete') rest(); else { window.addEventListener('load', rest, { once: true }); killers.push(() => window.removeEventListener('load', rest)); }

    /* ---------- the loader, then the page's entry ---------- */
    const loader = q('.hm-loader');
    const mask = q('.hm-mask');
    const lWord = q('.hm-l-word');
    const lSerif = q<Scr>('.hm-l-serif');
    const count = q('.hm-count');
    const page = q('.hm-page');
    const wipe = q('.hm-wipe');
    const markLetters = qa('.hm-mark-l, .hm-mark-sub');
    const extras = qa('[data-rise]');

    if (!phone) {
      gsap.set(markLetters, { yPercent: 130 });
      gsap.set(extras, { yPercent: 110 });
    }

    // the photos the first screen shows: the counter waits for them
    const first = qa<HTMLImageElement>('.hm-card img').slice(0, 4);
    let loaded = false;
    const allIn = Promise.all(first.map((img) => (img.complete ? Promise.resolve() : new Promise<void>((r) => { img.onload = img.onerror = () => r(); }))));
    allIn.then(() => { loaded = true; });

    const entry = () => {
      started = true;
      // the strip comes in fast and settles to its drift
      speed = reduce ? DRIFT : DRIFT + 6 * col;
      gsap.to(markLetters, { yPercent: 0, duration: 1.1, stagger: 0.04, ease: 'expo.out', delay: 0.25 });
      gsap.delayedCall(0.3, () => wipe.classList.add('is-in'));
      gsap.to(extras, { yPercent: 0, duration: 1, stagger: 0.05, ease: 'expo.out', delay: 0.55 });
    };

    // the serif word: a glitch now and then, a band of it slips sideways for a moment
    let glitchCall: gsap.core.Tween | null = null;
    const glitch = () => {
      lSerif.classList.add('is-glitch');
      gsap.delayedCall(0.18, () => lSerif.classList.remove('is-glitch'));
      glitchCall = gsap.delayedCall(2.4, glitch);
    };

    // arriving from another page under the title curtain (curtain.js): that curtain is the loader, so this page's own
    // intro is skipped and its entrance plays as the curtain lifts
    const tc = (window as unknown as { __mpTc?: { arrived: boolean; released: boolean } }).__mpTc;
    const underCurtain = document.documentElement.classList.contains('mp-tc-on') || !!tc?.arrived;
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const back = nav?.type === 'back_forward';
    if (phone) {
      el.classList.add('hm-shown');
      loader.style.display = 'none';
      wipe.classList.add('is-in');
      // under the title curtain the CSS entrance waits (paused) until the curtain lifts
      let went = false;
      const go = () => { if (went) return; went = true; el.classList.add('hm-go'); started = true; speed = DRIFT; };
      if (!underCurtain || reduce || tc?.released) go();
      else {
        window.addEventListener('mp:tc-release', go, { once: true });
        const fallback = window.setTimeout(go, 8000);
        killers.push(() => { window.removeEventListener('mp:tc-release', go); clearTimeout(fallback); });
      }
    } else if (underCurtain && !reduce) {
      el.classList.add('hm-shown');
      loader.style.display = 'none';
      let went = false;
      const go = () => { if (went) return; went = true; entry(); };
      // the curtain may already have lifted before this page mounted: then the entrance plays at once
      if (tc?.released) go();
      window.addEventListener('mp:tc-release', go, { once: true });
      const fallback = window.setTimeout(go, 8000);
      killers.push(() => { window.removeEventListener('mp:tc-release', go); clearTimeout(fallback); });
    } else if (back) {
      // Back (or Forward) to home: the visitor has just seen the intro, so the page is there at once and only its
      // entrance plays (the full loader each time read as the page loading again)
      el.classList.add('hm-shown');
      loader.style.display = 'none';
      entry();
    } else if (reduce) {
      el.classList.add('hm-shown');
      loader.style.display = 'none';
      gsap.set([markLetters, extras], { yPercent: 0 });
      wipe.classList.add('is-in');
      started = true;
      speed = DRIFT;
    } else {
      gsap.set(mask, { yPercent: 100, y: 40 });
      gsap.set([lWord, lSerif], { yPercent: 130, y: 0 });
      gsap.set(count, { yPercent: 0, y: 0 });
      gsap.set(page, { y: () => window.innerHeight * 0.25 });
      const c = { v: 0 };
      const show = () => { count.textContent = String(Math.round(c.v)).padStart(3, '0'); };
      // the assistant's orb waits until the loader has gone (it showed over the dark panel)
      const html = document.documentElement;
      html.classList.add('hm-loading');
      killers.push(() => html.classList.remove('hm-loading'));
      const tl = gsap.timeline();
      tl.to(mask, { yPercent: 0, y: 0, duration: 0.8, ease: 'expo.inOut' }, 0.1)
        // the page is drawn only once the panel covers the screen, so it is never seen before the loader
        .add(() => el.classList.add('hm-shown'), 0.9)
        .to(lWord, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, 0.45)
        .to(lSerif, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, 0.65)
        .add(() => scramble(lSerif, lSerif.dataset.text || '', 0.9), 0.65)
        .add(() => { glitchCall = gsap.delayedCall(0.45, glitch); }, 0.65)
        .set(count, { autoAlpha: 1 }, 0.6)
        .to(c, { v: 86 + Math.random() * 7, duration: 0.9, ease: 'none', onUpdate: show }, 0.6)
        .add(() => {
          tl.pause();
          const finish = () => {
            gsap.to(c, {
              v: 100, duration: 0.35, ease: 'power2.out', onUpdate: show,
              onComplete: () => { glitchCall?.kill(); lSerif.classList.remove('is-glitch'); tl.resume(); },
            });
          };
          if (loaded) finish();
          else { allIn.then(finish); gsap.delayedCall(6, () => { loaded = true; finish(); }); }
        })
        .to([lWord, lSerif, count], { yPercent: -130, duration: 0.6, ease: 'expo.inOut' })
        .to(mask, { yPercent: -100, y: -40, duration: 0.8, ease: 'expo.inOut' }, '-=0.5')
        .to(page, { y: 0, duration: 0.8, ease: 'expo.inOut' }, '<')
        .add(entry, '<0.35')
        .set(loader, { display: 'none' })
        .add(() => html.classList.remove('hm-loading'));
      killers.push(() => { tl.kill(); glitchCall?.kill(); });
    }

    return () => killers.forEach((k) => k());
  }, []);

  const TITLE = 'Welcome: glad you are here';
  return (
    <>
    <div ref={root} className="hm">
      <canvas className="hm-gl" aria-hidden="true" />

      <svg className="hm-defs" aria-hidden="true" width="0" height="0">
        <filter id="hm-bow" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          {map && <feImage href={map} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="m" />}
          <feDisplacementMap in="SourceGraphic" in2="m" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="hm-lens" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feFlood floodColor="rgb(128,128,128)" result="n" />
          <feImage x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="b" />
          <feComposite in="b" in2="n" operator="over" result="m" />
          <feDisplacementMap in="SourceGraphic" in2="m" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>

      <main className="hm-page">
        <h2 className="hm-sr">Selected projects</h2>
        <div className="hm-strip">
          {ITEMS.map((p, i) => (
            <a key={p.link} href={p.link} className="hm-card" aria-label={`${p.title}, ${p.category}`} draggable={false} style={{ ['--i' as string]: i }}>
              <span className="hm-card-frame">
                <span className="hm-card-media">
                  <img src={p.src} srcSet={`${p.small} 640w, ${p.src} 1100w`} sizes={SIZES} alt={p.alt} draggable={false} decoding="async" loading={i < 4 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : undefined} />
                </span>
              </span>
              <span className="hm-card-cap" aria-hidden="true">
                {/* the name on one line (it rises and unscrambles as one) */}
                <span className="hm-mask-line"><span className="hm-card-name" data-line="" data-text={p.title.toUpperCase()}>{p.title.toUpperCase()}</span></span>
                <span className="hm-mask-line"><span className="hm-card-cat" data-line="" data-text={p.category.toUpperCase()}>{p.category.toUpperCase()}</span></span>
              </span>
            </a>
          ))}
        </div>

        <section className="hm-bottom">
          <div className="hm-mark" aria-hidden="true">
            <span className="hm-mark-text">
              {[...'M PRIME'].map((ch, i) => (
                <span key={i} className="hm-mark-mask" data-gl-open="">
                  <span className="hm-mark-l" data-gl-text="" style={{ ['--k' as string]: i }}>{ch === ' ' ? ' ' : ch}</span>
                </span>
              ))}
            </span>
            <span className="hm-mark-sub-mask"><span className="hm-mark-sub" data-gl-text="">INTERIORS</span></span>
          </div>
          {/* the project pages' overview: small uppercase label, the paragraph at 2rem, uncovered by the same diagonal wipe */}
          <div className="hm-copy hm-wipe">
            <h1 className="hm-title"><span className="hm-sr">M Prime Interiors. </span>{TITLE}</h1>
            <p className="hm-desc">{DESC.join(' ')}</p>
            <span className="hm-mask-line hm-mask-btn hm-cta">
              <span data-rise="" style={{ ['--k' as string]: 0 }}>
                <SiteLink className="sb sb--dark hm-works" href="/projects/" data-curtain-title="Our Projects">
                  <span className="sb-fill" aria-hidden="true" />
                  <span className="sb-inner">
                    <span className="sb-content is-main"><span className="sb-text">View our works</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
                    <span className="sb-content is-clone"><span className="sb-text">View our works</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
                  </span>
                </SiteLink>
                <SiteLink className="sb sb--dark hm-360" href="/360/" aria-label="360 view" data-curtain-title="360 View">
                  <span className="sb-fill" aria-hidden="true" />
                  <span className="sb-inner">
                    <span className="sb-content is-main"><span className="sb-text">Walk through in 360</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
                    <span className="sb-content is-clone"><span className="sb-text">Walk through in 360</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
                  </span>
                </SiteLink>
              </span>
            </span>
          </div>
        </section>

        <footer className="hm-foot">
          <span className="hm-mask-line">
            <span data-rise="" className="hm-foot-row" style={{ ['--k' as string]: 1 }}>
              <span>© 2026 M Prime Interiors</span><i>|</i><span>Coimbatore, Madurai, Chennai</span><i>|</i>
              <a href="mailto:mprimearchitects@gmail.com">mprimearchitects@gmail.com</a>
            </span>
          </span>
          <span className="hm-mask-line">
            <span data-rise="" className="hm-foot-row" style={{ ['--k' as string]: 2 }}>
              <a href="https://www.instagram.com/mprime_interiors/" target="_blank" rel="noopener">Instagram</a><i>|</i><a href="https://www.youtube.com/@m-primearchitects" target="_blank" rel="noopener">YouTube</a>
            </span>
          </span>
        </footer>
      </main>

      <span className="hm-tag" aria-hidden="true">View project</span>

      <div className="hm-loader" aria-hidden="true">
        <div className="hm-mask" />
        <div className="hm-l-text">
          <span className="hm-l-mask"><span className="hm-l-word">M PRIME</span></span>
          <span className="hm-l-mask hm-l-mask-serif"><span className="hm-l-serif" data-text="INTERIORS">INTERIORS</span></span>
        </div>
        <span className="hm-l-mask hm-l-count"><span className="hm-count">000</span></span>
      </div>

      <style jsx global>{`
        @font-face { font-family: 'Hanken Grotesk'; font-weight: 500; font-style: normal; font-display: swap; src: url(/assets/fonts/mprime/geist-latin-500-normal.woff2) format('woff2'); }
        html.mp-home-lock, html.mp-home-lock body { overflow: hidden !important; overscroll-behavior: none !important; height: 100%; }
        .hm {
          --sans: 'Hanken Grotesk', system-ui, sans-serif; --serif: 'Cormorant Garamond', Georgia, serif;
          --gut: clamp(16px, 2.1vw, 30px); --gap: clamp(8px, 1.1vw, 16px);
          position: fixed; inset: 0; overflow: hidden; background: ${BG}; color: ${INK};
          font: 400 16px/1.3 var(--sans); -webkit-font-smoothing: antialiased; touch-action: pan-y;
        }
        .hm-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
        .hm-defs { position: absolute; width: 0; height: 0; }
        .hm-mask-line { display: block; overflow: hidden; }
        .hm-mask-line > span { display: block; will-change: transform; }


        /* before the loader has covered the screen (and before any script runs) the page is not drawn */
        .hm:not(.hm-shown) .hm-page, .hm:not(.hm-shown) .hm-gl, .hm:not(.hm-shown) .hm-tag { visibility: hidden; }
        .hm-gl { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; display: none; }
        .hm.gl-on .hm-gl { display: block; }
        .hm.gl-on .hm-card-frame { background: transparent; }
        .hm.gl-on .hm-card-media { visibility: hidden; }
        .hm.gl-on [data-gl-text] { color: transparent; }
        .hm-page { z-index: 1; position: absolute; inset: 0; display: flex; flex-direction: column; will-change: transform; }

        /* the strip */
        .hm { --strip: 60%; }
        .hm-strip { position: relative; flex: none; height: var(--strip); overflow: hidden; cursor: grab; user-select: none; -webkit-user-select: none; touch-action: pan-y; }
        .is-dragging .hm-strip { cursor: grabbing; }
        .hm-card { position: absolute; left: 0; top: 0; height: 100%; display: block; color: inherit; text-decoration: none; will-change: transform; -webkit-tap-highlight-color: transparent; }
        .hm-card-frame { position: relative; display: block; width: calc(100% - 1px); overflow: hidden; background: #dcddd3; }
        .hm-card-media { position: absolute; left: -15%; top: 0; width: 130%; display: block; will-change: transform; }
        .hm-card-media img { display: block; width: 100%; height: 100%; object-fit: cover; transform: scale(1); transition: transform 1.1s cubic-bezier(0.16, 1, 0.3, 1); pointer-events: none; }
        .hm-card.is-on .hm-card-media img { transform: scale(1.08); }
        .hm-card-cap { position: absolute; left: 0; right: 0; top: 0; display: block; padding: 10px 12px 0; pointer-events: none; }
        .hm-card-cap { visibility: hidden; }
        .hm-ready .hm-card-cap { visibility: visible; }
        .hm-card-name { font: 500 clamp(16px, 0.75vw + 9px, 24px)/0.9 var(--sans); letter-spacing: -0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-bottom: 0.08em; }
        .hm-card-cat { margin-top: 5px; font: 400 11px/1.2 var(--sans); letter-spacing: 0.04em; opacity: 0.7; }

        /* the bottom: wordmark on the left, the words on the right */
        .hm-bottom {
          position: relative; flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--gap);
          align-items: end; padding: 0 var(--gut) calc(var(--gut) + 24px + var(--gut) + 18px + clamp(20px, 4.5vh, 48px));
        }
        .hm-mark { grid-column: 1 / span 6; align-self: end; min-width: 0; }
        .hm-mark-text { display: inline-flex; transform-origin: 0 100%; white-space: nowrap; font: 500 100px/0.75 var(--sans); letter-spacing: 0.015em; text-transform: uppercase; }
        .hm-mark-mask { display: block; overflow: hidden; clip-path: inset(-10% -9999px 0 -9999px); padding-top: 0.06em; }
        .hm-mark-l { display: block; will-change: transform; }
        .hm-mark-sub-mask { display: block; overflow: hidden; margin-top: 0.35em; }
        .hm-mark-sub { display: inline-block; vertical-align: top; white-space: nowrap; font: 400 24px/1 var(--serif); text-transform: uppercase; will-change: transform; }
        .hm-copy { grid-column: 8 / span 4; align-self: end; display: flex; flex-direction: column; gap: 0.5rem; max-width: 30rem; }
        .hm-title { font: 500 0.8rem/1.2 var(--sans); text-transform: uppercase; }
        .hm-desc { font: 300 1.3rem/1.35 var(--sans); }
        /* the reveal from text-reveal.js (the project pages): a soft diagonal wipe from the top left, out of a light blur */
        .hm-wipe {
          -webkit-mask-image: linear-gradient(125deg, #000 0%, #000 42%, rgba(0, 0, 0, 0) 58%, rgba(0, 0, 0, 0) 100%); mask-image: linear-gradient(125deg, #000 0%, #000 42%, rgba(0, 0, 0, 0) 58%, rgba(0, 0, 0, 0) 100%);
          -webkit-mask-size: 320% 320%; mask-size: 320% 320%; -webkit-mask-position: 100% 100%; mask-position: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
          filter: blur(5px); opacity: 0.25;
        }
        .hm-wipe.is-in {
          -webkit-mask-position: 0% 0%; mask-position: 0% 0%; filter: blur(0); opacity: 1;
          transition: -webkit-mask-position 2.2s cubic-bezier(0.3, 0.7, 0.2, 1), mask-position 2.2s cubic-bezier(0.3, 0.7, 0.2, 1), filter 1.6s ease, opacity 1.2s ease;
        }
        .hm-cta { align-self: flex-start; margin-top: 1.1rem; }
        .hm-mask-btn { padding: 2px; margin: -2px; }

        /* the site's own button */
        :is(.hm, .mpj) .sb { --t: #fff; --ht: ${INK}; --hf: #fff; --bg: ${INK}; position: relative; display: inline-block; border-radius: 9999px; background: var(--bg); overflow: hidden; isolation: isolate; text-decoration: none; -webkit-mask-image: -webkit-radial-gradient(white, black); font-size: clamp(14px, 1vw, 38px); }
        :is(.hm, .mpj) .sb-fill { position: absolute; inset: 0; z-index: 0; background: var(--hf); border-radius: inherit; transform: translateY(120%); transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        :is(.hm, .mpj) .sb-inner { position: relative; z-index: 1; display: block; overflow: hidden; padding: calc(0.8em - 2px) 1.5em; margin: 2px 0 3px; }
        :is(.hm, .mpj) .sb-content { display: flex; align-items: center; gap: 0.55em; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        :is(.hm, .mpj) .sb-content.is-clone { position: absolute; inset: 0; justify-content: center; transform: translateY(-120%); }
        :is(.hm, .mpj) .sb-text { color: var(--t); font: 400 1.05em/0.9em var(--sans); white-space: nowrap; }
        :is(.hm, .mpj) .sb-icon { width: 0.57em; height: 0.67em; fill: var(--t); transition: transform 0.8s cubic-bezier(0.87, 0, 0.13, 1); }
        :is(.hm, .mpj) .is-clone .sb-text { color: var(--ht); }
        :is(.hm, .mpj) .is-clone .sb-icon { fill: var(--ht); transform: translateX(-1.8em); }
        :is(.hm, .mpj) .sb:hover .sb-fill { transform: translateY(0); }
        :is(.hm, .mpj) .sb:hover .is-main { transform: translateY(250%); }
        :is(.hm, .mpj) .sb:hover .is-main .sb-icon { transform: translateX(200%); }
        :is(.hm, .mpj) .sb:hover .is-clone { transform: translateY(0); }
        :is(.hm, .mpj) .sb:hover .is-clone .sb-icon { transform: translateX(0); }
        /* the 360 button: an outline, no fill; on hover the ink fill rises and the label turns cream */
        .hm .sb.hm-360 { --bg: transparent; --t: ${INK}; --hf: ${INK}; --ht: #edeee5; border: 1px solid ${INK}; }
        .hm-360 .sb-inner { padding: calc(0.95em - 3px) 1.5em; }
        /* View our works: the filled ink button beside the 360 outline, the same size; on hover the outline's cream rises */
        .hm-cta > span { display: flex; flex-wrap: wrap; gap: 0.6rem; }
        .hm .sb.hm-works { --hf: #edeee5; --ht: ${INK}; border: 1px solid ${INK}; }
        .hm-works .sb-inner { padding: calc(0.95em - 3px) 1.5em; }
        @keyframes hm-ping { 0% { transform: scale(0.4); opacity: 0.9; } 100% { transform: scale(1.6); opacity: 0; } }

        /* the footer bar */
        .hm-foot { position: absolute; left: var(--gut); right: calc(var(--gut) + 60px + 24px); bottom: var(--gut); display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; font: 400 12px/24px var(--sans); letter-spacing: 0.02em; text-transform: uppercase; }
        .hm-foot-row { display: flex !important; gap: 10px; white-space: nowrap; }
        .hm-foot i { font-style: normal; opacity: 0.5; }
        .hm-foot a { color: inherit; text-decoration: none; }
        .hm-foot a[href^='mailto'] { text-transform: none; }
        .hm-foot a:hover { text-decoration: underline; text-underline-offset: 3px; }

        /* the pointer's tag over the photos */
        .hm-tag { position: fixed; left: 0; top: 0; z-index: 60; padding: 8px 14px; border-radius: 999px; background: #f7f2e8; color: ${INK}; font: 400 13px/1 var(--sans); white-space: nowrap; pointer-events: none; translate: -50% -50%; opacity: 0; visibility: hidden; }

        /* the loader */
        .hm-loader { position: fixed; inset: 0; z-index: 90; overflow: hidden; pointer-events: auto; }
        html.hm-loading .mpc-launch, html.hm-loading .mpc-hello { opacity: 0 !important; pointer-events: none !important; }
        .hm-mask { position: absolute; top: -40px; bottom: -40px; left: -50%; right: -50%; background: ${INK}; border-radius: 50% / 299px; will-change: transform; transform: translateY(calc(100% + 40px)); }
        .hm-l-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; mix-blend-mode: difference; pointer-events: none; }
        .hm-l-mask { display: block; overflow: hidden; }
        .hm-l-mask > span { display: block; transform: translateY(130%); }
        .hm-l-word { font: 500 clamp(64px, 9.6vw, 180px)/0.8 var(--sans); letter-spacing: 0.015em; padding: 0.06em 0.04em 0; }
        .hm-l-mask-serif { margin-top: 0.4em; }
        .hm-l-serif { position: relative; font: 400 clamp(26px, 2.8vw, 52px)/1 var(--serif); letter-spacing: 0.02em; }
        .hm-l-serif.is-glitch { clip-path: polygon(0 0, 100% 0, 100% 42%, 0 42%, 0 58%, 100% 58%, 100% 100%, 0 100%); }
        .hm-l-serif.is-glitch::after { content: attr(data-text); position: absolute; left: 0; top: 0; clip-path: inset(42% 0 42% 0); transform: translateX(6px); }
        .hm-l-count { position: absolute; left: 50%; bottom: 28px; transform: translateX(-50%); color: #fff; mix-blend-mode: difference; }
        .hm-count { font: 400 12px/1.2 var(--sans); letter-spacing: 0.04em; visibility: hidden; font-variant-numeric: tabular-nums; }

        @media (max-width: 1100px) {
          .hm-mark { grid-column: 1 / span 5; }
          .hm-copy { grid-column: 7 / span 6; } /* one empty column between the wordmark and the text */
        }
        @media (max-height: 880px) and (min-width: 768px) { .hm { --strip: 54%; } }
        @media (max-height: 780px) and (min-width: 768px) { .hm { --strip: 48%; } }
        @media (max-width: 767px) {
          .hm { --strip: 50%; }
          /* the text below takes the height it needs and the strip gets the rest (never under a third of the screen),
             so on short phones the words never run up into the photos */
          .hm-strip { height: auto; flex: 1 1 0; min-height: 32%; max-height: var(--strip); }
          .hm-tag { display: none; }
          .hm-bottom { flex: none; display: flex; flex-direction: column; justify-content: flex-end; gap: 14px; padding-top: 16px; padding-bottom: calc(var(--gut) + 36px + var(--gut) + 14px + 18px); }
          .hm-mark { order: 2; width: 100%; }
          .hm-copy { order: 1; }
          .hm-desc { font-size: 1rem; }
          .hm-foot { font-size: 10px; line-height: 18px; flex-direction: column; align-items: flex-start; gap: 0; }
          .hm-foot .hm-mask-line:first-child .hm-foot-row > :nth-child(n+2) { display: none; }
          .hm-card-cap { display: none; }

          /* a phone: no loader, the page is drawn at once. Until the script measures, the strip and the wordmark take
             the same places it gives them (the strip's columns, the first photo one step shorter, the wordmark
             fitted to the width), so nothing moves when it takes over */
          .hm { --col: calc((100vw - 56px) * 0.75 + 24px); }
          .hm-loader { display: none; }
          .hm:not(.hm-desk) .hm-page { visibility: visible; }
          .hm-card { width: var(--col); transform: translate3d(calc(16px + var(--i) * var(--col)), 0, 0); }
          .hm-card-frame { height: 100%; }
          .hm-card-media { height: 100%; }
          .hm-card:first-child .hm-card-frame { height: 90%; }
          .hm-card:first-child .hm-card-media { height: 111.12%; }
          .hm-mark-text { font-size: calc((100vw - 32px) * 0.2294); }
          .hm-mark-sub { font-size: calc((100vw - 32px) * 0.10444); letter-spacing: calc((100vw - 32px) * 0.05646); }
        }
        /* the phone's entrance, in CSS so it starts with the first paint: the wordmark's letters rise one after
           another, the words uncover, the button and footer rise. Held while the title curtain is still down */
        @media (max-width: 767px) and (prefers-reduced-motion: no-preference) {
          .hm:not(.hm-desk) .hm-mark-l { animation: hm-up 1.1s cubic-bezier(0.16, 1, 0.3, 1) calc(0.15s + var(--k) * 0.04s) backwards; }
          .hm:not(.hm-desk) .hm-mark-sub { animation: hm-up 1.1s cubic-bezier(0.16, 1, 0.3, 1) 0.4s backwards; }
          .hm:not(.hm-desk) [data-rise] { animation: hm-rise 1s cubic-bezier(0.16, 1, 0.3, 1) calc(0.4s + var(--k) * 0.05s) backwards; }
          .hm:not(.hm-desk) .hm-wipe { animation: hm-wipe 1.8s cubic-bezier(0.3, 0.7, 0.2, 1) 0.15s both; }
          html.mp-tc-on .hm:not(.hm-go) :is(.hm-mark-l, .hm-mark-sub, [data-rise], .hm-wipe) { animation-play-state: paused; }
        }
        @media (max-width: 767px) and (prefers-reduced-motion: reduce) {
          .hm-wipe { -webkit-mask-position: 0% 0%; mask-position: 0% 0%; filter: none; opacity: 1; transition: none; }
        }
        @keyframes hm-up { from { transform: translateY(130%); } }
        @keyframes hm-rise { from { transform: translateY(110%); } }
        @keyframes hm-wipe {
          from { -webkit-mask-position: 100% 100%; mask-position: 100% 100%; filter: blur(5px); opacity: 0.25; }
          to { -webkit-mask-position: 0% 0%; mask-position: 0% 0%; filter: blur(0); opacity: 1; }
        }
        /* the menu box sits outside the page (above the journey), on the page's own margin */
        .hmm:not(.hmm--top) { --gut: clamp(16px, 2.1vw, 30px); }
      `}</style>
    </div>
    <HomeJourney />
    <HomeMenu />
    </>
  );
}
