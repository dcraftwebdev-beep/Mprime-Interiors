import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import NavBar from '../standalone/NavBar';
import { BG_BLUSH, BG_MUSTARD, PRESETS } from './palettes';
import type { Control, MouseState } from './GravityField';
import styles from './gravity.module.css';

// three.js needs the browser, so the field is loaded on the client only
const GravityField = dynamic(() => import('./GravityField'), { ssr: false });

type Phase = 'loading' | 'intro' | 'leaving' | 'done';

const Icon = {
  sliders: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </svg>
  ),
  down: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  ),
  pointer: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4l14 6-6 2-2 6z" />
    </svg>
  ),
  out: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17L17 7M8 7h9v9" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  reset: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
    </svg>
  ),
  arrow: (
    <svg viewBox="0 0 8 9.4" width="8" height="9.4" fill="currentColor" aria-hidden="true">
      <path d="M0 0h8v8H6.4V2.7L1.1 8 0 6.9l5.3-5.3H0z" />
    </svg>
  ),
};

// A hand-built wavy line (smooth curve through noisy points) that the loader draws from left to right.
const WAVE = (() => {
  const N = 40;
  const pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push([t * 1923, 120 + Math.sin(t * 9.2) * 38 + Math.sin(t * 23.1 + 1.3) * 14 + Math.sin(t * 4.1 + 0.6) * 26]);
  }
  let d = `M${pts[0][0]} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
})();

/** Fades and rises into view once, when it is about 45% visible. */
function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`${styles.reveal} ${seen ? styles.revealIn : ''} ${className}`} style={{ transitionDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

const CARDS = [
  { n: '01', key: 'Planning', value: 'Zoned layouts', text: 'Every room planned around how you actually live.' },
  { n: '02', key: 'Materials', value: 'Warm and tactile', text: 'Chosen in the real light of your home, never on a screen.' },
  { n: '03', key: 'Light', value: 'Layered, not flat', text: 'Ambient, task and accent light kept in balance.' },
];

const MARQUEE = ['Less clutter', 'More calm', 'Design with weight', "Let's build"];

const FOOTER_COLS = [
  { title: 'Studio', links: [['Projects', '/projects/'], ['Process', '/process/'], ['Work', '/work/'], ['Contact', '/contact/']] },
  { title: 'Explore', links: [['Home', '/'], ['Symphony of Spaces', '/symphony-of-spaces/'], ['World', '/world/'], ['Gravity', '/gravity/']] },
  { title: 'Social', links: [['Instagram', '#'], ['Facebook', '#'], ['Pinterest', '#'], ['Houzz', '#']] },
];

export default function GravityPage() {
  const [presetId, setPresetId] = useState(PRESETS[0].id);
  const preset = PRESETS.find((p) => p.id === presetId)!;
  const [phase, setPhase] = useState<Phase>('loading');
  const [bgStage, setBgStage] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const control = useRef<Control>({ progress: 0, started: false });
  const mouse = useRef<MouseState>({ x: 99, y: 99, isDown: false });
  const phaseRef = useRef<Phase>('loading');
  phaseRef.current = phase;
  const readyRef = useRef(false);
  const lineRef = useRef<SVGPathElement>(null);

  // the scene reports ready once its first frame has rendered
  const onReady = useCallback(() => {
    readyRef.current = true;
  }, []);

  // loader progress: eases toward 92% on its own, then runs to 100% once the scene is ready.
  // The copper line is drawn to that fraction; at 100% the loader hands over to the Enter screen.
  useEffect(() => {
    let raf = 0;
    let timer = 0;
    let last = performance.now();
    let value = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const ready = readyRef.current;
      value += ((ready ? 100 : 92) - value) * (ready ? 6 : 1.7) * dt;
      if (ready && value >= 99.4) value = 100;
      if (lineRef.current) lineRef.current.style.strokeDashoffset = String(1 - value / 100);
      if (ready && value >= 99.9) {
        timer = window.setTimeout(() => setPhase((p) => (p === 'loading' ? 'intro' : p)), 500);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, []);

  // pointer tracking: the cursor repels the spheres everywhere on the page
  useEffect(() => {
    const move = (e: PointerEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const down = () => (mouse.current.isDown = true);
    const up = () => (mouse.current.isDown = false);
    window.addEventListener('pointermove', move);
    window.addEventListener('mousedown', down);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('mousedown', down);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  // smooth scroll (lerp 0.09) and scroll -> physics progress
  useEffect(() => {
    let raf = 0;
    let lenis: { raf: (t: number) => void; destroy: () => void } | null = null;
    let queued = false;
    let cancelled = false;

    const update = () => {
      queued = false;
      if (phaseRef.current !== 'done' && phaseRef.current !== 'leaving' && window.scrollY > 0) window.scrollTo(0, 0); // held at the top until the loader is entered
      const vh = window.innerHeight || 1;
      const progress = window.scrollY / vh;
      control.current.progress = progress;
      const stage = progress > 1.55 ? 2 : progress > 0.7 ? 1 : 0;
      setBgStage((s) => (s === stage ? s : stage));
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };

    (async () => {
      const { default: Lenis } = await import('lenis');
      if (cancelled) return;
      lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
      const loop = (t: number) => {
        lenis!.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    })();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      lenis?.destroy();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const enter = () => {
    if (phase !== 'intro') return;
    setPhase('leaving');
    control.current.started = true; // releases the fly-in of the spheres
    window.setTimeout(() => setPhase('done'), 900);
  };

  const revealed = phase === 'leaving' || phase === 'done';
  const bg = bgStage === 0 ? preset.bg : bgStage === 1 ? BG_MUSTARD : BG_BLUSH;

  return (
    <div className={styles.page} data-revealed={revealed}>
      <div className={styles.bg} style={{ background: bg }} />
      <GravityField hero={preset.pal} control={control} mouse={mouse} onReady={onReady} />

      {/* loader: the Symphony of Spaces entrance. A plain dark cover with the wordmark and a copper line that draws itself, then the title and a white Enter pill */}
      {phase !== 'done' && (
        <div className={`${styles.loader} ${phase === 'leaving' ? styles.loaderOut : ''}`} data-phase={phase} role="dialog" aria-label="Enter Gravity of Space">
          <div className={`${styles.loading} ${phase === 'loading' ? styles.loadingOn : ''}`} aria-hidden={phase !== 'loading'}>
            <div className={styles.logo}>
              <span className={styles.logoThe}>The</span>
              <span className={styles.logoMain}>Gravity of Space</span>
            </div>
            <svg className={styles.wave} viewBox="0 0 1923 243" preserveAspectRatio="none" fill="none">
              <path d={WAVE} stroke="#f5efe6" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="3 6" />
              <path ref={lineRef} d={WAVE} pathLength={1} stroke="#c98a4b" strokeWidth="1.4" strokeDasharray="1" strokeDashoffset="1" />
            </svg>
          </div>
          <div className={`${styles.intro} ${phase === 'intro' ? styles.introIn : ''}`}>
            <h1 className={styles.introTitle}>
              <span className={styles.the}>The</span>
              <span className={styles.introMain}>Gravity of Space</span>
            </h1>
            <p className={styles.introText}>Watch a room find its weight, then settle into form.</p>
            <button type="button" className={styles.enter} onClick={enter} disabled={phase !== 'intro'}>
              <span>Enter</span>
              {Icon.arrow}
            </button>
          </div>
        </div>
      )}

      {/* our usual header */}
      <div className={`${styles.chrome} ${revealed ? styles.chromeIn : ''}`}>
        {/* light text over the dark loader, dark text once the page is revealed */}
        <NavBar tone={revealed ? 'light' : 'dark'} current="/gravity/" />
        <button type="button" className={styles.controlsBtn} onClick={() => setDrawer(true)} aria-label="Open palette controls">
          {Icon.sliders}
        </button>
      </div>

      <main className={styles.main}>
        {/* 01 hero */}
        <section className={`${styles.section} ${styles.hero}`}>
          <div className={`${styles.heroRow} ${revealed ? styles.heroIn : ''}`}>
            <div className={styles.heroLeft}>
              <p className={styles.eyebrow} style={{ transitionDelay: '0.15s' }}>[ Interior studio ]</p>
              <h2 className={styles.heroTitle} style={{ transitionDelay: '0.28s' }}>
                Less clutter.
                <br />
                More <em>calm.</em>
              </h2>
            </div>
            <div className={styles.heroRight} style={{ transitionDelay: '0.45s' }}>
              <p className={styles.heroText}>We design interiors that remove distraction and give every room a quiet, settled presence.</p>
              <p className={styles.credit}>&copy; 2026 M Prime Interiors, Trichy</p>
              <p className={styles.scrollCue}>
                {Icon.down}
                <span>Scroll</span>
              </p>
            </div>
          </div>
        </section>

        {/* 02 weight */}
        <section className={`${styles.section} ${styles.drop}`}>
          <div className={styles.dropGrid}>
            <div className={styles.dropLeft}>
              <Reveal>
                <p className={styles.label}>[ 02 / Weight ]</p>
              </Reveal>
              <Reveal delay={0.1}>
                <h2 className={styles.h2}>
                  When clutter
                  <br />
                  <em>lets go.</em>
                </h2>
              </Reveal>
              <Reveal delay={0.2}>
                <p className={`${styles.body} ${styles.dropBody}`}>
                  Keep scrolling and the field surrenders to gravity. Every sphere obeys real simulated physics, mass, momentum and bounce, tumbling down and bouncing off the floor until the energy finally settles, the way a well planned room comes to rest.
                </p>
              </Reveal>
            </div>
            <Reveal delay={0.25} className={styles.cards}>
              {CARDS.map((c) => (
                <div key={c.n} className={styles.card}>
                  <div className={styles.cardIn}>
                    <div className={styles.cardHead}>
                      <span>{c.n}</span>
                      <span className={styles.cardKey}>{c.key}</span>
                      <i />
                    </div>
                    <p className={styles.cardValue}>{c.value}</p>
                    <p className={styles.cardText}>{c.text}</p>
                  </div>
                </div>
              ))}
            </Reveal>
          </div>
        </section>

        {/* 03 form */}
        <section className={`${styles.section} ${styles.shape}`}>
          <div>
            <Reveal>
              <p className={styles.label}>[ 03 / Form ]</p>
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className={`${styles.h2} ${styles.shapeTitle}`}>
                Chaos, then <em>home.</em>
              </h2>
            </Reveal>
          </div>
          <div className={styles.shapeNote}>
            <Reveal delay={0.15}>
              <p className={styles.body}>Out of free fall, the field gathers into a single shape, the way scattered ideas become a home. Move your cursor through it and watch the order ripple, scatter and recover.</p>
            </Reveal>
            <Reveal delay={0.28}>
              <span className={styles.pill}>
                {Icon.pointer}
                <span>Swipe through it</span>
              </span>
            </Reveal>
          </div>
        </section>

        {/* 04 release */}
        <section className={`${styles.section} ${styles.release}`}>
          <Reveal>
            <p className={styles.label}>[ 04 / Release ]</p>
          </Reveal>
          <Reveal delay={0.12}>
            <h2 className={`${styles.h2} ${styles.releaseTitle}`}>
              And then,
              <br />
              <em>weightless.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.24}>
            <p className={`${styles.body} ${styles.releaseBody}`}>The whole field lifts off the screen and rushes past you, every sphere accelerating toward the lens until nothing remains but light. Less clutter. More calm.</p>
          </Reveal>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.bloomA} />
        <div className={styles.bloomB} />
        <div className={styles.marquee}>
          <div className={styles.track}>
            {[0, 1].map((rep) => (
              <div key={rep} className={styles.trackSet} aria-hidden={rep === 1}>
                {MARQUEE.map((w) => (
                  <span key={w + rep}>
                    {w}
                    <i />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className={styles.footBody}>
          <div className={styles.footGrid}>
            <Reveal className={styles.cta}>
              <p className={styles.footLabel}>[ Let&apos;s collaborate ]</p>
              <h3>
                Have a space
                <br />
                with real weight?
              </h3>
              <a href="mailto:hello@mprimeinteriors.example" className={styles.mail}>
                <span>hello@mprimeinteriors.example</span>
                <b>{Icon.out}</b>
              </a>
            </Reveal>
            <div className={styles.cols}>
              {FOOTER_COLS.map((col) => (
                <div key={col.title}>
                  <p className={styles.footLabel}>{col.title}</p>
                  <ul>
                    {col.links.map(([label, href]) => (
                      <li key={label}>
                        <a href={href}>
                          {label}
                          {Icon.out}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.footBar}>
            <p>
              <b>M PRIME</b>
              <i />
              <span>&copy; 2026 M Prime Interiors. All rights reserved.</span>
            </p>
          </div>
        </div>
      </footer>

      {/* palette drawer */}
      <div className={`${styles.scrim} ${drawer ? styles.scrimOn : ''}`} onClick={() => setDrawer(false)} />
      <aside className={`${styles.drawer} ${drawer ? styles.drawerOn : ''}`} aria-hidden={!drawer} aria-label="Studio controls">
        <header>
          <p>
            {Icon.sliders}
            <b>Studio Controls</b>
          </p>
          <button type="button" onClick={() => setDrawer(false)} aria-label="Close">
            {Icon.close}
          </button>
        </header>
        <p className={styles.note}>Set the hero sphere palette. As you scroll, the scene morphs to mustard, then blush as the heart assembles.</p>
        <p className={styles.drawerLabel}>Hero palette</p>
        <div className={styles.presets}>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={p.id === presetId ? styles.presetOn : ''} onClick={() => setPresetId(p.id)}>
              <span>
                <b>{p.name}</b>
                <i style={{ background: p.swatch }} />
              </span>
              <small>{p.desc}</small>
            </button>
          ))}
        </div>
        <footer>
          <p>
            <span>Render engine</span>
            <span>Three.js WebGL</span>
          </p>
          <p>
            <span>Dynamics solver</span>
            <span>3D collision Verlet</span>
          </p>
          <button type="button" onClick={() => setPresetId(PRESETS[0].id)}>
            {Icon.reset}
            <span>Reset defaults</span>
          </button>
        </footer>
      </aside>
    </div>
  );
}
