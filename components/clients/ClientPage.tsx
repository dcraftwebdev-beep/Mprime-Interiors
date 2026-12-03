import Link from 'next/link';
import NavBar from '../standalone/NavBar';
import { ProjectGround, RiseText, usePeel, PROJECT_INK } from '../standalone/ProjectLook';
import { PROJECTS, pic, clientLink } from '../../content/projects.mjs';
import ImageCompare from '../ui/image-compare';
import { CARDS } from './SketchToSpace';

/**
 * One client's page on Our Clients (/clients/<client name>/), opened from the gallery or the list.
 *
 * Laid out as a project page is (components/ProjectMain.tsx on the 3D site): a small "<client> & us" label, the
 * two-part title on the left ("Clients/" over the client's name) and the kind of client on the right, the overview
 * row (overview, services and a pill, then date, project, location and area), the four stages each beside a picture,
 * and the outcome with its four numbers. The pictures keep this page's own treatment: a large hero, a grid of three,
 * peeling in with the liquid hover, and the before and after slider where the client has one.
 * A plain React page, so it opens at once (no 3D engine to load).
 */

type P = (typeof PROJECTS)[number];

const CLIENTS = PROJECTS.filter((p) => p.key !== 'experiment');

function Arrow({ turn = 0 }: { turn?: number }) {
  return (
    <svg className="cl-arrow" viewBox="0 0 20 20" aria-hidden="true" style={turn ? { transform: `rotate(${turn}deg)` } : undefined}>
      <path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z" />
    </svg>
  );
}

export default function ClientPage({ project: p }: { project: P }) {
  usePeel();
  const i = CLIENTS.indexOf(p);
  const next = CLIENTS[(i + 1) % CLIENTS.length];
  const pics = [pic(p, 'tall'), pic(p, 'land'), pic(p, 'square', 1), pic(p, 'land', 1)];
  const stagePics = [pic(p, 'wide', 1), pic(p, 'square', 2), pic(p, 'wide', 2), pic(p, 'tall', 1)];
  const pair = CARDS.find((c) => c.project === p.slug);

  return (
    <main className="cl">
      <style jsx global>{`
        .cl {
          --ink: ${PROJECT_INK}; --soft: rgba(0, 0, 0, 0.6); --line: rgba(0, 0, 0, 0.14);
          --chip: rgba(255, 255, 255, 0.55); --ease: cubic-bezier(0.16, 1, 0.3, 1);
          --sans: 'Hanken Grotesk', system-ui, sans-serif; --serif: 'Cormorant Garamond', Georgia, serif;
          --wrap: min(1100px, calc(100% - 2 * clamp(20px, 4vw, 64px)));
          position: relative; z-index: 1; min-height: 100vh; color: var(--ink); font: 400 15px/1.5 var(--sans);
          padding: calc(76px + clamp(20px, 2.4vw, 36px)) 0 clamp(80px, 9vw, 140px);
        }
        .cl-in { width: var(--wrap); margin: 0 auto; }
        .cl-arrow { flex: none; width: 11px; height: 11px; fill: currentColor; transition: transform 0.5s var(--ease); }
        .cl-pill { display: inline-flex; align-items: center; gap: 10px; padding: 9px 20px; border-radius: 9999px; background: var(--chip); color: #212121; font: 400 clamp(14px, 1.05vw, 16px)/1.2 var(--sans); white-space: nowrap; text-decoration: none; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); transition: background 0.4s var(--ease); }
        .cl-pill:hover { background: #fff; }
        .cl-pill:hover .cl-arrow { transform: translate(2px, 2px); }
        .cl-pill.is-dark { background: #212121; color: #fff; }
        .cl-pill.is-dark:hover { background: #000; }
        /* the project pages' small labels: black capitals, no tracking */
        .cl-k { display: block; margin: 0 0 6px; font: 500 11.5px/1.4 var(--sans); text-transform: uppercase; }
        .cl-serif { font: italic 400 1em/1 var(--serif); letter-spacing: -0.0167em; text-transform: uppercase; }
        .cl-sans { font: 400 1em/0.92 var(--sans); letter-spacing: -0.0167em; text-transform: uppercase; }
        .cl-big { margin: 0; font-size: clamp(20px, 2vw, 29px); line-height: 1.32; letter-spacing: -0.01em; }

        /* head */
        .cl-us { margin: 0 0 clamp(22px, 2.6vw, 40px); text-align: center; font: 500 12px/1.4 var(--sans); letter-spacing: 0.08em; text-transform: uppercase; }
        .cl-titles { display: grid; gap: clamp(20px, 3vw, 48px); margin-bottom: clamp(56px, 6vw, 100px); }
        .cl-titles h1, .cl-titles .cl-kind { margin: 0; font-size: clamp(44px, 6.2vw, 100px); }
        .cl-titles h1 .cl-serif { padding-left: 0.1em; }
        .cl-titles .cl-kind { justify-self: end; width: min(100%, 36rem); }
        .cl-kind .cl-sans, .cl-kind .cl-serif { display: block; }

        /* overview row */
        .cl-over { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.6fr) minmax(0, 0.6fr); gap: clamp(28px, 4vw, 72px); margin-bottom: clamp(56px, 6vw, 100px); }
        .cl-services { margin: 0 0 24px; padding: 0; list-style: none; font-size: clamp(15px, 1.15vw, 17px); line-height: 1.4; }
        .cl-meta { display: grid; gap: 16px; margin: 0; }
        .cl-meta dd { margin: 0; font-size: clamp(15px, 1.15vw, 17px); }

        /* pictures: this page's own (hero, a grid of three), peeling in, with the liquid hover */
        .cl-pic { position: relative; display: block; overflow: hidden; border-radius: 2px; background: #e3cfc9; }
        .cl-pic img { display: block; width: 100%; height: 100%; object-fit: cover; }
        .cl-hero { aspect-ratio: 16 / 8; }
        .cl-pics { display: grid; grid-template-columns: 5fr 7fr; gap: clamp(12px, 1.6vw, 24px); margin-top: clamp(12px, 1.6vw, 24px); }
        .cl-pics .cl-pic:nth-child(1) { grid-row: span 2; }
        .cl-pics .cl-pic:nth-child(2), .cl-pics .cl-pic:nth-child(3) { aspect-ratio: 3 / 2; }
        .cl-pics .cl-pic:nth-child(1) img { position: absolute; inset: 0; }

        /* the stages, as on a project page: the stage as a large capital heading and its text, beside a picture */
        .cl-stages { margin: clamp(80px, 9vw, 150px) 0 0; padding: 0; list-style: none; display: grid; gap: clamp(64px, 8vw, 130px); }
        .cl-stage { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: clamp(28px, 5vw, 96px); }
        .cl-stage:nth-child(even) .cl-stage-text { order: 2; }
        .cl-stage h3 { margin: 0 0 16px; font: 400 clamp(24px, 2.2vw, 34px)/1.08 var(--sans); letter-spacing: -0.02em; text-transform: uppercase; }
        .cl-stage p { margin: 0; max-width: 26rem; font-size: clamp(15px, 1.2vw, 18px); line-height: 1.45; }
        .cl-stage .cl-pic { aspect-ratio: 4 / 3; }

        /* before and after */
        .cl-ba { margin-top: clamp(80px, 9vw, 150px); }
        .cl-ba-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 48px; margin-bottom: clamp(20px, 2.4vw, 36px); }
        .cl-ba-head h2 { margin: 0; font-size: clamp(32px, 3.6vw, 60px); }
        .cl-ba-head h2 > * { display: block; }
        .cl-ba-head p { max-width: 26rem; margin: 0; font-size: 15px; line-height: 1.55; }
        .cl-wide { aspect-ratio: 16 / 7; margin-top: clamp(80px, 9vw, 150px); }

        /* outcome, as on a project page: the label, four numbers in a row, then the closing words */
        .cl-out { margin-top: clamp(80px, 9vw, 150px); }
        .cl-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; margin: 18px 0 clamp(36px, 4vw, 64px); }
        .cl-stats dd { margin: 0; font-size: clamp(22px, 2.1vw, 30px); letter-spacing: -0.01em; }
        .cl-out .cl-big { max-width: 36rem; }
        .cl-cta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 32px; }

        .cl-next { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 20px; margin-top: clamp(80px, 9vw, 150px); padding-top: 22px; border-top: 1px solid var(--line); color: inherit; text-decoration: none; }
        .cl-next h3 { margin: 10px 0 0; font-size: clamp(30px, 4vw, 68px); }
        .cl-next .cl-arrow { width: clamp(22px, 2.4vw, 36px); height: clamp(22px, 2.4vw, 36px); margin-bottom: 0.4em; }
        .cl-next:hover .cl-arrow { transform: translate(4px, 4px); }

        @media (max-width: 52rem) {
          .cl-titles .cl-kind { justify-self: start; }
          .cl-over { grid-template-columns: 1fr 1fr; }
          .cl-over > :first-child { grid-column: span 2; }
          .cl-hero { aspect-ratio: 4 / 3; }
          .cl-pics { grid-template-columns: 1fr 1fr; }
          .cl-pics .cl-pic:nth-child(1) { grid-row: auto; grid-column: span 2; aspect-ratio: 4 / 3; }
          .cl-pics .cl-pic:nth-child(1) img { position: static; }
          .cl-stage { grid-template-columns: 1fr; }
          .cl-stage:nth-child(even) .cl-stage-text { order: 0; }
          .cl-stats { grid-template-columns: 1fr 1fr; row-gap: 20px; }
          .cl-wide { aspect-ratio: 4 / 3; }
        }
      `}</style>
      <ProjectGround />
      <NavBar tone="light" current="/clients/" />

      <div className="cl-in">
        <p className="cl-us">{p.client} &amp; us</p>

        <header className="cl-titles">
          <h1 aria-label={`${p.client}, ${p.category} client`}>
            <RiseText className="cl-serif" text="Clients/" />
            <RiseText className="cl-sans" text={String(p.client)} delay={0.15} />
          </h1>
          <p className="cl-kind" aria-hidden="true">
            <RiseText className="cl-sans" text={String(p.category)} delay={0.3} />
            <RiseText className="cl-serif" text="Client" delay={0.4} />
          </p>
        </header>

        <section className="cl-over">
          <div>
            <span className="cl-k">Client overview</span>
            <p className="cl-big">{p.overview}</p>
          </div>
          <div>
            <span className="cl-k">Services</span>
            <ul className="cl-services">
              {p.services.map((s) => <li key={s}>{s}</li>)}
            </ul>
            <a className="cl-pill" href="/contact/">Book a similar space <Arrow /></a>
          </div>
          <dl className="cl-meta">
            <div><dt className="cl-k">Date</dt><dd>{p.date}</dd></div>
            <div><dt className="cl-k">Project</dt><dd>{p.title}</dd></div>
            <div><dt className="cl-k">Location</dt><dd>{p.city}, India</dd></div>
            <div><dt className="cl-k">Area</dt><dd>{p.stats[0][1]}</dd></div>
          </dl>
        </section>

        <span className="cl-pic cl-hero" data-peel="" data-liquid="">
          <img src={pic(p, 'wide')} alt={`${p.title}, ${p.city}`} decoding="async" />
        </span>
        <div className="cl-pics">
          {pics.slice(0, 3).map((src, n) => (
            <span className="cl-pic" data-peel="" data-liquid="" key={src + n}>
              <img src={src} alt={`${p.title}, view ${n + 2}`} loading="lazy" decoding="async" />
            </span>
          ))}
        </div>

        <ol className="cl-stages">
          {p.stages.map((s, n) => (
            <li className="cl-stage" key={s.n}>
              <div className="cl-stage-text">
                <h3>Stage {s.n} {s.title}</h3>
                <p>{s.text}</p>
              </div>
              <span className="cl-pic" data-peel="" data-liquid="">
                <img src={stagePics[n % stagePics.length]} alt={`${p.title}, ${s.title.toLowerCase()}`} loading="lazy" decoding="async" />
              </span>
            </li>
          ))}
        </ol>

        {pair ? (
          // the client's room as the first concept sketch and as finished, with a divider to drag between the two
          <section className="cl-ba" aria-label="Before and after">
            <div className="cl-ba-head">
              <h2 aria-label="Before and after">
                <RiseText className="cl-serif" text="Before & after/" />
                <RiseText className="cl-sans" text="Sketch to space" delay={0.2} />
              </h2>
              <p>{pair.meta}. Drag across the picture to see where it started and how it was finished.</p>
            </div>
            <div data-peel="" data-liquid="">
              <ImageCompare
                before={<img src={pair.before} alt={pair.alt[0]} loading="lazy" draggable={false} />}
                after={<img src={pair.after} alt={pair.alt[1]} loading="lazy" draggable={false} />}
                labels={pair.labels}
                label={`${p.title}: ${pair.labels[0].toLowerCase()} and ${pair.labels[1].toLowerCase()}`}
                aspectRatio="16 / 9"
                defaultPosition={55}
              />
            </div>
          </section>
        ) : (
          <span className="cl-pic cl-wide" data-peel="" data-liquid="">
            <img src={pics[3]} alt={`${p.title}, finished`} loading="lazy" decoding="async" />
          </span>
        )}

        <section className="cl-out">
          <span className="cl-k">Outcome</span>
          <dl className="cl-stats">
            {p.stats.map(([k, v]) => (
              <div key={k}><dt className="cl-k">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          <p className="cl-big">{p.outcome}</p>
          <div className="cl-cta">
            <a className="cl-pill is-dark" href={p.link}>See the full project <Arrow /></a>
            <Link className="cl-pill" href="/clients/" data-spa="">All clients <Arrow /></Link>
          </div>
        </section>

        <Link className="cl-next" href={clientLink(next)} data-spa="">
          <span>
            <span className="cl-k">Next client</span>
            <h3 aria-label={String(next.client)}>
              <span className="cl-sans">{next.client}</span>
            </h3>
          </span>
          <Arrow />
        </Link>
      </div>
    </main>
  );
}
