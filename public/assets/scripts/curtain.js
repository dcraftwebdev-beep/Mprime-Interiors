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

  // How much this device can take, decided once before anything loads: 'low', 'mid' or 'high'.
  //   low:  data saver on, a 2G/3G connection, 2 GB of memory or less, or a phone with 4 cores or fewer
  //   mid:  any other phone or tablet, or 4 GB of memory or less
  //   high: everything else
  // Pages read it as window.__mpTier (and the html classes tier-low / tier-mid / tier-high, plus is-phone on small
  // touch screens); the 3D engine uses it to cap its sharpness and phones get the lighter pictures from /dummy/m/.
  (function () {
    var nav = navigator, con = nav.connection || {}, mem = nav.deviceMemory || 0, cores = nav.hardwareConcurrency || 0;
    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    var phone = touch && Math.min(screen.width, screen.height) < 768;
    var tier = 'high';
    if (con.saveData || /(^|-)(2g|3g)$/.test(con.effectiveType || '') || (mem && mem <= 2) || (phone && cores && cores <= 4)) tier = 'low';
    else if (touch || (mem && mem <= 4)) tier = 'mid';
    window.__mpTier = tier;
    window.__mpPhone = phone;
    root.classList.add('tier-' + tier);
    if (phone) root.classList.add('is-phone');
    // the photo for this device: /dummy/name.jpg or /dummy/d/name.webp become /dummy/m/name.webp on phones and
    // low-end devices, /dummy/d/name.webp elsewhere; any other address is left as it is
    window.__mpSrc = function (url) {
      if (typeof url !== 'string') return url;
      var m = /^((?:https?:\/\/[^/]+)?\/dummy\/)(?:d\/|m\/)?([\w-]+)\.(?:jpg|webp)$/.exec(url);
      return m ? m[1] + (phone || tier === 'low' ? 'm/' : 'd/') + m[2] + '.webp' : url;
    };
  })();
  // Welcome is the home page with the Welcome gate in front of it (see pages/welcome.tsx, welcome-gate.js)
  var isWelcome = /^\/(welcome|360)\/?$/.test(location.pathname);
  if (isWelcome) { root.classList.add('mp-welcome'); root.style.backgroundColor = '#050608'; } // the intro's black from the first paint
  var BG = { symphony: '#0a0901', welcome: '#17120e', engine: '#212121', site: '#efded9' };

  // pages built on the 3D engine (everything except the standalone Next pages and Symphony)
  function isEnginePath(path) {
    if (path.indexOf('/welcome') === 0 || path.indexOf('/360') === 0) return false; // the 360 view (the Residence) is a page of its own (home is a page of the 3D site, pages/index.tsx)
    // Contact moves in place from every 3D page (World, Projects, a project, Process, the room's entrance), with the
    // engine's own walk into the room: each of them loads the room's textures once it is ready (theme.js). From any
    // other page it opens with a full load.
    if (path.indexOf('/contact') === 0) return location.pathname.indexOf('/contact') !== 0 && isEnginePath(location.pathname);
    // Our Clients and Design Your Space are pages of the 3D site; a single client's page is a page of its own
    return !/^\/(symphony-of-spaces|studio|signature|gravity)\//.test(path) && !/^\/clients\/./.test(path);
  }
  function colorFor(path) {
    if (path.indexOf('/symphony-of-spaces') === 0) return BG.symphony;
    if (path.indexOf('/signature') === 0) return '#12100e'; // its own dark LOADING screen
    if (path.indexOf('/360') === 0 || path.indexOf('/welcome') === 0) return '#050608'; // the 360 view's intro black
    if (path === '/') return '#efded9'; // the home page's own colour (its loader's pink, public/v7/loader.js)
    if (path.indexOf('/clients') === 0 || path.indexOf('/design-your-space') === 0) return '#efded9'; // the clients and design pages: the project pages' blush
    if (isEnginePath(path) || path.indexOf('/contact') === 0) return BG.engine;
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
    'background-image:var(--mp-curtain-img,none);background-size:cover;background-position:center;' +
    'opacity:0;pointer-events:none;z-index:2147483000;transition:opacity .5s cubic-bezier(.76,0,.24,1)}' +
    // no browser cross-fade between pages: the title curtain already covers every page change, and Chrome's fade
    // dimmed the curtain's name and held a dark screen while the next page got ready
    'html.mp-curtain::after{opacity:1;transition:none}' +
    'html.mp-leaving::after{opacity:1;pointer-events:auto;transition:opacity .35s cubic-bezier(.76,0,.24,1)}' +
    // a quiet wordmark on the cover, so a full page load reads as a designed pause, not a black screen
    'html::before{content:"M PRIME";position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483001;' +
    'font:400 12px/1 HankenGrotesk,Helvetica,Arial,sans-serif;letter-spacing:.6em;padding-left:.6em;color:var(--mp-ink,#efded9);' +
    'opacity:0;pointer-events:none;transition:opacity .35s ease}' +
    'html.mp-curtain::before,html.mp-leaving::before{animation:mp-breathe 1.8s ease-in-out .2s infinite both}' +
    '@keyframes mp-breathe{0%,100%{opacity:.25}50%{opacity:.8}}' +
    // the gate to home hand-off is a plain dark pause, no wordmark
    'html.mp-quiet::before{content:none}' +
    // engine pages never show the browser's white behind the scene
    'html:has([data-router-wrapper]){background-color:' + BG.site + '}';
  (document.head || root).appendChild(style);

  // The inner page loader: the M PRIME letter cube turning on pink (as components/standalone/CubeLoader.tsx). It is
  // what shows while a page change loads, in place of a plain (or dark) cover and the wordmark.
  var cubeCss = document.createElement('style');
  cubeCss.textContent =
    'html::before{content:none!important}' +
    '#mp-cube{position:fixed;inset:0;z-index:2147483002;display:grid;place-items:center;background:#efded9;color:#424242;' +
    'font-family:HankenGrotesk,"Hanken Grotesk",Helvetica,Arial,sans-serif;opacity:0;pointer-events:none;transition:opacity .6s cubic-bezier(.65,0,.35,1)}' +
    'html.mp-curtain #mp-cube{opacity:1;transition:none}' +
    'html.mp-leaving #mp-cube{opacity:1;pointer-events:auto;transition:opacity .3s ease}' +
    '#mp-cube .mpc-w{perspective:32rem}' +
    '#mp-cube .mpc{position:relative;width:8rem;height:8rem;transform-style:preserve-3d;animation:mpc 4s cubic-bezier(.34,1.56,.64,1) infinite}' +
    '#mp-cube .mpc div{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#efded9;font-size:4rem}' +
    '#mp-cube .mpc div:nth-child(1){transform:rotateY(0) translateZ(4rem)}' +
    '#mp-cube .mpc div:nth-child(2){transform:rotateY(-90deg) translateZ(4rem)}' +
    '#mp-cube .mpc div:nth-child(3){transform:rotateX(-90deg) rotate(-90deg) translateZ(4rem)}' +
    '#mp-cube .mpc div:nth-child(4){transform:rotateX(180deg) rotate(-90deg) translateZ(4rem)}' +
    '#mp-cube .mpc div:nth-child(5){transform:rotateX(90deg) translateZ(4rem)}' +
    '#mp-cube .mpc div:nth-child(6){transform:rotateY(90deg) rotate(90deg) translateZ(4rem)}' +
    '@keyframes mpc{0%{transform:rotateY(0) rotateX(0)}16.6%{transform:rotateY(90deg) rotateX(0)}33.3%{transform:rotateY(90deg) rotateX(0) rotate(90deg)}' +
    '50%{transform:rotateY(180deg) rotateX(0) rotate(90deg)}66.6%{transform:rotateY(180deg) rotateX(-90deg) rotate(90deg)}' +
    '83.3%{transform:rotateY(270deg) rotateX(-90deg) rotate(90deg)}100%{transform:rotateY(270deg) rotateX(-90deg) rotate(90deg) rotateX(90deg)}}' +
    '@media (prefers-reduced-motion:reduce){#mp-cube .mpc{animation:none}}';
  (document.head || root).appendChild(cubeCss);
  var cube = document.createElement('div');
  cube.id = 'mp-cube';
  cube.setAttribute('aria-hidden', 'true');
  var faces = '';
  ['M', 'P', 'R', 'I', 'M', 'E'].forEach(function (l) { faces += '<div>' + l + '</div>'; });
  cube.innerHTML = '<div class="mpc-w"><div class="mpc">' + faces + '</div></div>';
  // root.appendChild(cube); // the title curtain below replaces the cube on every page change

  // ---- the title curtain (the reference site's page change): leaving the home page, a dark panel with a soft arched
  // top rises over the page (0.9 s, expo in-out); the page's name rises into view (from 0.55 s, 1 s, expo out), its
  // letters unscrambling one after another in a mix of the sans and the serif, with a small counter running 000 to 100
  // below. The next page opens under the panel, which then carries on up and away (0.9 s) as the name and counter
  // leave upward (0.7 s, 0.1 s apart). ----
  var TC_KEY = 'mp-tc';
  var EXPO_IO = 'cubic-bezier(0.87,0,0.13,1)', EXPO_OUT = 'cubic-bezier(0.16,1,0.3,1)';
  var TC_TITLES = { '/': 'Home', '/about/': 'About', '/projects/': 'Projects', '/contact/': 'Contact', '/process/': 'Process',
    '/clients/': 'Our Clients', '/design-your-space/': 'Design Your Space', '/symphony-of-spaces/': 'Symphony of Spaces', '/world/': 'World', '/360/': '360 View', '/step-inside/': 'Step Inside' };
  var tcCss = document.createElement('style');
  tcCss.textContent =
    '#mp-tc{position:fixed;inset:0;z-index:2147483003;pointer-events:none;display:flex;align-items:center;justify-content:center;overflow:hidden}' +
    '#mp-tc.is-leaving{pointer-events:auto}' +
    '#mp-tc .tc-m{position:absolute;top:-40px;bottom:-40px;left:0;right:0;background:#efded9;transform:translateY(calc(100% + 40px));will-change:transform}' +
    // the page's name on the loader's blush, in the site's sans, light (it was the serif on dark)
    '#mp-tc .tc-t{position:relative;color:#212121;font:300 clamp(36px,5.5vw,88px)/1 "Hanken Grotesk",HankenGrotesk,Helvetica,Arial,sans-serif;letter-spacing:-.03em}' +
    '#mp-tc .tc-i{display:block;white-space:nowrap;text-align:center}' +
    '#mp-tc .tc-w{display:inline-block;overflow:hidden;vertical-align:bottom;padding:0 .02em .1em}' +
    '#mp-tc .tc-l{display:inline-block;transform:translateY(115%);will-change:transform}' +
    '#mp-tc .tc-c{display:none;position:absolute;left:50%;bottom:28px;transform:translateX(-50%);overflow:hidden;color:#fff;' +
    'font:400 12px/1.2 "Hanken Grotesk",HankenGrotesk,Helvetica,Arial,sans-serif;letter-spacing:.04em;font-variant-numeric:tabular-nums}' +
    '#mp-tc .tc-ci{display:block;transform:translateY(130%)}' +
    // a thin line under the name that draws on while the next page loads (as Symphony's own loader line), so the wait
    // never looks stuck
    '#mp-tc .tc-b{position:absolute;left:50%;top:calc(50% + clamp(36px,5.5vw,88px) * .9);width:min(220px,40vw);height:1px;margin-left:calc(min(220px,40vw) / -2);background:rgba(33,33,33,.18);overflow:hidden;display:none;transition:opacity .25s ease}#mp-tc.tc-wait .tc-b{display:block}' +
    '#mp-tc .tc-b i{position:absolute;inset:0;background:#212121;transform-origin:0 50%;transform:scaleX(0);transition:transform .3s linear}' +
    // coming from homev7 (public/v7/curtain.js) the name is in that page's light sans, not the serif
    '#mp-tc.tc-sans .tc-t{font:300 clamp(36px,5.5vw,88px)/1 "Hanken Grotesk",HankenGrotesk,Helvetica,Arial,sans-serif;letter-spacing:-.03em}' +
    'html.mp-tc-on::after,html.mp-tc-on::before{content:none!important}html.mp-tc-on #mp-cube{display:none!important}' +
    // the assistant's orb and greeting wait until the page is shown
    'html.mp-tc-on .mpc-launch,html.mp-tc-on .mpc-hello,html.mp-leaving .mpc-launch,html.mp-leaving .mpc-hello{opacity:0!important;pointer-events:none!important}' +
    // arriving under the title curtain, that curtain is the only loader: the page's own loader (the engine's cube, a
    // page's cube or LOADING count) stays hidden behind it instead of showing as a second loader afterwards
    'html.mp-tc-arr .js-loader,html.mp-tc-arr .loader-robot,html.mp-tc-arr [data-own-loader]{visibility:hidden!important;opacity:0!important;pointer-events:none!important}';
  (document.head || root).appendChild(tcCss);

  function tcMix(n) {
    // about one letter in three in the serif, never three of the same face in a row
    var out = [], run = 0;
    for (var i = 0; i < n; i++) {
      var f = Math.random() < 1 / 3 ? 's' : 'g';
      if (run >= 2 && f === out[i - 1]) f = f === 's' ? 'g' : 's';
      run = f === out[i - 1] ? run + 1 : 1;
      out.push(f);
    }
    return out.join('');
  }
  function tcBuild(title, mix, shown) {
    var el = document.createElement('div');
    el.id = 'mp-tc';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="tc-m"></div><div class="tc-t"><span class="tc-i"></span></div><div class="tc-c"><span class="tc-ci">' + (shown ? '060' : '000') + '</span></div><div class="tc-b"><i></i></div>';
    var inner = el.querySelector('.tc-i');
    // the name as written (not in capitals), each word masking its own letters
    var chars = Array.from(title), spans = [];
    title.split(' ').forEach(function (word, w, words) {
      var wrap = document.createElement('span');
      wrap.className = 'tc-w';
      Array.from(word).forEach(function (ch) {
        var sp = document.createElement('span');
        sp.className = 'tc-l';
        sp.textContent = ch;
        if (shown) sp.style.transform = 'translateY(0)';
        wrap.appendChild(sp);
        spans.push(sp);
      });
      inner.appendChild(wrap);
      if (w < words.length - 1) inner.appendChild(document.createTextNode(' '));
    });
    root.appendChild(el);
    if (shown) {
      el.querySelector('.tc-m').style.transform = 'translateY(0)';
      el.querySelector('.tc-ci').style.transform = 'translateY(0)';
    }
    return { el: el, mask: el.querySelector('.tc-m'), box: el.querySelector('.tc-t'), inner: inner, ci: el.querySelector('.tc-ci'), bar: el.querySelector('.tc-b i'), chars: chars, spans: spans };
  }
  // fit a long name to 90% of the screen width, and hold each letter's width so the scramble does not jitter
  function tcFit(t) {
    var w = t.inner.offsetWidth, max = 0.9 * innerWidth;
    if (w > max && w > 0) t.box.style.transform = 'scale(' + max / w + ')';
  }
  function tcAnim(node, from, to, dur, delay, ease) {
    return node.animate([{ transform: from }, { transform: to }], { duration: dur, delay: delay || 0, easing: ease, fill: 'both' });
  }
  // the letters a name scrambles through: only its own (CONTACT runs through C, O, N, T and A), so the scramble always
  // reads as that name settling and never spells another word
  function tcPool(chars) {
    var p = '';
    chars.forEach(function (c) { c = c.toUpperCase(); if (/[A-Z0-9]/.test(c) && p.indexOf(c) < 0) p += c; });
    return p || 'M';
  }
  function tcScramble(sp, final, at, dur, pool) {
    var G = pool || final;
    if (!/[A-Za-z0-9]/.test(final)) return;
    sp.textContent = G[(Math.random() * G.length) | 0];
    var t0 = performance.now() + at;
    (function step(now) {
      if (now >= t0 + dur) { sp.textContent = final; return; }
      if (now >= t0 && Math.random() < 0.6) sp.textContent = G[(Math.random() * G.length) | 0];
      requestAnimationFrame(step);
    })(performance.now());
  }
  function tcCover(title, done) {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mix = tcMix(Array.from(title).length);
    var t = tcBuild(title, mix, false);
    t.el.classList.add('is-leaving');
    tcFit(t);
    var D = reduce ? 0 : 650, AT = reduce ? 0 : 150, K = reduce ? 0 : 650;
    tcAnim(t.mask, 'translateY(calc(100% + 40px))', 'translateY(0)', D, 0, EXPO_IO);
    // the letters rise one after another, as the project titles do
    var LET = 'cubic-bezier(0.165,0.84,0.44,1)', GAP = reduce ? 0 : 25, RISE = reduce ? 0 : 650;
    t.spans.forEach(function (sp, i) { tcAnim(sp, 'translateY(115%)', 'translateY(0)', RISE, AT + i * GAP, LET); });
    tcAnim(t.ci, 'translateY(130%)', 'translateY(0)', K, AT, EXPO_OUT);
    // the letters unscramble one after another across the rise, each for a third of it
    var C = reduce ? 0 : 800, start = performance.now() + AT;
    (function count(now) {
      var p = C ? Math.min(Math.max((now - start) / C, 0), 1) : 1;
      t.ci.textContent = String(Math.round(60 * p)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(count);
      else tcCreep(t, 60);
    })(performance.now());
    // the next page loads once the name is fully up; the counter goes on from 060 while that page loads and only
    // reaches 100 as the curtain lifts, so it never sits on 100 while the page is still loading
    // go as soon as the panel covers the page: the next page loads while the last letters settle
    setTimeout(function () { done(mix, t); }, reduce ? 0 : D + 20);
  }

  // the counter never stands still: from 060 it creeps on toward 96 while the next page is fetched and loads, slower
  // the closer it gets; the number it has reached is handed to the next page, which carries on from there
  var tcSaved = null;
  function tcSave(o) { tcSaved = o; try { sessionStorage.setItem(TC_KEY, JSON.stringify(o)); } catch (e) {} }
  function tcCreep(t, from) {
    t.n = from;
    clearInterval(t.creep);
    t.creep = setInterval(function () {
      t.n += (96 - t.n) * 0.03;
      t.ci.textContent = String(Math.round(t.n)).padStart(3, '0');
      if (t.bar) t.bar.style.transform = 'scaleX(' + (t.n / 100).toFixed(3) + ')';
      if (tcSaved && t.leaving) { tcSaved.n = t.n; tcSave(tcSaved); }
    }, 80);
  }

  // for code elsewhere (the 3D site's trip home): cover with the page's name, then go
  window.__mpTitleCurtain = function (path) {
    var title = TC_TITLES[path] || 'M Prime';
    var color = colorFor(path);
    tcCover(title, function (mix, t) {
      try { sessionStorage.setItem(KEY, color); } catch (e) {}
      t.leaving = true;
      tcSave({ title: title, mix: mix, at: Date.now(), n: t.n || 60 });
      location.href = path;
    });
  };

  var tcArrive = null;
  try { tcArrive = JSON.parse(sessionStorage.getItem(TC_KEY) || 'null'); sessionStorage.removeItem(TC_KEY); } catch (e) {}
  if (tcArrive && Date.now() - tcArrive.at > 30000) tcArrive = null;
  var tcShown = null;
  if (tcArrive) {
    root.classList.add('mp-tc-on');
    root.classList.add('mp-tc-arr');
    tcShown = tcBuild(tcArrive.title, tcArrive.mix || '', true);
    if (tcArrive.font === 'sans') tcShown.el.classList.add('tc-sans');
    // the counter carries on from where the last page left it
    var n0 = Math.max(60, Math.min(96, Number(tcArrive.n) || 60));
    tcShown.ci.textContent = String(Math.round(n0)).padStart(3, '0');
    tcCreep(tcShown, n0);
    // a long name (Symphony of Spaces) fits the screen; measured again once the page's fonts are in
    tcFit(tcShown);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (tcShown) tcFit(tcShown); });
    // for the page's own code, which may mount after the curtain has already lifted
    window.__mpTc = { arrived: true, released: false };
    // while the page loads under it the name stays still and readable (a repeating scramble read as broken words)
  }
  // the panel leaves upward, the name and the counter just ahead of it
  function tcRelease() {
    var t = tcShown;
    if (!t) return;
    tcShown = null;
    clearInterval(t.wave);
    clearInterval(t.creep);
    // the counter runs up to 100 (0.3 s), then the curtain leaves
    var from = t.n || 60, c0 = performance.now(), CT = 0;
    (function up(now) {
      var p = Math.min((now - c0) / CT, 1);
      t.ci.textContent = String(Math.round(from + (100 - from) * p)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(up);
    })(c0);
    tcLeave(t);
  }
  function tcLeave(t) {
    try { performance.mark('mp-tc-lift'); } catch (e) {}
    if (window.__mpTc) window.__mpTc.released = true;
    try { window.dispatchEvent(new Event('mp:tc-release')); } catch (e) {}
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var D = reduce ? 0 : 750, E = reduce ? 0 : 700, G = reduce ? 0 : 100, W = reduce ? 0 : 180;
    // the letters go up ahead of the panel, then the panel lifts away
    t.spans.forEach(function (sp, i) { tcAnim(sp, 'translateY(0)', 'translateY(-115%)', reduce ? 0 : 420, reduce ? 0 : i * 12, 'cubic-bezier(0.55,0,1,0.45)'); });
    tcAnim(t.mask, 'translateY(0)', 'translateY(calc(-100% - 40px))', D, W, EXPO_IO);
    tcAnim(t.ci, 'translateY(0)', 'translateY(-130%)', E, G, EXPO_IO);
    // the loading line completes, then fades as the name goes
    if (t.bar) { t.bar.style.transform = 'scaleX(1)'; setTimeout(function () { t.bar.parentNode.style.opacity = '0'; }, reduce ? 0 : 250); }
    setTimeout(function () { t.el.remove(); root.classList.remove('mp-tc-on'); }, D + W + 50);
    // the engine's own loader is back for its later page changes
    // Symphony's own loader (its line, drawing with real progress) is already running: it is there as the panel lifts
    if (/^\/symphony-of-spaces\//.test(location.pathname)) root.classList.remove('mp-tc-arr');
    else setTimeout(function () { root.classList.remove('mp-tc-arr'); }, D + 1500);
  }

  // The pages that are not part of the 3D engine (Our Clients, Studio, Signature, Symphony, the Residence) open with a
  // real page load. They are prepared in the background the moment a pointer rests on a link to them (Speculation
  // Rules prerender, Chrome and Edge), so the click swaps straight into a page that is already there.
  try {
    if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      var spec = document.createElement('script');
      spec.type = 'speculationrules';
      spec.textContent = JSON.stringify({ prerender: [{ source: 'document', eagerness: 'moderate', where: { href_matches: [
        '/clients/', '/clients/*', '/design-your-space/', '/studio/', '/signature/', '/symphony-of-spaces/', '/', '/about/'] } }],
        prefetch: [{ source: 'document', eagerness: 'moderate', where: { href_matches: '/*' } }] });
      (document.head || root).appendChild(spec);
    }
  } catch (e) {}

  // the earlier welcome scroll's last frame, as its View our projects button left it: shown on the cover instead of plain dark
  function welcomeShot() {
    var shot = null;
    try { shot = sessionStorage.getItem('mp-hero-shot'); sessionStorage.removeItem('mp-hero-shot'); } catch (e) {}
    if (shot) root.style.setProperty('--mp-curtain-img', 'url("' + shot + '")');
  }

  // Sound: a tab the site itself once marked "entered without sound" (its automatic entries used to) is moved to "with
  // sound", so the site's music and hover sounds play. A visitor's own "Enter without audio" (mp-audio-off) stays.
  try { if (sessionStorage.getItem('mp-entered') === '2' && !sessionStorage.getItem('mp-audio-off')) sessionStorage.setItem('mp-entered', '1'); } catch (e) {}

  // ---- arriving ----
  var arriving = null;
  try { arriving = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (e) {}

  // Coming from another page of this site onto an engine page: treat it as entered (with sound on: a browser still only
  // allows sound after a click on the page itself), so the engine's loader runs without its Enter button and
  // closes by itself once everything has loaded. A first visit from outside the site still gets the Enter button.
  // The home page always keeps its Enter button: a load of it starts the tab fresh.
  // Leaving a standalone page (Symphony, Studio, Signature) for an engine page other than home goes through home
  // first, then the engine's own transition carries on to the page asked for, e.g. home to contact with its camera move.
  var then = null;
  try { then = sessionStorage.getItem('mp-then'); sessionStorage.removeItem('mp-then'); } catch (e) {}
  if (location.pathname !== '/') then = null;
  // coming in through the Welcome page's Enter button: home skips its own Enter screen
  var fromWelcome = false;
  // a timestamp, not a one-shot flag: a page can load twice in a row (the dev server reloads a route it just built)
  try { fromWelcome = location.pathname === '/' && Date.now() - Number(sessionStorage.getItem('mp-from-welcome') || 0) < 20000; } catch (e) {}
  if (fromWelcome) window.addEventListener('mp:ready', function () { try { sessionStorage.removeItem('mp-from-welcome'); } catch (e) {} }, { once: true });

  // Home being prerendered in the background by the Welcome page (Speculation Rules): it is built, hidden, while the
  // visitor looks at the gate, and swapped in the moment Enter navigates here. Never redirect it to Welcome. Once shown,
  // fade in from the gate's dark: straight to the scene if it is ready, otherwise to the letter cube loader until it is.
  var prerendering = !!document.prerendering;

  // Welcome shows once per tab: sessionStorage survives refreshes but is cleared when the tab or window is closed,
  // so closing the site and opening it again shows Welcome again, while refreshing home stays on home
  var welcomed = false;
  try {
    if (isWelcome) {
      sessionStorage.setItem('mp-welcomed', '1');
      // no Enter screen in front of Welcome: its own Enter button is the way in
      if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '1');
    }
    welcomed = !!sessionStorage.getItem('mp-welcomed');
  } catch (e) {}
  if (prerendering && location.pathname === '/') {
    root.classList.add('mp-quiet');
    try { sessionStorage.setItem('mp-entered', '1'); } catch (e) {}
    document.addEventListener('prerenderingchange', function () {
      cover(BG.engine);
      root.classList.add('mp-curtain');
      lift();
    }, { once: true });
  } else if (prerendering && isEnginePath(location.pathname)) {
    // Projects being prerendered by the earlier welcome scroll page (/welcome/, js/exit.js) while its last chapter plays:
    // already entered, no loader, no wordmark. Shown as it is if the scene is ready by then, otherwise on the welcome scroll's
    // own dark until it is.
    root.classList.add('mp-quiet');
    try { sessionStorage.setItem('mp-entered', '1'); } catch (e) {}
    document.addEventListener('prerenderingchange', function () {
      try { sessionStorage.removeItem(KEY); sessionStorage.removeItem('mp-from-welcome'); } catch (e) {}
      if (window.__mpReady) { try { sessionStorage.removeItem('mp-hero-shot'); } catch (e) {} return; }   // ready: straight in
      cover('#0f0b08');
      welcomeShot();
      root.classList.add('mp-curtain');
      window.addEventListener('mp:ready', lift, { once: true });
      setTimeout(lift, 12000);
    }, { once: true });
  } else if (location.pathname === '/' && fromWelcome) {
    root.classList.add('mp-quiet');
    try { sessionStorage.setItem('mp-entered', '1'); } catch (e) {}
  } else if (false && location.pathname === '/' && !then && !arriving && !welcomed &&!/[?&]nowelcome\b/.test(location.search)) {
    // the first visit in a tab (the site just opened) starts at the Welcome page; after that, refreshes stay on home;
    // its Enter button comes back here. ?nowelcome opens home directly.
    // the gate's own ink, without the wordmark, so the hop to Welcome is not seen
    cover('#efe7dc');
    root.classList.add('mp-curtain', 'mp-quiet');
    location.replace('/welcome/');
    return;
  } else if (location.pathname === '/' && !then) {
    // home from another page of the site: already entered, no Enter screen
    try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '1'); } catch (e) {}
  } else if (then) {
    try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '1'); } catch (e) {}
  } else if (arriving && isEnginePath(location.pathname)) {
    try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '1'); } catch (e) {}
  }

  // from the earlier welcome scroll without a prerender: its dark stays up, quietly, until the page is ready
  var fromWelcome = false;
  try { fromWelcome = Date.now() - Number(sessionStorage.getItem('mp-from-welcome') || 0) < 20000; sessionStorage.removeItem('mp-from-welcome'); } catch (e) {}
  if (fromWelcome) {
    root.classList.add('mp-quiet');
    welcomeShot();
    try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '1'); } catch (e) {}
  }

  // Home in the earlier welcome scroll's look (home-hero.js): home is a painting and words, so it never shows the 3D
  // engine's loader. The painting is there from the first paint; the engine loads quietly underneath (the site's page
  // transitions still use it), and its loader closes by itself (already entered, no Enter screen).
  // Set HOME_HERO to false (and remove home-hero.js from components/LegacyScripts.tsx) to bring back the 3D home.
  var HOME_HERO = false; // home is its own page now (components/home/HomePage.tsx), and the first visit no longer hops to the Residence
  if (HOME_HERO && location.pathname === '/') {
    root.classList.add('mp-hero-home');
    try { if (!sessionStorage.getItem('mp-entered')) sessionStorage.setItem('mp-entered', '1'); } catch (e) {}
  }
  if (HOME_HERO) {
    var eh = document.createElement('style');
    eh.textContent =
      'html.mp-hero-home #gl{opacity:0!important}' +
      'html.mp-hero-home .js-loader,html.mp-hero-home .loader-robot{opacity:0!important;visibility:hidden!important;pointer-events:none!important}' +
      'html.mp-hero-home{background:#0f0b08 url(/assets/images/home/home-painting.webp) center 40%/cover no-repeat fixed!important}';
    (document.head || root).appendChild(eh);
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
    if (tcShown) {
      // the new page sits under the panel: let it finish loading (at most 3 s more), hold a moment, then lift
      // the name holds about a second once fully up, as on the reference (part of it already passed while loading)
      // home is light (no 3D): it lifts as soon as it is drawn, with no extra hold
      var go = function () { var held = Date.now() - ((tcArrive && tcArrive.at) || 0); setTimeout(function () { root.classList.remove('mp-curtain'); tcRelease(); }, location.pathname === '/' ? 0 : Math.max(0, 350 - held)); };
      // the 360 view waits for its scene; a 3D engine page for its first frames; any other page is drawn from its own
      // markup, so it lifts as soon as that is ready rather than after every photo and video has loaded
      var cap = location.pathname.indexOf('/360') === 0 ? 12000 : document.querySelector('[data-router-wrapper]') ? 3000 : 0;
      var once = false; var g2 = function () { if (!once) { once = true; go(); } };
      // a page with a loader of its own (data-own-loader: Studio's cube, Signature's count) keeps the name up until
      // that page says it is ready (mp:page-ready), at most 10 s
      if (document.querySelector('[data-own-loader]') && !window.__mpPageReady) {
        addEventListener('mp:page-ready', g2, { once: true });
        setTimeout(g2, 10000);
        return;
      }
      // a page whose first screen is a film (marked data-tc-wait) keeps the name up until the film can play (at most 8 s)
      var film = !cap && document.querySelector('video[data-tc-wait]');
      if (film && film.readyState < 3 && !film.error) {
        ['canplay', 'playing', 'error'].forEach(function (e) { film.addEventListener(e, g2, { once: true }); });
        setTimeout(g2, 8000);
        return;
      }
      // Symphony: its own loader only starts once its large script has run, so until then the name and its line stay up
      // (moving) instead of a still, dark loader (at most 8 s)
      if (!cap && /^\/symphony-of-spaces\//.test(location.pathname) && document.readyState === 'loading') {
        tcShown.el.classList.add('tc-wait');
        document.addEventListener('DOMContentLoaded', function () { setTimeout(g2, 150); }, { once: true });
        setTimeout(g2, 8000);
        return;
      }
      if (!cap) return go();
      // a 3D engine page (a project): the name and counter stay up until the page has loaded and the pictures on its
      // first screen are in, so the page is never seen half drawn (at most 10 s on a slow line)
      var inView = function () {
        var wait = [].filter.call(document.images, function (im) {
          if (im.complete) return false;
          var r = im.getBoundingClientRect();
          return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
        });
        if (!wait.length) return g2();
        var left = wait.length;
        var one = function () { if (--left <= 0) g2(); };
        wait.forEach(function (im) { im.addEventListener('load', one, { once: true }); im.addEventListener('error', one, { once: true }); });
      };
      if (document.readyState === 'complete') inView(); else addEventListener('load', inView, { once: true });
      // the page itself says it is ready (mp:ready) well before every file of it has loaded: then only the pictures
      // on its first screen are waited for, at most 1.5 s more, instead of the whole page
      var onReady = function () { inView(); setTimeout(g2, 1500); };
      if (window.__mpReady) onReady(); else addEventListener('mp:ready', onReady, { once: true });
      setTimeout(g2, cap === 3000 ? 8000 : cap);
      return;
    }
    // two frames so the page underneath has painted its first state before the cover starts to fade
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.remove('mp-curtain'); });
    });
  }

  function whenReady() {
    // every page now has a loader of its own on the cover colour: hand over to it straight away
    var own = location.pathname === '/' || /^\/(symphony-of-spaces|studio|signature)\//.test(location.pathname) || /^\/clients\/./.test(location.pathname);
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
    // from the Welcome gate: lift at once, so the home page's own letter cube loader shows for the few seconds the
    // scene still needs (it closes itself when loaded) instead of a plain dark screen
    if (engine && location.pathname !== '/') {
      // arriving on an engine page from inside the site: keep the cover up until the engine's own loader has finished,
      // so neither the loader nor the half built first frames are seen, then fade straight to the page
      if (window.__mpReady) return lift();
      window.addEventListener('mp:ready', lift, { once: true });
      setTimeout(lift, 20000);
      return;
    }
    setTimeout(lift, own || engine ? 60 : 120);
  }

  if (arriving) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', whenReady);
    else whenReady();
  }
  // Back or Forward restores this page from the browser's memory exactly as it was left: under the leaving title
  // curtain. Take the whole curtain away so the page can be used again.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    root.classList.remove('mp-curtain', 'mp-leaving', 'mp-tc-on', 'mp-quiet');
    var tcs = document.querySelectorAll('#mp-tc');
    for (var i = 0; i < tcs.length; i++) tcs[i].remove();
    if (tcShown) { clearInterval(tcShown.wave); clearInterval(tcShown.creep); tcShown = null; }
    root.classList.remove('mp-tc-arr');
    leaving = false;
    tcSaved = null; // the leaving counter stops handing its number on
    try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(TC_KEY); } catch (err) {}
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
      if (engine && !a.hasAttribute('data-router-disabled') && isEnginePath(url.pathname)) return;
      // between the plain React pages (About, Our Clients, Design your space) the Next router swaps the page with no
      // load: the same title curtain covers it, the page changes under the panel, and the panel lifts the moment the
      // new page is in (a client row grows its picture into the page instead, see GalleryClientsPage)
      if (a.hasAttribute('data-spa') && !document.querySelector('[data-router-wrapper]')) {
        var R = window.next && window.next.router;
        if (a.closest('.cgx-row') || !R || !R.events) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        leaving = true;
        var spaTitle = a.getAttribute('data-curtain-title') || TC_TITLES[url.pathname] || (a.getAttribute('aria-label') || a.textContent || '').split(',')[0].trim() || 'M Prime';
        var href = url.pathname + url.search + url.hash;
        try { R.prefetch(href); } catch (err) {}
        tcCover(spaTitle, function (mix, t) {
          var fin = function () {
            R.events.off('routeChangeComplete', fin); R.events.off('routeChangeError', fin);
            clearTimeout(safety);
            leaving = false;
            tcShown = t;
            // two frames so the new page is drawn before the panel lifts
            requestAnimationFrame(function () { requestAnimationFrame(tcRelease); });
          };
          var safety = setTimeout(fin, 8000);
          // the new page's own opening waits for the panel to lift (as on a full load)
          window.__mpTc = { arrived: true, released: false };
          R.events.on('routeChangeComplete', fin); R.events.on('routeChangeError', fin);
          R.push(href).catch(fin);
        });
        return;
      }

      e.preventDefault();
      e.stopImmediatePropagation();
      leaving = true;
      var target = url.href;
      // every page change (but into the old welcome scroll): the title curtain
      if (url.pathname.indexOf('/welcome') !== 0) {
        var title = a.getAttribute('data-curtain-title') || TC_TITLES[url.pathname] || (a.getAttribute('aria-label') || a.textContent || '').split(',')[0].trim() || 'M Prime';
        var tcColor = colorFor(url.pathname);
        tcCover(title, function (mix, t) {
          try { sessionStorage.setItem(KEY, tcColor); } catch (err) {}
          t.leaving = true;
          tcSave({ title: title, mix: mix, at: Date.now(), n: t.n || 60 });
          location.href = target;
        });
        return;
      }
      var here = !!document.querySelector('[data-router-wrapper]');
      if (location.pathname === '/' || location.pathname.indexOf('/welcome') === 0 || location.pathname.indexOf('/360') === 0) root.classList.add('mp-quiet');
      var color = colorFor(url.pathname);
      cover(color);
      root.classList.add('mp-leaving');
      try { sessionStorage.setItem(KEY, color); } catch (err) {}
      setTimeout(function () { location.href = target; }, 220);
    },
    true
  );
})();

/* Hover sound on every link and button, on every page.
   The 3D site plays its own sounds on the parts it tags (data-audio-enter) and on its menu; everything else
   (other buttons, the filters, the logo, and every link on the pages built without the 3D site) gets the site's
   "hover" sound here: through the site's own player where it is loaded, or straight from the same sound file.
   Browsers allow no sound until the visitor has clicked or pressed a key once, so the first hover after a
   refresh stays silent until then. Turned off with the site's sound (Enter without audio). */
(function () {
  var SRC = '/assets/audio/audio.webm', AT = 37.6, LEN = 0.5, VOL = 0.45;
  var SEL = 'a[href], button, [role="button"], .mbtn, .btn, label[for], summary';
  var ctx = null, buf = null, loading = null, last = 0;
  function off() {
    try { if (sessionStorage.getItem('mp-audio-off')) return true; } catch (e) {}
    if (window.Howler && window.Howler._muted) return true;
    var r = window.__residence; if (r && r.music && r.music.on === false) return true;
    return false;
  }
  function load() {
    if (loading) return loading;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = ctx || new AC();
    loading = fetch(SRC).then(function (x) { return x.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); })
      .then(function (d) { buf = d; }).catch(function () { loading = null; });
    return loading;
  }
  function play() {
    var A = window.store && window.store.Audio;
    if (A && A.play) { try { A.play({ key: 'audio.hover', isInteraction: true }); } catch (e) {} return; }
    if (!buf) { load(); return; }
    var go = function () {
      if (ctx.state !== 'running') return;
      var s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = buf; g.gain.value = VOL; s.connect(g); g.connect(ctx.destination); s.start(0, AT, LEN);
    };
    // a visitor who clicked on an earlier page of the site may play sound at once (the browser remembers the site);
    // otherwise resume() waits silently for the first click and nothing is queued up
    if (ctx.state === 'suspended') {
      var asked = Date.now(), r = ctx.resume();
      if (r && r.then) r.then(function () { if (Date.now() - asked < 400) go(); }, function () {});
    }
    else go();
  }
  // own sounds: tagged parts, the 3D site's menu, the Residence's own buttons
  function own(el) { return el.closest('[data-audio-enter],[data-audio-click],.js-menu-item,[data-built]'); }
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var el = e.target && e.target.closest && e.target.closest(SEL); if (!el) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return; // moving inside the same button
    if (own(el) || off()) return;
    var now = Date.now(); if (now - last < 70) return; last = now;
    play();
  }, true);
  // get the file ready at the first click or key press, so the next hover already has it
  function warm() { if (!(window.store && window.store.Audio)) { load(); if (ctx && ctx.state === 'suspended') ctx.resume(); } }
  addEventListener('pointerdown', warm, { once: true, passive: true, capture: true });
  // and ready before then: a visitor coming from another page of the site already has sound allowed, so the first hover
  // on this page should play (fetching and decoding needs no click)
  var early = function () { if (!(window.store && window.store.Audio)) load(); };
  // (on the first pointer move after the load: the 1 MB file is not fetched while the first screen is being drawn,
  // and a touch screen has no hover to play it for)
  var earlyOn = function () {
    var mv = function (e) { if (e.pointerType !== 'mouse') return; removeEventListener('pointermove', mv); early(); };
    addEventListener('pointermove', mv, { passive: true });
  };
  if (document.readyState === 'complete') earlyOn(); else addEventListener('load', earlyOn, { once: true });
  addEventListener('keydown', warm, { once: true, capture: true });
})();

/* M Prime Concierge, the demo design assistant (concierge.js), on every page */
(function () {
  // hidden for now on every page (set to true to bring the assistant back)
  var SHOW = false;
  if (!SHOW) return;
  if (document.querySelector('script[src*="concierge.js"]')) return;
  // after the page has loaded and the browser is idle, so it never competes with the first screen
  var add = function () {
    if (document.querySelector('script[src*="concierge.js"]')) return;
    var s = document.createElement('script'); s.src = '/assets/scripts/concierge.js?v=15'; s.defer = true;
    (document.head || document.documentElement).appendChild(s);
  };
  // on the visitor's first move, touch, scroll or key (the orb is there before they reach for it), or 15 s after the
  // load: never while the first screen is still being drawn, where it took about 2 s of a phone's main thread
  var EV = ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'wheel', 'keydown'];
  var go = function () {
    EV.forEach(function (e) { removeEventListener(e, go, true); });
    if (window.requestIdleCallback) requestIdleCallback(add, { timeout: 800 }); else setTimeout(add, 200);
  };
  var later = function () {
    EV.forEach(function (e) { addEventListener(e, go, { capture: true, passive: true }); });
    setTimeout(go, 15000);
  };
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
})();

/* liquid hover on pictures (liquid-hover.js), on every page. The home page's strip has its own hover, so there it
   loads only when the visitor moves on to another page (a page change without a full load keeps this script) */
(function () {
  if (document.querySelector('script[src*="liquid-hover.js"]')) return;
  var add = function () {
    if (document.querySelector('script[src*="liquid-hover.js"]')) return;
    var s = document.createElement('script'); s.src = '/assets/scripts/liquid-hover.js?v=3'; s.defer = true;
    (document.head || document.documentElement).appendChild(s);
  };
  if (location.pathname !== '/') { add(); return; }
  var push = history.pushState;
  history.pushState = function () { var r = push.apply(this, arguments); if (location.pathname !== '/') add(); return r; };
})();

/* the project pages' paragraph reveal, on the text itself (text-reveal.js) */
(function () {
  if (document.querySelector('script[src*="text-reveal.js"]')) return;
  var s = document.createElement('script'); s.src = '/assets/scripts/text-reveal.js?v=2'; s.defer = true;
  (document.head || document.documentElement).appendChild(s);
})();

/* Safety net for the 3D site's page router: if a page transition throws part way, the router stays "running" and then
   ignores every link, the menu and the World button. If it has been running for more than 9 seconds, let it go. */
(function () {
  var since = 0;
  setInterval(function () {
    var H = window.store && window.store.Highway; if (!H) return;
    if (H.running) { if (!since) since = Date.now(); else if (Date.now() - since > 9000) { H.running = false; since = 0; try { console.warn('[router] released a stuck page transition'); } catch (e) {} } }
    else since = 0;
  }, 1000);
})();

/* Back (or Forward) to the home page from a page of the 3D site: the home page is the Residence, which the 3D site's
   router cannot swap in, so load it as a page */
(function () {
  addEventListener('popstate', function (e) {
    if (location.pathname.indexOf('/welcome') !== 0 && location.pathname.indexOf('/360') !== 0) return;
    if (!document.querySelector('[data-router-wrapper]')) return;
    e.stopImmediatePropagation();
    location.reload();
  }, true);
})();

/* The 3D site's router cannot swap in the 360 view (the Residence) or the old welcome address, so a router trip to
   either becomes a normal page load. (Home is a page of the 3D site, pages/index.tsx: the router moves there in place.) */
(function () {
  setInterval(function () {
    var H = window.store && window.store.Highway;
    if (!H || H.__mpHome) return;
    H.__mpHome = true;
    var orig = H.redirect;
    H.redirect = function (u) {
      try {
        var path = new URL(u, location.href).pathname;
        if (path.indexOf('/welcome') === 0 || path.indexOf('/360') === 0) {
          document.documentElement.classList.add('mp-curtain', 'mp-leaving', 'mp-quiet');
          setTimeout(function () { location.href = path.indexOf('/welcome') === 0 ? '/360/' : path; }, 200);
          return false;
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
  }, 500);
})();

/* Canonical links carry the live site's address (content/site.mjs). When the site runs on this computer (localhost,
   a local network address), point them at the address being browsed instead, so a Lighthouse run here checks the
   same thing it will on the live site. Kept up when the page swaps its head. */
(function () {
  if (!/^(localhost|127\.|10\.|192\.168\.|\[::1\])/.test(location.hostname)) return;
  function align() {
    var here = location.origin + location.pathname;
    var l = document.querySelectorAll('link[rel="canonical"]');
    for (var i = 0; i < l.length; i++) if (l[i].href !== here) l[i].setAttribute('href', here);
    var m = document.querySelectorAll('meta[property="og:url"]');
    for (var j = 0; j < m.length; j++) if (m[j].content !== here) m[j].setAttribute('content', here);
  }
  align();
  document.addEventListener('DOMContentLoaded', align);
  addEventListener('load', align);
  new MutationObserver(align).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['href', 'content'] });
})();

/* Project videos marked lazy="full" carry only their header at first (size, first frame); each starts downloading
   and playing when it comes within about a screen of view, and pauses again when it is far away. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (list) {
    list.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else if (!v.paused) v.pause();
    });
  }, { rootMargin: '900px 0px' });
  // (marked in memory, not on the element: React would see a changed attribute on a page it is still setting up)
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
  if (!seen) return;
  setInterval(function () {
    var vs = document.querySelectorAll('video[lazy="full"]');
    for (var i = 0; i < vs.length; i++) if (!seen.has(vs[i])) { seen.add(vs[i]); io.observe(vs[i]); }
  }, 400);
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
