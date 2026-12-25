// A React page of the site inside the 3D site (About, Our Clients, Design Your Space at /about/, /clients/ and
// /design-your-space/). The view is the engine's "about" view, so the moves to and from it are the 3D site's own
// (scripts/patch-engine.mjs). Its content is the real page, mounted into #mp-about-root by
// components/engine/EnginePageMount.tsx each time it arrives, because the engine's router runs no React in the pages it
// swaps in.
import Head from 'next/head';
import type { ReactNode } from 'react';
import Shell from '../Shell';
import { abs } from '../../content/site.mjs';

export const bodyClass = 'page mp-react3d';

// the page scrolls the window itself (its own smooth scroll), so here the 3D site's scroll container stands still, and
// the page sits over the 3D layer (which on the other 3D pages is drawn over their content)
const CSS = `
body.mp-react3d [asscroll-container],body.mp-react3d main[asscroll]{transform:none!important;height:auto!important;overflow:visible!important}
body.mp-react3d main[asscroll]{position:static!important}
body.mp-react3d [data-router-wrapper]{position:relative!important;z-index:41}
html:has(body.mp-react3d),body.mp-react3d{overflow:visible!important;height:auto!important}
`;

// children: kept outside the part the 3D site's router swaps, so they stay on screen across its moves (Home's frame)
type Props = { title: string; description: string; canonical: string; bg: string; image?: string; children?: ReactNode };

export default function EngineReactPage({ title, description, canonical, bg, image, children }: Props) {
  return (
    <>
      <Head>
        <title key="h0">{title}</title>
        <meta key="h1" name="description" content={description} />
        <link key="h2" rel="canonical" href={abs(canonical)} />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
        <meta key="og:url" property="og:url" content={abs(canonical)} />
        {image && <meta key="og:image" property="og:image" content={image} />}
      </Head>
      <Shell>
        <div asscroll-container="" data-router-wrapper="">
          <main asscroll="" data-router-view="about" role="main" style={{ background: bg, minHeight: '100vh' }}>
            <style dangerouslySetInnerHTML={{ __html: CSS }} />
            <div id="mp-about-root" />
          </main>
        </div>
        {children}
      </Shell>
    </>
  );
}
