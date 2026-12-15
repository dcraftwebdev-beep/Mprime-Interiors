import Head from 'next/head';
import GlobalStyles from '../components/standalone/GlobalStyles';
import { abs } from '../content/site.mjs';

// The 360 view (the home page's 360 view button): M Prime's own Zippano tour, straight in, full screen.
// The Residence's film and frames before it are skipped; that page stays in public/welcome/.
const TOUR = 'https://www.zippano.com/preview/17gk328597075498-1738657649';

export const getStaticProps = () => ({ props: { bodyClass: 'mp-tour-page' } });

export default function Tour() {
  const title = '360 view | M Prime Interiors';
  const description = 'Walk through an M Prime interior in 360 degrees.';
  const back = (e: React.MouseEvent) => {
    // back to where the visitor came from on this site, otherwise home
    if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  };
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs('/360/')} />
        <link rel="preconnect" href="https://www.zippano.com" />
      </Head>
      <GlobalStyles bg="#050608" />
      <main className="tour">
        <iframe className="tour-frame" src={TOUR} title="M Prime 360 tour" allow="fullscreen; gyroscope; accelerometer; xr-spatial-tracking" allowFullScreen />
        <header className="tour-top">
          <a className="tour-mark" href="/" aria-label="M Prime Interiors, home">
            <svg viewBox="0 0 1320 170" role="img" aria-hidden="true">
              <text x="2" y="128" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="150" letterSpacing="14" textLength="756" lengthAdjust="spacing">M PRIME</text>
              <rect x="800" y="34" width="3" height="96" />
              <text x="840" y="101" fontFamily="Hanken Grotesk, Helvetica, Arial, sans-serif" fontSize="74" letterSpacing="14" textLength="476" lengthAdjust="spacing">INTERIORS</text>
            </svg>
          </a>
          <div className="tour-acts">
            <a className="tour-btn tour-btn--line" href="/" onClick={back}>Back</a>
            <a className="tour-btn" href="/projects/">View our projects</a>
          </div>
        </header>
      </main>
      <style jsx global>{`
        html, body { overflow: hidden !important; height: 100%; }
        .tour { position: fixed; inset: 0; background: #050608; }
        .tour-frame { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; display: block; }
        .tour-top { position: absolute; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: clamp(12px, 1.6vw, 24px) clamp(16px, 2.1vw, 30px); pointer-events: none; }
        .tour-top > * { pointer-events: auto; }
        .tour-mark { display: block; width: clamp(120px, 12vw, 190px); fill: #fff; color: #fff; }
        .tour-mark svg { display: block; width: 100%; height: auto; fill: #fff; }
        /* clear of the tour's own music button in its top right corner */
        .tour-acts { display: flex; gap: 8px; margin-right: 58px; }
        .tour-btn { display: inline-flex; align-items: center; padding: 10px 18px; border-radius: 999px; background: #fff; color: #212121; font: 400 14px/1 'Hanken Grotesk', system-ui, sans-serif; text-decoration: none; border: 1px solid #fff; transition: background 0.3s, color 0.3s; }
        .tour-btn:hover { background: #212121; color: #fff; border-color: #212121; }
        .tour-btn--line { background: rgba(0, 0, 0, 0.35); color: #fff; border-color: rgba(255, 255, 255, 0.6); }
        .tour-btn--line:hover { background: #fff; color: #212121; border-color: #fff; }
        @media (max-width: 600px) { .tour-acts .tour-btn:last-child { display: none; } }
      `}</style>
    </>
  );
}
