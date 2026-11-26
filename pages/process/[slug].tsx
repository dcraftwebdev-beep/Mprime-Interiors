import Head from 'next/head';
import type { GetStaticPaths, GetStaticProps } from 'next';
import Shell from '../../components/Shell';
import ProjectMain from '../../components/ProjectMain';
import { STEPS, bySlug, nextOf, pic } from '../../content/process.mjs';
import { PROCESS_OFFSET } from '../../content/all.mjs';
import { abs } from '../../content/site.mjs';

const BODY_CLASS = 'wp-singular project-template-default single single-project wp-embed-responsive wp-theme-mprime';
const BRAND = 'M Prime Interiors';

type Props = { slug: string; bodyClass: string };

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: STEPS.map((s) => ({ params: { slug: s.slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => ({
  props: { slug: String(params?.slug), bodyClass: BODY_CLASS },
});

export default function ProcessStepPage({ slug }: Props) {
  const step = bySlug(slug)!;
  const item = {
    ...step,
    menuIdx: PROCESS_OFFSET + step.idx,
    topLabel: `Step ${step.client.slice(5)} of ${String(STEPS.length).padStart(2, '0')}`,
    overviewLabel: 'About this step',
    outcomeLabel: 'What you get',
    bookLabel: 'Start your project',
  };
  const next = nextOf(step);
  const title = `${step.title} | Our Process | ${BRAND}`;


  return (
    <>
      <Head>
        <title key="title">{title}</title>
        <meta key="description" name="description" content={step.overview} />
        <link key="canonical" rel="canonical" href={abs(step.link)} />
        <meta key="og:type" property="og:type" content="article" />
        <meta key="og:title" property="og:title" content={title} />
        <meta key="og:description" property="og:description" content={step.overview} />
        <meta key="og:url" property="og:url" content={abs(step.link)} />
        <meta key="og:image" property="og:image" content={pic(step, 'wide')} />
      </Head>
      <Shell>
        <ProjectMain project={item as never} next={next as never} section="Process/" />
      </Shell>
    </>
  );
}
