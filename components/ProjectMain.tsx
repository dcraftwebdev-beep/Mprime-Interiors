import { PROJECTS, nextOf, pic, vid, SIZE } from '../content/projects.mjs';

type Project = (typeof PROJECTS)[number];
// a process step has the same shape plus optional overrides for the labels below
type Item = Project & { menuIdx?: number; topLabel?: string; facts?: string[][]; bookLabel?: string; overviewLabel?: string; outcomeLabel?: string };
type Props = { project: Item; next?: Item; section?: string };

const PEEL = "preset: 'webglPeelEffect'";
const PARALLAX = "preset: 'webglParallaxEffect'";
const REVEAL = "preset: 'webglTextReveal'";

// translate offsets the original grid slider uses to scatter its items
const OFFSETS = ['5%, -9%', '-13%, -3%', '-1%, -9%', '-6%, 10%', '14%, -3%', '2%, -6%', '13%, -4%', '14%, -2%', '-15%, -4%', '15%, 9%'];
const DEPTH = [100, 200, 200, 50, 12, -16, -6, 18, 20, 6];

export default function ProjectMain({ project: p, next: nextProp, section = 'Projects/' }: Props) {
  let n = 0;
  const id = () => `image${++n}${p.h}`;
  const next = nextProp ?? nextOf(p);
  const textColor = (light: boolean) => (light ? '#FFFFFF' : '#000000');

  const Img = ({ src, effect = PEEL, size }: { src: string; effect?: string; size?: number[] }) => (
    <img
      decoding="async"
      className="d-block w-1/1"
      dom2webgl={id()}
      src={src}
      animate-from={effect}
      alt=""
      crossOrigin=""
      width={size?.[0]}
      height={size?.[1]}
    />
  );
  const Full = ({ children, bleed = false }: { children: React.ReactNode; bleed?: boolean }) =>
    bleed ? (
      <div className="mx-auto w-1/1 mb-5 mb-10@md">{children}</div>
    ) : (
      <div className=" container mb-5 mb-10@sm">
        <div className="mx-auto w-1/1 mb-5 mb-10@md">{children}</div>
      </div>
    );
  const Pair = ({ a, b }: { a: string; b: string }) => (
    <div className=" container mb-5 mb-10@sm">
      <div className="grid flex-no-wrap@sm items-start">
        {[a, b].map((src) => (
          <div key={src} className="w-1/1 w-1/1@sm">
            <div className="mx-auto w-1/1 mb-5 mb-10@md">
              <Img src={src} size={SIZE.square} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
  const Video = ({ src }: { src: string }) => (
    <video className="d-block w-1/1" src={src} {...{ lazy: 'full' }} preload="metadata" playsInline crossOrigin="" muted loop dom2webgl={id()} animate-from={PEEL} />
  );
  const Cols = ({ left, right }: { left: React.ReactNode; right: React.ReactNode }) => (
    <div className=" container mb-5 mb-10@sm">
      <div className="grid flex-no-wrap@sm">
        <div className="w-1/1 w-1/2@sm mb-2 mb-0@sm">
          <div>{left}</div>
        </div>
        <div className="w-1/1 w-1/2@sm offset-1/12@sm mb-2 mb-0@sm">
          <div>{right}</div>
        </div>
      </div>
    </div>
  );
  const Reveal = ({ children, cls = 'mb-0 t-1.3 t-2@sm t-lh-1.3' }: { children: React.ReactNode; cls?: string }) => (
    <p className={cls} dom2webgl="c:TextReveal" animate-from={REVEAL}>
      {children}
    </p>
  );

  const slides = [0, 1, 2, 3, 4, 5, 6].map((k) => pic(p, k % 2 ? 'wide' : 'wide', k + 1));
  const gridItems = Array.from({ length: 10 }, (_, k) => k);

  return (
    <div asscroll-container="" data-router-wrapper="">
      <main asscroll="" data-router-view="project" role="main" itemScope itemProp="mainContentOfPage" style={{ visibility: 'hidden', opacity: '0' }}>
        {/* the client line sits below the header (it used to share the header's row and ran into the nav links) */}
        <div className="absolute center-x top" style={{ marginTop: 'clamp(96px, 7.5vw, 118px)' }}>
          <p className="t-uppercase t-500 t-lh-1.1 t-center" style={{ letterSpacing: '.12em', fontSize: '.8rem', opacity: 0.8 }}>{p.topLabel ?? `${p.client} & Us`}</p>
        </div>

        <div className="container relative pt-10" data-bgcolor={p.bg}>
          <div className="relative mb-6">
            <div className="t-center t-left@sm js-project-header">
              <div className="t-uppercase mb-2">
                <div className="pl-0.25 pl-0.75@sm">
                  <h2 className="d-inline-block t-serif t-italic m-0 t-3 t-6@md t-normal t-lh-1 t-ls-tighter js-projects-text" dom2webgl="c:WebGLText">
                    {section}
                  </h2>
                </div>
                <div className="relative t-center@sm">
                  <h1 className="d-inline-block t-sans m-0 t-3 t-6@md t-normal t-lh-1 t-ls-tighter js-current-title" dom2webgl="c:WebGLText">
                    {p.title}
                  </h1>
                </div>
              </div>
              <div className="t-uppercase mb-2 absolute top w-1/1" style={{ visibility: 'hidden' }}>
                <div className="pl-0.25 pl-0.75@sm">
                  <span className="d-inline-block t-serif t-italic m-0 t-3 t-6@md t-normal t-lh-1 t-ls-tighter">{section}</span>
                </div>
                <div className="relative t-center@sm">
                  <span className="d-inline-block t-sans m-0 t-3 t-6@md t-normal t-lh-1 t-ls-tighter js-next-title-position" />
                </div>
              </div>
              <div className="t-uppercase offset-7/12@sm">
                <div>
                  <p className="d-inline-block t-sans m-0 t-3 t-6@md t-normal t-lh-0.9 t-ls-tighter js-description1" dom2webgl="c:WebGLText">
                    {p.words[0]}
                  </p>
                </div>
                <div>
                  <p className="d-inline-block t-serif t-italic m-0 t-3 t-6@md t-normal t-lh-1 t-ls-tighter js-description2" dom2webgl="c:WebGLText">
                    {p.words[1]}
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute center-x top w-2/3 w-5/12@sm pointer-events-none">
              <div className="aspect aspect--1/1">
                {/* the 3D table is gone (it was the heaviest part of the page): the slot stays empty because the engine moves it in the next-project transition */}
                <div className="js-current-model aspect__child" dom2webgl="c:ProjectModel" data-src="" data-scale="1" />
              </div>
            </div>
          </div>

          <div className="d-flex@sm mb-5 mb-10@sm relative">
            <div className="w-1/1 w-1/2@sm pr-2@sm pr-4@md relative mb-2 mb-0@sm visible" dom2webgl="c:TextReveal" animate-from={REVEAL}>
              <h2 className="t-small t-uppercase t-500" animate-from="autoAlpha: 0, duration: 0.1">
                {p.overviewLabel ?? 'Project Overview'}
              </h2>
              <p className="t-1 t-2@sm t-300 t-lh-1.3" animate-from="autoAlpha: 0, duration: 0.1">
                {p.overview}
              </p>
            </div>
            <div className="w-1/1 w-5/12@sm pl-2@sm pl-0@md offset-1/12@sm">
              <div className="d-flex flex-wrap" animate-from="autoAlpha: 0, stagger: 0.1, delay: 0.6, ease: 'sine.out'">
                <div className="w-1/2 mb-3@sm">
                  <h2 className="mb-0.5 t-small t-uppercase t-500">Services</h2>
                  <ul className="m-0 p-0 t-1.2 t-lh-1.3 t-500" style={{ listStyleType: 'none' }}>
                    {p.services.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <div className="w-1/1 mt-2">
                    <a href="/contact/" title={p.bookLabel ?? 'Book a similar space'} className="btn btn--regular btn--fill btn--light  js-btn" data-btn="fill" data-cursor="hide">
                      <span className="btn__inner js-btn-inner">
                        <span className="btn__content js-btn-content">
                          <span className="d-flex flex-row items-end">
                            <span className="btn__text">{p.bookLabel ?? 'Book a similar space'}</span>{' '}
                            <svg className="btn__icon d-inline-block js-btn-icon">
                              <use xlinkHref="/assets/images/svgsprite.svg#arrow" />
                            </svg>
                          </span>
                        </span>
                      </span>
                    </a>
                  </div>
                </div>
                <div className="w-1/2 mb-3@sm">
                  {(p.facts ?? [
                    ['Date', p.date],
                    ['Client', p.client],
                    ['Location', `${p.city}, India`],
                    ['Area', `${p.sqft.toLocaleString('en-IN')} sq ft`],
                  ]).map(([k, v]) => (
                    <div key={k} className="mb-1">
                      <h2 className="mb-0.25 t-small t-uppercase t-500">{k}</h2>
                      <p className="m-0 p-0 t-1.2 t-lh-1.1 t-500">{v}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scope and deliverables */}
        <Cols
          left={
            <>
              <h2 className="mb-1 t-500 t-lh-1.1 t-uppercase t-ls-tight t-base" animate-from="preset: 'fadeUp'">
                Scope of Work
              </h2>
              <ul className="m-0 p-0 t-1.2 t-lh-1.3 t-500" style={{ listStyleType: 'none' }}>
                {p.scope.map((s, k) => (
                  <li key={s} className="mb-0.5">{`${String(k + 1).padStart(2, '0')}  ${s}`}</li>
                ))}
              </ul>
            </>
          }
          right={
            <>
              <h2 className="mb-1 t-500 t-lh-1.1 t-uppercase t-ls-tight t-base" animate-from="preset: 'fadeUp'">
                Deliverables
              </h2>
              <ul className="m-0 p-0 t-1.2 t-lh-1.3 t-500" style={{ listStyleType: 'none' }}>
                {p.deliverables.map((s) => (
                  <li key={s} className="mb-0.5">{s}</li>
                ))}
              </ul>
            </>
          }
        />

        {/* Stage 01: concept grid slider */}
        <div className="js-grid-slider mb-5 mb-10@sm overflow-hidden user-select-none " style={{ touchAction: 'pan-y' }} data-cursor="drag" data-cursor-progress="0">
          <div className="container">
            <div className="d-flex items-center">
              <div className="w-1/2 w-1/3@sm mr-5 mr-8@sm flex-no-shrink pointer-events-none">
                <div className="mb-2">
                  <div className="js-grid-slider-text">
                    <h2 className="mb-1 t-500 t-lh-1.1 t-uppercase t-ls-tight t-1.3 t-2@sm" animate-from="preset: 'fadeUp'">
                      {`Stage ${p.stages[0].n}  ${p.stages[0].title}`}
                    </h2>
                    <p className="t-1.2 t-1.3@sm t-lh-1.3" dom2webgl="c:TextReveal" animate-from={REVEAL}>
                      {p.stages[0].text}
                    </p>
                  </div>
                </div>
              </div>
              <div className="pointer-events-none js-slider-items">
                {[gridItems.slice(0, 5), gridItems.slice(5)].map((row, r) => (
                  <div key={r} className={r === 0 ? 'd-flex mb-4' : 'd-flex'}>
                    {row.map((k) => {
                      const isVideo = k === 1 || k === 7;
                      const kind = k % 3 === 0 ? 'square' : k % 3 === 1 ? 'tall' : 'land';
                      return (
                        <div key={k} className="w-1/3 flex-no-shrink mr-4" style={{ transform: `translate(${OFFSETS[k]})` }}>
                          {isVideo ? (
                            <video className="d-block w-1/1 js-slider-item" draggable="false" data-z={DEPTH[k]} dom2webgl={id()} src={vid(p, k)} {...{ lazy: 'full' }} preload="metadata" muted playsInline loop crossOrigin="" />
                          ) : (
                            <img className="d-block w-1/1 js-slider-item" draggable="false" data-z={DEPTH[k]} dom2webgl={id()} src={pic(p, kind, k)} alt="" crossOrigin="" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <Full>
          <Img src={pic(p, 'wide', 0)} size={SIZE.wide} />
        </Full>
        <Pair a={pic(p, 'square', 1)} b={pic(p, 'square', 2)} />
        <Full bleed>
          <Img src={pic(p, 'wide', 3)} effect={PARALLAX} size={SIZE.wide} />
        </Full>

        {/* Stage 02: design development */}
        <Cols
          left={
            <Reveal>
              {`Stage ${p.stages[1].n}`}
              <br />
              {p.stages[1].title}
            </Reveal>
          }
          right={<Reveal>{p.stages[1].text}</Reveal>}
        />
        <Full>
          <Img src={pic(p, 'land', 2)} size={SIZE.land} />
        </Full>
        <Pair a={pic(p, 'square', 4)} b={pic(p, 'square', 5)} />

        {/* Stage 03: materials, image slider */}
        <Cols
          left={
            <Reveal>
              {`Stage ${p.stages[2].n}`}
              <br />
              {p.stages[2].title}
            </Reveal>
          }
          right={<Reveal>{p.stages[2].text}</Reveal>}
        />
        <div className="mb-5 mb-10@sm js-slider-wrap" style={{ touchAction: 'pan-y' }} data-cursor="drag" data-cursor-progress="0">
          <div className="slider container px-2 px-8@sm">
            <div className="aspect aspect--16/9">
              <div className="aspect__child visible js-slider" dom2webgl="c:Slider">
                {slides.map((src, k) => (
                  <img key={src + k} decoding="async" width="1280" height="720" src={src} className="js-slider-image" alt="" crossOrigin="" />
                ))}
              </div>
            </div>
            <div className="d-flex items-center justify-between mt-1.5 t-1.1">
              <div>
                <span className="js-slider-index">1</span>
                {`/${slides.length}`}
              </div>
              <div>
                <button className="t-uppercase js-slider-prev" disabled data-cursor="hide">
                  Prev<span />
                </button>
                <button className="t-uppercase ml-0.25 js-slider-next" data-cursor="hide">
                  Next<span />
                </button>
              </div>
            </div>
          </div>
        </div>
        <Full bleed>
          <Img src={pic(p, 'wide', 5)} effect={PARALLAX} size={SIZE.wide} />
        </Full>

        {/* Stage 04: build and handover, video walkthrough */}
        <Cols
          left={
            <Reveal>
              {`Stage ${p.stages[3].n}`}
              <br />
              {p.stages[3].title}
            </Reveal>
          }
          right={<Reveal>{p.stages[3].text}</Reveal>}
        />
        <Full>
          <Video src={vid(p, 0)} />
        </Full>
        <Pair a={pic(p, 'square', 6)} b={pic(p, 'square', 7)} />
        <Full>
          <Video src={vid(p, 1)} />
        </Full>

        {/* Outcome */}
        <div className=" container mb-5 mb-10@sm">
          <h2 className="mb-2 t-500 t-lh-1.1 t-uppercase t-ls-tight t-base" animate-from="preset: 'fadeUp'">
            {p.outcomeLabel ?? 'Outcome'}
          </h2>
          <div className="d-flex flex-wrap mb-3">
            {p.stats.map(([k, v]) => (
              <div key={k} className="w-1/2 w-1/4@sm mb-2">
                <h3 className="mb-0.25 t-small t-uppercase t-500">{k}</h3>
                <p className="m-0 p-0 t-2 t-lh-1.1 t-500">{v}</p>
              </div>
            ))}
          </div>
          <div className="w-1/1 w-1/2@sm">
            <Reveal>{p.outcome}</Reveal>
          </div>
        </div>
        <Full bleed>
          <Img src={pic(p, 'wide', 7)} effect={PARALLAX} size={SIZE.wide} />
        </Full>

        {/* Next project */}
        <div className="relative d-flex justify-center items-center mt-10 js-footer" style={{ height: 'calc(100 * var(--vh))' }} data-next-link={next.link} data-next-light-mode={next.light ? '1' : '0'}>
          <div className="t-center container">
            <span className="t-serif t-uppercase t-3 t-6@md t-normal m-0 t-lh-1 js-footer-next" dom2webgl="c:ProjectTransitionText" data-next-color={textColor(next.light)}>
              Next
            </span>
            <h2 className="t-sans t-uppercase t-3 t-6@md t-normal m-0 t-lh-1 t-ls-tighter mb-2 js-next-title" dom2webgl="c:ProjectTransitionText" data-next-color={textColor(next.light)}>
              {next.title}
            </h2>
            <span className="t-sans t-uppercase t-1.3 t-normal t-lh-1 js-keep-scrolling" dom2webgl="c:ProjectTransitionText" data-next-color={textColor(next.light)}>
              (Keep Scrolling)
            </span>
            <div className="mt-0.25 js-scroll-progress" dom2webgl="c:ProjectScrollProgress" data-color={textColor(p.light)} data-next-color={textColor(next.light)} />
            {/* the way on: a round button with the home page buttons' arrow (the site sprite's #arrow) plays the engine's next project transition, as scrolling on does (window.__mpScrollToNext, set in home-decor.js).
                Plain markup with an inline handler, because the engine swaps project pages in without React. */}
            <span
              className="mp-next-wrap"
              dangerouslySetInnerHTML={{
                __html: `<button type="button" class="mp-next-arrow" style="color:${textColor(p.light)}" aria-label="Next project: ${next.title}" onclick="if(window.__mpProjectGoNext){window.__mpProjectGoNext()}else{location.href='${next.link}'}"><span class="mp-next-arrow__a"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z"/></svg></span><span class="mp-next-arrow__b"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z"/></svg></span></button>`,
              }}
            />
          </div>
          <div className="container d-flex justify-center items-center absolute">
            <div className="w-2/3 w-5/12@sm pointer-events-none">
              <div className="aspect aspect--1/1">
                <div className="aspect__child js-next-model" dom2webgl="c:ProjectModel" data-src="" data-scale="1.2" data-transition="" data-light-mode={next.light ? 'true' : 'false'} data-next-bgcolor={next.bg} />
              </div>
            </div>
          </div>
          <div className="absolute w-1/1 h-100vh js-transition-plane" dom2webgl="c:ProjectTransition" data-next-bgcolor={next.bg} />
        </div>
        <script dangerouslySetInnerHTML={{ __html: `\nwindow.currentProjectMenuId = ${p.menuIdx ?? p.idx}\n` }} />
      </main>
    </div>
  );
}
