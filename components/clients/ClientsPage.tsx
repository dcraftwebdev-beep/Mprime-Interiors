import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { CLIENTS, FLOOR_IMAGES, isFilm } from './clientData';
import type { ClientGrid as Grid, Quad } from './ClientGrid';
import ClientsIntro from './ClientsIntro';
import styles from './clients.module.css';

/*
 * Our Clients: a bird's eye view of everyone we have worked with.
 *
 * Every client is a cluster of six pictures on an endless, gently curved floor (ClientGrid). Drag or scroll to roam,
 * hover to lift a cluster, click it: its six pictures leave the floor, straighten and fly up into place as the top of
 * that client's gallery, while the floor dims behind. The gallery scrolls; the round button (or Escape) flies the
 * pictures back down into the floor. No navigation bar: a small pill appears only inside a client.
 */

type Mode = 'grid' | 'opening' | 'open' | 'closing';

// the floor starts over Coimbatore, one of our studio cities, and the corner readouts track the view like a map
const LAT0 = 11.0168;
const LNG0 = 76.9558;

const TICKER = [
  'Now booking homes, workspaces and hospitality projects for the new year',
  ...CLIENTS.slice(0, 10).map((c) => `${c.title} handed over in ${c.city}, ${c.year}`),
];

const easeIO = gsap.parseEase('expo.inOut');

const rectQuad = (r: DOMRect): Quad => [r.left, r.top, r.right, r.top, r.right, r.bottom, r.left, r.bottom];
const lerpQuad = (a: Quad, b: Quad, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Quad;

export default function ClientsPage() {
  const floorRef = useRef<HTMLDivElement>(null);
  const flightRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const latRef = useRef<HTMLSpanElement>(null);
  const lngRef = useRef<HTMLSpanElement>(null);
  const grid = useRef<Grid | null>(null);
  const quadToMatrix = useRef<((w: number, h: number, q: Quad) => string) | null>(null);
  const openKey = useRef<string | null>(null);
  const startQuads = useRef<Quad[]>([]);
  const busy = useRef(false);
  const openRef = useRef<(c: number, key: string) => void>(() => {});

  const [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [mode, setMode] = useState<Mode>('grid');
  const [client, setClient] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [swap, setSwap] = useState(false);

  // ---- the floor ----
  useEffect(() => {
    let alive = true;
    let g: Grid | null = null;
    import('./ClientGrid').then(({ ClientGrid, quadToMatrix: qm }) => {
      if (!alive || !floorRef.current) return;
      quadToMatrix.current = qm;
      g = new ClientGrid(floorRef.current, {
        clients: CLIENTS,
        images: FLOOR_IMAGES,
        onReady: () => setReady(true),
        onHover: (c) => setHover(c),
        onOpen: (c, key) => openRef.current(c, key),
        onCoords: (x, y) => {
          if (latRef.current) latRef.current.textContent = (LAT0 - y * 0.0137).toFixed(6);
          if (lngRef.current) lngRef.current.textContent = (LNG0 + x * 0.0141).toFixed(6);
        },
      });
      grid.current = g;
    });
    return () => {
      alive = false;
      g?.dispose();
      grid.current = null;
    };
  }, []);

  // ---- flight: six pictures moving between the floor and the gallery ----
  const fly = useCallback((from: Quad[], to: Quad[], srcs: string[], back: boolean, done: () => void) => {
    const layer = flightRef.current;
    const qm = quadToMatrix.current;
    if (!layer || !qm) return done();
    layer.innerHTML = '';
    // each picture is laid out at its gallery size and mapped onto the quad, so it ends exactly on its gallery slot
    const sizes = (back ? from : to).map((q) => [Math.max(1, q[2] - q[0]), Math.max(1, q[7] - q[1])] as const);
    const els = srcs.map((src, i) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.className = styles.flyImg;
      img.style.width = `${sizes[i][0]}px`;
      img.style.height = `${sizes[i][1]}px`;
      img.style.transform = qm(sizes[i][0], sizes[i][1], from[i]);
      layer.appendChild(img);
      return img;
    });
    const tl = gsap.timeline({
      onComplete: () => {
        done();
        // keep the pictures a frame longer, until whatever replaces them has painted
        requestAnimationFrame(() => requestAnimationFrame(() => (layer.innerHTML = '')));
      },
    });
    els.forEach((el, i) => {
      const s = { t: 0 };
      const order = back ? 5 - i : i;
      tl.to(
        s,
        {
          t: 1,
          duration: 1.15,
          ease: 'none',
          onUpdate: () => {
            el.style.transform = qm(sizes[i][0], sizes[i][1], lerpQuad(from[i], to[i], easeIO(s.t)));
          },
        },
        order * 0.055
      );
    });
  }, []);

  const open = useCallback((c: number, key: string) => {
    if (busy.current || !grid.current) return;
    busy.current = true;
    grid.current.freeze(true);
    startQuads.current = grid.current.tileQuads(key);
    openKey.current = key;
    setClient(c);
    setMode('opening');
  }, []);
  openRef.current = open;

  // once the gallery is laid out (hidden), measure its first six slots and fly the pictures up into them
  useLayoutEffect(() => {
    if (mode !== 'opening' || client === null) return;
    const g = galleryRef.current;
    if (!g) return;
    g.scrollTop = 0;
    const slots = [...g.querySelectorAll<HTMLElement>('[data-slot]')].slice(0, 6);
    const to = slots.map((s) => rectQuad(s.getBoundingClientRect()));
    grid.current?.setSelected(openKey.current);
    fly(startQuads.current, to, CLIENTS[client].tiles, false, () => {
      setMode('open');
      busy.current = false;
    });
  }, [mode, client, fly]);

  const close = useCallback(() => {
    if (busy.current || mode !== 'open' || client === null) return;
    const g = galleryRef.current;
    if (!g || !grid.current) return;
    busy.current = true;
    const finish = () => {
      grid.current?.setSelected(null);
      grid.current?.freeze(false);
      setMode('grid');
      setClient(null);
      busy.current = false;
    };
    const go = () => {
      const slots = [...g.querySelectorAll<HTMLElement>('[data-slot]')].slice(0, 6);
      const from = slots.map((s) => rectQuad(s.getBoundingClientRect()));
      const to = openKey.current ? grid.current!.tileQuads(openKey.current) : [];
      if (to.length < 6) return finish(); // the cluster is not drawn any more: just fade back
      setMode('closing');
      fly(from, to, CLIENTS[client].tiles, true, finish);
    };
    // back to the top of the gallery first, so the six pictures are where the flight starts
    if (g.scrollTop > 4) {
      gsap.to(g, { scrollTop: 0, duration: Math.min(0.9, 0.25 + g.scrollTop / 3000), ease: 'power2.inOut', onComplete: go });
    } else go();
  }, [mode, client, fly]);

  // switch to another client from inside a gallery (pill menu, next client)
  const switchTo = useCallback(
    (c: number) => {
      if (busy.current || mode !== 'open' || c === client) return;
      busy.current = true;
      setSwap(true);
      setTimeout(() => {
        setClient(c);
        const key = grid.current?.keyFor(c) ?? null;
        if (key) {
          openKey.current = key;
          grid.current?.setSelected(key);
        }
        if (galleryRef.current) galleryRef.current.scrollTop = 0;
        requestAnimationFrame(() => {
          setSwap(false);
          busy.current = false;
        });
      }, 380);
    },
    [mode, client]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const c = client !== null ? CLIENTS[client] : null;
  const next = client !== null ? (client + 1) % CLIENTS.length : 0;
  const inside = mode === 'open' || mode === 'opening';
  const pill = hover !== null && mode === 'grid' ? `${CLIENTS[hover].client} • ${CLIENTS[hover].title} • ${CLIENTS[hover].city} ${CLIENTS[hover].year}` : null;

  return (
    <div className={`${styles.page} ${ready && revealed ? styles.ready : ''}`} data-mode={mode}>
      <ClientsIntro
        ready={ready}
        onReveal={() => {
          grid.current?.reveal();
          setRevealed(true);
        }}
      />
      <h1 className={styles.sr}>Our Clients</h1>
      <div ref={floorRef} className={styles.floor} aria-hidden="true" />

      {/* map readouts and labels over the floor */}
      <div className={styles.hud} aria-hidden="true">
        <span ref={latRef} className={styles.lat}>
          {LAT0.toFixed(6)}
        </span>
        <span ref={lngRef} className={styles.lng}>
          {LNG0.toFixed(6)}
        </span>
        <span className={styles.label}>Our Clients</span>
        <span className={styles.count}>{CLIENTS.length} spaces, drag to explore</span>
      </div>

      {/* bottom pill: the news ticker, or the client under the cursor, or the services inside a client */}
      <div className={styles.ticker} aria-live="polite">
        {inside && c ? (
          <div className={styles.run} key={`s-${c.slug}`}>
            <span>{c.services.join(' • ')} • </span>
            <span aria-hidden="true">{c.services.join(' • ')} • </span>
          </div>
        ) : pill ? (
          <div className={styles.still}>{pill}</div>
        ) : (
          <div className={styles.run}>
            <span>{TICKER.join(' • ')} • </span>
            <span aria-hidden="true">{TICKER.join(' • ')} • </span>
          </div>
        )}
      </div>

      {/* the pictures in flight */}
      <div ref={flightRef} className={styles.flight} aria-hidden="true" />

      {/* a client's gallery */}
      {c && (
        <div ref={galleryRef} className={`${styles.gallery} ${swap ? styles.swap : ''}`} role="dialog" aria-label={`${c.title} for ${c.client}`}>
          <div className={styles.six}>
            {c.tiles.map((src, i) => (
              <div key={src + i} className={styles.slot} data-slot="">
                <img src={src} alt={i === 0 ? `${c.title}, ${c.city}` : ''} />
              </div>
            ))}
          </div>

          <section className={styles.info}>
            <p className={styles.eyebrow}>
              {c.category} • {c.city} • {c.year}
            </p>
            <h2 className={styles.title}>{c.title}</h2>
            <p className={styles.for}>For {c.client}</p>
            <p className={styles.overview}>{c.overview}</p>
            <a className={styles.view} href={c.link} data-router-disabled="">
              View the full project
            </a>
          </section>

          <div className={styles.more}>
            {c.more.map((src, i) => (
              <div key={src + i} className={i === 0 || i === 3 ? styles.wideSlot : styles.slot}>
                {isFilm(src) ? (
                  <video
                    src={src}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-hidden="true"
                    // React does not write the muted attribute, so browsers refuse to autoplay: set it and start by hand
                    ref={(v) => {
                      if (v) {
                        v.muted = true;
                        v.play().catch(() => {});
                      }
                    }}
                  />
                ) : (
                  <img src={src} alt="" loading="lazy" />
                )}
              </div>
            ))}
          </div>

          <button type="button" className={styles.next} onClick={() => switchTo(next)}>
            <small>Next client</small>
            {CLIENTS[next].title}
          </button>
        </div>
      )}

      {/* inside a client: a clear way back to the floor */}
      <button type="button" className={styles.back} onClick={close} aria-hidden={!inside} tabIndex={inside ? 0 : -1}>
        <span className={styles.backArrow} aria-hidden="true">
          <i>&larr;</i>
          <i>&larr;</i>
        </span>
        All clients
      </button>

      {/* inside a client: a small floating pill instead of a navigation bar */}
      <div className={styles.pill} aria-hidden={!inside}>
        <a href="/" data-router-disabled="" tabIndex={inside ? 0 : -1} className={styles.pillBrand}>
          M Prime
        </a>
        <label className={styles.pillSelect}>
          <span className={styles.sr}>Client</span>
          <select value={client ?? 0} onChange={(e) => switchTo(Number(e.target.value))} tabIndex={inside ? 0 : -1}>
            {CLIENTS.map((x, i) => (
              <option key={x.slug} value={i}>
                {x.title}
              </option>
            ))}
          </select>
        </label>
        <a href="/contact/" data-router-disabled="" tabIndex={inside ? 0 : -1} className={styles.pillCta}>
          Start a project
        </a>
      </div>

      {/* round button: home from the floor, back to the floor from a client */}
      {inside || mode === 'closing' ? (
        <button type="button" className={styles.round} onClick={close} aria-label="Back to all clients">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5s1.3-6.1 3.9-8.5z" />
          </svg>
        </button>
      ) : (
        <a className={styles.round} href="/" data-router-disabled="" aria-label="Home">
          <span>M</span>
        </a>
      )}
    </div>
  );
}
