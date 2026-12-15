import React, { useCallback, useEffect, useRef, useState } from 'react';
import SiteLink from '../standalone/SiteLink';
import NavBar from '../standalone/NavBar';

/*
 * Home v3: a full-width hero slider in the layout of a large product home page (slim bar on top, a centred title and
 * two buttons over each picture, arrows at the sides, a pause button and progress dots below), then a row of large
 * cards that scrolls sideways. M Prime's own pictures, colours, type and button hover throughout.
 */

type Slide = {
  title: string;
  sub: string;
  img: string;
  video?: string;
  tone: 'light' | 'dark'; // the bar and text colour that reads best over the picture
  a: { label: string; href: string };
  b: { label: string; href: string };
};

const SLIDES: Slide[] = [
  {
    title: 'Homes, drawn then built',
    sub: 'Architecture, construction and interiors by one studio',
    img: '/assets/hero/mprime-hero-poster.webp',
    video: '/assets/hero/mprime-hero.mp4',
    tone: 'light',
    a: { label: 'Book a consultation', href: '/contact/' },
    b: { label: 'View our works', href: '/projects/' },
  },
  {
    title: 'Villas and Residences',
    sub: 'Walk through your home in 3D before a wall goes up',
    img: '/assets/escape/hq-villa.webp',
    tone: 'light',
    a: { label: 'Plan your home', href: '/contact/' },
    b: { label: 'Walk through in 360', href: '/360/' },
  },
  {
    title: 'Kitchens',
    sub: 'Islands, storage and light planned around how you cook',
    img: '/assets/escape/hq-kitchen.webp',
    tone: 'light',
    a: { label: 'Plan your kitchen', href: '/contact/' },
    b: { label: 'See our kitchens', href: '/projects/' },
  },
  {
    title: 'Living Spaces',
    sub: 'Rooms that feel like you, never lifted from a catalogue',
    img: '/assets/escape/hq-lounge.webp',
    tone: 'light',
    a: { label: 'Book a consultation', href: '/contact/' },
    b: { label: 'Our process', href: '/process/' },
  },
  {
    title: 'Evenings at Home',
    sub: 'Lighting designed for every hour, not just the photograph',
    img: '/assets/escape/hq-kitchen-night.webp',
    tone: 'light',
    a: { label: 'Design your space', href: '/design-your-space/' },
    b: { label: 'About M Prime', href: '/about/' },
  },
];

const CARDS = [
  { title: 'Residences', sub: 'Villas, apartments and family homes', img: '/assets/home/living-room-blue-velvet-curved-sofa.webp', href: '/projects/' },
  { title: 'Hospitality', sub: 'Hotels, cafes and restaurants', img: '/assets/home/hotel-room-headboard-wall-panelling.webp', href: '/projects/' },
  { title: 'Workspaces', sub: 'Offices people want to be in', img: '/assets/home/office-yellow-meeting-pod-interior.webp', href: '/projects/' },
  { title: 'Dining', sub: 'Tables and rooms made for long meals', img: '/assets/home/modern-dining-room-interior-design.webp', href: '/projects/' },
  { title: 'Retail and Cafes', sub: 'Counters, seating and light that sell', img: '/assets/home/cafe-green-banquette-coral-counter.webp', href: '/projects/' },
];

const EVERY = 6500; // ms each slide stays

// the site's round button (as on the home pages, HomeResidence and HomeEscape): a fill rises and the label rolls
const SbIn = ({ t }: { t: string }) => (
  <>
    <span className="sb-fill" aria-hidden="true" />
    <span className="sb-inner">
      <span className="sb-content is-main"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
      <span className="sb-content is-clone"><span className="sb-text">{t}</span><svg className="sb-icon" aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg></span>
    </span>
  </>
);
// the round previous and next buttons: the site's arrow in a circle
const Step = ({ dir }: { dir: 'l' | 'r' }) => (
  <svg className={'hs-step-ic is-' + dir} aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow" /></svg>
);

export default function HomeStage() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false); // the pointer is over the hero
  const [cycle, setCycle] = useState(0); // restarts the dot's progress
  const [scrolled, setScrolled] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const touch = useRef(0);
  const n = SLIDES.length;

  const go = useCallback((to: number) => { setI(((to % n) + n) % n); setCycle((c) => c + 1); }, [n]);

  // autoplay; pauses with the button, on hover and while the tab is hidden
  useEffect(() => {
    if (paused || hold) return;
    const t = window.setTimeout(() => go(i + 1), EVERY);
    return () => window.clearTimeout(t);
  }, [i, paused, hold, go, cycle]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
    const vis = () => setHold(document.hidden);
    // the header goes dark once the hero has scrolled out from under it
    const sc = () => { const h = document.querySelector<HTMLElement>('.hs-hero'); setScrolled(!!h && h.getBoundingClientRect().bottom < 60); };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('scroll', sc, { passive: true });
    sc();
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('scroll', sc); };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') go(i - 1);
    if (e.key === 'ArrowRight') go(i + 1);
  };
  const slideCards = (d: number) => {
    const el = row.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('.hs-card');
    el.scrollBy({ left: d * ((card?.offsetWidth ?? 600) + 24), behavior: 'smooth' });
  };

  return (
    <div className="hs">
      {/* the site's own header and menu (as on the Projects, About and Clients pages), light over the hero, dark on the page */}
      <NavBar tone={scrolled ? 'light' : 'dark'} current="/" />

      <section
        className="hs-hero"
        aria-roledescription="carousel"
        aria-label="M Prime Interiors"
        tabIndex={0}
        onKeyDown={onKey}
        onMouseEnter={() => setHold(true)}
        onMouseLeave={() => setHold(false)}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) go(i + (d < 0 ? 1 : -1)); }}
      >
        {SLIDES.map((s, k) => (
          <div key={s.title} className={`hs-slide${k === i ? ' is-on' : ''}`} aria-hidden={k !== i} aria-roledescription="slide" aria-label={`${k + 1} of ${n}`}>
            <div className="hs-media">
              {s.video ? (
                <video
                  src={s.video}
                  poster={s.img}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  ref={(v) => { if (v) { v.muted = true; v.play().catch(() => {}); } }}
                />
              ) : (
                <img src={s.img} alt="" loading={k < 2 ? 'eager' : 'lazy'} decoding="async" />
              )}
            </div>
            <div className={`hs-copy is-${s.tone}`}>
              <h2 className="hs-title"><span>{s.title}</span></h2>
              <p className="hs-sub"><span>{s.sub}</span></p>
              <div className="hs-btns">
                <SiteLink href={s.a.href} className="sb hs-b1" tabIndex={k === i ? 0 : -1}><SbIn t={s.a.label} /></SiteLink>
                <SiteLink href={s.b.href} className="sb hs-b2" tabIndex={k === i ? 0 : -1}><SbIn t={s.b.label} /></SiteLink>
              </div>
            </div>
          </div>
        ))}

        <button type="button" className="hs-step hs-side is-l" aria-label="Previous slide" onClick={() => go(i - 1)}><Step dir="l" /></button>
        <button type="button" className="hs-step hs-side is-r" aria-label="Next slide" onClick={() => go(i + 1)}><Step dir="r" /></button>

        <button type="button" className="hs-pause" aria-label={paused ? 'Play the slides' : 'Pause the slides'} onClick={() => setPaused((p) => !p)}>
          {paused ? (
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7.5-4.5z" /></svg>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5h2v9H5zM9 3.5h2v9H9z" /></svg>
          )}
        </button>

        <div className="hs-dots" role="tablist" aria-label="Choose a slide">
          {SLIDES.map((s, k) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={k === i}
              aria-label={s.title}
              className={k === i ? 'is-on' : ''}
              onClick={() => go(k)}
            >
              <i key={k === i ? cycle : 'off'} style={{ animationDuration: `${EVERY}ms`, animationPlayState: paused || hold ? 'paused' : 'running' }} />
            </button>
          ))}
        </div>
      </section>

      <section className="hs-more" aria-label="Our work">
        <div className="hs-more-head">
          <div><p className="hs-label">Our work</p><h2>Explore by space</h2></div>
          <div className="hs-more-nav">
            <button type="button" className="hs-step is-line" aria-label="Previous" onClick={() => slideCards(-1)}><Step dir="l" /></button>
            <button type="button" className="hs-step is-line" aria-label="Next" onClick={() => slideCards(1)}><Step dir="r" /></button>
          </div>
        </div>
        <div className="hs-row" ref={row}>
          {CARDS.map((c) => (
            <article key={c.title} className="hs-card">
              <img src={c.img} alt="" loading="lazy" decoding="async" />
              <div className="hs-card-copy">
                <h3>{c.title}</h3>
                <p>{c.sub}</p>
                <div className="hs-btns is-left">
                  <SiteLink href={c.href} className="sb hs-b1"><SbIn t="View projects" /></SiteLink>
                  <SiteLink href="/contact/" className="sb hs-b2"><SbIn t="Book a call" /></SiteLink>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <style jsx global>{`
        .hs { --ink: #212121; --bg: #edeee5; --sans: 'Hanken Grotesk', system-ui, sans-serif; --ease: cubic-bezier(0.22, 1, 0.36, 1); background: var(--bg); color: var(--ink); font-family: var(--sans); }

        .hs-label { margin: 0 0 10px; font: 500 11.2px/1.5 var(--sans); letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.7; }

        /* the site's round buttons, copied from the home pages */
        .hs .sb { --t: #212121; --ht: #fff; --hf: #212121; --bg: #edeee5; position: relative; display: inline-block; border-radius: 9999px; background: var(--bg); overflow: hidden; isolation: isolate; text-decoration: none; -webkit-mask-image: -webkit-radial-gradient(white, black); font-size: clamp(14px, 1vw, 38px); }
        .hs .sb-fill { position: absolute; inset: 0; z-index: 0; background: var(--hf); border-radius: inherit; transform: translateY(120%); transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .hs .sb-inner { position: relative; z-index: 1; display: block; overflow: hidden; padding: calc(0.95em - 3px) 1.5em; margin: 2px 0 3px; }
        .hs .sb-content { display: flex; align-items: center; justify-content: center; gap: 0.55em; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .hs .sb-content.is-clone { position: absolute; inset: 0; transform: translateY(-120%); }
        .hs .sb-text { color: var(--t); font: 400 1.05em/0.9em var(--sans); white-space: nowrap; }
        .hs .sb-icon { width: 0.57em; height: 0.67em; fill: var(--t); transition: transform 0.8s cubic-bezier(0.87, 0, 0.13, 1); }
        .hs .is-clone .sb-text { color: var(--ht); }
        .hs .is-clone .sb-icon { fill: var(--ht); transform: translateX(-1.8em); }
        .hs .sb:hover .sb-fill { transform: translateY(0); }
        .hs .sb:hover .is-main { transform: translateY(250%); }
        .hs .sb:hover .is-main .sb-icon { transform: translateX(200%); }
        .hs .sb:hover .is-clone { transform: translateY(0); }
        .hs .sb:hover .is-clone .sb-icon { transform: translateX(0); }
        .hs .sb.hs-b1 { border: 1px solid #edeee5; }
        .hs .sb.hs-b2 { --bg: transparent; --t: #fff; --hf: #fff; --ht: #212121; border: 1px solid rgba(255, 255, 255, 0.8); }

        /* round previous and next: frosted on the photograph, outlined on the page */
        .hs-step { display: grid; place-items: center; width: 50px; height: 50px; padding: 0; border: 0; border-radius: 50%; background: rgba(237, 238, 229, 0.72); color: #212121; cursor: pointer; -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); transition: background-color 0.4s var(--ease), color 0.4s var(--ease), opacity 0.4s var(--ease); }
        .hs-step:hover { background: #fff; }
        .hs-step.is-line { width: 46px; height: 46px; background: transparent; border: 1px solid rgba(33, 33, 33, 0.3); -webkit-backdrop-filter: none; backdrop-filter: none; }
        .hs-step.is-line:hover { background: #212121; color: #fff; border-color: #212121; }
        .hs-step-ic { width: 12px; height: 12px; transform: rotate(-45deg); fill: currentColor; transition: transform 0.6s cubic-bezier(0.87, 0, 0.13, 1); }
        .hs-step-ic.is-l { transform: rotate(135deg); }
        .hs-step:hover .hs-step-ic.is-r { transform: translateX(3px) rotate(-45deg); }
        .hs-step:hover .hs-step-ic.is-l { transform: translateX(-3px) rotate(135deg); }

        /* the hero */
        .hs-hero { position: relative; height: max(560px, calc(100svh - 96px)); overflow: hidden; background: #1b1a18; outline: none; }
        .hs-slide { position: absolute; inset: 0; opacity: 0; visibility: hidden; transition: opacity 1.1s var(--ease), visibility 0s 1.1s; }
        .hs-slide.is-on { opacity: 1; visibility: visible; transition: opacity 1.1s var(--ease), visibility 0s; z-index: 1; }
        .hs-media { position: absolute; inset: 0; transform: scale(1.08); transition: transform 8s linear; }
        .hs-slide.is-on .hs-media { transform: scale(1); }
        .hs-media img, .hs-media video { width: 100%; height: 100%; object-fit: cover; display: block; }
        .hs-media::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0, 0, 0, 0.42) 0%, rgba(0, 0, 0, 0.1) 34%, rgba(0, 0, 0, 0) 60%, rgba(0, 0, 0, 0.22) 100%); }

        .hs-copy { position: absolute; z-index: 2; left: 0; right: 0; top: calc(56px + 6.5vh); display: flex; flex-direction: column; align-items: center; text-align: center; padding: 0 24px; color: #fff; }
        .hs-copy.is-dark { color: var(--ink); }
        .hs-title { margin: 0; font: 500 clamp(36px, 4.2vw, 64px)/1.05 var(--sans); letter-spacing: -0.04em; overflow: hidden; padding-bottom: 0.06em; }
        .hs-sub { margin: 12px 0 0; font: 400 clamp(15px, 1.15vw, 17px)/1.5 var(--sans); overflow: hidden; opacity: 0.9; }
        .hs-title span, .hs-sub span { display: block; transform: translateY(105%); transition: transform 0s; }
        .hs-slide.is-on .hs-title span { transform: none; transition: transform 1.1s var(--ease) 0.25s; }
        .hs-slide.is-on .hs-sub span { transform: none; transition: transform 1.1s var(--ease) 0.38s; }
        .hs-btns { display: flex; gap: 12px; margin-top: 30px; }
        .hs-btns.is-left { justify-content: flex-start; margin-top: 20px; }
        .hs-slide .hs-btns { opacity: 0; transform: translateY(14px); }
        .hs-slide.is-on .hs-btns { opacity: 1; transform: none; transition: opacity 0.9s var(--ease) 0.5s, transform 0.9s var(--ease) 0.5s; }

        /* the side arrows, shown on hover */
        .hs-side { position: absolute; z-index: 3; top: 50%; margin-top: -25px; opacity: 0; }
        .hs-side.is-l { left: 28px; }
        .hs-side.is-r { right: 28px; }
        .hs-hero:hover .hs-side, .hs-side:focus-visible { opacity: 1; }

        .hs-pause { position: absolute; z-index: 3; left: 28px; bottom: 20px; width: 38px; height: 38px; display: grid; place-items: center; border: 1px solid rgba(255, 255, 255, 0.55); border-radius: 50%; background: rgba(33, 33, 33, 0.3); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); color: #fff; cursor: pointer; transition: background-color 0.3s; }
        .hs-pause:hover { background: rgba(33, 33, 33, 0.8); }
        .hs-pause svg { width: 14px; height: 14px; fill: currentColor; }

        /* the dots: the current one stretches and fills with the time left */
        .hs-dots { position: absolute; z-index: 3; left: 50%; bottom: 32px; transform: translateX(-50%); display: flex; gap: 8px; }
        .hs-dots button { position: relative; width: 8px; height: 8px; padding: 0; border: 0; border-radius: 99px; background: rgba(255, 255, 255, 0.5); cursor: pointer; overflow: hidden; transition: width 0.6s var(--ease), background-color 0.3s; }
        .hs-dots button:hover { background: rgba(255, 255, 255, 0.85); }
        .hs-dots button.is-on { width: 36px; background: rgba(255, 255, 255, 0.4); }
        .hs-dots i { position: absolute; inset: 0; background: #fff; transform: scaleX(0); transform-origin: left; }
        .hs-dots button.is-on i { animation: hs-fill linear forwards; }
        @keyframes hs-fill { to { transform: scaleX(1); } }

        /* the cards below */
        .hs-more { padding: 48px 0 72px; }
        .hs-more-head { display: flex; align-items: end; justify-content: space-between; padding: 0 clamp(16px, 2.6vw, 40px) 22px; }
        .hs-more-head h2 { margin: 0; font: 500 clamp(30px, 3vw, 48px)/1 var(--sans); letter-spacing: -0.04em; }
        .hs-more-nav { display: flex; gap: 10px; }
        .hs-row { display: grid; grid-auto-flow: column; grid-auto-columns: min(46vw, 820px); gap: 24px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 clamp(16px, 2.6vw, 40px); padding: 0 clamp(16px, 2.6vw, 40px); scrollbar-width: none; }
        .hs-row::-webkit-scrollbar { display: none; }
        .hs-card { position: relative; height: min(64vh, 560px); border-radius: 8px; overflow: hidden; scroll-snap-align: start; background: #cfcabf; }
        .hs-card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 1.2s var(--ease); }
        .hs-card:hover img { transform: scale(1.04); }
        .hs-card::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0, 0, 0, 0) 45%, rgba(0, 0, 0, 0.55) 100%); pointer-events: none; }
        .hs-card-copy { position: absolute; z-index: 1; left: 32px; right: 32px; bottom: 30px; color: #fff; }
        .hs-card-copy h3 { margin: 0; font: 500 clamp(28px, 2.8vw, 44px)/1.05 var(--sans); letter-spacing: -0.04em; }
        .hs-card-copy p { margin: 8px 0 0; font: 400 16px/1.45 var(--sans); opacity: 0.9; }

        @media (max-width: 900px) {
          .hs-hero { height: max(520px, calc(100svh - 72px)); }
          .hs-btns { flex-direction: column; width: min(100%, 320px); gap: 10px; margin-top: 24px; }
          .hs-copy .sb { width: 100%; }
          .hs-btns.is-left { flex-direction: row; width: auto; }
          .hs-side { display: none; }
          .hs-row { grid-auto-columns: 84vw; gap: 14px; }
          .hs-card { height: 62vh; }
          .hs-card-copy { left: 20px; right: 20px; bottom: 22px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hs-media, .hs-slide, .hs-title span, .hs-sub span, .hs-btns { transition: none !important; }
        }
      `}</style>
    </div>
  );
}
