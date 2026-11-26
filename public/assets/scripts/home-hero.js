/*
 * Home in the earlier welcome scroll's look (a test, easy to take back out).
 *
 * On the home page only (/), the 3D room is set aside and the welcome scroll's last frame takes its place: the moonlit
 * column, with new copy and two buttons on one line: View our projects (the home page's own button, same look) and
 * Enter the welcome (back into the scroll, /welcome/).
 *   - The words come in with a soft blur reveal, every time home is shown.
 *   - The title is a little liquid under the pointer (an SVG displacement that swells with the pointer's movement
 *     and settles when it stops), like the old 3D hero text.
 *   - Leaving home (any link: the button, the nav), the painting stays over the page while the site's router runs its
 *     transition, and fades away only once the new page is there. So the old 3D room is never seen on the way.
 * Everything else on home stays: the logo, the nav, Book a consultation, the M Prime World button, the sound button
 * and the ©. The 3D room keeps running underneath (hidden), so the site's page transitions work as before.
 *
 * To unmount: remove '/assets/scripts/home-hero.js' from components/LegacyScripts.tsx and set HOME_HERO to false
 * in public/assets/scripts/curtain.js (which hides the 3D loader on home and paints the picture from the first frame).
 */
(function () {
  if (window.__mpHeroHome) return;
  window.__mpHeroHome = true;
  var root = document.documentElement;
  var IMG = '/assets/images/home/home-painting.webp';
  var ON = 'mp-hero-home', LEAVING = 'mp-hero-leaving', IN = 'mp-hero-in';
  var EASE = 'cubic-bezier(.22,1,.36,1)';

  var css = document.createElement('style');
  css.textContent = [
    // the 3D room, its own hero and its floating button step aside on home (and while leaving it)
    '#gl{transition:opacity .8s ' + EASE + '}',
    'html.' + ON + ' #gl,html.' + LEAVING + ' #gl{opacity:0!important}',
    'html.' + ON + ' .js-view-projects-btn,html.' + LEAVING + ' .js-view-projects-btn{visibility:hidden!important;pointer-events:none!important}',
    // the last frame of the welcome scroll, slowly breathing
    '.mpeh{position:fixed;inset:0;z-index:38;pointer-events:none;opacity:0;visibility:hidden;transition:opacity 1.1s ' + EASE + ',visibility 0s 1.1s;background:#0f0b08;overflow:hidden}',
    'html.' + ON + ' .mpeh{opacity:1;visibility:visible;transition-delay:0s}',
    // leaving: over everything until the new page is ready, then it fades
    'html.' + LEAVING + ' .mpeh{opacity:1;visibility:visible;z-index:9000;transition:none}',
    '.mpeh__img{position:absolute;inset:-3%;background:url(' + IMG + ') center 40%/cover no-repeat;animation:mpeh-drift 38s ease-in-out infinite alternate;will-change:transform}',
    '@keyframes mpeh-drift{from{transform:scale(1) translate3d(0,0,0)}to{transform:scale(1.07) translate3d(-1.2%,-.8%,0)}}',
    '.mpeh__shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,11,8,.55) 0%,rgba(15,11,8,0) 22%,rgba(15,11,8,0) 52%,rgba(15,11,8,.72) 100%),radial-gradient(120% 90% at 50% 45%,rgba(15,11,8,0) 50%,rgba(15,11,8,.5) 100%)}',
    ".mpeh__grain{position:absolute;inset:0;opacity:.5;mix-blend-mode:overlay;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.35'/%3E%3C/svg%3E\")}",
    // the words and the buttons: still, in the middle
    '.mpeh-hero{position:fixed;left:50%;top:50%;z-index:45;transform:translate(-50%,-50%);width:min(92vw,1000px);text-align:center;color:#fff;pointer-events:none;visibility:hidden}',
    'html.' + ON + ' .mpeh-hero{visibility:visible}',
    '.mpeh-hero::before{content:"";position:absolute;left:-12%;right:-12%;top:-26%;bottom:-24%;z-index:-1;pointer-events:none;' +
      'background:radial-gradient(closest-side,rgba(15,11,8,.58),rgba(15,11,8,.34) 55%,rgba(15,11,8,0));' +
      '-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);' +
      '-webkit-mask-image:radial-gradient(closest-side,#000 45%,transparent);mask-image:radial-gradient(closest-side,#000 45%,transparent);' +
      'opacity:0;transition:opacity 1.6s ' + EASE + '}',
    'html.' + IN + ' .mpeh-hero::before{opacity:1}',
    'html.' + LEAVING + ' .mpeh-hero{visibility:visible;z-index:9001;opacity:0;transition:opacity .45s ease}',
    '.mpeh-hero__label{font:400 12px/1 "Hanken Grotesk",system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#fff;text-shadow:0 1px 14px rgba(15,11,8,.7);margin:0 0 22px}',
    '.mpeh-hero__title{font:400 clamp(44px,6.4vw,96px)/.86 "Cormorant Garamond",Georgia,serif;letter-spacing:-.035em;text-transform:uppercase;margin:0;padding:.08em .2em;text-shadow:0 2px 40px rgba(15,11,8,.45);pointer-events:auto;cursor:default}',
    '.mpeh-hero__title.is-liquid{filter:url(#mpeh-liquid)}',
    '.mpeh-hero__line{font:400 15px/1.35 "Hanken Grotesk",system-ui,sans-serif;letter-spacing:-.01em;color:#fff;text-shadow:0 1px 16px rgba(15,11,8,.75);max-width:440px;margin:24px auto 0}',
    '.mpeh-hero__row{display:flex;gap:12px;justify-content:center;align-items:center;flex-wrap:wrap;margin-top:30px;pointer-events:auto}',
    // the blur reveal: every word, then the line and the buttons
    '.mpeh-w{display:inline-block;white-space:pre}',
    '.mpeh-r{opacity:0;filter:blur(14px);transform:translateY(.35em)}',
    'html.' + IN + ' .mpeh-r{opacity:1;filter:blur(0);transform:none;transition:opacity 1.3s ' + EASE + ',filter 1.5s ' + EASE + ',transform 1.5s ' + EASE + ';transition-delay:var(--d,0s)}',
    // the home page's View our projects button (light pill, dark text, the site's arrow) and Enter the welcome beside it
    '.mpeh-hero .pb{position:relative;display:inline-flex;align-items:center;padding:9.5px 21.6px;border-radius:21.6px;border:1px solid rgba(251,248,238,.55);background:transparent;color:#fbf8ee;text-decoration:none;cursor:pointer;font:400 14.4px/1 "Hanken Grotesk",system-ui,sans-serif;letter-spacing:0;text-transform:none;transition:background .45s cubic-bezier(.16,1,.3,1),color .45s cubic-bezier(.16,1,.3,1),border-color .45s ease,opacity 1.3s ' + EASE + ',filter 1.5s ' + EASE + ',transform 1.5s ' + EASE + '}',
    '.mpeh-hero .pb--fill{background:#f7f4ee;border-color:#f7f4ee;color:#212121}',
    '.mpeh-hero .pb--line{border:2px solid #fbf8ee;padding:8.5px 21.6px;border-radius:1.3em}',
    '.mpeh-hero .pb--line:hover,.mpeh-hero .pb--line:focus-visible{background:#000;border-color:#000;color:#fbf8ee}',
    '.mpeh-hero .pb--fill:hover,.mpeh-hero .pb--fill:focus-visible{background:transparent;border-color:rgba(251,248,238,.55);color:#fbf8ee}',
    '.mpeh-hero .pb__in{position:relative;display:block;overflow:hidden;height:1.25em}',
    '.mpeh-hero .pb__row{display:flex;align-items:flex-end;gap:8px;height:1.25em;line-height:1.25em;white-space:nowrap;transition:transform .55s cubic-bezier(.16,1,.3,1)}',
    '.mpeh-hero .pb__row+.pb__row{position:absolute;left:0;top:0;transform:translateY(110%)}',
    '.mpeh-hero .pb:hover .pb__row,.mpeh-hero .pb:focus-visible .pb__row{transform:translateY(-110%)}',
    '.mpeh-hero .pb:hover .pb__row+.pb__row,.mpeh-hero .pb:focus-visible .pb__row+.pb__row{transform:translateY(0)}',
    '.mpeh-hero .pb__row svg{width:9px;height:9px;margin-bottom:.3em;fill:currentColor}',
    // what stays on home reads light on the dark painting
    'html.' + ON + ' .nav-item,html.' + ON + ' .js-footer-cr{color:#fbf8ee!important}',
    // the M PRIME | INTERIORS logo (drawn in the site's dark ink) in the same light colour
    'html.' + ON + ' svg.mp-logo,html.' + ON + ' svg.mp-logo *{color:#fbf8ee!important;fill:#fbf8ee!important}',
    // Book a consultation: on the dark painting its hover text is white (it was dark on its dark fill)
    'html.' + ON + ' .js-rebrand-btn .btn__text--cloned{color:#fbf8ee!important}',
    '@media (max-width:767px){.mpeh-hero__line{font-size:14px;max-width:320px}.mpeh-hero__label{font-size:11px}}',
    '@media (prefers-reduced-motion:reduce){.mpeh-r{filter:none!important;transform:none!important}.mpeh__img{animation:none}}',
  ].join('');
  document.head.appendChild(css);

  // the liquid: turbulence that drifts, and a displacement whose strength follows the pointer
  var svgNS = 'http://www.w3.org/2000/svg';
  var defs = document.createElementNS(svgNS, 'svg');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  defs.innerHTML = '<filter id="mpeh-liquid" x="-10%" y="-20%" width="120%" height="140%" color-interpolation-filters="sRGB">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.011 0.028" numOctaves="2" seed="4" result="t"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="t" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
  var turb = defs.querySelector('feTurbulence'), disp = defs.querySelector('feDisplacementMap');

  var arrow = '<svg aria-hidden="true"><use href="/assets/images/svgsprite.svg#arrow"></use></svg>';
  var pill = function (t, plain) { var r = '<span class="pb__row">' + t + (plain ? '' : arrow) + '</span>'; return '<span class="pb__in">' + r + r + '</span>'; };
  var words = function (html, d0, step) {   // each word its own span, for the reveal
    var i = 0;
    return html.split('<br>').map(function (line) {
      return line.split(' ').map(function (w) { return '<span class="mpeh-w mpeh-r" style="--d:' + (d0 + step * i++).toFixed(2) + 's">' + w + '</span>'; }).join(' ');
    }).join('<br>');
  };

  var bg = document.createElement('div');
  bg.className = 'mpeh';
  bg.setAttribute('aria-hidden', 'true');
  bg.innerHTML = '<div class="mpeh__img"></div><div class="mpeh__shade"></div><div class="mpeh__grain"></div>';

  var hero = document.createElement('section');
  hero.className = 'mpeh-hero';
  hero.setAttribute('aria-label', 'M Prime Interiors');
  hero.innerHTML =
    '<p class="mpeh-hero__label mpeh-r" style="--d:.1s">M Prime Interiors</p>' +
    '<h2 class="mpeh-hero__title">' + words('What remains<br>is how it felt', 0.25, 0.11) + '</h2>' +
    '<p class="mpeh-hero__line mpeh-r" style="--d:1s">Trends pass. Rooms that hold a life stay. We design interiors with a soul, for homes, workplaces and hotels.</p>' +
    '<div class="mpeh-hero__row">' +
      '<a data-audio-enter="audio.hover" class="pb pb--fill mpeh-r" style="--d:1.2s" href="/projects/" data-mpeh="projects">' + pill('View our projects') + '</a>' +
      '<a data-audio-enter="audio.hover" class="pb pb--line mpeh-r" style="--d:1.3s" href="/welcome/" data-router-disabled data-mpeh="residence">' + pill('Step inside the Residence', true) + '</a>' +
    '</div>';

  // View our projects: the site's own route to projects (its transition, under the painting until it is there)
  hero.querySelector('[data-mpeh="projects"]').addEventListener('click', function (e) {
    var H = window.store && window.store.Highway;
    if (H && !H.running) { e.preventDefault(); e.stopPropagation(); H.redirect(location.origin + '/projects/'); }
  });

  /* ---- the liquid title ---- */
  var title = hero.querySelector('.mpeh-hero__title');
  var amount = 0, goal = 0, lastX = 0, lastY = 0, t0 = performance.now(), liquidRaf = 0, teaseUntil = 0;
  function liquid(now) {
    amount += (goal - amount) * 0.08;
    goal *= now < teaseUntil ? 0.985 : 0.92;                   // it settles when the pointer stops (slowly while it plays by itself)
    var t = (now - t0) / 1000;
    turb.setAttribute('baseFrequency', (0.011 + 0.003 * Math.sin(t * 0.7)).toFixed(4) + ' ' + (0.028 + 0.006 * Math.cos(t * 0.5)).toFixed(4));
    disp.setAttribute('scale', amount.toFixed(2));
    if (amount > 0.05 || goal > 0.05) liquidRaf = requestAnimationFrame(liquid);
    else { liquidRaf = 0; disp.setAttribute('scale', '0'); title.classList.remove('is-liquid'); }
  }
  title.addEventListener('pointermove', function (e) {
    var speed = Math.min(60, Math.hypot(e.clientX - lastX, e.clientY - lastY));
    lastX = e.clientX; lastY = e.clientY;
    goal = Math.min(22, Math.max(goal, 6 + speed * 0.5));
    title.classList.add('is-liquid');
    if (!liquidRaf) liquidRaf = requestAnimationFrame(liquid);
  });
  title.addEventListener('pointerenter', function (e) { lastX = e.clientX; lastY = e.clientY; goal = Math.max(goal, 10); title.classList.add('is-liquid'); if (!liquidRaf) liquidRaf = requestAnimationFrame(liquid); });
  // a few seconds after home is shown, the title ripples once by itself, as a hint that it is alive
  var teaseTimers = [];
  function tease() {
    teaseTimers.forEach(clearTimeout);
    var pulse = function (g) { if (!root.classList.contains(ON)) return; goal = Math.max(goal, g); title.classList.add('is-liquid'); if (!liquidRaf) liquidRaf = requestAnimationFrame(liquid); };
    // about five seconds of slow ripples, swelling and easing, before the title settles
    teaseTimers = [setTimeout(function () { teaseUntil = performance.now() + 5200; pulse(18); }, 2900), setTimeout(function () { pulse(16); }, 4300), setTimeout(function () { pulse(13); }, 5700), setTimeout(function () { pulse(10); }, 7000)];
  }

  /* ---- life: a few birds across the sky (with their song), and small butterflies over the garden ---- */
  var life = (function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cv = document.createElement('canvas');
    cv.className = 'mpeh__life';
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    var cx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, raf = 0, last = 0, running = false;
    var px = -9999, py = -9999;   // the pointer: butterflies keep a little away from it
    window.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', function () { if (running) size(); });
    var rnd = function (a, b) { return a + Math.random() * (b - a); };

    /* birds: a loose flock of 2 to 5 crossing the upper sky, silhouettes against the moonlight */
    var flock = [], nextFlock = 0;
    function newFlock(now) {
      var n = 2 + Math.floor(Math.random() * 4), dir = Math.random() < 0.5 ? 1 : -1;
      var y0 = rnd(0.08, 0.3) * H, speed = rnd(55, 85), size = rnd(0.8, 1.25);
      flock = [];
      for (var i = 0; i < n; i++) {
        flock.push({
          x: dir > 0 ? -60 - i * rnd(26, 46) : W + 60 + i * rnd(26, 46), y: y0 + rnd(-26, 26) + i * rnd(-6, 10),
          v: speed * rnd(0.92, 1.08) * dir, s: size * rnd(0.75, 1.15) * Math.min(1.3, W / 1200 + 0.35),
          ph: rnd(0, 6.28), rate: rnd(7.5, 9.5), bob: rnd(0, 6.28), glide: 0,
        });
      }
      song.flock(n);
    }
    function drawBird(b, t) {
      // wings flap, and now and then the bird glides with them held out
      if (b.glide > 0) b.glide -= 1 / 60; else if (Math.random() < 0.004) b.glide = rnd(0.6, 1.4);
      var flap = b.glide > 0 ? 0.25 : Math.sin(b.ph + t * b.rate);
      var s = 12 * b.s, up = flap * 7.5 * b.s;
      var y = b.y + Math.sin(t * 1.3 + b.bob) * 4;
      cx.save(); cx.translate(b.x, y); if (b.v < 0) cx.scale(-1, 1);
      cx.beginPath();
      cx.moveTo(-s, -up);
      cx.quadraticCurveTo(-s * 0.45, -up * 0.2 - 2 * b.s, 0, 0);
      cx.quadraticCurveTo(s * 0.45, -up * 0.2 - 2 * b.s, s, -up);
      cx.quadraticCurveTo(s * 0.45, -up * 0.2 + 0.4 * b.s, 0, 1.6 * b.s);
      cx.quadraticCurveTo(-s * 0.45, -up * 0.2 + 0.4 * b.s, -s, -up);
      cx.fillStyle = 'rgba(22,16,12,.82)';
      cx.fill();
      cx.restore();
    }

    /* butterflies: small, pale and warm, drifting over the garden in the lower half */
    var COLORS = [['#f3e6c4', '#d9b56c'], ['#efd2c9', '#c98d7b'], ['#dfe6ef', '#9fb2c8'], ['#f6efe1', '#c9a46a'], ['#e9dcf0', '#a993b9']];
    var BUTTERFLIES = 0;   // off for now (they were 6): set back to 6 to bring them back
    var hush = 0;
    function hushSiteMusic() {
      try { var A = window.store && window.store.Audio; if (A && A.isPlaying('audio.backing')) A.stop('audio.backing'); } catch (e) {}
    }
    var flies = [];
    function newFly(i) {
      var c = COLORS[i % COLORS.length];
      return { x: rnd(0.08, 0.92) * W, y: rnd(0.55, 0.92) * H, vx: 0, vy: 0, a: rnd(0, 6.28), s: rnd(0.75, 1.15), ph: rnd(0, 6.28), rate: rnd(15, 21), seed: rnd(0, 100), c1: c[0], c2: c[1], rest: 0 };
    }
    function drawFly(f, t, dt) {
      // a wandering heading, a soft pull back towards the garden, and a little fright when the pointer is near
      f.a += (Math.sin(t * 0.7 + f.seed) * 1.6 + Math.sin(t * 2.3 + f.seed * 2) * 0.9) * dt;
      var sp = 34 * f.s;
      var ax = Math.cos(f.a) * sp, ay = Math.sin(f.a) * sp * 0.7 + Math.sin(t * 3 + f.seed) * 14;
      var ty = 0.74 * H; ay += (ty - f.y) * 0.08;
      if (f.x < 0.05 * W) ax += 40; if (f.x > 0.95 * W) ax -= 40;
      var dx = f.x - px, dy = f.y - py, d2 = dx * dx + dy * dy;
      if (d2 < 140 * 140) { var k = (1 - Math.sqrt(d2) / 140) * 260; ax += dx / Math.sqrt(d2 + 1) * k; ay += dy / Math.sqrt(d2 + 1) * k; }
      f.vx += (ax - f.vx) * Math.min(1, dt * 2.5); f.vy += (ay - f.vy) * Math.min(1, dt * 2.5);
      f.x += f.vx * dt; f.y += f.vy * dt;
      var open = Math.abs(Math.sin(f.ph + t * f.rate));   // wings: open, closed, open
      var r = 6.8 * f.s;
      cx.save();
      cx.translate(f.x, f.y);
      cx.rotate(Math.atan2(f.vy, f.vx) * 0.25);
      cx.shadowColor = f.c1; cx.shadowBlur = 6;
      cx.globalAlpha = 0.92;
      for (var side = -1; side <= 1; side += 2) {
        cx.save(); cx.scale(side * (0.18 + 0.82 * open), 1);
        cx.fillStyle = f.c1;
        cx.beginPath(); cx.ellipse(r * 0.75, -r * 0.45, r * 0.85, r * 0.62, -0.5, 0, 6.283); cx.fill();   // forewing
        cx.fillStyle = f.c2;
        cx.beginPath(); cx.ellipse(r * 0.55, r * 0.42, r * 0.55, r * 0.45, 0.6, 0, 6.283); cx.fill();    // hindwing
        cx.restore();
      }
      cx.shadowBlur = 0; cx.globalAlpha = 1;
      cx.fillStyle = 'rgba(40,30,22,.9)';
      cx.beginPath(); cx.ellipse(0, 0, r * 0.14, r * 0.7, 0, 0, 6.283); cx.fill();
      cx.restore();
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      var t = now / 1000;
      cx.clearRect(0, 0, W, H);
      // birds
      if (!flock.length && now > nextFlock) newFlock(now);
      var out = 0;
      for (var i = 0; i < flock.length; i++) {
        var b = flock[i]; b.x += b.v * dt; drawBird(b, t);
        if ((b.v > 0 && b.x > W + 80) || (b.v < 0 && b.x < -80)) out++;
      }
      if (flock.length && out === flock.length) { flock = []; nextFlock = now + rnd(5000, 12000); }
      // butterflies
      for (var j = 0; j < flies.length; j++) drawFly(flies[j], t, dt);
    }
    return {
      el: cv,
      start: function () {
        if (running || reduce) return;
        running = true; size();
        flies = []; for (var i = 0; i < BUTTERFLIES; i++) flies.push(newFly(i));
        flock = []; nextFlock = performance.now() + 1200;   // the first birds come by soon after home is shown
        last = 0; raf = requestAnimationFrame(frame);
        song.start();
        // one soundtrack on home: the birdsong. The site's own music (audio.backing) is held while home is shown and
        // comes back on the next page (the engine starts it again there).
        clearInterval(hush); hush = setInterval(hushSiteMusic, 400); hushSiteMusic();
      },
      stop: function () { running = false; cancelAnimationFrame(raf); raf = 0; song.stop(); clearInterval(hush); hush = 0; },
    };
  })();

  /* ---- birdsong: a forest birds ambience (Mixkit, free licence; /assets/audio/forest-birds.webm), looped softly
     while home is shown. It fades in and out. A browser only allows sound after a click or a key on the page: until
     then it waits. The site's sound button turns it off and on. ---- */
  var song = (function () {
    var SRC = '/assets/audio/forest-birds.webm', VOL = 0.5;
    var ctx = null, out = null, buffer = null, loading = null, node = null, on = false, muted = false, wantStart = false;
    function make() {
      if (ctx) return ctx;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
      return ctx;
    }
    function load() {
      if (buffer || loading) return loading;
      loading = fetch(SRC).then(function (r) { return r.arrayBuffer(); })
        .then(function (b) { return new Promise(function (res, rej) { ctx.decodeAudioData(b, res, rej); }); })
        .then(function (d) { buffer = d; return d; })
        .catch(function () { loading = null; });
      return loading;
    }
    function play() {
      if (!on || node || !buffer) return;
      node = ctx.createBufferSource(); node.buffer = buffer; node.loop = true;
      node.connect(out); node.start(0, Math.random() * Math.max(0, buffer.duration - 20));   // not always from the same bird
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(muted ? 0 : VOL, ctx.currentTime, 1.2);   // a slow fade in
    }
    function unlock() {
      if (!wantStart || !make()) return;
      if (ctx.state === 'suspended') ctx.resume();
      on = true;
      var p = load(); if (p) p.then(play); else play();
    }
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, unlock, { passive: true }); });
    // the site's sound button
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.js-mute')) { muted = !muted; if (out) out.gain.setTargetAtTime(muted ? 0 : (node ? VOL : 0), ctx.currentTime, 0.3); }
    }, true);
    return {
      start: function () {
        wantStart = true;
        // arriving from another page by a click, the page may already be allowed to play
        if (navigator.userActivation && navigator.userActivation.hasBeenActive) unlock();
      },
      stop: function () {   // leaving home: fade out, then stop
        wantStart = false; on = false;
        if (!node) return;
        var n = node; node = null;
        out.gain.cancelScheduledValues(ctx.currentTime);
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
        setTimeout(function () { try { n.stop(); } catch (e) {} }, 1800);
      },
      flock: function () {},   // (the ambience already has the birds in it)
    };
  })();

  /* ---- showing home, and leaving it ---- */
  function mount() {
    if (!defs.isConnected) document.body.appendChild(defs);
    if (!life.el.isConnected) bg.appendChild(life.el);   // over the painting and its shade
    if (!bg.isConnected) document.body.appendChild(bg);
    if (!hero.isConnected) document.body.appendChild(hero);
  }
  function reveal() {
    root.classList.remove(IN);
    void hero.offsetWidth;   // start the reveal again from blurred
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add(IN); }); });
  }
  var leaveTimer = 0, shown = false;   // shown: the reveal has run for this visit to home
  // Between home and Contact the site has its own entrance: the camera moves from the room to the contact page and
  // back. That walk is shown (the painting steps aside for it); every other page change stays under the painting.
  var lastPath = location.pathname, arriveTimer = 0;
  var isContact = function (p) { return (p || '').indexOf('/contact') === 0; };
  function showHome() {
    clearInterval(leaveTimer); leaveTimer = 0;
    root.classList.remove(LEAVING);
    root.classList.add(ON);
    mount();
    if (!shown) { shown = true; reveal(); tease(); life.start(); }
  }
  function sync() {
    var path = location.pathname, from = lastPath;
    lastPath = path;
    var home = path === '/';
    if (home) {
      clearInterval(arriveTimer); arriveTimer = 0;
      var H = window.store && window.store.Highway;
      if (isContact(from) && H && H.running) {
        // back from Contact: let the site's entrance play, then the painting fades in over the room
        root.classList.remove(ON, LEAVING);
        var since = performance.now();
        arriveTimer = setInterval(function () {
          var R = window.store && window.store.Highway;
          if (location.pathname !== '/') { clearInterval(arriveTimer); arriveTimer = 0; return; }
          if (!R || !R.running || performance.now() - since > 9000) { clearInterval(arriveTimer); arriveTimer = 0; showHome(); }
        }, 100);
        return;
      }
      showHome();
      return;
    }
    if (!root.classList.contains(ON)) return;
    shown = false;
    life.stop(); teaseTimers.forEach(clearTimeout);
    root.classList.remove(ON, IN);
    if (isContact(path)) return;   // to Contact: the painting fades and the site's own entrance carries on in view
    // leaving home for any other page: the painting covers the page while the router runs its transition, then fades away
    root.classList.add(LEAVING);
    var since2 = performance.now();
    clearInterval(leaveTimer);
    leaveTimer = setInterval(function () {
      var H2 = window.store && window.store.Highway;
      var done = !H2 || !H2.running;
      if ((done && performance.now() - since2 > 300) || performance.now() - since2 > 8000) {
        clearInterval(leaveTimer); leaveTimer = 0;
        bg.style.transition = 'opacity .9s ' + EASE;
        bg.style.opacity = '0';
        setTimeout(function () { root.classList.remove(LEAVING); bg.style.transition = ''; bg.style.opacity = ''; }, 950);
      }
    }, 100);
  }
  // the site's router changes pages without a reload: follow the address
  ['pushState', 'replaceState'].forEach(function (k) {
    var orig = history[k];
    history[k] = function () { var r = orig.apply(this, arguments); setTimeout(sync, 0); return r; };
  });
  window.addEventListener('popstate', sync);
  if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync);
})();
