/*
 * Faster page changes, on every page (pages/_document.tsx and public/welcome/index.html load this).
 *
 * 1. Pages the router (Highway, window.store.Highway) swaps in place: Projects, Process, Contact, World and the project
 *    pages. Highway fetches the next page only after the click and shows nothing meanwhile, so the screen stood empty
 *    for that fetch. Here the page is fetched before the click (when a pointer rests on its link, a finger touches it,
 *    or, for the main navigation, once the page is idle) and put in Highway's own cache, so the click swaps at once.
 *
 * 2. Pages the browser loads in full (Home with the 360 view, Our Clients, Symphony of Spaces, Studio and the rest,
 *    the links marked data-router-disabled): the browser is told to prerender them when a pointer rests on the link
 *    (Speculation Rules, "moderate"), so the click shows a page that is already loaded, without the browser's loading.
 *    Browsers without Speculation Rules get a plain prefetch of the page on hover instead.
 */
(function () {
  var engine = !!document.querySelector('[data-router-wrapper]');

  // ---------- 2. full page loads: prerender on hover ----------
  var where = engine
    ? { selector_matches: 'a[data-router-disabled]' }
    : { and: [{ href_matches: '/*' }, { not: { href_matches: '/api/*' } }, { not: { selector_matches: 'a[target], a[download]' } }] };
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    var rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({ prerender: [{ where: where, eagerness: 'moderate' }] });
    document.head.appendChild(rules);
  } else {
    var prefetched = {};
    var warm = function (a) {
      if (prefetched[a.href]) return; prefetched[a.href] = 1;
      var l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l);
    };
    document.addEventListener('pointerover', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && a.origin === location.origin && (!engine || a.hasAttribute('data-router-disabled')) && !a.target) warm(a);
    }, { passive: true });
  }

  if (!engine) return;

  // ---------- 1. router pages: fill Highway's cache before the click ----------
  var pending = {};
  function routed(a) {
    return a && a.href && a.origin === location.origin && !a.target && !a.hasAttribute('data-router-disabled') &&
      !a.hasAttribute('download') && a.getAttribute('href').charAt(0) !== '#' && a.pathname !== location.pathname;
  }
  function prefetch(a) {
    var H = window.store && window.store.Highway;
    if (!H || !H.cache || !H.Helpers) return;
    var href = H.Helpers.getLocation(a.href).href;
    if (H.cache.has(href) || pending[href]) return;
    pending[href] = fetch(href, { mode: 'same-origin', method: 'GET', headers: { 'X-Requested-With': 'Highway' }, credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.text() : null; })
      .then(function (text) { if (text && !H.cache.has(href)) H.cache.set(href, H.Helpers.getProperties(text)); })
      .catch(function () {})
      .then(function () { delete pending[href]; });
  }
  var onIntent = function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (routed(a)) prefetch(a);
  };
  document.addEventListener('pointerover', onIntent, { passive: true });
  document.addEventListener('touchstart', onIntent, { passive: true, capture: true });
  document.addEventListener('focusin', onIntent);

  // the main navigation's pages, once the page is idle (a few small HTML files)
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1500); };
  function warmNav() {
    if (!(window.store && window.store.Highway)) return setTimeout(warmNav, 1000);
    var c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
    var seen = {};
    Array.prototype.forEach.call(document.querySelectorAll('.js-navigation a[href], .js-menu a[href]'), function (a) {
      if (routed(a) && !seen[a.pathname]) { seen[a.pathname] = 1; prefetch(a); }
    });
  }
  addEventListener('load', function () { setTimeout(function () { idle(warmNav, { timeout: 4000 }); }, 2500); });
})();
