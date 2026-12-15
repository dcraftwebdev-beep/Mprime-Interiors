import Head from 'next/head';
import Page, { bodyClass } from '../components/pages/home';
import { abs } from '../content/site.mjs';
import { roomHead } from '../components/roomHead';

// a fourth home page, under trial: the Step Inside room (the Riviera living room, the walk to the master bedroom, the
// sea and on to Projects), the same engine page as /step-inside/. Kept out of search until it is chosen.
// Its loader is the engine's own, as on Unseen Studio's site (a dark screen with a cycling letter, then the panel with
// the name, the line and Enter), without the robot; it stays up until the room is ready (see roomHead).
export default function HomeV4() {
  const title = 'M Prime Interiors | Architecture, Construction and Interiors';
  const description = 'Step inside a space designed by M Prime in 3D. We design every home, workplace and stay in 3D first, so you walk through it before we build it.';
  return (
    <>
      <Page />
      <Head>
        <title key="h0">{title}</title>
        <meta key="h1" name="description" content={description} />
        <link key="h2" rel="canonical" href={abs('/')} />
        <meta key="robots" name="robots" content="noindex, nofollow" />
        {roomHead()}
      </Head>
    </>
  );
}

export const getStaticProps = () => ({ props: { bodyClass } });
