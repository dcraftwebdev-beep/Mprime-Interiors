import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import SiteLink from '../standalone/SiteLink';

/**
 * The home page's first screen: one home, seen as a single scroll.
 *
 *   tower  the residence by the water at blue hour. A touch of scroll and the camera sets off towards the brightest
 *          apartment, and goes on into its window: the living room opens out of it behind a soft, warm edge.
 *   film   one continuous walk (241 frames): the living room, through the arch to the dining room and kitchen, down
 *          the corridor into the primary suite as the light turns to dusk. Scrubbed by the scroll.
 *   out    the camera pulls back out of the window to the tower, and the page goes on to From site to home.
 *
 * Every picture is in public/assets/film: tower-d / tower-m (stills), d/ and m/ (the frames, wide and phone),
 * th-* (the rail's thumbnails). The old residence hero is kept in components/home/HomeResidence.tsx.
 */
const INK = '#212121';
const BG = '#edeee5';
const PINK = '#efded9';
const DIR = '/assets/film/';
const N = 241;
const F_DINING = 120;
// where the brightest apartment is on the tower still (0..1 of the picture): wide still, and the phone crop
const FOCUS = { d: [0.642, 0.474], m: [0.475, 0.474] } as const;
const ZMAX = 9;

// the floors of the tower, measured on the full still (2688 x 1520): the slabs as lines across its front, lowest first,
// as the y of each slab at three points along it (x = SLAB_X). Floor i + 1 lies between line i and line i + 1.
const STILL = { w: 2688, h: 1520 };
const CROP = { d: [0, 2688], m: [1317, 860] } as const;   // the part of the still each picture shows
const SLAB_X = [1290, 1740, 2120];
const SLABS = [
  [1140, 1140, 1135], [1032, 1022, 1015], [918, 908, 900], [800, 790, 780], [680, 662, 655],
  [565, 548, 540], [455, 430, 420], [335, 310, 305], [215, 190, 180], [100, 70, 55],
];
const FLOORS = SLABS.length - 1;
const HOME_FLOOR = 4;   // the bright one the camera goes into when no floor was picked
// the homes on each floor (stand-in details until the studio's own building is in)
const floorInfo = (f: number) => (f % 3 === 0
  ? { res: 'Residence B', size: '2 BHK · 1,780 sq ft', note: 'Warm minimal interiors', beds: '2', baths: '2', sqft: '1,780' }
  : { res: 'Residence A', size: '3 BHK · 2,450 sq ft', note: 'Modern Indian interiors', beds: '3', baths: '2.5', sqft: '2,450' });

// the scroll, in screen heights
const SEG = { rest: 0.25, dive: 1.3, f1: 2.0, f2: 2.0, out: 1.1, end: 0.7 };
const T_DIVE = SEG.rest, T_F1 = T_DIVE + SEG.dive, T_F2 = T_F1 + SEG.f1, T_OUT = T_F2 + SEG.f2, T_END = T_OUT + SEG.out, TOTAL = T_END + SEG.end;

// the texts over the picture, and where on the scroll each stands
type Scene = { id: string; type: 'title' | 'center'; at: [number, number]; label?: string; title?: string; body?: string; text?: string };
const SCENES: Scene[] = [
  { id: 'living', type: 'title', at: [T_F1 + 0.1, T_F1 + 0.95], label: 'home', title: 'The living room', body: 'Travertine, walnut and soft plaster. A room planned around the afternoon light.' },
  { id: 'arch', type: 'center', at: [T_F1 + 1.15, T_F1 + 1.7], text: 'Through the arch.' },
  { id: 'dining', type: 'title', at: [T_F2 - 0.2, T_F2 + 0.75], label: 'home', title: 'Dining & kitchen', body: 'One long table, an island in stone and storage that disappears into the wall.' },
  { id: 'dusk', type: 'center', at: [T_F2 + 0.9, T_F2 + 1.35], text: 'And then the light changes.' },
  { id: 'suite', type: 'title', at: [T_F2 + 1.5, T_OUT + 0.15], label: 'home', title: 'The primary suite', body: 'Walnut, linen and a view held by floor to ceiling glass. Quiet by design.' },
  { id: 'finale', type: 'title', at: [T_END - 0.35, TOTAL + 1], label: 'M Prime Interiors', title: 'Every home begins<br>with how you live.', body: 'We draw homes in 3D, then build and furnish them end to end.' },
];
const CHAPTERS = [
  { name: 'The living room', meta: '01 · Living', thumb: 'th-living', from: T_F1, to: T_F1 + SEG.f1 * 0.92 },
  { name: 'Dining & kitchen', meta: '02 · Dining', thumb: 'th-dining', from: T_F1 + SEG.f1 * 0.92, to: T_F2 + SEG.f2 * 0.62 },
  { name: 'The primary suite', meta: '03 · Suite', thumb: 'th-bedroom', from: T_F2 + SEG.f2 * 0.62, to: T_OUT },
];
const RAIL: [number, number] = [T_F1 + 0.05, T_OUT + 0.3];

// the loader's second word settles letter by letter (only its own letters, so it reads as the word settling)
type Scr = HTMLElement & { _sc?: gsap.core.Tween };
function scramble(el: Scr, text: string, duration = 0.8) {
  el._sc?.kill();
  const o = { p: 0 };
  const pool = Array.from(new Set(text.toUpperCase().replace(/[^A-Z0-9]/g, ''))).join('');
  el._sc = gsap.to(o, {
    p: 1, duration, ease: 'none',
    onUpdate: () => {
      const done = Math.floor(o.p * text.length);
      let t = text.slice(0, done);
      for (let i = done; i < text.length; i++) t += /[A-Za-z0-9]/.test(text[i]) ? pool[(Math.random() * pool.length) | 0] : text[i];
      el.textContent = t;
    },
    onComplete: () => { el.textContent = text; },
  });
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const sstep = (a: number, b: number, v: number) => smooth(clamp((v - a) / (b - a)));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const jump = (y: number) => window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = rej; im.src = src; });

const SbIn = ({ t }: { t: string }) => (
  <>
    <span className="sb-fill" aria-hidden="true" />
    <span className="sb-inner">
      <span className="sb-content is-main"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
      <span className="sb-content is-clone"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
    </span>
  </>
);

export default function HomeFilm() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const wrap = el.parentElement as HTMLElement;
    const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector(s) as T;
    const qa = <T extends HTMLElement = HTMLElement>(s: string) => Array.from(el.querySelectorAll(s)) as T[];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const T = matchMedia('(max-width: 820px) and (orientation: portrait)').matches ? 'm' : 'd';
    const offs: (() => void)[] = [];
    let alive = true;

    /* ---------- pictures ---------- */
    let tower: HTMLImageElement | null = null;
    const frames: (HTMLImageElement | null)[] = new Array(N).fill(null);
    const loadFrame = (i: number) => loadImg(`${DIR}${T}/${String(i).padStart(3, '0')}.webp`).then((im) => { frames[i] = im; dirty = true; }).catch(() => {});
    // the first frames first, then the rest in order, a few at a time
    const queueRest = async (from: number) => {
      let next = from;
      const worker = async () => { while (alive && next < N) { const i = next++; if (!frames[i]) await loadFrame(i); } };
      await Promise.all([worker(), worker(), worker(), worker(), worker()]);
    };
    const frameAt = (i: number) => {   // the frame wanted, or the nearest one already loaded behind it (never a step back)
      for (let d = 0; d < 40; d++) { const f = frames[i - d]; if (f) return f; }
      for (let d = 1; d < 40; d++) { const f = frames[i + d]; if (f) return f; }
      return null;
    };

    /* ---------- the canvas ---------- */
    const cv = q<HTMLCanvasElement>('.hf-cv');
    const ctx = cv.getContext('2d')!;
    const off = document.createElement('canvas');   // the room, masked to the opening, before it is laid over the tower
    const octx = off.getContext('2d')!;
    let W = 1, H = 1, dpr = 1, dirty = true;
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = el.clientWidth; H = el.clientHeight;
      cv.width = off.width = Math.round(W * dpr); cv.height = off.height = Math.round(H * dpr);
      dirty = true;
      fitBig();
    };
    // the big wordmark spans the screen from gutter to gutter
    function fitBig() {
      const big = q('.hf-big');
      const gut = Math.min(30, Math.max(16, innerWidth * 0.021));
      big.style.fontSize = '100px';
      const w = big.scrollWidth;
      if (w) big.style.fontSize = (100 * (innerWidth - 2 * gut)) / w + 'px';
    }
    size();
    document.fonts?.ready.then(() => { if (alive) fitBig(); });
    window.addEventListener('resize', size);
    offs.push(() => window.removeEventListener('resize', size));

    // a picture covering the screen, enlarged z times about its point (fx, fy), that point brought from where it
    // sits towards the middle of the screen as the camera closes in (e: 0..1)
    const cover = (c: CanvasRenderingContext2D, im: HTMLImageElement | HTMLCanvasElement, z: number, fx: number, fy: number, e: number, px = 0, py = 0) => {
      const iw = im.width, ih = im.height, s = Math.max(W / iw, H / ih) * dpr;
      const x0 = (W * dpr - iw * s) / 2 + fx * iw * s, y0 = (H * dpr - ih * s) / 2 + fy * ih * s;   // where the point is at rest
      const sx = lerp(x0, (W * dpr) / 2, e) + px * dpr, sy = lerp(y0, (H * dpr) / 2, e) + py * dpr;
      const v = { ox: sx - fx * iw * s * z, oy: sy - fy * ih * s * z, dw: iw * s * z, dh: ih * s * z };
      c.drawImage(im, v.ox, v.oy, v.dw, v.dh);
      return v;
    };
    // the opening: a round, slightly ragged shape from the middle of the screen, radius r (share of the screen's diagonal)
    const SEEDS = Array.from({ length: 7 }, (_, k) => [Math.sin(k * 12.9898) * 43758.5453 % 1, 1 + k]);
    const blob = (c: CanvasRenderingContext2D, r: number) => {
      const cx = (W * dpr) / 2, cy = (H * dpr) / 2, R = r * Math.hypot(W, H) * dpr * 0.5;
      c.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        let w = 0; for (const [ph, k] of SEEDS) w += Math.sin(a * k + ph * 6.28) / k;
        const rr = R * (1 + 0.07 * w);
        if (i) c.lineTo(cx + Math.cos(a) * rr * 1.1, cy + Math.sin(a) * rr); else c.moveTo(cx + Math.cos(a) * rr * 1.1, cy + Math.sin(a) * rr);
      }
      c.closePath();
    };

    /* ---------- the floors ---------- */
    const [cx0, cw] = CROP[T as 'd' | 'm'];
    const lines = SLABS.map((ys) => ys.map((y, j) => [(SLAB_X[j] - cx0) / cw, y / STILL.h] as [number, number]));
    const vAt = (line: [number, number][], u: number) => {
      if (u <= line[0][0]) return line[0][1];
      for (let j = 1; j < line.length; j++) {
        const [ua, va] = line[j - 1], [ub, vb] = line[j];
        if (u <= ub) return va + ((vb - va) * (u - ua)) / (ub - ua);
      }
      return line[line.length - 1][1];
    };
    const band = (f: number, u: number): [number, number] => [vAt(lines[f], u), vAt(lines[f - 1], u)];   // top, bottom of floor f
    const floorAt = (u: number, v: number) => {
      if (u < lines[0][0][0] || u > lines[0][2][0]) return null;
      for (let f = 1; f <= FLOORS; f++) { const [b0, b1] = band(f, u); if (v >= b0 && v <= b1) return f; }
      return null;
    };
    const focusFor = (f: number) => { const [b0, b1] = band(f, FOCUS[T as 'd' | 'm'][0]); return (b0 + b1) / 2; };
    let view = { ox: 0, oy: 0, dw: 1, dh: 1 };   // where the tower was last drawn, in canvas pixels
    let sel = HOME_FLOOR, fyTo = focusFor(HOME_FLOOR), fyCur = fyTo, panel = false;
    let hover: number | null = null, hoverA = 0, selA = 0;
    let lit: [number, number][] = [];   // the floors the sweep lights this frame, and how much
    // a floor lit as a soft white glass band with a fine edge; the slab lines drawn as smooth curves
    const light = (c: CanvasRenderingContext2D, f: number, a: number) => {
      const P = ([u, v]: [number, number]) => [view.ox + u * view.dw, view.oy + v * view.dh];
      const curve = (line: [number, number][], first: boolean) => {
        const [a0, a1, a2] = line.map(P);
        if (first) c.moveTo(a0[0], a0[1]); else c.lineTo(a0[0], a0[1]);
        c.quadraticCurveTo(2 * a1[0] - (a0[0] + a2[0]) / 2, 2 * a1[1] - (a0[1] + a2[1]) / 2, a2[0], a2[1]);
      };
      c.beginPath();
      curve(lines[f - 1], true);
      curve(lines[f].slice().reverse() as [number, number][], false);
      c.closePath();
      c.fillStyle = `rgba(255, 255, 255, ${0.26 * a})`; c.fill();
      c.lineWidth = 1.5 * dpr; c.lineJoin = 'round'; c.strokeStyle = `rgba(255, 255, 255, ${0.9 * a})`; c.stroke();
    };

    /* ---------- the texts ---------- */
    const titles = q('.hf-titles'), bodies = q('.hf-bodies'), centers = q('.hf-centers');
    const sceneEls = SCENES.map((s) => {
      if (s.type === 'center') {
        const p = Object.assign(document.createElement('p'), { className: 'hf-center', textContent: s.text! });
        centers.append(p); return { s, a: p, b: null as HTMLElement | null };
      }
      const t = Object.assign(document.createElement('div'), { className: `hf-title${s.id === 'finale' ? ' is-finale' : ''}` });
      const label = s.label === 'home' ? `<span class="hf-res">Residence A</span> · Floor <span class="hf-fl">${HOME_FLOOR}</span>` : s.label;
      t.innerHTML = `<p class="hf-t-label">${label}</p><p class="hf-t-text">${s.title}</p>`;
      const b = Object.assign(document.createElement('p'), { className: 'hf-body', textContent: s.body! });
      titles.append(t); bodies.append(b);
      return { s, a: t as HTMLElement, b: b as HTMLElement };
    });
    offs.push(() => { titles.innerHTML = ''; bodies.innerHTML = ''; centers.innerHTML = ''; });
    const rail = qa<HTMLButtonElement>('.hf-rail button');
    const hint = q('.hf-hint'), hero = q('.hf-hero'), cta = q('.hf-cta');
    let lastUI = -1;
    const ui = (p: number) => {
      for (const { s, a, b } of sceneEls) {
        const on = p >= s.at[0] && p < s.at[1];
        a.classList.toggle('is-on', on); b?.classList.toggle('is-on', on);
      }
      el.classList.toggle('has-rail', p >= RAIL[0] && p < RAIL[1]);
      rail.forEach((b, i) => {
        const c = CHAPTERS[i];
        b.classList.toggle('is-current', p >= c.from && p < c.to);
        b.style.setProperty('--p', clamp((p - c.from) / (c.to - c.from)).toFixed(4));
      });
      const rest = p < T_DIVE + 0.2 && !panel;
      hero.classList.toggle('is-on', p < T_DIVE + 0.25 && !panel);
      hint.classList.toggle('is-on', rest);
      cta.classList.toggle('is-on', rest || p >= T_END - 0.1);
    };

    /* ---------- where the page is ---------- */
    let target = 0, cur = 0, glide: gsap.core.Tween | null = null;
    const read = () => clamp((window.scrollY - wrap.offsetTop) / (innerHeight || 1), 0, TOTAL);
    const goTo = (p: number) => {
      glide?.kill();
      const y = { v: window.scrollY };
      const to = wrap.offsetTop + p * innerHeight;
      if (reduce) return jump(to);
      glide = gsap.to(y, { v: to, duration: clamp(Math.abs(to - y.v) / innerHeight * 0.5, 0.8, 2.4), ease: 'power2.inOut', onUpdate: () => jump(y.v) });
    };
    const stopGlide = () => { glide?.kill(); glide = null; };
    ['wheel', 'touchstart', 'keydown'].forEach((n) => window.addEventListener(n, stopGlide, { passive: true }));
    offs.push(() => ['wheel', 'touchstart', 'keydown'].forEach((n) => window.removeEventListener(n, stopGlide)));
    rail.forEach((b, i) => b.addEventListener('click', () => goTo(CHAPTERS[i].from + 0.12)));
    q('.hf-mark').addEventListener('click', (e) => { if (window.scrollY > 0) { e.preventDefault(); goTo(0); } });

    /* ---------- the floors: hover one for its card, click it for its panel ---------- */
    const tag = q('.hf-tag'), pnl = q('.hf-panel');
    const setTag = (f: number) => {
      const i = floorInfo(f);
      q('.hf-g-f').textContent = String(f); q('.hf-g-r').textContent = i.res; q('.hf-g-d').textContent = i.size; q('.hf-g-s').textContent = i.note;
    };
    const setFloor = (f: number) => {
      sel = f; fyTo = focusFor(f);
      const i = floorInfo(f);
      qa('.hf-fl, .hf-p-f').forEach((x) => { x.textContent = String(f); });
      qa('.hf-res').forEach((x) => { x.textContent = i.res; });
      q('.hf-panel h2').textContent = i.res;
      const dd = qa('.hf-p-stats dd'); dd[0].textContent = i.beds; dd[1].textContent = i.baths; dd[2].textContent = i.sqft;
    };
    const place = (box: HTMLElement, x: number, y: number) => {
      const w = box.offsetWidth, h = box.offsetHeight;
      box.style.setProperty('--x', clamp(x + 18, 8, innerWidth - w - 8) + 'px');
      box.style.setProperty('--y', (y + 20 + h > innerHeight - 8 ? y - h - 12 : y + 20) + 'px');
    };
    const atRest = () => cur < 0.04 && !!tower && el.classList.contains('hf-in');
    const hit = (x: number, y: number) => {
      if (!atRest()) return null;
      return floorAt((x * dpr - view.ox) / view.dw, (y * dpr - view.oy) / view.dh);
    };
    const clearHover = () => { hover = null; tag.classList.remove('on'); cv.style.cursor = ''; };
    const openPanel = (f: number) => {
      setFloor(f); clearHover(); endSweep();
      panel = true; el.classList.add('has-panel'); pnl.removeAttribute('inert'); lastUI = -1;
    };
    const closePanel = () => {
      if (!panel) return;
      panel = false; el.classList.remove('has-panel'); pnl.setAttribute('inert', ''); lastUI = -1;
      nextSweep = performance.now() + 4000;
    };
    const onHover = (e: PointerEvent) => {
      if (e.target !== cv || panel) { if (hover != null) clearHover(); return; }
      const h = hit(e.clientX, e.clientY);
      hover = h;
      if (h != null && e.pointerType === 'mouse') { setTag(h); tag.classList.add('on'); tag.classList.remove('auto'); tag.style.opacity = ''; place(tag, e.clientX, e.clientY); }
      else tag.classList.remove('on');
      cv.style.cursor = h != null ? 'pointer' : '';
    };
    window.addEventListener('pointermove', onHover, { passive: true });
    offs.push(() => window.removeEventListener('pointermove', onHover));
    const onClick = (e: MouseEvent) => {
      const h = hit(e.clientX, e.clientY);
      if (h != null) openPanel(h); else closePanel();
    };
    cv.addEventListener('click', onClick);
    offs.push(() => cv.removeEventListener('click', onClick));
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closePanel(); };
    window.addEventListener('keydown', onKey);
    offs.push(() => window.removeEventListener('keydown', onKey));
    qa<HTMLButtonElement>('.hf-p-rooms button').forEach((b, i) => b.addEventListener('click', () => { closePanel(); goTo(CHAPTERS[i].from + 0.12); }));
    q('.hf-p-back').addEventListener('click', closePanel);

    // now and then a light runs down the floors (top to bottom) with its card beside it, to show they can be picked
    const SWEEP = 7200;
    let sweepT0 = 0, sweepF = -1, nextSweep = Infinity;
    const endSweep = () => { if (sweepT0) { sweepT0 = 0; tag.classList.remove('on', 'auto'); tag.style.opacity = ''; } lit = []; };
    const sweep = (now: number) => {
      if (!atRest() || panel) { endSweep(); if (nextSweep < now + 3000) nextSweep = now + 3000; return; }
      if (hover != null) { endSweep(); nextSweep = now + 6000; return; }
      if (!sweepT0 && now >= nextSweep) { sweepT0 = now; sweepF = -1; nextSweep = now + SWEEP + 4000; }
      if (!sweepT0) return;
      const p = (now - sweepT0) / SWEEP;
      if (p >= 1) { endSweep(); return; }
      const f = Math.round(FLOORS - p * (FLOORS - 1));
      const env = Math.min(1, p / 0.05, (1 - p) / 0.06);
      lit = [0, 1, 2].map((d) => [f + d, env * [1, 0.45, 0.18][d]] as [number, number]).filter(([g]) => g <= FLOORS);
      if (f !== sweepF) {
        sweepF = f; setTag(f);
        const u = lines[0][2][0], [b0, b1] = band(f, u);
        const xr = (view.ox + u * view.dw) / dpr, yc = (view.oy + ((b0 + b1) / 2) * view.dh) / dpr;
        tag.style.setProperty('--x', clamp(xr + 16, 8, innerWidth - tag.offsetWidth - 8) + 'px');
        tag.style.setProperty('--y', clamp(yc - tag.offsetHeight / 2, 8, innerHeight - tag.offsetHeight - 8) + 'px');
      }
      tag.classList.add('on', 'auto');
      tag.style.opacity = String(env);
    };

    // a little drift with the pointer while the tower is at rest
    const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
    const onMove = (e: PointerEvent) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; };
    if (fine && !reduce) { window.addEventListener('pointermove', onMove, { passive: true }); offs.push(() => window.removeEventListener('pointermove', onMove)); }

    /* ---------- a frame ---------- */
    let last = performance.now(), drawn = -1, running = false, raf = 0;
    const draw = (p: number) => {
      if (!tower) return;
      const fx = FOCUS[T as 'd' | 'm'][0], fy = fyCur;
      const c = ctx;
      c.globalCompositeOperation = 'source-over';
      c.filter = 'none';
      c.fillStyle = INK; c.fillRect(0, 0, W * dpr, H * dpr);
      // how far the camera has gone into the tower (0 at rest, 1 inside the window), and how much of the room is open
      let dive = 0, open = 0, fi = 0;
      if (p < T_F1) { const u = clamp((p - T_DIVE) / SEG.dive); dive = u; open = sstep(0.5, 0.98, u); fi = 0; }
      else if (p < T_OUT) { open = 1; fi = p < T_F2 ? lerp(0, F_DINING, (p - T_F1) / SEG.f1) : lerp(F_DINING, N - 1, (p - T_F2) / SEG.f2); }
      else { const u = clamp((p - T_OUT) / SEG.out); dive = 1 - u; open = 1 - sstep(0.02, 0.5, u); fi = N - 1; }
      const drift = Math.pow(1 - dive, 3);
      const px = ptr.sx * 18 * drift, py = ptr.sy * 10 * drift;
      if (open < 1) {
        const z = Math.exp(Math.log(ZMAX) * inOut(dive));
        view = cover(c, tower, z * 1.02, fx, fy, smooth(dive), px, py);
        // the floors, while the tower is at rest
        const fl = 1 - clamp(dive / 0.05);
        if (fl > 0) {
          if (selA > 0.01) light(c, sel, selA * 0.8 * fl);
          if (hover != null && hover !== sel && hoverA > 0.01) light(c, hover, hoverA * fl);
          else if (hover === sel && !panel && hoverA > 0.01) light(c, hover, hoverA * fl);
          for (const [f, a] of lit) light(c, f, a * fl);
        }
        // the warm light of the window grows as the camera comes near
        if (dive > 0.3) { c.fillStyle = `rgba(255, 214, 160, ${0.18 * sstep(0.3, 0.9, dive) * (1 - open)})`; c.fillRect(0, 0, W * dpr, H * dpr); }
      }
      if (open > 0) {
        const im = frameAt(Math.round(fi));
        if (im) {
          const o = octx;
          o.globalCompositeOperation = 'source-over'; o.filter = 'none';
          o.clearRect(0, 0, off.width, off.height);
          cover(o, im, lerp(1.35, 1, smooth(open)), 0.5, 0.5, 0);   // the room settles as it opens
          if (open < 1) {
            o.globalCompositeOperation = 'destination-in';
            if (!reduce) o.filter = `blur(${Math.round(14 * dpr)}px)`;
            blob(o, lerp(0.02, 1.25, open)); o.fillStyle = '#000'; o.fill();
            o.filter = 'none';
          }
          c.drawImage(off, 0, 0);
          if (open > 0.02 && open < 0.98 && !reduce) {   // a thin warm line of lamplight along the edge of the opening
            c.globalCompositeOperation = 'lighter';
            c.filter = `blur(${Math.round(6 * dpr)}px)`;
            blob(c, lerp(0.02, 1.25, open));
            c.lineWidth = 5 * dpr; c.strokeStyle = `rgba(255, 190, 120, ${0.55 * Math.sin(Math.PI * open)})`; c.stroke();
            c.filter = 'none'; c.globalCompositeOperation = 'source-over';
          }
        }
      }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      target = read();
      if (reduce) cur = target;
      else {
        // the picture follows the scroll with a little weight, and inside the rooms no faster than a walk
        const was = cur, inFilm = cur > T_F1 - 0.2 && cur < T_OUT + 0.2;
        cur += (target - cur) * (1 - Math.exp(-dt * (inFilm ? 3.2 : 5)));
        const most = glide || Math.abs(target - cur) > 2.5 ? Infinity : inFilm ? 1.5 : Infinity;
        if (Math.abs(cur - was) > most * dt) cur = was + Math.sign(cur - was) * most * dt;
        if (Math.abs(target - cur) < 0.0005) cur = target;
      }
      ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 3)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 3));
      if (panel && target > 0.04) closePanel();   // scrolling on goes into the floor that was picked
      sweep(now);
      hoverA += ((hover != null ? 1 : 0) - hoverA) * (1 - Math.exp(-dt * 16));
      selA += ((panel ? 1 : 0) - selA) * (1 - Math.exp(-dt * 8));
      fyCur += (fyTo - fyCur) * (1 - Math.exp(-dt * 4));
      if (Math.abs(fyTo - fyCur) < 0.0002) fyCur = fyTo;
      const moving = Math.abs(ptr.x - ptr.sx) + Math.abs(ptr.y - ptr.sy) > 0.001 && cur < T_DIVE + 0.5;
      if (cur !== drawn || dirty || moving || cur < 0.05 || fyCur !== fyTo) { draw(cur); drawn = cur; dirty = false; }
      if (cur !== lastUI) { ui(cur); lastUI = cur; }
    };
    const start = () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
    offs.push(() => cancelAnimationFrame(raf));

    /* ---------- start: the loader, as on every page of the site, while the tower and the first rooms come in ---------- */
    const tc = (window as unknown as { __mpTc?: { arrived: boolean } }).__mpTc;
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const quick = reduce || nav?.type === 'back_forward';
    const fromCurtain = !quick && (!!tc?.arrived || document.documentElement.classList.contains('mp-tc-on'));
    const loader = q('.hf-ld'), count = q('.hf-ld-n');
    const html = document.documentElement;
    const lockScroll = (on: boolean) => { html.style.overflow = on ? 'hidden' : ''; };
    offs.push(() => lockScroll(false));
    const FIRST = 24;
    const firstIn = Promise.all([
      loadImg(`${DIR}tower-${T}.webp`).then((im) => { tower = im; dirty = true; }),
      ...Array.from({ length: FIRST }, (_, i) => loadFrame(i)),
    ]);

    (async () => {
      if (quick) {
        await firstIn.catch(() => {});
        if (!alive) return;
        loader.classList.add('gone');
        el.classList.add('hf-in');
        nextSweep = performance.now() + 1800;
        start(); queueRest(FIRST);
        return;
      }
      lockScroll(true); jump(0);
      const mask = q('.hf-l-arch'), lWord = q('.hf-l-word'), lSub = q<Scr>('.hf-l-sub');
      html.classList.add('hm-loading');
      offs.push(() => html.classList.remove('hm-loading'));
      gsap.set(mask, { yPercent: 100, y: 40 });
      gsap.set([lWord, lSub], { yPercent: 130, y: 0 });
      gsap.set(count, { yPercent: 0, y: 0 });
      const stage = q('.hf-stage');
      const c = { v: 0 };
      let o = 0;
      if (fromCurtain) {
        const tcEl = document.getElementById('mp-tc');
        c.v = Math.min(80, Number(tcEl?.querySelector('.tc-ci')?.textContent) || 60);
        gsap.set(mask, { yPercent: 0, y: 0 });
        loader.classList.add('covered');
        tcEl?.remove();
        html.classList.remove('mp-tc-on', 'mp-tc-arr');
        const w = window as unknown as { __mpTc?: { released: boolean } };
        if (w.__mpTc) w.__mpTc.released = true;
        o = -0.45;
      }
      const show = () => { count.textContent = String(Math.round(c.v)).padStart(3, '0'); };
      let glitchCall: gsap.core.Tween | null = null;
      const glitch = () => {
        lSub.classList.add('is-glitch');
        gsap.delayedCall(0.18, () => lSub.classList.remove('is-glitch'));
        glitchCall = gsap.delayedCall(2.4, glitch);
      };
      const ready = Promise.race([firstIn.catch(() => {}), new Promise((r) => setTimeout(r, 12000))]);
      await new Promise<void>((lifted) => {
        const tl = gsap.timeline();
        offs.push(() => { tl.kill(); glitchCall?.kill(); });
        if (!fromCurtain) tl.to(mask, { yPercent: 0, y: 0, duration: 0.8, ease: 'expo.inOut' }, 0.1);
        tl.add(() => { loader.classList.add('covered'); gsap.set(stage, { y: innerHeight * 0.25 }); }, Math.max(0, 0.9 + o))
          .to(lWord, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, 0.45 + o)
          .to(lSub, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, 0.65 + o)
          .add(() => scramble(lSub, lSub.dataset.text || '', 1.1), 0.65 + o)
          .add(() => { glitchCall = gsap.delayedCall(0.45, glitch); }, 0.65 + o)
          .set(count, { autoAlpha: 1 }, Math.max(0, 0.6 + o))
          .add(show, Math.max(0, 0.6 + o))
          .to(c, { v: 86 + Math.random() * 7, duration: 1.2, ease: 'none', onUpdate: show }, Math.max(0, 0.6 + o))
          .add(() => {
            tl.pause();
            ready.then(() => {
              if (!alive) return;
              start();   // the tower is drawn under the loader before it lifts
              gsap.to(c, { v: 100, duration: 0.35, ease: 'power2.out', onUpdate: show, onComplete: () => { glitchCall?.kill(); lSub.classList.remove('is-glitch'); tl.resume(); } });
            });
          })
          .to([lWord, lSub, count], { yPercent: -130, duration: 0.6, ease: 'expo.inOut' })
          .add(() => lifted())
          .to(mask, { yPercent: -100, y: -40, duration: 0.8, ease: 'expo.inOut' }, '-=0.5')
          .to(stage, { y: 0, duration: 0.8, ease: 'expo.inOut', clearProps: 'transform' }, '<')
          .set(loader, { display: 'none' })
          .add(() => html.classList.remove('hm-loading'));
      });
      if (!alive) return;
      lockScroll(false);
      el.classList.add('hf-in');
      nextSweep = performance.now() + 1800;
      queueRest(FIRST);
    })();

    return () => { alive = false; glide?.kill(); offs.forEach((f) => f()); };
  }, []);

  return (
    <div className="hf-wrap" style={{ height: `${(TOTAL + 1) * 100}vh` }}>
      <div ref={root} className="hf">
        <div className="hf-stage" aria-hidden="true">
          <canvas className="hf-cv" />
          <div className="hf-fade hf-fade-t" />
          <div className="hf-fade hf-fade-b" />
        </div>

        <h1 className="hf-sr">M Prime Interiors. Scroll from the tower into one of our homes: the living room, the dining room and kitchen, and the primary suite.</h1>

        <header className="hf-bar">
          <SiteLink href="/" className="hf-mark" aria-label="M Prime Interiors, home"><b>M PRIME</b><span>INTERIORS</span></SiteLink>
        </header>

        {/* at rest on the tower */}
        <div className="hf-hero" aria-hidden="true">
          <p className="hf-kick"><span>Welcome to</span></p>
          <p className="hf-big">{'M PRIME'.split('').map((ch, i) => <span key={i} style={{ '--i': i } as React.CSSProperties}>{ch === ' ' ? ' ' : ch}</span>)}</p>
          <p className="hf-sub"><span>Interiors</span></p>
        </div>
        <p className="hf-intro" aria-hidden="true">Architecture, construction and interiors. One home, its whole story in a single scroll.</p>

        {/* the scene texts are put here from SCENES */}
        <div className="hf-titles" aria-hidden="true" />
        <div className="hf-bodies" aria-hidden="true" />
        <div className="hf-centers" aria-hidden="true" />

        {/* the rooms, bottom left */}
        <nav className="hf-rail" aria-label="Rooms">
          {CHAPTERS.map((c) => (
            <button key={c.thumb} type="button">
              <span className="hf-r-line"><i /></span>
              <span className="hf-r-row">
                <img src={`${DIR}${c.thumb}.webp`} alt="" />
                <span className="hf-r-text"><small>{c.meta}</small><b>{c.name}</b></span>
              </span>
            </button>
          ))}
        </nav>

        <p className="hf-hint" aria-hidden="true"><span className="hf-h-fine">Hover a floor or scroll</span><span className="hf-h-touch">Tap a floor or scroll</span></p>

        {/* the floor card that follows the pointer over the tower */}
        <div className="hf-tag" aria-hidden="true">
          <div className="hf-tag-n"><small>Floor</small><b className="hf-g-f">4</b></div>
          <div className="hf-tag-t"><b className="hf-g-r">Residence A</b><span className="hf-g-d">3 BHK · 2,450 sq ft</span><em><i /><span className="hf-g-s">Interiors by M Prime</span></em></div>
        </div>

        {/* a floor, picked */}
        <aside className="hf-panel" aria-label="Residence" inert>
          <div className="hf-p-head">
            <p className="hf-p-no"><small>Floor</small><b className="hf-p-f">{HOME_FLOOR}</b></p>
            <div>
              <h2>Residence A</h2>
              <small className="hf-p-k">Interiors by M Prime</small>
            </div>
          </div>
          <dl className="hf-p-stats"><div><dd>3</dd><dt>Beds</dt></div><div><dd>2.5</dd><dt>Baths</dt></div><div><dd>2,450</dd><dt>Sq ft</dt></div></dl>
          <p className="hf-p-copy">An open living room and kitchen, a quiet primary suite and storage planned around how the family lives.</p>
          <p className="hf-p-lbl">Step into a room</p>
          <ul className="hf-p-rooms">
            {CHAPTERS.map((c, i) => (
              <li key={c.thumb}><button type="button"><i>{String(i + 1).padStart(2, '0')}</i><span>{c.name}</span><em><svg className="hf-ar" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></em></button></li>
            ))}
          </ul>
          <div className="hf-p-foot">
            <SiteLink className="sb hf-sb-main" href="/contact/" data-curtain-title="Contact"><SbIn t="Plan a home like this" /></SiteLink>
            <button className="sb hf-sb-line hf-p-back" type="button"><SbIn t="Back to the building" /></button>
          </div>
        </aside>

        <div className="hf-cta">
          <SiteLink className="sb hf-works" href="/projects/" data-curtain-title="Our Projects"><SbIn t="View our works" /></SiteLink>
          <SiteLink className="sb hf-360" href="/360/" aria-label="360 view" data-curtain-title="360 View"><SbIn t="Walk through in 360" /></SiteLink>
        </div>

        <div className="hf-ld" aria-hidden="true">
          <div className="hf-l-arch" />
          <div className="hf-l-text">
            <span className="hf-l-mask"><span className="hf-l-word">M PRIME</span></span>
            <span className="hf-l-mask hf-l-mask-sub"><span className="hf-l-sub" data-text="INTERIORS">INTERIORS</span></span>
          </div>
          <span className="hf-l-mask hf-l-count"><span className="hf-ld-n">000</span></span>
        </div>

        <style jsx global>{`
          .hf {
            --sans: 'Hanken Grotesk', system-ui, sans-serif;
            --gut: clamp(16px, 2.1vw, 30px); --out: cubic-bezier(0.22, 1, 0.36, 1); --fade: 0.6s;
            position: sticky; top: 0; height: 100vh; height: 100dvh; z-index: 1; overflow: hidden; background: ${INK}; color: #fff;
            font: 400 16px/1.3 var(--sans); -webkit-font-smoothing: antialiased;
          }
          .hf-wrap { position: relative; z-index: 1; background: ${INK}; }
          .hf-wrap ~ .mpj { margin-top: 0; }
          .hf button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; padding: 0; text-align: left; }
          .hf a { color: inherit; text-decoration: none; }
          .hf-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
          .hf-stage { position: absolute; inset: 0; overflow: hidden; }
          .hf-cv { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
          .hf-fade { position: absolute; left: 0; right: 0; pointer-events: none; }
          .hf-fade-t { top: 0; height: 140px; background: linear-gradient(180deg, rgba(33, 33, 33, 0.55), rgba(33, 33, 33, 0)); }
          .hf-fade-b { bottom: 0; height: 42vh; background: linear-gradient(0deg, rgba(33, 33, 33, 0.72), rgba(33, 33, 33, 0)); }

          .hf-bar { position: absolute; inset: 0 0 auto; z-index: 10; display: flex; align-items: center; padding: calc(18px + env(safe-area-inset-top)) var(--gut) 18px; pointer-events: none; transition: opacity 0.9s ease, transform 0.9s var(--out); }
          .hf:not(.hf-in) .hf-bar { opacity: 0; transform: translateY(-8px); }
          .hf-mark { display: flex; align-items: baseline; gap: 10px; pointer-events: auto; }
          .hf-mark b { font: 500 18px/1 var(--sans); letter-spacing: 0.04em; }
          .hf-mark span { font: 400 12px/1 var(--sans); letter-spacing: 0.32em; }

          /* at rest: "Welcome to", the wordmark and INTERIORS, bottom left; a line on the right */
          .hf-hero { position: absolute; z-index: 8; left: var(--gut); bottom: calc(var(--gut) + 62px + env(safe-area-inset-bottom)); pointer-events: none; }
          .hf-kick { margin: 0 0 0.3em 0.04em; padding-top: 0.04em; overflow: hidden; white-space: nowrap; font: 500 clamp(20px, 2.1vw, 38px)/0.8 var(--sans); letter-spacing: -0.03em; text-transform: uppercase; color: ${BG}; }
          .hf-big { margin: 0; padding-top: 0.04em; overflow: hidden; white-space: nowrap; font: 500 100px/0.8 var(--sans); letter-spacing: -0.04em; color: ${BG}; }
          .hf-sub { margin: 0.35em 0 0 0.04em; overflow: hidden; white-space: nowrap; font: 400 clamp(18px, 1.9vw, 34px)/1 var(--sans); letter-spacing: 0.32em; text-transform: uppercase; color: ${BG}; }
          .hf-kick span, .hf-big span, .hf-sub span { display: inline-block; transform: translateY(110%); transition: transform 0.6s var(--out); }
          .hf-big span { transition-delay: calc(var(--i) * 25ms); }
          .hf.hf-in .hf-hero.is-on .hf-kick span { transform: none; transition-duration: 1s; }
          .hf.hf-in .hf-hero.is-on .hf-big span { transform: none; transition-duration: 1.2s; transition-delay: calc(var(--i) * 55ms); }
          .hf.hf-in .hf-hero.is-on .hf-sub span { transform: none; transition-duration: 1.1s; transition-delay: 0.45s; }
          .hf-intro { position: absolute; z-index: 8; right: var(--gut); top: 50%; width: 250px; margin: 0; pointer-events: none; transform: translateY(-50%); font-size: 14px; line-height: 1.3; letter-spacing: -0.01em; color: rgba(255, 255, 255, 0.8);
            opacity: 0; transition: opacity var(--fade) ease; }
          .hf.hf-in .hf-hero.is-on ~ .hf-intro { opacity: 1; transition-delay: 0.6s; }
          .hf.has-panel .hf-intro { opacity: 0; transition-delay: 0s; }

          /* the scene texts */
          .hf-titles, .hf-bodies, .hf-centers { position: absolute; inset: 0; z-index: 8; pointer-events: none; }
          .hf-title { position: absolute; left: var(--gut); bottom: calc(var(--gut) + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 16px; transition: bottom 0.7s var(--out); }
          .hf.has-rail .hf-title { bottom: calc(var(--gut) + 118px + env(safe-area-inset-bottom)); }
          .hf-t-label { margin: 0; font-size: 12px; font-weight: 500; letter-spacing: 0.16em; text-transform: uppercase; color: rgba(255, 255, 255, 0.72); }
          .hf-t-text { margin: 0; font: 500 clamp(44px, 5.6vw, 96px)/0.86 var(--sans); letter-spacing: -0.04em; color: ${BG}; transform: translateY(14px); transition: transform 0.9s var(--out); }
          .hf-title.is-on .hf-t-text { transform: none; }
          .hf-body { position: absolute; right: var(--gut); top: 50%; width: 250px; margin: 0; transform: translateY(-50%); font-size: 14px; line-height: 1.3; letter-spacing: -0.01em; color: rgba(255, 255, 255, 0.86); }
          .hf-center { position: absolute; left: 50%; top: 50%; margin: 0; transform: translate(-50%, -50%); font: 500 clamp(16px, 1.3vw, 22px)/1.2 var(--sans); letter-spacing: 0.02em; text-transform: uppercase; white-space: nowrap; color: #fff; }
          .hf-title, .hf-body, .hf-center { opacity: 0; visibility: hidden; transition-property: opacity, visibility, bottom; transition-duration: var(--fade), 0s, 0.7s; transition-timing-function: var(--out); transition-delay: 0s, var(--fade), 0s; }
          .hf-title.is-on, .hf-body.is-on, .hf-center.is-on { opacity: 1; visibility: visible; transition-delay: 0.15s, 0s, 0s; }

          /* the rooms, bottom left: a line that fills as the room goes by, a thumbnail and its name */
          .hf-rail { position: absolute; z-index: 9; left: var(--gut); bottom: calc(var(--gut) + env(safe-area-inset-bottom)); display: flex; gap: 20px;
            opacity: 0; visibility: hidden; transition: opacity var(--fade) var(--out), visibility 0s linear var(--fade); }
          .hf.has-rail .hf-rail { opacity: 1; visibility: visible; transition-delay: 0s; }
          .hf-rail button { width: 232px; display: flex; flex-direction: column; gap: 12px; }
          .hf-r-line { position: relative; display: block; height: 1px; background: rgba(255, 255, 255, 0.25); }
          .hf-r-line i { position: absolute; inset: 0; background: #fff; transform-origin: left center; transform: scaleX(var(--p, 0)); }
          .hf-r-row { display: flex; gap: 10px; align-items: stretch; }
          .hf-r-row img { width: 96px; height: 54px; object-fit: cover; display: block; border-radius: 4px; opacity: 0.55; transition: opacity 0.4s ease; }
          .hf-rail button.is-current img, .hf-rail button:hover img { opacity: 1; }
          .hf-r-text { display: flex; flex-direction: column; justify-content: space-between; padding: 2px 0; }
          .hf-r-text small { font-size: 10px; font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(255, 255, 255, 0.6); }
          .hf-r-text b { font-weight: 500; font-size: 14px; line-height: 1.1; letter-spacing: -0.01em; }
          .hf-rail button.is-current .hf-r-text small { color: ${PINK}; }

          .hf-hint { position: absolute; z-index: 9; left: var(--gut); bottom: calc(var(--gut) + env(safe-area-inset-bottom)); margin: 0; font-size: 11px; font-weight: 500; letter-spacing: 0.2em; text-transform: uppercase; color: rgba(255, 255, 255, 0.85);
            opacity: 0; transition: opacity 0.5s ease; white-space: nowrap; }
          .hf.hf-in .hf-hint.is-on { opacity: 1; transition-delay: 1s; }
          .hf-h-touch { display: none; }
          @media (hover: none), (pointer: coarse) { .hf-h-fine { display: none; } .hf-h-touch { display: inline; } }

          /* the floor card: white frosted glass, the floor number in a pink block on the left */
          .hf-tag { position: fixed; left: 0; top: 0; z-index: 12; display: flex; align-items: stretch; gap: 4px; padding: 5px; border-radius: 16px; background: rgba(255, 255, 255, 0.66); border: 1px solid rgba(255, 255, 255, 0.75); color: ${INK};
            pointer-events: none; opacity: 0; transform: translate3d(var(--x, 0), var(--y, 0), 0); transition: opacity 0.25s ease; will-change: transform, opacity;
            -webkit-backdrop-filter: blur(18px) saturate(1.2); backdrop-filter: blur(18px) saturate(1.2); }
          .hf-tag.on { opacity: 1; }
          .hf-tag.auto { transition: opacity 0.25s ease, transform 0.45s var(--out); }
          .hf-tag-n { display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 62px; padding: 10px 12px; border-radius: 12px; background: ${PINK}; color: ${INK}; }
          .hf-tag-n small { font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: rgba(33, 33, 33, 0.6); }
          .hf-tag-n b { margin-top: 3px; font: 500 30px/1 var(--sans); font-variant-numeric: lining-nums tabular-nums; letter-spacing: -0.02em; }
          .hf-tag-t { display: flex; flex-direction: column; justify-content: center; gap: 3px; padding: 8px 14px 8px 10px; }
          .hf-tag-t b { font: 500 17px/1.1 var(--sans); letter-spacing: -0.01em; }
          .hf-tag-t > span { font-size: 11px; color: rgba(33, 33, 33, 0.66); }
          .hf-tag-t em { font-style: normal; display: flex; align-items: center; gap: 6px; margin-top: 4px; padding-top: 6px; border-top: 1px solid rgba(33, 33, 33, 0.12); font-size: 9.5px; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase; color: ${INK}; }
          .hf-tag-t em i { width: 6px; height: 6px; border-radius: 50%; background: ${INK}; }

          /* the picked floor's panel, on the right */
          .hf-panel { position: absolute; z-index: 12; right: var(--gut); top: 50%; width: min(340px, calc(100vw - 28px)); padding: 10px 10px 12px; border-radius: 24px; background: rgba(255, 255, 255, 0.66); color: ${INK};
            border: 1px solid rgba(255, 255, 255, 0.75); -webkit-backdrop-filter: blur(22px) saturate(1.2); backdrop-filter: blur(22px) saturate(1.2);
            --mute: rgba(33, 33, 33, 0.6); --line: rgba(33, 33, 33, 0.12);
            opacity: 0; pointer-events: none; transform: translate(16px, -50%); transition: opacity 0.5s ease, transform 0.7s var(--out); }
          .hf.has-panel .hf-panel { opacity: 1; pointer-events: auto; transform: translate(0, -50%); }
          .hf-p-head { display: flex; align-items: center; gap: 14px; }
          .hf-p-no { margin: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 74px; height: 74px; flex: none; border-radius: 16px; background: ${PINK}; }
          .hf-p-no small { font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--mute); }
          .hf-p-no b { margin-top: 4px; font: 500 34px/1 var(--sans); letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
          .hf-panel h2 { margin: 0; font: 500 28px/1 var(--sans); letter-spacing: -0.03em; }
          .hf-p-k { display: block; margin-top: 7px; font-size: 10px; font-weight: 500; letter-spacing: 0.16em; text-transform: uppercase; color: var(--mute); }
          .hf-p-stats { display: grid; grid-template-columns: repeat(3, 1fr); margin: 10px 0 0; padding: 12px 4px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
          .hf-p-stats div { margin: 0; padding: 0 10px; }
          .hf-p-stats div + div { border-left: 1px solid var(--line); }
          .hf-p-stats dd { margin: 0; font: 500 22px/1 var(--sans); letter-spacing: -0.03em; }
          .hf-p-stats dt { margin-top: 5px; font-size: 9px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--mute); }
          .hf-p-copy { margin: 12px 0 0; padding: 0 6px; font-size: 13px; line-height: 1.5; color: var(--mute); }
          .hf-p-lbl { margin: 16px 0 6px; padding: 0 6px; font-size: 9px; font-weight: 500; letter-spacing: 0.18em; text-transform: uppercase; color: var(--mute); }
          .hf-p-rooms { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
          .hf .hf-p-rooms button { width: 100%; display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 10px; border-radius: 14px; text-align: left; font-size: 15px; color: ${INK}; transition: background 0.3s ease; }
          .hf-p-rooms i { font-style: normal; font-size: 11px; color: var(--mute); font-variant-numeric: tabular-nums; }
          .hf-p-rooms span { flex: 1; letter-spacing: -0.01em; }
          .hf-p-rooms em { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; border: 1px solid rgba(33, 33, 33, 0.22); transition: background 0.3s ease, border-color 0.3s ease; }
          .hf-ar { width: 9px; height: 10px; fill: currentColor; transition: transform 0.5s var(--out); }
          .hf .hf-p-rooms button:hover { background: ${PINK}; }
          .hf-p-rooms button:hover em { background: ${INK}; border-color: ${INK}; color: #fff; }
          .hf-p-rooms button:hover .hf-ar { transform: rotate(-45deg); }
          .hf-p-foot { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
          .hf-p-foot .sb { display: block; width: 100%; font-size: 13px; }
          .hf-p-foot .sb-content.is-main { justify-content: center; }

          .hf-cta { position: absolute; z-index: 9; right: calc(var(--gut) + 72px); bottom: calc(var(--gut) + env(safe-area-inset-bottom)); display: flex; gap: 0.6rem; opacity: 0; pointer-events: none; transform: translateY(8px); transition: opacity 0.5s ease, transform 0.7s var(--out); }
          .hf-cta.is-on { opacity: 1; pointer-events: auto; transform: none; }

          /* the loader: the dark arch, the wordmark and a counter */
          .hf-ld { position: absolute; inset: 0; z-index: 40; overflow: hidden; background: ${BG}; }
          .hf-ld.covered { background: transparent; }
          .hf-ld.gone { display: none; }
          html.hm-loading .mpc-launch, html.hm-loading .mpc-hello { opacity: 0 !important; pointer-events: none !important; }
          .hf-l-arch { position: absolute; top: -40px; bottom: -40px; left: -50%; right: -50%; background: ${INK}; border-radius: 50% / 299px; will-change: transform; transform: translateY(calc(100% + 40px)); }
          .hf-l-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; mix-blend-mode: difference; pointer-events: none; }
          .hf-l-mask { display: block; overflow: hidden; }
          .hf-l-mask > span { display: block; transform: translateY(130%); }
          .hf-l-word { font: 500 clamp(64px, 9.6vw, 180px)/0.8 var(--sans); letter-spacing: 0.015em; padding: 0.06em 0.04em 0; }
          .hf-l-mask-sub { margin-top: 0.4em; }
          .hf-l-sub { position: relative; font: 400 clamp(20px, 2.2vw, 40px)/1 var(--sans); letter-spacing: 0.32em; padding-left: 0.32em; }
          .hf-l-sub.is-glitch { clip-path: polygon(0 0, 100% 0, 100% 42%, 0 42%, 0 58%, 100% 58%, 100% 100%, 0 100%); }
          .hf-l-sub.is-glitch::after { content: attr(data-text); position: absolute; left: 0.32em; top: 0; clip-path: inset(42% 0 42% 0); transform: translateX(6px); }
          .hf-l-count { position: absolute; left: 50%; bottom: 28px; transform: translateX(-50%); color: #fff; mix-blend-mode: difference; }
          .hf-ld-n { font: 400 12px/1.2 var(--sans); letter-spacing: 0.04em; visibility: hidden; font-variant-numeric: tabular-nums; }

          /* the site's button: an outlined pill whose fill rises on hover (also used by From site to home below) */
          :is(.hf, .mpj) .sb { --t: #fff; --ht: ${INK}; --hf: #fff; --bg: ${INK}; position: relative; display: inline-block; border-radius: 9999px; background: var(--bg); overflow: hidden; isolation: isolate; text-decoration: none; -webkit-mask-image: -webkit-radial-gradient(white, black); font-size: clamp(14px, 1vw, 38px); }
          :is(.hf, .mpj) .sb-fill { position: absolute; inset: 0; z-index: 0; background: var(--hf); border-radius: inherit; transform: translateY(120%); transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
          :is(.hf, .mpj) .sb-inner { position: relative; z-index: 1; display: block; overflow: hidden; padding: calc(0.95em - 3px) 1.5em; margin: 2px 0 3px; }
          :is(.hf, .mpj) .sb-content { display: flex; align-items: center; gap: 0.55em; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
          :is(.hf, .mpj) .sb-content.is-clone { position: absolute; inset: 0; justify-content: center; transform: translateY(-120%); }
          :is(.hf, .mpj) .sb-text { color: var(--t); font: 400 1.05em/0.9em var(--sans); white-space: nowrap; }
          :is(.hf, .mpj) .sb-icon { width: 0.57em; height: 0.67em; fill: var(--t); transition: transform 0.8s cubic-bezier(0.87, 0, 0.13, 1); }
          :is(.hf, .mpj) .is-clone .sb-text { color: var(--ht); }
          :is(.hf, .mpj) .is-clone .sb-icon { fill: var(--ht); transform: translateX(-1.8em); }
          :is(.hf, .mpj) .sb:hover .sb-fill { transform: translateY(0); }
          :is(.hf, .mpj) .sb:hover .is-main { transform: translateY(250%); }
          :is(.hf, .mpj) .sb:hover .is-main .sb-icon { transform: translateX(200%); }
          :is(.hf, .mpj) .sb:hover .is-clone { transform: translateY(0); }
          :is(.hf, .mpj) .sb:hover .is-clone .sb-icon { transform: translateX(0); }
          .hf .sb.hf-works { --bg: ${BG}; --t: ${INK}; --hf: ${INK}; --ht: #fff; border: 1px solid ${BG}; }
          .hf .sb.hf-sb-main { --bg: ${BG}; --t: ${INK}; --hf: ${INK}; --ht: #fff; border: 1px solid ${INK}; }
          .hf .sb.hf-sb-line { --bg: transparent; --t: ${INK}; --hf: ${INK}; --ht: #fff; border: 1px solid rgba(33, 33, 33, 0.55); }
          .hf .sb.hf-360 { --bg: transparent; --t: #fff; --hf: #fff; --ht: ${INK}; border: 1px solid rgba(255, 255, 255, 0.8); }

          @media (max-width: 820px) {
            .hf-intro, .hf-body { left: var(--gut); right: auto; top: 22%; transform: none; width: min(72vw, 300px); }
            .hf-rail { right: var(--gut); gap: 10px; }
            .hf-rail button { flex: 1 1 0; width: auto; min-width: 0; }
            .hf-r-row img { width: 100%; height: 56px; }
            .hf-r-text { display: none; }
            .hf.has-rail .hf-title { bottom: calc(var(--gut) + 96px + env(safe-area-inset-bottom)); }
            .hf-center { white-space: normal; text-align: center; width: calc(100vw - var(--gut) * 2); }
            .hf-cta { left: var(--gut); right: auto; bottom: calc(var(--gut) + 44px + env(safe-area-inset-bottom)); }
            .hf-cta .sb { font-size: 13px; }
            .hf .is-finale { bottom: calc(var(--gut) + 120px + env(safe-area-inset-bottom)); }
            .hf-hero { bottom: calc(var(--gut) + 104px + env(safe-area-inset-bottom)); }
            .hf-panel { top: auto; bottom: calc(12px + env(safe-area-inset-bottom)); right: 12px; left: 12px; width: auto; transform: translateY(16px); padding: 18px; }
            .hf.has-panel .hf-panel { transform: none; }
            .hf-panel h2 { font-size: 24px; }
            .hf-p-no { width: 60px; height: 60px; }
            .hf-p-no b { font-size: 28px; }
            .hf-p-lbl, .hf-p-copy { display: none; }
            .hf-p-foot .sb { font-size: 12px; }
          }
          @media (prefers-reduced-motion: reduce) { .hf *, .hf *::before, .hf *::after { animation: none !important; transition: none !important; } }
        `}</style>
      </div>
    </div>
  );
}
