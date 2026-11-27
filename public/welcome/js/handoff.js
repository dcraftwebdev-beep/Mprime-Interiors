/*
 * Leaving the Residence for the website without a wait.
 *
 * The Residence is its own page, so going to the projects (or contact, or home) is a real page change. To make it feel
 * like none:
 *   - the projects page is built in the background once the Residence has settled (Speculation Rules prerender, where
 *     the browser has it: Chrome and Edge), so "View our projects" swaps straight into a page that is already there;
 *     contact and home are prepared the moment a pointer rests on their links;
 *   - where a page could not be prepared, it opens behind a quiet cover in the Residence's own paper colour, with no
 *     loader and no wordmark, which lifts once the page is ready (public/assets/scripts/curtain.js);
 *   - the two pages cross-fade (cross-document view transitions, where supported).
 */
const PROJECTS = '/projects/';
const PAPER = '#efe7dc';

// the cross-fade between the two pages
const css = document.createElement('style');
css.textContent = '@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.6s;animation-timing-function:cubic-bezier(.22,1,.36,1)}';
document.head.append(css);

const canSpeculate = HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules');
function rules(obj) {
  if (!canSpeculate) return;
  const s = document.createElement('script');
  s.type = 'speculationrules';
  s.textContent = JSON.stringify(obj);
  document.head.append(s);
}

// every other page of the site: prepared when a pointer rests on its link (cheap, and only when it is likely to be used)
rules({ prerender: [{ source: 'list', urls: ['/contact/', '/process/', '/clients/', '/world/', '/symphony-of-spaces/'], eagerness: 'moderate' }] });
rules({ prefetch: [{ source: 'document', eagerness: 'moderate', where: { href_matches: '/*' } }] });   // and any other link: fetched on hover

// projects: prepared in the background once the Residence has its first room (so the two do not compete at the start)
let preparedProjects = false;
function prepareProjects() {
  if (preparedProjects) return;
  preparedProjects = true;
  rules({ prerender: [{ source: 'list', urls: [PROJECTS], eagerness: 'immediate' }] });
}
(function waitForRoom(tries = 0) {
  const r = window.__residence;
  if (r && r.ready) { const go = () => setTimeout(prepareProjects, 1500); ('requestIdleCallback' in window) ? requestIdleCallback(go, { timeout: 4000 }) : go(); return; }
  if (tries < 200) setTimeout(() => waitForRoom(tries + 1), 150); else prepareProjects();
})();
// Warm the cache for the website's 3D engine while the visitor is in the Residence. Phones often skip the prerender
// above (memory, data saver), so without this every file of the projects page downloads after the tap and the loader
// waits. These are the files the projects page asks for (their exact addresses, query included, so the cache matches;
// keep theme.js's ?v in step with components/LegacyScripts.tsx). Fetched one at a time, at low priority, after the
// first room is ready; skipped on data saver and slow connections.
const ENGINE_FILES = [
  '/assets/scripts/manifest.js', '/assets/scripts/vendor.js', '/assets/scripts/theme.js?v=20261127c', '/assets/scripts/home-decor.js?v=2',
  '/assets/css/style.css', '/assets/css/projects-tone.css', '/assets/css/responsive.css?v=1',
  '/assets/basis/basis_transcoder.js', '/assets/basis/basis_transcoder.wasm', '/assets/draco/draco_wasm_wrapper.js', '/assets/draco/draco_decoder.wasm',
  '/assets/images/matcap-white.png?v=1792679771793', '/assets/images/project-menu/arch.ktx2?v=1792679771793',
  '/assets/models/home/chair.glb', '/assets/images/home/chair.ktx2?v=1792679771793', '/assets/models/home/pillows.glb', '/assets/images/home/pillows.ktx2?v=1792679771793',
  '/assets/images/home/ao.ktx2?v=1792679771793', '/assets/images/home/rocks.ktx2?v=1792679771793', '/assets/images/home/table.ktx2?v=1792679771793',
  '/assets/images/home/pearl-matcap.ktx2?v=1792679771793', '/assets/images/home/particles.ktx2?v=1792679771793', '/assets/images/home/skymap-tile.ktx2?v=1792679771793',
  '/assets/models/home/room-1.glb', '/assets/models/home/room-2.glb', '/assets/models/home/table-3.glb', '/assets/models/home/rocks.glb', '/assets/models/home/land-group.glb', '/assets/models/home/grass-simple.glb', '/assets/models/home/objectsData.glb',
  '/assets/images/project-menu/butterfly-atlas-diffuse-1.png?v=1792679771793', '/assets/images/project-menu/butterfly-atlas-normal-1.png?v=1792679771793',
  '/assets/images/project-model-matcap.png?v=1792679771793', '/assets/images/project-model-matcap-dark.png?v=1792679771793', '/assets/images/iri-32.png?v=1792679771793',
  '/assets/models/project-menu/floor-dc.glb?v=1792679771793', '/assets/models/project-menu/butterfly.glb?v=1792679771793', '/assets/images/project-menu/sand-rotate.jpg?v=1792679771793',
  '/dummy/card-1.jpg', '/dummy/card-2.jpg', '/dummy/card-3.jpg', '/dummy/card-4.jpg', '/dummy/card-5.jpg', '/dummy/card-6.jpg', '/dummy/card-7.jpg', '/dummy/card-8.jpg',
  '/assets/audio/audio.webm?v=1792679771793',
];
let warmed = false;
function warmEngine() {
  if (warmed) return;
  warmed = true;
  const c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
  const list = ENGINE_FILES.slice();
  const next = () => {
    const u = list.shift();
    if (!u) return;
    fetch(u, { priority: 'low', credentials: 'same-origin' }).then((r) => r.blob()).catch(() => {}).then(() => setTimeout(next, 30));
  };
  next(); next();   // two at a time
}
(function waitToWarm(tries = 0) {
  const r = window.__residence;
  if (r && r.ready) { setTimeout(warmEngine, 2500); return; }
  if (tries < 200) setTimeout(() => waitToWarm(tries + 1), 200); else warmEngine();
})();
// a finger on a link into the website: start at once
document.addEventListener('touchstart', (e) => { const a = e.target.closest && e.target.closest('a[href^="/"]'); if (a) { prepareProjects(); warmEngine(); } }, { passive: true });

// and at once if a pointer heads for a projects link before that
document.addEventListener('pointerover', (e) => { const a = e.target.closest && e.target.closest('a[href="/projects/"]'); if (a) prepareProjects(); }, { passive: true });

// a click on any link into the website: the quiet cover, then go
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.target === '_blank') return;
  let url;
  try { url = new URL(a.href, location.href); } catch (err) { return; }
  if (url.origin !== location.origin || url.pathname.indexOf('/welcome') === 0) return;
  try {
    sessionStorage.setItem('mp-curtain', PAPER);                    // the arriving page starts behind this colour
    sessionStorage.setItem('mp-from-welcome', String(Date.now()));   // quietly: no loader, no wordmark (curtain.js)
    if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '1');
  } catch (err) {}
}, true);
