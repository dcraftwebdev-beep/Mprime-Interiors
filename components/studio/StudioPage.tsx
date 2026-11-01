import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import NavBar from '../standalone/NavBar';
import { BG_BLUSH, BG_MUSTARD, PRESETS } from './palettes';
import type { Control, MouseState } from './SphereField';
import styles from './studio.module.css';

// three.js needs the browser, so the field is loaded on the client only
const SphereField = dynamic(() => import('./SphereField'), { ssr: false });

type Phase = 'loading' | 'leaving' | 'done';

const SITE_PINK = '#efded9';

/** Fades and rises into view once, when it is about a third visible. */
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
      { threshold: 0.3 },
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

const STUDIO_FACTS = [
  'Interior design and 3D visualisation under one roof',
  'One designer with you from first sketch to handover',
  'Homes, workplaces and hospitality across Tamil Nadu',
];

const SERVICES = [
  {
    name: 'Residential interiors',
    text: 'Apartments, villas and independent houses planned around the way your family actually lives, room by room.',
    tags: ['Space planning', 'Kitchens', 'Wardrobes', 'Lighting'],
  },
  {
    name: 'Commercial interiors',
    text: 'Offices, clinics and showrooms that work hard all day and still feel calm to walk into.',
    tags: ['Workplaces', 'Clinics', 'Retail', 'Showrooms'],
  },
  {
    name: 'Hospitality interiors',
    text: 'Cafes, restaurants and boutique stays with a clear identity, built to take daily wear without losing it.',
    tags: ['Cafes', 'Restaurants', 'Boutique stays'],
  },
  {
    name: '3D visualisation',
    text: 'Photoreal renders of every room before work starts, so materials, light and furniture are agreed on screen, not on site.',
    tags: ['Photoreal renders', 'Material boards', 'Lighting studies'],
  },
  {
    name: 'Walkthrough films',
    text: 'Animated walkthroughs and 360° views of the finished space, for homeowners, builders and marketing.',
    tags: ['Animated walkthroughs', '360° views', 'Builder marketing'],
  },
  {
    name: 'Turnkey execution',
    text: 'Carpentry, electrical, false ceiling, paint and site supervision handled by our own team, through to styling and handover.',
    tags: ['Site supervision', 'Joinery', 'Styling', 'Handover'],
  },
];

const APPROACH = [
  { n: '01', title: 'Listen', text: 'A first conversation and a site visit. We measure, photograph and learn how the space is used today.' },
  { n: '02', title: 'Visualise', text: 'Layouts, material boards and 3D renders, reviewed together until every room feels right.' },
  { n: '03', title: 'Build', text: 'Drawings, quantities and a schedule, then our team on site until the last cushion is placed.' },
];

const FOOTER_LINKS: [string, string][] = [
  ['Projects', '/projects/'],
  ['Process', '/process/'],
  ['Symphony of Spaces', '/symphony-of-spaces/'],
  ['Contact', '/contact/'],
];

export default function StudioPage() {
  const preset = PRESETS[0];
  const [phase, setPhase] = useState<Phase>('loading');
  const [bgStage, setBgStage] = useState(0);
  const control = useRef<Control>({ progress: 0, started: false });
  const mouse = useRef<MouseState>({ x: 99, y: 99, isDown: false });
  const phaseRef = useRef<Phase>('loading');
  phaseRef.current = phase;

  // the cube loader stays until the scene has drawn its first frame (and at least a short moment), then fades out
  // and lets the spheres fly in
  const onReady = useCallback(() => {
    const shownFor = performance.now();
    window.setTimeout(() => {
      setPhase('leaving');
      control.current.started = true;
      window.setTimeout(() => setPhase('done'), 800);
    }, Math.max(0, 900 - shownFor));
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
      if (phaseRef.current === 'loading' && window.scrollY > 0) window.scrollTo(0, 0); // held at the top while loading
      const vh = window.innerHeight || 1;
      const progress = window.scrollY / vh;
      control.current.progress = progress;
      const stage = progress > 3.1 ? 3 : progress > 1.55 ? 2 : progress > 0.7 ? 1 : 0;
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

  const revealed = phase !== 'loading';
  // the field's own tints while the spheres are on screen, then the site pink once they have flown past
  const bg = [preset.bg, BG_MUSTARD, BG_BLUSH, SITE_PINK][bgStage];

  return (
    <div className={styles.page}>
      <div className={styles.bg} style={{ background: bg }} />
      <SphereField hero={preset.pal} control={control} mouse={mouse} onReady={onReady} />

      {/* loader: the site's rotating letter cube on pink */}
      {phase !== 'done' && (
        <div className={`${styles.loader} ${phase === 'leaving' ? styles.loaderOut : ''}`} role="progressbar" aria-label="Loading">
          <div className={styles.cubeWrap}>
            <div className={styles.cube}>
              {['M', 'P', 'R', 'I', 'M', 'E'].map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      <NavBar tone="light" current="/studio/" />

      <main className={styles.main}>
        {/* 01 hero: the spheres float */}
        <section className={`${styles.screen} ${styles.hero}`}>
          <div className={`${styles.heroIn} ${revealed ? styles.heroShown : ''}`}>
            <p className={styles.label}>(Studio)</p>
            <h1 className={styles.heroTitle}>
              Interiors, <em>designed</em>
              <br />
              and seen in 3D first.
            </h1>
            <div className={styles.heroFoot}>
              <p className={styles.lead}>M Prime Interiors is an interior design and 3D visualisation studio in Trichy. We plan the room, show it to you in 3D, then build it.</p>
              <p className={styles.scrollCue}>(Scroll)</p>
            </div>
          </div>
        </section>

        {/* 02 about: the spheres fall and settle */}
        <section className={`${styles.screen} ${styles.split}`}>
          <Reveal>
            <p className={styles.label}>About the studio</p>
            <h2 className={styles.title}>
              A small studio,
              <br />
              <em>one team.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.15} className={styles.splitRight}>
            <p className={styles.lead}>
              Designers, 3D artists and site supervisors working side by side, so what you approve on screen is exactly what gets built. Every project gets one lead designer who stays with you to the end.
            </p>
            <ul className={styles.numbered}>
              {STUDIO_FACTS.map((f, i) => (
                <li key={f}>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {f}
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        {/* 03 3D studio: the spheres gather into a shape */}
        <section className={`${styles.screen} ${styles.split} ${styles.splitEnd}`}>
          <Reveal>
            <p className={styles.label}>3D studio</p>
            <h2 className={styles.title}>
              See it before
              <br />
              <em>it&apos;s built.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.15} className={styles.splitRight}>
            <p className={styles.lead}>Photoreal renders, material studies and walkthrough films of your space, so light, finish and furniture are settled long before anyone picks up a tool.</p>
            <p className={styles.hint}>(Move your cursor through the field)</p>
          </Reveal>
        </section>

        {/* 04 handover: the spheres rush past the camera */}
        <section className={`${styles.screen} ${styles.release}`}>
          <Reveal>
            <p className={styles.label}>Handover</p>
            <h2 className={styles.title}>
              Then, it&apos;s <em>yours.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.15}>
            <p className={`${styles.lead} ${styles.releaseLead}`}>Our own team on site for carpentry, ceilings, lighting and paint, then styling down to the last cushion.</p>
          </Reveal>
        </section>

        {/* the field has flown past: the rest of the page is on the site pink */}
        <div className={styles.solid}>
          <section className={styles.block}>
            <div className={styles.blockHead}>
              <Reveal>
                <p className={styles.label}>Services</p>
                <h2 className={styles.title}>
                  What we <em>do</em>
                </h2>
              </Reveal>
            </div>
            <ol className={styles.services}>
              {SERVICES.map((s, i) => (
                <li key={s.name}>
                  <Reveal className={styles.service}>
                    <span className={styles.serviceNo}>{String(i + 1).padStart(2, '0')}</span>
                    <h3 className={styles.serviceName}>{s.name}</h3>
                    <div className={styles.serviceBody}>
                      <p>{s.text}</p>
                      <p className={styles.tags}>{s.tags.join(' / ')}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </section>

          <section className={styles.block}>
            <div className={styles.blockHead}>
              <Reveal>
                <p className={styles.label}>How we work</p>
                <h2 className={styles.title}>
                  Three steps, <em>no surprises.</em>
                </h2>
              </Reveal>
            </div>
            <div className={styles.approach}>
              {APPROACH.map((a, i) => (
                <Reveal key={a.n} delay={i * 0.1} className={styles.step}>
                  <p className={styles.stepNo}>{a.n}</p>
                  <h3 className={styles.stepTitle}>{a.title}</h3>
                  <p>{a.text}</p>
                </Reveal>
              ))}
            </div>
            <Reveal>
              <a className={styles.textLink} href="/process/">
                See the full process
              </a>
            </Reveal>
          </section>

          <footer className={styles.footer}>
            <Reveal>
              <p className={styles.label}>Start a project</p>
              <a className={styles.cta} href="/contact/">
                Book a <em>consultation</em>
              </a>
            </Reveal>
            <div className={styles.footBar}>
              <a href="mailto:hello@mprimeinteriors.example">hello@mprimeinteriors.example</a>
              <nav aria-label="Footer">
                {FOOTER_LINKS.map(([label, href]) => (
                  <a key={href} href={href}>
                    {label}
                  </a>
                ))}
              </nav>
              <p>&copy; 2026 M Prime Interiors, Trichy</p>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
