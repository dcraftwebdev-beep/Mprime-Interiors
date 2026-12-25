import Head from 'next/head';
import HomeResidence from '../components/home/HomeResidence';
import HomeVideoHero from '../components/home/HomeVideoHero';
import HomeShowcase from '../components/home/HomeShowcase';
import HomeJourney from '../components/home/HomeJourney';
import HomeMenu from '../components/home/HomeMenu';
import GlobalStyles from '../components/standalone/GlobalStyles';
import { abs } from '../content/site.mjs';

// the earlier home page, kept at /homev1/ since homev7 (public/v7/, served at /) became the home page.
// It was: the wide residence film (components/home/HomeResidence.tsx), the film hero after it
// (components/home/HomeVideoHero.tsx, with the switch between the two), then From site to home. The earlier
// project strip home is kept in components/home/HomePage.tsx. The 3D site's old home
// room is still in components/pages/home.tsx; the Residence (the 360 view) is at /360/.
export const getStaticProps = () => ({ props: { bodyClass: 'mp-home-page' } });

export default function HomeV1() {
  const title = 'M Prime Interiors | Architecture, Construction and Interiors';
  const description = 'M Prime is an architecture, construction and interior design studio in Coimbatore, Madurai and Chennai. We draw homes, workplaces and stays in 3D, then build and furnish them end to end.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs('/')} />
        <meta key="robots" name="robots" content="noindex, follow" />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
        <meta key="og:url" property="og:url" content={abs('/')} />
        <meta key="og:image" property="og:image" content={abs('/assets/home/m-prime-interiors-luxury-bedroom-interior-design.jpg')} />
        <meta key="og:image:width" property="og:image:width" content="1200" />
        <meta key="og:image:height" property="og:image:height" content="630" />
        <meta key="og:image:alt" property="og:image:alt" content="Luxury bedroom interior with a crystal chandelier, designed by M Prime Interiors" />
        {/* (the strip's first photos need no line here: React writes a preload for each, the first at high priority) */}
        {/* Google fonts: Prata sets the big M PRIME word on the hero */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Prata&display=swap" rel="stylesheet" />
      </Head>
      <GlobalStyles bg="#edeee5" />
      <HomeResidence />
      <HomeVideoHero />
      <HomeShowcase />
      <HomeJourney />
      <HomeMenu />
    </>
  );
}
