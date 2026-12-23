import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// robot-heads (MIT, github.com/fayazara/robot-heads): a canvas robot whose head and eyes follow the pointer.
// Canvas only exists in the browser, so it is not server rendered.
const RobotHead = dynamic(() => import('robot-heads').then((m) => m.RobotHead), { ssr: false });

// The container sits 9.5rem (10.5rem from md up) above the title and has no height of its own,
// so the robot is anchored by its bottom edge to the title, with a small gap.
const CSS = `
.loader__eyes, .loader__eyes * { visibility: hidden !important; }
.loader-robot { position: absolute; left: 50%; top: 9.5rem; display: flex; justify-content: center; width: 100%; transform: translate(-50%, calc(-100% - 1.25rem)); }
@media (min-width: 768px) { .loader-robot { top: 10.5rem; } }
.loader .loader__welcome { display: block; margin-bottom: .7rem; text-transform: none; color: #6b6b6b; font-size: 1rem; line-height: 1; letter-spacing: -.01em; }
.loader .loader__title { text-transform: none; color: #212121; font-size: 2.5rem; line-height: 1; letter-spacing: -.05em; }
.loader > .loader__inner .loader__title { color: #5a5a5a; } /* the dark first screen is #212121 too: the name needs its own tone there */
@media (min-width: 768px) { .loader .loader__welcome { font-size: 1.15rem; } .loader .loader__title { font-size: 3.5rem; } }
.loader .loader__tagline { max-width: 38rem; margin-left: auto; margin-right: auto; margin-bottom: 1.25rem; padding: 0 1.5rem; font-size: 1.05rem; line-height: 1.45; }
@media (min-width: 768px) { .loader .loader__tagline { font-size: 1.2rem; max-width: 44rem; } }
.loader__wait { position: absolute; left: 50%; bottom: -5rem; transform: translateX(-50%); white-space: nowrap; font-size: .8rem; letter-spacing: -.01em; color: #6b6b6b; opacity: 0; transition: opacity .5s ease; pointer-events: none; }
html.mp-room-wait .loader__wait { opacity: 1; animation: loader-wait 1.6s ease-in-out infinite; }
@keyframes loader-wait { 50% { opacity: .45; } }
`;

declare global {
  interface Window {
    __mpReady?: number;
  }
}

/**
 * Replaces the engine's animated eyes on the loader. The original eyes SVG stays in the DOM
 * (the engine still animates it) but is hidden, so nothing in the engine breaks.
 *
 * The robot redraws its canvas every frame, so it only exists while the loader can be seen: never on the Welcome
 * page (the Welcome gate covers the loader there), and it is removed once the loader has closed.
 */
export default function LoaderRobot() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // no robot on the Welcome page, and none on /homev4/ (its loader is the plain engine loader, as on Unseen Studio's site)
    if (/^\/(welcome|homev4)\/?$/.test(window.location.pathname) || window.__mpReady) return;
    // already entered (any visit after the first, or arriving from another page): the loader has no Enter screen
    // and closes by itself, mostly behind the page change curtain, so the robot would only cost frames while loading
    try { if (sessionStorage.getItem('mp-entered')) return; } catch { /* storage blocked: show it */ }
    setShow(true);
    let timer = 0;
    // the loader fades out after the scene is ready; let it finish, then stop drawing
    const done = () => { timer = window.setTimeout(() => setShow(false), 2000); };
    window.addEventListener('mp:ready', done, { once: true });
    return () => {
      window.removeEventListener('mp:ready', done);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <style>{CSS}</style>
      <div className="loader-robot">
        {show && <RobotHead state="idle" shape="rectangle" size={190} color="#d8342a" trimColor="#93a6c8" screenColor="#ffffff" aria-label="M Prime robot" />}
      </div>
    </>
  );
}
