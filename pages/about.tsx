import Head from 'next/head';
import AboutPage, { ABOUT_IMAGE } from '../components/about/AboutPage';
import GlobalStyles from '../components/standalone/GlobalStyles';
import { abs } from '../content/site.mjs';

export const getStaticProps = () => ({ props: { bodyClass: 'about-page' } });

export default function About() {
  const title = 'About | M Prime Interiors';
  const description = 'M Prime is an architecture, construction and interior design studio in Coimbatore, Madurai and Chennai. We design homes, workplaces and stays in 3D, then build and furnish them end to end.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs('/about/')} />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
        <meta key="og:url" property="og:url" content={abs('/about/')} />
        <meta key="og:image" property="og:image" content={ABOUT_IMAGE} />
      </Head>
      <GlobalStyles bg="#edeee5" />
      <AboutPage />
    </>
  );
}
