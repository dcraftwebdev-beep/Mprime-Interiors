/*
 * homev4 only:
 *   - Arrival: after Enter the camera settles slowly into the room (the lens eases from a little closer to the
 *     room's own view over about 4 s), so going in feels like stepping through the door.
 *   - Maya, the assistant, is hidden here.
 *   - The living room headline is smaller and white (home-decor.js); its button keeps the engine's light pill.
 * To take out: remove the v4-polish.js script from components/roomHead.tsx.
 */
(function () {
  if (!/^\/homev4/.test(location.pathname) || window.__mpV4Polish) return;
  window.__mpV4Polish = true;
  var root = document.documentElement;
  root.classList.add('mp-v4');

  var css = document.createElement('style');
  css.textContent = 'html.mp-v4 .mpc{display:none!important}' +
    // the living room button waits for the headline's reveal, then fades up
    'html.mp-v4-hold .js-view-projects-btn{opacity:0!important}html.mp-v4 .js-view-projects-btn{transition:opacity 1.2s cubic-bezier(.22,1,.36,1)}';
  document.head.appendChild(css);

  // Enter has been clicked once the engine's loader starts to fade
  function loaderGone() {
    var l = document.querySelector('.js-loader');
    if (document.querySelector('.mpl.is-out')) return true; // the opening loader has handed over to the room
    if (document.querySelector('.mpl')) return false;
    return l && parseFloat(getComputedStyle(l).opacity) < 0.9 && !root.classList.contains('mp-room-wait');
  }

  var arrive = null;
  function startArrival() {
    var S = window.store, H = S && S.HomeContact, cam = H && H.camera;
    if (!cam || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var from = 1.08, t0 = performance.now(), DUR = 3400;
    arrive = function (now) {
      var walk = window.__mpWalk && window.__mpWalk();
      if (walk && (walk.to || walk.stop !== 'room')) { cam.zoom = 1; cam.updateProjectionMatrix(); arrive = null; return; } // the walk owns the lens
      var k = Math.min(1, (now - t0) / DUR), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; // eased in and out
      cam.zoom = from + (1 - from) * e; cam.updateProjectionMatrix();
      if (k >= 1) arrive = null;
    };
    cam.zoom = from; cam.updateProjectionMatrix();
  }

  // The living room's headline reveal (the engine's fluid dissolve-in, then the button) plays at the moment of entry,
  // which now happens unseen behind the loader. Hold it at nothing from entry, and play it again once the room shows:
  // the words fade in and sweep clear over about 3 s, then the button rises in.
  var textHold = null;
  window.addEventListener('mp:enter', function () {
    var S = window.store, H = S && S.HomeContact, u = H && H.homeTextMesh && H.homeTextMesh.material.uniforms;
    if (!u || !S.RAFCollection) return;
    root.classList.add('mp-v4-hold');
    var op = 0, pr = 0;
    textHold = { u: u, H: H, set: function (o, p) { op = o; pr = p; } };
    // set inside the engine's own frame, so the engine's own reveal (still running) cannot show through
    S.RAFCollection.add(function () { if (textHold) { u.uOpacity.value = op; u.uProgress.value = pr; } }, 98.8);
  });
  window.addEventListener('mp:reveal', function () {
    if (!textHold) return;
    var t = textHold, start = performance.now() + 500; // the room shows first, then its words
    var swept = false;
    (function step(now) {
      var k = Math.max(0, now - start);
      if (k > 0 && !swept) { swept = true; try { t.H.textFluidSim.tweenMousePos({ x: 0, y: 1 }, { x: 1, y: 0 }, 3.2, 'power4.out'); } catch (e) {} }
      var o = Math.min(1, k / 1000), p = 1 - Math.pow(1 - Math.min(1, k / 3200), 4);
      t.set(o * o * (3 - 2 * o), p);
      if (k > 1300) root.classList.remove('mp-v4-hold');
      if (k < 3200) requestAnimationFrame(step); else { t.set(1, 1); setTimeout(function () { textHold = null; }, 50); }
    })(performance.now());
  });

  // with the opening loader: hold the lens a little closer while the engine's own entry runs behind the picture
  // (mp:enter), then glide out to the room's view as the picture dissolves (mp:reveal)
  var entered = false, byLoader = !!document.querySelector('.mpl') || !!window.__mpV4Loader;
  window.addEventListener('mp:enter', function () { var H = window.store && window.store.HomeContact; if (H && H.camera) { H.camera.zoom = 1.08; H.camera.updateProjectionMatrix(); } });
  window.addEventListener('mp:reveal', function () { if (!entered) { entered = true; startArrival(); requestAnimationFrame(tick); } });
  function tick(now) {
    if (!entered && !byLoader && loaderGone()) { entered = true; startArrival(); }
    if (arrive) arrive(now);
    if (!entered || arrive) requestAnimationFrame(tick);
  }
  tick(performance.now());
})();
