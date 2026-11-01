import { useEffect } from 'react';

const SCRIPTS = [
  '/assets/scripts/manifest.js',
  '/assets/scripts/vendor.js',
  '/assets/scripts/theme.js',
];

declare global {
  interface Window {
    __unseenBooted?: boolean;
  }
}

// The original engine (WebGL scenes, scroll, page transitions) mutates the DOM it finds on load.
// It must start only after React has finished hydrating, otherwise React would patch over its changes.
export default function LegacyScripts() {
  useEffect(() => {
    if (window.__unseenBooted) return;
    window.__unseenBooted = true;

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
