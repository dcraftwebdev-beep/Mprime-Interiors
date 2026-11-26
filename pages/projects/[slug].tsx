import Head from 'next/head';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Shell from '../../components/Shell';
import ProjectMain from '../../components/ProjectMain';
import { PROJECTS, bySlug, projectsScript, pic } from '../../content/projects.mjs';
import { abs } from '../../content/site.mjs';

const BODY_CLASS = 'wp-singular project-template-default single single-project wp-embed-responsive wp-theme-mprime';
const BRAND = 'M Prime Interiors';

type Props = { slug: string; bodyClass: string };

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: PROJECTS.map((p) => ({ params: { slug: String(p.slug) } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({
  props: { slug: String(params?.slug), bodyClass: BODY_CLASS },
});

export default function ProjectPage({ slug }: Props) {
  const p = bySlug(slug)!;
  const title = `${p.title} | ${BRAND}`;
  const description = p.overview;
  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={description} />
        <link key="canonical" rel="canonical" href={abs(p.link)} />
        <meta key="og:type" property="og:type" content="article" />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={description} />
        <meta key="og:url" property="og:url" content={abs(p.link)} />
        <meta key="og:image" property="og:image" content={pic(p, 'wide')} />
      </Head>
      <Shell data={projectsScript()}>
        <ProjectMain project={p} />
      </Shell>
    </>
  );
}
