import type { AppProps } from 'next/app';
import { useEffect, useRef } from 'react';
import Router, { useRouter } from 'next/router';
import SiteMusic from '../components/standalone/SiteMusic';

// the 3D site's pages (theme.js and its router): Projects and each project, the process and each step, Contact,
// World and the room pages
const ENGINE_PATH = /^\/(projects|process)(\/[^/]+)?\/$|^\/(contact|world|step-inside|homev4)\/$/;

export default function App({ Component, pageProps }: AppProps) {
  // the body class is written by _document on a full load; when the router moves between the plain React pages
  // (Our Clients, Design your space) it is swapped here. Never on the first render: the 3D site adds its own classes.
  const bodyClass = (pageProps as { bodyClass?: string }).bodyClass ?? '';
  const prev = useRef(bodyClass);
  useEffect(() => {
    if (prev.current === bodyClass) return;
    const b = document.body.classList;
    if (prev.current) b.remove(...prev.current.split(' '));
    if (bodyClass) b.add(...bodyClass.split(' '));
    prev.current = bodyClass;
  }, [bodyClass]);
  // Back and Forward: one router per step, never two. Between two 3D pages the 3D site's own router swaps the page
  // (it listens to the same history). Across a 3D page and a plain React page, load the page whole. Left to itself,
  // Next would also render the page over the one the 3D router is swapping, and React then fails on DOM it no longer owns.
  useEffect(() => {
    Router.beforePopState(({ as }) => {
      let to = as;
      try { to = new URL(as, location.href).pathname; } catch (e) { /* keep as */ }
      const engineNow = !!document.querySelector('[data-router-wrapper]');
      const engineTo = ENGINE_PATH.test(to);
      if (engineNow && engineTo) return false;
      if (engineNow || engineTo) { location.reload(); return false; }
      return true;
    });
    return () => Router.beforePopState(() => true);
  }, []);
  // one music player for the whole site, bottom left, mounted here so it keeps playing as the router changes page.
  // The 3D pages play the same theme from their own engine, with their own button in that same corner; the 360 view
  // has its own sound.
  const { pathname } = useRouter();
  const ownSound = ENGINE_PATH.test(pathname.endsWith('/') ? pathname : pathname + '/') || pathname.startsWith('/360');
  return (
    <>
      <Component {...pageProps} />
      {!ownSound && <SiteMusic />}
    </>
  );
}
