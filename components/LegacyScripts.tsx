import { useEffect } from 'react';

const SCRIPTS = [
  // (home-hero.js, the painting home, is unmounted: the home page is the Residence, public/welcome/)
  '/assets/scripts/manifest.js',
  '/assets/scripts/vendor.js',
  // keeps a Back/Forward or a link asked for during a page change, instead of losing it
  '/assets/scripts/nav-queue.js?v=1',
  '/assets/scripts/theme.js?v=20261215b',
  // the home room's tiled floor (instead of the water) and its flower pots
  '/assets/scripts/home-decor.js?v=84',
];

declare global {
  interface Window {
    __mprimeBooted?: boolean;
    __mpWelcome?: boolean;
  }
}

// The original engine (WebGL scenes, scroll, page transitions) mutates the DOM it finds on load.
// It must start only after React has finished hydrating, otherwise React would patch over its changes.
export default function LegacyScripts() {
  useEffect(() => {
    if (window.__mprimeBooted) return;
    window.__mprimeBooted = true;

    const load = (src: string) =>
      new Promise<void>((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.async = false;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.body.appendChild(s);
      });

    SCRIPTS.reduce((p, src) => p.then(() => load(src)), Promise.resolve()).then(() => {
      // theme.js waits for DOMContentLoaded, which has already fired by now.
      document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
    });
  }, []);

  return null;
}
