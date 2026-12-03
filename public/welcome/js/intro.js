/*
 * The logo intro, on the home page's first paint: the house + MP mark draws itself from nothing (every outline at once, all
 * closing together), fills with copper as the lines fade, a light sweeps across it, "M PRIME" closes in letter by letter,
 * then the mark flies to its place in the header (#hdrMark) and the hero comes up behind it.
 * The whole sequence runs on one requestAnimationFrame clock, so a tab opened in the background starts it only when seen.
 * It also waits for the hero's first picture before flying, so the page never opens on an empty screen.
 */
(function () {
  var intro = document.getElementById('mpIntro');
  if (!intro) return;
  var body = document.body;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hdrMark = document.getElementById('hdrMark');
  var markEl = intro.querySelector('.mpi__mark'), fillEl = intro.querySelector('.mpi__fill'), drawG = intro.querySelector('.mpi__draw');
  // the order (ms): the outlines draw, then the metal fills in as they fade, the shine and the word, then the flight
  var T = { draw: 1900, fill0: 1950, fill1: 2750, line0: 2250, line1: 2850, shine: 2700, word: 2750, end: 4200 };
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var inOut2 = function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  var sine = function (t) { return (1 - Math.cos(Math.PI * t)) / 2; };

  // the hero's first picture: the flight waits for it (never more than 8 s)
  var heroImg = document.querySelector('#buildHero .bh__before img');
  var heroReady = new Promise(function (res) {
    if (!heroImg) return res();
    setTimeout(res, 8000);
    if (heroImg.complete && heroImg.naturalWidth) return res();
    heroImg.addEventListener('load', res, { once: true }); heroImg.addEventListener('error', res, { once: true });
  });

  var done = false;
  function reveal() { body.classList.remove('mp-introing'); body.classList.add('mp-revealed'); }
  function finish() {
    if (done) return; done = true;
    fillEl.style.fillOpacity = '1'; drawG.style.opacity = '0';
    // FLIP: the mark flies to the header mark's place and size
    var from = markEl.getBoundingClientRect(), to = hdrMark ? hdrMark.getBoundingClientRect() : null;
    intro.classList.add('is-fill', 'is-word', 'is-fly');
    if (to && to.width) {
      var s = to.width / from.width;
      var dx = (to.left + to.width / 2) - (from.left + from.width / 2), dy = (to.top + to.height / 2) - (from.top + from.height / 2);
      markEl.style.transform = 'translate(' + dx + 'px, ' + dy + 'px) scale(' + s + ')';
    }
    reveal();
    setTimeout(function () { body.classList.add('mp-landed'); intro.classList.add('is-gone'); }, 900);
  }

  // the drawing lines: a copy of each outline, dashed to its full length and pushed out of sight, then run back to 0;
  // under each, the same line wider and faint for the glow (cheaper than an SVG blur on every frame)
  var lines = [];
  Array.prototype.forEach.call(document.querySelectorAll('#mp-mark-paths path'), function (p) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', p.getAttribute('d')); drawG.appendChild(el);
    var L = el.getTotalLength();
    el.style.strokeDasharray = L + ' ' + (L + 1); el.style.strokeDashoffset = String(L + .5);
    var gl = el.cloneNode(); gl.setAttribute('class', 'gl'); drawG.insertBefore(gl, drawG.firstChild);
    lines.push({ el: el, L: L }, { el: gl, L: L });
  });

  if (reduce) { intro.classList.add('is-gone'); reveal(); body.classList.add('mp-landed'); return; }

  var t0 = null, closed = false, shone = false, worded = false;
  function tick(now) {
    if (t0 === null) { t0 = now; intro.classList.add('is-glow'); }
    var el = now - t0, e = inOut2(clamp01(el / T.draw));
    if (!closed) {
      for (var i = 0; i < lines.length; i++) lines[i].el.style.strokeDashoffset = String((lines[i].L + .5) * (1 - e));
      if (e >= 1) { lines.forEach(function (o) { o.el.style.strokeDasharray = 'none'; }); closed = true; }
    }
    fillEl.style.fillOpacity = String(sine(clamp01((el - T.fill0) / (T.fill1 - T.fill0))));
    drawG.style.opacity = String(1 - sine(clamp01((el - T.line0) / (T.line1 - T.line0))));
    if (!shone && el >= T.shine) { shone = true; intro.classList.add('is-shine'); }
    if (!worded && el >= T.word) { worded = true; intro.classList.add('is-word'); }
    if (el >= T.end) { heroReady.then(finish); return; }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
