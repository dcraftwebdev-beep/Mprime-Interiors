// Our Clients, a page of the 3D site (components/engine/EngineReactPage.tsx): the walk-round gallery and list
// (components/clients/GalleryClientsPage.tsx) is mounted into it as it arrives, so moves to and from the other pages
// happen in place. (The scroll story stays in components/clients/HelixClientsPage.tsx, the earlier floor in
// ClientsPage.tsx.)
import EngineReactPage, { bodyClass } from '../../components/engine/EngineReactPage';

export const getStaticProps = () => ({ props: { bodyClass } });

export default function Clients() {
  return (
    <EngineReactPage
      title="Our Clients | M Prime Interiors"
      description="The families, founders and hosts who trust M Prime Interiors with their homes, workplaces and hospitality spaces."
      canonical="/clients/"
      bg="#efded9"
    />
  );
}
