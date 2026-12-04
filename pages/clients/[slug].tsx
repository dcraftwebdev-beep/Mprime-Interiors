import Head from 'next/head';
import type { GetStaticPaths, GetStaticProps } from 'next';
import { PROJECTS, byClient, clientSlug, clientLink, pic } from '../../content/projects.mjs';
import { abs } from '../../content/site.mjs';
import ClientPage from '../../components/clients/ClientPage';
import GlobalStyles from '../../components/standalone/GlobalStyles';

type Props = { slug: string; bodyClass: string };

// one page per client: /clients/the-kaveri-family/ and so on (the styling edits have no client of their own)
export const getStaticPaths: GetStaticPaths = async () => ({
  paths: PROJECTS.filter((p) => p.key !== 'experiment').map((p) => ({ params: { slug: clientSlug(p) } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({
  props: { slug: String(params?.slug), bodyClass: 'clients-page' },
});

export default function Client({ slug }: Props) {
  const p = byClient(slug)!;
  const title = `${p.client} | Our Clients | M Prime Interiors`;
  const description = p.overview;
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs(clientLink(p))} />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
        <meta key="og:url" property="og:url" content={abs(clientLink(p))} />
        <meta key="og:image" property="og:image" content={pic(p, 'wide')} />
      </Head>
      <GlobalStyles bg="#edeee5" />
      <ClientPage project={p} />
    </>
  );
}
