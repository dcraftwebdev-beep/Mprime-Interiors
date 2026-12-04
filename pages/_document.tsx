import Document, { Html, Head, Main, NextScript, type DocumentContext, type DocumentInitialProps } from 'next/document';
import fs from 'fs';
import path from 'path';
import StaticHead from '../components/StaticHead';

// the page curtain and the list hooks must run before the first paint: written into the page itself rather than
// fetched as files, so the browser does not wait on two requests before drawing anything
const inline = (file: string) => {
  try { return fs.readFileSync(path.join(process.cwd(), 'public/assets/scripts', file), 'utf8'); } catch { return null; }
};

// minified once per build (the "Minify JavaScript" audit); the source stays readable in public/assets/scripts
type Inlined = Record<string, string | null>;
let inlined: Promise<Inlined> | null = null;
const INLINE = ['curtain.js', 'site-lists.js'];
function loadInlined(): Promise<Inlined> {
  // (kept once per build in production; read fresh on every request in development, so edits show without a restart)
  if (inlined && process.env.NODE_ENV === 'production') return inlined;
  inlined = (async () => {
    const out: Inlined = {};
    for (const f of INLINE) {
      const src = inline(f);
      out[f] = src;
      if (!src || process.env.NODE_ENV !== 'production') continue;
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { minify } = require('next/dist/compiled/terser') as { minify: (c: string, o: object) => Promise<{ code?: string }> };
        const r = await minify(src, { compress: true, mangle: true });
        if (r.code) out[f] = r.code;
      } catch { /* the readable copy */ }
    }
    return out;
  })();
  return inlined;
}

type Props = DocumentInitialProps & { bodyClass: string; scripts: Inlined };

export default class MyDocument extends Document<Props> {
  static async getInitialProps(ctx: DocumentContext): Promise<Props> {
    const initial = await Document.getInitialProps(ctx);
    return { ...initial, bodyClass: '', scripts: await loadInlined() };
  }

  render() {
    const bodyClass = (this.props.__NEXT_DATA__.props as { pageProps?: { bodyClass?: string } })?.pageProps?.bodyClass ?? '';
    return (
      <Html lang="en-GB" className="asscroll-disabled">
        <Head>
          {/* page curtain: hides full page loads, see public/assets/scripts/curtain.js */}
          {(() => { const c = this.props.scripts?.['curtain.js'] ?? inline('curtain.js'); return c ? <script dangerouslySetInnerHTML={{ __html: c }} /> : <script src="/assets/scripts/curtain.js" />; })()}
          {(() => { const c = this.props.scripts?.['site-lists.js'] ?? inline('site-lists.js'); return c ? <script dangerouslySetInnerHTML={{ __html: c }} /> : <script src="/assets/scripts/site-lists.js" />; })()}
          {/* faster page changes: pages fetched or prerendered before the click (public/assets/scripts/route-speed.js) */}
          <script src="/assets/scripts/route-speed.js?v=1" defer />
          <StaticHead engine={!['clients-page', 'design-page', 'signature-page', 'studio-page', 'about-page', 'mp-home-page', 'mp-tour-page'].includes(bodyClass)} late={bodyClass === 'mp-home-page'} />
          {/* once entered in this tab, the loader is only the rotating letter cube: no robot, text or Enter buttons, and it closes by itself when loaded */}
          <script dangerouslySetInnerHTML={{ __html: "try{if(sessionStorage.getItem('mp-entered'))document.documentElement.classList.add('mp-entered')}catch(e){}" }} />
          <style
            dangerouslySetInnerHTML={{
              __html:
                '.mp-entered .js-enter-btn,.mp-entered .js-enter-no-audio-btn,.mp-entered .loader-robot,.mp-entered .loader__title,.mp-entered .loader__tagline{visibility:hidden!important;pointer-events:none!important}',
            }}
          />
          {/* nav hover outline: centred with margin:auto inside a 7rem box, so a label wider than 7rem ("Symphony of Spaces")
              spilled to the right. Give it room to centre on either side. */}
          <style dangerouslySetInnerHTML={{ __html: '.cursor__circle.fill{left:-50vw;right:-50vw}' }} />
          {/* side menu: eight items no longer fit above the footer (emails, socials) on laptop heights, so the footer
              sat over the last item (World) and took its clicks. Let clicks pass through the footer's empty space and
              size the items to the screen height. */}
          <style
            dangerouslySetInnerHTML={{
              __html:
                '.menu__footer{pointer-events:none}.menu__footer a{pointer-events:auto}' +
                // photos either side of the centred menu: only where the menu fills the screen with room to spare
                // (tablet and small laptop); they rise in one after another when the menu opens
                '.mp-menu-art{display:none}' +
                '@media (min-width:900px) and (max-width:1365px) and (min-height:560px){.mp-menu-art{display:block;position:absolute;inset:0;pointer-events:none;z-index:0}' +
                '.mp-menu-art img{position:absolute;display:block;object-fit:cover;border-radius:2px;opacity:0;transform:translateY(24px);transition:opacity .7s ease,transform 1s cubic-bezier(.16,1,.3,1)}' +
                '.mp-menu-art__a{left:5vw;top:17vh;width:clamp(7rem,11vw,9.5rem);aspect-ratio:4/5}' +
                '.mp-menu-art__b{left:9vw;bottom:22vh;width:clamp(8rem,13vw,11rem);aspect-ratio:4/3}' +
                '.mp-menu-art__c{right:6vw;top:21vh;width:clamp(8rem,13vw,11rem);aspect-ratio:4/3}' +
                '.mp-menu-art__d{right:10vw;bottom:20vh;width:clamp(7rem,11vw,9.5rem);aspect-ratio:4/5}' +
                '.has-open-mobile-menu .mp-menu-art img{opacity:1;transform:none}' +
                '.has-open-mobile-menu .mp-menu-art__a{transition-delay:.35s}.has-open-mobile-menu .mp-menu-art__c{transition-delay:.45s}' +
                '.has-open-mobile-menu .mp-menu-art__b{transition-delay:.55s}.has-open-mobile-menu .mp-menu-art__d{transition-delay:.65s}' +
                '.menu__nav{position:relative;z-index:1}}' +
                // current page: was a pale grey sans with a thick bar, hard to read and off from the rest. Now the same
                // serif in italic, full ink, with a small dot after it, and the same spacing as the other items.
                '.menu__nav-item.active{color:#212121!important;font-family:Cormorant Garamond,Georgia,Cambria,serif!important;font-style:italic;margin-bottom:.6rem!important}' +
                '@media (min-width:1366px){.menu__nav-item.active{margin-bottom:0!important}}' +
                '.menu__nav-item.active .menu__underline{display:none!important}' +
                '.menu__nav-item.active .menu__nav-number{padding-top:.75rem!important;font-style:normal}' +
                '.menu__nav-item.active .menu__text:after{content:"";display:inline-block;width:.16em;height:.16em;border-radius:50%;background:currentColor;margin-left:.22em;vertical-align:.14em}' +
                '.menu__nav-item.active .menu__world svg{stroke:#212121}' +
                '@media (min-width:768px) and (max-height:900px){.menu__inner{padding-top:6.5rem;padding-bottom:7.5rem}.menu__nav-item,.menu__nav-item.active{font-size:3rem!important;line-height:3.3rem!important;margin-bottom:.35rem!important}.menu__nav-number,.menu__nav-item.active .menu__nav-number{padding-top:.55rem!important}}' +
                '@media (min-width:768px) and (max-height:740px){.menu__nav-item,.menu__nav-item.active{font-size:2.5rem!important;line-height:2.8rem!important;margin-bottom:.25rem!important}.menu__nav-number,.menu__nav-item.active .menu__nav-number{font-size:.85rem!important;padding-top:.45rem!important}}' +
                '@media (max-width:767px) and (max-height:760px){.menu__nav-item{font-size:2.2rem!important;line-height:2.5rem!important}}',
            }}
          />
          {/* project pages: the round right arrow at the foot that moves on to the next project (components/ProjectMain.tsx) */}
          <style
            dangerouslySetInnerHTML={{
              __html:
                '.mp-next-wrap{display:flex;justify-content:center;margin-top:2.4rem;position:relative;z-index:5}' +
                '.mp-next-arrow{position:relative;width:64px;height:64px;padding:0;border:1px solid currentColor;border-radius:50%;background:transparent;color:inherit;font:inherit;font-size:20px;line-height:1;cursor:pointer;overflow:hidden;pointer-events:auto;transition:background-color .45s cubic-bezier(.16,1,.3,1),transform .45s cubic-bezier(.16,1,.3,1)}' +
                '.mp-next-arrow span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transition:transform .5s cubic-bezier(.16,1,.3,1),opacity .35s ease}' +
                '.mp-next-arrow svg{width:16px;height:16px;fill:currentColor}' +
                '.mp-next-arrow__b{transform:translate(-120%,-120%);opacity:0}' +
                '.mp-next-arrow:hover{background-color:currentColor;transform:scale(1.06)}' +
                '.mp-next-arrow:hover .mp-next-arrow__a{transform:translate(120%,120%);opacity:0}' +
                '.mp-next-arrow:hover .mp-next-arrow__b{transform:none;opacity:1;filter:invert(1)}' +
                '.mp-next-arrow:focus-visible{outline:1px solid currentColor;outline-offset:4px}',
            }}
          />
          {/* Welcome (the home scene in welcome mode): no navigation, no footer buttons, only the wordmark, the words and Enter */}
          <style
            dangerouslySetInnerHTML={{
              __html:
                '.mp-welcome .js-navigation,.mp-welcome .js-menu,.mp-welcome .js-footer-cta,.mp-welcome .js-world-btn,.mp-welcome .js-global-mute-btn{opacity:0!important;visibility:hidden!important;pointer-events:none!important}' +
                // walking between the Welcome room and home (welcome-scene.js): the navigation fades with the walk
                '.mp-welcome-room .js-navigation,.mp-welcome-room .js-footer-cta,.mp-welcome-room .js-world-btn,.mp-welcome-room .js-global-mute-btn{transition:opacity .9s ease,visibility .9s}' +
                '.mp-welcome .header__logo{pointer-events:none}' +
                '.mp-welcome-going .js-view-projects-btn{pointer-events:none}' +
                // Contact: the large email fits a phone screen on one line instead of being cut at the edge
                '@media (max-width:599px){.mp-email{font-size:min(28px,5vw)!important;white-space:nowrap}.js-content-toggle-section[data-content=new-business]{left:0!important;right:0!important;width:max-content!important;max-width:100%!important;margin:0 auto!important}}',
            }}
          />
          {/* header wordmark (components/Shell.tsx): sized by its height, the width follows the artwork */}
          <style dangerouslySetInnerHTML={{ __html: '.header__logo svg.mp-logo{height:1.6rem;width:auto;aspect-ratio:1320/170}@media (min-width:768px){.header__logo svg.mp-logo{height:1.8rem}}' }} />
          {/* contact toggle (New Business / General): the engine only slides the letters of the other section away and
              some stayed on screen over the active one. Fade the inactive section out (the engine marks it z-index -1),
              keep General hidden until it is chosen, and let the long projects@ address run past the column. */}
          <style
            dangerouslySetInnerHTML={{
              __html:
                '.js-content-toggle-section{transition:opacity .45s ease,visibility .45s}' +
                '.js-content-toggle-section[style*="z-index: -1"],.js-content-toggle-section[data-content="general"]:not([style*="z-index: 10"]){opacity:0;visibility:hidden;pointer-events:none}' +
                '.js-content-toggle-section[data-content="new-business"]{width:max-content!important;max-width:calc(100vw - 2rem)}',
            }}
          />
        </Head>
        <body itemScope itemType="http://schema.org/WebPage" className={bodyClass}>
          {/* The old Welcome gate (welcome-gate.js) is unmounted, and with it its copy of gsap (gsap.min.js): a second, global
              gsap made the site's ScrollTrigger attach to it, so every scroll animation on the project pages failed and their
              paragraphs stayed hidden under cream boxes. To bring the gate back, restore both lines:
              <script src="/assets/scripts/gsap.min.js" /> and <script src="/assets/scripts/welcome-gate.js" /> */}
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
