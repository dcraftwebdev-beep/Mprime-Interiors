// Process page: runs on the same engine view as /projects/ (same scene, smooth scroll, filters and transitions),
// but the list is the eight steps of our process (content/process.mjs) instead of projects.
import Head from 'next/head';
import Shell from '../Shell';
import { FILTERS, TITLE } from '../../content/process.mjs';
import { abs } from '../../content/site.mjs';

export const bodyClass = "archive post-type-archive post-type-archive-project wp-embed-responsive wp-theme-mprime";

export default function Page() {

  return (
    <>
      <Head>
        <title key="h0">Our Process | M Prime Interiors</title>
        <meta key="h1" name="description" content="How we take an interior from first conversation to handover in eight clear steps." />
        <link key="h2" rel="canonical" href={abs("/process/")} />
        <meta key="h4" property="og:type" content="website" />
        <meta key="h5" property="og:title" content="Our Process | M Prime Interiors" />
        <meta key="h6" property="og:description" content="How we take an interior from first conversation to handover in eight clear steps." />
        <meta key="h7" property="og:url" content={abs("/process/")} />
        <meta key="h8" property="og:image" content="/uploads/2022/11/social-meta.jpg" />
        <meta key="h9" property="og:image:width" content="1200" />
        <meta key="h10" property="og:image:height" content="630" />
      </Head>
      <Shell title={TITLE} filters={FILTERS}>
      <div asscroll-container="" data-router-wrapper="">
        <main asscroll="" data-router-view="projects" role="main" itemScope itemProp="mainContentOfPage">
          <h1 className="absolute z-negative" style={{ opacity: "0.001" }}>
            Process
          </h1>
          <div className="project-grid-cta | js-project-grid-cta">
            <p>
              Ready to start your own project?
            </p>
            <a href="mailto:projects@mprimeinteriors.example" target="_blank" title="projects@mprimeinteriors.example" className="btn btn--regular btn--fill btn--dark  js-btn" data-btn="fill" data-cursor="hide">
              <span className="btn__inner js-btn-inner">
                <span className="btn__content js-btn-content">
                  <span className="d-flex flex-row items-end">
                    <span className="btn__text">
                      {"\nprojects@mprimeinteriors.example\n"}
                    </span>
                    {" "}
                    <svg className="btn__icon d-inline-block js-btn-icon">
                      <use xlinkHref="/assets/images/svgsprite.svg#arrow" />
                    </svg>
                  </span>
                </span>
              </span>
            </a>
          </div>
          {" "}
          {" "}
          {" "}
        </main>
      </div>
      </Shell>
    </>
  );
}
