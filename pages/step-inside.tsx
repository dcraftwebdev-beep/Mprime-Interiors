import Head from 'next/head';
import Page, { bodyClass } from '../components/pages/home';
import { abs } from '../content/site.mjs';
import { roomHead } from '../components/roomHead';

// Step Inside: the 3D room Contact sits in, seen from its door (the engine's home view, components/pages/home.tsx).
// It shows the studio's promise, that every space is walked through in 3D before it is built. Reached from the Contact
// page's menu, where the camera glides back out to it. The site's home page is / (HomePage).
export default function StepInside() {
  const description = 'Step inside a space designed by M Prime in 3D. We design every home, workplace and stay in 3D first, so you walk through it before we build it.';
  return (
    <>
      <Page />
      <Head>
        <title key="h0">Step Inside | M Prime Interiors</title>
        <meta key="h1" name="description" content={description} />
        <link key="h2" rel="canonical" href={abs('/step-inside/')} />
        <meta key="h4" property="og:title" content="Step Inside | M Prime Interiors" />
        <meta key="h5" property="og:description" content={description} />
        <meta key="h6" property="og:url" content={abs('/step-inside/')} />
        {/* a way into the room, not a page of its own for search */}
        <meta key="robots" name="robots" content="noindex, follow" />
        {roomHead()}
      </Head>
    </>
  );
}

export const getStaticProps = () => ({ props: { bodyClass } });
