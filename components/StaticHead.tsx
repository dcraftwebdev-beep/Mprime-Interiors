// M Prime Interiors page markup.
// The site-wide styles. `late`: the page draws without waiting for them (the home page, which carries its own styles
// and is under its loader at first); only the few base rules it depends on (the root text size, box sizing) come inline
const SHEETS = ['/assets/css/style.css', '/assets/css/projects-tone.css', '/assets/css/responsive.css?v=1'];
const BASE = 'html{-webkit-text-size-adjust:100%;box-sizing:border-box;line-height:1.5;font-size:clamp(14px,1vw,38px)}*,:after,:before{box-sizing:inherit}body{margin:0}';
const SWAP = "document.querySelectorAll('link[data-mp-late]').forEach(function(l){var on=function(){l.media='all'};if(l.sheet)on();else l.addEventListener('load',on)})";

// `engine`: the page runs on the 3D site, so its scripts are fetched early; the standalone pages never load them
export default function StaticHead({ engine = true, late = false }: { engine?: boolean; late?: boolean }) {
  return (
    <>
      <meta charSet="UTF-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <link rel="preload" as="font" crossOrigin="" href="/assets/fonts/mprime/geist-latin-400-normal.woff2" />
      {engine ? (
        <>
          <link rel="preload" as="script" href="/assets/scripts/manifest.js" />
          <link rel="preload" as="script" href="/assets/scripts/vendor.js" />
          <link rel="preload" as="script" href="/assets/scripts/theme.js?v=20261203b" />
        </>
      ) : null}
      <link rel="preload" as="font" crossOrigin="" href="/assets/fonts/mprime/cormorant-unicase-latin-400-normal.woff2" />
      <link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/apple-touch-icon.png" />
      <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon/favicon-32x32.png" />
      <link rel="icon" type="image/png" sizes="16x16" href="/assets/favicon/favicon-16x16.png" />
      <link rel="mask-icon" href="/assets/favicon/safari-pinned-tab.svg" color="#5bbad5" />
      <meta name="msapplication-TileColor" content="#da532c" />
      <meta name="theme-color" content="#ffffff" />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:site_name" content="M Prime Interiors" />
      <meta property="og:image:type" content="image/jpeg" />
      <meta name="twitter:card" content="summary_large_image" />
      {late ? (
        <>
          <style dangerouslySetInnerHTML={{ __html: BASE }} />
          {SHEETS.map((h) => <link key={h} rel="stylesheet" href={h} media="print" data-mp-late="" />)}
          <script dangerouslySetInnerHTML={{ __html: SWAP }} />
          <noscript>{SHEETS.map((h) => <link key={h} rel="stylesheet" href={h} />)}</noscript>
        </>
      ) : (
        <>
          <link rel="stylesheet" id="mp-site-css" href="/assets/css/style.css" media="all" />
          {/* the earlier welcome scroll's tone on the projects page (public/welcome/) */}
          <link rel="stylesheet" href="/assets/css/projects-tone.css" media="all" />
          <link rel="stylesheet" href="/assets/css/responsive.css?v=1" media="all" />
        </>
      )}
    </>
  );
}
