import Head from 'next/head';
import HomeEscape from '../components/home/HomeEscape';
import HomeShowcase from '../components/home/HomeShowcase';
import HomeJourney from '../components/home/HomeJourney';
import HomeMenu from '../components/home/HomeMenu';
import SiteMusic from '../components/standalone/SiteMusic';
import GlobalStyles from '../components/standalone/GlobalStyles';
import { abs } from '../content/site.mjs';

// a second home page, under trial: it opens on the scroll walk from the villa to the lounge
// (components/home/HomeEscape.tsx), then the same sections as the home page. Kept out of search until it is chosen.
export const getStaticProps = () => ({ props: { bodyClass: 'mp-home-page' } });

export default function HomeV2() {
  const title = 'M Prime Interiors | Architecture, Construction and Interiors';
  const description = 'M Prime is an architecture, construction and interior design studio in Coimbatore, Madurai and Chennai. We draw homes, workplaces and stays in 3D, then build and furnish them end to end.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <meta key="robots" name="robots" content="noindex, nofollow" />
        <link key="canonical" rel="canonical" href={abs('/')} />
        {/* Google fonts: Prata for the big serif lines elsewhere on the page */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Prata&display=swap" rel="stylesheet" />
      </Head>
      <GlobalStyles bg="#edeee5" />
      <HomeEscape />
      <HomeShowcase lead={1} />
      <HomeJourney />
      <HomeMenu />
      <SiteMusic />
    </>
  );
}
