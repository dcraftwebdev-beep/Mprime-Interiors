import { useScrollStory } from './useScrollStory';
import Header from '../syb/Header';
import { PROJECTS, pic } from '../../content/projects.mjs';
import styles from './work.module.css';

// seven projects on the ring, then the empty slot that invites the visitor in
const RING = PROJECTS.filter((p) => p.key !== 'experiment').slice(0, 7);
const N = RING.length + 1;
const STEP = 0.62; // radians between neighbours on the ring

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export default function Work() {
  const root = useScrollStory(({ gsap, ScrollTrigger, root: el }) => {
    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-card]'));
    const l1 = el.querySelector<HTMLElement>('[data-l1]')!;
    const l2 = el.querySelector<HTMLElement>('[data-l2]')!;
    const title = el.querySelector<HTMLElement>('[data-title]')!;

    let target = 0, shown = 0, last = 0;
    ScrollTrigger.create({ trigger: '[data-track]', start: 'top top', end: 'bottom bottom', onUpdate: (self) => { target = self.progress; } });

    const frame = () => {
      shown += (target - shown) * (1 - Math.pow(0.88, gsap.ticker.deltaRatio()));
      const vel = (shown - last) * 60;
      last = shown;
      const blur = clamp(Math.abs(vel) * 9, 0, 9);
      const W = window.innerWidth, H = window.innerHeight;
      const base = Math.min(W * 0.27, 330);
      // ring position: card i sits STEP radians from its neighbour; scrolling walks the ring from left to right
      const u = -1.1 + shown * (N + 1.2);

      cards.forEach((c, i) => {
        const phi = (i - u) * STEP;
        const vis = 1 - smooth(1.05, 1.3, Math.abs(phi));
        const x = Math.sin(phi) * W * 0.58;
        const z = (Math.cos(phi) - 1) * W * 0.45;
        const y = Math.sin(i * 1.9) * H * 0.07 - Math.abs(phi) * H * 0.03;
        c.style.opacity = String(vis);
        c.style.visibility = vis < 0.01 ? 'hidden' : 'visible';
        c.style.zIndex = String(100 - Math.round(Math.abs(phi) * 20));
        c.style.width = `${base}px`;
        c.style.filter = `blur(${(blur * (0.4 + Math.abs(phi))).toFixed(2)}px)`;
        c.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${-phi * 0.95}rad) rotateZ(${-4 + Math.sin(i * 2.3) * 3}deg) translate(-50%, -50%)`;
      });

      // headline: first line settles, then the second joins, then everything lets go at the end
      const a = smooth(0.0, 0.12, shown), b = smooth(0.28, 0.4, shown), out = smooth(0.985, 1, shown);
      l1.style.opacity = String(a * (1 - out));
      l1.style.transform = `translateY(${(1 - a) * 16}px)`;
      l2.style.opacity = String(b * (1 - out));
      l2.style.transform = `translateY(${(1 - b) * 16}px)`;
      title.style.transform = `translate(-50%, -50%) scale(${1 + out * 0.04})`;
    };
    gsap.ticker.add(frame);
    return () => gsap.ticker.remove(frame);
  });

  return (
    <div ref={root} className={styles.page}>
      <Header tone="light" />
      <div className={styles.track} data-track>
      <section className={styles.stage} data-stage>
        <div className={styles.bg} aria-hidden="true" />
        <h2 className={styles.title} data-title>
          <span data-l1 className={styles.line}>Made for you.</span>
          <span data-l2 className={styles.line}>Without limits.</span>
        </h2>
        <div className={styles.ring}>
          {RING.map((p, i) => (
            <a key={p.slug} href={p.link} data-card className={styles.card} aria-label={`${p.title}, ${p.description}`}>
              <img src={`/dummy/land-${(i % 6) + 1}.jpg`} alt="" draggable={false} />
            </a>
          ))}
          <a href="/contact/" data-card className={`${styles.card} ${styles.empty}`}>
            <span>Your website, ready in ten working days.</span>
          </a>
        </div>
      </section>
      </div>
    </div>
  );
}
