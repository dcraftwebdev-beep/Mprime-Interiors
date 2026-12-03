/*
 * The approach: the Residence seen from its garden at golden hour, and a scroll that walks you up to the curved glass,
 * through it, and into the Living Hall, where the 360 tour (js/residence.js) takes over.
 *
 * The walk is a film (pano/approach/f-000.webp …, made from one 10 s camera move that ends on the Living Hall's opening
 * view). The page does not scroll: the wheel, a swipe or the keys move the film's playhead, with a little weight, forward
 * and back. Reaching the end, the last frame fades into the live room and the tour begins.
 *
 * Frames are kept as compressed files and decoded only around the playhead, so memory stays small.
 * Remove this script (and #approach in index.html) to go back to the cream welcome.
 */
import { hoverSound } from './site-button.js?v=5';   // the site's hover sound, for the footer's buttons
const $ = (s) => document.querySelector(s);
const root = $('#approach');
const cv = $('#approachFilm');
const cx = cv.getContext('2d');
const body = document.body;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// phones, tablets and data-saver: a lighter film (every second frame, 960 px wide: about 2 MB instead of 11 MB)
const LIGHTWEIGHT = matchMedia('(max-width: 1024px), (pointer: coarse)').matches || !!(navigator.connection && navigator.connection.saveData);
const ALL = Number(root.dataset.frames || 0);
const FRAMES = LIGHTWEIGHT ? Math.floor((ALL - 1) / 2) + 1 : ALL;
const SRC = (i) => LIGHTWEIGHT
  ? `pano/approach/m/f-${String(Math.min(ALL - 1, i * 2)).padStart(3, '0')}.webp?v=1`
  : `pano/approach/f-${String(i).padStart(3, '0')}.webp?v=2`;  // ?v: the film's version (2: the walk from the day picture)
const LIGHT = 0.12;          // the first part of the scroll: the house at night fades into the film's first frame (the same house by day), then the walk begins
const STEPS = 4400;          // wheel units for the whole walk (a calm, long scroll: about 40 notches of a mouse wheel)
const END = 0.985;           // where the walk hands over to the room

let target = 0, shown = 0, done = false, started = false;
const blobs = new Array(FRAMES), bitmaps = new Map(), pending = new Set();
let drawnIndex = -1;

/* ---------- loading: the first frame first (it is the opening picture), then the rest in order ---------- */
async function fetchFrame(i) {
  if (blobs[i] || pending.has('f' + i)) return;
  pending.add('f' + i);
  try { blobs[i] = await (await fetch(SRC(i))).blob(); } catch (e) {}
  pending.delete('f' + i);
}
/* the house at night: the opening picture. It is cropped exactly as the film was made from the day picture (the middle
   16:9 of it), so the two lie on top of each other and only the light changes. */
let night = null;
async function loadNight() {
  try {
    const img = new Image(); img.src = 'pano/approach/exterior-night.webp'; await img.decode();
    const h = img.naturalHeight, w = Math.round(h * 16 / 9), x0 = Math.round((img.naturalWidth - w) / 2);
    night = await createImageBitmap(img, x0, 0, w, h);
  } catch (e) {}
}
async function loadAll() {
  await Promise.all([loadNight(), fetchFrame(0)]);
  // the first frame decoded before anything is shown, so the page never opens on an empty ground
  if (blobs[0] && !bitmaps.has(0)) { try { bitmaps.set(0, await createImageBitmap(blobs[0])); } catch (e) {} }
  draw(true);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  root.classList.add('is-ready');
  const fl = document.getElementById('firstLoad'); if (fl) fl.classList.add('is-gone');   // the first-load cover lifts once the house is drawn   // the first-load cover lifts once the house is drawn
  for (let i = 1; i < FRAMES; i += 6) await Promise.all([0, 1, 2, 3, 4, 5].map((k) => i + k < FRAMES ? fetchFrame(i + k) : null));
}
async function want(i) {   // a decoded frame for i, and a few around it
  for (const k of [i, i + 1, i + 2, i - 1, i + 3]) {
    if (k < 0 || k >= FRAMES || bitmaps.has(k) || pending.has('b' + k) || !blobs[k]) continue;
    pending.add('b' + k);
    createImageBitmap(blobs[k]).then((b) => { bitmaps.set(k, b); pending.delete('b' + k); trim(i); }).catch(() => pending.delete('b' + k));
  }
}
function trim(i) {         // keep only the frames near the playhead
  for (const [k, b] of bitmaps) if (Math.abs(k - i) > 10) { b.close && b.close(); bitmaps.delete(k); }
}
function nearest(i) {
  if (bitmaps.has(i)) return i;
  for (let d = 1; d < 30; d++) { if (bitmaps.has(i - d)) return i - d; if (bitmaps.has(i + d)) return i + d; }
  return -1;
}

/* ---------- drawing: cover the screen, like background-size: cover ---------- */
let W = 0, H = 0, dpr = 1;
function size() {
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  drawnIndex = -1; draw(true);
}
addEventListener('resize', size);
let drawnAt = -1;
function paint(b, alpha) {
  const s = Math.max(cv.width / b.width, cv.height / b.height), w = b.width * s, h = b.height * s;
  cx.globalAlpha = alpha;
  cx.drawImage(b, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
  cx.globalAlpha = 1;
}
function draw(force) {
  // the film is kept at 12 pictures a second: between two of them the next one is blended over, so the walk stays smooth
  const film = Math.min(1, Math.max(0, (shown - LIGHT) / (1 - LIGHT)));
  const at = film * (FRAMES - 1), i = Math.min(FRAMES - 1, Math.floor(at)), f = at - i;
  want(i);
  const nightA = night ? 1 - Math.min(1, Math.max(0, shown / LIGHT)) ** 1.2 : 0;
  const key = at + nightA * 1000;
  if (!force && Math.abs(key - drawnAt) < 0.004) return;
  const a = bitmaps.get(i), b = bitmaps.get(i + 1);
  if (a) {
    paint(a, 1);
    if (b && f > 0.01) paint(b, f);
    if (nightA > 0.001) paint(night, nightA);
    drawnIndex = i; drawnAt = key;
  } else {
    const k = nearest(i);
    if (k < 0) return;
    paint(bitmaps.get(k), 1); drawnIndex = k;
  }
}

/* ---------- input: the wheel, a swipe and the keys move the playhead ---------- */
function nudge(units) {
  if (done || !started) return;
  target = Math.min(1, Math.max(0, target + units / STEPS));
  sound();
}
addEventListener('wheel', (e) => { if (!done) { e.preventDefault(); nudge(e.deltaY * (e.deltaMode === 1 ? 32 : 1)); } }, { passive: false });
let ty = null;
addEventListener('touchstart', (e) => { if (!done) ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', (e) => { if (done || ty == null) return; const y = e.touches[0].clientY; nudge((ty - y) * 2.2); ty = y; e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => {
  if (done) return;
  const step = { ArrowDown: 120, PageDown: 420, ' ': 420, ArrowUp: -120, PageUp: -420, End: STEPS, Home: -STEPS }[e.key];
  if (step) { e.preventDefault(); nudge(step); }
});
// "Scroll to step inside" can also be clicked: it plays the walk to the end
{ const hint = $('#approachHint'); if (hint) hint.addEventListener('click', () => { if (started && !done) target = 1; sound(); }); }

/* Outside, the birds sing (js/outdoors.js). The music begins once the visitor is inside the house, as the tour opens
   (and the browser allows sound: after a click or a key on the page; a scroll alone does not count). */
let soundOn = false, inside = false;
function sound() {
  if (soundOn || !inside) return;
  const r = window.__residence;
  if (r && r.music && navigator.userActivation && navigator.userActivation.hasBeenActive) { soundOn = true; try { r.music.start(); } catch (e) {} }
}
addEventListener('pointerdown', () => setTimeout(sound, 0), { passive: true });
addEventListener('keydown', () => setTimeout(sound, 0));

/* The footer of the site's pages, on the night picture and the walk: the sound button bottom left (the welcome's
   music, on and off), the M Prime World button in the middle, the year on the right. */
{
  for (const b of root.querySelectorAll('.apf-sound, .apf-world')) b.addEventListener('mouseenter', hoverSound);
  const btn = $('#approachSound');
  if (btn) {
    const sync = () => { const r = window.__residence; const on = !r || !r.music || r.music.on; btn.classList.toggle('is-off', !on); btn.setAttribute('aria-pressed', String(on)); };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = window.__residence; if (!r || !r.music) return;
      r.music.toggle(); sync();
      const top = document.getElementById('soundBtn'); if (top) top.setAttribute('aria-pressed', String(r.music.on));
    });
    setTimeout(sync, 300);
  }
}

/* ---------- the loop ---------- */
function frame() {
  if (done) return;
  shown += (target - shown) * (reduced ? 1 : 0.075);
  if (Math.abs(target - shown) < 0.0005) shown = target;
  root.style.setProperty('--p', shown.toFixed(4));
  // the house at night, turning to day with the first touch of scroll, then the stills give way to the walk in
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  root.style.setProperty('--day', '0'); root.style.setProperty('--scene', '0');
  root.classList.toggle('is-moving', shown > 0.01);
  root.classList.toggle('is-walk', shown > 0.09);
  if (shown > 0.09) primeTour();
  root.classList.toggle('is-walk-out', shown > 0.34);   // …and the walk's words leave a little way into the walk, before the glass   // the words change once, in the same place, as the night turns into the film
  draw(false);
  if (shown >= END) return handOver();
  requestAnimationFrame(frame);
}

/* ---------- the real tour (#realTour): its frame starts loading once the walk begins, so it is ready at the glass ---------- */
const tour = document.getElementById('realTour');
function primeTour() {
  if (!tour || tour.dataset.primed) return;
  tour.dataset.primed = '1';
  const f = document.createElement('iframe');
  f.src = tour.dataset.src; f.title = 'M Prime 360 tour'; f.allow = 'fullscreen; gyroscope; accelerometer; xr-spatial-tracking'; f.allowFullscreen = true;
  tour.querySelector('.rt__frame').appendChild(f);
}
if (tour) tour.querySelector('.rt__back').addEventListener('click', () => walkOut());

/* ---------- the hand-over: the last frame fades into the live room, and the tour begins ---------- */
let entries = 0;
async function handOver() {
  done = true;
  if (tour) { primeTour(); tour.classList.add('is-on'); }   // M Prime's real 360 tour takes the place of the rendered room
  else { const r = window.__residence; if (r) { if (entries++ === 0) await r.enterDirect(); else r.resetView(); } }   // the second time in, the room is already there
  root.classList.add('is-leaving');
  root.setAttribute('aria-hidden', 'true');
  inside = true; sound();   // inside the house: the music begins
}

/* ---------- walking back out: scrolling up from the room's opening view plays the walk backwards ---------- */
function walkOut() {
  const r = window.__residence;
  if (tour) tour.classList.remove('is-on');
  else if (r) r.resetView();
  shown = END - 0.002; target = END - 0.06;   // just short of the hand-over, already heading back
  drawnAt = -1; draw(true);
  root.removeAttribute('aria-hidden');
  root.classList.remove('is-leaving');
  done = false;
  requestAnimationFrame(frame);
}
addEventListener('wheel', (e) => {
  const r = window.__residence;
  if (!done || e.deltaY >= 0 || !r || !r.canReverse()) return;
  e.preventDefault(); e.stopImmediatePropagation();   // (before the room's own wheel, which would zoom in)
  walkOut();
}, { passive: false, capture: true });
addEventListener('keydown', (e) => {
  const r = window.__residence;
  if (done && (e.key === 'ArrowUp' || e.key === 'PageUp') && r && r.canReverse()) { e.preventDefault(); walkOut(); }
}, true);

/* ---------- start ---------- */
body.classList.add('has-approach');
size();
loadAll().then(async () => {
  requestAnimationFrame(frame);
  if (window.__mpBuild) await window.__mpBuild;   // the build opening (js/build.js) first, then the welcome and the walk
  welcome().then(() => {
    requestAnimationFrame(() => root.classList.add('is-revealed'));
    setTimeout(() => { started = true; }, reduced ? 0 : 900);
  });
});

/* ---------- the welcome: "Welcome to M Prime Interiors" and a line, then the page's own words ----------
   Shown on the first visit of a session (not again each time the visitor comes back home). A click, a key or a scroll
   moves straight on. */
function welcome() {
  let seen = false;
  try { seen = !!sessionStorage.getItem('mp-welcomed-home'); sessionStorage.setItem('mp-welcomed-home', '1'); } catch (e) {}
  if (seen || reduced) return Promise.resolve();
  const el = document.createElement('div');
  el.className = 'approach__welcome';
  el.setAttribute('role', 'status');
  const name = 'Step into the light.';
  // a two-line title, like the page's own: "Step into" on the first line, "the light." on the second
  let i = 0;
  const word = (w) => '<span class="w">' + [...w].map((c) => '<span class="ch" style="--i:' + (i++) + '">' + c + '</span>').join('') + '</span>';
  el.innerHTML =
    '<div class="aw-box">' +
    '<p class="aw-kicker">Welcome to M Prime. Glad you&rsquo;re here.</p>' +
    '<p class="aw-name" aria-label="' + name + '">' + word('Step') + ' ' + word('into') + '<br>' + word('the') + ' ' + word('light.') + '</p>' +
    '<span class="aw-rule" aria-hidden="true"></span>' +
    '<p class="aw-line">Architects, builders and interior designers in Madurai. We turn your imagination into a home, with fine craftsmanship and care that brings you back again and again.</p>' +
    '</div>' +
    '<span class="aw-skip" aria-hidden="true">Click or scroll to enter</span>';
  root.appendChild(el);
  return new Promise((done) => {
    let over = false;
    const finish = () => {
      if (over) return; over = true;
      ['wheel', 'pointerdown', 'keydown', 'touchstart'].forEach((t) => removeEventListener(t, finish, true));
      root.classList.add('is-welcome-out');
      setTimeout(done, 650);                         // the page's own words come in, in the same place, as the welcome fades
      setTimeout(() => { root.classList.remove('is-welcome', 'is-welcome-out'); el.remove(); }, 1300);
    };
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-welcome')));
    setTimeout(finish, 7000);                         // a good long moment to read it
    setTimeout(() => ['wheel', 'pointerdown', 'keydown', 'touchstart'].forEach((t) => addEventListener(t, finish, { capture: true, passive: true })), 600);
  });
}

/* ---------- the title, a little liquid under the pointer (as on the home page), and once by itself after it appears ---------- */
{
  const title = root.querySelector('.approach__title');
  const svgNS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(svgNS, 'svg');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  defs.innerHTML = '<filter id="approachLiquid" x="-10%" y="-20%" width="120%" height="140%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.011 0.028" numOctaves="2" seed="4"/>' +
    '<feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
  root.appendChild(defs);
  const turb = defs.querySelector('feTurbulence'), disp = defs.querySelector('feDisplacementMap');
  let amount = 0, goal = 0, lx = 0, ly = 0, raf = 0, teaseUntil = 0;
  const t0 = performance.now();
  function tick(now) {
    amount += (goal - amount) * 0.08;
    goal *= now < teaseUntil ? 0.985 : 0.92;
    const t = (now - t0) / 1000;
    turb.setAttribute('baseFrequency', (0.011 + 0.003 * Math.sin(t * 0.7)).toFixed(4) + ' ' + (0.028 + 0.006 * Math.cos(t * 0.5)).toFixed(4));
    disp.setAttribute('scale', amount.toFixed(2));
    if (amount > 0.05 || goal > 0.05) raf = requestAnimationFrame(tick);
    else { raf = 0; disp.setAttribute('scale', '0'); title.classList.remove('is-liquid'); }
  }
  const pulse = (g) => { if (done) return; goal = Math.max(goal, g); title.classList.add('is-liquid'); if (!raf) raf = requestAnimationFrame(tick); };
  title.addEventListener('pointermove', (e) => {
    const speed = Math.min(60, Math.hypot(e.clientX - lx, e.clientY - ly)); lx = e.clientX; ly = e.clientY;
    pulse(Math.min(22, 6 + speed * 0.5));
  });
  title.addEventListener('pointerenter', (e) => { lx = e.clientX; ly = e.clientY; pulse(10); });
  if (!reduced) {
    setTimeout(() => { teaseUntil = performance.now() + 5200; pulse(18); }, 3200);
    setTimeout(() => pulse(16), 4600); setTimeout(() => pulse(13), 6000); setTimeout(() => pulse(10), 7300);
  }
}
