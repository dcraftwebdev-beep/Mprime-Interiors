/*
 * The project pages' paragraph reveal, done on the text itself.
 *
 * The 3D site revealed each paragraph by lifting a cover painted in the page colour, but on screen its grain made
 * that cover a visible box behind the text (scripts/patch-engine.mjs now hides it). Here the same moment happens
 * with nothing behind the words: as a paragraph scrolls into view it is uncovered by a soft diagonal wipe from its
 * top left corner, coming out of a light blur, once. Pages the 3D site swaps in are picked up as they arrive.
 * Loaded on every page by curtain.js.
 */
(function () {
  if (window.__mpTextReveal) return;
  window.__mpTextReveal = true;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  var SEL = '[dom2webgl="c:TextReveal"]';
  var css =
    '.mp-tr{-webkit-mask-image:linear-gradient(125deg,#000 0%,#000 42%,rgba(0,0,0,0) 58%,rgba(0,0,0,0) 100%);mask-image:linear-gradient(125deg,#000 0%,#000 42%,rgba(0,0,0,0) 58%,rgba(0,0,0,0) 100%);' +
    '-webkit-mask-size:320% 320%;mask-size:320% 320%;-webkit-mask-position:100% 100%;mask-position:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;filter:blur(6px);opacity:0}' +
    '.mp-tr.is-in{-webkit-mask-position:0% 0%;mask-position:0% 0%;filter:blur(0);opacity:1;' +
    'transition:-webkit-mask-position 1.1s cubic-bezier(.25,.8,.25,1),mask-position 1.1s cubic-bezier(.25,.8,.25,1),filter .9s ease,opacity .5s ease}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target; io.unobserve(el);
      requestAnimationFrame(function () { el.classList.add('is-in'); });
      // once uncovered, drop the mask so the text is plain again
      setTimeout(function () { el.classList.remove('mp-tr', 'is-in'); }, 1300);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });

  function scan() {
    var els = document.querySelectorAll(SEL + ':not([data-mp-tr])');
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; el.setAttribute('data-mp-tr', '1');
      var r = el.getBoundingClientRect();
      if (r.bottom < 0) continue; // already scrolled past: leave it as it is
      el.classList.add('mp-tr'); io.observe(el);
    }
  }
  function start() {
    scan();
    new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true });
  }
  // Wait until React has hydrated the server HTML: marking elements before then makes React report a mismatch.
  function later() {
    var go = function () { setTimeout(start, 250); };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 }); else go();
  }
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
})();
