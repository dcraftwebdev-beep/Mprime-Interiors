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

/**
 * Replaces the engine's animated eyes on the loader. The original eyes SVG stays in the DOM
 * (the engine still animates it) but is hidden, so nothing in the engine breaks.
 */
export default function LoaderRobot() {
  return (
    <>
      <style>{CSS}</style>
      <div className="loader-robot">
        <RobotHead state="idle" shape="rectangle" size={190} color="#d8342a" trimColor="#93a6c8" screenColor="#ffffff" aria-label="M Prime robot" />
      </div>
    </>
  );
}
