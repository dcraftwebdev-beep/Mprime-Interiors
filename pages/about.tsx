// About, a page of the 3D site (components/engine/EngineReactPage.tsx): the real page (components/about/AboutPage.tsx)
// is mounted into it as it arrives, so moves to and from the other pages happen in place
import EngineReactPage, { bodyClass } from '../components/engine/EngineReactPage';
import { PROJECTS, pic } from '../content/projects.mjs';

export const getStaticProps = () => ({ props: { bodyClass } });

// (the same picture as ABOUT_IMAGE in AboutPage.tsx, which is loaded only when About arrives)
const IMAGE = pic(PROJECTS.filter((p) => p.key !== 'experiment')[0], 'wide');

export default function About() {
  return (
    <EngineReactPage
      title="About | M Prime Interiors"
      description="M Prime is an architecture, construction and interior design studio in Coimbatore, Madurai and Chennai. We design homes, workplaces and stays in 3D, then build and furnish them end to end."
      canonical="/about/"
      bg="#edeee5"
      image={IMAGE}
    />
  );
}
