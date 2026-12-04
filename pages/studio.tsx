import Head from 'next/head';
import StudioPage from '../components/studio/StudioPage';
import GlobalStyles from '../components/standalone/GlobalStyles';
import { abs } from '../content/site.mjs';

export const getStaticProps = () => ({ props: { bodyClass: 'studio-page' } });

export default function Studio() {
  const title = 'Studio | M Prime Interiors';
  const description = 'M Prime Interiors is an interior design and 3D visualisation studio in Coimbatore, Madurai and Chennai. Residential, commercial and hospitality interiors, 3D renders, walkthrough films and turnkey execution.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs("/studio/")} />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
      </Head>
      <GlobalStyles bg="#efded9" />
      <StudioPage />
    </>
  );
}
