/*
 * Gets every 3D scene of The Symphony of Spaces ready on the graphics card before it is needed.
 *
 * The engine builds a scene's shaders, shadows and textures the first time it draws that scene. For the heavier scenes
 * (chapter four's second part, the ending) that froze the page for one to three seconds mid-story, and the voice and
 * music stuttered with it. Here each scene is drawn once, off-screen and invisibly, ahead of time: one scene at a time,
 * while the intro screen waits for Enter. Any left when Enter is pressed are done during chapter title cards, which are
 * quiet moments. The scene on screen is never touched.
 */
(function () {
  // the heaviest first, so the worst freezes are gone even if Enter comes quickly
  var ORDER = ['chapter-four-two', 'outro-one', 'outro-two', 'chapter-three', 'chapter-four-one', 'chapter-two-two',
    'chapter-card', 'chapter-two-one', 'chapter-one'];
  var done = {}, started = false, target = null;

  function store() { return window.__mpStore; }
  function ready() {
    var S = store();
    if (!S || !S.WebGL || !S.WebGL.renderer || !S.WebGL.scenes) return false;
    // every scene built (each has its camera), and the heavy scenes' background targets made
    return ORDER.every(function (n) { var s = S.WebGL.scenes[n]; return s && (s.activeCamera || s.camera); }) &&
      !!S.WebGL.scenes['chapter-four-two'].backgroundRenderTarget && !!S.WebGL.scenes['outro-one'].backgroundRenderTarget;
  }
  function onIntro() {
    var b = document.querySelector('.js-enter-experience');
    return !started && !!b && b.offsetParent !== null;
  }
  function titleCardShowing() {
    var cards = document.querySelectorAll('.js-chapter-title-card');
    for (var i = 0; i < cards.length; i++) {
      var cs = getComputedStyle(cards[i]);
      if (cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.5) return true;
    }
    return false;
  }

  function warm(name) {
    var S = store(), W = S.WebGL, R = W.renderer, s = W.scenes[name];
    if (!s || s === W.activeScene) return; // on screen already: the engine has built it
    var cam = s.activeCamera || s.camera;
    if (!cam) return;
    var RT = null;
    for (var k0 in W.scenes) if (W.scenes[k0].backgroundRenderTarget) { RT = W.scenes[k0].backgroundRenderTarget; break; }
    if (!RT && !target) return; // try again later
    done[name] = true;
    var prevTarget = R.getRenderTarget(), prevShadow = R.shadowMap.enabled, prevAuto = R.shadowMap.autoUpdate;
    try {
      if (!target) target = new RT.constructor(64, 64);
      // upload its textures
      s.traverse(function (o) {
        var m = o.material;
        (Array.isArray(m) ? m : [m]).forEach(function (mm) {
          if (!mm) return;
          for (var k in mm) { var v = mm[k]; if (v && v.isTexture && v.image) R.initTexture(v); }
        });
      });
      // build its shaders and draw it once, without and with shadows (the scene switches shadows on when it starts)
      [false, true].forEach(function (sh) {
        R.shadowMap.enabled = sh;
        R.shadowMap.autoUpdate = true;
        R.shadowMap.needsUpdate = true;
        R.compile(s, cam);
        R.setRenderTarget(target);
        R.render(s, cam);
      });
    } catch (e) {
      // a scene that cannot be prepared here is simply built by the engine when it starts, as before
    } finally {
      R.setRenderTarget(prevTarget);
      R.shadowMap.enabled = prevShadow;
      R.shadowMap.autoUpdate = prevAuto;
    }
  }

  var readyAt = 0;
  function next() {
    if (!ready()) return void setTimeout(next, 300);
    // let the engine finish its own start-up first
    if (!readyAt) readyAt = performance.now();
    if (performance.now() - readyAt < 1500) return void setTimeout(next, 200);
    var left = ORDER.filter(function (n) { return !done[n]; });
    if (!left.length) { if (target) { target.dispose(); target = null; } return; }
    // before Enter: one scene at a time with a breath between; after Enter: only while a title card shows
    if (onIntro() || (started && titleCardShowing())) warm(left[0]);
    setTimeout(next, onIntro() ? 120 : 250);
  }

  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('.js-enter-experience')) started = true;
  }, true);
  setTimeout(next, 1000);
})();
