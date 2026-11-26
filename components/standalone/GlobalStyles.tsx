// Fonts and resets for the standalone pages (they do not load the site's engine stylesheet).
export default function GlobalStyles({ bg }: { bg: string }) {
  return (
    <style jsx global>{`
      @font-face { font-family: 'Hanken Grotesk'; font-weight: 400; font-style: normal; font-display: swap; src: url(/assets/fonts/mprime/geist-latin-400-normal.woff2) format('woff2'); }
      @font-face { font-family: 'Cormorant Garamond'; font-weight: 400; font-style: normal; font-display: swap; src: url(/assets/fonts/mprime/cormorant-unicase-latin-400-normal.woff2) format('woff2'); }
      @font-face { font-family: 'Cormorant Garamond'; font-weight: 400; font-style: italic; font-display: swap; src: url(/assets/fonts/mprime/cormorant-unicase-latin-400-normal.woff2) format('woff2'); }
      html, body, body:not(.is-touch) { overflow: visible !important; overscroll-behavior-y: auto !important; }
      html, body { margin: 0; background: ${bg}; -webkit-font-smoothing: antialiased; }
      *, *::before, *::after { box-sizing: border-box; }
      h1, h2, h3, p, ul { margin: 0; }
    `}</style>
  );
}
