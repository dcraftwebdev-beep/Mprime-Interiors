/*
 * The site's pill button (the contact page's buttons, public/assets/scripts/theme.js, class y), without GSAP or svg.js.
 *
 * Markup: <a class="mbtn" data-variant="light|card" href="…">Label</a>. This builds the same pieces the site builds:
 *   - an SVG with a filled rect (the white body) and a border rect revealed through a mask of three growing strips,
 *     so on hover the outline draws itself from the top centre, round the right, along the bottom and up the left,
 *     with the site's timings (0.25 s expo.in, 0.12 s, 0.12 s, 0.1 s, 0.25 s expo.out), and undraws on leave;
 *   - the label twice: on hover the first slides down out of sight and the copy drops in from above
 *     (expo.inOut, 0.6 s and 0.8 s), the arrow sliding the same way.
 */
const NS = 'http://www.w3.org/2000/svg';
const ARROW = '<svg class="mbtn__icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z"/></svg>';
const expoIn = (t) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10));
const expoOut = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
const expoInOut = (t) => (t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2);
const lin = (t) => t;

function el(name, attrs) { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }

/** a paused timeline of steps [{at, dur, ease, set(k)}] that plays forward and reverses, like a GSAP timeline */
class Timeline {
  constructor(steps) { this.steps = steps; this.total = Math.max(...steps.map((s) => s.at + s.dur)); this.t = 0; this.dir = 0; this.raf = 0; this.render(); }
  play() { this.dir = 1; this.run(); }
  reverse() { this.dir = -1; this.run(); }
  run() {
    if (this.raf) return;
    let last = performance.now();
    const tick = (now) => {
      this.t = Math.min(this.total, Math.max(0, this.t + this.dir * (now - last) / 1000)); last = now;
      this.render();
      if ((this.dir > 0 && this.t < this.total) || (this.dir < 0 && this.t > 0)) this.raf = requestAnimationFrame(tick);
      else this.raf = 0;
    };
    this.raf = requestAnimationFrame(tick);
  }
  render() { for (const s of this.steps) s.set(s.ease(Math.min(1, Math.max(0, (this.t - s.at) / s.dur)))); }
}

/* The site's hover sound: the same half second the main site plays on its buttons ("hover" in
   /assets/audio/audio.webm, at 37.6 s). Silent until the visitor has clicked or pressed a key (a browser's rule), and
   while the Residence's sound is turned off. */
const HOVER = { src: '/assets/audio/audio.webm', at: 37.6, len: 0.5, vol: 0.5 };
let hoverCtx = null, hoverBuf = null, hoverLoading = null;
export function hoverSound() {
  try {
    if (!(navigator.userActivation && navigator.userActivation.hasBeenActive)) return;
    const r = window.__residence;
    if (r && r.music && r.music.on === false) return;
    if (!hoverCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; hoverCtx = new AC(); }
    if (hoverCtx.state === 'suspended') hoverCtx.resume();
    const play = () => {
      if (!hoverBuf) return;
      const s = hoverCtx.createBufferSource(), g = hoverCtx.createGain();
      s.buffer = hoverBuf; g.gain.value = HOVER.vol; s.connect(g).connect(hoverCtx.destination);
      s.start(0, HOVER.at, HOVER.len);
    };
    if (hoverBuf) return play();
    if (!hoverLoading) hoverLoading = fetch(HOVER.src).then((x) => x.arrayBuffer()).then((b) => hoverCtx.decodeAudioData(b)).then((d) => { hoverBuf = d; }).catch(() => {});
  } catch (e) {}
}
// fetch it once the visitor has interacted, so the first hover already has it
addEventListener('pointerdown', () => { if (!hoverLoading) { const v = HOVER.vol; HOVER.vol = 0; hoverSound(); HOVER.vol = v; } }, { once: true, passive: true });

export function makeButton(a) {
  if (a.dataset.built) return;
  a.addEventListener('mouseenter', hoverSound);
  a.dataset.built = '1';
  const full = a.textContent.trim();
  // a shorter label on narrow phones (data-short), so the header never runs off the screen
  const label = a.dataset.short && matchMedia('(max-width: 480px)').matches ? a.dataset.short : full;
  const hasIcon = a.dataset.icon !== 'none';
  a.textContent = '';
  a.setAttribute('aria-label', a.getAttribute('aria-label') || full);
  const inner = document.createElement('span'); inner.className = 'mbtn__inner';
  const content = (cls) => `<span class="mbtn__content ${cls}" aria-hidden="true"><span class="mbtn__text">${label}</span>${hasIcon ? ARROW : ''}</span>`;
  inner.innerHTML = content('') + content('mbtn__content--cloned');
  a.appendChild(inner);

  // the outline and the body, in SVG like the site. The outline is one continuous pill-shaped line that draws itself
  // from the top centre, clockwise round the right, along the bottom and up the left (the site's order), so it has
  // no joins that could show as breaks.
  const svg = el('svg', { class: 'mbtn__svg', 'aria-hidden': 'true' });
  const body = el('rect', { class: 'mbtn__body', x: '1', y: '1' });
  const border = el('path', { class: 'mbtn__border', fill: 'none', 'stroke-width': '1.5', pathLength: '1', 'stroke-dasharray': '1 1', 'stroke-dashoffset': '1' });
  svg.append(body, border);
  a.appendChild(svg);

  const size = () => {
    const w = a.clientWidth, h = a.clientHeight; if (!w || !h) return;
    svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    body.setAttribute('width', w - 2.5); body.setAttribute('height', h - 2.5); body.setAttribute('rx', (h - 2.5) / 2);
    const i = 0.75, r = (h - 2 * i) / 2, x0 = i + r, x1 = w - i - r;
    border.setAttribute('d', `M${w / 2},${i} H${x1} A${r},${r} 0 0 1 ${x1},${h - i} H${x0} A${r},${r} 0 0 1 ${x0},${i} Z`);
  };
  size(); new ResizeObserver(size).observe(a);

  // the site's border reveal timing (0.25 s in, the sides, 0.25 s out), as one easing over the whole line
  const border0 = [
    { at: 0, dur: 0.83, ease: (t) => (t < 0.5 ? expoIn(t * 2) / 2 : 0.5 + expoOut(t * 2 - 1) / 2) * 0.6 + t * 0.4,
      set: (k) => border.setAttribute('stroke-dashoffset', (1 - k).toFixed(4)) },
  ];
  // the label roll (buildAnimateContentTl) and the body sliding away
  const [c1, c2] = inner.querySelectorAll('.mbtn__content');
  const i1 = c1.querySelector('.mbtn__icon'), i2 = c2.querySelector('.mbtn__icon');
  const content0 = [
    { at: 0, dur: 0.6, ease: expoInOut, set: (k) => { c1.style.transform = `translateY(${k * 250}%)`; if (i1) i1.style.transform = `translateX(${k * 200}%)`; } },
    { at: 0, dur: 0.8, ease: expoInOut, set: (k) => { c2.style.transform = `translateY(${-120 + k * 120}%)`; if (i2) i2.style.transform = `translateX(${-1.8 * (1 - k)}rem)`; } },
    { at: 0, dur: 0.6, ease: expoInOut, set: (k) => { body.style.transform = `translateY(${k * 120}%)`; } },
  ];
  const tl = new Timeline([...border0, ...content0]);
  a.addEventListener('mouseenter', () => tl.play());
  a.addEventListener('mouseleave', () => tl.reverse());
  a.addEventListener('focus', () => tl.play());
  a.addEventListener('blur', () => tl.reverse());
}

export function makeButtons(root = document) { root.querySelectorAll('.mbtn').forEach(makeButton); }
