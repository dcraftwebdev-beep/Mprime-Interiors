import Head from 'next/head';
import HomePage from '../components/home/HomePage';
import GlobalStyles from '../components/standalone/GlobalStyles';
import { abs } from '../content/site.mjs';

// the home page: the loader, the project strip and the wordmark (components/home/HomePage.tsx). The 3D site's old home
// room is still in components/pages/home.tsx; the Residence (the 360 view) is at /360/.
export const getStaticProps = () => ({ props: { bodyClass: 'mp-home-page' } });

export default function Home() {
  const title = 'M Prime Interiors | Architecture, Construction and Interiors';
  const description = 'M Prime is an architecture, construction and interior design studio in Coimbatore, Madurai and Chennai. We draw homes, workplaces and stays in 3D, then build and furnish them end to end.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs('/')} />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
        <meta key="og:url" property="og:url" content={abs('/')} />
        <meta key="og:image" property="og:image" content={abs('/assets/home/m-prime-interiors-luxury-bedroom-interior-design.jpg')} />
        <meta key="og:image:width" property="og:image:width" content="1200" />
        <meta key="og:image:height" property="og:image:height" content="630" />
        <meta key="og:image:alt" property="og:image:alt" content="Luxury bedroom interior with a crystal chandelier, designed by M Prime Interiors" />
        {/* the wordmark's weight, which phones draw at once. (The strip's first photos need no line here: React writes
            a preload for each of them, the first at high priority; see HomePage) */}
        <link key="hm-font" rel="preload" as="font" type="font/woff2" crossOrigin="" href="/assets/fonts/mprime/geist-latin-500-normal.woff2" />
      </Head>
      <GlobalStyles bg="#edeee5" />
      <HomePage />
    </>
  );
}
