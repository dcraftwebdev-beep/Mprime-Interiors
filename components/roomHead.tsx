// The room pages (/homev4/, /step-inside/) on a full page load. Two things the 3D engine would otherwise only do some
// seconds in, once it has booted:
// - the room wait starts from the very first moment (the engine's room script, home-decor.js, lifts it once the room
//   is built; 45 s at most), so the old room underneath is never seen. Enter stays clickable all the while: a click
//   during the wait is kept, "Preparing your room" shows, and the visitor goes in the moment the room is ready;
// - the room's model and textures start downloading as the page opens (home-decor.js asks for them by fetch, the
//   textures then decoded off the main thread), so they are in the cache by the time the engine has booted.
const WAIT = "document.documentElement.classList.add('mp-room-wait');" +
  "setTimeout(function(){document.documentElement.classList.remove('mp-room-wait')},45000);";
const WAIT_CSS = 'html.mp-room-wait .js-loader{opacity:1!important;visibility:visible!important}' +
  'html.mp-room-lift .js-loader{transition:opacity .8s ease,visibility 0s linear .8s!important}' +
  'html.mp-room-queued .js-enter-btn,html.mp-room-queued .js-enter-no-audio-btn{opacity:.55;pointer-events:none}' +
  '.js-enter-btn,.js-enter-no-audio-btn{transition:opacity .5s ease}';

// next/head only takes its direct children, so this gives the elements, not a component
export function roomHead() {
  return [
    <script key="rw" dangerouslySetInnerHTML={{ __html: WAIT }} />,
    <style key="rwc" dangerouslySetInnerHTML={{ __html: WAIT_CSS }} />,
    <link key="rp-bin" rel="preload" as="fetch" crossOrigin="anonymous" href="/assets/models/home/riviera.v10.pack" />,
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
      <link key={'rp-t' + k} rel="preload" as="fetch" crossOrigin="anonymous" href={`/assets/images/home/riviera-tex${k}.webp?v=9`} />
    )),
  ];
}
