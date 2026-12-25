/*
 * homev7: leaving for another page, the site's title curtain (as on homev4 and every inner page, see
 * public/assets/scripts/curtain.js): a dark panel rises over the page, the page's name rises into view letter by
 * letter, and the next page opens under the panel, which then lifts away there. The name is set in homev7's own sans
 * (light) instead of the serif: the next page is told so ({font:'sans'}) and keeps that face as the panel lifts.
 */
(function () {
  var TC_KEY = 'mp-tc', KEY = 'mp-curtain';
  var EXPO_IO = 'cubic-bezier(0.87,0,0.13,1)', LET = 'cubic-bezier(0.165,0.84,0.44,1)';
  var EMBED = false;
  try { EMBED = window.top !== window && /[?&]embed=1\b/.test(location.search) && parent.location.origin === location.origin; } catch (e) {}
  // the pages of the 3D site (as isEnginePath in components/engine/EnginePageMount.tsx; a client's own page is not one)
  var ENGINE = /^\/((about|clients|design-your-space|contact|world|step-inside)\/|(projects|process)\/.*)$/;
  var TITLES = { '/': 'Home', '/about/': 'About', '/projects/': 'Projects', '/contact/': 'Contact', '/process/': 'Process',
    '/clients/': 'Our Clients', '/design-your-space/': 'Design Your Space', '/symphony-of-spaces/': 'Symphony of Spaces', '/world/': 'World', '/360/': '360 View', '/step-inside/': 'Step Inside' };
  // this page opens on its own loader: a curtain the last page left for the next one is not for here, so it is cleared
  // (otherwise the next inner page within half a minute would open under a stale one)
  try { sessionStorage.removeItem(TC_KEY); sessionStorage.removeItem(KEY); } catch (e) {}
  // the visitor is in the site once this page is up: the 3D pages (Contact, Projects and the rest) then open without
  // their own Enter screen, which would otherwise wait unseen under the curtain ('2' when entered without sound)
  function entered() { try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', sessionStorage.getItem('mp-audio-off') ? '2' : '1'); } catch (e) {} }
  entered();
  addEventListener('mp:enter-quiet', function () { try { sessionStorage.setItem('mp-entered', '2'); } catch (e) {} });
  var css = document.createElement('style');
  css.textContent =
    '#mp-tc{position:fixed;inset:0;z-index:2147483003;pointer-events:auto;display:flex;align-items:center;justify-content:center;overflow:hidden}' +
    '#mp-tc .tc-m{position:absolute;top:-40px;bottom:-40px;left:0;right:0;background:#efded9;transform:translateY(calc(100% + 40px));will-change:transform}' +
    '#mp-tc .tc-t{position:relative;color:#212121;font:300 clamp(36px,5.5vw,88px)/1 "Hanken Grotesk",system-ui,sans-serif;letter-spacing:-.03em}' +
    '#mp-tc .tc-i{display:block;white-space:nowrap;text-align:center}' +
    '#mp-tc .tc-w{display:inline-block;overflow:hidden;vertical-align:bottom;padding:0 .02em .1em}' +
    '#mp-tc .tc-l{display:inline-block;transform:translateY(115%);will-change:transform}';
  document.head.appendChild(css);

  function anim(node, from, to, dur, delay, ease) {
    return node.animate([{ transform: from }, { transform: to }], { duration: dur, delay: delay || 0, easing: ease, fill: 'both' });
  }
  function cover(title, done) {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var el = document.createElement('div');
    el.id = 'mp-tc';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="tc-m"></div><div class="tc-t"><span class="tc-i"></span></div>';
    var inner = el.querySelector('.tc-i'), spans = [];
    title.split(' ').forEach(function (word, w, words) {
      var wrap = document.createElement('span');
      wrap.className = 'tc-w';
      Array.from(word).forEach(function (ch) {
        var sp = document.createElement('span');
        sp.className = 'tc-l';
        sp.textContent = ch;
        wrap.appendChild(sp);
        spans.push(sp);
      });
      inner.appendChild(wrap);
      if (w < words.length - 1) inner.appendChild(document.createTextNode(' '));
    });
    document.documentElement.appendChild(el);
    var w = inner.offsetWidth, max = 0.9 * innerWidth;
    if (w > max) el.querySelector('.tc-t').style.transform = 'scale(' + max / w + ')';
    var D = reduce ? 0 : 650, AT = reduce ? 0 : 150, GAP = reduce ? 0 : 25, RISE = reduce ? 0 : 650;
    anim(el.querySelector('.tc-m'), 'translateY(calc(100% + 40px))', 'translateY(0)', D, 0, EXPO_IO);
    spans.forEach(function (sp, i) { anim(sp, 'translateY(115%)', 'translateY(0)', RISE, AT + i * GAP, LET); });
    setTimeout(done, reduce ? 0 : D + 20);
  }

  var leaving = false;
  document.addEventListener('click', function (e) {
    if (leaving) { e.preventDefault(); return; }
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin || /^\/(homev7|v7)\b/.test(url.pathname) || url.pathname === '/') return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    // In the home page's frame (pages/index.tsx): a page of the 3D site is opened in place by the page around the frame
    // (components/engine/EnginePageMount.tsx), with the 3D site's own move and no curtain; any other page (Symphony,
    // the 360 view, a client's page) loads in full behind this curtain, in the whole tab.
    if (EMBED) {
      if (ENGINE.test(url.pathname)) { parent.postMessage({ mp: 'go', href: url.href }, location.origin); return; }
    }
    leaving = true;
    var title = a.getAttribute('data-curtain-title') || TITLES[url.pathname] ||
      (a.getAttribute('aria-label') || a.textContent || '').split(',')[0].trim() || 'M Prime';
    cover(title, function () {
      try {
        sessionStorage.setItem(KEY, '#efded9');
        sessionStorage.setItem(TC_KEY, JSON.stringify({ title: title, mix: '', at: Date.now(), n: 60, font: 'sans' }));
      } catch (err) {}
      (EMBED ? top : window).location.href = url.href;
    });
  }, true);
  // coming back with the browser's Back button, the page is restored as it was left: take the panel away
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    leaving = false;
    var el = document.getElementById('mp-tc');
    if (el) el.remove();
  });
})();

/* Symphony of Spaces opens with a large script (2.3 MB): it is fetched as soon as a visitor shows they may go there
   (opens a menu, points at or touches a Symphony link), so the page starts at once when they do. Keep the names in step
   with public/symphony-of-spaces/index.html. */
(function () {
  var done = false, FILES = [['/symphony-of-spaces/static/js/app-d1ee9df8.js', 'script'], ['/symphony-of-spaces/static/css/app-860f2630.css', 'style']];
  function fetchAhead() {
    if (done || /^\/symphony-of-spaces\//.test(location.pathname)) return;
    var c = navigator.connection; if (c && c.saveData) return;
    done = true;
    FILES.forEach(function (f) { var l = document.createElement('link'); l.rel = 'prefetch'; l.href = f[0]; l.as = f[1]; l.crossOrigin = 'anonymous'; /* (both are fetched that way by the page) */ document.head.appendChild(l); });
  }
  function intent(e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('a[href^="/symphony-of-spaces"]') || t.closest('[aria-label="Open menu"],.hmm-btn,.js-menu-toggle,.menu-toggle')) fetchAhead();
  }
  ['pointerover', 'touchstart', 'focusin', 'pointerdown'].forEach(function (n) { document.addEventListener(n, intent, { passive: true, capture: true }); });
})();
