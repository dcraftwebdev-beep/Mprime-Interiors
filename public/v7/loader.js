/*
 * homev7: homev4's opening loader (public/assets/scripts/v4-loader.js), kept the same: the pink screen, the name written
 * letter by letter, the photo flip-book, the line and the count. Here it waits for homev7's first picture
 * (window.__v7Ready, set by index.html) instead of the room, and tells the page when it has gone (mp:reveal).
 */
(function () {
  if (window.__mpV4Loader) return;
  // framed: only as the home page's own frame (pages/index.tsx, ?embed=1), where this is the loader seen
  try { if (window.top !== window && !/[?&]embed=1\b/.test(location.search)) return; } catch (e) { return; }
  window.__mpV4Loader = true;
  var root = document.documentElement;
  var PICS = [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '/assets/images/loader/l' + n + '.webp'; });
  var EXPO = 'cubic-bezier(.16,1,.3,1)';
  var GLIDE = 'cubic-bezier(.76,0,.24,1)';
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var INK = '#212121', SOFT = '#5a5a5a';
  var SANS = '"Hanken Grotesk",Geist,system-ui,sans-serif';
  var SERIF = '"Cormorant Garamond",Georgia,serif';
  var NAME = 'M PRIME'; // set as the logo: M PRIME in the logo serif, INTERIORS tracked under it
  // the intro's timings (seconds from the loader opening)
  var T_NAME = 0.6, STAGGER = 0.08, T_MOVE = T_NAME + NAME.length * STAGGER + 1.5, MOVE = 1.35;
  var T_FRAME = T_MOVE + MOVE * 0.72, T_PARA = T_MOVE + MOVE * 0.9, T_COUNT = T_MOVE + MOVE + 0.15;
  if (reduced) { T_NAME = 0; STAGGER = 0; T_MOVE = 0.2; MOVE = 0.01; T_FRAME = 0.2; T_PARA = 0.2; T_COUNT = 0.3; }
  // Coming back (browser Back or Forward, a reload, or a second visit in this tab): the welcome has been seen, so
  // only the quiet pink screen with the photo frame shows while the room is rebuilt, and it opens the moment it is ready.
  var nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null, seen = false;
  // (the old 'mp-v4-seen' flag is no longer read)
  var quick = !!(nav && nav.type === 'back_forward');
  // the home page's frame made on the way back from another page of the site (components/engine/EnginePageMount.tsx, ?back=1)
  if (/[?&]back=1\b/.test(location.search)) quick = true;
  // back home from another page of the site: the welcome has been seen, so only the short version (as on Back)
  try { if (document.referrer && new URL(document.referrer).origin === location.origin && !/^\/(homev7|v7)?\/?$/.test(new URL(document.referrer).pathname)) quick = true; } catch (e) {} // only Back/Forward skips the welcome; first visits and reloads play it in full

  // While the loader is up, no scroll, swipe or scroll key reaches the room behind it: a scroll there used to be
  // remembered as "go to the next room", so the visitor landed in the suite instead of the living room.
  // Registered before the room's own listeners, so this one runs first and stops them.
  var KEYS = { ArrowDown: 1, ArrowUp: 1, PageDown: 1, PageUp: 1, Home: 1, End: 1, ' ': 1, Spacebar: 1 };
  function hold(e) {
    if (e.type === 'keydown' && !KEYS[e.key]) return;
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  }
  ['wheel', 'touchmove', 'keydown'].forEach(function (t) { window.addEventListener(t, hold, { capture: true, passive: false }); });
  function release() {
    ['wheel', 'touchmove', 'keydown'].forEach(function (t) { window.removeEventListener(t, hold, { capture: true, passive: false }); });
  }
  if (quick) { T_NAME = 0; STAGGER = 0; T_MOVE = 0; MOVE = 0.01; T_FRAME = 0; T_PARA = 1e9; T_COUNT = 0; }

  var css = document.createElement('style');
  css.textContent = [
    // the engine's own loader stays underneath, unseen
    'html.mpl-on .js-loader{opacity:0!important;pointer-events:none!important}',
    '.mpl{position:fixed;inset:0;z-index:2147483000;background:#efded9;color:' + INK + ';' +
      'font:400 11px/1 ' + SANS + ';letter-spacing:.02em;transition:opacity 1.7s cubic-bezier(.45,0,.25,1)}',
    '.mpl.is-out{opacity:0;pointer-events:none}',
    // three columns: the welcome on the left, the photo in the middle, the studio line on the right
    '.mpl__row{position:absolute;inset:0;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;column-gap:clamp(28px,4vw,72px);padding:0 6vw}',
    '.mpl__left{justify-self:end;text-align:right;transform-origin:100% 50%;will-change:transform}',
    '.mpl__welcome{display:block;font:500 clamp(11px,.85vw,13px)/1 ' + SANS + ';letter-spacing:.34em;text-transform:uppercase;margin-right:-.34em;color:#4a3f3c;margin-bottom:1.6em;' +
      'opacity:0;transform:translateY(14px);filter:blur(6px);transition:opacity 1.1s ' + EXPO + ',transform 1.1s ' + EXPO + ',filter 1.1s ' + EXPO + '}',
    '.mpl__name{display:block;font-weight:400}',
    '.mpl__m{display:block;font:400 clamp(44px,4.1vw,74px)/.9 ' + SERIF + ';letter-spacing:.14em;margin-right:-.14em;white-space:nowrap;color:#2a211f}',
    // INTERIORS: tracked sans under the name, its letters drawing together as it fades in
    '.mpl__i{display:block;margin-top:.95em;font:400 clamp(11px,.95vw,15px)/1 ' + SANS + ';text-transform:uppercase;letter-spacing:.95em;margin-right:-.6em;color:#4a3f3c;' +
      'opacity:0;transition:opacity 1.2s ease ' + (T_NAME + 0.35) + 's,letter-spacing 1.8s ' + EXPO + ' ' + (T_NAME + 0.35) + 's}',
    '.mpl.is-intro .mpl__i{opacity:1;letter-spacing:.6em}',
    '.mpl__name i{display:inline-block;font-style:normal;opacity:0;transform:translateY(.45em);filter:blur(8px);' +
      'transition:opacity 1s ' + EXPO + ',transform 1.1s ' + EXPO + ',filter 1s ' + EXPO + '}',
    '.mpl__name i.sp{width:.3em}',
    '.mpl.is-intro .mpl__welcome,.mpl.is-intro .mpl__name i{opacity:1;transform:none;filter:none}',
    '.mpl__frame{position:relative;width:clamp(170px,15.6vw,250px);aspect-ratio:4/5}',
    '.mpl__inner{position:absolute;inset:0;overflow:hidden;opacity:0;transform:scale(1.1);clip-path:inset(100% 0 0 0);' +
      'transition:clip-path 1.4s ' + EXPO + ',transform 1.4s ' + EXPO + ',opacity 1.4s ' + EXPO + '}',
    '.mpl.is-frame .mpl__inner{opacity:1;transform:none;clip-path:inset(0 0 0 0)}',
    // each photo fades softly into the next and settles from a slight zoom while it is shown
    '.mpl__inner img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.08);' +
      'transition:opacity 1.2s cubic-bezier(.45,0,.2,1),transform 3.2s cubic-bezier(.22,1,.36,1)}',
    '.mpl__inner img.is-on{opacity:1;transform:none}',
    '.mpl__para{justify-self:start;max-width:340px;margin:0;font-size:clamp(16px,1.25vw,20px);line-height:1.5;letter-spacing:-.005em;color:#3b3230;text-wrap:pretty;' +
      'opacity:0;transform:translateX(-14px);transition:opacity 1.1s ' + EXPO + ',transform 1.1s ' + EXPO + '}',
    '.mpl.is-para .mpl__para{opacity:1;transform:none}',
    // the count: large, in the paragraph's sans, quiet, in the corner; it only comes in once the intro is done
    '.mpl__num{position:absolute;right:4.5vw;bottom:5vh;font:400 clamp(84px,9.5vw,170px)/.8 ' + SANS + ';letter-spacing:-.06em;' +
      'font-variant-numeric:tabular-nums;color:' + INK + ';opacity:0;transform:translateY(24px);transition:opacity 1s ' + EXPO + ',transform 1.2s ' + EXPO + '}',
    '.mpl__num small{font-size:.2em;letter-spacing:0;margin-left:.2em;vertical-align:top;line-height:1.3;opacity:.7}',
    '.mpl.is-count .mpl__num{opacity:1;transform:none}',
    // leaving: the words go first, the photo carries on forward as everything dissolves into the room
    '.mpl.is-out .mpl__left,.mpl.is-out .mpl__para,.mpl.is-out .mpl__num{opacity:0;transition:opacity .6s ease}',
    '.mpl.is-out .mpl__inner{transform:scale(1.06);transition:transform 2s cubic-bezier(.45,0,.2,1)}',
    // phones: the same story in one column (welcome above, photo, line below), the count in the corner
    '@media (max-width:760px){' +
      '.mpl__row{grid-template-columns:1fr;grid-auto-rows:auto;align-content:center;row-gap:22px;padding:0 9vw}' +
      '.mpl__left{justify-self:center;text-align:center;transform-origin:50% 50%}' +
      '.mpl__m{font-size:clamp(36px,11vw,52px)}.mpl__i{font-size:11px}' +
      '.mpl__frame{justify-self:center;width:min(56vw,230px)}' +
      '.mpl__para{justify-self:center;text-align:center;max-width:310px;font-size:16px;transform:translateY(10px)}' +
      '.mpl__num{right:7vw;bottom:4vh;font-size:clamp(64px,20vw,96px)}}',
    reduced ? '.mpl *{transition-duration:.01s!important}' : '',
    // the Enter step: at 100 the count gives way to Enter (that click is what lets the browser play the music) and a quiet way in without sound
    '.mpl__go{position:absolute;left:0;right:0;bottom:7vh;display:flex;flex-direction:column;align-items:center;gap:16px;opacity:0;transform:translateY(16px);pointer-events:none;transition:opacity .9s ' + EXPO + ',transform 1s ' + EXPO + '}',
    '.mpl.is-gate .mpl__go{opacity:1;transform:none;pointer-events:auto}',
    '.mpl.is-gate .mpl__num{opacity:0;transform:translateY(-14px)}',
    '.mpl__enter{appearance:none;cursor:pointer;border:1px solid ' + INK + ';border-radius:999px;background:transparent;color:' + INK + ';padding:15px 44px;font:500 12px/1 ' + SANS + ';letter-spacing:.24em;text-transform:uppercase;transition:background .45s ease,color .45s ease}',
    '.mpl__enter:hover,.mpl__enter:focus-visible{background:' + INK + ';color:#efded9;outline:none}',
    '.mpl__quiet{appearance:none;cursor:pointer;border:0;background:none;padding:4px;color:' + SOFT + ';font:400 12px/1 ' + SANS + ';letter-spacing:.04em;text-decoration:underline;text-underline-offset:4px;text-decoration-color:rgba(90,90,90,.4)}',
    '.mpl__quiet:hover{color:' + INK + '}',
    '@media (max-width:760px){.mpl__go{bottom:6vh}.mpl.is-gate .mpl__num{opacity:0}}',
    '.mpl.is-out .mpl__go{opacity:0;transition:opacity .5s ease}',
    '.mpl.is-quick .mpl__left,.mpl.is-quick .mpl__para,.mpl.is-quick .mpl__num{visibility:hidden!important}',
  ].join('');

  var el = document.createElement('div');
  el.className = quick ? 'mpl is-quick' : 'mpl';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Welcome to M Prime Interiors');
  var letters = NAME.split('').map(function (c, i) {
    var d = (T_NAME + i * STAGGER).toFixed(3) + 's';
    return c === ' ' ? '<i class="sp"> </i>' : '<i style="transition-delay:' + d + ',' + d + ',' + d + '">' + c + '</i>';
  }).join('');
  el.innerHTML = '<div class="mpl__row">' +
    '<div class="mpl__left"><span class="mpl__welcome">Welcome to</span><span class="mpl__name" aria-hidden="true"><span class="mpl__m">' + letters + '</span><span class="mpl__i">Interiors</span></span></div>' +
    '<div class="mpl__frame"><div class="mpl__inner">' + PICS.map(function (s, i) {
      return '<img alt="" decoding="async" src="' + s + '"' + (i ? '' : ' class="is-on"') + '>';
    }).join('') + '</div></div>' +
    '<p class="mpl__para">An interior design studio creating calm, considered spaces and refined details that make every home feel quietly your own.</p>' +
    '</div><div class="mpl__num" aria-hidden="true"><span>0</span><small>%</small></div>' +
    '<div class="mpl__go"><button class="mpl__enter" type="button">Enter</button><button class="mpl__quiet" type="button">Enter without sound</button></div>';

  // on the html element itself, so it shows from the first paint (before the body is ready or shown)
  root.classList.add('mpl-on');
  (document.head || root).appendChild(css);
  root.appendChild(el);

  var left = el.querySelector('.mpl__left'), num = el.querySelector('.mpl__num span'), imgs = el.querySelectorAll('.mpl__inner img');
  var t0 = performance.now(), shown = 0, pic = 0, z = 2, ready = false, done = false, opened = false;
  imgs[0].style.zIndex = 1;

  // The welcome is laid out in its final place on the left; while the intro plays it is moved (by transform only) to
  // the middle of the screen and set larger, then glides back to its place.
  var moved = false;
  function centre() {
    left.style.transition = 'none';
    left.style.transform = 'none';
    var r = left.getBoundingClientRect(), wide = innerWidth > 760;
    var big = wide ? 1.7 : 1.2;
    // desktop scales about its right edge, so its middle drifts left by half the growth: add that back
    var dx = innerWidth / 2 - (r.left + r.width / 2) + (wide ? (r.width * (big - 1)) / 2 : 0);
    var dy = innerHeight / 2 - (r.top + r.height / 2);
    left.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + big + ')';
  }
  centre();
  addEventListener('resize', function () { if (!moved) centre(); });

  function open() {
    if (opened) return;
    opened = true;
    t0 = performance.now(); // the intro's clock starts when the type is ready
    el.classList.add('is-intro');
  }
  // start once the fonts are in (so the letters do not change shape mid-way), at the latest after 700 ms
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!opened) { centre(); setTimeout(open, 120); } });
  setTimeout(open, 700);

  function roomReady() { return !!window.__v7Ready; }
  // the engine's own asset progress (its pink panel is moved to translateY(100 - percent)%)
  function engineProgress() { return window.__v7Ready ? 100 : 0; }

  // The room is entered behind the loader as soon as it is ready (the engine's own entry, a quick camera pull back
  // and in, plays out unseen while the count glides through its last numbers). At 100 everything dissolves straight
  // into the settled room, and the lens glides out slowly.
  var entering = false, settled = false;
  function enter() { entering = true; settled = true; }

  var last = performance.now(), counting = false, frameOn = false, paraOn = false;
  (function tick(now) {
    if (done) return;
    var dt = Math.min(.1, (now - last) / 1000); last = now;
    var t = opened ? (now - t0) / 1000 : 0;
    // the intro's steps
    if (opened && !moved && t >= T_MOVE) {
      moved = true;
      left.style.transition = 'transform ' + MOVE + 's ' + GLIDE;
      left.style.transform = 'none';
    }
    if (moved && !frameOn && t >= T_FRAME) { frameOn = true; el.classList.add('is-frame'); }
    if (moved && !paraOn && t >= T_PARA) { paraOn = true; el.classList.add('is-para'); }
    // The loading carries on all through the intro. Its count follows the room's real loading and a soft time
    // curve that keeps slowing as it nears the end (about 60 by the time the intro is done), and glides to 100
    // once the room is ready (reaching it as the room behind settles).
    if (!ready && roomReady()) ready = true;
    if (ready && !entering) enter();
    var target = ready ? 100 : Math.min(97, Math.max(97 * (1 - Math.exp(-t / 3.4)), engineProgress() * .95));
    if (!counting) shown = Math.max(shown, Math.min(target, 97)); // hidden: simply keeps up with the loading
    else if (target > shown) shown += (target - shown) * Math.min(1, dt * (ready ? 5.5 : 2.2));
    if (opened && !counting && t >= T_COUNT) {
      counting = true;
      shown = Math.min(shown, 64 + Math.random() * 5); // the count comes in in the 60s and climbs from there, in view
      el.classList.add('is-count');
    }
    if (counting && ready && shown > 99) shown = settled ? 100 : 99.5;
    num.textContent = String(Math.floor(shown));
    // a new photo every 1.7 s once the frame is open, faded in over the one before
    if (frameOn) {
      var p = Math.floor(Math.max(0, t - T_FRAME) / 1.7) % PICS.length;
      if (p !== pic) { imgs[p].style.zIndex = z++; imgs[pic].classList.remove('is-on'); imgs[p].classList.add('is-on'); pic = p; }
    }
    // the count is always seen for a moment, even when everything is cached
    if (counting && shown >= 100 && (quick || t > T_COUNT + 1.2)) {
      done = true;
      gate();
      return;
    }
    requestAnimationFrame(tick);
  })(last);

  // At 100: if the browser already lets this page play sound (or the music is turned off), straight in. Otherwise the
  // visitor enters with a click, and that click starts the music as the loader lifts (see the sound code in index.html).
  function soundAllowed() {
    try { if (localStorage.getItem('mp-residence-sound') === 'off' || sessionStorage.getItem('mp-audio-off')) return true; } catch (e) {}
    try { if (navigator.userActivation && navigator.userActivation.hasBeenActive) return true; } catch (e) {}
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return true;
    try { var c = new C(), ok = c.state === 'running'; c.close(); return ok; } catch (e) { return true; }
  }
  function gate() {
    if (quick || soundAllowed()) { reveal(); return; }
    el.classList.add('is-gate');
    var enter = el.querySelector('.mpl__enter'), quiet = el.querySelector('.mpl__quiet');
    setTimeout(function () { try { enter.focus({ preventScroll: true }); } catch (e) {} }, 400);
    enter.addEventListener('click', function () { window.dispatchEvent(new Event('mp:enter-sound')); reveal(); }, { once: true });
    quiet.addEventListener('click', function () { window.dispatchEvent(new Event('mp:enter-quiet')); reveal(); }, { once: true });
  }
  function reveal() {
        try { performance.mark('mp-reveal'); } catch (e) {}
    el.classList.add('is-out');
    release();
    window.dispatchEvent(new Event('mp:reveal'));
    setTimeout(function () { root.classList.remove('mpl-on'); el.remove(); }, 1800);
  }
})();
