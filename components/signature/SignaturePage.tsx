import { useEffect, useRef, useState, type ReactNode } from 'react';
import { waLink } from '../../content/site.mjs';
import NavBar from '../standalone/NavBar';
import styles from './signature.module.css';

// Signature Homes: our full home service, built to the structure, proportions, palette, type scale and motion of a
// residence showcase site (measured at 1440 x 900). Words, photos and the brand are ours.

const img = (name: string) => `/dummy/${name}.jpg`;

/** A giant section word: one letter per column, spread across the full width, rising in letter by letter. */
function Word({ text, className = '', children }: { text: string; className?: string; children?: ReactNode }) {
  const letters = text.split('');
  const mid = Math.floor(letters.length / 2);
  return (
    <h2 className={`${styles.word} ${className}`} data-word aria-label={text}>
      {letters.map((l, i) => (
        <span key={i} className={styles.wordCell} aria-hidden="true">
          {children && i === mid ? <span className={styles.wordInsert}>{children}</span> : null}
          <span className={styles.wordClip}>
            <span className={styles.letter}>{l}</span>
          </span>
        </span>
      ))}
    </h2>
  );
}

const DESIGN = [
  { label: 'Site visit and brief', n: '1', video: true, src: '/dummy/video-1.mp4' },
  { label: 'Layouts and mood boards', n: '2', src: img('card-1') },
  { label: 'Photoreal 3D renders', n: '4', src: img('card-2') },
];
const BUILD = [
  { label: 'Joinery in our workshop', n: '6', src: img('card-3') },
  { label: 'Finishes and lighting', n: '10', src: img('card-4') },
  { label: 'Styling and handover', n: '12', src: img('card-5') },
];

const ROOMS = ['Living and dining', 'Kitchens', 'Bedrooms and wardrobes', 'Pooja rooms', 'Home offices', "Children's rooms"];
const ROOM_TEXT = [
  'Layouts planned around how the family gathers, with storage built into the walls rather than added later.',
  'Modular kitchens drawn to your cooking: work triangle, tall units, appliance garages and easy clean finishes.',
  'Calm bedrooms with full height wardrobes, dressing zones and lighting you can dim from the bed.',
  'Carved panels, brass details and quiet backlighting, designed with the same care as the rest of the home.',
  'A real desk, acoustic panels and hidden cables, tucked into a corner or given a room of its own.',
  'Rooms that grow with them: study, play and plenty of storage, in finishes that forgive.',
];

const SERVICES = [
  { title: '3D visualisation', src: img('card-6') },
  { title: 'Turnkey execution', src: img('card-7') },
  { title: 'Styling', src: img('card-8') },
  { title: 'Walkthrough films', src: img('land-5') },
];

const DETAILS = [
  { title: 'Smart lighting', text: 'Scenes for morning, evening and guests, with dimmers and sensors planned into the electrical layout.' },
  { title: 'Storage', text: 'Every wall measured for storage first: lofts, pull outs and hidden units, so surfaces stay clear.' },
  { title: 'Acoustics', text: 'Soft panels, rugs and curtains placed where sound gathers, so rooms feel quiet, never empty.' },
  { title: 'Workmanship', text: 'Joinery built in our own workshop on calibrated machines, checked before it leaves for site.' },
];

const PINS = [
  { x: 49, y: 47, label: 'Studio', main: true },
  { x: 33, y: 31, label: 'Workshop' },
  { x: 66, y: 35, label: 'Material library' },
  { x: 40, y: 66, label: 'Showroom' },
  { x: 72, y: 70, label: 'Site office' },
];

function Weeks({ title, items }: { title: string; items: typeof DESIGN }) {
  return (
    <div className={styles.weeks}>
      <p className={`${styles.small} ${styles.weeksTitle}`} data-fade>
        {title}
      </p>
      <div className={styles.cols3}>
        {items.map((w) => (
          <figure key={w.label} className={styles.weekCard} data-fade>
            <div className={styles.weekMedia}>
              {'video' in w && w.video ? <video src={w.src} muted autoPlay loop playsInline /> : <img src={w.src} alt="" />}
              <span className={styles.weekPlay} aria-hidden="true" />
              <span className={styles.weekLabel}>{w.label}</span>
            </div>
            <figcaption className={styles.weekNum}>
              <b>{w.n}</b>
              <span className={styles.small}>{w.n === '1' ? 'Week' : 'Weeks'}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export default function SignaturePage() {
  const root = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'leaving' | 'done'>('loading');
  const [logo, setLogo] = useState(false);
  const [onLight, setOnLight] = useState(false);
  const [room, setRoom] = useState(-1);
  const [service, setService] = useState(0);

  // preloader: counts the page's images as they arrive, then lifts
  useEffect(() => {
    const imgs = [...document.querySelectorAll<HTMLImageElement>(`.${styles.page} img`)];
    let count = 0;
    const total = imgs.length || 1;
    const bump = () => {
      count += 1;
      setLoaded(Math.min(100, Math.round((count / total) * 100)));
    };
    imgs.forEach((i) => (i.complete ? bump() : (i.addEventListener('load', bump, { once: true }), i.addEventListener('error', bump, { once: true }))));
    let t1 = 0;
    let t2 = 0;
    const finish = () => {
      setLoaded(100);
      // the title curtain (curtain.js), when the visitor came from another page, waits for this before it lifts
      (window as unknown as { __mpPageReady?: number }).__mpPageReady = 1;
      window.dispatchEvent(new Event('mp:page-ready'));
      t1 = window.setTimeout(() => {
        setPhase('leaving');
        t2 = window.setTimeout(() => setPhase('done'), 900);
      }, 400);
    };
    if (document.readyState === 'complete') finish();
    else window.addEventListener('load', finish, { once: true });
    return () => {
      window.removeEventListener('load', finish);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // smooth scroll and every scroll driven motion
  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};
    (async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')]);
      if (cancelled || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ lerp: 0.085 });
      lenis.on('scroll', ScrollTrigger.update);
      // the header reads the surface under it: dark text over the cream and beige sections, light over the rest
      const lightSurfaces = [styles.light, styles.beige];
      const readSurface = () => {
        const under = document.elementsFromPoint(window.innerWidth / 2, 25).find((e) => e.closest('section, footer'))?.closest('section, footer');
        setOnLight(!!under && lightSurfaces.some((c) => under.classList.contains(c)));
      };
      lenis.on('scroll', readSurface);
      const tick = (t: number) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      const ctx = gsap.context(() => {
        const q = (sel: string) => gsap.utils.toArray<HTMLElement>(sel);

        // 01 intro: the right hand photo slides over the whole screen, the big wordmark rises away and hands over to
        // the small one in the header, the photo settles lower and the statement appears above it
        gsap
          .timeline({
            scrollTrigger: {
              trigger: '[data-intro]',
              start: 'top top',
              end: '+=200%',
              pin: true,
              scrub: 0.8,
              onUpdate: (s) => setLogo(s.progress > 0.18),
            },
          })
          .fromTo('[data-intro-panel]', { clipPath: 'inset(0% 0% 0% 66.666%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', duration: 0.45 }, 0)
          .to('[data-intro-mark]', { yPercent: -120, autoAlpha: 0, ease: 'power2.in', duration: 0.3 }, 0)
          .to('[data-intro-thumb], [data-intro-tag]', { y: -80, autoAlpha: 0, ease: 'power2.in', duration: 0.3 }, 0.02)
          .fromTo('[data-intro-photo]', { scale: 1.25 }, { scale: 1, ease: 'none', duration: 0.6 }, 0)
          .to('[data-intro-frame]', { top: '42%', ease: 'power2.inOut', duration: 0.4 }, 0.45)
          .fromTo('[data-intro-quote]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.65);

        // giant words: letters rise from their clip one after another
        q('[data-word]').forEach((w) => {
          gsap.from(w.querySelectorAll(`.${styles.letter}`), {
            yPercent: 105,
            duration: 1.3,
            ease: 'expo.out',
            stagger: 0.06,
            scrollTrigger: { trigger: w, start: 'top 90%' },
          });
        });

        q('[data-fade]').forEach((el) => {
          gsap.from(el, { autoAlpha: 0, y: 36, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
        });

        // photos that ease out of a slight zoom as they cross the screen
        q('[data-zoom]').forEach((el) => {
          const m = el.querySelector('img, video');
          if (m) gsap.fromTo(m, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
        });

        // columns drifting at their own speed
        q('[data-speed]').forEach((el) => {
          const s = Number(el.dataset.speed);
          gsap.fromTo(el, { y: s * 140 }, { y: -s * 140, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
        });

        // facade grid: the three photos rise up under the word at different speeds
        q('[data-rise]').forEach((el, i) => {
          gsap.fromTo(el, { yPercent: 18 + i * 10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 30%', scrub: true } });
        });

        // the sky photo with the building rising into it
        gsap.fromTo('[data-rise-building]', { yPercent: 35 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '[data-sky]', start: 'top bottom', end: 'bottom bottom', scrub: true } });

        // courtyard / materials word laid over the photo, which grows to full bleed as it pins
        gsap
          .timeline({ scrollTrigger: { trigger: '[data-court]', start: 'top top', end: '+=160%', pin: true, scrub: 0.8 } })
          .fromTo('[data-court-photo]', { clipPath: 'inset(8% 6% 8% 6%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none' }, 0)
          .fromTo('[data-court-photo] img', { scale: 1.2 }, { scale: 1, ease: 'none' }, 0);

        // lobby / kitchen: the photo opens between the letters and pushes them to the edges
        gsap
          .timeline({ scrollTrigger: { trigger: '[data-split]', start: 'top top', end: '+=200%', pin: true, scrub: 0.8 } })
          .fromTo('[data-split-gap]', { width: '8vw', height: '11vw' }, { width: '100vw', height: '100vh', ease: 'power2.inOut' }, 0)
          .fromTo('[data-split-gap] img', { scale: 1.4 }, { scale: 1, ease: 'none' }, 0)
          .fromTo('[data-split-text]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.25 }, 0.78);

        // residences: big figures count up when they come into view
        q('[data-count]').forEach((el) => {
          const to = Number(el.dataset.count);
          const dec = el.dataset.count!.includes('.') ? 1 : 0;
          const o = { v: 0 };
          gsap.to(o, {
            v: to,
            duration: 1.6,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 85%' },
            onUpdate: () => (el.textContent = o.v.toFixed(dec)),
          });
        });
      }, root.current);

      cleanup = () => {
        ctx.revert();
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    })();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <div ref={root} className={styles.page}>
      {/* preloader: LOADING on the left, the count on the right */}
      {phase !== 'done' && (
        <div data-own-loader="" className={`${styles.preloader} ${phase === 'leaving' ? styles.preloaderOut : ''}`} aria-label="Loading" role="progressbar" aria-valuenow={loaded}>
          <p className={styles.small}>Loading</p>
          <p className={styles.small}>{loaded}%</p>
          <span className={styles.preloaderBar} style={{ transform: `scaleX(${loaded / 100})` }} />
        </div>
      )}

      <NavBar tone="dark" current="/signature/" estate={{ label: 'Select a service', link: { href: '/contact/', label: 'Book a visit' }, logoShown: logo, onLight }} />

      {/* guide lines on the column grid */}
      <div className={styles.guides} aria-hidden="true">
        <i />
        <i />
      </div>

      {/* 3D card, bottom left */}
      <a className={styles.tour} href="/world/">
        <span className={styles.tourImg}>
          <img src={img('square-8')} alt="" />
        </span>
        <span className={styles.tourText}>
          <b>3D</b>
          <span className={styles.small}>Studio tour</span>
        </span>
        <span className={styles.tourGo} aria-hidden="true">
          ↗
        </span>
      </a>

      {/* ---------- 01 intro ---------- */}
      <section className={styles.intro} data-intro>
        <div className={styles.introLeft}>
          <h1 className={styles.mark} data-intro-mark>
            M Prime
          </h1>
          <div className={styles.introThumb} data-intro-thumb>
            <img src={img('tall-1')} alt="" />
          </div>
          <p className={`${styles.small} ${styles.introTag}`} data-intro-tag>
            A signature home service
            <br />
            in Coimbatore, Madurai and Chennai
          </p>
        </div>
        <div className={styles.introPanel} data-intro-panel>
          <div className={styles.introFrame} data-intro-frame>
            <img src={img('wide-1')} alt="A home by M Prime Interiors" data-intro-photo />
          </div>
          <p className={`${styles.lead} ${styles.introQuote}`} data-intro-quote>
            Calm, considered and lasting, these homes put the city on pause, so all that matters can quietly settle in.
          </p>
        </div>
      </section>

      {/* ---------- 02 facade / design ---------- */}
      <section className={`${styles.dark} ${styles.facade}`}>
        <div className={styles.facadeHead}>
          <Word text="Design" className={styles.wordBeige} />
          <div className={styles.cols3}>
            {['tall-2', 'tall-3', 'tall-4'].map((n) => (
              <div key={n} className={styles.facadePhoto} data-rise>
                <img src={img(n)} alt="" />
              </div>
            ))}
          </div>
        </div>
        <div className={styles.facadeText}>
          <p className={styles.leadLg} data-fade>
            Every home begins with a single idea, drawn around the way you live.
          </p>
          <p className={`${styles.body} ${styles.facadeNote}`} data-fade>
            We keep the plan quiet and simple, so the materials, the light and the details have room to speak.
          </p>
        </div>
        <div className={styles.bureau}>
          <div className={styles.bureauPhoto} data-zoom>
            <img src={img('wide-3')} alt="" />
          </div>
          <div className={styles.bureauCard} data-fade>
            <p className={styles.small}>The studio</p>
            <p className={styles.lead}>Our lead designers shape the idea of each home, then stay with it to the last cushion.</p>
            <div className={styles.bureauFace}>
              <img src={img('square-2')} alt="" />
            </div>
          </div>
        </div>
        <div className={styles.sky} data-sky>
          <p className={`${styles.lead} ${styles.skyText}`} data-fade>
            Every wall, ceiling and joint is drawn before it is built, so the whole home holds together like one piece of furniture.
          </p>
          <div className={styles.skyBuilding} data-rise-building>
            <img src={img('wide-2')} alt="" />
          </div>
        </div>
      </section>

      {/* ---------- 03 views / light ---------- */}
      <section className={`${styles.light} ${styles.views}`}>
        <Word text="Light" className={styles.wordDark} />
        <div className={styles.viewsPhoto} data-zoom>
          <img src={img('wide-4')} alt="" />
        </div>
        <p className={`${styles.lead} ${styles.viewsText}`} data-fade>
          Behind every curtain, a view planned with care:
          <br />
          windows framed, glare softened
          <br />
          and evenings kept warm
        </p>
      </section>

      {/* ---------- 04 location / process ---------- */}
      <section className={`${styles.beige} ${styles.location}`}>
        <div className={styles.locationPhoto} data-zoom>
          <img src={img('wide-5')} alt="" />
        </div>
        <p className={`${styles.lead} ${styles.locationLead}`} data-fade>
          From the first visit to the day you move in, every step is planned in weeks, not guesses.
        </p>
        <Weeks title="For the design" items={DESIGN} />
        <Weeks title="For the build" items={BUILD} />
        <div className={styles.map} data-fade>
          <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-5 38 C 18 26, 30 50, 52 40 S 82 18, 105 30" />
            <path d="M-5 41 C 18 29, 30 53, 52 43 S 82 21, 105 33" />
            <path d="M10 0 L 30 60 M 55 0 L 48 60 M 0 15 L 100 22 M 0 52 L 100 46 M 78 0 L 92 60" className={styles.mapRoad} />
          </svg>
          {PINS.map((p) => (
            <span key={p.label} className={`${styles.pin} ${p.main ? styles.pinMain : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              <i />
              <span className={styles.small}>{p.label}</span>
            </span>
          ))}
        </div>
        <Word text="Process" className={`${styles.wordDark} ${styles.stickyWord}`} />
      </section>

      {/* ---------- 05 courtyard / materials ---------- */}
      <section className={styles.court} data-court>
        <div className={styles.courtPhoto} data-court-photo>
          <img src={img('wide-6')} alt="" />
        </div>
        <Word text="Materials" className={styles.courtWord} />
      </section>
      <section className={`${styles.light} ${styles.courtBody}`}>
        <p className={`${styles.leadLg} ${styles.courtLead}`} data-fade>
          Materials are chosen in the real light of your home, then repeated with care.
        </p>
        <div className={styles.courtRow}>
          <div className={styles.courtPortrait} data-zoom>
            <img src={img('tall-5')} alt="" />
          </div>
          <p className={`${styles.body} ${styles.courtNote}`} data-fade>
            Veneers, stones, fabrics and metals are laid out together on a board in your room, morning and evening, before anything is ordered.
          </p>
        </div>
        <div className={styles.courtWide}>
          <div className={styles.courtLand} data-zoom>
            <img src={img('land-2')} alt="" />
          </div>
          <p className={styles.body} data-fade>
            A short list of honest materials, used again and again, makes a home feel considered rather than decorated.
          </p>
        </div>
        <div className={styles.cols3}>
          {['square-3', 'tall-6', 'square-4'].map((n, i) => (
            <div key={n} className={styles.media} data-speed={[0.3, -0.25, 0.45][i]}>
              <img src={img(n)} alt="" />
            </div>
          ))}
        </div>
      </section>

      {/* ---------- 06 residences / homes ---------- */}
      <section className={`${styles.dark} ${styles.homes}`}>
        <div className={styles.homesBg} data-zoom>
          <img src={img('land-3')} alt="" />
        </div>
        <div className={styles.homesTop}>
          <Word text="Homes" className={styles.wordLight}>
            <img src={img('square-5')} alt="" />
          </Word>
          <p className={`${styles.small} ${styles.homesSub}`} data-fade>
            Apartments, villas and independent houses
            <br />
            designed room by room
          </p>
        </div>
        <div className={styles.stat}>
          <div data-fade>
            <p className={styles.small}>From</p>
            <p className={styles.statNum} data-count="650">
              650
            </p>
          </div>
          <p className={`${styles.small} ${styles.statLabel}`} data-fade>
            Home size, sq ft
          </p>
          <div className={styles.statRight} data-fade>
            <p className={styles.small}>Up to</p>
            <p className={styles.statNum} data-count="6500">
              6500
            </p>
          </div>
        </div>
        <p className={`${styles.body} ${styles.homesNote}`} data-fade>
          In every bedroom, a wardrobe wall
          <br />
          and a place to sit and read
        </p>
        <div className={styles.stat}>
          <div data-fade>
            <p className={styles.small}>From</p>
            <p className={styles.statNum} data-count="4">
              4
            </p>
          </div>
          <p className={`${styles.small} ${styles.statLabel}`} data-fade>
            3D views per room
          </p>
          <div className={styles.statRight} data-fade>
            <p className={styles.small}>Up to</p>
            <p className={styles.statNum} data-count="12">
              12
            </p>
          </div>
        </div>
        <div className={styles.rooms}>
          <div className={styles.roomsPhoto} data-zoom>
            <img src={img('land-4')} alt="" />
            <p className={`${styles.body} ${styles.roomsCaption}`}>Broad scope for every room</p>
          </div>
          <div>
            <p className={`${styles.small} ${styles.roomsTitle}`}>Rooms</p>
            <ul className={styles.roomList}>
              {ROOMS.map((r, i) => (
                <li key={r} className={room === i ? styles.roomOpen : ''}>
                  <button type="button" onClick={() => setRoom(room === i ? -1 : i)} aria-expanded={room === i}>
                    <span className={styles.leadLg}>{r}</span>
                    <i aria-hidden="true" />
                  </button>
                  <div className={styles.roomBody}>
                    <p className={styles.body}>{ROOM_TEXT[i]}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- 07 lobby / kitchen ---------- */}
      <section className={`${styles.light} ${styles.lobbyHead}`}>
        <p className={styles.small} data-fade>
          The heart of the home
        </p>
      </section>
      <section className={`${styles.light} ${styles.split}`} data-split>
        <div className={styles.splitRow}>
          {'KITC'.split('').map((l, i) => (
            <span key={`a${i}`} className={styles.splitLetter}>
              {l}
            </span>
          ))}
          <span className={styles.splitGap} data-split-gap>
            <img src={img('wide-7')} alt="" />
          </span>
          {'HEN'.split('').map((l, i) => (
            <span key={`b${i}`} className={styles.splitLetter}>
              {l}
            </span>
          ))}
        </div>
        <p className={`${styles.lead} ${styles.splitText}`} data-split-text>
          The kitchen works hardest of all. We draw it around the way you cook, then hide everything that does not need to be seen.
        </p>
      </section>
      <section className={`${styles.light} ${styles.lobbyBody}`}>
        <div className={styles.cols3}>
          {['tall-2', 'square-6', 'tall-3'].map((n) => (
            <div key={n} className={styles.media} data-zoom>
              <img src={img(n)} alt="" />
            </div>
          ))}
        </div>
        <p className={`${styles.body} ${styles.lobbyNote}`} data-fade>
          Tall units, appliance garages and soft close hardware, in finishes that clean in one wipe and still look new after years of Sunday lunches.
        </p>
        <div className={styles.lobbyBig} data-zoom>
          <img src={img('wide-8')} alt="" />
          <p className={`${styles.lead} ${styles.lobbyCaption}`}>Soft light and furniture chosen to last, so the home feels finished on the day you move in.</p>
        </div>
        <div className={styles.lobbySmall} data-zoom>
          <img src={img('land-6')} alt="" />
        </div>
      </section>

      {/* ---------- 08 service ---------- */}
      <section className={`${styles.beige} ${styles.service}`}>
        <Word text="Service" className={styles.wordDark} />
        <div className={styles.serviceGrid}>
          <p className={styles.lead} data-fade>
            M Prime understands what a family needs from a home, and handles every part of it under one roof.
          </p>
          <div className={styles.serviceTabs}>
            <div className={styles.servicePhoto}>
              {SERVICES.map((s, i) => (
                <img key={s.title} src={s.src} alt="" className={service === i ? styles.servicePhotoOn : ''} />
              ))}
            </div>
            <ul role="tablist" className={styles.tabs}>
              {SERVICES.map((s, i) => (
                <li key={s.title}>
                  <button type="button" role="tab" aria-selected={service === i} className={`${styles.small} ${service === i ? styles.tabOn : ''}`} onClick={() => setService(i)}>
                    {s.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <p className={`${styles.body} ${styles.serviceNote}`} data-fade>
            One lead designer, one site supervisor and our own workshop, so drawings, renders and the build never drift apart.
          </p>
        </div>
      </section>

      {/* ---------- 09 engineering / details ---------- */}
      <section className={`${styles.greige} ${styles.details}`}>
        <Word text="Details" className={styles.wordLight} />
        <p className={`${styles.lead} ${styles.detailsLead}`} data-fade>
          The things you never see are planned as carefully as the things you do.
        </p>
        <div className={styles.detailGrid}>
          {DETAILS.map((d) => (
            <div key={d.title} className={styles.detail} data-fade>
              <h3 className={styles.small}>{d.title}</h3>
              <p className={styles.body}>{d.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- 10 parking / warranty ---------- */}
      <section className={`${styles.dark} ${styles.warranty}`}>
        <Word text="Warranty" className={styles.wordBeige} />
        <p className={`${styles.small} ${styles.warrantySub}`} data-fade>
          Every joint is built to last, and we stand behind it
        </p>
        <div className={styles.warrantyRow}>
          <div className={styles.warrantyFig} data-fade>
            <span className={styles.h2} data-count="10">
              10
            </span>
            <p className={styles.body}>Years of warranty on all joinery from our own workshop.</p>
          </div>
          <div className={styles.warrantyPhoto} data-zoom>
            <img src={img('square-7')} alt="" />
          </div>
          <div className={styles.warrantyNotes}>
            <p className={styles.body} data-fade>
              A free check after the first monsoon, to adjust doors and hinges once the wood has settled.
            </p>
            <p className={styles.body} data-fade>
              One phone number for the life of the home: the team that built it looks after it.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- 11 footer ---------- */}
      <footer className={`${styles.light} ${styles.footer}`}>
        <div className={styles.footTop}>
          <a href={waLink()} target="_blank" rel="noopener" className={styles.leadLg}>
            Book a consultation
          </a>
          <nav className={styles.footNav} aria-label="Footer">
            {[
              ['Projects', '/projects/'],
              ['Process', '/process/'],
              ['Studio', '/studio/'],
              ['Contact', '/contact/'],
            ].map(([l, h]) => (
              <a key={h} href={h} className={styles.small}>
                {l}
              </a>
            ))}
          </nav>
        </div>
        <div className={styles.footBottom}>
          <a href="mailto:mprimearchitects@gmail.com" className={styles.small}>
            mprimearchitects@gmail.com
          </a>
          <p className={styles.small}>&copy; 2026 M Prime Interiors, Coimbatore, Madurai, Chennai</p>
        </div>
      </footer>
    </div>
  );
}
