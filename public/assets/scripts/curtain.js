/*
 * Page curtain: one soft cover that hides every full page load (and the engine's half built first frames).
 *
 * Leaving: a click on a link that will do a full page load fades a plain cover in, then navigates.
 * Arriving: the cover is already up before the first paint and fades out once the new page is ready.
 * The cover colour is the colour of the page being opened, so there is no flash between the two.
 *
 * Loaded as a blocking script at the top of <head> on every page (Next pages and the static Symphony page).
 */
(function () {
  var KEY = 'mp-curtain';
  var root = document.documentElement;
  var BG = { symphony: '#0a0901', work: '#e9e9e9', site: '#efded9' };

  function colorFor(path) {
    if (path.indexOf('/symphony-of-spaces') === 0) return BG.symphony;
    if (path.indexOf('/work') === 0) return BG.work;
    return BG.site;
  }

  var style = document.createElement('style');
  style.textContent =
    'html::after{content:"";position:fixed;left:0;top:0;right:0;bottom:0;background:var(--mp-curtain,' + BG.site + ');' +
    'opacity:0;pointer-events:none;z-index:2147483000;transition:opacity .5s cubic-bezier(.76,0,.24,1)}' +
    'html.mp-curtain::after{opacity:1;transition:none}' +
    'html.mp-leaving::after{opacity:1;pointer-events:auto;transition:opacity .35s cubic-bezier(.76,0,.24,1)}';
  (document.head || root).appendChild(style);

  // ---- arriving ----
  var arriving = null;
  try { arriving = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {}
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
    var path = location.pathname;
    var timeout = setTimeout(lift, 9000);
    function done() { clearTimeout(timeout); lift(); }
    if (document.querySelector('[data-router-wrapper]')) {
      // site engine pages: the engine says when its loader is gone
      if (window.__mpReady) return done();
      window.addEventListener('mp:ready', function () { setTimeout(done, 150); }, { once: true });
    } else if (path.indexOf('/symphony-of-spaces') === 0) {
      // the experience fades its own cover out when everything is loaded
      var iv = setInterval(function () {
        var l = document.querySelector('.js-loader');
        var cs = l && getComputedStyle(l);
        if (!l || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05 || cs.display === 'none') {
          clearInterval(iv);
          done();
        }
      }, 120);
    } else {
      setTimeout(done, 450);
    }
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
