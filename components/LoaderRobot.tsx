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
    if (/^\/welcome\/?$/.test(window.location.pathname) || window.__mpReady) return;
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
