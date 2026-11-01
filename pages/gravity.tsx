import Head from 'next/head';
import GravityPage from '../components/gravity/GravityPage';
import GlobalStyles from '../components/standalone/GlobalStyles';

export const getStaticProps = () => ({ props: { bodyClass: 'gravity-page' } });

export default function Gravity() {
  const title = 'Gravity of Space | M Prime Interiors';
  const description = 'Watch a room find its weight, then settle into form. An interactive sphere field from M Prime Interiors.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href="/gravity/" />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
      </Head>
      <GlobalStyles bg="#efded9" />
      <GravityPage />
    </>
  );
}
