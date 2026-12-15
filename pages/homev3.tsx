import Head from 'next/head';
import HomeStage from '../components/home/HomeStage';
import GlobalStyles from '../components/standalone/GlobalStyles';
import { abs } from '../content/site.mjs';

// a third home page, under trial: a full-width hero slider and a row of large cards (components/home/HomeStage.tsx).
// Kept out of search until it is chosen.
export const getStaticProps = () => ({ props: { bodyClass: 'mp-home-page' } });

export default function HomeV3() {
  const title = 'M Prime Interiors | Architecture, Construction and Interiors';
  const description = 'M Prime is an architecture, construction and interior design studio in Coimbatore, Madurai and Chennai. We draw homes, workplaces and stays in 3D, then build and furnish them end to end.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <meta key="robots" name="robots" content="noindex, nofollow" />
        <link key="canonical" rel="canonical" href={abs('/')} />
        <link rel="preload" as="image" href="/assets/hero/mprime-hero-poster.webp" />
      </Head>
      <GlobalStyles bg="#edeee5" />
      <HomeStage />
    </>
  );
}
