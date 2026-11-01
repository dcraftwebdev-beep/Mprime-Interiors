// Fonts and resets for the standalone pages (they do not load the site's engine stylesheet).
export default function GlobalStyles({ bg }: { bg: string }) {
  return (
    <style jsx global>{`
      @font-face { font-family: 'Neue Montreal'; font-weight: 400; font-style: normal; font-display: swap; src: url(/assets/fonts/NeueMontreal-Regular.woff2) format('woff2'), url(/assets/fonts/NeueMontreal-Regular.woff) format('woff'); }
      @font-face { font-family: 'Saol Display'; font-weight: 400; font-style: normal; font-display: swap; src: url(/assets/fonts/SaolDisplay-Light.woff2) format('woff2'), url(/assets/fonts/SaolDisplay-Light.woff) format('woff'); }
      @font-face { font-family: 'Saol Display'; font-weight: 400; font-style: italic; font-display: swap; src: url(/assets/fonts/SaolDisplay-LightItalic.woff2) format('woff2'), url(/assets/fonts/SaolDisplay-LightItalic.woff) format('woff'); }
      html, body, body:not(.is-touch) { overflow: visible !important; overscroll-behavior-y: auto !important; }
      html, body { margin: 0; background: ${bg}; -webkit-font-smoothing: antialiased; }
      *, *::before, *::after { box-sizing: border-box; }
      h1, h2, h3, p, ul { margin: 0; }
    `}</style>
  );
}
