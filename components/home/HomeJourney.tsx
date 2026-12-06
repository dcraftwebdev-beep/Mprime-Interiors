import React, { useEffect, useRef } from 'react';
import SiteLink from '../standalone/SiteLink';
import { attachDomLens } from '../lens/domLens';

/**
 * "From site to home", the home page's second section: how a home comes together, told as one long strip, laid out the
 * way Alter's "From Factory to Freezer" is (measured on their page at 1440 x 860):
 *  - the strip pins to the screen and slides sideways as the visitor scrolls down, one pixel across per pixel down;
 *  - the pictures run the full height of the strip (the smaller objects at 80 to 90 percent), about twice as wide as
 *    tall, their painted edges tucking in under the captions;
 *  - one short caption sits in the space after each picture, high and low in turn;
 *  - long, shallow 1.2 px arcs join them: from over each picture across to its caption, then from the caption down to
 *    the next picture, each ending in a small open arrowhead. Here they also draw themselves as they come in.
 * On top of that: the heading rises and fades in with the scroll as the section comes up over the first screen, the
 * captions fade in as they arrive, and the strip eases after the scroll rather than jumping with it.
 *
 * The pictures (public/assets/journey/, 1200 and 800 px webp; the full size originals are in brand/journey-originals/)
 * were painted on white: the white around each one is made transparent (the edge-connected white only).
 */
const INK = '#212121';
const BG = '#edeee5';

type Stop = { title: string; text: string; src: string; alt: string; s: number };
const STOPS: Stop[] = [
  { title: 'The site', text: 'An empty room, a tape measure and a long talk about how you live.', src: 'site', alt: 'An empty room with a ladder, a cement bag and a measuring tape', s: 1 },
  { title: 'The plan', text: 'Measured drawings and a layout that fits your day, room by room.', src: 'plan', alt: 'A floor plan spread on a trestle table with a ruler and a tumbler of coffee', s: 0.94 },
  { title: 'The design', text: 'Every room in 3D before a single wall changes.', src: 'design', alt: 'A laptop showing the room in 3D beside a model and sketches', s: 0.92 },
  { title: 'The materials', text: 'Laminates, stone and fabric, chosen together at the studio.', src: 'materials', alt: 'Walnut, travertine, terracotta tiles, fabrics and brass handles on a table', s: 0.9 },
  { title: 'The making', text: 'Kitchens and wardrobes built in our own workshop.', src: 'making', alt: 'A walnut fluted wall and a wardrobe being built in the room', s: 1 },
  { title: 'The styling', text: 'Lights, art and soft furnishings, placed by hand.', src: 'styling', alt: 'A cream sofa, a brass lamp and a shelf of vases being styled', s: 0.94 },
  { title: 'The finished home', text: 'Calm, warm and exactly as you saw it in 3D.', src: 'home', alt: 'The finished living room in golden evening light', s: 1 },
  { title: 'The keys', text: 'Handed over on time, with a care guide for every finish.', src: 'handover', alt: 'A walnut front door open, with the key in the lock', s: 0.94 },
];
const pad = (n: number) => String(n).padStart(2, '0');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export default function HomeJourney() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const stage = el.querySelector<HTMLElement>('.mpj-stage')!;
    const track = el.querySelector<HTMLElement>('.mpj-track')!;
    const svg = el.querySelector<SVGSVGElement>('.mpj-lines')!;
    const now = el.querySelector<HTMLElement>('.mpj-now')!;
    const name = el.querySelector<HTMLElement>('.mpj-name')!;
    const heads = Array.from(el.querySelectorAll<HTMLElement>('[data-r]'));
    const pics = Array.from(el.querySelectorAll<HTMLElement>('.mpj-stop'));
    const caps = Array.from(el.querySelectorAll<HTMLElement>('.mpj-cap, .mpj-intro, .mpj-end'));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const NS = 'http://www.w3.org/2000/svg';

    let vw = 0, vh = 0, dist = 0, raf = 0, on = false, cur = -1;
    let ys = 0, hs = 0; // the strip's eased offset and the heading's eased reveal
    let picX: number[] = [], capX: number[] = [], picL: number[] = [];
    const arts = pics.map((p) => p.querySelector<HTMLElement>('.mpj-art')!);
    type Line = { p: SVGPathElement; tip: SVGPathElement; len: number; x0: number; x1: number };
    let lines: Line[] = [];

    // where an element sits on the strip (its left and width), measured with the strip at rest
    const box = (e: Element, t: DOMRect) => { const r = e.getBoundingClientRect(); return { x: r.left - t.left, y: r.top - t.top, w: r.width, h: r.height }; };

    const size = () => {
      vw = window.innerWidth; vh = window.innerHeight;
      // the pictures' height: the whole strip on a wide screen, held to the screen's width on a phone
      const sh = stage.clientHeight;
      el.style.setProperty('--ih', `${Math.round(vw < 768 ? Math.min(sh * 0.92, vw * 0.62) : sh * 1.08)}px`);
      track.style.transform = 'none';
      caps.forEach((e) => { e.style.transform = 'none'; });
      dist = Math.max(0, track.scrollWidth - vw);
      el.style.height = `${vh + dist}px`;
      const t = track.getBoundingClientRect();
      picX = pics.map((p) => { const b = box(p, t); return b.x + b.w / 2; });
      picL = pics.map((p) => box(p, t).x);
      capX = caps.map((c) => box(c, t).x);

      // the arcs: picture to caption (over the top), then caption to the next picture (under), as in the reference
      svg.setAttribute('width', String(track.scrollWidth));
      svg.setAttribute('height', String(t.height));
      svg.setAttribute('viewBox', `0 0 ${track.scrollWidth} ${t.height}`);
      svg.replaceChildren();
      lines = [];
      const add = (x0: number, y0: number, x1: number, y1: number, lift: number) => {
        const dx = x1 - x0;
        const c1 = [x0 + dx * 0.28, y0 - lift], c2 = [x1 - dx * 0.3, y1 - lift * 0.45];
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', `M${x0},${y0} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${x1},${y1}`);
        // a small open arrowhead along the line's last direction
        const a = Math.atan2(y1 - c2[1], x1 - c2[0]), L = 11, s = 0.5;
        const tip = document.createElementNS(NS, 'path');
        tip.setAttribute('d', `M${x1 - L * Math.cos(a - s)},${y1 - L * Math.sin(a - s)} L${x1},${y1} L${x1 - L * Math.cos(a + s)},${y1 - L * Math.sin(a + s)}`);
        svg.append(p, tip);
        const len = p.getTotalLength();
        p.style.strokeDasharray = `${len}`;
        lines.push({ p, tip, len, x0: Math.min(x0, x1), x1: Math.max(x0, x1) });
      };
      const capEls = Array.from(el.querySelectorAll<HTMLElement>('.mpj-cap'));
      capEls.forEach((c, i) => {
        const pi = box(pics[i], t), ci = box(c, t), nx = pics[i + 1] ? box(pics[i + 1], t) : null;
        const low = c.classList.contains('is-low');
        // from over the picture to just before the caption's first line
        add(pi.x + pi.w * 0.6, pi.y + pi.h * (low ? 0.2 : 0.12), ci.x - 12, ci.y + 10, Math.max(40, (ci.x - pi.x) * 0.1) * (low ? 0.6 : 1.4));
        // from under the caption down into the next picture
        if (nx) add(ci.x + ci.w * 0.4, ci.y + ci.h + 18, nx.x + nx.w * 0.3, nx.y + nx.h * (low ? 0.84 : 0.78), -Math.max(50, (nx.x - ci.x) * 0.16));
      });
      frame(true);
    };

    const frame = (jump = false) => {
      const top = el.getBoundingClientRect().top;
      const y = clamp(-top, 0, dist);
      const h = clamp((vh - top) / (vh * 0.75)); // the heading's reveal while the section comes up over the first screen
      if (jump || reduce) { ys = y; hs = h; } else { ys += (y - ys) * 0.14; hs += (h - hs) * 0.14; }
      if (Math.abs(ys - y) < 0.05) ys = y;
      track.style.transform = `translate3d(${-ys}px,0,0)`;

      heads.forEach((e, i) => {
        const k = reduce ? 1 : clamp(hs * 1.5 - i * 0.12);
        e.style.opacity = String(k);
        e.style.transform = `translate3d(0,${(1 - k) * 42}px,0)`;
      });
      // captions fade and rise as they come in from the right (and with the heading for the first ones)
      const enter = (x: number) => (reduce ? 1 : Math.min(clamp((vw - (x - ys)) / (vw * 0.32)), clamp(hs * 1.4 - 0.25)));
      caps.forEach((c, i) => {
        const k = enter(capX[i] + 60);
        c.style.opacity = String(k);
        c.style.transform = `translate3d(0,${(1 - k) * 22}px,0)`;
      });
      // each arc draws itself from left to right as the screen's right side passes over it
      lines.forEach((l) => {
        const k = reduce ? 1 : clamp((vw * 0.9 - (l.x0 - ys)) / (l.x1 - l.x0 + vw * 0.2));
        l.p.style.strokeDashoffset = String(l.len * (1 - k));
        l.tip.style.opacity = String(clamp((k - 0.92) / 0.08));
      });

      // each picture is first drawn in pencil, top to bottom, then the colour washes down over the drawing, tied to how far it has slid in
      arts.forEach((a, i) => {
        const k = reduce ? 1 : Math.min(clamp((vw * 1.02 - (picL[i] - ys)) / (vw * 0.95)), clamp(hs * 1.3 - 0.2));
        const d = clamp(k / 0.5), c = clamp((k - 0.42) / 0.5);
        a.style.setProperty('--d', `${(d * 125).toFixed(1)}%`);
        a.style.setProperty('--c', `${(c * 125).toFixed(1)}%`);
        a.style.setProperty('--so', (1 - clamp((c - 0.85) / 0.15)).toFixed(2)); // the drawing fades once the colour is all in
      });

      let best = 0, bd = Infinity;
      picX.forEach((x, i) => { const d = Math.abs(x - ys - vw / 2); if (d < bd) { bd = d; best = i; } });
      if (best !== cur) { cur = best; now.textContent = pad(best + 1); name.textContent = STOPS[best].title; }
    };
    const loop = () => { frame(); raf = on ? requestAnimationFrame(loop) : 0; };

    // the home page's water lens: a fast pointer pulls the section in toward it, like a drop of water
    const lensTargets = [el.querySelector<HTMLElement>('.mpj-head')!, stage];
    const dropLens = attachDomLens(() => lensTargets);

    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(loop);
    }, { rootMargin: '200px 0px' });
    io.observe(el);
    let t = 0;
    const onResize = () => { clearTimeout(t); t = window.setTimeout(size, 120); };
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(size);
    size();

    return () => { dropLens(); io.disconnect(); window.removeEventListener('resize', onResize); cancelAnimationFrame(raf); clearTimeout(t); on = false; };
  }, []);

  return (
    <section ref={root} className="mpj" aria-labelledby="mpj-title">
      <div className="mpj-pin">
        <header className="mpj-head">
          <div>
            <p className="mpj-kicker" data-r="">How a home comes together</p>
            <h2 id="mpj-title" className="mpj-title">
              <span data-r="">From site</span> <em data-r="">to home</em>
            </h2>
          </div>
          <p className="mpj-count" aria-hidden="true" data-r="">
            <span className="mpj-now">01</span><span className="mpj-of"> / {pad(STOPS.length)}</span>
            <span className="mpj-name">{STOPS[0].title}</span>
          </p>
        </header>

        <div className="mpj-stage">
          <div className="mpj-track">
            <div className="mpj-intro">
              <p>Eight steps between an empty room and the day you get the keys.</p>
            </div>
            {STOPS.map((s, i) => (
              <React.Fragment key={s.src}>
                <figure className="mpj-stop" style={{ ['--s' as string]: s.s }}>
                  <span className="mpj-art">
                  <img className="mpj-sk" src={`/assets/journey/${s.src}-sketch.webp`} alt="" aria-hidden="true" loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />
                  <img
                    className="mpj-pic"
                    src={`/assets/journey/${s.src}.webp`}
                    srcSet={`/assets/journey/${s.src}-800.webp 800w, /assets/journey/${s.src}.webp 1200w`}
                    sizes="(max-width: 767px) 100vw, 70vw"
                    alt={s.alt}
                    width={1200}
                    height={600}
                    loading={i < 2 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  </span>
                </figure>
                <p className={`mpj-cap${i % 2 ? ' is-low' : ''}`}>
                  <span className="mpj-n">{pad(i + 1)}</span>
                  <span className="mpj-t">{s.title}</span>
                  <span className="mpj-x">{s.text}</span>
                </p>
              </React.Fragment>
            ))}
            <div className="mpj-end">
              <p className="mpj-end-t">Your home <em>could be next.</em></p>
              <p className="mpj-p">Tell us about your space and how you live. We will walk you through every step, from the first visit to the day you get the keys.</p>
              <SiteLink className="sb mpj-cta" href="/contact/" aria-label="Start your project" data-curtain-title="Contact Us">
                <span className="sb-fill" aria-hidden="true" />
                <span className="sb-inner">
                  <span className="sb-content is-main"><span className="sb-text">Start your project</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
                  <span className="sb-content is-clone"><span className="sb-text">Start your project</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
                </span>
              </SiteLink>
            </div>
            <svg className="mpj-lines" aria-hidden="true" />
          </div>
        </div>

      </div>

      <style jsx global>{`
        .mpj {
          --sans: 'Hanken Grotesk', system-ui, sans-serif; --serif: 'Cormorant Garamond', Georgia, serif;
          --gut: clamp(16px, 2.1vw, 30px); --ih: 60vh;
          position: relative; z-index: 2; margin-top: 100vh; margin-top: 100lvh; background: ${BG}; color: ${INK};
          font: 400 16px/1.35 var(--sans); -webkit-font-smoothing: antialiased;
        }
        /* nothing of it shows until the home page has finished its entrance */
        .hm:not(.hm-shown) ~ .mpj { visibility: hidden; }
        .mpj-pin { position: sticky; top: 0; height: 100vh; height: 100svh; overflow: hidden; display: flex; flex-direction: column; }
        .mpj [data-r], .mpj-cap, .mpj-intro, .mpj-end { will-change: transform, opacity; }

        .mpj-head { flex: none; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; padding: calc(var(--gut) * 2.2) var(--gut) 0; }
        .mpj-kicker { margin: 0 0 0.9rem; font: 500 12px/1 var(--sans); letter-spacing: 0.08em; text-transform: uppercase; }
        .mpj-title { margin: 0; font: 500 clamp(34px, 4.4vw, 72px)/0.95 var(--sans); letter-spacing: -0.035em; }
        .mpj-title > * { display: inline-block; }
        .mpj-title em, .mpj-end-t em { font: italic 400 1.08em/1 var(--serif); letter-spacing: -0.01em; }
        .mpj-count { margin: 0; text-align: right; font: 400 13px/1.3 var(--sans); font-variant-numeric: tabular-nums; }
        .mpj-now { font: 500 clamp(28px, 2.6vw, 44px)/1 var(--sans); letter-spacing: -0.03em; }
        .mpj-of { opacity: 0.5; }
        .mpj-name { display: block; margin-top: 6px; font: italic 400 clamp(17px, 1.3vw, 22px)/1.1 var(--serif); }

        /* the strip: everything on it is laid out against the pictures' height (--ih, the stage's height) */
        .mpj-stage { flex: 1 1 auto; position: relative; min-height: 0; margin: clamp(4px, 1vh, 12px) 0 clamp(8px, 2vh, 20px); }
        .mpj-track { position: absolute; top: 0; bottom: 0; left: 0; display: flex; align-items: center; width: max-content; padding: 0 var(--gut); }
        .mpj-lines { position: absolute; left: 0; top: 0; z-index: 3; pointer-events: none; overflow: visible; }
        .mpj-lines path { fill: none; stroke: ${INK}; stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; }

        .mpj-intro { flex: none; width: clamp(240px, 26vw, 420px); margin-right: calc(var(--ih) * 0.06); position: relative; z-index: 2; }

        .mpj-stop { flex: none; margin: 0 calc(var(--ih) * -0.03); position: relative; z-index: 1; }
        .mpj-art { display: block; position: relative; --d: 0%; --c: 0%; }
        .mpj-sk { opacity: var(--so, 1); position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none;
          -webkit-mask-image: linear-gradient(to bottom, #000 calc(var(--d) - 25%), transparent var(--d)); mask-image: linear-gradient(to bottom, #000 calc(var(--d) - 25%), transparent var(--d)); }
        .mpj-art .mpj-pic { position: relative;
          -webkit-mask-image: linear-gradient(to bottom, #000 calc(var(--c) - 25%), transparent var(--c)); mask-image: linear-gradient(to bottom, #000 calc(var(--c) - 25%), transparent var(--c)); }
        .mpj-pic { display: block; height: calc(var(--ih) * var(--s)); width: auto; aspect-ratio: 2 / 1; object-fit: contain; }

        .mpj-cap { flex: none; position: relative; z-index: 2; width: clamp(220px, 19vw, 290px); margin: 0 calc(var(--ih) * 0.07) calc(var(--ih) * 0.16); display: grid; grid-template-columns: auto 1fr; column-gap: 12px; row-gap: 6px; }
        .mpj-cap.is-low { margin-top: calc(var(--ih) * 0.24); margin-bottom: 0; }
        .mpj-n { grid-row: span 2; font: 500 12px/2 var(--sans); letter-spacing: 0.06em; opacity: 0.55; }
        .mpj-t { font: italic 400 clamp(22px, 1.8vw, 30px)/1 var(--serif); }
        .mpj-x { font: 400 clamp(16px, 1.25vw, 20px)/1.35 var(--sans); }

        .mpj-end { flex: none; position: relative; z-index: 2; margin-left: calc(var(--ih) * 0.2); margin-right: clamp(40px, 12vw, 200px); }
        .mpj-end { width: clamp(300px, 34vw, 560px); }
        .mpj-end-t { margin: 0 0 18px; font: 500 clamp(30px, 3.6vw, 60px)/1 var(--sans); letter-spacing: -0.03em; }
        /* the project pages' paragraph (t-1.3 t-2@sm t-lh-1.3: 28.8 px at 1440 px wide, 1.3 line height) */
        .mpj-p, .mpj-intro p { margin: 0; font: 400 clamp(18px, 2vw, 32px)/1.3 var(--sans); letter-spacing: normal; }
        .mpj-p { margin-bottom: 28px; }
        /* the project pages' button: an ink outline, the fill rising on hover and the label rolling over (HomePage's .sb) */
        .mpj .sb.mpj-cta { --bg: transparent; --t: ${INK}; --hf: ${INK}; --ht: #edeee5; border: 1px solid ${INK}; }
        .mpj-cta .sb-inner { padding: calc(0.95em - 3px) 1.5em; }


        @media (max-width: 767px) {
          .mpj-head { flex-direction: column; align-items: flex-start; gap: 14px; padding-top: calc(var(--gut) * 3); }
          .mpj-count { text-align: left; display: flex; align-items: baseline; gap: 6px; }
          .mpj-name { display: inline; margin: 0 0 0 8px; }
          .mpj-intro { width: 60vw; }
          .mpj-cap { width: 62vw; margin-left: 18px; margin-right: 18px; margin-bottom: calc(var(--ih) * 0.9); }
          .mpj-cap.is-low { margin-top: calc(var(--ih) * 0.9); }
          .mpj-stop { margin: 0 calc(var(--ih) * -0.02); }
        }
      `}</style>
    </section>
  );
}
