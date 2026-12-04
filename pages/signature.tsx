import Head from 'next/head';
import SignaturePage from '../components/signature/SignaturePage';
import GlobalStyles from '../components/standalone/GlobalStyles';
import { abs } from '../content/site.mjs';

export const getStaticProps = () => ({ props: { bodyClass: 'signature-page' } });

export default function Signature() {
  const title = 'Signature Homes | M Prime Interiors';
  const description = 'Signature Homes: the full home service from M Prime Interiors in Coimbatore, Madurai and Chennai. Planned, rendered in 3D and built by one team, from the first visit to the last cushion.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs("/signature/")} />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
        {/* free near-equivalents of the reference fonts: a wide grotesque and a light Garamond */}
        <link key="gf-pre" rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          key="gf"
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,400;125,500&family=Cormorant+Garamond:wght@300;400&display=swap"
        />
      </Head>
      <GlobalStyles bg="#12100e" />
      <SignaturePage />
    </>
  );
}
