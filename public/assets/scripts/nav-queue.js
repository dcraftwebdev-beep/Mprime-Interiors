/*
 * Page changes that the visitor asks for while another page change is still running are kept, not lost.
 * The engine's router (Highway) ignores a link click or a Back/Forward press while its transition plays, and on Back
 * it even pushes the old address back, so a quick Back left the visitor on the page they were leaving. Here:
 *   - Back/Forward during a transition: the browser's address is left as the visitor set it, and once the running
 *     transition ends the router goes there.
 *   - A link (or a 3D button) during a transition: the last one asked for is opened once the transition ends.
 * Loaded before theme.js, so its Back/Forward listener runs before the router's own.
 */
(function () {
  if (window.__mpNavQueue) return;
  window.__mpNavQueue = true;
  var pending = null; // { pop: true } or { href: '...' }; the latest wish wins
  function router() { var S = window.store; return S && S.Highway; }
  function busy(H) { return !!(H && (H.running || H.popping)); }

  window.addEventListener('popstate', function (e) {
    var H = router();
    if (!busy(H)) return;
    e.stopImmediatePropagation();   // the router would undo the visitor's Back here
    pending = { pop: true };
  }, true);

  function flush() {
    var H = router();
    if (!pending || busy(H)) return;
    var p = pending; pending = null;
    if (p.pop) {
      if (window.location.href !== H.location.href) H.popState();
    } else if (p.href && new URL(p.href, location.href).href !== H.location.href) {
      H.redirect(p.href);
    }
  }

  (function hook() {
    var H = router();
    if (!H || !H.on) return void setTimeout(hook, 200);
    var redirect = H.redirect;
    H.redirect = function (href) {
      // a Back pressed during the change wins: a stray click after it (on the cards, say) never replaces it
      if (busy(this)) { if (!(pending && pending.pop)) pending = { href: String(href) }; return false; }
      return redirect.apply(this, arguments);
    };
    H.on('NAVIGATE_END', function () { setTimeout(flush, 0); });
  })();
})();
