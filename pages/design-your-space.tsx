// Design Your Space, a page of the 3D site (components/engine/EngineReactPage.tsx): the real page
// (components/design/DesignYourSpace.tsx) is mounted into it as it arrives, so moves to and from the other pages happen
// in place
import EngineReactPage, { bodyClass } from '../components/engine/EngineReactPage';

export const getStaticProps = () => ({ props: { bodyClass } });

export default function DesignYourSpacePage() {
  return (
    <EngineReactPage
      title="Design Your Space with AI | M Prime Interiors"
      description="Upload a photo of your room, choose a style, colours and light, and see it designed by AI in under a minute. Then ask our designers to make it real."
      canonical="/design-your-space/"
      bg="#efded9"
    />
  );
}
