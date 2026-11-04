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
    return !/^\/(symphony-of-spaces|studio|signature|gravity)\//.test(path);
  }
  function colorFor(path) {
    if (path.indexOf('/symphony-of-spaces') === 0) return BG.symphony;
    if (path.indexOf('/signature') === 0) return '#12100e'; // its own dark LOADING screen
    if (isEnginePath(path)) return BG.engine;
    return BG.site;
  }

  // wordmark colour on the cover: light on the dark covers, dark on the pink one
  function inkFor(bg) {
    var n = parseInt(String(bg).replace('#', ''), 16);
    var l = ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
    return l > 140 ? '#2b2523' : '#efded9';
  }
  function cover(bg) {
    root.style.setProperty('--mp-curtain', bg);
    root.style.setProperty('--mp-ink', inkFor(bg));
  }

  var style = document.createElement('style');
  style.textContent =
    'html::after{content:"";position:fixed;left:0;top:0;right:0;bottom:0;background:var(--mp-curtain,' + BG.site + ');' +
    'opacity:0;pointer-events:none;z-index:2147483000;transition:opacity .5s cubic-bezier(.76,0,.24,1)}' +
    'html.mp-curtain::after{opacity:1;transition:none}' +
    'html.mp-leaving::after{opacity:1;pointer-events:auto;transition:opacity .35s cubic-bezier(.76,0,.24,1)}' +
    // a quiet wordmark on the cover, so a full page load reads as a designed pause, not a black screen
    'html::before{content:"M PRIME";position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483001;' +
    'font:400 12px/1 NeueMontreal,Helvetica,Arial,sans-serif;letter-spacing:.6em;padding-left:.6em;color:var(--mp-ink,#efded9);' +
    'opacity:0;pointer-events:none;transition:opacity .35s ease}' +
    'html.mp-curtain::before,html.mp-leaving::before{animation:mp-breathe 1.8s ease-in-out .2s infinite both}' +
    '@keyframes mp-breathe{0%,100%{opacity:.25}50%{opacity:.8}}' +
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
  // Leaving a standalone page (Symphony, Studio, Signature) for an engine page other than home goes through home
  // first, then the engine's own transition carries on to the page asked for, e.g. home to contact with its camera move.
  var then = null;
  try { then = sessionStorage.getItem('mp-then'); sessionStorage.removeItem('mp-then'); } catch (e) {}
  if (location.pathname !== '/') then = null;

  if (location.pathname === '/' && !then) {
    try { sessionStorage.removeItem('mp-entered'); } catch (e) {}
  } else if (then) {
    try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '2'); } catch (e) {}
  } else if (arriving && isEnginePath(location.pathname)) {
    try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '2'); } catch (e) {}
  }

  if (arriving) {
    cover(arriving);
    root.classList.add('mp-curtain');
  }

  // The engine can touch a WebGL mesh that a page change has just disposed ("reading 'material'"). Its own code carries on
  // fine, but the Next dev overlay turns the stray error into a full screen error page. Keep it in the console instead.
  window.addEventListener(
    'error',
    function (e) {
      if (/reading 'material'/.test(e.message || '') && /\/assets\/scripts\//.test(e.filename || '')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        console.warn('[engine] ignored:', e.message);
      }
    },
    true
  );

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
    var own = /^\/(symphony-of-spaces|studio|signature)\//.test(location.pathname);
    var engine = !!document.querySelector('[data-router-wrapper]');
    if (engine && then) {
      // hop through home: wait for the engine, show home for a beat, then run its transition to the page asked for
      var went = false;
      var go = function () {
        if (went) return;
        went = true;
        lift();
        // the engine's router does the move; only if it never starts is it a plain page load
        var tries = 0;
        (function hop() {
          var H = window.store && window.store.Highway;
          if (H && !H.running) return void H.redirect(location.origin + then);
          if (++tries > 60) return void location.replace(then);
          setTimeout(hop, 250);
        })();
      };
      if (window.__mpReady) return go();
      window.addEventListener('mp:ready', function () { setTimeout(go, 450); }, { once: true });
      setTimeout(go, 20000);
      return;
    }
    if (engine && location.pathname !== '/') {
      // arriving on an engine page from inside the site: keep the cover up until the engine's own loader has finished,
      // so neither the loader nor the half built first frames are seen, then fade straight to the page
      if (window.__mpReady) return lift();
      window.addEventListener('mp:ready', lift, { once: true });
      setTimeout(lift, 12000);
      return;
    }
    setTimeout(lift, own || engine ? 60 : 450);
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
      // only once the engine is running: before that nothing handles the click and the browser would do a bare reload
      var engine = !!document.querySelector('[data-router-wrapper]') && !!(window.store && window.store.Highway);
      if (engine && !a.hasAttribute('data-router-disabled')) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      leaving = true;
      var target = url.href;
      var here = !!document.querySelector('[data-router-wrapper]');
      if (!here && isEnginePath(url.pathname) && url.pathname !== '/') {
        try { sessionStorage.setItem('mp-then', url.pathname + url.search + url.hash); target = location.origin + '/'; } catch (err) {}
      }
      var color = colorFor(url.pathname);
      cover(color);
      root.classList.add('mp-leaving');
      try { sessionStorage.setItem(KEY, color); } catch (err) {}
      setTimeout(function () { location.href = target; }, 380);
    },
    true
  );
})();
