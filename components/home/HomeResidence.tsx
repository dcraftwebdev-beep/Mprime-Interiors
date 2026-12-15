import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import SiteLink from '../standalone/SiteLink';

/**
 * The home page's first screen: one wide film of a residence, driven by scroll. The intro flies down to the building;
 * scrolling on slides a floor out of the building into a cutaway floor plan, then dives into the living room; scrolling
 * back plays it all in reverse. Hover a floor and it lights with a floor tag; clicking a floor or a room glides the page
 * to the same point. Leave for the next section and come back, and the hero opens on the building again.
 *
 *   i      intro film: from above the roof down to eye level (plays once)
 *   a/     frames, building to plan          b/   frames, plan to the living room
 *   stills ext, plan, living, bedroom, bath
 *
 * Everything lives in public/assets/residence ({key}-d for wide screens, {key}-m for phones), with meta.json:
 * where the building's floors sit on the ext still and each room's outline on the plan still (0..1 of the picture).
 * Arriving from another page of the site (or with Back) skips the intro.
 */
const INK = '#212121';
const BG = '#edeee5';
const DIR = '/assets/residence/';
const RATE_I = 1.1;
const ROOMS: Record<string, string> = { living: 'Living & Kitchen', bedroom: 'Primary bedroom', bath: 'Primary bath' };
const N = { a: 145, b: 121 };

// the scroll, in screen heights: hold on the building, film a, hold on the plan, film b, hold in the room
const SEG = { h0: 0.3, a: 1.4, h1: 0.8, b: 1.2, h2: 0.5 };
const A0 = SEG.h0, A1 = A0 + SEG.a, B0 = A1 + SEG.h1, B1 = B0 + SEG.b, END = B1 + SEG.h2;
const PLAN = A1 + SEG.h1 * 0.45;

type Room = { name: string; key: string | null; poly: [number, number][]; dot: [number, number] | null; hotspot?: boolean };
type Meta = { i: { end: number }; tower: { x0: number; x1: number; y0: number; y1: number; n: number; first: number; lines?: [number, number][][] }; rooms: Room[] };

// the homes on each floor (stand-in details until the studio's own building is in)
const floorInfo = (f: number) => (f % 3 === 0
  ? { res: 'Residence B', size: '2 BHK · 1,780 sq ft', note: 'Warm minimal interiors' }
  : { res: 'Residence A', size: '3 BHK · 2,450 sq ft', note: 'Modern Indian interiors' });

// the site's own arrow (the one on its buttons)
const Arrow = ({ className = 'hr-ar' }: { className?: string }) => <svg className={className} aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg>;

// the site's pill button: the fill rises and the label rolls on hover
const SbIn = ({ t }: { t: string }) => (
  <>
    <span className="sb-fill" aria-hidden="true" />
    <span className="sb-inner">
      <span className="sb-content is-main"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
      <span className="sb-content is-clone"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
    </span>
  </>
);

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
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const jump = (y: number) => window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });

export default function HomeResidence() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const wrap = el.parentElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(s: string) => el.querySelector(s) as T;
    const qa = <T extends Element = HTMLElement>(s: string) => Array.from(el.querySelectorAll(s)) as T[];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const MOBILE = matchMedia('(max-width: 820px)').matches;
    const T = MOBILE ? 'm' : 'd';
    let alive = true;
    const offs: (() => void)[] = [];

    let at = 'intro';
    const setAt = (s: string) => { at = s; el.dataset.at = s; };
    setAt('intro');


    let meta: Meta = { i: { end: 6 }, tower: { x0: 0.4076, x1: 0.5747, y0: 0.0863, y1: 0.8067, n: 36, first: 4 }, rooms: [] };

    /* ---------- assets ---------- */
    const loadImg = (src: string) => new Promise<HTMLImageElement | null>((r) => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { im.decode().catch(() => {}).then(() => r(im)); };
      im.onerror = () => r(null);
      im.src = src;
    });
    const stills: Record<string, HTMLImageElement | null> = {};
    const vi = document.createElement('video');
    vi.muted = true; vi.playsInline = true; vi.preload = 'auto';
    vi.setAttribute('muted', ''); vi.setAttribute('playsinline', '');

    // the two films as frames, fetched coarse to fine so scrubbing works before every frame is in
    const frames: Record<'a' | 'b', (HTMLImageElement | null)[]> = { a: Array(N.a).fill(null), b: Array(N.b).fill(null) };
    const queue: ['a' | 'b', number][] = [];
    const order = (n: number) => {
      const seen = new Set<number>([0, n - 1]), out = [0, n - 1];
      [16, 8, 4, 2, 1].forEach((s) => { for (let i = 0; i < n; i += s) if (!seen.has(i)) { seen.add(i); out.push(i); } });
      return out;
    };
    let inflight = 0;
    const pump = () => {
      while (alive && inflight < 6 && queue.length) {
        const [k, i] = queue.shift()!;
        inflight++;
        loadImg(`${DIR}${k}/${String(i).padStart(3, '0')}-${T}.webp`).then((im) => { frames[k][i] = im; inflight--; pump(); });
      }
    };
    const frameAt = (k: 'a' | 'b', f: number) => {
      const arr = frames[k], i = Math.round(f);
      for (let d = 0; d < arr.length; d++) { if (arr[i - d]) return arr[i - d]; if (arr[i + d]) return arr[i + d]; }
      return null;
    };

    /* ---------- canvas ---------- */
    const cv = q<HTMLCanvasElement>('.hr-film');
    const cx = cv.getContext('2d', { alpha: false })!;
    const front = q<HTMLCanvasElement>('.hr-front');
    const fx = front.getContext('2d')!;
    const snap = document.createElement('canvas');
    const sx = snap.getContext('2d', { alpha: false })!;
    let W = 0, H = 0;
    // where the hero's scroll runs: from its top, one screen height (unit) per step of SEG
    let top = 0, unit = 1, wrapH = 1;
    const measure = () => {
      const r = Math.min(devicePixelRatio || 1, 2, 3840 / innerWidth);
      W = cv.width = snap.width = front.width = Math.round(innerWidth * r);
      H = cv.height = snap.height = front.height = Math.round(innerHeight * r);
      cx.imageSmoothingQuality = 'high';
      top = wrap.getBoundingClientRect().top + scrollY;
      wrapH = wrap.offsetHeight;
      unit = Math.max(1, (wrapH - el.offsetHeight) / END);
      fitBig();
    };
    // the big wordmark sits in the middle of the screen, about 70% of its width
    // the big wordmark: "M P" stands just left of the tower and "RIME" just right of it, in the middle of the screen
    let baseFont = 100, splitKey = '', inkCx: CanvasRenderingContext2D | null = null;
    function fitBig() {
      const big = q('.hr-big');
      if (!big) return;
      const gut = Math.min(30, Math.max(16, innerWidth * 0.021));
      big.style.removeProperty('--gap');
      if (innerWidth <= 820) { big.style.removeProperty('--bx'); q('.hr-head')?.querySelectorAll('.hr-sub').forEach((n) => n.removeAttribute('style')); }
      big.style.fontSize = '100px';
      const w = big.scrollWidth;
      // never taller than about a quarter of the screen; on phones it runs gutter to gutter
      const span = innerWidth > 820 ? innerWidth * 0.7 : innerWidth - 2 * gut;
      if (w) baseFont = Math.min((100 * span) / w, innerHeight * 0.26);
      big.style.fontSize = baseFont + 'px';
      splitKey = '';
    }
    // M PRIME stands just right of the tower (the left side is kept free for now), INTERIORS under it
    const split = () => {
      const big = q('.hr-big'), sub = q('.hr-sub'), t = meta.tower;
      if (!big || !sub || !t || innerWidth <= 820) return;
      const gut = Math.min(30, Math.max(16, innerWidth * 0.021));
      const k = W / innerWidth, f = parseFloat(big.style.fontSize) || baseFont;
      const tx1 = (view.ox + t.x1 * view.dw) / k;
      const first = big.firstElementChild as HTMLElement, last = big.lastElementChild as HTMLElement;
      const pad = 0.08 * f;                                     // the air between the tower and the M
      // measure the ink of the letters (not their boxes)
      inkCx = inkCx || document.createElement('canvas').getContext('2d');
      if (!inkCx) return;
      inkCx.font = getComputedStyle(big).font;
      const mInk = -inkCx.measureText(first.textContent || '').actualBoundingBoxLeft;
      const eInk = inkCx.measureText(last.textContent || '').actualBoundingBoxRight;
      const inkL = first.offsetLeft + mInk, w = last.offsetLeft + eInk - inkL;
      // shrink the letters if the word would run past the screen's gutter
      const want = Math.min(baseFont, f * Math.min(1, (innerWidth - gut - tx1 - pad) / w));
      if (Math.abs(want - f) > 0.5) { big.style.fontSize = want + 'px'; splitKey = ''; return; }
      const x = Math.round(tx1 + pad - inkL);
      const key = x + ',' + innerHeight;
      if (key === splitKey) return;
      splitKey = key;
      big.style.setProperty('--bx', x + 'px');
      // INTERIORS under the word, spaced out to the same width
      const sf = getComputedStyle(sub);
      inkCx.font = sf.font;
      const word = (sub.textContent || '').toUpperCase(), tw = inkCx.measureText(word).width;
      const ls = Math.max(0, (w - tw) / Math.max(1, word.length - 1));
      const top = Math.round(innerHeight / 2 + big.offsetHeight / 2 + 0.08 * f) + 'px';
      Object.assign(sub.style, { left: tx1 + pad + 'px', right: 'auto', bottom: 'auto', top, textAlign: 'left', paddingLeft: '0', margin: '0', letterSpacing: ls + 'px' });
    };
    measure();
    document.fonts?.ready.then(() => { if (alive) fitBig(); });
    addEventListener('resize', measure);
    offs.push(() => removeEventListener('resize', measure));
    const target = () => clamp((scrollY - top) / unit, 0, END);

    let view = { ox: 0, oy: 0, dw: 1, dh: 1 };
    type Src = HTMLVideoElement | HTMLImageElement | null;
    const cover = (src: Src) => {
      if (!src) return;
      const sw = (src as HTMLVideoElement).videoWidth || (src as HTMLImageElement).naturalWidth;
      const sh = (src as HTMLVideoElement).videoHeight || (src as HTMLImageElement).naturalHeight;
      if (!sw) return;
      const s = Math.max(W / sw, H / sh), dw = sw * s, dh = sh * s;
      view = { ox: (W - dw) / 2, oy: (H - dh) / 2, dw, dh };
      cx.drawImage(src, view.ox, view.oy, dw, dh);
    };
    const P = (u: number, v: number) => [view.ox + u * view.dw, view.oy + v * view.dh];
    const toUV = (x: number, y: number) => { const k = W / innerWidth; return [(x * k - view.ox) / view.dw, (y * k - view.oy) / view.dh]; };
    const inPoly = (u: number, v: number, poly: [number, number][]) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > v) !== (yj > v) && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };

    let src: Src = null;
    let fade: { t0: number; ms: number } | null = null;
    const freeze = (ms: number) => { sx.drawImage(cv, 0, 0); fade = { t0: performance.now(), ms }; };
    let hover: number | null = null, hoverA = 0, room = 'living';
    // on the building, a light runs down the floors now and then (top to bottom) to show they can be clicked
    const SWEEP = 7200;
    let sweepF = -1;
    let sweepT0 = 0, nextSweep = Infinity;

    // the slabs as lines across the building (they slope with the camera), lowest first; floor i lies between line i
    // and line i + 1. Without them, the floors are equal slices of the box.
    const vAt = (line: [number, number][], u: number) => {
      if (u <= line[0][0]) return line[0][1];
      for (let j = 1; j < line.length; j++) {
        const [ua, va] = line[j - 1], [ub, vb] = line[j];
        if (u <= ub) return va + ((vb - va) * (u - ua)) / (ub - ua);
      }
      return line[line.length - 1][1];
    };
    const band = (i: number, u: number): [number, number] => {
      const t = meta.tower;
      if (t.lines && t.lines.length === t.n + 1) return [vAt(t.lines[i + 1], u), vAt(t.lines[i], u)];
      const fh = (t.y1 - t.y0) / t.n;
      return [t.y1 - (i + 1) * fh, t.y1 - i * fh];
    };
    const drawOverlay = (dt: number, now: number) => {
      hoverA += ((hover != null ? 1 : 0) - hoverA) * (1 - Math.exp(-dt * 16));
      const k = W / innerWidth;
      const t = meta.tower;
      const light = (f: number, a: number) => {
        const i = f - t.first;
        fx.save();
        fx.beginPath();
        if (t.lines && t.lines.length === t.n + 1) {
          t.lines[i].forEach(([u, v], j) => { const [x, y] = P(u, v); if (j) fx.lineTo(x, y); else fx.moveTo(x, y); });
          t.lines[i + 1].slice().reverse().forEach(([u, v]) => { const [x, y] = P(u, v); fx.lineTo(x, y); });
        } else {
          const [y0, y1] = band(i, t.x0), [x0, yy0] = P(t.x0, y0), [x1, yy1] = P(t.x1, y1);
          fx.rect(x0, yy0, x1 - x0, yy1 - yy0);
        }
        fx.closePath();
        fx.fillStyle = `rgba(255,255,255,${0.26 * a})`; fx.fill();
        fx.lineWidth = 1.5 * k; fx.lineJoin = 'round'; fx.strokeStyle = `rgba(255,255,255,${0.9 * a})`; fx.stroke();
        fx.restore();
      };
      if (at === 'tower' && hover != null && hoverA > 0.01) light(hover, hoverA);
      if (at === 'tower' && !intro && !away) {
        if (hover != null) { if (sweepT0) { sweepT0 = 0; tag.classList.remove('auto'); tag.style.opacity = ''; } nextSweep = now + 6000; }
        else if (now >= nextSweep) { sweepT0 = now; sweepF = -1; nextSweep = now + SWEEP + 4000; }
        if (sweepT0) {
          const p = (now - sweepT0) / SWEEP;
          if (p >= 1) { sweepT0 = 0; tag.classList.remove('on', 'auto'); tag.style.opacity = ''; }
          else {
            // the lit floor steps slowly down from the top, with a short fading trail above it, and its card beside it
            const hi = t.first + t.n - 1, f = Math.round(hi - p * (t.n - 1));
            const env = Math.min(1, p / 0.05, (1 - p) / 0.06);
            [0, 1, 2].forEach((d) => { const g = f + d; if (g <= hi) light(g, env * [1, 0.45, 0.18][d]); });
            if (f !== sweepF) {
              sweepF = f; setTag(f);
              const [b0, b1] = band(f - t.first, t.x1), [xr, yc] = P(t.x1, (b0 + b1) / 2);
              tag.style.setProperty('--x', clamp(xr / k + 16, 8, innerWidth - tag.offsetWidth - 8) + 'px');
              tag.style.setProperty('--y', clamp(yc / k - tag.offsetHeight / 2, 8, innerHeight - tag.offsetHeight - 8) + 'px');
            }
            tag.classList.add('on', 'auto');
            tag.style.opacity = String(env);
          }
        }
      }
      if (at === 'plan') {
        cx.save();
        meta.rooms.forEach((r, i) => {
          if (i === hover && hoverA > 0.01) {
            cx.beginPath();
            r.poly.forEach(([u, v], j) => { const [x, y] = P(u, v); if (j) cx.lineTo(x, y); else cx.moveTo(x, y); });
            cx.closePath();
            cx.globalCompositeOperation = 'screen'; cx.fillStyle = `rgba(255,255,255,${0.26 * hoverA})`; cx.fill();
            cx.globalCompositeOperation = 'source-over'; cx.lineWidth = 1.5 * k; cx.strokeStyle = `rgba(255,255,255,${0.85 * hoverA})`; cx.stroke();
          }
          // a pulsing dot on each room you can step into
          if (r.key && r.dot && r.hotspot !== false) {
            const [x, y] = P(r.dot[0], r.dot[1]), p = (now / 1400 + i * 0.17) % 1;
            cx.globalCompositeOperation = 'source-over';
            cx.beginPath(); cx.arc(x, y, (6 + p * 16) * k, 0, Math.PI * 2); cx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - p)})`; cx.lineWidth = 1.5 * k; cx.stroke();
            cx.beginPath(); cx.arc(x, y, 5 * k, 0, Math.PI * 2); cx.fillStyle = '#fff'; cx.fill();
          }
        });
        cx.restore();
      }
    };

    /* ---------- where the scroll is ---------- */
    const tag = q('.hr-tag'), rl = q('.hr-rl');
    const setTag = (h: number) => {
      const f = floorInfo(h);
      q('.hr-g-f').textContent = String(h);
      q('.hr-g-r').textContent = f.res;
      q('.hr-g-d').textContent = f.size;
      q('.hr-g-s').textContent = f.note;
    };
    const clearHover = () => {
      hover = null; tag.classList.remove('on'); rl.classList.remove('on'); cv.style.cursor = '';
      qa<HTMLButtonElement>('.hr-p-rooms button').forEach((b) => b.classList.remove('hi'));
    };
    const markTabs = () => {
      qa<HTMLButtonElement>('.hr-r-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.room === room));
      q('.hr-r-n').textContent = ROOMS[room];
    };
    const enter = (s: string) => {
      const prev = at;
      setAt(s); clearHover();
      if (s === 'tower') { nextSweep = performance.now() + 500; } else { sweepT0 = 0; tag.classList.remove('auto'); tag.style.opacity = ''; }
      // a room picked from the plan: the film lands in the living room, then that room fades in
      if (s === 'room' && room !== 'living') freeze(520);
      // leaving the room backwards: the film runs from the living room
      if (prev === 'room' && s !== 'room' && room !== 'living') { freeze(400); room = 'living'; markTabs(); }
    };

    let intro = true, cur = 0;
    // once the visitor has gone on to the next section, coming back opens on the building again
    let away = false;
    const onScroll = () => {
      if (intro) return;
      const endY = top + unit * END;
      if (scrollY > endY + innerHeight * 0.5) {
        if (!away) { away = true; el.classList.add('hr-away'); sweepT0 = 0; tag.classList.remove('on', 'auto'); tag.style.opacity = ''; }
      } else if (away && scrollY < endY - 2) {
        away = false; stopGlide();
        requestAnimationFrame(() => el.classList.remove('hr-away'));
        jump(top); cur = 0;
        if (room !== 'living') { room = 'living'; markTabs(); }
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
    offs.push(() => removeEventListener('scroll', onScroll));

    // drawn only while the hero can be seen
    let last = performance.now(), raf = 0;
    const frame = (now: number) => {
      raf = 0;
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!intro) {
        const t = away ? 0 : target();
        cur += (t - cur) * (1 - Math.exp(-dt * (reduce ? 40 : 9)));
        if (Math.abs(t - cur) < 0.0005) cur = t;
        const s = cur < A0 ? 'tower' : cur < A1 ? 'fly' : cur < B0 ? 'plan' : cur < B1 ? 'fly' : 'room';
        if (s !== at) enter(s);
        if (cur >= A0 && cur < A1) src = frameAt('a', ((cur - A0) / SEG.a) * (N.a - 1)) || (cur < (A0 + A1) / 2 ? stills.ext : stills.plan);
        else if (cur >= B0 && cur < B1) src = frameAt('b', ((cur - B0) / SEG.b) * (N.b - 1)) || (cur < (B0 + B1) / 2 ? stills.plan : stills.living);
        else src = (s === 'tower' ? stills.ext : s === 'plan' ? stills.plan : stills[room] || stills.living) || src;
      }
      if (scrollY < top + wrapH) {
        cover(src);
        if (at === 'tower') split();
        fx.clearRect(0, 0, W, H);
        drawOverlay(dt, now);
        if (fade) {
          const p = clamp((now - fade.t0) / fade.ms);
          cx.globalAlpha = 1 - ease(p); cx.drawImage(snap, 0, 0); cx.globalAlpha = 1;
          if (p >= 1) fade = null;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    offs.push(() => cancelAnimationFrame(raf));

    /* ---------- clicks glide the page to the same points ---------- */
    let glideRaf = 0;
    const stopGlide = () => { cancelAnimationFrame(glideRaf); glideRaf = 0; };
    const glide = (to: number) => {
      stopGlide(); away = false; el.classList.remove('hr-away');
      const y0 = scrollY, y1 = top + to * unit;
      const D = reduce ? 1 : clamp(Math.abs(to - target()) * 1400, 500, 3600), t0 = performance.now();
      const step = (now: number) => {
        const p = clamp((now - t0) / D);
        jump(y0 + (y1 - y0) * ease(p));
        glideRaf = p < 1 ? requestAnimationFrame(step) : 0;
      };
      glideRaf = requestAnimationFrame(step);
    };
    // the visitor's own scrolling takes over from a glide
    ['wheel', 'touchstart', 'keydown'].forEach((ev) => { addEventListener(ev, stopGlide, { passive: true }); offs.push(() => removeEventListener(ev, stopGlide)); });
    offs.push(stopGlide);

    const setFloor = (f: number) => {
      qa('.hr-p-f, .hr-r-f').forEach((x) => { x.textContent = String(f); });
      const info = floorInfo(f);
      q('.hr-panel h2').textContent = info.res;
      q('.hr-r-res').textContent = info.res;
    };
    const openFloor = (f: number) => { setFloor(f); glide(PLAN); };
    const enterRoom = (key: string) => { room = key; markTabs(); glide(END); };

    /* ---------- hover ---------- */
    const place = (box: HTMLElement, x: number, y: number) => {
      const w = box.offsetWidth, h = box.offsetHeight;
      box.style.setProperty('--x', clamp(x + 18, 8, innerWidth - w - 8) + 'px');
      box.style.setProperty('--y', (y + 20 + h > innerHeight - 8 ? y - h - 12 : y + 20) + 'px');
    };
    const hit = (x: number, y: number): number | null => {
      const [u, v] = toUV(x, y);
      if (at === 'tower') {
        const t = meta.tower;
        if (u < t.x0 || u > t.x1) return null;
        for (let i = 0; i < t.n; i++) { const [b0, b1] = band(i, u); if (v >= b0 && v <= b1) return t.first + i; }
        return null;
      }
      if (at === 'plan') { const i = meta.rooms.findIndex((r) => inPoly(u, v, r.poly)); return i >= 0 ? i : null; }
      return null;
    };
    const onMove = (e: PointerEvent) => {
      if (e.target !== cv) { if (hover != null) clearHover(); return; }
      const h = hit(e.clientX, e.clientY); hover = h;
      if (at === 'tower' && h != null) {
        setTag(h);
        tag.classList.add('on'); place(tag, e.clientX, e.clientY);
      } else tag.classList.remove('on');
      if (at === 'plan' && h != null) {
        const r = meta.rooms[h];
        if (rl.dataset.k !== String(h)) {
          rl.dataset.k = String(h);
          rl.textContent = '';
          const n = document.createElement('span'); n.className = 'hr-rl-n'; n.textContent = r.name; rl.appendChild(n);
          if (r.key) rl.insertAdjacentHTML('beforeend', '<span class="hr-rl-a"><svg class="hr-ar" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow"></use></svg></span>');
          rl.classList.toggle('go', !!r.key);
        }
        rl.classList.add('on'); place(rl, e.clientX, e.clientY);
        qa<HTMLButtonElement>('.hr-p-rooms button').forEach((b) => b.classList.toggle('hi', b.dataset.room === r.key));
      } else {
        rl.classList.remove('on');
        qa<HTMLButtonElement>('.hr-p-rooms button').forEach((b) => b.classList.remove('hi'));
      }
      cv.style.cursor = h != null && (at === 'tower' || !!meta.rooms[h]?.key) ? 'pointer' : '';
    };
    addEventListener('pointermove', onMove, { passive: true });
    offs.push(() => removeEventListener('pointermove', onMove));
    const onClick = (e: MouseEvent) => {
      const h = hit(e.clientX, e.clientY);
      if (h == null) return;
      if (at === 'tower') openFloor(h);
      else if (at === 'plan' && meta.rooms[h].key) enterRoom(meta.rooms[h].key!);
    };
    cv.addEventListener('click', onClick);
    offs.push(() => cv.removeEventListener('click', onClick));

    qa<HTMLButtonElement>('.hr-p-rooms button').forEach((b) => b.addEventListener('click', () => enterRoom(b.dataset.room!)));
    qa<HTMLButtonElement>('.hr-r-tabs button').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.room === room) return;
      freeze(500); room = b.dataset.room!; markTabs();
    }));
    q('.hr-r-back').addEventListener('click', () => glide(PLAN));
    q('.hr-p-back').addEventListener('click', () => glide(0));

    /* ---------- start ---------- */
    // arriving from another page of the site, or with Back: no intro, straight onto the building
    const tc = (window as unknown as { __mpTc?: { arrived: boolean } }).__mpTc;
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    // Back (or Forward) only: arriving from another page, home still plays its own loader, taking over from the page curtain
    const quick = reduce || nav?.type === 'back_forward';
    const fromCurtain = !quick && (!!tc?.arrived || document.documentElement.classList.contains('mp-tc-on'));
    const loader = q('.hr-ld'), count = q('.hr-ld-n');
    const html = document.documentElement;
    const lockScroll = (on: boolean) => { html.style.overflow = on ? 'hidden' : ''; };
    offs.push(() => lockScroll(false));

    const rest = async () => {
      const s2 = await Promise.all(['plan', 'living', 'bedroom', 'bath'].map((k) => loadImg(`${DIR}${k}-${T}.webp`)));
      [stills.plan, stills.living, stills.bedroom, stills.bath] = s2;
    };
    const queueFrames = () => { order(N.a).forEach((i) => queue.push(['a', i])); order(N.b).forEach((i) => queue.push(['b', i])); pump(); };
    const settle = () => {
      intro = false; measure(); cur = target(); markTabs();
      el.classList.add('hr-in');
    };

    (async () => {
      const stillIn = Promise.all([
        loadImg(`${DIR}ext-${T}.webp`).then((im) => { stills.ext = im; }),
        fetch(`${DIR}meta.json`).then((r) => r.json()).then((m) => { meta = { ...meta, ...m }; }).catch(() => {}),
      ]);
      if (quick) {
        await stillIn;
        if (!alive) return;
        src = stills.ext; loader.classList.add('gone');
        rest(); queueFrames();
        settle(); start();
        return;
      }
      // first visit: the page waits at the top while the counter follows the intro film coming in, then it flies down
      lockScroll(true); jump(0);
      vi.src = `${DIR}i-${T}.mp4`; vi.load();
      const filmIn = Promise.all([stillIn, new Promise<void>((r) => { if (vi.readyState >= 4) return r(); vi.addEventListener('canplaythrough', () => r(), { once: true }); setTimeout(r, 12000); })]);
      const mask = q('.hr-l-arch'), lWord = q('.hr-l-word'), lKick = q('.hr-l-kick'), lSub = q<Scr>('.hr-l-sub');
      html.classList.add('hm-loading');
      offs.push(() => html.classList.remove('hm-loading'));
      gsap.set(mask, { yPercent: 100, y: 40 });
      gsap.set([lKick, lWord, lSub], { yPercent: 130, y: 0 });
      gsap.set(count, { yPercent: 0, y: 0 });
      const stage = q('.hr-stage');
      const c = { v: 0 };
      // from another page: the page curtain is already up (the same dark arch), so this loader starts covered and the
      // curtain goes; the counter carries on from the curtain's number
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
      await new Promise<void>((lifted) => {
        const tl = gsap.timeline();
        offs.push(() => { tl.kill(); glitchCall?.kill(); });
        if (!fromCurtain) tl.to(mask, { yPercent: 0, y: 0, duration: 0.8, ease: 'expo.inOut' }, 0.1);
        tl.add(() => { loader.classList.add('covered'); gsap.set(stage, { y: innerHeight * 0.25 }); }, Math.max(0, 0.9 + o))
          .to(lKick, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, 0.35 + o)
          .to(lWord, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, 0.45 + o)
          .to(lSub, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, 0.65 + o)
          .add(() => scramble(lSub, lSub.dataset.text || '', 1.1), 0.65 + o)
          .add(() => { glitchCall = gsap.delayedCall(0.45, glitch); }, 0.65 + o)
          .set(count, { autoAlpha: 1 }, Math.max(0, 0.6 + o))
          .add(show, Math.max(0, 0.6 + o))
          .to(c, { v: 86 + Math.random() * 7, duration: 1.2, ease: 'none', onUpdate: show }, Math.max(0, 0.6 + o))
          .add(() => {
            tl.pause();
            filmIn.then(() => gsap.to(c, {
              v: 100, duration: 0.35, ease: 'power2.out', onUpdate: show,
              onComplete: () => { glitchCall?.kill(); lSub.classList.remove('is-glitch'); tl.resume(); },
            }));
          })
          .to([lKick, lWord, lSub, count], { yPercent: -130, duration: 0.6, ease: 'expo.inOut' })
          .add(() => lifted())
          .to(mask, { yPercent: -100, y: -40, duration: 0.8, ease: 'expo.inOut' }, '-=0.5')
          .to(stage, { y: 0, duration: 0.8, ease: 'expo.inOut', clearProps: 'transform' }, '<')
          .set(loader, { display: 'none' })
          .add(() => html.classList.remove('hm-loading'));
      });
      if (!alive) return;
      vi.currentTime = 0;
      src = vi; start();
      rest(); queueFrames();
      await new Promise<void>((r) => {
        vi.playbackRate = RATE_I;
        const stopAt = Math.min(meta.i?.end ?? 6, (vi.duration || 6) - 0.04) - 0.5 / 24;
        let done = false;
        const finish = () => { if (done) return; done = true; vi.pause(); r(); };
        const watch = () => { if (done) return; if (vi.currentTime >= stopAt || vi.ended) finish(); else requestAnimationFrame(watch); };
        vi.addEventListener('ended', finish, { once: true });
        setTimeout(finish, ((meta.i?.end ?? 6) / RATE_I) * 1000 + 4000);
        vi.play().then(() => requestAnimationFrame(watch), finish);
      });
      if (!alive) return;
      freeze(650); src = stills.ext;
      lockScroll(false);
      settle();
    })();

    return () => { alive = false; offs.forEach((f) => f()); vi.pause(); vi.removeAttribute('src'); vi.load(); };
  }, []);

  return (
    <div className="hr-wrap" style={{ height: `${(END + 1) * 100}vh` }}>
    <div ref={root} className="hr" data-at="intro">
      <div className="hr-stage" aria-hidden="true">
        <picture>
          <source media="(max-width: 820px)" srcSet={`${DIR}ext-m.webp`} />
          <img className="hr-poster" src={`${DIR}ext-d.webp`} alt="" />
        </picture>
        <canvas className="hr-film" />
        <canvas className="hr-front" />
      </div>

      {/* "Welcome to" and the big wordmark, on the building only */}
      <div className="hr-hero" aria-hidden="true">
        <div className="hr-head">
          <p className="hr-big">{'M PRIME'.split('').map((c, i) => (
            <React.Fragment key={i}>
              {c === ' ' ? <span className="hr-gap" aria-hidden="true" /> : <span style={{ '--i': i } as React.CSSProperties}>{c}</span>}
            </React.Fragment>
          ))}</p>
          <p className="hr-sub"><span>Interiors</span></p>
        </div>
      </div>

      <h1 className="hr-sr">M Prime Interiors. Hover a floor of the residence, open it into a floor plan and step into the rooms.</h1>

      <header className="hr-bar">
        <SiteLink href="/" className="hr-mark" aria-label="M Prime Interiors, home"><b>M PRIME</b><span>INTERIORS</span></SiteLink>
      </header>

      {/* the floor tag that follows the pointer over the building */}
      <div className="hr-tag" aria-hidden="true">
        <div className="hr-tag-n"><small>Floor</small><b className="hr-g-f">8</b></div>
        <div className="hr-tag-t"><b className="hr-g-r">Residence A</b><span className="hr-g-d">3 BHK · 2,450 sq ft</span><em><i /><span className="hr-g-s">Interiors by M Prime</span></em></div>
      </div>

      {/* the floor plan's side panel */}
      <aside className="hr-panel" aria-label="Residence">
        <div className="hr-p-head">
          <p className="hr-p-no"><small>Floor</small><b className="hr-p-f">18</b></p>
          <div>
            <h2>Residence A</h2>
            <small className="hr-p-k">Interiors by M Prime</small>
          </div>
        </div>
        <dl className="hr-p-stats"><div><dd>3</dd><dt>Beds</dt></div><div><dd>2.5</dd><dt>Baths</dt></div><div><dd>2,450</dd><dt>Sq ft</dt></div></dl>
        <p className="hr-p-copy">An open living room and kitchen, a quiet primary suite and storage planned around how the family lives.</p>
        <p className="hr-p-lbl">Step into a room</p>
        <ul className="hr-p-rooms">
          <li><button type="button" data-room="living"><i>01</i><span>Living &amp; Kitchen</span><em><Arrow /></em></button></li>
          <li><button type="button" data-room="bedroom"><i>02</i><span>Primary bedroom</span><em><Arrow /></em></button></li>
          <li><button type="button" data-room="bath"><i>03</i><span>Primary bath</span><em><Arrow /></em></button></li>
        </ul>
        <div className="hr-p-foot">
          <SiteLink className="sb hr-sb-main" href="/contact/" data-curtain-title="Contact"><SbIn t="Plan a home like this" /></SiteLink>
          <button className="sb hr-sb-line hr-p-back" type="button"><SbIn t="Back to the building" /></button>
        </div>
      </aside>

      {/* in a room */}
      <div className="hr-room">
        <p className="hr-r-t"><small>Floor <span className="hr-r-f">18</span> · <span className="hr-r-res">Residence A</span></small><b className="hr-r-n">Living &amp; Kitchen</b></p>
        <div className="hr-r-tabs">
          <button type="button" data-room="living">Living &amp; Kitchen</button>
          <button type="button" data-room="bedroom">Primary bedroom</button>
          <button type="button" data-room="bath">Primary bath</button>
        </div>
        <button className="sb hr-sb-main hr-r-back" type="button"><SbIn t="Back to floor plan" /></button>
      </div>

      <p className="hr-rl" aria-hidden="true" />

      <div className="hr-cta">
        <SiteLink className="sb hr-works" href="/projects/" data-curtain-title="Our Projects">
          <span className="sb-fill" aria-hidden="true" />
          <span className="sb-inner">
            <span className="sb-content is-main"><span className="sb-text">View our works</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
            <span className="sb-content is-clone"><span className="sb-text">View our works</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
          </span>
        </SiteLink>
        <SiteLink className="sb hr-360" href="/360/" aria-label="360 view" data-curtain-title="360 View">
          <span className="sb-fill" aria-hidden="true" />
          <span className="sb-inner">
            <span className="sb-content is-main"><span className="sb-text">Walk through in 360</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
            <span className="sb-content is-clone"><span className="sb-text">Walk through in 360</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
          </span>
        </SiteLink>
      </div>
      <div className="hr-ld" aria-hidden="true">
        <div className="hr-l-arch" />
        <div className="hr-l-text">
          <span className="hr-l-mask hr-l-mask-kick"><span className="hr-l-kick">Welcome to</span></span>
          <span className="hr-l-mask"><span className="hr-l-word">M PRIME</span></span>
          <span className="hr-l-mask hr-l-mask-sub"><span className="hr-l-sub" data-text="INTERIORS">INTERIORS</span></span>
        </div>
        <span className="hr-l-mask hr-l-count"><span className="hr-ld-n">000</span></span>
      </div>

      <style jsx global>{`
        .hr {
          --sans: 'Hanken Grotesk', system-ui, sans-serif; --serif: var(--sans);
          --gut: clamp(16px, 2.1vw, 30px); --out: cubic-bezier(0.22, 1, 0.36, 1); --mute: rgba(255, 255, 255, 0.66);
          position: sticky; top: 0; height: 100vh; height: 100dvh; z-index: 1; overflow: hidden; background: ${INK}; color: #fff;
          font: 400 16px/1.3 var(--sans); -webkit-font-smoothing: antialiased;
        }
        .hr-wrap { position: relative; z-index: 1; background: ${INK}; }
        .hr-wrap ~ .mpj { margin-top: 0; }
        .hr button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; padding: 0; }
        .hr a { color: inherit; text-decoration: none; }
        .hr-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
        .hr-stage { position: absolute; inset: 0; overflow: hidden; }
        .hr-poster, .hr-film, .hr-front { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
        .hr-stage { z-index: auto; }
        .hr-front { z-index: 9; pointer-events: none; }
        .hr.hr-away .hr-big span, .hr.hr-away .hr-sub span { transform: translateY(160%) !important; transition: none !important; }

        /* top: the wordmark */
        .hr-bar { position: absolute; inset: 0 0 auto; z-index: 10; display: flex; align-items: center; padding: calc(18px + env(safe-area-inset-top)) var(--gut) 18px;
          background: linear-gradient(180deg, rgba(33, 33, 33, 0.5), rgba(33, 33, 33, 0)); pointer-events: none; transition: opacity 0.9s ease, transform 0.9s var(--out); }
        .hr-mark { display: flex; align-items: baseline; gap: 10px; pointer-events: auto; }
        .hr-mark b { font: 500 18px/1 var(--sans); letter-spacing: 0.04em; }
        .hr-mark span { font: 400 12px/1 var(--sans); letter-spacing: 0.32em; }

        /* the floor card: white frosted glass, the floor number in an ink block on the left */
        .hr-tag { position: fixed; left: 0; top: 0; z-index: 12; display: flex; align-items: stretch; gap: 4px; padding: 5px; border-radius: 16px; background: rgba(255, 255, 255, 0.66); border: 1px solid rgba(255, 255, 255, 0.75); color: ${INK};
          pointer-events: none; opacity: 0; transform: translate3d(var(--x, 0), var(--y, 0), 0); transition: opacity 0.25s ease; will-change: transform, opacity;
          -webkit-backdrop-filter: blur(18px) saturate(1.2); backdrop-filter: blur(18px) saturate(1.2); }
        .hr-tag.on { opacity: 1; }
        .hr-tag.auto { transition: opacity 0.25s ease, transform 0.45s var(--out); }
        .hr-tag-n { display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 62px; padding: 10px 12px; border-radius: 12px; background: #efded9; color: ${INK}; }
        .hr-tag-n small { font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: rgba(33, 33, 33, 0.6); }
        .hr-tag-n b { margin-top: 3px; font: 500 30px/1 var(--sans); font-variant-numeric: lining-nums tabular-nums; letter-spacing: -0.02em; }
        .hr-tag-t { display: flex; flex-direction: column; justify-content: center; gap: 3px; padding: 8px 14px 8px 10px; }
        .hr-tag-t b { font: 500 17px/1.1 var(--sans); letter-spacing: -0.01em; }
        .hr-tag-t > span { font-size: 11px; color: rgba(33, 33, 33, 0.66); }
        .hr-tag-t em { font-style: normal; display: flex; align-items: center; gap: 6px; margin-top: 4px; padding-top: 6px; border-top: 1px solid rgba(33, 33, 33, 0.12); font-size: 9.5px; font-weight: 500; letter-spacing: 0.12em; text-transform: uppercase; color: ${INK}; }
        .hr-tag-t em i { width: 6px; height: 6px; border-radius: 50%; background: ${INK}; }

        /* the floor plan panel: white frosted glass; the floor number in the same pink block as the floor card */
        .hr-panel { position: absolute; z-index: 12; right: var(--gut); top: 50%; width: min(340px, calc(100vw - 28px)); padding: 10px 10px 12px; border-radius: 24px; background: rgba(255, 255, 255, 0.66); color: ${INK};
          border: 1px solid rgba(255, 255, 255, 0.75); -webkit-backdrop-filter: blur(22px) saturate(1.2); backdrop-filter: blur(22px) saturate(1.2);
          --mute: rgba(33, 33, 33, 0.6); --line: rgba(33, 33, 33, 0.12);
          opacity: 0; pointer-events: none; transform: translate(16px, -50%); transition: opacity 0.5s ease, transform 0.7s var(--out); }
        .hr[data-at='plan'] .hr-panel { opacity: 1; pointer-events: auto; transform: translate(0, -50%); }
        .hr-p-head { display: flex; align-items: center; gap: 14px; }
        .hr-p-no { margin: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 74px; height: 74px; flex: none; border-radius: 16px; background: #efded9; }
        .hr-p-no small { font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--mute); }
        .hr-p-no b { margin-top: 4px; font: 500 34px/1 var(--sans); letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
        .hr-panel h2 { margin: 0; font: 500 28px/1 var(--sans); letter-spacing: -0.03em; }
        .hr-p-k { display: block; margin-top: 7px; font-size: 10px; font-weight: 500; letter-spacing: 0.16em; text-transform: uppercase; color: var(--mute); }
        .hr-p-stats { display: grid; grid-template-columns: repeat(3, 1fr); margin: 10px 0 0; padding: 12px 4px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
        .hr-p-stats div { margin: 0; padding: 0 10px; }
        .hr-p-stats div + div { border-left: 1px solid var(--line); }
        .hr-p-stats dd { margin: 0; font: 500 22px/1 var(--sans); letter-spacing: -0.03em; }
        .hr-p-stats dt { margin-top: 5px; font-size: 9px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--mute); }
        .hr-p-copy { margin: 12px 0 0; padding: 0 6px; font-size: 13px; line-height: 1.5; color: var(--mute); }
        .hr-p-lbl { margin: 16px 0 6px; padding: 0 6px; font-size: 9px; font-weight: 500; letter-spacing: 0.18em; text-transform: uppercase; color: var(--mute); }
        .hr-p-rooms { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
        .hr .hr-p-rooms button { width: 100%; display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 10px; border-radius: 14px; text-align: left; font-size: 15px; transition: background 0.3s ease; }
        .hr-p-rooms i { font-style: normal; font-size: 11px; color: var(--mute); font-variant-numeric: tabular-nums; }
        .hr-p-rooms span { flex: 1; letter-spacing: -0.01em; }
        .hr-p-rooms em { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; border: 1px solid rgba(33, 33, 33, 0.22); transition: background 0.3s ease, border-color 0.3s ease; }
        .hr-ar { width: 0.57em; height: 0.67em; fill: currentColor; }
        .hr-p-rooms .hr-ar { width: 9px; height: 10px; transition: transform 0.5s var(--out); }
        .hr .hr-p-rooms button:hover, .hr .hr-p-rooms button.hi { background: #efded9; }
        .hr-p-rooms button:hover em, .hr-p-rooms button.hi em { background: ${INK}; border-color: ${INK}; color: #fff; }
        .hr-p-rooms button:hover .hr-ar, .hr-p-rooms button.hi .hr-ar { transform: rotate(-45deg); }
        .hr-p-foot { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
        .hr-p-foot .sb { display: block; width: 100%; font-size: 13px; }
        .hr-p-foot .sb-content.is-main { justify-content: center; }

        /* in a room */
        .hr-room { position: absolute; inset: auto var(--gut) calc(var(--gut) + env(safe-area-inset-bottom)) var(--gut); z-index: 12; display: flex; align-items: flex-end; gap: 18px; flex-wrap: wrap;
          opacity: 0; pointer-events: none; transform: translateY(10px); transition: opacity 0.5s ease, transform 0.7s var(--out); padding-right: 64px; }
        .hr[data-at='room'] .hr-room { opacity: 1; pointer-events: auto; transform: none; }
        .hr-r-t { display: flex; flex-direction: column; margin: 0 auto 0 0; }
        .hr-r-t small { font-size: 10px; font-weight: 500; letter-spacing: 0.16em; text-transform: uppercase; color: ${BG}; }
        .hr-r-t b { font: 500 clamp(28px, 3vw, 48px)/1 var(--sans); letter-spacing: -0.02em; margin-top: 4px; }
        .hr-r-tabs { display: flex; gap: 6px; padding: 5px; background: rgba(255, 255, 255, 0.55); border: 1px solid rgba(255, 255, 255, 0.7); border-radius: 9999px; -webkit-backdrop-filter: blur(18px) saturate(1.2); backdrop-filter: blur(18px) saturate(1.2); }
        .hr-r-tabs button { padding: 9px 16px !important; border-radius: 9999px; font-size: 13px; color: rgba(33, 33, 33, 0.66) !important; transition: background 0.3s, color 0.3s; }
        .hr-r-tabs button.on { background: ${INK} !important; color: #fff !important; }
        .hr-r-tabs button:not(.on):hover { color: ${INK} !important; }
        .hr .hr-r-back { font-size: 13px; }

        /* the room name that follows the pointer on the plan */
        .hr-rl { position: fixed; left: 0; top: 0; z-index: 11; margin: 0; display: flex; align-items: center; gap: 12px; padding: 6px 14px; border-radius: 9999px; background: rgba(255, 255, 255, 0.7); border: 1px solid rgba(255, 255, 255, 0.75);
          -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); color: ${INK}; font-size: 13px; font-weight: 500; letter-spacing: -0.01em;
          pointer-events: none; opacity: 0; transform: translate3d(var(--x, 0), var(--y, 0), 0); transition: opacity 0.2s ease; white-space: nowrap; }
        .hr-rl.on { opacity: 1; }
        .hr-rl.go { padding: 5px 5px 5px 14px; }
        .hr-rl-n { padding: 4px 0; }
        .hr-rl-a { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: #efded9; }
        .hr-rl-a .hr-ar { width: 9px; height: 10px; }

        .hr[data-at='intro'] .hr-cta { opacity: 0; }
        .hr-cta { transition: opacity 0.9s ease 0.2s; }
        @keyframes hr-vout { to { opacity: 0; filter: blur(5px); transform: translateY(-0.25em); } }
        @keyframes hr-vin { from { opacity: 0; filter: blur(5px); transform: translateY(0.25em); } }

        /* "Welcome to" and the wordmark across the foot of the building */
        .hr-hero { position: absolute; inset: 0; z-index: 8; pointer-events: none; }
        .hr-head { position: absolute; inset: 0; pointer-events: none; }
        /* M PRIME in the middle of the screen, cut where the tower stands so the tower reads in front of it */
        .hr-head .hr-big { position: absolute; left: var(--bx, 50%); top: 50%; transform: translateY(-50%); }
        .hr-head .hr-big:not([style*='--bx']) { transform: translate(-50%, -50%); }
        .hr-big .hr-gap { display: inline-block; width: var(--gap, 0.26em); }
        .hr-head .hr-sub { position: absolute; left: var(--gut); right: var(--gut); text-align: center; bottom: calc(var(--gut) + 36px + env(safe-area-inset-bottom)); }
        .hr-big { display: inline-block; vertical-align: top; margin: 0; padding-top: 0.04em; overflow: hidden; white-space: nowrap;
          font: 400 100px/0.82 'Prata', 'Times New Roman', serif; letter-spacing: 0.02em; padding-left: 0.02em; color: ${BG}; }
        .hr-big span { display: inline-block; transform: translateY(160%); transition: transform 1.2s var(--out); transition-delay: calc(var(--i) * 55ms); }
        .hr.hr-in[data-at='tower'] .hr-big span { transform: none; }
        .hr-sub { margin: 0.35em 0 0; padding-left: 0.32em; overflow: hidden; white-space: nowrap; font: 400 clamp(18px, 1.9vw, 34px)/1 var(--sans); letter-spacing: 0.32em; text-transform: uppercase; color: ${BG}; }
        .hr-sub span { display: inline-block; transform: translateY(160%); transition: transform 1.1s var(--out) 0.45s; }
        .hr.hr-in[data-at='tower'] .hr-sub span { transform: none; }
        .hr:not([data-at='tower']) .hr-sub span { transition-duration: 0.5s; transition-delay: 0s; }
        .hr:not([data-at='tower']) .hr-big span { transition-duration: 0.6s; transition-delay: calc(var(--i) * 25ms); }

        /* the two buttons, bottom right beside the menu */
        /* View our works on the left, Walk through in 360 on the right (clear of the music and menu buttons) */
        /* View our works at the top right, Walk through in 360 at the bottom right (clear of the music and menu buttons) */
        .hr-cta { position: absolute; z-index: 9; inset: 0; pointer-events: none; transition: opacity 0.5s ease; }
        .hr .hr-cta .hr-works { position: absolute; top: calc(var(--gut) + env(safe-area-inset-top)); right: var(--gut); }
        .hr .hr-cta .hr-360 { position: absolute; bottom: calc(var(--gut) + env(safe-area-inset-bottom)); right: calc(var(--gut) + 126px); }
        .hr-cta .sb { pointer-events: auto; }
        .hr[data-at='plan'] .hr-cta .sb, .hr[data-at='room'] .hr-cta .sb, .hr[data-at='fly'] .hr-cta .sb { pointer-events: none; }
        .hr[data-at='plan'] .hr-cta, .hr[data-at='room'] .hr-cta, .hr[data-at='fly'] .hr-cta { opacity: 0; pointer-events: none; }

        /* the intro plays first; the chrome arrives as it settles */
        .hr[data-at='intro'] .hr-bar { opacity: 0; transform: translateY(-8px); }

        /* the loader: ink, the wordmark and a counter */
        .hr-ld { position: absolute; inset: 0; z-index: 40; overflow: hidden; background: ${BG}; }
        .hr-ld.covered { background: transparent; }
        .hr-ld.gone { display: none; }
        html.hm-loading .mpc-launch, html.hm-loading .mpc-hello { opacity: 0 !important; pointer-events: none !important; }
        .hr-l-arch { position: absolute; top: -40px; bottom: -40px; left: -50%; right: -50%; background: ${INK}; border-radius: 50% / 299px; will-change: transform; transform: translateY(calc(100% + 40px)); }
        .hr-l-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; mix-blend-mode: difference; pointer-events: none; }
        .hr-l-mask { display: block; overflow: hidden; }
        .hr-l-mask > span { display: block; transform: translateY(130%); }
        .hr-l-word { font: 500 clamp(64px, 9.6vw, 180px)/0.8 var(--sans); letter-spacing: 0.015em; padding: 0.06em 0.04em 0; }
        .hr-l-mask-sub { margin-top: 0.4em; }
        .hr-l-mask-kick { margin-bottom: 1.1em; }
        .hr-l-kick { font: 500 clamp(13px, 1.1vw, 20px)/1.2 var(--sans); letter-spacing: 0.32em; padding-left: 0.32em; text-transform: uppercase; }
        .hr-l-sub { position: relative; font: 400 clamp(20px, 2.2vw, 40px)/1 var(--sans); letter-spacing: 0.32em; padding-left: 0.32em; }
        .hr-l-sub.is-glitch { clip-path: polygon(0 0, 100% 0, 100% 42%, 0 42%, 0 58%, 100% 58%, 100% 100%, 0 100%); }
        .hr-l-sub.is-glitch::after { content: attr(data-text); position: absolute; left: 0.32em; top: 0; clip-path: inset(42% 0 42% 0); transform: translateX(6px); }
        .hr-l-count { position: absolute; left: 50%; bottom: 28px; transform: translateX(-50%); color: #fff; mix-blend-mode: difference; }
        .hr-ld-n { font: 400 12px/1.2 var(--sans); letter-spacing: 0.04em; visibility: hidden; font-variant-numeric: tabular-nums; }

        /* the site's button (as on the project pages): an outlined pill whose fill rises on hover */
        :is(.hr, .hv, .mpj, .ps) .sb { --t: #fff; --ht: ${INK}; --hf: #fff; --bg: ${INK}; position: relative; display: inline-block; border-radius: 9999px; background: var(--bg); overflow: hidden; isolation: isolate; text-decoration: none; -webkit-mask-image: -webkit-radial-gradient(white, black); font-size: clamp(14px, 1vw, 38px); }
        :is(.hr, .hv, .mpj, .ps) .sb-fill { position: absolute; inset: 0; z-index: 0; background: var(--hf); border-radius: inherit; transform: translateY(120%); transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        :is(.hr, .hv, .mpj, .ps) .sb-inner { position: relative; z-index: 1; display: block; overflow: hidden; padding: calc(0.95em - 3px) 1.5em; margin: 2px 0 3px; }
        :is(.hr, .hv, .mpj, .ps) .sb-content { display: flex; align-items: center; gap: 0.55em; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        :is(.hr, .hv, .mpj, .ps) .sb-content.is-clone { position: absolute; inset: 0; justify-content: center; transform: translateY(-120%); }
        :is(.hr, .hv, .mpj, .ps) .sb-text { color: var(--t); font: 400 1.05em/0.9em var(--sans); white-space: nowrap; }
        :is(.hr, .hv, .mpj, .ps) .sb-icon { width: 0.57em; height: 0.67em; fill: var(--t); transition: transform 0.8s cubic-bezier(0.87, 0, 0.13, 1); }
        :is(.hr, .hv, .mpj, .ps) .is-clone .sb-text { color: var(--ht); }
        :is(.hr, .hv, .mpj, .ps) .is-clone .sb-icon { fill: var(--ht); transform: translateX(-1.8em); }
        :is(.hr, .hv, .mpj, .ps) .sb:hover .sb-fill { transform: translateY(0); }
        :is(.hr, .hv, .mpj, .ps) .sb:hover .is-main { transform: translateY(250%); }
        :is(.hr, .hv, .mpj, .ps) .sb:hover .is-main .sb-icon { transform: translateX(200%); }
        :is(.hr, .hv, .mpj, .ps) .sb:hover .is-clone { transform: translateY(0); }
        :is(.hr, .hv, .mpj, .ps) .sb:hover .is-clone .sb-icon { transform: translateX(0); }
        .hr .sb.hr-works { --bg: ${BG}; --t: ${INK}; --hf: ${INK}; --ht: #fff; border: 1px solid ${BG}; }
        .hr .sb.hr-sb-main { --bg: ${BG}; --t: ${INK}; --hf: ${INK}; --ht: #fff; border: 1px solid ${INK}; }
        .hr .sb.hr-sb-line { --bg: transparent; --t: ${INK}; --hf: ${INK}; --ht: #fff; border: 1px solid rgba(33, 33, 33, 0.55); }
        .hr .sb.hr-360 { --bg: transparent; --t: #fff; --hf: #fff; --ht: ${INK}; border: 1px solid rgba(255, 255, 255, 0.8); }

        @media (max-width: 820px) {
          .hr-panel { top: auto; bottom: calc(12px + env(safe-area-inset-bottom)); right: 12px; left: 12px; width: auto; transform: translateY(16px); padding: 18px; }
          .hr[data-at='plan'] .hr-panel { transform: none; }
          .hr-panel h2 { font-size: 24px; }
          .hr-p-no { width: 60px; height: 60px; }
          .hr-p-no b { font-size: 28px; }
          .hr-p-lbl { display: none; }
          .hr-p-foot .sb { font-size: 12px; }
          .hr-p-copy { display: none; }
          .hr-r-tabs { order: 3; width: 100%; overflow-x: auto; }
          .hr-room { padding-right: 0; bottom: calc(var(--gut) + 64px + env(safe-area-inset-bottom)); }
          .hr .hr-cta .hr-360 { right: auto; left: var(--gut); bottom: calc(var(--gut) + 44px + env(safe-area-inset-bottom)); }
          .hr-cta .sb { font-size: 13px; }
          .hr-head .hr-sub { bottom: calc(var(--gut) + 92px + env(safe-area-inset-bottom)); }
        }
        @media (prefers-reduced-motion: reduce) { .hr *, .hr *::before, .hr *::after { animation: none !important; transition: none !important; } }
      `}</style>
    </div>
    </div>
  );
}
