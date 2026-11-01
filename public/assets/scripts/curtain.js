/*
 * Page curtain: one soft cover that hides every full page load (and the engine's half built first frames).
 *
 * Leaving: a click on a link that will do a full page load fades a plain cover in, then navigates.
 * Arriving: the cover is already up before the first paint and fades out as soon as the new page's own
 * loader is on screen. The cover colour matches that loader, so there is no flash between the two:
 *   - 3D engine pages: the home loader (dark panel and cube, then the robot panel). Arriving from another page
 *     of the site counts as entered, so that loader runs without its Enter button and closes itself when loaded.
 *   - Symphony of Spaces: its own loader (wordmark and drawing line) on the same dark colour.
 *
 * Loaded as a blocking script at the top of <head> on every page (Next pages and the static Symphony page).
 */
(function () {
  var KEY = 'mp-curtain';
  var root = document.documentElement;
  var BG = { symphony: '#0a0901', engine: '#212121', site: '#efded9' };

  // pages built on the 3D engine (everything except the standalone Next pages and Symphony)
  function isEnginePath(path) {
    return path.indexOf('/symphony-of-spaces') !== 0 && path.indexOf('/studio') !== 0 && path.indexOf('/gravity') !== 0;
  }
  function colorFor(path) {
    if (path.indexOf('/symphony-of-spaces') === 0) return BG.symphony;
    if (isEnginePath(path)) return BG.engine;
    return BG.site;
  }

  var style = document.createElement('style');
  style.textContent =
    'html::after{content:"";position:fixed;left:0;top:0;right:0;bottom:0;background:var(--mp-curtain,' + BG.site + ');' +
    'opacity:0;pointer-events:none;z-index:2147483000;transition:opacity .5s cubic-bezier(.76,0,.24,1)}' +
    'html.mp-curtain::after{opacity:1;transition:none}' +
    'html.mp-leaving::after{opacity:1;pointer-events:auto;transition:opacity .35s cubic-bezier(.76,0,.24,1)}' +
    // engine pages never show the browser's white behind the scene
    'html:has([data-router-wrapper]){background-color:' + BG.site + '}';
  (document.head || root).appendChild(style);

  // ---- arriving ----
  var arriving = null;
  try { arriving = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {}

  // Coming from another page of this site onto an engine page: treat it as entered (sound stays off, a browser only
  // allows sound after a click on the page itself), so the engine's loader runs without its Enter button and
  // closes by itself once everything has loaded. A first visit from outside the site still gets the Enter button.
  // The home page always keeps its Enter button: a load of it starts the tab fresh.
  if (location.pathname === '/') {
    try { sessionStorage.removeItem('mp-entered'); } catch (e) {}
  } else if (arriving && isEnginePath(location.pathname)) {
    try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '2'); } catch (e) {}
  }

  if (arriving) {
    root.style.setProperty('--mp-curtain', arriving);
    root.classList.add('mp-curtain');
  }

  var lifted = false;
  function lift() {
    if (lifted) return;
    lifted = true;
    // two frames so the page underneath has painted its first state before the cover starts to fade
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.remove('mp-curtain'); });
    });
  }

  function whenReady() {
    // every page now has a loader of its own on the cover colour: hand over to it straight away
    var own = /^\/(symphony-of-spaces|studio)\//.test(location.pathname) || document.querySelector('[data-router-wrapper]');
    setTimeout(lift, own ? 60 : 450);
  }

  if (arriving) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', whenReady);
    else whenReady();
  }
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { root.classList.remove('mp-curtain', 'mp-leaving'); }
  });

  // ---- leaving ----
  var leaving = false;
  document.addEventListener(
    'click',
    function (e) {
      if (leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      // on the site engine pages, links without data-router-disabled are handled by the engine's own transitions
      var engine = !!document.querySelector('[data-router-wrapper]');
      if (engine && !a.hasAttribute('data-router-disabled')) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      leaving = true;
      var color = colorFor(url.pathname);
      root.style.setProperty('--mp-curtain', color);
      root.classList.add('mp-leaving');
      try { sessionStorage.setItem(KEY, color); } catch (err) {}
      setTimeout(function () { location.href = url.href; }, 380);
    },
    true
  );
})();
