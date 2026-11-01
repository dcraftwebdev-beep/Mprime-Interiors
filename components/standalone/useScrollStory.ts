import { useEffect, useRef } from 'react';

type Api = { gsap: any; ScrollTrigger: any; root: HTMLElement; reduce: boolean };
type Setup = (api: Api) => void | (() => void);

/**
 * Smooth scroll (Lenis) wired into GSAP ScrollTrigger for the standalone pages.
 * `setup` runs once on the client inside a gsap context, so everything it creates is cleaned up on unmount.
 */
export function useScrollStory(setup: Setup) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cleanup = () => {};
    let cancelled = false;

    (async () => {
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')]);
      if (cancelled || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let lenis: InstanceType<typeof Lenis> | null = null;
      let tick: ((t: number) => void) | null = null;
      if (!reduce) {
        lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        tick = (t) => lenis!.raf(t * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
      }

      let teardown: void | (() => void);
      const ctx = gsap.context(() => { teardown = setup({ gsap, ScrollTrigger, root: root.current!, reduce }); }, root.current);
      cleanup = () => {
        if (typeof teardown === 'function') teardown();
        ctx.revert();
        if (tick) gsap.ticker.remove(tick);
        lenis?.destroy();
      };
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return root;
}
