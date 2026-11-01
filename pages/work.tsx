import Head from 'next/head';
import Work from '../components/standalone/Work';
import GlobalStyles from '../components/standalone/GlobalStyles';

export const getStaticProps = () => ({ props: { bodyClass: 'work-page' } });

export default function WorkPage() {
  const title = 'Our Work | M Prime Interiors';
  const description = 'Selected interior projects by M Prime Interiors: homes, workspaces, hospitality and styling.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href="/work/" />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
      </Head>
      <GlobalStyles bg="#e9e9e9" />
      <Work />
    </>
  );
}
