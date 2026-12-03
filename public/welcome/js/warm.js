/*
 * Warm-up for the next page. The Projects pages run the 3D engine, which needs its scripts, models, textures and
 * decoders (about 4 MB) before its loader lifts. Once the home page's own intro has finished and the browser is
 * idle, ask for those files at the lowest priority (<link rel="prefetch">), so "View our projects" opens from the
 * cache. Skipped on data-saver and slow connections; the audio is left out on phones and tablets.
 * The ?v= strings must match the ones the engine asks for (theme.js ft(): ?v=1792679771793).
 */
(function () {
  var c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ''))) return;
  var light = matchMedia('(max-width: 1024px), (pointer: coarse)').matches;
  var V = '?v=1792679771793';
  var A = '/assets/';
  var files = [
    '/projects/',
    A + 'scripts/vendor.js', A + 'scripts/theme.js?v=20261203b', A + 'scripts/manifest.js', A + 'scripts/home-decor.js?v=2',
    A + 'scripts/concierge.js?v=12', A + 'scripts/liquid-hover.js?v=3', A + 'scripts/text-reveal.js?v=1', A + 'scripts/site-lists.js',
    A + 'css/style.css', A + 'css/projects-tone.css', A + 'css/responsive.css?v=1',
    A + 'draco/draco_wasm_wrapper.js', A + 'draco/draco_decoder.wasm', A + 'basis/basis_transcoder.js', A + 'basis/basis_transcoder.wasm',
    A + 'models/home/room-1.glb', A + 'models/home/room-2.glb', A + 'models/home/chair.glb', A + 'models/home/pillows.glb',
    A + 'models/home/rocks.glb', A + 'models/home/table-3.glb', A + 'models/home/land-group.glb', A + 'models/home/grass-simple.glb',
    A + 'models/home/objectsData.glb' + V,
    A + 'models/project-menu/butterfly.glb' + V, A + 'models/project-menu/arch-dc.glb' + V, A + 'models/project-menu/floor-dc.glb' + V,
    A + 'images/home/skymap-tile.ktx2' + V, A + 'images/home/chair.ktx2' + V, A + 'images/home/pillows.ktx2' + V,
    A + 'images/home/rocks.ktx2' + V, A + 'images/home/table.ktx2' + V, A + 'images/home/pearl-matcap.ktx2' + V,
    A + 'images/home/particles.ktx2' + V, A + 'images/home/ao.ktx2' + V, A + 'images/home/blade.jpg' + V,
    A + 'images/project-menu/arch.ktx2' + V, A + 'images/project-menu/sand-rotate.jpg' + V,
    A + 'images/project-menu/butterfly-atlas-diffuse-1.png' + V, A + 'images/project-menu/butterfly-atlas-normal-1.png' + V,
    A + 'images/matcap-white.png' + V, A + 'images/matcap-black.png' + V, A + 'images/project-model-matcap.png' + V,
    A + 'images/project-model-matcap-dark.png' + V, A + 'images/noise-small.png' + V, A + 'images/gradient-noise.jpg' + V,
    A + 'images/iri-32.png' + V, A + 'fonts/outfit/outfit-latin-400-normal.woff2', A + 'fonts/outfit/outfit-latin-500-normal.woff2'
  ];
  if (!light) files.push(A + 'audio/audio.webm' + V);

  var done = false;
  function warm() {
    if (done) return; done = true;
    files.forEach(function (href) {
      var l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; document.head.appendChild(l);
    });
  }
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 300); };
  // after the intro has landed (or straight away if there is none), then when the browser is idle
  function arm() { idle(warm, { timeout: 4000 }); }
  if (document.body.classList.contains('mp-landed') || !document.getElementById('mpIntro')) arm();
  else new MutationObserver(function (m, o) { if (document.body.classList.contains('mp-landed')) { o.disconnect(); arm(); } })
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  // a hand on the Projects button starts it at once
  document.addEventListener('pointerover', function (e) { if (e.target.closest && e.target.closest('a[href^="/projects"]')) warm(); }, { passive: true });
})();
