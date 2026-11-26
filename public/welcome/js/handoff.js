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
