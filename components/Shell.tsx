// M Prime Interiors page markup.
import type { ReactNode } from 'react';
import { waLink } from '../content/site.mjs';
import SiteNav from './SiteNav';
import LegacyScripts from './LegacyScripts';
import LoaderRobot from './LoaderRobot';
import EnginePageMount from './engine/EnginePageMount';
import { allProjectsScript } from '../content/all.mjs';

export type Cta = { href: string; title: string; text: string };

export const DEFAULT_CTA: Cta = {
  href: waLink(),
  title: "Book a consultation",
  text: "Book a consultation",
};

const GLOBAL_DATA = 'var globalData = {"publicUrl":"/assets/","assetsUrl":"/assets/"};';

const DEFAULT_FILTERS = ['Residential', 'Commercial', 'Hospitality', 'Styling'];

export default function Shell({ cta = DEFAULT_CTA, children, title = 'Selected Projects', filters = DEFAULT_FILTERS }: { cta?: Cta; children: ReactNode; data?: string; title?: string; filters?: string[] }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: "\n@font-face{font-family:Hanken Grotesk;font-style:normal;font-weight:400;font-display:swap;src:url(/assets/fonts/mprime/geist-latin-400-normal.woff2) format(\"woff2\")}@font-face{font-family:Cormorant Garamond;font-style:normal;font-weight:400;font-display:swap;src:url(/assets/fonts/mprime/cormorant-unicase-latin-400-normal.woff2) format(\"woff2\")}@font-face{font-family:Cormorant Garamond;font-style:italic;font-weight:400;font-display:swap;src:url(/assets/fonts/mprime/cormorant-unicase-latin-400-normal.woff2) format(\"woff2\")}.loader{align-items:center;background:#212121;color:#424242;display:flex;font-family:Hanken Grotesk,sans-serif;height:100%;justify-content:center;left:0;position:fixed;text-align:center;top:0;width:100%;z-index:12000}.loader__progress{background:#efded9;overflow:hidden;position:absolute;transform:translateY(100%);z-index:1}.loader__progress,.loader__progress>div{height:100%;transition:transform 1s ease-out;width:100%}.loader__progress>div{transform:translateY(-100%)}.loader__inner,.loader__progress>div{align-items:center;display:flex;justify-content:center}.loader__inner{flex-direction:column;position:relative}.loader__tagline,.loader__title{position:relative;z-index:1}.loader__eyes-container{position:absolute;top:-9.5rem;width:12.8rem}@media (min-width:768px){.loader__eyes-container{top:-10.5rem;width:14.4rem}}.loader__eyes{display:none;height:auto;transform:scale(0);width:100%}.loader__title{display:block;font-size:1.125rem;letter-spacing:-.025rem;margin-bottom:.35rem;text-transform:uppercase}.loader__tagline{font-size:1rem;letter-spacing:-.025rem;line-height:1.15;margin-bottom:1.75rem}.loader .btn{bottom:-2.5rem}.loader .btn,.loader__btn{opacity:0;position:absolute;visibility:hidden}.loader__btn{-webkit-appearance:none;-moz-appearance:none;appearance:none;background:none;border:0;bottom:4rem;color:#000;cursor:pointer;display:block;font-size:.7rem;font-weight:500;overflow:hidden;padding:0 0 .1rem;text-transform:uppercase;z-index:2}.loader__btn span{background:#000;bottom:0;display:block;height:1px;position:absolute;transition:transform .2s ease-out;width:50%}.loader__btn span:first-child{left:0}.loader__btn span:last-child{right:0}.loader__btn:hover span:first-child{transform:translateX(-101%)}.loader__btn:hover span:last-child{transform:translateX(101%)}.loader__wrap{perspective:32rem;position:absolute;top:-9rem;z-index:-1}.loader__box{height:8rem;margin:0 auto 1rem;pointer-events:none;position:relative;transform-style:preserve-3d;width:8rem}.loader__box,.loader__box div{align-items:center;display:flex;justify-content:center}.loader__box div{background:#212121;font-size:4rem;height:100%;padding:5rem;position:absolute;width:100%}.loader__box div:first-child{transform:rotateY(0deg) translateZ(4rem)}.loader__box div:nth-child(2){transform:rotateY(-90deg) translateZ(4rem)}.loader__box div:nth-child(3){transform:rotateX(-90deg) rotate(-90deg) translateZ(4rem)}.loader__box div:nth-child(4){transform:rotateX(180deg) rotate(-90deg) translateZ(4rem)}.loader__box div:nth-child(5){transform:rotateX(90deg) translateZ(4rem)}.loader__box div:nth-child(6){transform:rotateY(90deg) rotate(90deg) translateZ(4rem)}.loader__box--pink div{background:#efded9}.loader--animate .loader__box{animation:loader 4s cubic-bezier(.34,1.56,.64,1) infinite}@keyframes loader{0%{transform:rotateY(0) rotateX(0)}16.6%{transform:rotateY(90deg) rotateX(0)}33.3%{transform:rotateY(90deg) rotateX(0) rotate(90deg)}50%{transform:rotateY(180deg) rotateX(0) rotate(90deg)}66.6%{transform:rotateY(180deg) rotateX(-90deg) rotate(90deg)}83.3%{transform:rotateY(270deg) rotateX(-90deg) rotate(90deg)}to{transform:rotateY(270deg) rotateX(-90deg) rotate(90deg) rotateX(90deg)}}\n/*# sourceMappingURL=/assets/css/loader.css.map*/\n" }} />
      <div className="loader loader--animate js-loader">
        <div className="loader__inner">
          <div className="loader__wrap js-loader-box">
            <div className="loader__box">
              <div>
                M
              </div>
              <div>
                P
              </div>
              <div>
                R
              </div>
              <div>
                I
              </div>
              <div>
                M
              </div>
              <div>
                E
              </div>
            </div>
          </div>
          <span className="loader__title">
            <span className="loader__welcome">Welcome to</span>
            M Prime Interiors
          </span>
          <p className="loader__tagline">
            An interior design studio creating
            <br />
            calm, considered spaces and refined details
            <br />
            that make every home feel quietly your own.
          </p>
        </div>
        <button className="loader__btn js-enter-no-audio-btn">
          Enter without audio
          <span />
          <span />
        </button>
        <div className="loader__progress js-loader-progress">
          <div className="js-loader-progress-inner">
            <div className="loader__inner">
              <div className="loader__wrap js-loader-box">
                <div className="loader__box loader__box--pink">
                  <div>
                    M
                  </div>
                  <div>
                    P
                  </div>
                  <div>
                    R
                  </div>
                  <div>
                    I
                  </div>
                  <div>
                    M
                  </div>
                  <div>
                    E
                  </div>
                </div>
              </div>
              <div className="loader__eyes-container">
<LoaderRobot />
                <svg width="311.3" height="233.3" className="loader__eyes | js-eyes" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 311.3 233.3">
                  <style type="text/css" dangerouslySetInnerHTML={{ __html: "\n.eyes-st0 {\nfill: #FFFFFF;\nstroke: #000000;\nstroke-width: 3;\nstroke-miterlimit: 9.9999;\n}\n.eyes-st1 {\nfill: #FFFFFF;\n}\n.eyes-st2 {\nstroke: #000000;\nstroke-width: 3;\nstroke-miterlimit: 9.9999;\n}\n.eyes-st3 {\nfill: #F8D8D8;\nstroke: #000000;\nstroke-width: 3;\nstroke-miterlimit: 9.9999;\n}\n.eyes-st4 {\nfill: #FF4E1B;\n}\n" }} />
                  <defs>
                    <clipPath id="mask-left">
                      <path className="eyes-st1" d={"M139.5,101.5c2.5-7.8,6-14.8,10.3-21c0-0.1-0.1-0.2-0.1-0.3c-3.8-11.2-11.1-19-20.6-22\nc-2.8-0.9-5.6-1.3-8.5-1.3c-7,0-14.2,2.5-21,7.5C89.8,71.3,82.2,82.4,78,95.5c-4.1,13.1-4.3,26.5-0.4,37.9\nc3.8,11.2,11.1,19,20.6,22c9.4,3,19.9,0.8,29.5-6.1c3.5-2.5,6.7-5.6,9.6-9.1C134.6,128,135.3,114.6,139.5,101.5z"} />
                    </clipPath>
                    <clipPath id="mask-right">
                      <path className="eyes-st1" d={"M206,58.9c-3.8-1.2-7.6-1.8-11.4-1.8c-21.7,0-43.6,18.2-52.2,45.3c-4.9,15.5-4.8,31.6,0.3,45.3\nc5.1,13.6,14.5,23.1,26.6,27c12,3.8,25.3,1.4,37.2-6.7c12.1-8.2,21.5-21.3,26.4-36.8C243,99.2,230.9,66.8,206,58.9z"} />
                    </clipPath>
                  </defs>
                  <g className="left-container">
                    <ellipse transform="matrix(0.3023 -0.9532 0.9532 0.3023 -22.508 182.8248)" className="eyes-st0" cx="113.6" cy="106.8" rx="52.5" ry="38.8" />
                  </g>
                  <g clipPath="url(#mask-left)">
                    <g className="js-eyes-left">
                      <g className="js-eyes-normal">
                        <ellipse transform="matrix(0.2938 -0.9559 0.9559 0.2938 -24.3184 186.5732)" cx="114.1" cy="109.7" rx="33" ry="23.5" />
                        <circle className="eyes-st1" cx="132.6" cy="120.7" r="11" />
                      </g>
                      <path className="js-eyes-heart eyes-st4" d={"M131.8,98.8c-0.9-2.8-3-5.3-5.8-6.2c-4.1-1.3-9.1,1.2-11.5,4.6c-1.5,2.1-2.1,4.6-2.9,7\nc-0.2,0.8-0.8,4-1.8,2.2c-2.2-3.7-6.4-6.2-10.7-4.7c-3.2,1.1-5.2,4.3-5.9,7.4c-1,5,1.4,9.9,4.9,13.4c2.6,2.6,5.7,4.6,8.9,6.5\nc1.7,1,3.6,1.7,5.2,2.8c1.4,1,4.1,5.8,5.4,3.1c1.1-2.4,1.6-5.1,3-7.4c1.5-2.6,3.4-5,5.1-7.5c3.3-4.7,6.8-9.8,6.9-15.8\nC132.7,102.5,132.5,100.6,131.8,98.8z"} />
                    </g>
                    <rect className="js-eyes-eyelid-left-top eyes-st3" x="62.9" y="22.3" width="103.2" height="78.5" />
                    <rect className="js-eyes-eyelid-left-bottom eyes-st3" x="65.1" y="125.7" width="89.3" height="78.5" />
                  </g>
                  <g className="right-container">
                    <ellipse transform="matrix(0.3023 -0.9532 0.9532 0.3023 19.5634 260.2873)" className="eyes-st0" cx="187.6" cy="116.8" rx="62.3" ry="49" />
                  </g>
                  <g clipPath="url(#mask-right)">
                    <g className="js-eyes-right">
                      <g className="js-eyes-normal">
                        <ellipse transform="matrix(0.2938 -0.9559 0.9559 0.2938 23.4151 259.1791)" cx="187.1" cy="113.7" rx="35.9" ry="25.6" />
                        <circle className="eyes-st1" cx="208.6" cy="121.7" r="11" />
                      </g>
                      <path className="js-eyes-heart eyes-st4" d={"M158.8,104.8c0.1-7,5.7-13.4,13.1-12.3c2.6,0.4,4.9,1.7,6.8,3.4c1.2,1.1,4,7.1,5.5,4.2\nc2.4-4.8,7.4-9,12.8-9.9c6.5-1.1,11.6,3.8,12.9,9.9c1.6,7.7-3.9,14.6-8.8,19.9c-5.7,6.1-12.8,11.8-15.3,20\nc-1.5,4.8-3.8-0.8-5.1-2.8c-1.7-2.6-4-4.7-6.3-6.7c-4.7-4.3-10-8.5-12.9-14.3C160,113,158.8,108.8,158.8,104.8z"} />
                    </g>
                    <rect className="js-eyes-eyelid-right-top eyes-st3" x="130.6" y="22.3" width="117.6" height="78.5" />
                    <rect className="js-eyes-eyelid-right-bottom eyes-st3" x="127.5" y="125.7" width="117.6" height="78.5" />
                  </g>
                </svg>
              </div>
              <span className="loader__title">
            <span className="loader__welcome">Welcome to</span>
                M Prime Interiors
              </span>
              <p className="loader__tagline">
                An interior design studio creating
                <br />
                calm, considered spaces and refined details
                <br />
                that make every home feel quietly your own.
              </p>
              <span className="loader__wait" aria-live="polite">Preparing your room</span>
              <button className="btn btn--regular btn--fill btn--light js-btn js-enter-btn" data-btn="fill" data-cursor="hide">
                <span className="btn__inner js-btn-inner">
                  <span className="btn__content js-btn-content">
                    <span className="d-flex flex-row items-end">
                      <span className="btn__text">
                        {"\nEnter\n"}
                      </span>
                      {" "}
                      <svg className="btn__icon d-inline-block js-btn-icon">
                        <use xlinkHref="/assets/images/svgsprite.svg#arrow" />
                      </svg>
                    </span>
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="naked-loader js-naked-loader">
        <div className="loader__inner">
          <div className="loader__wrap js-naked-loader-wrap">
            <div className="loader__box">
              <div className="js-naked-loader-box">
                M
              </div>
              <div className="js-naked-loader-box">
                P
              </div>
              <div className="js-naked-loader-box">
                R
              </div>
              <div className="js-naked-loader-box">
                I
              </div>
              <div className="js-naked-loader-box">
                M
              </div>
              <div className="js-naked-loader-box">
                E
              </div>
            </div>
          </div>
        </div>
        <div className="naked-loader__text absolute t-sans t-uppercase t-1.3 t-normal t-lh-1 js-naked-loader-text">
          <div>
            (Loading)
          </div>
        </div>
      </div>
      {/* the site-wide header and menu (components/SiteNav.tsx), driven here by the engine */}
      <SiteNav engine cta={cta} />
      <div className="cursor js-cursor">
        <div className="cursor__wrap js-cursor-wrap">
          <div className="cursor__inner js-cursor-inner">
            <span className="cursor__circle absolute fill js-cursor-circle" />
          </div>
          <span className="cursor__hold absolute fill">
            <span className="cursor__hold-inner absolute fill js-cursor-hold-inner" />
            {" "}
            <span className="cursor__hold-outer absolute fill js-cursor-hold-outer" />
          </span>
          {" "}
          <span className="cursor__video video-indicator video-indicator--cursor absolute fill">
            <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="49" className="video-indicator__outer js-cursor-video-outer" />
              <g className="js-cursor-video-icon">
                <path className="js-cursor-video-play" d="M58,49.1c0.7,0.4,0.7,1.3,0,1.7l-14.2,8.2c-0.7,0.4-1.5-0.1-1.5-0.9V41.8c0-0.8,0.8-1.3,1.5-0.9L58,49.1z" fill="#040404" />
                <g className="js-cursor-video-pause">
                  <path d={"M47.1,38.5h-4.2c-0.7,0-1.2,0.6-1.2,1.2v17.5c0,0.7,0.6,1.2,1.2,1.2h4.2c0.7,0,1.2-0.6,1.2-1.2V39.7\nC48.3,39.1,47.8,38.5,47.1,38.5z"} />
                  <path d={"M57.1,38.5h-4.2c-0.7,0-1.2,0.6-1.2,1.2v17.5c0,0.7,0.6,1.2,1.2,1.2h4.2c0.7,0,1.2-0.6,1.2-1.2V39.7\nC58.3,39.1,57.8,38.5,57.1,38.5z"} />
                </g>
              </g>
            </svg>
          </span>
          {" "}
          <span className="cursor__click-hold-prompt absolute fill | js-cursor-click-hold-prompt">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
              <line x1="14" y1="25" x2="34" y2="25" strokeWidth="2" />
              <line opacity="0.4" x1="16" y1="20" x2="32" y2="20" strokeWidth="2" />
              <line opacity="0.4" x1="16" y1="30" x2="32" y2="30" strokeWidth="2" />
              <circle cx="24" cy="24" r="23.5" />
            </svg>
            {" "}
            <span>
              <span>
                {"Click & Hold"}
              </span>
            </span>
          </span>
          {" "}
          <span className="absolute fill cursor__drag | js-cursor-drag">
            <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="49" className="video-indicator__outer" />
            </svg>
            {" "}
            <svg className="cursor__drag__arrows" width="46" height="10" viewBox="0 0 46 10" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path fillRule="evenodd" clipRule="evenodd" d="M14.1667 5.625H2.15333L5.32667 9.125L4.53333 10L0 5L4.53333 0L5.32667 0.875L2.15333 4.375H14.1667V5.625Z" fill="black" />
              <path fillRule="evenodd" clipRule="evenodd" d="M31.0001 4.375L43.0134 4.375L39.8401 0.875L40.6334 -3.96317e-07L45.1667 5L40.6334 10L39.8401 9.125L43.0134 5.625L31.0001 5.625L31.0001 4.375Z" fill="black" />
            </svg>
          </span>
          {" "}
          <span className="absolute fill cursor__progress | js-cursor-progress">
            <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <circle className="video-indicator__inner" cx="50" cy="50" r="39" stroke="#EAEAEA" />
              <circle className="video-indicator__progress js-cursor-progress-ring" transformOrigin="center center" transform="rotate(-90)" cx="50" cy="50" r="39" stroke="#6D6D6D" strokeDasharray="244px" strokeDashoffset="244px" />
            </svg>
          </span>
        </div>
      </div>
      <div className="footer">
        <button className="btn btn--circle d-flex mute-btn js-mute mute-btn--global z-60 js-global-mute-btn" data-cursor="hide" data-audio-enter="audio.hover">
          <span className="sr">
            Toggle Sound
          </span>
          <div className="btn__bg mute-btn__bg absolute d-block js-mute-bg" />
          <svg className="btn__icon mute-btn__icon absolute fill js-mute-icon" version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 18 16" enableBackground="new 0 0 18 16" xmlSpace="preserve">
            <line className="mute-btn__icon-line js-sound-line" strokeWidth="2" x1="1" y1="0" x2="1" y2="16" />
            <line className="mute-btn__icon-line js-sound-line" strokeWidth="2" x1="13" y1="0" x2="13" y2="16" />
            <line className="mute-btn__icon-line js-sound-line" strokeWidth="2" x1="5" y1="0" x2="5" y2="16" />
            <line className="mute-btn__icon-line js-sound-line" strokeWidth="2" x1="17" y1="0" x2="17" y2="16" />
            <line className="mute-btn__icon-line js-sound-line" strokeWidth="2" x1="9" y1="0" x2="9" y2="16" />
          </svg>
          <div className="btn__inner mute-btn__inner absolute">
            <span className="btn__inner-bg mute-btn__fill absolute fill js-mute-fill" />
          </div>
        </button>
        <div className="footer__cta z-50 fixed d-flex justify-center justify-start@md js-footer-cta">
          <a href={cta.href} target="_blank" rel="noopener" title={cta.title} className="btn btn--regular btn--border btn--light js-rebrand-btn js-btn" data-btn="border" data-cursor="hide">
            <span className="btn__inner js-btn-inner">
              <span className="btn__content js-btn-content">
                <span className="d-flex flex-row items-end">
                  <span className="btn__text">
                    {"\n" + cta.text + "\n"}
                  </span>
                </span>
              </span>
            </span>
          </a>
        </div>
        <a href="/world/" className="btn btn--circle world-btn d-none d-flex@md z-50 js-world-btn" data-cursor="hide" data-audio-enter="audio.hover">
          <div className="btn__bg world-btn__bg absolute js-world-inner-bg" />
          <svg className="btn__icon world-btn__icon absolute js-world-icon">
            <use xlinkHref="/assets/images/svgsprite.svg#globe" />
          </svg>
          <div className="btn__inner world-btn__inner absolute z-40">
            <span className="btn__inner-bg world-btn__bg absolute js-world-btn-hover" />
            {" "}
            <svg className="btn__inner-icon world-btn__inner-icon absolute fill js-world-hover-icon">
              <use xlinkHref="/assets/images/svgsprite.svg#globe" />
            </svg>
            <div className="world-btn__text absolute fill z-40">
              <div className="world-btn__text-left">
                <span className="t-uppercase js-world-text-left">
                  M Prime
                </span>
              </div>
              <div className="world-btn__text-right">
                <span className="t-uppercase js-world-text-right">
                  World
                </span>
              </div>
            </div>
          </div>
        </a>
        <div className="footer__cr z-50 fixed d-none d-block@md js-footer-cr">
          ©2026
        </div>
      </div>
      {children}
      <div className="fixed fill w-1/1 h-1/1 z-40 user-select-none pointer-events-none">
        <canvas id="gl" />
      </div>
      <div className="fixed top left w-1/1 h-1/1 d-flex items-center justify-center z-50 pointer-events-none user-select-none js-world-intro" style={{ visibility: "hidden" }}>
        <div className="world-intro">
          <div className="mb-1">
            <svg>
              <use xlinkHref="/assets/images/svgsprite.svg#drag-globe" />
            </svg>
          </div>
          <div className="overflow-hidden">
            <p className="t-white t-center mb-0">
              Drag to explore our world
            </p>
          </div>
        </div>
      </div>
      <div className="project-filters | js-project-filters" style={{ visibility: "hidden", opacity: "0" }}>
        <div className="project-filters__overlay js-project-filters:overlay" />
        <div className="project-filters__inner | js-project-filters-inner">
          <h1 className="project-filters__title | t-sans t-offblack t-center t-ls--2">
            {title}
          </h1>
          <div className="project-filters__filter | js-project-filters:filter">
            <div className="project-filters__filter__bg | pointer-events-none | js-project-filters:filterBg" />
            <button className="project-filters__filter__toggle d-none@md | js-project-filters:toggle">
              {"\nFilter\n"}
              <svg className="project-filters__filter__chevron js-project-filters:chevron">
                <use xlinkHref="/assets/images/svgsprite.svg#chevron-down" />
              </svg>
            </button>
            <div className="project-filters__filter__list | js-project-filters:filterList">
              <button data-filter="all" className="project-filters__filter__button | is-active js-project-filters:filterBtn">
                {"All\n"}
                <div className="js-project-filters:filter:number" />
              </button>
              {" "}
              <button data-filter="branding" className="project-filters__filter__button | js-project-filters:filterBtn">
                {filters[0] + "\n"}
                <div className="js-project-filters:filter:number" />
              </button>
              {" "}
              <button data-filter="digital" className="project-filters__filter__button | js-project-filters:filterBtn">
                {filters[1] + "\n"}
                <div className="js-project-filters:filter:number" />
              </button>
              {" "}
              <button data-filter="motion" className="project-filters__filter__button | js-project-filters:filterBtn">
                {filters[2] + "\n"}
                <div className="js-project-filters:filter:number" />
              </button>
              {" "}
              <button data-filter="experiment" className="project-filters__filter__button | js-project-filters:filterBtn">
                {filters[3] + "\n"}
                <div className="js-project-filters:filter:number" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="d-none">
        <div className="js-view-projects-btn" style={{ visibility: "hidden" }}>
          <a href="/projects/" title="View our projects" className="btn btn--regular btn--fill btn--light js-manager-ignore js-btn" data-btn="fill" data-cursor="hide">
            <span className="btn__inner js-btn-inner">
              <span className="btn__content js-btn-content">
                <span className="d-flex flex-row items-end">
                  <span className="btn__text">
                    {"\nView our projects\n"}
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
        <div className="w-1/1 w-auto@sm js-contact-content" style={{ visibility: "hidden" }}>
          <div className="d-flex flex-column flex-row@sm mt-8 mt-0@sm pb-5 pb-0@sm">
            <div className="d-flex flex-column items-center items-end@sm mr-2@sm">
              <div className="mb-2 | js-reveal-anim">
                <h2 className="t-center t-5 t-6@sm t-lh-0.9 mb-0">
                  <span className="d-block t-serif t-normal t-ls-tighter t-italic">
                    Say hello
                  </span>
                </h2>
              </div>
              <div className="d-flex justify-end t-center t-right@sm t-uppercase t-lh-1.3 | js-reveal-anim">
                <p className="t-0.9 mb-0">
                  we look forward
                  <br />
                  {" to hearing from you"}
                </p>
              </div>
            </div>
            <div className="d-flex flex-column mt-1 mt-2.5@sm">
              <div className="d-flex items-center items-end@sm justify-center justify-start@sm mb-1 mb-2@sm | js-reveal-anim">
                <div className="mr-1 d-flex">
                  <a href="#" title="New Business" className="btn btn--regular btn--border btn--dark js-content-toggle-btn js-btn-selected js-manager-ignore js-btn" data-btn="border" data-togglecontent="new-business" data-router-disabled="" data-audio-enter="audio.hover" data-cursor="hide">
                    <span className="btn__inner js-btn-inner">
                      <span className="btn__content js-btn-content">
                        <span className="d-flex flex-row items-end">
                          <span className="btn__text">
                            {"\nNew Business\n"}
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
                <div className="d-flex | js-reveal-anim">
                  <a href="#" title="General" className="btn btn--regular btn--border btn--dark js-content-toggle-btn js-btn-not-selected js-manager-ignore js-btn" data-btn="border" data-togglecontent="general" data-router-disabled="" data-cursor="hide">
                    <span className="btn__inner js-btn-inner">
                      <span className="btn__content js-btn-content">
                        <span className="d-flex flex-row items-end">
                          <span className="btn__text">
                            {"\nGeneral\n"}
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
              </div>
              <div className="t-center t-left@sm relative js-content-toggle | js-reveal-anim">
                <div data-content="general" className="js-content-toggle-section">
                  <div className="t-normal mb-1 t-center overflow-hidden t-left@sm">
                    <a href="mailto:mprimearchitects@gmail.com" className="t-lh-1 t-2 t-no-underline t-300 d-block arrow-link arrow-link--large mp-email" data-cursor="hide">
                      <span>
                        <span>
                          <span>
                            {"⮡  "}
                          </span>
                        </span>
                        mprimearchitects@gmail.com
                      </span>
                    </a>
                  </div>
                  <div className="d-flex flex-column flex-row@sm">
                    <div className="mr-2@sm">
                      <span className="d-block t-uppercase t-base t-small@sm mb-0.25 t-center overflow-hidden t-left@sm">
                        Studio
                      </span>
                      <p className="t-1.2 t-lh-1.3 t-center overflow-hidden t-left@sm">
                        {"Madurai, Tamil Nadu"}
                        <br />
                        <a href="tel:+919655353454">{"+91 96553 53454"}</a>
                      </p>
                    </div>
                    <div>
                      <span className="d-block t-uppercase t-base t-small@sm mb-0.25 t-center overflow-hidden t-left@sm">
                        Open daily
                      </span>
                      <p className="t-1.2 t-lh-1.3 t-center overflow-hidden t-left@sm">
                        {"8 am to 7 pm"}
                        <br />
                        <a href="https://www.instagram.com/mprime_interiors/" target="_blank" rel="noopener">{"Instagram @mprime_interiors"}</a>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="w-1/1 absolute top js-content-toggle-section" data-content="new-business">
                  <div>
                    <div className="t-normal overflow-hidden mb-0.25 t-center t-left@sm">
                      <a href="mailto:mprimearchitects@gmail.com" className="t-lh-1.1 t-2 t-no-underline t-300 d-block arrow-link arrow-link--large mp-email" data-cursor="hide">
                        <span>
                          <span>
                            <span>
                              {"⮡  "}
                            </span>
                          </span>
                          mprimearchitects@gmail.com
                        </span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div id="p-cover" />
      <div className="asscrollbar">
        <div className="asscrollbar__handle">
          <div />
        </div>
      </div>
      <div className="height-div" />
      {/* every page embeds the same list (projects and process steps); see content/all.mjs */}
      <script dangerouslySetInnerHTML={{ __html: allProjectsScript() }} />
      <script id="theme-js-extra" dangerouslySetInnerHTML={{ __html: GLOBAL_DATA }} />
      <EnginePageMount />
      <LegacyScripts />
    </>
  );
}
