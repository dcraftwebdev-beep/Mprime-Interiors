/*
 * The build: the home page opens on the bare plot behind the house. "See it built" (or a scroll or swipe down) plays
 * the build film on a canvas, from its own frames, and the words change to the finished garden. When the film ends,
 * "Explore our 360 view" comes up in the centre; it alone hands over to the Residence (js/approach.js waits on
 * window.__mpBuild).
 *
 * Frames: build/f-000.webp … f-079.webp (1280 px) and, for phones, tablets and data-saver, build/m/ (every second
 * frame, 720 px). The stills are the film's first and last frames.
 * A classic script loaded before the modules, so the promise is there before approach.js runs.
 */
(function () {
  var hero = document.getElementById('buildHero');
  if (!hero) { window.__mpBuild = Promise.resolve(); return; }
  var resolveBuild;
  window.__mpBuild = new Promise(function (r) { resolveBuild = r; });
  document.body.classList.add('has-build');

  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var light = matchMedia('(max-width: 1024px), (pointer: coarse)').matches || !!(navigator.connection && navigator.connection.saveData);
  var ALL = 80, idx = [];
  if (light) { for (var i = 0; i < ALL; i += 2) idx.push(i); if (idx[idx.length - 1] !== ALL - 1) idx.push(ALL - 1); }
  else for (var j = 0; j < ALL; j++) idx.push(j);
  var src = function (k) { var n = String(idx[k]).padStart(3, '0'); return 'build/' + (light ? 'm/' : '') + 'f-' + n + '.webp?v=1'; };
  var N = idx.length;

  var cv = hero.querySelector('.bh__film'), cx = cv.getContext('2d');
  var rowA = hero.querySelector('.bh__row--a'), play = hero.querySelector('.bh__play'), go360 = hero.querySelector('.bh__view');
  var imgs = new Array(N), loaded = 0;

  // the frames: the first and last at once, the rest in order; the line under the note fills as they arrive
  var allIn = new Promise(function (done) {
    var order = [0, N - 1]; for (var k = 1; k < N - 1; k++) order.push(k);
    var at = 0, running = 0;
    var next = function () {
      while (running < 4 && at < order.length) {
        (function (k) {
          running++;
          var im = new Image(); im.decoding = 'async'; im.src = src(k);
          var fin = function () { imgs[k] = im; loaded++; running--; rowA.style.setProperty('--l', (loaded / N).toFixed(3)); if (loaded === N) done(); else next(); };
          (im.decode ? im.decode() : Promise.resolve()).then(fin, fin);
        })(order[at++]);
      }
    };
    next();
  }).then(function () { rowA.classList.add('is-ready'); });

  function size() { var dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); }
  size(); addEventListener('resize', function () { size(); draw(cur); });
  var cur = 0;
  function draw(f) {
    var im = imgs[Math.max(0, Math.min(N - 1, Math.round(f)))];
    if (!im || !im.naturalWidth) return;
    var s = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    cx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
  }

  var busy = false;
  function build() {
    if (busy || hero.classList.contains('is-built')) return;
    busy = true; play.classList.add('is-waiting');
    allIn.then(function () {
      play.classList.remove('is-waiting');
      draw(0); hero.classList.add('is-film', 'is-playing');
      var ms = reduced ? 400 : 5200, t0 = performance.now();
      return new Promise(function (done) {
        (function tick(now) {
          var k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          cur = (N - 1) * (reduced ? k : k * 0.25 + e * 0.75); draw(cur);
          if (k < 1) requestAnimationFrame(tick); else done();
        })(t0);
      });
    }).then(function () { hero.classList.remove('is-playing'); hero.classList.add('is-built'); busy = false; });
  }
  var left = false;
  function to360() {
    if (left || busy) return;
    left = true;
    hero.classList.add('is-leaving');
    document.body.classList.remove('has-build');
    resolveBuild();
    setTimeout(function () { hero.remove(); }, 1300);
  }
  play.addEventListener('click', build);
  go360.addEventListener('click', to360);

  // a scroll, swipe or arrow key down plays the build; after that only the button opens the 360
  var down = function () { if (!hero.classList.contains('is-built')) build(); };
  addEventListener('wheel', function (e) { if (left) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.deltaY > 8) down(); }, { passive: false, capture: true });
  var ty = null;
  addEventListener('touchstart', function (e) { if (!left) ty = e.touches[0].clientY; }, { passive: true, capture: true });
  addEventListener('touchmove', function (e) { if (left) return; e.stopImmediatePropagation(); if (ty != null && ty - e.touches[0].clientY > 40) { ty = null; down(); } }, { passive: true, capture: true });
  addEventListener('keydown', function (e) {
    if (left || e.target !== document.body) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); down(); }
  }, true);

  // reduced motion: open on the finished garden
  if (reduced) hero.classList.add('is-built');
})();
