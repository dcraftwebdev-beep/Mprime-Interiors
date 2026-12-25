// The home page, a page of the 3D site (components/engine/EngineReactPage.tsx), so every move between Home and the
// other pages happens in place, with no page load. Home itself is homev7, the Halden Peaks elevator ride (public/v7/),
// shown in a frame over the page. The frame sits outside the part the router swaps, so it stays alive while the
// visitor is on another page: coming back to Home is instant, where they left it. components/engine/EnginePageMount.tsx
// shows and hides it (and creates it when the visit started on another page). The earlier home is at /homev1/.
import EngineReactPage, { bodyClass } from '../components/engine/EngineReactPage';
import { abs } from '../content/site.mjs';

export const getStaticProps = () => ({ props: { bodyClass } });

// (the same address as HOME_FRAME in components/engine/EnginePageMount.tsx)
const HOME_FRAME = '/v7/index.html?embed=1';

export default function Home() {
  return (
    <EngineReactPage
      title="M Prime Interiors | Architecture, Construction and Interiors"
      description="M Prime is an architecture, construction and interior design studio in Coimbatore, Madurai and Chennai. We draw homes, workplaces and stays in 3D, then build and furnish them end to end."
      canonical="/"
      bg="#efded9"
      image={abs('/assets/home/m-prime-interiors-luxury-bedroom-interior-design.jpg')}
    >
      {/* over the 3D site's loader (z 12000) on a first visit, so homev7's own loader is the one seen */}
      <iframe
        id="mp-home-frame"
        src={HOME_FRAME}
        title="M Prime Interiors"
        allow="autoplay; fullscreen"
        style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0, zIndex: 12500, background: '#efded9' }}
      />
    </EngineReactPage>
  );
}
