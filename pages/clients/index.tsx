import Head from 'next/head';
import { abs } from '../../content/site.mjs';
// the walk-round gallery and list (the scroll story stays in components/clients/HelixClientsPage.tsx, the earlier floor in ClientsPage.tsx)
import GalleryClientsPage from '../../components/clients/GalleryClientsPage';
import GlobalStyles from '../../components/standalone/GlobalStyles';
import SiteMusic from '../../components/standalone/SiteMusic';

export const getStaticProps = () => ({ props: { bodyClass: 'clients-page' } });

export default function Clients() {
  const title = 'Our Clients | M Prime Interiors';
  const description = 'The families, founders and hosts who trust M Prime Interiors with their homes, workplaces and hospitality spaces.';
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs("/clients/")} />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
      </Head>
      <GlobalStyles bg="#efded9" />
      <GalleryClientsPage />
      <SiteMusic right="var(--gutter, 24px)" />
    </>
  );
}
