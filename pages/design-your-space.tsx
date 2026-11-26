import Head from 'next/head';
import { abs } from '../content/site.mjs';
import DesignYourSpace from '../components/design/DesignYourSpace';
import GlobalStyles from '../components/standalone/GlobalStyles';

export const getStaticProps = () => ({ props: { bodyClass: 'design-page' } });

export default function DesignYourSpacePage() {
  const title = 'Design Your Space with AI | M Prime Interiors';
  const description = 'Upload a photo of your room, choose a style, colours and light, and see it designed by AI in under a minute. Then ask our designers to make it real.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs('/design-your-space/')} />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
        <meta key="og:url" property="og:url" content={abs('/design-your-space/')} />
      </Head>
      <GlobalStyles bg="#efded9" />
      <DesignYourSpace />
    </>
  );
}
