/*
 * Outside the Residence, before the walk in (the home page):
 *   - birds: a loose flock of 2 to 5 crossing the night sky now and then, silhouettes against the moonlight (from the
 *     earlier painting home page, public/assets/scripts/home-hero.js);
 *   - birdsong: the forest birds ambience (Mixkit, free licence; /assets/audio/forest-birds.webm), looped softly. It
 *     fades as the visitor walks in and is gone inside the house, where the Residence's own music takes over
 *     (js/approach.js starts it as the tour opens). A browser allows sound only after a click, a tap or a key on the
 *     page, so until then it waits. The sound button (bottom left) turns it off and on with the music;
 *   - a scroll hint, bottom centre, a moment after the page opens: a small hand on a mouse whose wheel rolls. It stays
 *     about four seconds, and goes sooner if the visitor scrolls.
 * It reads how far the walk has gone from the approach's --p, and whether the tour is open from its is-leaving class.
 */
const root = document.getElementById('approach');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (root) {
  const progress = () => parseFloat(getComputedStyle(root).getPropertyValue('--p')) || 0;
  const inside = () => root.classList.contains('is-leaving');
  const musicOff = () => { const r = window.__residence; return !!(r && r.music && r.music.on === false); };
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* ---------- the scroll hint ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .od-hint{position:absolute;left:50%;bottom:clamp(104px,14vh,140px);z-index:6;display:flex;flex-direction:column;align-items:center;gap:10px;
    transform:translate(-50%,10px);opacity:0;pointer-events:none;color:#fbf8ee;transition:opacity .9s ease,transform .9s cubic-bezier(.16,1,.3,1)}
  .od-hint.is-in{opacity:1;transform:translate(-50%,0)}
  .od-hint.is-gone{opacity:0;transform:translate(-50%,-8px);transition-duration:.5s}
  .od-hint__icon{position:relative;width:46px;height:46px}
  .od-hint__mouse{position:absolute;left:8px;top:2px;width:22px;height:34px;border:1.6px solid rgba(251,248,238,.9);border-radius:12px}
  .od-hint__wheel{position:absolute;left:50%;top:6px;width:3px;height:7px;margin-left:-1.5px;border-radius:2px;background:#fbf8ee;animation:od-wheel 1.8s cubic-bezier(.65,0,.35,1) infinite}
  .od-hint__hand{position:absolute;left:19px;top:16px;width:24px;height:28px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.35));animation:od-hand 1.8s cubic-bezier(.65,0,.35,1) infinite}
  .od-hint__text{font:500 10px/1 Geist,system-ui,sans-serif;letter-spacing:.3em;text-transform:uppercase;opacity:.85;text-shadow:0 1px 8px rgba(0,0,0,.45)}
  @keyframes od-wheel{0%{transform:translateY(0);opacity:1}60%{transform:translateY(9px);opacity:0}61%{transform:translateY(0);opacity:0}100%{opacity:1}}
  @keyframes od-hand{0%,100%{transform:translateY(0)}50%{transform:translateY(4px)}}
  .od-hint__swipe{position:absolute;inset:0}
  .od-hint__trail{position:absolute;left:50%;top:4px;width:2px;height:30px;margin-left:-1px;border-radius:2px;background:linear-gradient(to top,rgba(251,248,238,0),rgba(251,248,238,.85));transform-origin:50% 100%;animation:od-trail 1.8s cubic-bezier(.65,0,.35,1) infinite}
  .od-hint__finger{position:absolute;left:11px;top:14px;width:24px;height:28px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.35));animation:od-swipe 1.8s cubic-bezier(.65,0,.35,1) infinite}
  @keyframes od-swipe{0%{transform:translateY(10px);opacity:0}15%{opacity:1}60%{transform:translateY(-10px);opacity:1}80%,100%{transform:translateY(-10px);opacity:0}}
  @keyframes od-trail{0%,15%{transform:scaleY(0);opacity:0}60%{transform:scaleY(1);opacity:1}85%,100%{transform:scaleY(1);opacity:0}}
  @media (prefers-reduced-motion:reduce){.od-hint__wheel,.od-hint__hand,.od-hint__finger,.od-hint__trail{animation:none}}`;
  document.head.appendChild(css);
  const hint = document.createElement('div');
  hint.className = 'od-hint'; hint.setAttribute('aria-hidden', 'true');
  // touch screens: a finger swiping up; with a mouse: the hand on a mouse whose wheel rolls
  const touch = matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && !matchMedia('(pointer: fine)').matches);
  const HAND = '<path fill="#fbf8ee" stroke="rgba(20,14,10,.55)" stroke-width="1" stroke-linejoin="round" d="M8.2 1.8c1.1 0 1.9.9 1.9 1.9v8.1l.9-.1V9.9c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v1.8h.6v-.9c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v1.5h.4c1 0 1.8.8 1.8 1.8v5.2c0 4.4-3.5 7.9-7.9 7.9h-1.3c-2.4 0-4.6-1.2-6-3.1L1.9 17.4c-.6-.8-.4-1.9.4-2.5.8-.6 1.9-.5 2.5.3l1.5 1.9V3.7c0-1 .8-1.9 1.9-1.9z"/>';
  if (touch) hint.innerHTML =
    '<div class="od-hint__icon"><span class="od-hint__swipe"><span class="od-hint__trail"></span><svg class="od-hint__finger" viewBox="0 0 24 28">' + HAND + '</svg></span></div>' +
    '<span class="od-hint__text">Swipe up</span>';
  else hint.innerHTML =
    '<div class="od-hint__icon"><span class="od-hint__mouse"><span class="od-hint__wheel"></span></span>' +
    '<svg class="od-hint__hand" viewBox="0 0 24 28"><path fill="#fbf8ee" stroke="rgba(20,14,10,.55)" stroke-width="1" stroke-linejoin="round" d="M8.2 1.8c1.1 0 1.9.9 1.9 1.9v8.1l.9-.1V9.9c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v1.8h.6v-.9c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v1.5h.4c1 0 1.8.8 1.8 1.8v5.2c0 4.4-3.5 7.9-7.9 7.9h-1.3c-2.4 0-4.6-1.2-6-3.1L1.9 17.4c-.6-.8-.4-1.9.4-2.5.8-.6 1.9-.5 2.5.3l1.5 1.9V3.7c0-1 .8-1.9 1.9-1.9z"/></svg></div>' +
    '<span class="od-hint__text">Scroll</span>';
  root.appendChild(hint);
  let hintShown = false, hintGone = false;
  // a moment after the page's own words have come in (after the welcome, js/approach.js)
  (function waitWords() {
    // shown soon after the words come in, then it steps away on its own after a few seconds (or at the first scroll)
    if (root.classList.contains('is-revealed')) return void setTimeout(() => {
      if (hintGone) return;
      hint.classList.add('is-in'); hintShown = true;
      setTimeout(() => { if (!hintGone) { hintGone = true; hint.classList.add('is-gone'); } }, 4000);
    }, 1200);
    setTimeout(waitWords, 200);
  })();

  /* ---------- birdsong ---------- */
  const song = (() => {
    const SRC = '/assets/audio/forest-birds.webm', VOL = 0.45;
    let ctx = null, out = null, buffer = null, loading = null, node = null;
    const make = () => {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
      return ctx;
    };
    const load = () => {
      if (buffer || loading) return loading;
      loading = fetch(SRC).then((r) => r.arrayBuffer())
        .then((b) => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej)))
        .then((d) => { buffer = d; return d; })
        .catch(() => { loading = null; });
      return loading;
    };
    const begin = () => {
      if (node || !buffer || !ctx || ctx.state !== 'running') return;
      node = ctx.createBufferSource(); node.buffer = buffer; node.loop = true;
      node.connect(out); node.start(0, Math.random() * Math.max(0, buffer.duration - 20));
    };
    // try at once (some browsers allow it on a site already visited), and again at the first click, tap or key
    const unlock = () => {
      if (!make()) return;
      if (ctx.state === 'suspended') ctx.resume().then(() => { const p = load(); if (p) p.then(begin); }).catch(() => {});
      else { const p = load(); if (p) p.then(begin); }
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, unlock, { passive: true }));
    unlock();
    return {
      // the level follows the walk: full outside, fading on the way in, nothing inside
      level(v) { if (!out) return; out.gain.setTargetAtTime(v * VOL, ctx.currentTime, 0.4); },
    };
  })();

  /* ---------- birds ---------- */
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  const film = root.querySelector('.approach__film');
  if (film) film.insertAdjacentElement('afterend', cv); else root.prepend(cv);
  const cx = cv.getContext('2d');
  let W = 0, H = 0;
  const size = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size(); addEventListener('resize', size);
  const rnd = (a, b) => a + Math.random() * (b - a);
  let flock = [], nextFlock = performance.now() + 1800, last = 0;
  const newFlock = () => {
    const n = 2 + Math.floor(Math.random() * 4), dir = Math.random() < 0.5 ? 1 : -1;
    const y0 = rnd(0.07, 0.26) * H, speed = rnd(55, 85), s0 = rnd(0.8, 1.25);
    flock = [];
    for (let i = 0; i < n; i++) {
      flock.push({
        x: dir > 0 ? -60 - i * rnd(26, 46) : W + 60 + i * rnd(26, 46), y: y0 + rnd(-26, 26) + i * rnd(-6, 10),
        v: speed * rnd(0.92, 1.08) * dir, s: s0 * rnd(0.75, 1.15) * Math.min(1.3, W / 1200 + 0.35),
        ph: rnd(0, 6.28), rate: rnd(7.5, 9.5), bob: rnd(0, 6.28), glide: 0,
      });
    }
  };
  const drawBird = (b, t) => {
    if (b.glide > 0) b.glide -= 1 / 60; else if (Math.random() < 0.004) b.glide = rnd(0.6, 1.4);
    const flap = b.glide > 0 ? 0.25 : Math.sin(b.ph + t * b.rate);
    const s = 12 * b.s, up = flap * 7.5 * b.s, y = b.y + Math.sin(t * 1.3 + b.bob) * 4;
    cx.save(); cx.translate(b.x, y); if (b.v < 0) cx.scale(-1, 1);
    cx.beginPath();
    cx.moveTo(-s, -up);
    cx.quadraticCurveTo(-s * 0.45, -up * 0.2 - 2 * b.s, 0, 0);
    cx.quadraticCurveTo(s * 0.45, -up * 0.2 - 2 * b.s, s, -up);
    cx.quadraticCurveTo(s * 0.45, -up * 0.2 + 0.4 * b.s, 0, 1.6 * b.s);
    cx.quadraticCurveTo(-s * 0.45, -up * 0.2 + 0.4 * b.s, -s, -up);
    cx.fillStyle = 'rgba(14,10,8,.85)';
    cx.fill();
    cx.restore();
  };

  /* ---------- one loop for all three ---------- */
  const frame = (now) => {
    requestAnimationFrame(frame);
    const p = progress(), isIn = inside();
    // hint: gone at the first scroll
    if (!hintGone && p > 0.004) { hintGone = true; hint.classList.add('is-gone'); }
    // song: full outside, fading on the walk in, silent inside or when the sound is off
    song.level(isIn || musicOff() ? 0 : 1 - ss(0.06, 0.55, p));
    // birds: over the night sky, leaving as the film carries the visitor in
    const a = isIn || reduce ? 0 : 1 - ss(0.05, 0.3, p);
    cv.style.opacity = a.toFixed(3);
    if (document.hidden || a <= 0.001) { last = now; return; }
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const t = now / 1000;
    cx.clearRect(0, 0, W, H);
    if (!flock.length && now > nextFlock) newFlock();
    let out = 0;
    for (const b of flock) { b.x += b.v * dt; drawBird(b, t); if ((b.v > 0 && b.x > W + 80) || (b.v < 0 && b.x < -80)) out++; }
    if (flock.length && out === flock.length) { flock = []; nextFlock = now + rnd(4500, 10000); }
  };
  requestAnimationFrame(frame);
}
