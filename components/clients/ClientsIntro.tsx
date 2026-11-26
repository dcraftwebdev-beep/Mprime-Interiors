import { useEffect, useRef, useState } from 'react';
import styles from './clients.module.css';

/*
 * The opening of Our Clients, in the manner of the M Prime World opening: a wireframe globe turning in the dark,
 * the title glitching in with a colour split and torn scan lines, film grain over everything. When the floor behind
 * is loaded (and the opening has had its moment), the globe rushes towards the viewer and dissolves, and the floor
 * rises out of the dark (ClientGrid.reveal).
 */

type Props = { ready: boolean; onReveal: () => void };

const MIN_MS = 2600; // the opening plays at least this long
const OUT_MS = 1100; // the globe rushing out

export default function ClientsIntro({ ready, onReveal }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'in' | 'out' | 'gone'>('in');
  const t0 = useRef(0);
  const outAt = useRef(0);
  const revealRef = useRef(onReveal);
  revealRef.current = onReveal;

  // leave once the floor is ready and the minimum time has passed
  useEffect(() => {
    if (!ready || phase !== 'in') return;
    const wait = Math.max(0, MIN_MS - (performance.now() - t0.current));
    const id = window.setTimeout(() => {
      outAt.current = performance.now();
      setPhase('out');
      revealRef.current();
      window.setTimeout(() => setPhase('gone'), OUT_MS);
    }, wait);
    return () => window.clearTimeout(id);
  }, [ready, phase]);

  // the globe
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    const buf = document.createElement('canvas');
    const bx = buf.getContext('2d')!;
    const tint = document.createElement('canvas');
    const tx = tint.getContext('2d')!;
    // a coloured copy of the globe, for the colour split
    const ghost = (col: string) => {
      tx.globalCompositeOperation = 'source-over';
      tx.clearRect(0, 0, tint.width, tint.height);
      tx.drawImage(buf, 0, 0);
      tx.globalCompositeOperation = 'source-in';
      tx.fillStyle = col;
      tx.fillRect(0, 0, tint.width, tint.height);
      return tint;
    };
    t0.current = performance.now();
    let raf = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = buf.width = tint.width = Math.round(w * dpr);
      cv.height = buf.height = tint.height = Math.round(h * dpr);
    };
    size();
    window.addEventListener('resize', size);

    const LAT = 14;
    const LNG = 24;
    const SEG = 64;
    // glitch bursts: [start s, length s]
    const bursts = [
      [0.15, 0.45],
      [1.15, 0.22],
      [1.9, 0.3],
    ];

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const t = (now - t0.current) / 1000;
      const out = outAt.current ? Math.min(1, (now - outAt.current) / OUT_MS) : 0;
      const eo = out * out * (3 - 2 * out);
      const R = Math.min(w, h) * 0.34 * (0.92 + 0.08 * Math.min(1, t / 1.2)) * (1 + eo * 2.6);
      const cx = w / 2;
      const cy = h / 2;
      const rot = t * 0.35;
      const tilt = 0.32;
      const appear = Math.min(1, t / 0.9);
      const alpha = appear * (1 - eo);

      bx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bx.clearRect(0, 0, w, h);
      bx.lineWidth = 1;
      const proj = (lat: number, lng: number) => {
        const x = Math.cos(lat) * Math.sin(lng + rot);
        let y = Math.sin(lat);
        let z = Math.cos(lat) * Math.cos(lng + rot);
        const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
        z = y * Math.sin(tilt) + z * Math.cos(tilt);
        y = y2;
        return [cx + x * R, cy - y * R, z] as const;
      };
      const line = (pts: (readonly [number, number, number])[]) => {
        for (let i = 1; i < pts.length; i++) {
          const z = (pts[i][2] + pts[i - 1][2]) / 2;
          bx.strokeStyle = `rgba(239,230,216,${(z > 0 ? 0.55 : 0.12) * alpha})`;
          bx.beginPath();
          bx.moveTo(pts[i - 1][0], pts[i - 1][1]);
          bx.lineTo(pts[i][0], pts[i][1]);
          bx.stroke();
        }
      };
      for (let i = 1; i < LAT; i++) {
        const lat = -Math.PI / 2 + (i / LAT) * Math.PI;
        line(Array.from({ length: SEG + 1 }, (_, k) => proj(lat, (k / SEG) * Math.PI * 2)));
      }
      for (let j = 0; j < LNG; j++) {
        const lng = (j / LNG) * Math.PI * 2;
        line(Array.from({ length: SEG / 2 + 1 }, (_, k) => proj(-Math.PI / 2 + (k / (SEG / 2)) * Math.PI, lng)));
      }

      // composite: colour split, plus torn horizontal slices during a burst
      const burst = bursts.some(([s, l]) => t > s && t < s + l) || (out > 0 && out < 0.35);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      const shift = (burst ? 6 : 1.5) * dpr;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.7;
      // red and cyan ghosts either side
      ctx.drawImage(ghost('#ff2a3a'), -shift, 0);
      ctx.drawImage(ghost('#20e0ff'), shift, 0);
      ctx.globalAlpha = 1;
      if (!burst) {
        ctx.drawImage(buf, 0, 0);
      } else {
        let y = 0;
        while (y < cv.height) {
          const sh = (8 + Math.random() * 60) * dpr;
          const dx = Math.random() < 0.35 ? (Math.random() - 0.5) * 90 * dpr : 0;
          ctx.drawImage(buf, 0, y, cv.width, sh, dx, y, cv.width, sh);
          y += sh;
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
    };
  }, []);

  if (phase === 'gone') return null;
  return (
    <div className={`${styles.intro} ${phase === 'out' ? styles.introOut : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.introGlobe} />
      <div className={styles.introTitle}>
        <span className={styles.introWord} data-text="M PRIME">
          M PRIME
        </span>
        <em className={styles.introWord} data-text="CLIENTS">
          CLIENTS
        </em>
      </div>
      <p className={styles.introHint}>Drag to explore our clients</p>
    </div>
  );
}
