/*
 * Home room dressing (loaded after the engine on every engine page, see components/LegacyScripts.tsx).
 *
 *   - The floor: the water is gone. The engine's floor plane keeps its place, size and baked shadows, but is drawn
 *     as large tiles in the room's own blush colour, with fine grout, a slight tone from tile to tile and a soft
 *     honed sheen (a faint, blurred reflection; no ripples, no distortion, nothing that follows the cursor).
 *   - Two flower pots on the tiles: a tall vase of blossom branches beside the stairs on the left, and a wide bowl
 *     of lavender with broad leaves in the right foreground. They sway a little, as if in a breeze.
 *
 * Everything uses the engine's own three.js classes, taken from objects already in the scene.
 */
(function () {
  if (window.__mpHomeDecor) return;
  window.__mpHomeDecor = true;

  // ---- at the foot of a project page, scrolling on fills the progress line and plays the transition into the next
  //      project again (the round arrow under the title does the same with one click) ----
  window.__mpScrollToNext = true;

  // ---- on a first visit the engine places its 3D-drawn words (the project titles, "Next", the footer) before the web
  //      fonts and the page layout have settled, so they can sit away from the page (a later visit, fonts cached, is
  //      right). Once the fonts are in and the engine is ready, and again on each page change, it measures again. ----
  (function remeasure() {
    function nudge() { window.dispatchEvent(new Event('resize')); }
    function soon() { requestAnimationFrame(function () { nudge(); setTimeout(nudge, 450); setTimeout(nudge, 1400); }); }
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var ready = new Promise(function (r) { if (window.__mpReady) r(); else window.addEventListener('mp:ready', r, { once: true }); setTimeout(r, 15000); });
    Promise.all([fonts, ready]).then(soon);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', soon);
    var last = location.pathname;
    setInterval(function () { if (location.pathname !== last) { last = location.pathname; setTimeout(soon, 900); } }, 300);
  })();

  // ---- one project to the next (the scroll-to-the-end footer) takes the place of the project before it in the
  //      history, so Back returns to where the visitor came from (the projects list or the room), not to every
  //      project seen on the way ----
  (function projectChainHistory() {
    var inner = /^\/(projects|process)\/[^/?#]+\/?$/;
    var push = history.pushState;
    history.pushState = function (state, title, url) {
      try {
        var to = url != null ? new URL(String(url), location.href) : null;
        if (to && to.origin === location.origin && inner.test(location.pathname) && inner.test(to.pathname) && to.pathname !== location.pathname) {
          return history.replaceState.apply(history, arguments);
        }
      } catch (e) { /* fall through to a normal push */ }
      return push.apply(history, arguments);
    };
  })();

  // ---- the Riviera room's files, asked for at once (not after the engine has booted): the model as bytes, the
  //      eight textures decoded to ImageBitmaps off the main thread, so their upload no longer stalls the page ----
  // the model comes packed (riviera.v10.pack: gzipped, its triangle indices stored as steps; scripts/pack-riviera.mjs),
  // 6.9 MB instead of 22.5 MB. Browsers that cannot unzip in the page take the plain file.
  var ROOM_BIN = '/assets/models/home/riviera.bin?v=9';
  var ROOM_PACK = '/assets/models/home/riviera.v10.pack';
  var CAN_UNZIP = typeof DecompressionStream === 'function' && typeof Response === 'function';
  function unpack(ab) {
    var u8 = new Uint8Array(ab);
    // a gzip file starts 1f 8b; anything else has already been unzipped on the way here
    var zipped = u8[0] === 0x1f && u8[1] === 0x8b;
    var out = zipped ? new Response(new Blob([ab]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : Promise.resolve(ab);
    return out.then(function (buf) {
      var n = new DataView(buf).getUint32(0, true);
      var head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
      var base = 4 + n;
      head.geoms.forEach(function (g) {
        var IA = g.indexType === 5125 ? Uint32Array : g.indexType === 5123 ? Uint16Array : Uint8Array;
        var ix = new IA(buf, base + g.index, g.indexCount);
        for (var i = 1; i < ix.length; i++) ix[i] = ix[i] + ix[i - 1]; // the steps, added back up (wrapping in the array's width)
      });
      return buf;
    });
  }
  var ROOM_TEX = function (k) { return '/assets/images/home/riviera-tex' + k + '.webp?v=9'; };
  function roomFiles() {
    if (window.__mpRoomFiles) return window.__mpRoomFiles;
    var plain = function () { return fetch(ROOM_BIN).then(function (r) { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }); };
    var bin = CAN_UNZIP
      ? fetch(ROOM_PACK).then(function (r) { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(unpack)
          .catch(function (e) { console.warn('[home] packed room not used:', e); return plain(); })
      : plain();
    var tex = [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) {
      if (typeof createImageBitmap !== 'function') return Promise.resolve(null);
      return fetch(ROOM_TEX(k)).then(function (r) { if (!r.ok) throw Error(r.status); return r.blob(); })
        .then(function (b) { return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'default' }); })
        .catch(function () { return null; }); // falls back to the engine's own image loader
    });
    return (window.__mpRoomFiles = { bin: bin, tex: tex });
  }
  if (/^\/(step-inside|homev4)\//.test(location.pathname)) roomFiles();

  // ---- Enter during the room wait: the click is kept, and played the moment the room is ready ----
  (function keepEnter() {
    var root = document.documentElement, kept = null;
    document.addEventListener('click', function (e) {
      if (!root.classList.contains('mp-room-wait')) return;
      var b = e.target && e.target.closest && e.target.closest('.js-enter-btn, .js-enter-no-audio-btn');
      if (!b || !e.isTrusted) return;
      e.preventDefault(); e.stopImmediatePropagation();
      kept = b; root.classList.add('mp-room-queued');
    }, true);
    // when the wait ends, the held loader (see the wait CSS) fades away instead of vanishing
    var waiting = root.classList.contains('mp-room-wait');
    new MutationObserver(function () {
      var now = root.classList.contains('mp-room-wait');
      if (waiting && !now) { root.classList.add('mp-room-lift'); setTimeout(function () { root.classList.remove('mp-room-lift'); }, 900); }
      waiting = now;
      if (!kept || now) return;
      var b = kept; kept = null; root.classList.remove('mp-room-queued');
      setTimeout(function () { b.click(); }, 60);
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  })();

  (function wait() {
    var S = window.store, H = S && S.HomeContact;
    var ok = H && H.water && H.water.material && H.water.material.uniforms && H.land && H.land.material && H.container && H.ball;
    if (!ok) return void setTimeout(wait, 150);
    try { tiles(H); } catch (e) { console.warn('[home] floor not changed:', e); }
    try { refitHeadline(S, H); } catch (e) { console.warn('[home] headline not refitted:', e); }
    try { pots(S, H); } catch (e) { console.warn('[home] pots not added:', e); }
    var roomPage = /^\/(step-inside|homev4)\//.test(location.pathname);
    if (roomPage) [H.water, H.rocks, H.land, H.grass, H.homeRoom, H.ball, H.ballContainer, H.world].forEach(function (o) { if (o) o.visible = false; });
    (function lux(n) {
      var A = S.AssetLoader, r = H.homeRoom, top = H.container, shader = false;
      while (top && top.parent) top = top.parent;
      if (top) top.traverse(function (o) { if (!shader && o.material && o.material.type === 'ShaderMaterial') shader = true; });
      var ready = A && A.textureLoader && r && r.geometry && r.geometry.attributes && r.geometry.attributes.position && shader;
      if (!ready && n < 600) {
        if (roomPage && r) r.visible = false;
        return void setTimeout(function () { lux(n + 1); }, 100);
      }
      try { luxRoom(S, H); } catch (e) { console.warn('[home] new room not loaded:', e); }
    })(0);
  })();

  // ------------------------------------------------------------------ the Riviera room (every page but the main home)
  // M Prime's Riviera living room, from its own viewer (models/home/riviera.bin, images/home/riviera-tex*.webp): the
  // viewer's draw list and its own shaders, run inside this scene, so the room looks and moves as it does there: the
  // breeze in the sea, sail, linen and planting, drifting clouds, fish under the water, gulls over the bay and the
  // dappled sun on the wall. Its pointer play is here too: brush the floor or rug and the water ripples and mirrors the
  // room; hover or touch the cushions, upholstery, table, plants and lights and they answer, all with the viewer's own
  // code. Its colour, wall and vase options belong to the viewer and stay at the viewer's defaults. The room is set where
  // the engine's home camera stands, so the opening view is the room's own "Coastal living room" shot; the camera
  // path, headline, butterflies and the glide to Contact are the engine's own and unchanged.
  // Build the room's shaders without stopping the page. three.js would build them on the room's first frame and wait
  // for them; instead, read the exact shader text three.js makes (from a stand-in material it builds while the
  // graphics calls that would wait are stubbed out), hand that text to the browser's parallel compile, and keep the
  // room hidden until the compile reports done. The browser keeps the built program, so three.js then gets it at once.
  function bgCompile(meshes, done) {
    var S = window.store, H = S && S.HomeContact, R = S && S.Gl && S.Gl.renderer;
    var gl = R && R.getContext && R.getContext();
    var ext = gl && gl.getExtension('KHR_parallel_shader_compile');
    if (!ext || !H || !meshes.length || !meshes[0].parent) { done(); return; }
    var t0 = performance.now(), mats = [], kinds = {}, reps = [];
    meshes.forEach(function (m) {
      var mt = m.material; if (!mt) return;
      if (mats.indexOf(mt) < 0) mats.push(mt);
      var k = [mt.transparent, mt.side, mt.depthWrite, JSON.stringify(mt.defines || {}), mt.vertexShader.length, mt.fragmentShader.length].join('|');
      if (!kinds[k]) { kinds[k] = 1; reps.push(m); }
    });
    var P = Object.getPrototypeOf(gl), stubs = {}, texts = [], progs = [];
    var stub = {
      shaderSource: function (sh, src) { texts.push([P.getShaderParameter.call(gl, sh, gl.SHADER_TYPE), src]); },
      compileShader: function () {}, linkProgram: function () {},
      getShaderParameter: function () { return true; },
      getProgramParameter: function (p, n) { return n === gl.ACTIVE_UNIFORMS || n === gl.ACTIVE_ATTRIBUTES ? 0 : true; },
      getShaderInfoLog: function () { return ''; }, getProgramInfoLog: function () { return ''; },
      getActiveUniform: function () { return null; }, getActiveAttrib: function () { return null; },
      getUniformLocation: function () { return null; }, getAttribLocation: function () { return -1; }
    };
    var probes = [], group = new meshes[0].parent.constructor();
    try {
      reps.forEach(function (m) {
        var pm = m.material.clone(), pr = new m.constructor(m.geometry, pm);
        pr.frustumCulled = false; group.add(pr); probes.push(pm);
      });
      Object.keys(stub).forEach(function (n) { stubs[n] = true; gl[n] = stub[n]; });
      try { R.compile(group, H.camera); } finally { Object.keys(stubs).forEach(function (n) { delete gl[n]; }); }
      probes.forEach(function (pm) { pm.dispose(); });    // lets three.js drop the stand-in program
      var seen = {};
      for (var i = 0; i + 1 < texts.length; i += 2) {
        var v = texts[i], fr = texts[i + 1];
        if (v[0] !== gl.VERTEX_SHADER || fr[0] !== gl.FRAGMENT_SHADER || seen[v[1] + fr[1]]) continue;
        seen[v[1] + fr[1]] = 1;
        var p = gl.createProgram();
        [[gl.VERTEX_SHADER, v[1]], [gl.FRAGMENT_SHADER, fr[1]]].forEach(function (x) {
          var sh = gl.createShader(x[0]); gl.shaderSource(sh, x[1]); gl.compileShader(sh); gl.attachShader(p, sh);
        });
        gl.linkProgram(p);
        progs.push(p);
      }
    } catch (e) {
      Object.keys(stubs).forEach(function (n) { delete gl[n]; });
      console.warn('[home] background shader build skipped:', e);
      done(); return;
    }
    mats.forEach(function (m) { m.visible = false; });
    (function poll() {
      var ready = progs.every(function (p) { return gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR); });
      if (!ready && performance.now() - t0 < 40000) { requestAnimationFrame(poll); return; }
      done(function () { mats.forEach(function (m) { m.visible = true; }); });
      setTimeout(function () { progs.forEach(function (p) { gl.deleteProgram(p); }); }, 8000);
    })();
  }

  function warmSoft(cb) {
    var S = window.store, H = S && S.HomeContact, R = S && S.Gl && S.Gl.renderer;
    if (!H || !R) { requestAnimationFrame(cb); return; }
    var skip = [H.water, H.rocks, H.land, H.grass, H.ball, H.ballContainer, H.world, H.homeRoom];
    var list = [], seen = {};
    function add(t) { if (t && t.isTexture && !t.isRenderTargetTexture && t.image && !seen[t.uuid]) { seen[t.uuid] = 1; list.push(t); } }
    (function walk(o) {
      if (skip.indexOf(o) >= 0) return;
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        var u = m.uniforms || {};
        Object.keys(u).forEach(function (k) { add(u[k] && u[k].value); });
        add(m.map);
      });
      o.children.forEach(walk);
    })(H.scene);
    var decodes = list.map(function (t) {
      var im = t.image;
      return im && im.decode && typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement ? im.decode().catch(function () {}) : null;
    });
    var gate = Promise.all(decodes.filter(Boolean));
    var t0 = performance.now(), timer = new Promise(function (r) { setTimeout(r, 8000); });
    Promise.race([gate, timer]).then(function () {
      var i = 0;
      (function step() {
        var a = performance.now();
        while (i < list.length && performance.now() - a < 10) { try { R.initTexture(list[i]); } catch (e) {} i++; }
        if (i < list.length) requestAnimationFrame(step); else requestAnimationFrame(cb);
      })();
    });
  }

  function warmRoom() {
    var S = window.store, H = S && S.HomeContact, R = S && S.Gl && S.Gl.renderer;
    if (!H || !R) return;
    // the old room is never shown on these pages: leave it out
    var skip = [H.water, H.rocks, H.land, H.grass, H.ball, H.ballContainer, H.world, H.homeRoom];
    var flipped = [], seen = {};
    function up(t) { if (t && t.isTexture && !t.isRenderTargetTexture && t.image && !seen[t.uuid]) { seen[t.uuid] = 1; try { R.initTexture(t); } catch (e) {} } }
    (function walk(o) {
      if (skip.indexOf(o) >= 0) return;
      if (!o.visible) { o.visible = true; flipped.push(o); }
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        var u = m.uniforms || {};
        Object.keys(u).forEach(function (k) { up(u[k] && u[k].value); });
        up(m.map);
      });
      o.children.forEach(walk);
    })(H.scene);
    try { R.compile(H.scene, H.camera); } finally { flipped.forEach(function (o) { o.visible = false; }); }
    if (H.textScene && H.textCamera) R.compile(H.textScene, H.textCamera);
  }

  function luxRoom(S, H) {
    try { performance.mark('mp-lux'); } catch (e) {}
    var A = S.AssetLoader;
    if (!A || !A.textureLoader) return;
    var room = H.homeRoom;
    var Group = H.container.constructor;
    var Vec3 = H.camPos.constructor;
    var Quat = H.camera.quaternion.constructor;
    var Mesh = room.constructor, Geometry = room.geometry.constructor;
    var Attr = room.geometry.attributes.position.constructor;
    if (!(new Attr(new Uint16Array(3), 3).array instanceof Uint16Array)) Attr = Object.getPrototypeOf(Attr);
    var Shader = null, top = H.container;
    while (top.parent) top = top.parent;
    top.traverse(function (o) { if (!Shader && o.material && o.material.type === 'ShaderMaterial') Shader = o.material.constructor; });
    if (!Shader) { console.warn('[home] Riviera room: no shader material class'); return; }
    // on the room pages the old room is never seen: hidden at once, and Enter waits for the new room (45 s at most)
    if (/^\/(step-inside|homev4)\//.test(location.pathname)) {
      var waitCss = document.createElement('style');
      // the loader stays up while the room is prepared, even when the engine closes it by itself (a return visit has no
      // Enter screen), and fades away once the room is ready
      waitCss.textContent = 'html.mp-room-wait .js-loader{opacity:1!important;visibility:visible!important}' +
        'html.mp-room-lift .js-loader{transition:opacity .8s ease,visibility 0s linear .8s!important}' +
        'html.mp-room-wait:not(.mp-entered) .js-enter-btn{opacity:1!important;visibility:visible!important}' +
        '.js-loader .loader__progress,.js-loader .loader__progress>div{transition:transform 2.6s cubic-bezier(.45,0,.2,1)!important}' +
        'html.mp-room-wait.mp-room-queued .js-enter-btn,html.mp-room-wait.mp-room-queued .js-enter-no-audio-btn{opacity:.55!important;pointer-events:none!important}' +
        '.js-enter-btn,.js-enter-no-audio-btn{transition:opacity .5s ease}';
      document.head.appendChild(waitCss);
      document.documentElement.classList.add('mp-room-wait');
      setTimeout(function () { document.documentElement.classList.remove('mp-room-wait'); }, 45000);
      [H.water, H.rocks, H.land, H.grass, room, H.ball, H.ballContainer, H.world].forEach(function (o) { if (o) o.visible = false; });
    }

    var M = 0.02;                                   // one metre in scene units
    var HOME = new Vec3(-0.0241, 0.0301, 0.0759);   // the home camera, at rest
    var YAW = Math.atan2(0.409, 0.912);             // and the way it looks
    var NEAR = 0.035;                               // how far the camera may move before the room gives way
    var REST = 0.018;                               // the mouse sway around home stays inside this
    var EYE = new Vec3(1.24, 1.34, -0.59);          // the room's own first camera, metres
    var LOOK = new Quat(-0.00995330898086766, 0.09634548022469275, 0.0009634869186916608, 0.9952977201689766);
    var FOCUS = 1 / Math.tan(0.6308078152448233 / 2);
    // until the suite is in, a scroll in the room is held (the engine's would go to Contact) and kept for later
    var suiteReady = false, suiteWanted = false, suiteSince = performance.now();
    // a scroll is the room's unless it is over a field or the open menu (buttons and links scroll the journey too)
    function overScroll(t) {
      if (document.querySelector('.has-open-mobile-menu, .menu.is-open, .is-menu-open')) return true;
      return !!(t && t.closest && t.closest('input, select, textarea, [data-lenis-prevent], .menu'));
    }
    (function () {
      var ty = null;
      function early(e, down) {
        if (suiteReady || !/^\/(step-inside|homev4)\//.test(location.pathname) || performance.now() - suiteSince > 45000) return;
        var t = e.target;
        if (overScroll(t)) return;
        if (e.cancelable) e.preventDefault();
        e.stopImmediatePropagation();
        if (down) suiteWanted = true;
      }
      window.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) early(e, e.deltaY > 2);
      }, { capture: true, passive: false });
      window.addEventListener('touchstart', function (e) { ty = e.touches.length === 1 ? e.touches[0].clientY : null; }, { capture: true, passive: true });
      window.addEventListener('touchmove', function (e) { if (ty != null) early(e, ty - e.touches[0].clientY > 45); }, { capture: true, passive: false });
    })();

    var VERT = "\n  in vec4 tint;\n  in vec3 delta0;\n  in vec3 delta1;\n  in vec3 delta2;\n  in vec3 delta3;\n  in vec3 delta4;\n  in vec3 delta5;\n  in vec3 delta6;\n  in vec3 delta7;\n  uniform vec4 phaseA,phaseB;\n  uniform vec3 offset,posMin,posStep;\n  uniform float deltaScale,metre;\n  out vec2 st;\n  out vec3 rgb;\n  out float opacity;\n  uniform highp int part;\n  uniform vec2 timing;\n  out vec3 world;\n  const vec3 U=vec3(.889749,0.,-.456451);\n  const vec3 Z=vec3(-.456451,0.,-.889749);\n  const vec3 datum=vec3(-3.22,-.226,-7.5);\n  const float pi=3.14159265359;\n  vec2 turn(vec2 p,float a){\n    return mat2(cos(a),sin(a),-sin(a),cos(a))*p;\n  }\n  vec3 marine(vec3 p){\n    return datum+p.x*U+p.z*Z+vec3(0,p.y,0);\n  }\n  // Two groups circle at different heights. Wing rotation begins at the shoulder,\n  // with a variable wrist angle and a short delay before the tips follow.\n  vec3 seagull(vec3 p,float id,float organ,float t){\n    bool farBird=id>2.5;\n    float j=farBird?id-3.:id;\n    float a=farBird?2.903+.176*t-.134*j:-.862+.211*t-.151*j;\n    float radius=(farBird?14.3:11.9)+.695*j;\n    float depth=farBird?34.65:24.52;\n    float drift=(farBird?3.94:4.74)+.59*j;\n    float ct=cos(a),st=sin(a);\n    float wingtime=(14.35+.282*id)*t+id*3.69;\n    float lift=.119+.835*smoothstep(-.36,.499,cos(1.71*t+id*1.696)+.15*sin(.367*t));\n    float pulse=sin(wingtime);\n    if(organ>.5&&organ<1.5){\n      float span=abs(p.z),root=min(span,.403),outer=max(span-.403,0.);\n      float shoulder=.136+.693*lift*pulse-.04*cos(1.71*t+id);\n      float wrist=shoulder-.201+.487*lift*sin(wingtime-1.31);\n      p.y+=sin(shoulder)*root+sin(wrist)*outer;\n      p.z=sign(p.z)*(cos(shoulder)*root+cos(wrist)*outer);\n      p.x-=outer*.21*lift*cos(wingtime-1.);\n    }\n    if(organ>1.5)p.y+=.027*sin(.64*wingtime);\n    p.xy=turn(p.xy,.044*sin(a*2.)+.018*lift*pulse);\n    p.yz=turn(p.yz,-.18-.226*pow(abs(st),4.)+.105*sin(1.37*t+id));\n    p.xz=turn(p.xz,atan(drift*st,radius*ct));\n    float x=radius*st;\n    float d=depth-drift*ct+1.81*sin(2.35*j);\n    float y=(farBird?5.267:3.708)+.374*sin(1.47*j+1.3)+.207*cos(t*.793+id*2.371)\n      +.22*cos(2.*a)-.061*lift*pulse;\n    return marine(vec3(x,y,d)+p*(.914+.11*cos(j*3.12)));\n  }\n\n  uniform highp int objectId;\n  uniform vec4 contact,gesture;\n  vec3 respond(vec3 p){\n    int n=objectId;\n    float force=contact.w, tilt=gesture.x, t=gesture.y;\n    if(abs(force)+abs(tilt)<.00015)return p;\n    // Keep plant bases planted. The several meshes forming each leaf, twig\n    // and petal all use the same branch transformation.\n    if((n>=97&&n<=100)||n==144||(n>=59&&n<=62)){\n      bool jar=n>62;\n      vec3 stem=jar?vec3(.078,.569,-5.39):vec3(3.756,1.01,-7.484);\n      vec3 r=p-stem;\n      float bend=smoothstep(-.024,jar?.305:.199,r.y+.24*abs(r.x));\n      float flutter=.058*sin(11.*t+6.1*r.x+3.1*r.y)*force;\n      float angle=(.31*tilt+flutter)*bend;\n      r.xy=turn(r.xy,-angle);\n      r.yz=turn(r.yz,.123*tilt*bend);\n      r.x+=.018*bend*sin(5.6*t+9.*r.x)*force;\n      p=stem+r;\n    }else if(n>=117&&n<=123){\n      vec3 stem=vec3(-3.146,.71,-5.683);\n      vec3 r=p-stem;\n      float bend=smoothstep(.0,1.68,r.y);\n      float angle=.082*tilt+.017*sin(6.4*t+4.*r.x+2.*r.z)*force;\n      r.xy=turn(r.xy,-bend*angle);\n      r.yz=turn(r.yz,bend*.031*tilt);\n      p=stem+r;\n    }else if(n>=133&&n<=140){\n      float flex=smoothstep(.0,.54,abs(p.x+2.961)+.091*(p.y-1.48))*smoothstep(.57,1.65,p.y);\n      float flutter=sin(8.15*t+p.y*8.71+p.x*5.29)*force;\n      vec3 r=p-vec3(-2.97,2.91,-9.45);\n      r.xy=turn(r.xy,flex*(.057*tilt+.009*flutter));\n      r.x+=flex*(tilt*.048+.008*flutter);\n      r.y+=flex*(.054*tilt+.009*flutter);\n      r.z+=tilt*.081*flex;\n      p=r+vec3(-2.97,2.91,-9.45);\n    }else if(n==150){\n      float cloth=pow(clamp((3.166-p.y)/3.12,0.,1.),1.35);\n      p.x+=cloth*(tilt*.17+.025*force*sin(5.4*t+3.7*p.y));\n      p.z+=cloth*(tilt*.105+.046*force*sin(6.2*t+5.3*p.y+6.5*p.x));\n      p.y+=cloth*abs(tilt)*.038;\n    }else if(n==64||n==65){\n      vec3 d=p-contact.xyz;\n      float press=force*exp(-dot(d,d)*8.45)*smoothstep(.085,.35,p.y);\n      p.y-=press*(n==64?.065:.041);\n      p.z-=press*(n==64?.026:.071);\n      p.x+=.077*d.x*press;\n    }else if(n>=66&&n<=75){\n      float cx=n<=67?-1.692:n<=69?-1.365:n<=71?-1.072:n<=73?.676:1.126;\n      vec3 d=p-contact.xyz;\n      float w=clamp((p.y-.37)/(n==70||n==71?.296:.468),0.,1.);\n      float pressed=force*exp(-dot(d,d)*31.);\n      p.y-=.044*w*force+.026*pressed;\n      p.z-=w*force*.037+.057*pressed;\n      p.x+=w*.063*tilt+.101*(p.x-cx)*w*force;\n    }else if(n==76||n==77){\n      float edge=1.-smoothstep(.09,.65,p.y);\n      p.z+=edge*(.096*tilt+.017*force*sin(10.*p.y+7.*t+12.2*p.x));\n      p.x+=edge*.064*tilt;\n      p.y+=edge*abs(tilt)*.03;\n    }else if(n>=79&&n<=89){\n      // Rock around the walnut shell's lower pivot, leaving the feet fixed.\n      if(n!=81&&n!=82){\n        vec3 pivot=vec3(1.879,.128,-5.519);\n        vec3 a=p-pivot;\n        if(n>=83){\n          vec3 d=p-contact.xyz;\n          float pad=force*exp(-11.62*dot(d,d));\n          a.y-=.044*pad;\n          a.x+=.032*pad;\n          a.z-=.016*pad;\n        }\n        a.xz=turn(a.xz,.075*tilt+.075*force);\n        a.xy=turn(a.xy,-.036*force-.038*tilt);\n        p=pivot+a;\n      }\n    }else if(n==93&&p.y>.438){\n      // Only the upper book cover turns, and its spine stays put.\n      vec2 hinge=vec2(-.462+.087*(p.z+5.33),.443);\n      p.xy=turn(p.xy-hinge,.18*force+.038*tilt)+hinge;\n    }else if(n>=108&&n<=113){\n      vec3 hinge=vec3(2.082,3.327,-6.863);\n      vec3 d=p-hinge;\n      d.xy=turn(d.xy,.080*tilt);\n      d.xz=turn(d.xz,.24*tilt+.105*force);\n      p=hinge+d;\n    }else if(n>=104&&n<=107){\n      vec3 hinge=vec3(-2.345,.66,-6.76);\n      vec3 d=p-hinge;\n      d.xz=turn(d.xz,-.092*tilt);\n      p=hinge+d;\n      if(n>=106){\n        vec2 mount=vec2(-1.548,1.407);\n        p.xy=turn(p.xy-mount,-tilt*.107)+mount;\n      }\n    }\n    return p;\n  }\n  uniform highp float zone;\n  vec3 toSuite(vec3 p){\n    return vec3(4.96+.70710678*(p.x-p.z),p.y,-6.22+.70710678*(p.x+p.z));\n  }\n  vec3 fromSuite(vec3 p){\n    p-=vec3(4.96,0.,-6.22);\n    return vec3((p.x+p.z)*.70710678,p.y,(p.z-p.x)*.70710678);\n  }\n  uniform vec3 shiftBed;\n  vec3 suiteResponse(vec3 p){\n    int id=int(zone+.5);\n    vec3 q=fromSuite(p);\n    float t=timing.x,a=gesture.x,b=contact.w;\n    if(id==21||id==22){\n      float flex=pow(max(0.,1.-q.y/3.27),1.4);\n      float curl=.071*sin(1.74*t+q.y*1.3+q.x*2.)+.024*sin(2.93*t-q.y*3.1)+.17*a;\n      q.x+=flex*curl;\n      q.z+=flex*(.066*cos(1.92*t+q.y*1.55)+.101*a);\n      q.y+=flex*abs(curl)*.25;\n    }else if(id==23||id==24){\n      float bend=clamp((q.y-.82)*2.15,0.,1.);\n      q.x+=bend*(.018*sin(2.6*t+q.y*2.1+q.x*3.8)+.149*a);\n      q.z+=.023*a*bend;\n    }else if(id==25||id==26){\n      float angle=.009*sin(1.43*t+float(id)*1.65)+a*.078;\n      q.x+=(3.26-q.y)*sin(angle);q.y+=(3.26-q.y)*(1.-cos(angle));\n    }else if(id>=27&&id<=33){\n      vec3 d=p+shiftBed-contact.xyz;\n      float softness=exp(-dot(d,d)*(id==27?8.8:13.6));\n      float u=length(d);\n      float pulse=sin(28.*u-6.7*gesture.y)*exp(-6.2*u);\n      float soft=(id==33?.036:.075);\n      q.y-=b*(soft*softness+.018*pulse);\n      if(id==27||id==31)q.y+=b*.014*sin(15.*d.x+6.51*gesture.y+11.*d.z)*exp(-dot(d,d)*4.4);\n      q.z-=b*.071*softness;\n      q.x+=a*.042*softness;\n      if(id==31)q.x+=a*.043*max(0.,1.-q.y*1.45);\n      if(id==33){q.x+=.062*a*q.y;q.z+=.043*b*q.y;}\n    }\n    return toSuite(q);\n  }\n\n  uniform vec4 sea0,sea1,sea2,sea3,sea4;\n  vec4 sampleWake(vec2 location,vec4 anchor){\n    float age=timing.x-anchor.z;\n    if(anchor.w<.001||age<0.||age>1.6)return vec4(0.);\n    vec2 dr=(location-anchor.xy)/anchor.w;\n    float d=sqrt(dot(dr,dr)+.0025);\n    float head=d-.082-age*.68;\n    if(abs(head)>.60)return vec4(0.);\n    float fall=smoothstep(.0,.09,age)*(1.-smoothstep(.16,1.60,age));\n    float amp=fall*exp(-16.*head*head);\n    float phase=17.*head;\n    float slope=amp*(cos(phase)-1.88*head*sin(phase));\n    return vec4(dr/d*slope,amp*sin(phase),amp);\n  }\n  vec4 oceanWake(vec2 xz){\n    return sampleWake(xz,sea0)+sampleWake(xz,sea1)+sampleWake(xz,sea2)+sampleWake(xz,sea3)+sampleWake(xz,sea4);\n  }\n  // The ports share a right-hand pivot and their own proximity curve.\n  uniform highp int domain,finishCode;\n  uniform highp float openDoor,openBed,bayMode;\n  out vec3 Nworld;\n  vec3 newMotion(vec3 p) {\n    vec3 origin=domain==7?shiftBed:vec3(0.);\n    vec3 q=fromSuite(p-origin);\n    float t=timing.x;\n    float breeze=.6*sin(t*1.27+.416*q.z)+.4*sin(t*2.13+.76*q.z);\n    if(part==38) {\n      float angle=(domain==7?openBed:openDoor)*2.088;\n      vec2 pin=vec2(.673,-.499);\n      q.xz=pin+turn(q.xz-pin,angle);\n      Nworld.xz=turn(Nworld.xz,angle);\n    }else if(zone==35.||zone==36.){\n      float k=1.-smoothstep(.02,1.36,q.y);\n      float billow=.076*sin(t*1.67+q.y*2.3+q.z)+.047*sin(2.2*t-1.8*q.y);\n      float follow=gesture.x*.281+billow+.054*breeze;\n      q.x+=k*follow+.038*sin(q.y*2.50+q.z+t)*sin(1.55*(q.y-1.36))*sin(1.55*(q.y-1.36));\n      q.z+=k*.065*cos(q.z*7.8+t*1.75);\n      q.y+=k*abs(follow)*.24;\n    }else if(zone==38.||zone==47.){\n      float a=clamp((q.y-(zone==38.?1.063:.469))*(zone==38.?2.2:.76),0.,1.);\n      float flex=a*a*(.037*breeze+.211*gesture.x+.011*sin(t*3.+q.x*6.+q.y));\n      q.x+=flex;q.z+=a*.017*breeze;\n    }else if(zone==48.){\n      float b=clamp(q.y*2.35,0.,1.);\n      q.x+=b*(.027*breeze+.017*sin(2.1*t+3.*q.x-2.56*q.z));\n      q.z+=b*.027*cos(t*2.3+q.x*.93+q.z);\n    }else if(zone==46.){\n      vec3 pivot=vec3(-.08,3.499,-4.95);\n      q-=pivot;\n      q.xy=turn(q.xy,.008*sin(1.41*t)+.069*gesture.x);\n      q.xz=turn(q.xz,.018*sin(1.03*t+.7)+.17*gesture.x);\n      q+=pivot;\n    }else if(zone>=39.&&zone<=44.){\n      // A complete bentwood frame follows its seat. A separate local deformation\n      // compresses the velvet where the pointer lands.\n      int seat=int(zone)-39;\n      vec2 centre=seat<4?vec2(seat%2==0?-.74:.74,seat<2?.869:-.869):vec2(seat==4?-1.792:1.792,0.);\n      vec2 outward=seat<4?vec2(0.,sign(centre.y)):vec2(sign(centre.x),0.);\n      centre+=vec2(-.08,-4.95);\n      float a=gesture.x,b=contact.w;\n      float pivot=.071*a+.024*b;\n      q.xz=centre+turn(q.xz-centre,pivot)+outward*(.060*b+.009*a);\n      Nworld.xz=turn(Nworld.xz,pivot);\n      float bend=smoothstep(.27,.73,q.y);\n      q.xz+=outward*bend*(.025*b+.016*a);\n      if(finishCode==5){\n        vec3 d=p-contact.xyz;\n        float soft=b*exp(-15.*dot(d,d));\n        q.y-=soft*(.050-.019*bend);\n        q.xz+=outward*.034*soft*bend;\n      }\n    }else if(zone==37.&&finishCode==8){\n      float local=exp(-dot(p-contact.xyz,p-contact.xyz)*9.);\n      q.x+=gesture.x*.075*local*max(0.,q.y-.805);\n      q.z+=contact.w*.011*local*max(0.,q.y-.805);\n    }else if(zone==37.&&finishCode==10){\n      float w=length(p-contact.xyz);\n      q.y+=.008*exp(-w*w*26.)*contact.w*(.52+.48*sin(7.7*gesture.y+p.x*32.));\n    }\n\n    return toSuite(q)+origin;\n  }\n  void main(){\n    vec3 raw=position*posStep+posMin;\n    vec3 p=raw+offset+(delta0*phaseA.x+delta1*phaseA.y+delta2*phaseA.z+delta3*phaseA.w\n           +delta4*phaseB.x+delta5*phaseB.y+delta6*phaseB.z+delta7*phaseB.w)*deltaScale;\n    world=raw+offset;\n    Nworld=normal;\n    if(abs(contact.w)+abs(gesture.x)>.00015&&objectId<154)p=respond(p);\n    if(part==24){world=seagull(raw,uv.x,uv.y,timing.x);p=world;}\n    bool shore=(objectId>=124&&objectId<=140)||(objectId>=145&&objectId<=147)||objectId==153;\n    if(part==21||objectId==146){vec4 swell=oceanWake(world.xz);p.y+=.010*swell.z;}\n    if(domain==3&&zone>20.5)p=suiteResponse(p-shiftBed)+shiftBed;\n    if(domain>=5)p=newMotion(p);\n    if(objectId>=97&&objectId<=100||objectId>=117&&objectId<=123||objectId==144){\n      float tree=step(116.5,float(objectId))*(1.-step(124.,float(objectId)));\n      float f=smoothstep(.61,.98+1.68*tree,p.y);\n      p.x+=f*(.021+.022*tree)*sin(timing.x*1.54+1.93*p.z+p.y);\n      p.z+=f*.027*sin(timing.x*2.04+1.1*p.x);\n    }\n    if(objectId>=108&&objectId<=113){\n      vec3 p0=vec3(2.082,3.327,-6.863);\n      p-=p0;p.xy=turn(p.xy,.013*sin(timing.x*1.65));p.xz=turn(p.xz,.031*sin(.95*timing.x));p+=p0;\n    }\n    if(objectId==147){\n      vec3 o=vec3(-23.,-.225,-38.43);\n      p-=o;p.xy=turn(p.xy,.048*sin(timing.x*1.82));p+=o;\n      p+=U*(2.85*sin(timing.x*.084));p.y+=.047*sin(timing.x*2.18);\n    }\n    if(zone==56.)p.x+=smoothstep(-.03,.47,p.y)*(.009*sin(timing.x*1.6+p.z*4.)+.066*gesture.x);\n    if(!shore)world=p;\n    if(shore&&bayMode>1.5){\n      vec3 marinePoint=p+vec3(.915,0.,1.77);\n      if(objectId>=133&&objectId<=140)marinePoint+=vec3(-1.43,.055,1.573);\n      p=toSuite(marinePoint)+shiftBed;\n    }else if(shore&&bayMode>.5){\n      vec3 b=p-vec3(-3.22,0.,-7.5);\n      b.xz=turn(b.xz,-.222);\n      if(objectId>=133&&objectId<=140)b+=vec3(-.076,.023,.082);\n      p=toSuite(b+vec3(-3.31,0.,-4.38));\n    }\n    vec4 vp=modelViewMatrix*vec4(p,1.);\n    gl_Position=projectionMatrix*vp;\n    // the sea floor sits a little deeper than drawn, below the fish\n    if(part==21){\n      float zm=-vp.z/metre;\n      float k=1.+.592*(1.-smoothstep(16.,25.,zm));\n      vec4 q=projectionMatrix*vec4(vp.xyz*k,1.);\n      gl_Position.z=q.z/q.w*gl_Position.w;\n    }\n    st=uv;rgb=tint.rgb;opacity=tint.a;\n  }\n";
    var FRAG = "\n  in vec2 st;\n  in vec3 rgb;\n  in float opacity;\n  uniform sampler2D atlas;\n  uniform bool textured;\n  uniform highp int part;\n  uniform vec2 palette;\n  layout(location=0) out highp vec4 color;\n  uniform vec2 timing;\n  uniform vec3 walls;\n  uniform vec3 eye;\n  in vec3 world;\n  float grain(vec2 p){\n    vec3 q=fract(vec3(p.xyx)*vec3(.11369,.13787,.11987));\n    q+=dot(q,q.yzx+19.19);\n    return fract((q.x+q.y)*q.z);\n  }\n  float noise2(vec2 p){\n    vec2 i=floor(p),f=fract(p);\n    f=f*f*(3.-2.*f);\n    return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),\n               mix(grain(i+vec2(0,1)),grain(i+vec2(1,1)),f.x),f.y);\n  }\n  // Upper and lower clouds travel independently on the distant sky.\n  // The coastline and the horizon stay registered to the scene.\n  vec3 sky(vec3 coast){\n    float u=st.x;\n    vec3 rel=world-vec3(-3.22,-.226,-7.5);\n    float dist=max(.01,dot(rel,vec3(-.456451,0,-.889749)));\n    float az=dot(rel,vec3(.889749,0,-.456451))/dist;\n    float v=rel.y/dist>.32?min(st.y,.56-rel.y/dist/.596):st.y;\n    float skyline=.284+.134*smoothstep(.073,.338,u)-.028*smoothstep(.86,.992,u);\n    float mask=1.-smoothstep(skyline-.019,skyline+.013,v);\n    if(mask<.001)return coast;\n    vec3 atmosphere=mix(vec3(.301,.615,.886),vec3(.969,.924,.879),pow(clamp(v/.565,0.,1.),1.1));\n    atmosphere=mix(atmosphere,textureLod(atlas,vec2(.483,clamp(v,.002,.442)),2.).rgb,smoothstep(.174,.385,v));\n    float px=.5+.80855*az;\n    vec3 layer=atmosphere;\n    float y=v*.994+.005;\n    for(int j=0;j<2;j++){\n      float sampleX=fract(px-(j==0?.00957:.00643)*timing.x+(j==0?.018:-.036));\n      float pass=j==0?1.-smoothstep(.415,.445,sampleX):smoothstep(.562,.621,sampleX);\n      float baseLimit=j==0?.28+.09*smoothstep(.075,.315,sampleX):.412;\n      float strength=pass*smoothstep(-.01,.068,y)*smoothstep(.007,.154-.084*smoothstep(.03,.191,y),sampleX)*(1.-smoothstep(.924,.997,sampleX))*(1.-smoothstep(baseLimit-.036,baseLimit,y));\n      vec3 base=textureLod(atlas,vec2(sampleX,y),0.).rgb;\n      float delta=(base.r-base.b)+.558-.937*y;\n      float alpha=strength*smoothstep(.041,.19,delta);\n      layer=mix(layer,base,alpha);\n    }\n    return mix(coast,layer,mask);\n  }\n  uniform vec2 styleMix;\n  uniform highp int objectId;\n  uniform highp float zone;\n  vec3 localBed(vec3 p){\n    p-=vec3(4.96,0.,-6.22);\n    return vec3((p.x+p.z)*.70710678,p.y,(p.z-p.x)*.70710678);\n  }\n  uniform vec3 shiftBed;\n  uniform highp int domain,finishCode;\n  uniform highp sampler2D liquidMap,reflectedRoom;\n  uniform bool stirred;\n  uniform vec2 screenSize;\n  vec3 ripple(vec3 original){\n    // Follow metres in the room, even as the camera orbits.\n    vec2 pos=domain==3?localBed(world-shiftBed).xz:domain==5?localBed(world).xz:world.xz;\n    vec2 at=(pos+vec2(5.125,8.625))/vec2(10.,8.5);\n    vec4 q=(textureLod(liquidMap,at,0.)*255.-128.)/127.;\n    vec2 slope=q.xy;\n    float energy=length(slope)+.41*abs(q.z)+.24*abs(q.w);\n    vec2 dpdx=dFdx(pos),dpdy=dFdy(pos);\n    vec2 ds=dFdx(st),dt=dFdy(st);\n    float coverage=smoothstep(.008,.267,energy);\n    if(coverage<.001)return original;\n    float det=dpdx.x*dpdy.y-dpdx.y*dpdy.x;\n    vec2 bend=slope*.071;\n    vec2 pixels=vec2(dot(vec2(dpdy.y,-dpdy.x),bend),dot(vec2(-dpdx.y,dpdx.x),bend))*sign(det)/max(1.e-10,abs(det));\n    vec2 shift=ds*pixels.x+dt*pixels.y;\n    vec3 base=domain==5?original:textureGrad(atlas,st+clamp(shift,vec2(-.00088),vec2(.00088)),ds,dt).rgb;\n    base=mix(base,original,smoothstep(.216,.438,length(base-original)));\n    vec3 V=normalize(eye-world);\n    vec2 axis=domain>=3?vec2(slope.x-slope.y,slope.x+slope.y)*.70710678:slope;\n    vec3 N=normalize(vec3(-axis.x*.533,1.,-axis.y*.533));\n    vec3 L=normalize(vec3(-.91,.51,-.25));\n    vec3 H=normalize(L+V);\n    float F=.056+.92*pow(1.-max(0.,dot(V,N)),4.);\n    vec2 coord=gl_FragCoord.xy/screenSize;\n    vec2 screenBend=vec2(axis.x*.053,-axis.y*.088)+pixels/screenSize*.64;\n    vec3 mirror=textureLod(reflectedRoom,clamp(coord+screenBend,.004,.996),0.).rgb;\n    float convergence=clamp(q.z,-1.,1.);\n    float ribbon=pow(smoothstep(.036,.60,convergence),1.34);\n    float edge=pow(smoothstep(.07,.61,-convergence),1.11);\n    float glints=pow(max(0.,dot(H,N)),136.);\n    float light=smoothstep(.04,.57,-slope.y*.85-slope.x*.61);\n    vec3 transmitted=base*vec3(.86,.984,1.031)+vec3(.013,.031,.047);\n    vec3 water=mix(transmitted,mirror*vec3(.84,1.,1.06),.092+.399*F);\n    water+=vec3(.063,.081,.085)*glints+vec3(.159,.144,.119)*light;\n    water+=vec3(.41,.398,.32)*ribbon-vec3(.215,.16,.123)*edge;\n    water+=vec3(.038,.090,.109)*max(0.,q.w);\n    float shoreLight=pow(max(0.,1.-abs(dot(N,V))),2.);\n    water+=vec3(.196,.189,.147)*pow(min(1.,abs(q.z)*1.54),2.)*(.45+.8*shoreLight);\n    return mix(original,water,coverage);\n  }\n\n  uniform float rose;\n  vec3 suite(vec3 rose, vec3 pearl, vec3 coffee) {\n    return rose*(1.-palette.x-palette.y)+pearl*palette.x+coffee*palette.y;\n  }\n  vec3 finishWall(vec3 c) {\n    vec3 pt=objectId>=154?localBed(world):world;\n    vec2 a=vec2(abs(pt.x)>4.59?pt.z:pt.x,pt.y);\n    float w=a.x, h=a.y;\n    float s=.052*timing.x;\n    vec2 v=mat2(.862,.507,-.507,.862)*a;\n    float fine=noise2(v*47.)-.5;\n    float gobo=noise2(9.*v+vec2(.084*cos(s*13.),.105*sin(s*10.)));\n    float haze=noise2(v*vec2(2.,20.)+vec2(.043*sin(s*8.),.032*sin(s*7.)));\n    float edge=(1.-smoothstep(.13,.43,abs(v.y-1.014)))*(1.-smoothstep(1.1,2.05,abs(w+1.07)));\n    float dappling=.22+.6*haze+.39*gobo;\n    float sun=edge*dappling*step(.4,h);\n    float shade=dot(c,vec3(.36,.50,.14));\n    vec3 pink=suite(vec3(.93,.78,.795),vec3(.973,.889,.794),vec3(.89,.745,.678));\n    vec3 wash=mix(c,pink*(shade*1.164+.037),styleMix.x);\n    float phi=6.2831853*(w+.837)/.141;\n    float flutes=.059*sin(phi)-.052*pow(max(0.,-cos(phi)),4.);\n    float cov=1.-smoothstep(.56,1.49,abs(w+.35));\n    vec3 relief=wash+vec3((1.-cov)*flutes);\n    float growth=noise2(v*vec2(3.47,6.1))*.918+fine*.092;\n    float pores=noise2(a*vec2(121.,154.));\n    float vein=sin((w+.45*h)*7.+growth*3.62);\n    vec3 stone=vec3(.882,.694,.612)*(shade*1.078+.04)+.033*growth-.04*pow(1.-abs(vein),5.)-.045*smoothstep(.68,.97,pores);\n    vec3 surface=walls.x*wash+walls.y*relief+walls.z*stone;\n    return surface+fine*.015+vec3(.051,.043,.034)*sun;\n  }\n  vec3 furnishings(vec3 c){\n    if(part==1)return finishWall(c);\n    if(part==11){\n      vec3 green=texture(atlas,st+vec2(.25,0.)).rgb;\n      return mix(c,green,styleMix.y);\n    }\n    if(part==7){\n      if(styleMix.y<.5)discard;\n      return c;\n    }\n    vec3 m=c;\n    float l=dot(c,vec3(.29,.577,.133));\n    if(part==2){\n      m=suite(vec3(.943,.683,.673),vec3(1.,.915,.818),vec3(.689,.504,.462))*(1.18*l)+.018;\n    }else if(part==4){\n      m=suite(vec3(.724,.455,.438),vec3(.693,.542,.466),vec3(.836,.724,.628))*(l*2.03+.267);\n    }else if(part==6||part==16){\n      m=suite(vec3(.513,.251,.278),vec3(.619,.422,.361),vec3(.817,.651,.545))*(1.71*l+.312);\n    }else if(part==8||part==12){\n      m=suite(vec3(.978,.838,.807),vec3(1.,.942,.848),vec3(.975,.822,.736))*(l*1.137);\n    }else if(part==9){\n      m=mix(c,vec3(.092,.068,.071)+l*vec3(1.126,.93,.825),.84);\n    }else if(part==10){\n      m=vec3(.32,.194,.175)+vec3(.739,.709,.68)*pow(smoothstep(.03,.676,l),.605);\n    }else if(part==15){\n      m=vec3(1.,.918,.896)*(.22+l*.985);\n    }\n    return c; // the furniture keeps its own colours; only the walls take the rose wash\n  }\n  uniform vec4 contact,gesture;\n  float bell(float x){return exp(-x*x);}\n  vec3 materialMotion(vec3 c){\n    int id=objectId;\n    float a=clamp(contact.w,0.,1.),t=gesture.y;\n    if(a<.0001)return c;\n    vec3 d=world-contact.xyz;\n    if(id>=154){\n      if(zone>26.5&&zone<33.5)c*=1.-.139*a*exp(-dot(d,d)*15.);\n      if(zone==34.)c+=vec3(.26,.24,.176)*a*bell(22.*(d.x+.057*sin(t*3.)));\n      if(zone==25.||zone==26.)c+=vec3(.21,.14,.09)*a;\n      return c;\n    }\n    if(id>=23&&id<=28){\n      c+=vec3(.11,.079,.048)*a*exp(-dot(d,d)*3.4);\n    }else if(id>=37&&id<=56||id==58){\n      float column=d.x-.134*d.y+.526*exp(-2.85*t)-.13*sin(1.97*t);\n      float stroke=bell(column*4.33)+.39*bell(13.7*(column+.33));\n      float edge=bell(.87*d.y);\n      float grain=.755+.245*sin(67.*world.x+.006*t);\n      c+=vec3(.216,.134,.068)*a*edge*stroke*grain;\n      float light=exp(-abs(world.y-1.494)*8.3)+exp(-abs(world.y-2.199)*8.8)+exp(-abs(world.y-2.783)*9.);\n      c+=a*vec3(.29,.156,.065)*bell((world.x-3.292)*2.72)*light;\n    }else if(id>=63&&id<=77||id>=79&&id<=89){\n      float width=id<66?.302:id<76?.169:.23;\n      float g=dot(d,d)/(width*width);\n      float fold=exp(-1.59*g);\n      float rim=bell(1.41*(sqrt(g)-1.02));\n      float light=clamp(dot(d,vec3(.856,-.64,.195))/width,-1.,1.);\n      bool dark=id>=79||id==66||id==67||id==74||id==75;\n      vec3 sheen=dark?vec3(.145,.118,.072):vec3(.137,.112,.085);\n      c+=a*(sheen*rim*(.31+.83*light)-c*(dark?.27:.155)*fold);\n    }else if(id>=90&&id<=96||id==57||id==114||id==116){\n      // Grazing reflections of tall windows travel across the lacquer or glaze.\n      float local=world.x-contact.x+.477*(world.z-contact.z)-.166*d.y;\n      float scale=(id==91||id==90)?1.:id==114?.62:.204;\n      float streak=local/scale+.661*exp(-t*2.22)-.193*sin(t*2.49);\n      float broad=bell(streak*4.16);\n      float mullion=bell(streak*19.52)+.57*bell((streak-.118)*27.21);\n      float falloff=bell(d.z*2.8)*bell(d.y*3.4);\n      vec3 glaze=id<=91?vec3(.245,.327,.291):vec3(.32,.242,.149);\n      c+=a*falloff*glaze*(.463*broad+.641*mullion);\n      if(id==92&&world.y>.431)c*=1.-a*.18;\n    }else if(id>=101&&id<=113){\n      float bulb=id==107||id==108||id==110?1.:.28;\n      c+=vec3(.284,.195,.107)*a*bulb*(.869+.131*cos(t*2.76));\n      if(id==106)c+=vec3(.233,.196,.118)*bell((d.x+.086*gesture.x)*25.)*a;\n    }else if(id>=59&&id<=62||id>=97&&id<=100||id>=120&&id<=123||id>=133&&id<=140||id==144||id==150){\n      float light=.117+.138*cos(world.y*8.+world.x*11.7+4.*t);\n      c+=c*vec3(1.,.942,.59)*a*light;\n    }\n    return c;\n  }\n  uniform highp float openDoor;\n  uniform vec4 sea0,sea1,sea2,sea3,sea4;\n  vec4 sampleWake(vec2 location,vec4 anchor){\n    float age=timing.x-anchor.z;\n    if(anchor.w<.001||age<0.||age>1.6)return vec4(0.);\n    vec2 dr=(location-anchor.xy)/anchor.w;\n    float d=sqrt(dot(dr,dr)+.0025);\n    float head=d-.082-age*.68;\n    if(abs(head)>.60)return vec4(0.);\n    float fall=smoothstep(.0,.09,age)*(1.-smoothstep(.16,1.60,age));\n    float amp=fall*exp(-16.*head*head);\n    float phase=17.*head;\n    float slope=amp*(cos(phase)-1.88*head*sin(phase));\n    return vec4(dr/d*slope,amp*sin(phase),amp);\n  }\n  vec4 oceanWake(vec2 xz){\n    return sampleWake(xz,sea0)+sampleWake(xz,sea1)+sampleWake(xz,sea2)+sampleWake(xz,sea3)+sampleWake(xz,sea4);\n  }\n  vec3 skim(vec3 c){\n    vec2 du=dFdx(st),dv=dFdy(st);\n    vec4 w=oceanWake(world.xz);\n    if(w.w<.0001)return c;\n    vec2 bend=vec2(dot(w.xy,vec2(.890,-.456)),dot(w.xy,vec2(-.456,-.890)));\n    float amount=clamp(screenSize.y*.00336,1.45,6.25);\n    vec2 refraction=amount*(du*bend.x+.64*dv*(bend.y+1.09*w.z));\n    vec3 under=textureGrad(atlas,st+refraction,du,dv).rgb;\n    float light=.79*bend.y-.43*bend.x;\n    vec3 glint=vec3(.12,.143,.134)*pow(clamp(light+.42*w.z,0.,1.),2.);\n    return mix(c,under,.89)+vec3(.050,.075,.072)*light+vec3(.031,.045,.047)*w.z+glint;\n  }\n  uniform highp float openBed;\n  uniform highp sampler2D lookingGlass;\n  uniform vec4 trailA,trailB;\n  uniform float passCut,surfaceHeight;\n  uniform bool backPass;\n  uniform vec2 hour;\n  in vec3 Nworld;\n  vec3 west(vec3 p){return vec3((p.x+p.z)*.70710678,p.y,(p.z-p.x)*.70710678);}\n  float speck(vec2 uv) {\n    return (noise2(uv*13.)-.5)*.37+(noise2(uv*39.)-.5)*.28+(noise2(uv*113.)-.5)*.35;\n  }\n  float leafShade(vec2 p,float time){\n    float wind=sin(1.42*time+p.y*4.12)*.064+.027*cos(time*2.15-p.x*7.);\n    vec2 v=p+vec2(wind,.036*cos(1.6*time+p.x*3.3));\n    return smoothstep(.32,.747,.55*noise2(v*6.)+.27*noise2(v*20.)+.18*noise2(v*48.));\n  }\n  vec3 brassLight(vec3 albedo,vec3 R,float fres,float luminance) {\n    float broad=pow(max(0.,dot(R,normalize(vec3(-.65,.56,.53)))),8.);\n    float streak=bell(12.*(R.x-.32))+.43*bell(41.*(R.x+.472))+bell(12.*(R.z+.42));\n    return albedo*(.771+.502*luminance+.234*R.y+.22*R.x)+vec3(.82,.655,.406)*(.61*broad+.43*streak+.36*fres);\n  }\n  // Short, dispersing specular waves stay in the material's world coordinates.\n  // Distant touches bend with the surface instead of becoming a screen decal.\n  vec3 wakeBand(vec3 d,float age,float width,float vitality){\n    float r=length(d)/width;\n    float phase=17.8*r-11.35*age;\n    float front=bell((r-.26-.74*age)*2.04);\n    float falloff=exp(-1.71*r*r);\n    float wave=sin(phase)+.43*sin(phase*1.74-.97*r+.55);\n    float slope=cos(phase)+.51*cos(phase*1.74-.97*r+.55);\n    return vitality*vec3((.83*front+.43*falloff)*wave,(.84*front+.36*falloff)*slope,falloff);\n  }\n  vec3 residual(vec4 trail,float width){\n    float age=timing.x-trail.w;\n    if(age>1.04||age<0.)return vec3(0.);\n    return wakeBand(world-trail.xyz,age,width,.35*(1.-smoothstep(.0,1.04,age)));\n  }\n  vec3 caress(vec3 c,vec3 V,vec3 N,inout float alpha){\n    int k=int(zone+.5);\n    float amount=clamp(contact.w,0.,1.18),age=gesture.y;\n    bool soft=(k>=4&&k<=10)||(k==11&&objectId>=83)||(k>=27&&k<=33&&(part!=9||objectId==221))||(k>=39&&k<=44&&finishCode==5);\n    bool linen=k==10||k==20||k==21||k==22||k==35||k==36;\n    bool leaf=k==3||k==15||k==18||k==19||k==23||k==24||k==38||k==47||k==48||k==56;\n    bool light=k==16||k==17||k==25||k==26||k==46;\n    bool polished=k==37||k==12||k==49||k==34||k==51||k==52;\n    bool ceramic=objectId==57||objectId==96||objectId==251||objectId==266||objectId==364||objectId==378||objectId==114||objectId==116;\n    vec3 d=world-contact.xyz;\n    float size=polished?.552:soft?.403:k==55?.51:linen?.674:ceramic?.271:.399;\n    if(k==37)size=.687;\n    float r=length(d)/size;\n    float radius=length(d);\n    if(leaf&&!ceramic){\n       float w=bell(1.9*r);\n       float sweep=bell((d.x-d.y*.318+.071*sin(age*5.31)-.356*exp(-age*3.5))*9.);\n       return c+amount*vec3(.124,.103,.048)*(.62*sweep+.42*w)*(.63+.37*sin(world.y*7.+age*5.));\n    }\n    if(light){\n       float pulse=.69+.31*cos(5.16*age);\n       vec3 gold=vec3(1.,.73,.36);\n       float band=bell((d.x-.29*d.y+.144*gesture.x)*12.);\n       return c+gold*amount*(.084*pulse+.253*band);\n    }\n    float env=exp(-1.75*r*r);\n    vec3 a=wakeBand(d,age,size,1.);\n    a+=residual(trailA,size)+residual(trailB,size);\n    float grain=sin(8.4*d.x+4.6*d.z+age*3.1)+.347*cos(7.*d.y-2.34*age);\n    float phase=13.3*r+.55*grain-5.82*age;\n    a.xy+=vec2(sin(phase),cos(phase))*env*.274;\n    vec3 tangent=d-N*dot(N,d);\n    vec3 side=normalize(tangent+.0001*V+vec3(.00001));\n    float shear=dot(side,vec3(-.673,.549,-.495));\n    float viewAngle=clamp(dot(N,V),.0,1.);\n    float edge=pow(1.-viewAngle,2.4);\n    float cusp=bell((r-.505-.056*grain)*8.3);\n    float narrow=bell((r-.64-.024*grain)*28.1);\n    float source=amount*(.65*env+.28*cusp+.12*narrow);\n    vec3 white=vec3(1.,.936,.785);\n    vec3 aqua=vec3(.692,.94,1.);\n    float shine=clamp(.48+.52*shear,.0,1.);\n    if(soft||linen){\n       // Velvet nap changes direction when pressed. The travelling highlight\n       // fades to the original cloth rather than turning the textile white.\n       float pile=grain*.11+.71+.23*noise2(world.xy*167.);\n       float gloss=amount*(.068*a.y+.046*a.x+.119*cusp*(.26+.93*shine)+.038*narrow*shine);\n       c*=1.-.12*amount*env-.075*amount*min(.8,max(0.,-a.y));\n       return c+vec3(1.,.86,.648)*pile*gloss+source*vec3(.042,.030,.021)*edge;\n    }\n    float amp=amount*(polished?.278:k==55?.095:.159);\n    vec3 tilt=side*(a.y*.684+a.x*.16+.257*env-.12*cusp)+vec3(.044*grain,.019*grain,.007)*env;\n    vec3 bN=normalize(N+amp*tilt);\n    vec3 R=reflect(-V,bN);\n    vec3 halfV=normalize(V+normalize(vec3(-.76,.55,-.341)));\n    float pin=pow(max(0.,dot(halfV,bN)),69.);\n    float rim=bell((R.x+.651)*15.)+bell((R.z-.232)*11.);\n    float focal=amount*(.052*pin+.052*rim)*env;\n    float line=pow(clamp(abs(a.y)*.888,0.,1.),2.46);\n    float lobe=.08*a.x+.082*a.y+.285*line*shine;\n    float gain=polished?1.:k==55?.56:.72;\n    vec2 del=vec2(tilt.x-.66*tilt.z,-tilt.z*.809+tilt.y);\n    vec2 uv=gl_FragCoord.xy/screenSize;\n    if(finishCode==9){\n       vec2 yx=del*.066*amount;\n       vec3 reflected=textureLod(lookingGlass,clamp(uv+yx,.002,.998),0.).rgb;\n       c=mix(c,reflected*vec3(.835,.761,.647)+vec3(.062,.041,.028),smoothstep(.001,.156,length(a)));\n    }else if(surfaceHeight>.10&&polished){\n       float band=1.-smoothstep(.014,.122,abs(world.y-surfaceHeight));\n       float f=pow(1.-viewAngle,3.2);\n       vec2 bend=del*vec2(.047,.13)*amount;\n       vec3 reflection=textureLod(reflectedRoom,clamp(uv+bend,.003,.997),0.).rgb;\n       float coverage=clamp(amount*(.79*env+.57*line+.406*cusp),0.,1.);\n       c=mix(c,reflection*vec3(.899,.953,.96)+.034,coverage*band*(.224+.326*f));\n    }\n    if(finishCode==8)alpha=clamp(alpha+source*.33,.036,.93);\n    float shutter=bell((d.x-.41*d.y+.63*d.z+.384*exp(-3.25*age)+.056*sin(age*3.61))*19.);\n    c*=1.-gain*amount*(.154*env+.124*max(0.,-a.x));\n    c+=mix(aqua,white,shine)*gain*amount*(lobe+.115*cusp*shine+.074*narrow+.057*env);\n    c+=white*gain*(focal+.106*shutter*env*amount);\n    return max(c,vec3(.0));\n  }\n\n  // Four lights affect the recessed trim, shelves, plaster and table.\n  vec3 dining(vec3 c,vec3 p,vec3 N,vec3 V,float fres,inout float alpha){\n    int m=finishCode;\n    vec3 R=reflect(-V,N);\n    float t=timing.x;\n    float facing=abs(dot(N,V));\n    vec2 proj=vec2(abs(N.x)>.67?p.z:p.x,abs(N.y)>.72?p.z:p.y);\n    float grit=grain(floor(proj*540.))-.5;\n    float gloss=bell((R.x+.67)*10.)*smoothstep(-.04,.23,R.y);\n    float k=step(6.5,float(domain));\n    float door=mix(openDoor,openBed,k);\n    if(m==20||m==21){\n      // The original radial veneer and brass grille are UV mapped on separate faces.\n      float hot=bell((st.y-.483+door*.21-.147*st.x)*7.);\n      float fine=sin(307.*atan(st.y-.586,st.x-.518)+noise2(st*431.)*8.);\n      c=c*vec3(1.048,1.036,1.062)+vec3(.017,.009,.005);\n      if(m==20)c+=vec3(.058,.037,.017)*(.77*hot+.23*fine)+vec3(.031,.021,.017)*gloss;\n      if(m==21){\n        float bright=smoothstep(.321,.683,c.r);\n        c+=vec3(.27,.174,.063)*bright*(.41*hot+.52*bell((p.y-1.9+1.3*door+.26*V.x)*5.));\n      }\n      return c*(1.-.162*sin(door*2.73))+.037*fres;\n    }\n    float ao=clamp(st.x,0.,1.);\n    float outdoors=st.y;\n    float hemi=clamp(.535+.33*N.y-.227*N.x+.123*N.z,.17,1.);\n    vec3 L=normalize(vec3(-1.,.438,-.194));\n    float nl=max(0.,dot(N,L));\n    float lamps=0.;\n    float sun=outdoors*nl;\n    float lit=.0;\n    if(domain==5){\n      // The shadow samples store visibility toward the real openings, not an image-space overlay.\n      float y=p.y,x=p.x,z=p.z;\n      float soft=leafShade(p.zy+vec2(-.194,.438)*(x+3.6),t);\n      sun*=1.-.87*soft*smoothstep(.05,.64,-x+.19);\n      float dist=length((p.xz-vec2(-.08,-4.95))/vec2(3.09,2.01));\n      float wash=bell(6.26*(dist-1.046))*smoothstep(3.39,3.496,y);\n      float under=bell((y-.06)*5.1)*bell((z+6.96)*3.62);\n      float shelf=bell((x+1.655)*1.81)*smoothstep(6.66,7.32,-z)*\n        (bell((y-1.277)*9.1)+bell((y-1.88)*9.1)+bell((y-2.48)*9.1));\n      lamps=wash*.52+under*.24+shelf*.43;\n      lit=bell(length((p.xz-vec2(-.08,-4.95))*vec2(.62,1.17)))*.118;\n      sun*=1.-.69*hour.x-.98*hour.y;\n    }else{\n      vec2 ss=(p.xy-vec2(-1.045,2.342))*vec2(3.68,2.53);\n      float down=bell(p.x*6.14)*bell((p.y-2.83)*4.);\n      lamps=bell(length(ss))*.63+.42*down+.42*bell((p.x-1.548)*4.4)*bell((p.y-.56)*2.8);\n      sun=.03;\n    }\n    vec3 lighting=vec3((.863+.183*hemi-.014*p.x)*(1.-.699*ao)) +vec3(.464,.409,.302)*sun;\n    lighting+=vec3(1.,.736,.412)*(lamps+lit);\n    if(domain==5&&part==15){\n       vec2 delta=abs(p.xz-vec2(-.08,-4.95));\n       vec2 nearChair=delta-vec2(.74,.869);\n       vec2 endChair=delta-vec2(1.792,.0);\n       float feet=min(length(abs(nearChair)-.226),length(abs(endChair)-.226));\n       float seat=min(length(nearChair),length(endChair));\n       float base=max(0.,length(delta-vec2(.76,0.))-.29);\n       float under=length(delta*vec2(.685,1.45));\n       lighting*=1.-.414*bell(feet*23.)-.146*bell(seat*2.7)-.35*exp(-11.*base)-.164*bell(under*.889);\n    }\n    if(domain==5){\n      // Diffuse window bounce, light pools below the pendants and tactile nap.\n      float glazing=bell(1.71*(p.y-.80))*bell((p.z+4.95)*1.42);\n      float pockets=bell((p.x+.999)*3.12)+.64*bell((p.x+.056)*3.07)+bell((p.x-.844)*3.0);\n      lighting+=vec3(.072,.049,.019)*glazing*pockets;\n      if(m==5||m==10){\n         vec2 weave=proj*vec2(167.,201.);\n         float pile=sin(weave.x+sin(weave.y)*.44)*cos(weave.y);\n         float fade=1.-smoothstep(1.9,4.6,length(fwidth(weave)));\n         c+=vec3(.028,.024,.016)*fade*pile+.034*speck(proj*2.6);\n         c+=vec3(.057,.033,.016)*pow(1.-min(1.,facing),1.8);\n      }\n      if((part==18||part==15)&&p.y<.075){\n         float glancing=bell((p.x+1.82+.464*(p.z+3.43))*1.11);\n         float dapple=leafShade(p.xz*1.36+vec2(.012*t,.031*sin(.71*t)),t);\n         lighting*=1.-.132*dapple*glancing;\n         lighting+=vec3(.056,.035,.011)*(1.-dapple)*glancing;\n      }\n      if(m==2&&objectId==333){\n         float softEdge=pow(1.-min(facing,1.),2.);\n         float lampRef=.63*bell((R.x+.88)*13.)+bell((R.x-.2)*8.);\n         c+=vec3(.078,.064,.047)*softEdge*lampRef;\n      }\n    }\n\n    if(m==2&&objectId==333){\n      vec2 b=abs(p.xz-vec2(-.08,-4.95));\n      float atPlate=min(length(b-vec2(.74,.366)),length(b-vec2(1.331,0.)));\n      float rim=max(0.,atPlate-.124);\n      float stem=max(0.,length(b)-.109);\n      lighting*=1.-.369*exp(-29.*rim)-.43*exp(-22.*stem);\n    }\n    if(domain==6&&p.x< -1.307&&p.x> -2.82&&p.y>.765&&m==1){\n      c=vec3(.411,.241,.142)*(.876+.126*sin(216.*p.x)+.135*speck(p.xy));\n      lighting+=vec3(.53,.264,.137)*bell((p.x+2.06)*3.77)*(bell(10.*(p.y-1.408))+bell(10.*(p.y-2.107))+bell(10.*(p.y-2.703)));\n    }\n    if(m==1){\n      c+=.042*speck(proj*.23)+.026*(noise2(proj*2.3)-.5)+.016*grit;\n    }else if(m==2){\n      float pulp=noise2(proj*vec2(3.,12.)+.295*noise2(proj*7.));\n      float vein=noise2(proj*vec2(6.,41.)+pulp*.67);\n      float pores=smoothstep(.78,.96,noise2(proj*vec2(131.,209.)));\n      c+=.082*(pulp-.5)+.071*(vein-.5)+.061*speck(proj)+.020*grit-.147*pores;\n      if(part==18){\n        vec2 seam=abs(fract(p.xz*vec2(.735,.897)+vec2(.37,.0))-.5);\n        c*=1.-.103*(1.-smoothstep(.0,.0031,min(seam.x,seam.y)));\n      }\n      c+=vec3(.075,.07,.062)*gloss+vec3(.055,.051,.04)*fres;\n    }else if(m==3){\n      vec2 g=proj*vec2(5.,.94);\n      float rings=4.16*noise2(g*1.66)+2.21*noise2(g*.57);\n      float w=g.x*22.+rings+.56*noise2(g*8.2);\n      float figure=.457*sin(w)+.194*sin(w*3.26)+.42*(noise2(g*vec2(16.,5.))-.5);\n      c*=1.+.147*figure+.19*(noise2(g*vec2(33.,4.))-.5)+.085*grit;\n      c+=vec3(.136,.096,.074)*(gloss*.651+fres*.77);\n    }else if(m==4){\n      c=brassLight(c,R,fres,hemi);\n    }else if(m==5){\n      c*=.906+.085*noise2(proj*126.)+.097*grit;\n      c+=vec3(.228,.188,.103)*(fres+.19*gloss);\n      c*=1.-.159*contact.w*bell(length(world-contact.xyz)*6.);\n    }else if(m==6||m==14){\n      return vec3(1.,.81,.526)+vec3(.118,.162,.269)*(m==14?1.:pow(facing,1.4));\n    }else if(m==7){\n      c+=.025*grit+vec3(.137)*gloss;\n    }else if(m==8){\n      float band=bell(19.*(R.x+.64))+.85*bell(19.*(R.x-.14))+.677*bell(18.*(R.z-.57));\n      alpha=clamp(.047+.68*fres+.43*band,.04,.87);\n      return mix(vec3(.42,.335,.239),vec3(1.,.982,.905),clamp(band+fres+.35*N.y,0.,1.));\n    }else if(m==9){\n      vec3 refl=texture(lookingGlass,gl_FragCoord.xy/screenSize).rgb;\n      return refl*vec3(.835,.761,.647)+vec3(.062,.041,.028)+grit*.008;\n    }else if(m==10){\n      c+=.11*grit+.074*speck(proj)+.018*sin(proj.y*547.);\n    }else if(m==11){\n      c=mix(c,vec3(.356,.42,.216),styleMix.y);\n      c+=vec3(.293,.25,.198)*(gloss+fres*.53+.361*bell(15.*(R.z-.55)));\n    }else if(m==12){\n      c+=vec3(.154,.128,.071)*smoothstep(-.41,.89,N.y);\n    }else if(m==13){\n      c+=.027*grit;\n      lighting=lighting*.57+vec3(.515,.467,.44);\n    }\n    vec3 radiant=c*lighting+vec3(1.,.53,.23)*lamps*.14;\n    return min(radiant,.858)+.139*(1.-exp(-max(vec3(0.),radiant-.858)*7.52));\n  }\n  // Room-scale reflections, pile and moving projected daylight on baked finishes.\n  vec3 polish(vec3 c,vec3 p,vec3 N,vec3 V,float fres){\n    float t=timing.x;\n    vec2 q=abs(N.y)>.61?p.xz:vec2(p.x+p.z*.226,p.y);\n    vec3 R=reflect(-V,N);\n    float band=bell(14.*(R.x+.61))+.48*bell(19.*(R.x+.27));\n    if(part==1||part==15||part==18||part==8||part==2||part==4||part==6||part==12||part==16){\n      vec2 leafPlane=p.zy+vec2(.343,-.481)*p.x;\n      float leaf=leafShade(leafPlane,t);\n      float pool=domain==3?bell((p.z+.54*p.x+5.286)*.894)*bell((p.y-.526)*1.16):\n        bell((p.z+.63*p.x+7.108)*.878)*bell((p.y-.797)*.946);\n      float ray=bell((p.y+.39*p.x-.94-.036*sin(t*.57))*2.14)*bell((p.x+1.215)*.51);\n      float f=smoothstep(.06,.46,pool)+.46*ray;\n      c+=vec3(.113,.097,.067)*f*(.832-1.46*leaf)*(1.-hour.y);\n      if(part==1)c+=.018*(noise2(q*3.3)-.5)+.012*speck(q);\n      else if(part==18)c+=.038*band;\n      else{\n        float weave=grain(floor(q*577.));\n        c+=(part==15?.032:.037)*(weave-.5);\n        c+=vec3(.114,.101,.076)*fres*(part==4||part==16?1.11:.48);\n      }\n    }else if(part==9||part==10||part==5||part==11||objectId==251||objectId==266){\n      float depth=part==9||part==10?.062:.202;\n      c+=vec3(1.,.948,.873)*depth*(.65*band+fres*.49);\n    }else if(objectId==106||objectId==105||objectId==109||objectId==111)c+=vec3(.154,.126,.064)*band;\n    return c;\n  }\n  void main(){\n    if((objectId>=18&&objectId<=123||zone<-.5)&&world.x-world.z>11.181)discard;\n    vec3 p=domain==3||domain==7?localBed(world-shiftBed):domain>=5?localBed(world):world;\n    if(domain==7&&p.x< -1.202)discard;\n    if(passCut>-.5&&!((objectId>=124&&objectId<=140)||objectId==153)&&world.y<passCut)discard;\n    if(domain==5&&p.y>3.278&&dot(p.xz+vec2(4.16,3.88),vec2(.8813,.4725))<-.34)discard;\n    if(domain==5&&part==18&&dot(p.xz+vec2(4.16,3.88),vec2(.8813,.4725))<-.014)discard;\n    if(backPass&&(domain==7||domain==3||domain==5&&p.z<=-7.26))discard;\n    vec3 srgb=mix(12.92*rgb,1.055*pow(max(rgb,vec3(0.0)),vec3(1.0/2.4))-.055,step(vec3(.0031308),rgb));\n    vec3 c=textured ? texture(atlas,st).rgb : srgb;\n    float alpha=opacity;\n    bool shore=(objectId>=124&&objectId<=140)||(objectId>=145&&objectId<=147)||objectId==153;\n    vec3 view=normalize(eye-world);\n    vec3 N=normalize(Nworld+vec3(.00001));\n    N=faceforward(N,-view,N);\n    if(domain>=3){view=west(view);N=west(N);}\n    float fres=pow(1.-clamp(dot(N,view),0.,1.),3.);\n    if(part>0 && part<=17)c=furnishings(c);\n    if(rose>.5){float sh=dot(c,vec3(.36,.50,.14));vec3 pk=suite(vec3(.93,.78,.795),vec3(.973,.889,.794),vec3(.89,.745,.678));c=mix(c,rose>1.5?pk*(.84+.45*sh):pk*(sh*1.164+.037),styleMix.x);}\n    if(domain>=5)c=dining(c,p,N,view,fres,alpha);\n    else if(!shore)c=polish(c,p,N,view,fres);\n    if(part==18||part==15||domain>=6){\n      vec3 local=localBed(world);\n      bool second=domain==3||domain==7||(domain==5&&local.z< -4.);\n      vec3 relative=second?localBed(world-shiftBed):local;\n      if(relative.y<.06&&abs(relative.x)<1.82&&abs(relative.z)<1.99){\n        float a=2.088*(second?openBed:openDoor);\n        vec2 axis=-vec2(cos(a),sin(a)),v=relative.xz-vec2(.673,-.499);\n        float r=length(v-axis*clamp(dot(v,axis),0.,1.341));\n        c*=1.-.336*exp(-r*14.)-.109*exp(-r*4.);\n      }\n    }\n    if(stirred&&(part==15||part==18))c=ripple(c);\n    if(part==20)c=sky(c);\n    if(part==21){\n      c=skim(c);\n      float t=timing.x;\n      float w=sin(11.6*world.z+t*2.2+sin(world.x*3.14+t))*.4+sin(16.*world.x-5.9*world.z-t*2.)*.6;\n      float shimmer=smoothstep(.85,.995,w)*smoothstep(.27,.81,c.g);\n      c+=vec3(.133,.136,.127)*shimmer;\n    }\n    if(contact.w>.0001)c=materialMotion(c);\n    vec3 crossN=cross(dFdx(world),dFdy(world));\n    vec3 normal=domain>=5?Nworld:crossN;\n    if(contact.w>.002&&zone>0.&&passCut<-.5&&!backPass){\n      vec3 v=normalize(eye-world);\n      normal=normalize(normal+vec3(1.e-12));\n      c=caress(c,v,faceforward(normal,-v,normal),alpha);\n    }\n    // Luminance-preserving lift and two smoothly mixed photographic grades.\n    float lum=dot(c,vec3(.279,.587,.134));\n    c=mix(vec3(lum),c,1.055);\n    c=(c-.438)*1.043+.442;\n    float warm=hour.x,dusk=hour.y;\n    float source=finishCode==6||finishCode==14||objectId==107||objectId==108||objectId==110||objectId==259||objectId==274||objectId==205?1.:0.;\n    vec3 amber=vec3(1.04,.839,.684)*c+vec3(.167,.049,.012)*pow(max(0.,lum),2.);\n    vec3 evening=vec3(.462,.528,.695)*c+vec3(.028,.042,.094);\n    if(shore){\n      amber=mix(amber,vec3(1.168,.662,.488)*lum+vec3(.025,.016,.122),part==20?.611:.21);\n      evening=c*vec3(.291,.442,.641)+vec3(.052,.036,.127);\n    }else{\n      float practical=domain==5?bell((p.x+.08)*.553)*bell((p.z+4.95)*.756):domain==3?bell((p.z+6.26)*1.38):bell((p.z+7.98)*1.21);\n      if(domain>=6)practical=.659*bell(p.x)+.84*bell((p.x+1.046)*3.4);\n      evening+=vec3(.507,.21,.036)*c*practical;\n      evening=mix(evening,c*vec3(1.09,.906,.68),source);\n    }\n    c=c*(1.-warm-dusk)+amber*warm+evening*dusk;\n    vec2 uv=gl_FragCoord.xy/screenSize-.5;\n    c*=1.-.119*dot(uv,uv);\n    color=vec4(c,alpha);\n  \n  }";
    // uniforms every part of the room shares (the viewer's defaults: Villa colours, limewash, garnet vase, at rest)
    var shared = {
      timing: { value: [0, 0] }, phaseA: { value: new Float32Array(4) }, phaseB: { value: new Float32Array(4) },
      palette: { value: [0, 0] }, styleMix: { value: [1, 0] }, walls: { value: [1, 0, 0] },
      contact: { value: [0, 0, 0, 0] }, gesture: { value: [0, 0, 0, 0] }, stirred: { value: false },
      screenSize: { value: [1, 1] }, eye: { value: [0, 0, 0] }, metre: { value: M },
      liquidMap: { value: null }, reflectedRoom: { value: null },
      openDoor: { value: 0 }, bayMode: { value: 0 }, openBed: { value: 0 }, hour: { value: [0, 0] },
      shiftBed: { value: [Math.SQRT1_2 * (3.17 + 7.48), 0, Math.SQRT1_2 * (3.17 - 7.48)] }, backPass: { value: false }, lookingGlass: { value: null },
      sea0: { value: new Float32Array(4) }, sea1: { value: new Float32Array(4) }, sea2: { value: new Float32Array(4) },
      sea3: { value: new Float32Array(4) }, sea4: { value: new Float32Array(4) },
      // Riviera5: the reflection cut and hover-surface height (off until the hover reflections are wired), fading touch trails
      passCut: { value: -2 }, surfaceHeight: { value: -1 }, trailA: { value: new Float32Array([0, 0, 0, -9]) }, trailB: { value: new Float32Array([0, 0, 0, -9]) }
    };
    var extras = [];                                // the suite's own per-mesh notes (part, domain, response)
    var ZERO = new Float32Array(4);

    // ------------------------------------------------ the viewer's pointer play, verbatim, given this scene's camera
    function makePlay(env) {
      var canvas = env.canvas;
      const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
      const vase = { value: '0' };
      let active = 0, travel = null, ready = true, playing = env.playing, clock = 0, cameraRay = null;
      const extras = env.extras, fingers = new Map(), fromSuite = false;
      function opening() { return -1; }
      function localRoom(p) { return p; }
      function bedLocal(p) { return p; }
      let seaOrigin = 0;
      function queue() {}
      // A metre-scaled shallow wave field covers the limestone and the low woven rug.
      // Damped wave equation, 32 cells/m, fixed 90 Hz physics with an absorbing edge.
      function makeSurface(){
        const echoes=[]
        const W=320,H=272,N=W*H,dt=1/90
        const currentMap=new Uint8Array(N*4), drag=new Float32Array(N)
        let h=new Float32Array(N),last=new Float32Array(N)
        const packed=new Uint8ClampedArray(currentMap.buffer)
        let remaining=0,elapsed=0,previous=null,wet=false
        for(let y=0;y<H;y++)for(let x=0;x<W;x++){
          const b=Math.min(x,W-1-x,y,H-1-y)
          drag[y*W+x]=.978-.217*Math.pow(Math.max(0,1-b/10),2)
        }
        currentMap.fill(128)
        function dip(x,z,force,repeat=true) {
          if(repeat){
            echoes.push([x,z,.57*force,11],[x,z,.26*force,21])
          }
          const cx=32*(x+5.125)-.5,cy=32*(z+8.625)-.5
          const r=repeat?3.20:2.98
          for(let j=Math.max(1,Math.floor(cy-10));j<=Math.min(H-2,Math.ceil(cy+10));j++){
            for(let i=Math.max(1,Math.floor(cx-10));i<=Math.min(W-2,Math.ceil(cx+10));i++){
              const a=((i-cx)**2+(j-cy)**2)/(r*r)
              if(a>5.)continue
              let k=j*W+i
              const d=(1-a)*Math.exp(-a)*force
              last[k]=clamp(last[k]+d,-1.15,1.15)
              h[k]=clamp(h[k]-.35*d,-1.15,1.15)
            }
          }
          wet=true;remaining=2.55
        }
        function stroke(p,press=false){
          if(p===null){previous=null;return}
          let length=previous?Math.hypot(p[0]-previous[0],p[1]-previous[1]):99
          if(press||length>1.24){
            dip(p[0],p[1],press?.238:.184)
          }else{
            if(length<.036)return
            const n=Math.ceil(length/.079)
            for(let i=1;i<=n;i++){
              dip(previous[0]+(p[0]-previous[0])*i/n,previous[1]+(p[1]-previous[1])*i/n,.104*Math.min(1,length/(n*.076)))
            }
          }
          previous=p
        }
        function reset(){
          previous=null;echoes.length=0
          if(wet){h.fill(0);last.fill(0);currentMap.fill(128)}
          wet=false;elapsed=0;remaining=0
        }
        function tick(seconds){
          if(!wet)return false
          elapsed+=Math.min(.11,seconds)
          remaining-=seconds
          if(remaining<=0){reset();return false}
          while(elapsed>=dt){
            for(let i=echoes.length-1;i>=0;i--){
              const e=echoes[i]
              if(--e[3]===0){
                dip(e[0],e[1],e[2],false)
                echoes.splice(i,1)
              }
            }
            for(let y=1;y<H-1;y++)for(let k=W*y+1;k<W*y+W-1;k++){
              let p=h[k]
              const lap=h[k-1]+h[k+1]+h[k-W]+h[k+W]-4*p
              last[k]=p+drag[k]*(p-last[k])+.338*lap
            }
            const temp=last;last=h;h=temp
            elapsed-=dt
          }
          // Normal components, curvature and water displacement. Upload only during a wake.
          const fade=Math.min(1,remaining*2.3)
          for(let k=W+1;k<N-W-1;k++){
            const x=h[k+1]-h[k-1],y=h[k+W]-h[k-W]
            const lap=h[k-1]+h[k+1]+h[k-W]+h[k+W]-4*h[k]
            const i=k*4
            packed[i]=128+fade*x*446
            packed[i+1]=128+fade*y*446
            packed[i+2]=128+fade*lap*775
            packed[i+3]=128+fade*h[k]*198
          }
          return true
        }
        return {W,H,currentMap,stroke,reset,tick,get active(){return wet}}
      }
      const surfaceWater=makeSurface()
      function endBrush(){surfaceWater.stroke(null)}
      // Pick in room coordinates. Check the actual triangle meshes between the
      // camera and the floor so a stroke cannot begin on a cushion, vase or wall.
      // One pointer ray shared by all surfaces. It stops at the first actual object,
      // so a cushion shields the upholstery and a vase shields the table behind it.
      let blockers=[]
      // Ray / triangle intersection in object space, after a sorted bounding-box pass.
      function intersection(origin,ray,o,distance){
        const {points:P,triangles:I,offset}=o
        const x=origin[0]-offset[0],y=origin[1]-offset[1],z=origin[2]-offset[2]
        const [dx,dy,dz]=ray
        for(let j=0;j<I.length;j+=3){
          const a=I[j]*3,b=I[j+1]*3,c=I[j+2]*3
          const ax=P[a],ay=P[a+1],az=P[a+2]
          const ux=P[b]-ax,uy=P[b+1]-ay,uz=P[b+2]-az
          const vx=P[c]-ax,vy=P[c+1]-ay,vz=P[c+2]-az
          const px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx
          const det=ux*px+uy*py+uz*pz
          if(det<1e-10&&det> -1e-10)continue
          const sx=x-ax,sy=y-ay,sz=z-az
          const u=(sx*px+sy*py+sz*pz)/det
          if(u<0||u>1)continue
          const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux
          const v=(dx*qx+dy*qy+dz*qz)/det
          if(v<0||u+v>1)continue
          const t=(vx*qx+vy*qy+vz*qz)/det
          if(t>.025&&t<distance)distance=t
        }
        return distance
      }
      // Reach the spaces between fine leaves as well as the individual petals.
      // These volumes end in front of the next piece of furniture.
      const sprigs=[
        [99,.084,.836,-5.39,.438,.212,.088],
        [60,3.75,1.132,-7.48,.346,.138,.167],
        [120,-3.103,1.796,-5.67,.559,.578,.487],
        [138,-3.455,2.361,-9.463,.43,.78,.216],
        [108,2.147,1.991,-6.894,.365,.285,.126],
        [106,-1.55,1.323,-6.76,.205,.122,.199]
      ]
      // Use the same transform as the exterior meshes, including the two rotated loggias.
      function localSpray(n,x,y,z,rx,ry,rz,room=active){
       if(room===5){x+=bedX;z-=bedD}
       const pos=bedroom(x,-z,y)
       return [n,...pos,rx,ry,rz]
      }
      function flowerVolumes(){
       const room=active===4?seaOrigin:active
       if(room!==6&&room!==5)return sprigs
       const x=-3.473,z=-9.49
       let bloom
       if(room===5)bloom=localSpray(138,x+.915-1.43,2.374,z+1.77+1.573,.40,.69,.38,5)
       else{
         const dx=x+3.22,dz=z+7.5,c=Math.cos(.222),s=Math.sin(.222)
         bloom=localSpray(138,dx*c+s*dz-.076-3.31,2.347,-s*dx+c*dz+.082-4.38,.417,.68,.343,6)
       }
       if(active===4)return [bloom]
       return room===6?[bloom,localSpray(366,-.058,1.315,-4.96,.468,.209,.298),localSpray(380,3.855,1.48,-6.37,.308,.535,.305)]:
       [bloom,localSpray(254,-1.43,1.106,-6.177,.302,.191,.249),localSpray(269,2.518,1.106,-6.177,.302,.191,.249)]
      }
      function chairIndex(p){
       const [x,,z]=localRoom(p)
       return x< -1.375?4:x>1.215?5:(z< -4.95?2:0)+(x>-.08?1:0)
      }
      function groupHit(hit){
       if(!hit)return 0
       const group=objectGroup(hit.node)
       return group===53?39+chairIndex(hit.point):group
      }
      function visibleOpening(e,hit){
       const id=opening(e)
       if(!id)return 0
       if(!hit)return id
       if(id===4){
         // A chair, plant pot or table can sit in front of an arch.
         const n=hit.node
         if(n>=124&&n<=132||n===199||n===200||n===303||n===304)return 4
         if(groupHit(hit)||isGround(hit))return 0
       }else if(groupHit(hit)!==55&&groupHit(hit)>0)return 0
       return id
      }
      
      function pickRoom(e){
        if(!ready||travel||!cameraRay)return null
        const b=canvas.getBoundingClientRect()
        const u=(e.clientX-b.left)/b.width,v=(e.clientY-b.top)/b.height
        if(u<0||v<0||u>1||v>1)return null
        const {right,up,forward,eye,scale,aspect}=cameraRay
        const ray=forward.map((f,i)=>f+((u*2-1)*right[i]*aspect+(1-2*v)*up[i])/scale)
        const point=t=>[eye[0]+t*ray[0],eye[1]+t*ray[1],eye[2]+t*ray[2]]
        let nearest=46,node=0
        if(active!==5&&active!==6&&active!==4&&ray[1]<-.04){
          const t=-eye[1]/ray[1],x=eye[0]+t*ray[0],z=eye[2]+t*ray[2]
          if(x>=-4.696&&x<=4.64&&z>=-8.35&&z<=-.35&&(x>=-2.74||.682*(x+2.74)+.732*(z+8.38)>=.04)){
            node=((x-.099)/2.36)**2+((z+5.826)/1.46)**2<1.035?78:18
            nearest=node===78?(.021-eye[1])/ray[1]:t
          }
        }
        for(const [n,cx,cy,cz,rx,ry,rz] of flowerVolumes()){
          if(active===4&&n!==138)continue
          const x=(eye[0]-cx)/rx,y=(eye[1]-cy)/ry,z=(eye[2]-cz)/rz
          const a=ray[0]/rx,d=ray[1]/ry,f=ray[2]/rz
          const A=a*a+d*d+f*f,B=x*a+y*d+z*f,D=B*B-A*(x*x+y*y+z*z-1)
          if(D<=0)continue
          const t=(-B-Math.sqrt(D))/A
          if(t>0&&t<nearest){node=n;nearest=t}
        }
        const candidates=[]
        outside:for(const o of blockers){
          const ds=extras[o.node]?.domain||0
          if(active===5?ds!==3:active===6?ds!==5&&ds!==7:ds===3||ds===5||ds===7)continue
          if(active===4&&(o.node<133||o.node>140)||o.node===144&&vase.value!=='1')continue
          if((active===6||active===5||active===4)&&o.node>=133&&o.node<=140)continue
          let lo=.025,hi=nearest
          for(let i=0;i<3;i++){
            const a=(o.min[i]-eye[i])/(ray[i]||1e-9),b=(o.max[i]-eye[i])/(ray[i]||1e-9)
            lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
            if(hi<lo)continue outside
          }
          candidates.push([lo,o])
        }
        candidates.sort((a,b)=>a[0]-b[0])
        for(const [d,o] of candidates){
          if(d>nearest)break
          const t=intersection(eye,ray,o,nearest)
          if(t<nearest){
            const ds=extras[o.node]?.domain
            if(ds===7&&bedLocal(point(t))[0]<-1.202)continue
            if(ds===5&&o.node===294){const [x,,z]=localRoom(point(t));if(.8813*(x+4.16)+.4725*(z+3.88)<-.014)continue}
            node=o.node;nearest=t
          }
        }
        return node?{node,point:point(nearest)}:null
      }
      function isGround(h){return h&&(h.node===18||h.node===78||extras[h.node]?.part===15||extras[h.node]?.part===18)}
      function wetCoord(h){const p=active===5?bedLocal(h.point):active===6?localRoom(h.point):h.point;return [p[0],p[2]]}
      function floorHit(e){
        const h=pickRoom(e)
        return isGround(h)?wetCoord(h):null
      }
      // Water contacts remain anchored to the same patch of ocean as the viewer turns.
      // Convert rays from either room into the coordinates of the sea surface.
      const swell=Array.from({length:5},()=>new Float32Array(4))
      let waveIndex=0,lastSwell=-10
      function calmSea(){
        for(const wave of swell)wave.fill(0)
        lastSwell=-10;waveIndex=0
      }
      function touchSea(e,press,hit){
        if(!ready||!cameraRay||travel||!playing||fingers.size>1)return false
        if(active!==4&&(opening(e)!==4||hit))return false
        const rect=canvas.getBoundingClientRect()
        const {eye,forward,right,up,scale,aspect,inSuite}=cameraRay
        const left=((e.clientX-rect.left)/rect.width*2-1)*aspect/scale
        const top=(1-(e.clientY-rect.top)/rect.height*2)/scale
        const ray=forward.map((v,k)=>v+left*right[k]+top*up[k])
        if(ray[1]>=-.027)return false
        const distance=(-.226-eye[1])/ray[1]
        if(distance<=.36||distance>59)return false
        const at=eye.map((v,k)=>v+distance*ray[k])
        let [sx,,sz]=inSuite?bedLocal(at):at
        if(cameraRay.area===1){
          const [x,,z]=localRoom(at),s=Math.sin(.222),c=Math.cos(.222)
          sx=c*(x+3.31)-s*(z+4.38)-3.22
          sz=s*(x+3.31)+c*(z+4.38)-7.5
        }
        if(inSuite){sx-=.915;sz-=1.77}
        const ahead=-(sx+3.22)*.456451-(sz+7.50)*.889749
        if(ahead<.8||ahead>57)return false
        const radius=clamp(.106*distance,.50,2.06)
        const prior=swell[(waveIndex+4)%5]
        if(!press&&(clock-lastSwell<.146||clock-lastSwell<.83&&Math.hypot(prior[0]-sx,prior[1]-sz)<radius*.26))return true
        swell[waveIndex].set([sx,sz,clock,radius])
        waveIndex=(waveIndex+1)%5; lastSwell=clock
        queue()
        return true
      }
      function brushRoom(e,strong=false,h=pickRoom(e)){
        const floor=isGround(h)
        if(playing&&touchSea(e,strong,h)){
          endBrush();dropTarget();return true
        }
        if(playing){
          surfaceWater.stroke(floor?wetCoord(h):null,strong)
          targetSurface(floor?null:h,e,strong)
          if(h)queue()
        }
        return !!floor
      }

      // Independent spring states let the last object settle as the next one reacts.
      // Shared response groups follow real assembly boundaries, irrespective of UV atlas.
      function objectGroup(i){
        if(i>=154){
         if(i===251)return 23
         if(i===266)return 24
         if(i>=245&&i<=250)return 51
         if(i>=260&&i<=265)return 52
         if(i>=208&&i<=215)return 54
         if(i>=313&&i<=326)return 50
         if(i===327||i===328)return 49
         if(i>=330&&i<=333||i>=357&&i<=363)return 37
         if(i>=334&&i<=336||i===339||i===341)return 53
         if(i===378)return 47
         if(i>=401&&i<=434)return 55
         if(i===437)return 47
         return extras[i]?.response||0
 }
 if(i===96)return 15
 if(i===115)return 18
 if(i>=128&&i<=132)return 56


        // Walls intercept the pointer without triggering a reaction.
        if(i>=23&&i<=28)return 1
        if((i>=19&&i<=36)||(i>=44&&i<=48)||i===51||i===52)return 0
        if(i===57||i>=59&&i<=62)return 3
        if(i>=37&&i<=58)return 2
        if(i>=63&&i<=65)return 4
        if(i>=66&&i<=75)return 5+Math.floor((i-66)/2)
        if(i===76||i===77)return 10
        if(i>=79&&i<=89)return 11
        if(i===90||i===91)return 12
        if(i>=92&&i<=94)return 13
        if(i===95)return 14
        if(i>=96&&i<=100||i===144)return 15
        if(i>=101&&i<=107)return 16
        if(i>=108&&i<=113)return 17
        if(i>=114&&i<=123)return 18
        if(i>=133&&i<=140)return 19
        if(i===149||i===150)return 20
        return 0
      }
      // Two fading contacts are kept per material. Each is anchored in world space.
      function remember(r,hit,press){
       const p=hit.point
       const d=Math.hypot(p[0]-r.ink[0],p[1]-r.ink[1],p[2]-r.ink[2])
       if(press||clock-r.ink[3]>.91||d>.78){
        r.trailA[3]=r.trailB[3]=-9
        r.ink.set(p);r.ink[3]=clock
       }else if(d>.058&&clock-r.ink[3]>.063){
        r.trailB.set(r.trailA)
        r.trailA.set(r.ink);r.trailA[3]=clock
        r.ink.set(p);r.ink[3]=clock
       }
      }
      function clearTrail(){return new Float32Array([0,0,0,-9])}
      function isDrawingWater(){return !targetId||drawing!==null}
      function hoverPlane(){
        if(active===4||travel||!playing)return -1
        if(surfaceWater.active&&isDrawingWater())return .011
        const pressured=i=>reactions[i].point[3]>.022
        const fallback=surfaceWater.active?.011:-1
        if(active===6)return pressured(37)?.802:fallback
        if(active===5)return pressured(51)||pressured(52)?.61:pressured(34)?.432:fallback
        return pressured(12)?.366:fallback
      }
      
      function newSpring(){
        return {point:new Float32Array(4),flow:new Float32Array(4),v:0,tilt:0,omega:0,
          ink:clearTrail(),trailA:clearTrail(),trailB:clearTrail(),age:0,alive:false,aim:[0,0,0],dir:1,last:-100,impulse:0}
      }
      let reactions=Array.from({length:57},newSpring),targetId=0,releaseAt=0,lastX=null
      function dropTarget(latched=false){
        if(latched&&targetId){releaseAt=clock+.52;return}
        targetId=0;releaseAt=0
      }
      function quietObjects(){
        dropTarget()
        reactions=Array.from({length:57},newSpring)
        lastX=null
      }
      function targetSurface(hit,e,press){
        const k=groupHit(hit)
        const dx=lastX==null?0:e.clientX-lastX
        lastX=e.clientX;releaseAt=0
        if(!k){dropTarget();return}
        const r=reactions[k]
        remember(r,hit,press)
        const heading=Math.abs(dx)>1?Math.sign(dx):(k%3===0?-1:1)
        if(!r.alive||r.point[3]<.025||Math.hypot(...hit.point.map((x,i)=>x-r.point[i]))>1.26)r.point.set(hit.point,0)
        if((targetId!==k||press)&&clock-r.last>.195){
          r.dir=heading;r.age=0;r.last=clock
          r.omega=clamp(r.omega+r.dir*(press?8.9:7.95),-10.5,10.5)
          r.v+=press?3.3:1.95
        }
        if(k===targetId){
          r.impulse=clamp(r.impulse+dx*1.65/Math.max(300,canvas.clientWidth),-.61,.61)
        }
        r.alive=true;r.aim=hit.point;targetId=k
      }
      function advanceObjects(dt){
        if(releaseAt&&clock>=releaseAt)dropTarget()
        const n=Math.max(1,Math.ceil(dt*120)),h=dt/n
        for(let k=1;k<reactions.length;k++){
          const r=reactions[k]
          if(!r.alive)continue
          const fabric=k>=4&&k<=11||k>=27&&k<=33||k>=39&&k<=44
          const wind=k===3||k===15||k===18||k===19||k>=20&&k<=24||k===35||k===36||k===38||k===47||k===48||k===56
          const speed=fabric?14.6:k===1?8.8:11.7
          const drag=fabric?.54:.87
          const pendant=k===17||k===25||k===26||k===46
          const freq=pendant?5.4:wind?8.0:k===11?7.35:10.9
          const damp=pendant?.28:wind?.31:.50
          const goal=Number(k===targetId)
          r.age+=dt
          const breeze=wind?.307*Math.sin(4.37*r.age+.372*k)+.104*Math.sin(7.82*r.age):.074*Math.sin(2.89*r.age)
          const tilt=goal*(r.dir*(pendant?.07:.234)+r.impulse+breeze)
          let p=r.point[3]
          for(let j=0;j<n;j++){
            r.v+=(speed*speed*(goal-p)-2*drag*speed*r.v)*h
            p+=r.v*h
            r.omega+=(freq*freq*(tilt-r.tilt)-2*damp*freq*r.omega)*h
            r.tilt+=r.omega*h
          }
          r.impulse*=Math.exp(-dt*4.1)
          for(let i=0;i<3;i++)r.point[i]+=(r.aim[i]-r.point[i])*(1-Math.exp(-dt*(k===1?6.9:16.)))
          r.point[3]=p
          r.flow[0]=r.tilt;r.flow[1]=r.age;r.flow[2]=r.dir;r.flow[3]=r.impulse
          if(!goal&&Math.abs(p)+Math.abs(r.tilt)+.06*(Math.abs(r.omega)+Math.abs(r.v))<.0017)reactions[k]=newSpring()
        }
      }


      return {
        surface: surfaceWater, blockers: blockers,
        setRay: function (r) { cameraRay = r; }, ray: function () { return cameraRay; }, setClock: function (c) { clock = c; },
        brushRoom: brushRoom, endBrush: endBrush, dropTarget: dropTarget, quietObjects: quietObjects,
        advanceObjects: advanceObjects, objectGroup: objectGroup,
        reactions: function () { return reactions; }, resetX: function () { lastX = null; }
      };
    }
    var renderer = S.Gl && S.Gl.renderer;
    var play = makePlay({ canvas: renderer ? renderer.domElement : document.body,
      playing: !matchMedia('(prefers-reduced-motion: reduce)').matches, extras: extras });
    var items = [];

    var data = null, maps = {}, want = 0, got = 0, salon = null, clip = null, clockStart = performance.now();
    function arrived() { if (++got === want) build(); }
    var roomLoading = false;
    function roomPageNow() { return /^\/(step-inside|homev4)\//.test(location.pathname); }
    function loadRoom() {
      if (roomLoading) return;
      roomLoading = true;
      want++;
      var files = roomFiles();
      files.bin.then(function (b) { data = b; arrived(); })
        .catch(function (e) { console.warn('[home] Riviera room not loaded:', e); });
      var TexCls = H.textRT && H.textRT.texture && H.textRT.texture.constructor;
      // the viewer shows texture values as they are: no colour conversion, no flip
      var dress = function (t) { t.flipY = false; t.encoding = 3000; t.anisotropy = 4; t.needsUpdate = true; return t; };
      [0, 1, 2, 3, 4, 5, 6, 7].forEach(function (k) {
        want++;
        files.tex[k].then(function (bmp) {
          if (bmp && TexCls) { maps[k] = dress(new TexCls(bmp)); arrived(); return; }
          A.textureLoader.load(ROOM_TEX(k), function (t) { maps[k] = dress(t); arrived(); }, undefined,
            function (e) { console.warn('[home] Riviera texture not loaded:', k, e); });
        });
      });
      }
    // until our room is built a room page never shows the old one: hidden every frame (the engine shows it again on arrival)
    (function guard() {
      if (salon) return;
      if (roomPageNow()) [H.water, H.rocks, H.land, H.grass, H.homeRoom, H.ball, H.ballContainer, H.world].forEach(function (o) { if (o) o.visible = false; });
      requestAnimationFrame(guard);
    })();
    if (roomPageNow()) loadRoom();
    else {
      (function heading() { if (roomLoading) return; if (roomPageNow()) return loadRoom(); setTimeout(heading, 250); })();
    }

    function build() {
      try { performance.mark('mp-build'); } catch (e) {}
      var n = new DataView(data).getUint32(0, true);
      var head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n)));
      var base = 4 + n;
      clip = head.clip;
      built = { head: head, base: base };
      var geos = head.geoms.map(function (g) {
        var geo = new Geometry();
        geo.setAttribute('position', new Attr(new Uint16Array(data, base + g.position, g.count * 3), 3));
        if (g.uv != null) geo.setAttribute('uv', new Attr(new Float32Array(data, base + g.uv, g.count * 2), 2));
        if (g.normal != null) geo.setAttribute('normal', new Attr(new Int8Array(data, base + g.normal, g.count * 3), 3, true));
        if (g.tint != null) geo.setAttribute('tint', new Attr(new Uint16Array(data, base + g.tint, g.count * 4), 4, true));
        (g.deltas || []).forEach(function (o, i) {
          geo.setAttribute('delta' + i, new Attr(new Int8Array(data, base + o, g.count * 3), 3));
        });
        var IA = g.indexType === 5125 ? Uint32Array : g.indexType === 5123 ? Uint16Array : Uint8Array;
        geo.setIndex(new Attr(new IA(data, base + g.index, g.indexCount), 1));
        return geo;
      });
      var defaults = { tint: [1, 1, 1, 1], uv: [0, 0], normal: [0, 1, 0] };
      shared.lookingGlass.value = maps[0];
      for (var k = 0; k < 8; k++) defaults['delta' + k] = [0, 0, 0];

      salon = new Group();
      salon.scale.setScalar(M);
      // the room's own first camera lands on the engine's home camera, looking the same way
      var turn = new Quat().setFromAxisAngle(new Vec3(0, 1, 0), YAW).multiply(LOOK.clone().invert ? LOOK.clone().invert() : LOOK.clone().inverse());
      salon.quaternion.copy(turn);
      var at = EYE.clone().applyQuaternion(turn).multiplyScalar(M);
      salon.position.set(HOME.x - at.x, HOME.y - at.y, HOME.z - at.z);
      salon.visible = false;

      head.draws.forEach(function (d, i) {
        var g = head.geoms[d.geo];
        var u = Object.assign({}, shared, {
          offset: { value: d.shift }, posMin: { value: g.posMin }, posStep: { value: g.posStep },
          deltaScale: { value: g.deltas ? g.deltaScale : 0 }, part: { value: d.part }, objectId: { value: d.node }, zone: { value: d.zone || 0 },
          contact: { value: ZERO }, gesture: { value: ZERO }, domain: { value: d.domain || 0 }, finishCode: { value: d.finish || 0 },
          rose: { value: [23, 24, 25, 26, 27, 30, 31, 32, 33, 34].indexOf(d.node) >= 0 ? 1 : [37, 38, 39, 40, 41, 44, 45, 46, 47, 48, 49, 51, 52].indexOf(d.node) >= 0 ? 2 : 0 },
          textured: { value: d.tex >= 0 }, atlas: { value: maps[head.textures[Math.max(0, d.tex)]] }
        });
        var mat = new Shader({
          uniforms: u, vertexShader: VERT, fragmentShader: FRAG, glslVersion: '300 es',
          transparent: !!d.blend, depthWrite: !d.blend, side: 2
        });
        mat.defaultAttributeValues = defaults;
        var mesh = new Mesh(geos[d.geo], mat);
        mesh.frustumCulled = false;
        mesh.renderOrder = i;
        mesh.name = 'riviera-' + d.node;
        salon.add(mesh);
        var nd = d.node;
        if (nd >= 154) extras[nd] = { part: d.part, domain: d.domain, response: d.zone > 0 ? d.zone : 0 };
        items.push({ mesh: mesh, u: u, part: d.part, group: play.objectGroup(d.node), node: nd, domain: d.domain || 0, finish: d.finish || 0,
          coast: nd >= 125 && nd <= 127 || nd >= 133 && nd <= 140 || nd >= 145 && nd <= 147 || nd === 153 });
        mesh.visible = atRest(items[items.length - 1]);    // the dining room and the suite stay unseen until their doors open
      });
      water();
      listen();
      seaSetup();
      suiteReady = true;
      bgCompile(items.map(function (it) { return it.mesh; }), function (show) {
        try { performance.mark('mp-compiled'); } catch (e) {}
        warmSoft(function () {
          try { performance.mark('mp-warmed'); } catch (e) {} try { warmRoom(); } catch (e) { console.warn('[home] warm-up skipped:', e); } if (show) show(); document.documentElement.classList.remove('mp-room-wait'); });
      });
      (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(ensureBlockers);
      start();
    }

    // ------------------------------------------------ pick meshes: the room's own triangles, as the viewer builds them
    var built = null, blockersReady = false;
    function ensureBlockers() {
      if (blockersReady || !built) return;
      blockersReady = true;
      var head = built.head, base = built.base;
      head.draws.forEach(function (d) {
        var node = d.node;
        if (d.part === 22 || node === 18 || node === 78 || node >= 151 || node >= 124 && node <= 132 || node >= 145 && node <= 147) return;
        var g = head.geoms[d.geo], q = new Uint16Array(data, base + g.position, g.count * 3);
        var points = new Float32Array(g.count * 3);
        for (var i = 0; i < points.length; i++) points[i] = q[i] * g.posStep[i % 3] + g.posMin[i % 3];
        (g.deltas || []).forEach(function (o) {
          var dl = new Int8Array(data, base + o, g.count * 3);
          for (var i = 0; i < points.length; i++) points[i] += .5 * dl[i] * g.deltaScale;
        });
        var IA = g.indexType === 5125 ? Uint32Array : g.indexType === 5123 ? Uint16Array : Uint8Array;
        var triangles = new IA(data, base + g.index, g.indexCount);
        var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        for (var k = 0; k < points.length; k++) {
          var j = k % 3, v = points[k] + d.shift[j];
          if (v < min[j]) min[j] = v;
          if (v > max[j]) max[j] = v;
        }
        play.blockers.push({ node: node, offset: d.shift, min: min, max: max, points: points, triangles: triangles });
      });
    }

    // ------------------------------------------------ the floor water: its height field and the mirrored room
    var liquid = null, mirror = null, mirrorCam = null, Mat4 = null, flip = null, keepColor = null;
    var RT = S.Gl && S.Gl.composer && S.Gl.composer.renderTarget1 ? S.Gl.composer.renderTarget1.constructor : null;
    function water() {
      var Tex = maps[0].constructor, s = play.surface;
      liquid = new Tex();
      liquid.image = { data: s.currentMap, width: s.W, height: s.H };
      liquid.isDataTexture = true;
      liquid.flipY = false; liquid.generateMipmaps = false; liquid.unpackAlignment = 1;
      liquid.minFilter = liquid.magFilter = 1006; liquid.encoding = 3000;
      liquid.needsUpdate = true;
      shared.liquidMap.value = liquid;
      shared.reflectedRoom.value = maps[0];
      Mat4 = salon.matrixWorld.constructor;
      // the viewer mirrors the room in the plane 1 cm above the floor
      flip = new Mat4().set(1, 0, 0, 0, 0, -1, 0, .02, 0, 0, 1, 0, 0, 0, 0, 1);
      keepColor = room.material.color.clone();
    }
    function reflect(cam) {
      if (!renderer || !RT) return;
      var W = renderer.domElement.width, Hh = renderer.domElement.height, aspect = W / Hh;
      var w = Math.floor(Math.min(840, W, 790 * aspect)), h = Math.max(2, Math.floor(w / aspect));
      if (w < 2) return;
      if (!mirror || mirror.width !== w || mirror.height !== h) {
        if (mirror) mirror.dispose();
        mirror = new RT(w, h);
        mirror.texture.generateMipmaps = false;
      }
      if (!mirrorCam) { mirrorCam = cam.clone(); mirrorCam.matrixAutoUpdate = false; }
      mirrorCam.projectionMatrix.copy(cam.projectionMatrix);
      mirrorCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      var S2 = salon.matrixWorld, inv = new Mat4().copy(S2).invert();
      mirrorCam.matrixWorld.copy(S2).multiply(flip).multiply(inv).multiply(cam.matrixWorld);
      mirrorCam.matrixWorldNeedsUpdate = false;
      // the rug, floor, sea floor surface and fish stay out of the reflection
      var hidden = [];
      items.forEach(function (it) {
        if ((it.part === 18 || it.part === 15 || it.part === 23 || it.part === 22) && it.mesh.visible) { it.mesh.visible = false; hidden.push(it.mesh); }
      });
      shared.stirred.value = false;
      shared.reflectedRoom.value = maps[0];
      var keepTarget = renderer.getRenderTarget(), keepAuto = renderer.autoClear, keepAlpha = renderer.getClearAlpha();
      renderer.getClearColor(keepColor);
      renderer.setRenderTarget(mirror);
      renderer.setClearColor(0xecdfcc, 1);
      renderer.clear();
      renderer.autoClear = false;
      renderer.render(salon, mirrorCam);
      renderer.autoClear = keepAuto;
      renderer.setClearColor(keepColor, keepAlpha);
      renderer.setRenderTarget(keepTarget);
      hidden.forEach(function (m) { m.visible = true; });
      shared.reflectedRoom.value = mirror.texture;
      shared.stirred.value = true;
    }

    // ------------------------------------------------ each frame, while the room is at rest in view
    var playClock = 0, lastStep = 0, wasLive = false, inverse = null;
    function playStep() {
      var now = performance.now(), dt = lastStep ? Math.min(.13, (now - lastStep) / 1000) : 0;
      lastStep = now;
      var cam = H.camera;
      var live = !sea && !trip && stop === 'room' && !!salon && salon.visible && cam.position.distanceTo(HOME) < REST;
      if (!live) {
        if (wasLive) {
          play.endBrush(); play.quietObjects(); play.surface.reset();
          items.forEach(function (it) { it.u.contact.value = ZERO; it.u.gesture.value = ZERO; });
          shared.stirred.value = false;
          if (liquid) liquid.needsUpdate = true;
        }
        wasLive = false;
        return;
      }
      wasLive = true;
      if (suiteWanted) { suiteWanted = false; if (/^\/(step-inside|homev4)\//.test(location.pathname)) tripGo('dining'); }
      playClock += dt;
      play.setClock(playClock);
      // the camera as the viewer describes it, in the room's metres
      inverse = inverse || new Mat4();
      inverse.copy(salon.matrixWorld).invert();
      var e = cam.matrixWorld.elements;
      var eye = new Vec3(e[12], e[13], e[14]).applyMatrix4(inverse);
      var right = new Vec3(e[0], e[1], e[2]).transformDirection(inverse);
      var up = new Vec3(e[4], e[5], e[6]).transformDirection(inverse);
      var fwd = new Vec3(-e[8], -e[9], -e[10]).transformDirection(inverse);
      play.setRay({ eye: [eye.x, eye.y, eye.z], forward: [fwd.x, fwd.y, fwd.z], right: [right.x, right.y, right.z],
        up: [up.x, up.y, up.z], scale: 1 / Math.tan(cam.fov * Math.PI / 360), aspect: cam.aspect });
      shared.eye.value = [eye.x, eye.y, eye.z];
      if (renderer) shared.screenSize.value = [renderer.domElement.width, renderer.domElement.height];
      var wasWet = play.surface.active;
      play.surface.tick(dt);
      play.advanceObjects(dt);
      var R = play.reactions();
      items.forEach(function (it) {
        var r = it.group ? R[it.group] : null;
        it.u.contact.value = r ? r.point : ZERO;
        it.u.gesture.value = r ? r.flow : ZERO;
      });
      var wet = play.surface.active;
      if (wet || wasWet) liquid.needsUpdate = true;
      if (wet) reflect(cam); else shared.stirred.value = false;
    }

    // ------------------------------------------------ the pointer: hover brushes, a press brushes harder
    function overPage(t) {
      return !!(t && t.closest && t.closest('a,button,input,select,textarea,label,[role="button"],nav,header,form,.menu'));
    }
    function calm() { play.endBrush(); play.dropTarget(); play.resetX(); }
    function listen() {
      window.addEventListener('pointermove', function (e) {
        if (!wasLive) return;
        if (overPage(e.target)) { calm(); return; }
        if (e.pointerType === 'touch' && !e.buttons) return;
        ensureBlockers();
        play.brushRoom(e, false);
      }, { passive: true });
      window.addEventListener('pointerdown', function (e) {
        if (!wasLive || overPage(e.target) || (e.button !== undefined && e.button !== 0)) return;
        ensureBlockers();
        play.brushRoom(e, true);
      }, { passive: true });
      window.addEventListener('pointerup', function (e) {
        play.endBrush();
        if (e.pointerType === 'touch' || e.pointerType === 'pen') play.dropTarget(true);
      }, { passive: true });
      window.addEventListener('pointercancel', calm, { passive: true });
      window.addEventListener('blur', calm);
      document.documentElement.addEventListener('mouseleave', calm);
    }

    // ------------------------------------------------ the arches: a click flies out through the window to the sea
    // The viewer's own flight: the same camera states (its camera 0 and its sea camera), the same 3.2 second ease with
    // the small rise over the arc lamp and the turn, and the same lens change from the room's wide view to the coast
    // lens. Out at sea only the coast is drawn, as in the viewer. A button, Escape or a double-click flies back, and
    // the camera hands back to the engine exactly where the engine has it, so nothing jumps.
    var sea = null, seaTap = null, seaBack = null, seaCopy = null, wheelLock = 0, touchY = null;
    // from the sea view on to the projects page, through the page's own link and transition
    function seaToProjects() {
      if (!(sea && sea.toSea) && stop !== 'sea') return;
      var a = document.querySelector('.js-view-projects-btn a, .js-view-projects-btn .js-btn');
      if (!a) return;
      if (sea) sea.leaving = performance.now() + 6000; else tripLeaving = performance.now() + 6000;
      seaShowBack(false);
      a.click();
    }
    // one scroll step: down from the room flies out to the sea, down again goes to the projects, up comes back in
    function seaStep(down) {
      var now = performance.now();
      if (now < wheelLock) return true;
      var atHome = wasLive && !sea && !trip && stop === 'room', out = sea && sea.toSea && sea.elapsed >= sea.span && !sea.leaving;
      if (trip || sea && !out) return true;           // still flying: hold the page still
      if (out) { wheelLock = now + 1200; if (down) seaToProjects(); else seaHome(); return true; }
      // the room's own scroll is always the walk to the bedroom, also while the camera is still settling (the engine's
      // scroll would take it to Contact)
      if (down && (atHome || stop === 'room' && window.__mpLuxOn)) { wheelLock = now + 1200; tripGo('dining'); return true; }
      if (stop === 'dining') { wheelLock = now + 1200; tripGo(down ? 'bed' : 'room'); return true; }
      if (stop === 'bed') { wheelLock = now + 1200; tripGo(down ? 'sea' : 'dining'); return true; }
      if (stop === 'sea') { if (tripLeaving) return true; wheelLock = now + 1200; if (down) seaToProjects(); else tripGo('bed'); return true; }
      return false;
    }
    function ours() { return /^\/(step-inside|homev4)\//.test(location.pathname) && (wasLive || !!window.__mpLuxOn || !!sea || !!trip || stop !== 'room'); }
    // ------------------------------------------------ the walk: the viewer's gallery, suite and balcony paths, verbatim
    // living room -> dining gallery -> master suite -> out to the sea, as the viewer's own scroll goes
    var VA = Math.PI / 4, VK = Math.SQRT1_2, BED_X = 3.17, BED_D = 7.48;
    function vwBed(x, y, h) { return [4.96 + VK * (x + y), h, -6.22 + VK * (x - y)]; }
    function vwLocal(p) { return [(p[0] - 4.96 + p[2] + 6.22) * VK, p[1], (p[2] + 6.22 - p[0] + 4.96) * VK]; }
    function vwBedLocal(p) { var b = vwLocal(p); return [b[0] - BED_X, b[1], b[2] + BED_D]; }
    function vwRig(eye, yaw, pitch, focus, d, zoom) {
      d = d || 0; zoom = zoom || 1;
      var b = d * Math.cos(pitch);
      return [eye[0] - b * Math.sin(yaw), eye[1] + d * Math.sin(pitch), eye[2] - b * Math.cos(yaw), d, yaw, pitch, focus, zoom];
    }
    function vwLens(s) {
      var b = s[3] * Math.cos(s[5]);
      return [s[0] + b * Math.sin(s[4]), s[1] - s[3] * Math.sin(s[5]), s[2] + b * Math.cos(s[4]), s[4], s[5], s[6] * s[7]];
    }
    function vwMaster(x, y, h, a, p, f, d) { return vwRig(vwBed(x, y, h), a - VA, p, f, d); }
    function vwSuite(x, d, h, a, p, f, r) { return vwMaster(BED_X + x, BED_D + d, h, a, p, f, r); }
    function vwDiningView() { return vwMaster(.326, .827, 1.383, .121, .004, 1.974, .69); }
    function vwBedView() { return vwSuite(.015, .784, 1.247, .095, -.012, 2.017, 2.10); }
    function vwSeaView() { return vwSuite(-2.88, 6.965, 1.433, .474, -.063, 3.50, .77); }
    function vwWay(kind) {
      if (kind === 'gallery') return [
        null, vwRig([.64, 1.393, -1.356], -.381, -.025, 2.012),
        vwRig([1.561, 1.43, -2.59], -.686, -.012, 2.17),
        vwMaster(.021, -3.35, 1.445, .01, .0, 2.286),
        vwMaster(-.057, -1.86, 1.433, -.012, .01, 2.15),
        vwMaster(-.112, -1.357, 1.41, -.018, .003, 2.085),
        vwMaster(-.098, -.781, 1.382, -.036, -.01, 2.21),
        vwMaster(.013, .155, 1.382, .018, -.009, 2.125), vwDiningView()];
      if (kind === 'suite') return [
        vwDiningView(), vwMaster(.632, 1.347, 1.426, .01, -.062, 2.121),
        vwMaster(1.781, 1.854, 1.469, -.133, -.038, 2.032),
        vwMaster(2.712, 2.729, 1.479, -.116, -.006, 2.129),
        vwMaster(3.061, 4.2, 1.479, -.063, .003, 2.124),
        vwSuite(-.071, -1.855, 1.441, -.03, .004, 2.172),
        vwSuite(-.124, -1.385, 1.381, -.042, -.013, 2.109),
        vwSuite(-.112, -.772, 1.346, -.046, -.022, 2.247),
        vwSuite(-.062, .139, 1.297, .009, -.019, 2.223), vwBedView()];
      return [
        vwBedView(), vwSuite(-.37, 1.554, 1.311, .324, .001, 2.34),
        vwSuite(-.943, 2.56, 1.357, .42, -.012, 2.46),
        vwSuite(-1.394, 3.678, 1.392, .352, -.024, 2.605),
        vwSuite(-1.744, 4.914, 1.427, .361, -.031, 2.792),
        vwSuite(-2.227, 6.136, 1.442, .461, -.052, 3.171), vwSeaView()];
    }
    // the viewer's dolly: eased ends, a Catmull-Rom through the keys
    function vwDolly(keys, t) {
      if (t <= 0) return keys[0];
      if (t >= 1) return keys[keys.length - 1];
      var n = keys.length - 1, a = Math.min(t, 1 - t), w = .132;
      var v = (a >= w ? t : t < .5 ? a * a * (2 - a / w) / w : 1 - a * a * (2 - a / w) / w) * n;
      var i = Math.min(n - 1, Math.floor(v)), f = v - i;
      var s0 = vwLens(keys[Math.max(0, i - 1)]), b = vwLens(keys[i]), c = vwLens(keys[i + 1]), d = vwLens(keys[Math.min(n, i + 2)]);
      var q = b.map(function (p, k) { return p + f * .5 * (c[k] - s0[k] + f * (2 * s0[k] - 5 * p + 4 * c[k] - d[k] + f * (3 * (p - c[k]) + d[k] - s0[k]))); });
      return vwRig(q.slice(0, 3), q[3], q[4], q[5]);
    }
    var ORDER = ['room', 'dining', 'bed', 'sea'];
    var LEG = { room: 'gallery', dining: 'suite', bed: 'balcony' };          // the leg that leaves each stop forwards
    var SPAN = { gallery: 6820, suite: 7660, balcony: 4620 };
    function stopView(k) { return k === 'dining' ? vwDiningView() : k === 'bed' ? vwBedView() : vwSeaView(); }
    // which room the camera stands in (0 living, 1 dining, 2 suite), the viewer's own test
    function areaOf(eye) {
      var q = vwLocal(eye), second = vwBedLocal(eye);
      if (trip) return trip.kind === 'balcony' ? 2 : trip.kind === 'suite' ? (second[2] <= 1.865 ? 2 : 1) : (q[2] <= 1.865 ? 1 : 0);
      return stop === 'bed' || stop === 'sea' ? 2 : stop === 'dining' ? 1 : 0;
    }
    // the viewer's draw rules: which rooms are drawn from where the camera stands
    function shown(it, v) {
      var n = it.node;
      if (n === 327 || n === 328) return false;        // the round looking glass and its bronze frame: our words go there instead
      if (v.oceanOnly && !it.coast) return false;
      if (!v.door && it.domain >= 5 && it.domain !== 6 || !v.bedDoor && it.domain === 3) return false;
      if (!v.glass && v.pastDoor && n < 154 && !it.coast && !(n >= 124 && n <= 132)) return false;
      if (v.pastBed && (it.domain === 5 || it.domain === 6)) return false;
      if (v.glass && (it.finish === 9 || it.domain === 7 || it.domain === 3)) return false;
      if (v.area === 1 && (n >= 128 && n <= 132 || n === 124)) return false;
      return true;
    }
    var REST_VIEW = { door: 0, bedDoor: 0, area: 0 };
    function atRest(it) { return shown(it, REST_VIEW); }
    var trip = null, stop = 'room', held = null, tripLeaving = 0, tripPage = '', lastView = REST_VIEW;
    window.__mpWalk = function () { return { stop: stop, to: trip ? trip.to : null }; }; // read by v4-polish.js (the room guide)
    function tripGo(to) {
      if (trip || !salon || to === stop) return;
      var from = ORDER.indexOf(stop), dest = ORDER.indexOf(to);
      if (dest < 0 || Math.abs(dest - from) !== 1) return;
      var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      play.endBrush(); play.quietObjects(); play.surface.reset();
      document.documentElement.style.cursor = '';
      var reverse = dest < from, kind = LEG[ORDER[Math.min(from, dest)]];
      var keys = vwWay(kind);
      keys[reverse ? keys.length - 1 : 0] = stop === 'room' ? stateOf(H.camera) : held.slice();
      keys[reverse ? 0 : keys.length - 1] = to === 'room' ? stateOf(H.camera) : stopView(to);
      if (stop === 'room') tripPage = location.pathname;
      var span = SPAN[kind];
      var wordsStay = !!WALLS[stop] && saying === stop;
      trip = { keys: keys, kind: kind, reverse: reverse, to: to, elapsed: reduced ? span : 0, span: span, last: 0,
        from: stop, fromArea: areaOf(vwLens(keys[reverse ? keys.length - 1 : 0]).slice(0, 3)), wordsStay: wordsStay };
      seaShowBack(false, wordsStay);
    }
    function tripEnd() {
      trip = null; stop = 'room'; held = null; tripLeaving = 0; lastView = REST_VIEW;
      shared.openDoor.value = 0; shared.openBed.value = 0; shared.bayMode.value = 0; shared.timing.value[1] = 0;
      seaShowBack(false);
      items.forEach(function (it) { it.mesh.visible = atRest(it); });
    }
    // straight to the sea view, each leg finished at once (homev6 calls this when Back returns from Projects)
    window.__mpGoSea = function (done) {
      var legs = ['dining', 'bed', 'sea'], i = 0, t0 = performance.now();
      (function next() {
        if (performance.now() - t0 > 30000) return done && done();
        if (i >= legs.length) { if (!trip && stop === 'sea') return done && done(); return requestAnimationFrame(next); }
        if (trip || !salon || (stop === 'room' && !wasLive)) return requestAnimationFrame(next);
        if (stop !== legs[i]) { tripGo(legs[i]); if (trip) trip.elapsed = trip.span; }
        if (trip || stop === legs[i]) i++;
        requestAnimationFrame(next);
      })();
    };
    function tripFrame() {
      if (!trip && stop === 'room') return;
      var cam = H.camera, now = performance.now();
      if (location.pathname !== tripPage && !(tripLeaving && now < tripLeaving)) return tripEnd();
      var cur, path = 0;
      if (trip) {
        var dt = trip.last ? Math.min(130, now - trip.last) : 16;
        trip.last = now;
        trip.elapsed += dt;
        var t = Math.min(1, trip.elapsed / trip.span);
        if (trip.to === 'room') trip.keys[0] = stateOf(cam);
        cur = vwDolly(trip.keys, trip.reverse ? 1 - t : t);
        if (trip.kind === 'balcony') path = trip.reverse ? 1 - t : t;
        if (t === 1) {
          stop = trip.to; held = trip.to === 'room' ? null : stopView(trip.to);
          if (held) cur = held.slice();
          trip = null;
          if (stop === 'room') return tripEnd();
          seaShowBack(true);
        }
      } else { cur = held; path = stop === 'sea' ? 1 : 0; }
      var lensNow = vwLens(cur), eye = [lensNow[0], lensNow[1], lensNow[2]];
      var q = vwLocal(eye), second = vwBedLocal(eye), area = areaOf(eye);
      // the words of the room being left fade once the camera is out of it (through the door, or half way out to the sea)
      if (trip && trip.wordsStay && (area !== trip.fromArea || trip.kind === 'balcony' && trip.elapsed > trip.span * .4)) { trip.wordsStay = false; wallSay(null); }
      var ease = function (d) { var a = seaClamp((1.85 - d) / 1.138, 0, 1); return a * a * (3 - 2 * a); };
      var door = trip && trip.kind === 'gallery' ? ease(q[2]) : Number(area > 0);
      var bedDoor = trip && trip.kind === 'suite' ? ease(second[2]) : Number(area === 2);
      seaPlace(cam, cur, path);
      var oceanOnly = !trip && stop === 'sea' || path > .973;
      shared.openDoor.value = door;
      shared.openBed.value = bedDoor;
      shared.bayMode.value = area;
      shared.eye.value = eye;
      shared.timing.value[1] = !trip && stop === 'sea' ? 1 : 0;
      lastView = { oceanOnly: oceanOnly, door: door, bedDoor: bedDoor, area: area, pastDoor: q[2] < -.42, pastBed: second[2] < -.42 };
      items.forEach(function (it) { it.mesh.visible = shown(it, lastView); });
    }
    function goBack() {
      if (sea) return seaHome();
      if (trip) return;
      var i = ORDER.indexOf(stop);
      if (i > 0) tripGo(ORDER[i - 1]);
    }
    var SEA_STATE = (function () {
      var fy = .474, fp = -.062, dist = 1.375;
      return [-3.354 - Math.sin(fy) * Math.cos(fp) * dist, 1.466 + Math.sin(fp) * dist,
        -7.926 - Math.cos(fy) * Math.cos(fp) * dist, dist, fy, fp, 3.50, 1];
    })();
    function seaBusy() { return !!sea || !!trip || stop !== 'room'; }
    function seaClamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
    // the engine's camera this frame, in the viewer's terms (its depth rule for the first camera gives the orbit)
    function stateOf(cam) {
      var inv = new Mat4().copy(salon.matrixWorld).invert();
      var e = cam.position.clone().applyMatrix4(inv);
      var f = new Vec3(0, 0, -1).applyQuaternion(cam.quaternion).transformDirection(inv);
      var yaw = Math.atan2(-f.x, -f.z), pitch = Math.asin(seaClamp(f.y, -1, 1));
      var d = Math.max(.5, (e.z + 6.08) / Math.max(.2, Math.cos(yaw) * Math.cos(pitch)));
      return [e.x + d * f.x, e.y + d * f.y, e.z + d * f.z, d, yaw, pitch, FOCUS, 1];
    }
    function seaPlace(cam, st, path) {
      var x = st[0], y = st[1], z = st[2], d = st[3], yaw = st[4], pitch = st[5], focus = st[6], zoom = st[7];
      var s = Math.sin(yaw), c = Math.cos(yaw), a = Math.sin(pitch), b = Math.cos(pitch);
      var fwd = [-s * b, a, -c * b];
      var eye = [x - d * fwd[0], y - d * fwd[1], z - d * fwd[2]];
      var aspect = cam.aspect;
      var portrait = seaClamp((1.09 - aspect) / .55, 0, 1);
      var turn = portrait * .165 * (1 - Math.min(1, path * 1.63));
      if (turn > 0) { s = Math.sin(yaw + turn); c = Math.cos(yaw + turn); fwd = [-s * b, a, -c * b]; }
      var entry = seaClamp((path - .59) / .34, 0, 1), weight = entry * entry * (3 - 2 * entry);
      var roomScale = focus * zoom * Math.min(1, Math.max(.525, aspect / 1.925));
      var fullLens = Math.max(2.885, aspect / .74, Math.min(3.50, aspect * 2.08));
      var scale = roomScale * (1 - weight) + fullLens * Math.max(1, zoom) * weight;
      var S2 = salon.matrixWorld;
      var R = new Vec3(c, 0, -s).transformDirection(S2);
      var U = new Vec3(s * a, b, c * a).transformDirection(S2);
      var B = new Vec3(-fwd[0], -fwd[1], -fwd[2]).transformDirection(S2);
      cam.position.set(eye[0], eye[1], eye[2]).applyMatrix4(S2);
      cam.quaternion.setFromRotationMatrix(new Mat4().makeBasis(R, U, B));
      cam.fov = 2 * Math.atan(1 / scale) * 180 / Math.PI;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      var oceanOnly = path > .973;
      items.forEach(function (it) { it.mesh.visible = (!oceanOnly || it.coast) && atRest(it); });
      shared.timing.value[1] = path >= 1 && sea && sea.toSea ? 1 : 0;
    }
    function seaFrame() {
      if (!sea) return;
      var cam = H.camera, now = performance.now();
      var dt = sea.last ? Math.min(130, now - sea.last) : 16;
      sea.last = now;
      if (location.pathname !== sea.page && !(sea.leaving && now < sea.leaving)) return seaEnd();
      var engine = stateOf(cam);
      if (!sea.toSea && sea.elapsed >= sea.span) return seaEnd();
      var goal = sea.toSea ? SEA_STATE : engine, cur, path;
      if (sea.elapsed < sea.span) {
        sea.elapsed += dt;
        var t = Math.min(1, sea.elapsed / sea.span), mix = t * t * (3 - 2 * t);
        cur = sea.from.map(function (v, k) { return v + (goal[k] - v) * mix; });
        var progress = sea.toSea ? mix : 1 - mix;
        cur[1] += 1.51 * progress * progress * (1 - progress);
        var aim = Math.sin(Math.PI * progress);
        cur[4] += .105 * aim;
        var startYaw = cur[4], endYaw = startYaw + .192 * aim, horizontal = cur[3] * Math.cos(cur[5]);
        cur[0] += horizontal * (Math.sin(startYaw) - Math.sin(endYaw));
        cur[2] += horizontal * (Math.cos(startYaw) - Math.cos(endYaw));
        cur[4] = endYaw;
        path = progress;
        if (t === 1 && sea.toSea) seaShowBack(true);
      } else { cur = SEA_STATE.slice(); path = 1; }
      sea.current = cur;
      seaPlace(cam, cur, path);
    }
    function seaGo() {
      if (sea || !wasLive) return;
      var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      play.endBrush(); play.quietObjects(); play.surface.reset();
      document.documentElement.style.cursor = '';
      sea = { toSea: true, from: stateOf(H.camera), elapsed: reduced ? 3200 : 0, span: 3200, last: 0, page: location.pathname };
      if (reduced) seaShowBack(true);
    }
    function seaHome() {
      if (!sea || !sea.toSea) return;
      var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      seaShowBack(false);
      sea = { toSea: false, from: (sea.current || SEA_STATE).slice(), elapsed: reduced ? 3200 : 0, span: 3200, last: 0, page: sea.page };
    }
    function seaEnd() {
      sea = null;
      seaShowBack(false);
      items.forEach(function (it) { it.mesh.visible = atRest(it); });
      shared.timing.value[1] = 0;
    }
    var WORDS = {
      dining: { kicker: 'THE DINING GALLERY', lines: ['Tables that gather,', 'made for long evenings'], sub: 'Scroll to the master suite', light: true },
      bed: { kicker: 'THE MASTER SUITE', lines: ['Rooms that slow down,', 'made for rest'], sub: 'Scroll to step out to the sea', light: false },
      sea: { kicker: 'DESIGNED AROUND YOU', lines: ['Homes shaped by light,', 'made for the way you live'], sub: 'Scroll to see our projects', light: true }
    };
    var said = {}, saying = null;
    var BED_WALL = [5.125 + 12.490687, 2.1, -4.365 - 9.267630], BED_TYPE = .3; // the bed wall's arch, above the headboard (suite offset in), metres
    // the walnut wall behind the dining table, centred where the looking glass hung (2 cm proud of the slats)
    var DINING_WALL = vwBed(-.082, 7.246, 1.96), DINING_TYPE = .21;
    var WALLS = { bed: { at: BED_WALL, type: BED_TYPE }, dining: { at: DINING_WALL, type: DINING_TYPE } };
    function wallBuild(key) {
      if (said[key]) return said[key];
      var w = WORDS[key], Text = H.line1.constructor;
      var geist = (S.assetsUrl || '/assets/') + 'fonts/mprime/geist-latin-400-normal.woff';
      var lead = H.introText || H.line1, kf = lead.font || geist;
      var scene = new H.textScene.constructor(), group = new H.homeText.constructor();
      function line(text, font, fs, ls, y, glyph) {
        var t = new Text();
        Object.assign(t, { text: text, font: font, fontSize: fs, letterSpacing: ls, anchorX: 'center', anchorY: 'middle',
          color: 3487029, textAlign: 'center', sdfGlyphSize: glyph });
        t.position.y = y; group.add(t); t.sync(); return t;
      }
      // the living room's proportions: kicker .155 of the headline, lines at +-.52, kicker 1.02 + .19 above
      var texts = [
        line(w.kicker, kf, .155, .08, 1.21, lead.sdfGlyphSize),
        line(w.lines[0], geist, 1, -.04, .52, H.line1.sdfGlyphSize),
        line(w.lines[1], geist, 1, -.04, -.52, H.line1.sdfGlyphSize),
        line(w.sub, kf, .24, -.01, -1.38, lead.sdfGlyphSize)
      ];
      scene.add(group);
      var rt = H.textRT.clone(), cam = H.textCamera.clone();
      var mat = H.homeTextMesh.material.clone();
      var fs = mat.fragmentShader;
      mat.fragmentShader = fs.replace('uniform float uProgress;', 'uniform float uProgress;\nuniform float uLight;')
        .replace('color = max(vec3(0.13), color);', 'color = uLight > .5 ? mix(vec3(1.), col, clamp(lum * 1.6, 0., 1.)) : max(vec3(0.13), color);');
      if (mat.fragmentShader === fs) console.warn('[home] words: text shader not matched');
      mat.uniforms.uLight = { value: w.light ? 1 : 0 };
      mat.uniforms.uTexture.value = rt.texture;
      mat.uniforms.uOpacity.value = 0; mat.uniforms.uProgress.value = 0;
      if (key === 'sea') { mat.depthTest = false; mat.depthWrite = false; }
      var mesh = new H.homeTextMesh.constructor(H.homeTextMesh.geometry, mat);
      mesh.name = 'words-' + key; mesh.visible = false; mesh.renderOrder = key === 'sea' ? 20 : 2; mesh.frustumCulled = false;
      if (H.water && H.water.ignoreObjects) H.water.ignoreObjects.push(mesh);
      if (WALLS[key]) {
        salon.add(mesh);
        mesh.position.set(WALLS[key].at[0], WALLS[key].at[1], WALLS[key].at[2]);
        mesh.rotation.y = -Math.PI / 4;              // faces the room, square to the bed wall
      } else {
        var root = H.homeTextMesh; while (root.parent) root = root.parent;
        root.add(mesh);
      }
      var sim = new H.textFluidSim.constructor({ raycastPointer: S.mouse.glNormalized, raycastCamera: wallCam(), raycastObject: mesh,
        fluid: { resolution: 128, force: 20, iterations: 1, mouseRadius: .2, pressure: .999, viscosity: .999, forceClamp: false } });
      mat.uniforms.uFluidTexture.value = sim.velocitySim.texture;
      said[key] = { key: key, texts: texts, group: group, scene: scene, rt: rt, cam: cam, mat: mat, mesh: mesh, sim: sim,
        ready: false, show: false, t0: 0, from: 0, w: 1, h: 1 };
      return said[key];
    }
    function wallLayout(s) {
      var Box = H.homeText.bbox ? H.homeText.bbox.constructor : null;
      if (!Box) return false;
      var box = new Box().setFromObject(s.group), c = new Vec3(), z = new Vec3();
      box.getCenter(c);
      s.group.position.x -= c.x; s.group.position.y -= c.y; s.group.updateMatrixWorld(true);
      box = new Box().setFromObject(s.group); box.getSize(z);
      s.w = z.x * 1.08; s.h = z.y * 1.08;
      s.cam.left = -s.w / 2; s.cam.right = s.w / 2; s.cam.top = s.h / 2; s.cam.bottom = -s.h / 2;
      s.cam.updateProjectionMatrix();
      wallPaint(s);
      if (WALLS[s.key]) { var tp = WALLS[s.key].type; s.mesh.scale.set(s.w * tp, s.h * tp, 1); s.mesh.updateMatrixWorld(true); }
      return true;
    }
    // draw the words into their own target, clear of whatever state the frame left (scissor, clear colour, target)
    function wallPaint(s) {
      var r = S.Gl.renderer, was = r.getRenderTarget(), tint = H.homeTextMesh.material.uniforms.uTextColor1.value.clone();
      r.getClearColor(tint); var alpha = r.getClearAlpha(), scissor = r.getScissorTest(), auto = r.autoClear;
      r.setScissorTest(false); r.autoClear = false;
      r.setRenderTarget(s.rt); r.setClearColor(0x000000, 0); r.clear(true, true, true); r.render(s.scene, s.cam);
      r.setRenderTarget(was); r.setClearColor(tint, alpha); r.setScissorTest(scissor); r.autoClear = auto;
      s.painted = (s.painted || 0) + 1;
    }
    // on the bed wall, where the view looks and no wider than the screen: a phone sees only part of the arch
    var bedInv = null;
    function fitBed(s) {
      var cam = H.camera, BED_WALL = WALLS[s.key].at, BED_TYPE = WALLS[s.key].type;
      bedInv = bedInv || new Mat4();
      bedInv.copy(salon.matrixWorld).invert();
      var e = cam.matrixWorld.elements;
      var eye = new Vec3(e[12], e[13], e[14]).applyMatrix4(bedInv);
      var f = new Vec3(-e[8], -e[9], -e[10]).transformDirection(bedInv);
      var plane = BED_WALL[0] - BED_WALL[2], den = f.x - f.z;
      if (Math.abs(den) < 1e-4) return;
      var t = (plane - (eye.x - eye.z)) / den;
      if (t <= 0) return;
      var hx = eye.x + f.x * t, hz = eye.z + f.z * t;
      var along = cam.aspect >= 1 ? 0 : seaClamp(((hx - BED_WALL[0]) + (hz - BED_WALL[2])) * VK, -1.1, 1.1);   // metres along the wall from the arch centre
      s.mesh.position.set(BED_WALL[0] + along * VK, BED_WALL[1], BED_WALL[2] + along * VK);
      var dist = Math.abs((eye.x - eye.z) - plane) * VK;
      var room = 2 * dist * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * .86;
      var k = BED_TYPE * Math.min(1, room / (s.w * BED_TYPE));
      s.mesh.scale.set(s.w * k, s.h * k, 1);
      s.mesh.updateMatrixWorld(true);
    }
    // the sea's words ride with the camera, low on the screen above the way back, like the page copy they replace
    function placeSea(s) {
      var cam = H.camera, D = Math.max(cam.near * 40, .002);
      var visH = 2 * D * Math.tan(cam.fov * Math.PI / 360);
      var unit = visH * Math.min(.0675, cam.aspect * .86 / s.w);       // one headline height, in the world
      var lift = Math.min(190, Math.max(150, innerHeight * .2)) / innerHeight;
      var y = -visH / 2 + lift * visH + s.h * unit / 2;
      var q = cam.quaternion;
      var U = new Vec3(0, 1, 0).applyQuaternion(q), F = new Vec3(0, 0, -1).applyQuaternion(q);
      s.mesh.position.copy(cam.position).addScaledVector(F, D).addScaledVector(U, y);
      s.mesh.quaternion.copy(q);
      s.mesh.scale.set(s.w * unit, s.h * unit, 1);
      s.mesh.updateMatrixWorld(true);
    }
    function wallSay(key) {
      if (saying === key) return;
      var now = performance.now();
      if (saying && said[saying]) { var o = said[saying]; o.show = false; o.from = o.mat.uniforms.uOpacity.value; o.t0 = now; }
      saying = key;
      if (!key || !H || !H.line1 || !H.textFluidSim) return;
      var s = wallBuild(key);
      s.show = true; s.t0 = now; s.mesh.visible = s.ready; s.painted = 0;
      s.mat.uniforms.uProgress.value = 0; s.mat.uniforms.uOpacity.value = 0;
      if (s.ready) wallSweep(s);
    }
    function wallSweep(s) {
      setTimeout(function () { if (s.show) s.sim.enable(); }, 0);
      try { s.sim.tweenMousePos({ x: 0, y: 1 }, { x: 1, y: 0 }, 4, 'power4.out'); } catch (e) {}
    }
    var wallEye = null;
    function wallCam() { if (!wallEye) { wallEye = H.camera.clone(); wallEye.matrixAutoUpdate = false; } return wallEye; }
    function wallCamSync() {
      var c = wallCam(), cam = H.camera;
      cam.updateMatrixWorld();
      c.matrixWorld.copy(cam.matrixWorld); c.matrixWorldInverse.copy(cam.matrixWorldInverse);
      c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      c.position.setFromMatrixPosition(cam.matrixWorld);
    }
    function wallFrame() {
      var now = performance.now();
      wallCamSync();
      Object.keys(said).forEach(function (k) {
        var s = said[k], u = s.mat.uniforms;
        if (!s.ready) {
          if (!s.texts.every(function (t) { return t.textRenderInfo && !t._needsSync; }) || !wallLayout(s)) return;
          s.ready = true;
          if (s.show) { s.t0 = now; s.mesh.visible = true; wallSweep(s); }
        }
        if (s.show) {
          if (s.painted < 4) wallPaint(s);              // again on the first frames it shows, once its glyphs are surely in
          var t = Math.min(1, (now - s.t0) / 4000), o = Math.min(1, (now - s.t0) / 1000);
          u.uProgress.value = 1 - Math.pow(1 - t, 4);   // the engine's own reveal: 4 s, power4.out
          u.uOpacity.value = 1 - Math.pow(1 - o, 2);
        } else if (s.mesh.visible) {
          var f = Math.min(1, (now - s.t0) / 450);
          u.uOpacity.value = s.from * (1 - f);
          if (f >= 1) { s.mesh.visible = false; setTimeout(function () { if (!s.show) s.sim.disable(); }, 0); } // never mid-frame: the engine's loop can't lose a step
        }
        if (s.mesh.visible && k === 'sea') placeSea(s);
        if (s.mesh.visible && WALLS[k] && s.show) fitBed(s);
      });
    }
    var COPY = {
      sea: '<p class="mp-sea-k">Designed around you</p>' +
        '<p class="mp-sea-h">Homes shaped by light,</p><p class="mp-sea-h">made for the way you live</p>' +
        '<p class="mp-sea-s">Scroll to see our projects</p>',
      bed: '<p class="mp-sea-k">The master suite</p>' +
        '<p class="mp-sea-h">Rooms that slow down,</p><p class="mp-sea-h">made for rest</p>' +
        '<p class="mp-sea-s">Scroll to step out to the sea</p>'
    };
    function seaShowBack(on, keepWords) {
      var here = !trip && !sea && (stop === 'bed' || stop === 'dining') ? stop : 'sea';
      if (on && seaCopy && COPY[here] && seaCopy.getAttribute('data-stop') !== here) {
        seaCopy.innerHTML = COPY[here];
        seaCopy.setAttribute('data-stop', here);
        seaCopy.classList.toggle('is-dark', here === 'bed');
      }
      if (seaBack) seaBack.textContent = here === 'dining' ? 'Back to the living room' : here === 'bed' ? 'Back to the dining room' : 'Back inside';
      if (!keepWords) wallSay(on && WORDS[here] ? here : null);
      if (!seaBack) return;
      seaBack.style.opacity = on ? '1' : '0';
      seaBack.style.pointerEvents = on ? 'auto' : 'none';
    }
    // the viewer's test: the tap ray meets the plane of the two arched openings, inside either arch
    // the camera as a ray in the room's metres, for the bedroom (the living room's play keeps its own); the suite is the
    // living room's shell moved by its offset, so the arches are tested in the living room's place
    // taken in the frame, once our camera is placed: between frames the engine has its own camera back
    var bedRayInv = null, bedRayNow = null;
    function bedRayTake() { bedRayNow = stop === 'bed' && !trip && !sea ? bedRayMake() : null; }
    function bedRay() { return bedRayNow; }
    function bedRayMake() {
      if (!salon) return null;
      var cam = H.camera;
      bedRayInv = bedRayInv || new Mat4();
      bedRayInv.copy(salon.matrixWorld).invert();
      var e = cam.matrixWorld.elements;
      var eye = new Vec3(e[12], e[13], e[14]).applyMatrix4(bedRayInv);
      var right = new Vec3(e[0], e[1], e[2]).transformDirection(bedRayInv);
      var up = new Vec3(e[4], e[5], e[6]).transformDirection(bedRayInv);
      var fwd = new Vec3(-e[8], -e[9], -e[10]).transformDirection(bedRayInv);
      return { eye: [eye.x, eye.y, eye.z], forward: [fwd.x, fwd.y, fwd.z], right: [right.x, right.y, right.z],
        up: [up.x, up.y, up.z], scale: 1 / Math.tan(cam.fov * Math.PI / 360), aspect: cam.aspect };
    }
    function seaDoor(e) {
      if (sea || trip) return null;
      if (stop === 'room') return wasLive && onSeaSide(e, play.ray()) ? 'room' : null;
      if (stop === 'bed') return bedArch(e, bedRay()) ? 'bed' : null;
      return null;
    }
    // the viewer's own test for the suite's two arches, in the suite's frame (opening(), master branch)
    function bedArch(e, ray) {
      if (!ray) return false;
      var r = renderer.domElement.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width * 2 - 1) * ray.aspect / ray.scale;
      var y = (1 - (e.clientY - r.top) / r.height * 2) / ray.scale;
      var w = [0, 1, 2].map(function (k) { return ray.forward[k] + x * ray.right[k] + y * ray.up[k]; });
      var a = vwBedLocal(ray.eye), d = [(w[0] + w[2]) * VK, w[1], (w[2] - w[0]) * VK];
      var denom = d[0] * .696 + d[2] * .718;
      if (denom >= -.001) return false;
      var dist = -((a[0] + 1.71) * .696 + (a[2] + 6.74) * .718) / denom;
      if (dist < 0) return false;
      var s = -(a[0] + dist * d[0] + 1.71) * .718 + (a[2] + dist * d[2] + 6.74) * .696;
      var h = a[1] + d[1] * dist;
      var dx = Math.min(Math.abs(s - .768) / .657, Math.abs(s - 2.491) / .681);
      return h > 0 && dx * dx + Math.pow(Math.max(0, h - 2.223) / .902, 2) <= 1;
    }
    function onSeaSide(e, ray) {
      if (!ray) return false;
      var r = renderer.domElement.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width * 2 - 1) * ray.aspect / ray.scale;
      var y = (1 - (e.clientY - r.top) / r.height * 2) / ray.scale;
      var d = [0, 1, 2].map(function (k) { return ray.forward[k] + x * ray.right[k] + y * ray.up[k]; });
      var eye = ray.eye;
      var denom = d[0] * .682 + d[2] * .732;
      if (denom >= -.001) return false;
      var dist = -((eye[0] + 2.74) * .682 + (eye[2] + 8.38) * .732) / denom;
      if (dist < 0) return false;
      var s = -(eye[0] + dist * d[0] + 2.74) * .732 + (eye[2] + dist * d[2] + 8.38) * .682;
      var h = eye[1] + d[1] * dist;
      var dx = Math.min(Math.abs(s - .5955), Math.abs(s - 2.102));
      return h > 0 && dx < .55 && Math.pow(dx / .555, 2) + Math.pow(Math.max(0, h - 2.23) / .911, 2) <= 1;
    }
    function seaSetup() {
      if (S.RAFCollection && S.RAFCollection.add) { S.RAFCollection.add(seaFrame, 98); S.RAFCollection.add(tripFrame, 98); S.RAFCollection.add(wallFrame, 98.5); S.RAFCollection.add(bedRayTake, 98.6); } // after the engine's camera, before it draws
      var css = document.createElement('style');
      css.textContent = '.mp-sea-back{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:42;' +
        'font:500 13px/1 "Hanken Grotesk",system-ui,sans-serif;letter-spacing:-.01em;color:#212121;' +
        'background:rgba(255,252,246,.88);border:1px solid rgba(255,255,255,.6);border-radius:40px;padding:13px 20px;' +
        'cursor:pointer;opacity:0;pointer-events:none;transition:opacity .5s ease,background .2s ease}' +
        '.mp-sea-back:hover,.mp-sea-back:focus-visible{background:#fff}';
      document.head.appendChild(css);
      seaBack = document.createElement('button');
      seaBack.type = 'button';
      seaBack.className = 'mp-sea-back';
      seaBack.textContent = 'Back inside';
      seaBack.addEventListener('click', function (e) { e.stopPropagation(); goBack(); });
      document.body.appendChild(seaBack);
      // the words at the sea view: a kicker, two lines and a hint, each rising and fading in a moment after the last
      var copyCss = document.createElement('style');
      copyCss.textContent = '.mp-sea-copy{position:fixed;left:50%;bottom:clamp(150px,20vh,190px);transform:translateX(-50%);z-index:41;' +
        'width:min(92vw,880px);text-align:center;color:#fff;pointer-events:none;font-family:"Hanken Grotesk",system-ui,sans-serif}' +
        '.mp-sea-copy>*{opacity:0;transform:translateY(22px);transition:opacity .45s ease,transform .45s ease;margin:0}' +
        '.mp-sea-copy.is-in>*{opacity:1;transform:none;transition:opacity 1.1s cubic-bezier(.22,1,.36,1),transform 1.1s cubic-bezier(.22,1,.36,1)}' +
        '.mp-sea-copy.is-in>:nth-child(2){transition-delay:.14s}.mp-sea-copy.is-in>:nth-child(3){transition-delay:.28s}' +
        '.mp-sea-copy.is-in>:nth-child(4){transition-delay:.6s}' +
        '.mp-sea-k{font-size:11px;font-weight:400;letter-spacing:.16em;text-transform:uppercase;margin-bottom:18px!important}' +
        '.mp-sea-h{font-size:clamp(30px,3.8vw,56px);font-weight:400;line-height:1.04;letter-spacing:-.04em}' +
        '.mp-sea-s{font-size:13px;letter-spacing:-.01em;margin-top:20px!important;color:rgba(255,255,255,.82)}' +
        '.mp-sea-copy.is-dark{color:#212121}.mp-sea-copy.is-dark .mp-sea-s{color:rgba(33,33,33,.75)}' +
        '@media (prefers-reduced-motion:reduce){.mp-sea-copy>*{transform:none!important;transition:opacity .2s linear!important}}';
      document.head.appendChild(copyCss);
      seaCopy = document.createElement('div');
      seaCopy.className = 'mp-sea-copy';
      seaCopy.setAttribute('aria-live', 'polite');
      seaCopy.innerHTML = COPY.sea;
      seaCopy.setAttribute('data-stop', 'sea');
      document.body.appendChild(seaCopy);
      window.addEventListener('pointermove', function (e) {
        if (sea || trip || e.pointerType === 'touch' || !(wasLive || stop === 'bed')) return;
        var over = !overPage(e.target) && !!seaDoor(e);
        document.documentElement.style.cursor = over ? 'pointer' : '';
      }, { passive: true });
      window.addEventListener('pointerdown', function (e) {
        seaTap = null;
        if (sea || trip || overPage(e.target) || (e.button !== undefined && e.button !== 0)) return;
        var door = seaDoor(e);
        if (door) seaTap = { id: e.pointerId, x: e.clientX, y: e.clientY, door: door };
      }, { passive: true });
      window.addEventListener('pointerup', function (e) {
        var tap = seaTap; seaTap = null;
        if (tap && tap.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 7) {
          if (tap.door === 'bed') { if (stop === 'bed' && !trip) { document.documentElement.style.cursor = ''; tripGo('sea'); } }
          else seaGo();
        }
      }, { passive: true });
      window.addEventListener('keydown', function (e) { if (e.key === 'Escape') goBack(); });
      window.addEventListener('dblclick', function (e) { if (!overPage(e.target)) goBack(); });
      // ahead of the engine (whose scroll on the room goes to Contact): capture on the window and keep it to ourselves
      window.addEventListener('wheel', function (e) {
        if (!ours() || overScroll(e.target) || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
        if (Math.abs(e.deltaY) < 3) { if (sea || trip || stop !== 'room') { e.preventDefault(); e.stopImmediatePropagation(); } return; }
        if (seaStep(e.deltaY > 0)) { e.preventDefault(); e.stopImmediatePropagation(); }
      }, { capture: true, passive: false });
      window.addEventListener('touchstart', function (e) { touchY = e.touches.length === 1 ? e.touches[0].clientY : null; }, { capture: true, passive: true });
      window.addEventListener('touchmove', function (e) {
        if (touchY == null || !ours() || overScroll(e.target)) return;
        var dy = touchY - e.touches[0].clientY;
        if (Math.abs(dy) < 45) { e.stopImmediatePropagation(); return; }
        touchY = null;
        if (seaStep(dy > 0)) { e.preventDefault(); e.stopImmediatePropagation(); }
      }, { capture: true, passive: false });
    }

    // the breeze: one 12 second clip of 8 travelling-wave weights, shared by every moving mesh
    function blow() {
      var seconds = (performance.now() - clockStart) / 1000;
      shared.timing.value[0] = seconds;
      if (!clip) return;
      var w = clip.weights, t = seconds % clip.duration / clip.duration * clip.frames;
      var frame = Math.min(clip.frames - 1, Math.floor(t)), mix = t - frame;
      for (var k = 0; k < 8; k++) {
        var v = w[frame * 8 + k] * (1 - mix) + w[frame * 8 + k + 8] * mix;
        if (k < 4) shared.phaseA.value[k] = v; else shared.phaseB.value[k - 4] = v;
      }
      playStep();
    }

    function start() {
      H.container.add(salon);

      // H.world is the old sky, a sphere 50 m out: the Riviera coast reaches past it, so it goes with the old room
      var hide = [H.water, H.rocks, H.land, H.grass, room, H.ball, H.ballContainer, H.world];
      var last = null, seen = false;

      // As wide and as clear as the salon's own viewer: at the home view the lens opens to the viewer's 63 degrees
      // across, and the page's film look (colour fringe, lens bend, vignette, grain) steps aside. Both blend back by
      // the camera's distance from the home view, so the glide out is seamless.
      var cam = H.camera, ownFov = cam.fov, setFov = null, ownFar = cam.far;
      var fx = S.Gl && S.Gl.screenFxPass, fxU = fx && fx.uniforms, ownNoiseOnly = fxU ? fxU.u_noiseOnly.value : 0, fxOn = false;
      if (fx && fx.material && fx.material.fragmentShader.indexOf('u_grain') < 0) {
        fxU.u_grain = { value: 1 };
        fx.material.uniforms = fxU;
        fx.material.fragmentShader = fx.material.fragmentShader
          .replace('uniform float u_vignetteStrength;', 'uniform float u_vignetteStrength;\nuniform float u_grain;')
          .replace('vec4 noise = vec4(vec3(f), 0.05) * 0.07;', 'vec4 noise = vec4(vec3(f), 0.05) * 0.07 * u_grain;');
        fx.material.needsUpdate = true;
      }
      function lens(page) {
        var d = cam.position.distanceTo(HOME);
        // the engine sways the camera with the mouse (up to 1.3 cm); within REST it counts as at home
        var t = page ? Math.min(1, Math.max(0, (NEAR - d) / (NEAR - REST))) : 0;
        t = t * t * (3 - 2 * t);
        if (setFov === null || Math.abs(cam.fov - setFov) > 1e-6) ownFov = cam.fov;   // the engine set its own (a resize)
        // the viewer's own lens: its focus, eased wider on narrow screens
        var aspect = cam.aspect || 1.78;
        var wide = 2 * Math.atan(1 / (FOCUS * Math.min(1, Math.max(0.53, aspect / 1.925)))) * 180 / Math.PI;
        var want = ownFov + (Math.max(wide, ownFov) - ownFov) * t;
        var farWant = t > 0 ? Math.max(ownFar, 3.2) : ownFar;
        if (Math.abs(cam.fov - want) > 1e-4 || cam.far !== farWant) { cam.fov = want; cam.far = farWant; cam.updateProjectionMatrix(); }
        setFov = cam.fov;
        if (fxU) {
          if (t > 0) {
            if (!fxOn) { ownNoiseOnly = fxU.u_noiseOnly.value; fxOn = true; }
            fxU.u_noiseOnly.value = ownNoiseOnly + (1 - ownNoiseOnly) * t;
            fxU.u_grain.value = 1 - t;
          } else if (fxOn) {
            fxU.u_noiseOnly.value = ownNoiseOnly; fxU.u_grain.value = 1; fxOn = false;
          }
        }
      }

      (function check() {
        // every page but the main home, which keeps its own room: links out of Step Inside (Projects, Contact, About)
        // change the address first and move the camera after, so the new room stays on screen until the page changes
        var page = location.pathname !== '/';
        var on = page && (/^\/(step-inside|homev4)\//.test(location.pathname) || seaBusy() || H.camera.position.distanceTo(HOME) < NEAR);
        if (on !== last) {
          last = on;
          salon.visible = on;
          hide.forEach(function (o) { if (o) o.visible = !on; });
          // once the salon has been seen, the old room's painting, lounge and pots stay away, also in the glide out
          if (on) seen = true;
          var d = H.__decor;
          if (d) {
            if (d.lounging) d.lounging.visible = !seen;
            if (d.art) d.art.visible = !seen;
            (d.made || []).forEach(function (x) { x.visible = !seen; });
          }
          window.__mpLuxOn = page;
        }
        if (!seaBusy()) lens(page);
        if (salon.visible) blow();
        requestAnimationFrame(check);
      })();
      // The engine's resize handler puts its own narrower lens back (it fires on every resize event, also during
      // entry); fixed only on the next frame, that showed as a one frame blink. Set again inside the engine's own
      // frame, after its camera and before it draws, the wrong lens never reaches the screen.
      if (S.RAFCollection && S.RAFCollection.add) S.RAFCollection.add(function () { if (!seaBusy()) lens(location.pathname !== '/'); }, 98.7);
    }
  }

  // ------------------------------------------------------------------ the headline
  // The engine measures and draws its 3D headline as soon as the last line ("interiors") is ready. The italic line
  // (Cormorant Garamond) is a larger font file and can arrive later, so it would be missing and cut off. Once every
  // line has its font, measure and draw again, exactly as the engine does.
  function refitHeadline(S, H) {
    var lines = [H.introText, H.line1, H.line2];
    var tries = 0;
    // a text's sync() builds its letters later; until then it still holds the old words, so the headline is
    // drawn only once every changed line has called back (drawing sooner painted the engine's old words)
    var pending = 0, synced = false;
    function done() { if (--pending <= 0) { synced = true; } }
    // The headline in the home v2 and v3 type: Geist (their 'Hanken Grotesk'), medium weight, tracked tight at -0.04em,
    // sentence case, both lines the same. The 3D text can only read the 400 file, so a hairline outline in the same ink
    // gives it the 500 weight those pages use. The kicker is small Geist capitals, as their labels are.
    try {
      var fonts = S.assetsUrl ? S.assetsUrl + 'fonts/mprime/' : '/assets/fonts/mprime/';
      // homev4: the living room headline is a little smaller, with its own words (step-inside keeps the engine's)
      var v4 = /^\/homev4/.test(location.pathname);
      var small = innerWidth < 600, size = small ? (v4 ? .004 : .0048) : (v4 ? .0052 : .0068);
      if (v4 && !window.__mpWelcome) {
        if (H.introText) H.introText.text = 'A HOME DESIGNED IN 3D';
        if (H.line1) H.line1.text = 'Feel every room';
        if (H.line2) H.line2.text = 'before it is built';
      }
      [H.line1, H.line2].forEach(function (l, i) {
        if (!l) return;
        l.font = fonts + 'geist-latin-400-normal.woff';
        l.fontSize = size; l.letterSpacing = -.04;
        l.position.y = i ? -size * .52 : size * .52;
        pending++; l.sync(done);
      });
      if (H.introText) {
        H.introText.fontSize = small ? (v4 ? .0014 : .0016) : (v4 ? .0009 : .00105);
        H.introText.letterSpacing = .08;
        H.introText.position.y = size * 1.02 + (small ? .0026 : .0013);
        pending++; H.introText.sync(done);
      }
      // the headline and its button sit a little higher on the wall (the engine sets both once; the button lives in a
      // CSS 3D scene 1000 times larger)
      if (!H.__mpLifted && H.homeTextMesh) {
        H.__mpLifted = true;
        var LIFT = .014;
        H.homeTextMesh.position.y += LIFT;
        H.homeTextMesh.updateMatrixWorld();
        if (H.viewProjectsBtn3D) H.viewProjectsBtn3D.position.y += LIFT * 1000;
      }
    } catch (e) { console.warn('[home] headline not restyled:', e); }
    if (pending <= 0) synced = true;
    (function check() {
      var ready = synced && lines.every(function (l) { return l && l.textRenderInfo && !l._needsSync; }) && H.homeText.bbox;
      if (!ready) { if (++tries < 400) setTimeout(check, 100); return; }
      var Box = H.homeText.bbox.constructor;
      H.homeText.bbox = new Box().setFromObject(H.homeText);
      H.homeText.bbox.getSize(H.homeTextMesh.scale);
      H.homeTextMesh.scale.x *= 1.08; H.homeTextMesh.scale.y *= 1.08; H.homeTextMesh.scale.z = 1;
      var hw = H.homeTextMesh.scale.x / 2, hh = H.homeTextMesh.scale.y / 2;
      H.textCamera.left = -hw; H.textCamera.right = hw; H.textCamera.top = hh; H.textCamera.bottom = -hh;
      H.textCamera.updateProjectionMatrix();
      var r = S.Gl.renderer;
      r.setRenderTarget(H.textRT); r.clear(); r.render(H.textScene, H.textCamera); r.setRenderTarget(null);
    })();
  }

  // ------------------------------------------------------------------ the floor
  function tiles(H) {
    var mat = H.water.material, u = mat.uniforms;
    var Col = u.uColor.value.constructor;
    u.uTileColor = { value: new Col(0xe9cfc8) };
    u.uTileSize = { value: 0.0125 }; // scene units: about 60 cm square tiles
    var main = [
      'uniform vec3 uTileColor;',
      'uniform float uTileSize;',
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'void main() {',
      '  float ao = texture2D(uAOTexture, vUv).r;',
      // the grid, in world space, a little turned so the joints run with the room
      '  vec2 q = vWorldPosition.xz / uTileSize;',
      '  vec2 cell = floor(q), f = fract(q);',
      '  float tone = (hash(cell) - 0.5) * 0.05 + (hash(cell + 7.3) - 0.5) * 0.02;',
      // fine grout lines, softened by distance so they never shimmer
      '  float w = 0.018 + fwidth(q.x) * 0.9;',
      '  vec2 g = smoothstep(vec2(0.0), vec2(w), f) * smoothstep(vec2(0.0), vec2(w), 1.0 - f);',
      '  float grout = 1.0 - g.x * g.y;',
      // a whisper of veining from the scene noise, like honed stone
      '  float vein = texture2D(uNoiseTexture, vWorldPosition.xz * 18.0 + cell * 0.37).r;',
      '  vec3 base = uTileColor * (1.0 + tone) * (0.985 + vein * 0.03);',
      '  base = mix(base, base * vec3(0.86, 0.83, 0.84), grout * 0.85);',
      // polished stone: the room shows in the tiles, a little softened, stronger towards the far side (no ripples)
      '  vec2 ruv = vMirrorCoord.xy / vMirrorCoord.w;',
      '  ruv.x += (hash(cell + 3.1) - 0.5) * 0.0025;', // each tile sits a hair differently, as real stone does
      '  vec3 refl = packedTexture2DLOD(uTexture, ruv, 1.6, uMipmapTextureSize).rgb;',
      '  vec3 eye = normalize(cameraPosition - vWorldPosition);',
      '  float fres = 0.16 + 0.38 * pow(1.0 - max(eye.y, 0.0), 2.4);',
      '  vec3 color = mix(base, refl * mix(vec3(1.0), uTileColor * 1.1, 0.55), fres * (1.0 - grout * 0.8));',
      // a soft band of light drifting slowly across the floor, as from the sun through the arches
      '  float band = smoothstep(0.0, 0.5, sin(dot(vWorldPosition.xz, vec2(38.0, 22.0)) + uTime * 0.12) * 0.5 + 0.5);',
      '  color *= 1.0 + band * 0.035;',
      // the baked shadow of the walls and steps, kept gentle
      '  color *= mix(0.72, 1.0, ao);',
      '  gl_FragColor = vec4(color, 1.0);',
      '}',
    ].join('\n');
    var fs = mat.fragmentShader;
    var at = fs.indexOf('void main()');
    if (at < 0) throw new Error('water shader not found');
    mat.extensions = Object.assign(mat.extensions || {}, { derivatives: true }); // fwidth, on WebGL1
    mat.fragmentShader = fs.slice(0, at) + main;
    mat.needsUpdate = true;
  }

  // ------------------------------------------------------------------ the pots
  function pots(S, H) {
    var Mesh = H.homeRoom.constructor;
    var Group = H.container.constructor;
    var Geometry = H.homeRoom.geometry.constructor;
    var Attribute = H.homeRoom.geometry.attributes.position.constructor;
    var Shader = H.land.material.constructor;
    var Vec3 = H.camPos.constructor;
    var V = function (x, y, z) { return new Vec3(x, y, z); };
    var rgb = function (h) { return V(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255); };
    var M = 0.02; // one metre in scene units
    var FLOOR = 0.007851;

    // lit like the room: the sun from the right, warm; soft blush shade elsewhere
    var LIT_V = 'varying vec3 vN; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
    var LIT_F = [
      'uniform vec3 uColor; uniform float uGloss; uniform float uWeave; varying vec3 vN; varying vec3 vW;',
      'float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }',
      'float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),',
      '             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }',
      'void main(){',
      '  vec3 N = normalize(vN); vec3 L = normalize(vec3(0.55, 0.75, 0.38)); vec3 E = normalize(cameraPosition - vW);',
      '  if (dot(N, E) < 0.0) N = -N;',
      '  float wrap = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);',
      '  vec3 light = mix(vec3(0.8, 0.72, 0.76), vec3(1.07, 1.02, 0.97), smoothstep(0.2, 0.95, wrap));',
      '  float ao = 0.84 + 0.16 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0);',
      '  vec3 c = uColor * light * ao;',
      // the weave: small loops of yarn, a soft darker crease where they meet
      '  if (uWeave > 0.0) {',
      '    vec3 p = vW * ' + (1 / (0.006 * 0.02)).toFixed(1) + ';',
      '    float n = vn(p) * 0.65 + vn(p * 2.7 + 3.1) * 0.35;',
      '    float fade = 1.0 - smoothstep(0.09, 0.2, length(cameraPosition - vW));',
      '    c *= 1.0 - uWeave * (n - 0.5) * 0.42 * fade - uWeave * 0.03;',
      '  }',
      '  float sp = pow(max(dot(reflect(-L, N), E), 0.0), mix(8.0, 60.0, uGloss));',
      '  c += vec3(1.0, 0.97, 0.92) * sp * uGloss * 0.5;',
      '  float rim = pow(1.0 - max(dot(N, E), 0.0), 3.0);',
      '  c += vec3(1.0, 0.94, 0.94) * rim * 0.08;',
      // the room's soft haze, so the pots sit in the same air as the walls
      '  c = mix(c, vec3(0.93, 0.85, 0.86), 0.12);',
      '  gl_FragColor = vec4(c, 1.0);',
      '}',
    ].join('\n');
    var mats = {};
    function lit(color, gloss, weave) {
      var k = color + ':' + (gloss || 0) + ':' + (weave || 0);
      return mats[k] || (mats[k] = new Shader({ side: 2, vertexShader: LIT_V, fragmentShader: LIT_F, uniforms: { uColor: { value: rgb(color) }, uGloss: { value: gloss || 0 }, uWeave: { value: weave || 0 } } }));
    }

    // geometry helpers
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function Builder() { this.p = []; this.i = []; }
    Builder.prototype.push = function (verts, idx, m) {
      var base = this.p.length / 3;
      for (var k = 0; k < verts.length; k += 3) {
        var v = m ? m(verts[k], verts[k + 1], verts[k + 2]) : [verts[k], verts[k + 1], verts[k + 2]];
        this.p.push(v[0], v[1], v[2]);
      }
      for (var j = 0; j < idx.length; j++) this.i.push(idx[j] + base);
      return this;
    };
    Builder.prototype.mesh = function (color, gloss, weave) {
      var g = new Geometry();
      g.setAttribute('position', new Attribute(new Float32Array(this.p), 3));
      g.setIndex(this.i);
      g.computeVertexNormals();
      var mesh = new Mesh(g, lit(color, gloss, weave));
      mesh.frustumCulled = false;
      return mesh;
    };
    function lathe(profile, seg) {
      var v = [], idx = [], n = profile.length;
      for (var a = 0; a <= seg; a++) {
        var t = (a / seg) * Math.PI * 2;
        for (var k = 0; k < n; k++) v.push(Math.cos(t) * profile[k][0], profile[k][1], Math.sin(t) * profile[k][0]);
      }
      for (var a2 = 0; a2 < seg; a2++) for (var k2 = 0; k2 < n - 1; k2++) {
        var p0 = a2 * n + k2, p1 = (a2 + 1) * n + k2;
        idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1);
      }
      return [v, idx];
    }
    function ballShape(seg) {
      var prof = [];
      for (var k = 0; k <= seg; k++) { var t = (k / seg) * Math.PI - Math.PI / 2; prof.push([Math.cos(t), Math.sin(t)]); }
      return lathe(prof, seg * 2);
    }
    var BALL = ballShape(5), BALL8 = ballShape(8);
    function softBox(e, seg) {
      var v = [], idx = [], sp = function (x) { return (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), e); }, cols = seg * 2 + 1;
      for (var a = 0; a <= seg; a++) { var la = (a / seg) * Math.PI - Math.PI / 2; for (var b = 0; b <= seg * 2; b++) { var lo = (b / (seg * 2)) * Math.PI * 2 - Math.PI; v.push(0.5 * sp(Math.cos(la)) * sp(Math.cos(lo)), 0.5 * sp(Math.sin(la)), 0.5 * sp(Math.cos(la)) * sp(Math.sin(lo))); } }
      for (var a2 = 0; a2 < seg; a2++) for (var b2 = 0; b2 < seg * 2; b2++) { var p0 = a2 * cols + b2, p1 = p0 + cols; idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); }
      return [v, idx];
    }
    var STEM = lathe([[1, 0], [0.6, 1]], 5);
    function place(sx, sy, sz, tilt, dirA, x, y, z) {
      var ct = Math.cos(tilt || 0), st = Math.sin(tilt || 0), ca = Math.cos(dirA || 0), sa = Math.sin(dirA || 0);
      return function (px, py, pz) {
        px *= sx; py *= sy; pz *= sz;
        var along = px * ca + pz * sa, side = -px * sa + pz * ca;
        var a2 = along * ct + py * st, y2 = -along * st + py * ct;
        return [(x || 0) + a2 * ca - side * sa, (y || 0) + y2, (z || 0) + a2 * sa + side * ca];
      };
    }
    var at3 = function (sx, sy, sz, x, y, z) { return place(sx, sy, sz, 0, 0, x, y, z); };
    function xf(sx, sy, sz, rx, rz, yaw, x, y, z) {
      var cx = Math.cos(rx), sx_ = Math.sin(rx), cz = Math.cos(rz), sz_ = Math.sin(rz), cy = Math.cos(yaw), sy_ = Math.sin(yaw);
      return function (px, py, pz) {
        px *= sx; py *= sy; pz *= sz;
        var y1 = py * cx - pz * sx_, z1 = py * sx_ + pz * cx; py = y1; pz = z1;
        var x2 = px * cz - py * sz_, y2 = px * sz_ + py * cz; px = x2; py = y2;
        return [x + px * cy + pz * sy_, y + py, z - px * sy_ + pz * cy];
      };
    }

    var INK = { stem: 0x7e9a6c, leaf: 0x8fae7b, leafDeep: 0x6f9161, leafLight: 0xb4c99c };
    var POT = {
      tall: [[0, 0], [0.62, 0], [0.8, 0.06], [0.92, 0.42], [1, 0.9], [0.95, 1], [0.9, 0.97], [0, 0.95]],
      bowl: [[0, 0], [0.62, 0], [0.9, 0.3], [1, 0.72], [1.02, 1], [0.92, 1], [0.9, 0.9], [0, 0.88]],
    };
    var swaying = [];
    function pot(o) {
      var g = new Group();
      g.position.set(o.x, FLOOR, o.z);
      g.rotation.y = o.yaw || 0;
      g.scale.setScalar(M);
      var L = lathe(POT[o.shape], 40);
      g.add(new Builder().push(L[0], L[1], at3(o.r, o.h, o.r)).mesh(o.color, 0.45));
      // a soft round shadow under the pot on the tiles
      var sh = new Mesh(new (H.water.geometry.constructor)(1, 1), new Shader({
        transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(0.36, 0.24, 0.24, pow(max(1.0 - d, 0.0), 1.6) * 0.32); }',
      }));
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0.04, 0.003, 0.03);
      sh.scale.setScalar(o.r * 3.2);
      sh.renderOrder = 2;
      g.add(sh);

      var plant = new Group();
      plant.position.y = o.h * 0.93;
      var stems = new Builder(), leaves = new Builder(), leaves2 = new Builder(), heads = {};
      var head = function (c) { return heads[c] || (heads[c] = new Builder()); };
      for (var s = 0; s < o.count; s++) {
        var dir = rnd() * Math.PI * 2;
        var spread = o.kind === 'blossom' ? 0.14 + rnd() * 0.32 : 0.06 + rnd() * 0.34;
        var len = o.stem * (0.72 + rnd() * 0.42);
        var x0 = Math.cos(dir) * o.r * 0.3 * rnd(), z0 = Math.sin(dir) * o.r * 0.3 * rnd();
        var thick = Math.max(0.007, o.r * 0.025);
        var at = (function (sp, d, xx, zz, ln) { return function (t) { return place(1, 1, 1, sp, d, xx, 0, zz)(0, ln * t, 0); }; })(spread, dir, x0, z0, len);
        stems.push(STEM[0], STEM[1], place(thick, len, thick, spread, dir, x0, 0, z0));
        if (o.kind === 'blossom') {
          // open, cupped blossoms along bare branches, a few young leaves
          for (var k = 0; k < 8; k++) {
            var pt = at(0.34 + k * 0.09 + rnd() * 0.05), cr = 0.065 + rnd() * 0.04, col = o.flowers[Math.floor(rnd() * o.flowers.length)];
            for (var pe = 0; pe < 6; pe++) {
              var pa = (pe / 6) * Math.PI * 2 + rnd() * 0.3;
              head(col).push(BALL8[0], BALL8[1], xf(cr * 0.62, cr * 0.2, cr * 0.42, 0.8, 0, -pa + Math.PI / 2, pt[0] + Math.cos(pa) * cr * 0.55, pt[1] + cr * 0.18, pt[2] + Math.sin(pa) * cr * 0.55));
            }
            head(0xe9b85a).push(BALL[0], BALL[1], at3(cr * 0.28, cr * 0.22, cr * 0.28, pt[0], pt[1] + cr * 0.12, pt[2]));
            if (rnd() > 0.55) leaves2.push(BALL[0], BALL[1], place(0.03, 0.008, 0.06, 0.4, dir + 1, pt[0], pt[1] - 0.04, pt[2]));
          }
        } else {
          // lavender: full spikes in three lilacs
          for (var m = 0; m < 22; m++) {
            var mp = at(0.52 + m * 0.022), mr = (0.036 - m * 0.0013) * (o.spike || 1);
            for (var q2 = 0; q2 < 4; q2++) {
              var qa2 = (q2 / 4) * Math.PI * 2 + m * 0.9;
              head(o.flowers[(m + q2) % o.flowers.length]).push(BALL8[0], BALL8[1], at3(mr, mr, mr, mp[0] + Math.cos(qa2) * mr * 0.75, mp[1], mp[2] + Math.sin(qa2) * mr * 0.75));
            }
          }
          if (s % 2 === 0) { var lp = at(0.25); leaves.push(BALL[0], BALL[1], place(0.03, 0.18, 0.01, 0.5, dir, lp[0], lp[1], lp[2])); }
        }
        if (o.bigLeaves && s < o.bigLeaves) {
          var bl = at(0.3);
          (s % 2 ? leaves : leaves2).push(BALL8[0], BALL8[1], place(0.11, 0.02, 0.32, 0.9, dir, bl[0] + Math.cos(dir) * 0.15, bl[1], bl[2] + Math.sin(dir) * 0.15));
        }
      }
      plant.add(stems.mesh(o.kind === 'blossom' ? 0x8a6a55 : INK.stem));
      if (leaves.p.length) plant.add(leaves.mesh(INK.leaf, 0.2));
      if (leaves2.p.length) plant.add(leaves2.mesh(o.kind === 'blossom' ? INK.leafLight : INK.leafDeep, 0.2));
      for (var hc in heads) plant.add(heads[hc].mesh(Number(hc), 0.25));
      g.add(plant);
      swaying.push({ g: plant, a: 0.012 + rnd() * 0.012, f: 0.45 + rnd() * 0.3, ph: rnd() * 6 });
      H.container.add(g);
      return g;
    }

    // ---- a lounge on the tiles: a curved bouclé sofa, a travertine table on a round rug, an arched brass lamp ----
    var SOFT = softBox(0.42, 9), PILLOW = softBox(0.7, 8), BLOCK = softBox(0.18, 6);
    // the sofa itself: tailored, crisp-edged cushions in a dusty-rose velvet (a fine nap and a soft sheen, no loops)
    var TAILOR = softBox(0.24, 10);
    var VELVET = 0xc98f86, VELVET_DEEP = 0xb97c74, VELVET_LIGHT = 0xd6a097;
    var ROD = lathe([[0, 0], [1, 0], [1, 1], [0, 1]], 40);
    function tube(pts, r, seg) {
      var v = [], idx = [], n = pts.length;
      for (var k = 0; k < n; k++) {
        var a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
        var tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
        for (var s = 0; s <= seg; s++) { var an = (s / seg) * Math.PI * 2, c = Math.cos(an) * r, sn = Math.sin(an) * r; v.push(pts[k][0] + nx * c, pts[k][1] + ny * c, sn); }
      }
      for (var k2 = 0; k2 < n - 1; k2++) for (var s2 = 0; s2 < seg; s2++) { var q0 = k2 * (seg + 1) + s2, q1 = q0 + seg + 1; idx.push(q0, q1, q0 + 1, q0 + 1, q1, q1 + 1); }
      return [v, idx];
    }
    function blob(g, r, x, z, a) {
      var m = new Mesh(new (H.water.geometry.constructor)(1, 1), new Shader({
        transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uA; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(0.34, 0.22, 0.22, pow(max(1.0 - d, 0.0), 1.4) * uA); }',
        uniforms: { uA: { value: a } },
      }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); m.scale.setScalar(r); m.renderOrder = 2;
      g.add(m);
    }
    function lounge() {
      var g = new Group();
      g.position.y = FLOOR;
      // the rug: oatmeal wool with a thin blush border, a hair above the stone
      var rug = new Builder();
      rug.push(ROD[0], ROD[1], at3(1.75, 0.018, 1.75, 0, 0.002, 0));
      g.add(rug.mesh(0xeadccd, 0));
      g.add(new Builder().push(ROD[0], ROD[1], at3(1.62, 0.02, 1.62, 0, 0.004, 0)).mesh(0xf1e6d9, 0));
      blob(g, 3.6, 0, -0.2, 0.22);
      // the sofa: a crescent behind the table, opening towards the room
      var R = 1.32, N = 11, from = -1.18, to = 1.18;
      var seat = new Builder(), back = new Builder(), base = new Builder(), shell = new Builder(), pipe = new Builder();
      // the upholstered shell and plinth run unbroken round the curve
      for (var i = 0; i < N; i++) {
        var a = from + (to - from) * (i / (N - 1)), seg = (R * (to - from)) / (N - 1) * 1.35;
        var sx = Math.sin(a), sz = -Math.cos(a), yaw = -a;
        shell.push(TAILOR[0], TAILOR[1], xf(seg, 0.62, 0.18, -0.05, 0, yaw, sx * (R + 0.6), 0.5, sz * (R + 0.6)));
        // a slim walnut plinth set back under the seat, so the seat sits on a dark, slightly recessed base
        base.push(BLOCK[0], BLOCK[1], xf(seg * 0.9, 0.13, 0.7, 0, 0, yaw, sx * (R + 0.16), 0.1, sz * (R + 0.16)));
      }
      // four seat cushions and four back cushions, each its own piece with a little gap, piped along the front
      var CU = 4, gap = 0.018;
      for (var c = 0; c < CU; c++) {
        var a0 = from + (to - from) * (c / CU) + gap, a1 = from + (to - from) * ((c + 1) / CU) - gap, am = (a0 + a1) / 2, half = (a1 - a0) / 2;
        var cs = Math.sin(am), cc = -Math.cos(am), tx = Math.cos(am), tz = Math.sin(am);
        var lenS = 2 * R * Math.sin(half) + 0.08, lenB = 2 * (R + 0.4) * Math.sin(half) + 0.06;
        seat.push(TAILOR[0], TAILOR[1], xf(lenS, 0.2, 0.84, 0, 0, -am, cs * R, 0.32, cc * R));
        back.push(TAILOR[0], TAILOR[1], xf(lenB, 0.44, 0.24, -0.16, 0, -am, cs * (R + 0.4), 0.64, cc * (R + 0.4)));
        // a thin brass line along the foot of each seat
        var fr = R - 0.18, px = cs * fr + tx * lenS * 0.46, pz = cc * fr + tz * lenS * 0.46;
        pipe.push(ROD[0], ROD[1], xf(0.01, lenS * 0.92, 0.01, 0, Math.PI / 2, -am, px, 0.16, pz));
      }
      g.add(shell.mesh(VELVET_DEEP, 0.38, 0.22));
      g.add(seat.mesh(VELVET_LIGHT, 0.42, 0.22));
      g.add(back.mesh(VELVET, 0.4, 0.22));
      g.add(pipe.mesh(0xc9a25a, 0.85));
      g.add(base.mesh(0x9a7560, 0.45));
      // round bolsters at each end, lying across the seat
      var bol = new Builder();
      [from + 0.12, to - 0.12].forEach(function (a) {
        var len = 0.56, tx2 = Math.sin(a), tz2 = -Math.cos(a), cx = Math.sin(a) * (R + 0.1), cz = -Math.cos(a) * (R + 0.1);
        bol.push(ROD[0], ROD[1], xf(0.11, len, 0.11, 0, Math.PI / 2, -(a - Math.PI / 2), cx + tx2 * len * 0.5, 0.6, cz + tz2 * len * 0.5));
      });
      g.add(bol.mesh(VELVET_DEEP, 0.4, 0.22));
      // a linen throw, folded over the back at the left end and spilling onto the seat
      var th = new Builder(), ta = from + 0.62;
      th.push(SOFT[0], SOFT[1], xf(0.62, 0.03, 0.62, 0.06, 0.05, -ta, Math.sin(ta) * (R - 0.05), 0.5, -Math.cos(ta) * (R - 0.05)));
      th.push(SOFT[0], SOFT[1], xf(0.6, 0.62, 0.03, -0.32, 0.03, -ta, Math.sin(ta) * (R + 0.33), 0.78, -Math.cos(ta) * (R + 0.33)));
      th.push(SOFT[0], SOFT[1], xf(0.58, 0.03, 0.34, -1.2, 0.02, -ta, Math.sin(ta) * (R + 0.55), 0.98, -Math.cos(ta) * (R + 0.55)));
      g.add(th.mesh(0xf1e6d6, 0.1, 0.8));
      // cushions against the rose velvet: cream linen, sage, terracotta and a soft lilac, leaning on the back
      [[-0.62, 0xf3ebe0], [-0.18, 0xa9b896], [0.3, 0xc26f55], [0.74, 0xd9c4e6]].forEach(function (c, k) {
        var a = c[0], sx = Math.sin(a), sz = -Math.cos(a);
        g.add(new Builder().push(PILLOW[0], PILLOW[1], xf(0.44, 0.4, 0.15, -0.32, (k % 2 ? 0.1 : -0.1), -a, sx * (R + 0.18), 0.64, sz * (R + 0.18))).mesh(c[1], 0.2, 0.3));
      });
      g.add(new Builder().push(PILLOW[0], PILLOW[1], xf(0.62, 0.24, 0.13, -0.25, 0, 0.0, 0, 0.56, -(R + 0.08))).mesh(0xf3ebe0, 0.15, 0.6));
      // a round velvet pouf in front, the nearest layer to the eye
      g.add(new Builder().push(SOFT[0], SOFT[1], at3(0.62, 0.34, 0.62, 1.0, 0.18, 0.92)).mesh(VELVET, 0.4, 0.22));
      blob(g, 1.2, 1.04, 0.96, 0.3);
      // a travertine side table at the left end, with books and a small ceramic bowl
      var sa = from - 0.32, stx = Math.sin(sa) * (R + 0.2), stz = -Math.cos(sa) * (R + 0.2);
      var side = lathe([[0, 0], [0.22, 0], [0.2, 0.04], [0.17, 0.44], [0.24, 0.48], [0.24, 0.52], [0, 0.52]], 36);
      g.add(new Builder().push(side[0], side[1], at3(1, 1, 1, stx, 0, stz)).mesh(0xdcc7ab, 0.35));
      blob(g, 0.9, stx, stz, 0.3);
      g.add(new Builder().push(BLOCK[0], BLOCK[1], xf(0.22, 0.04, 0.16, 0, 0, 0.3, stx - 0.02, 0.55, stz)).mesh(0x7f8f6a, 0.2));
      g.add(new Builder().push(BLOCK[0], BLOCK[1], xf(0.2, 0.035, 0.15, 0, 0, 0.7, stx - 0.01, 0.587, stz + 0.01)).mesh(0xe3d1bf, 0.2));
      var bowl = lathe([[0, 0], [0.04, 0], [0.08, 0.035], [0.09, 0.06], [0.085, 0.06], [0.07, 0.035], [0, 0.03]], 28);
      g.add(new Builder().push(bowl[0], bowl[1], at3(1, 1, 1, stx + 0.08, 0.605, stz - 0.06)).mesh(0x9a6a3e, 0.6));
      blob(g, 3.4, 0, -R, 0.2);
      // the table: travertine, a round top on a soft drum
      var tb = new Builder();
      var drum = lathe([[0, 0], [0.34, 0], [0.3, 0.06], [0.27, 0.3], [0.33, 0.36], [0, 0.36]], 40); tb.push(drum[0], drum[1]);
      tb.push(ROD[0], ROD[1], at3(0.62, 0.07, 0.62, 0, 0.36, 0));
      g.add(tb.mesh(0xdcc7ab, 0.35));
      blob(g, 1.7, 0.05, 0.05, 0.26);
      // on the table: two books and a little cream vase with three stems of blossom
      g.add(new Builder().push(BLOCK[0], BLOCK[1], xf(0.34, 0.05, 0.25, 0, 0, 0.35, -0.18, 0.455, 0.08)).mesh(0x9fb487, 0.2));
      g.add(new Builder().push(BLOCK[0], BLOCK[1], xf(0.3, 0.04, 0.22, 0, 0, 0.5, -0.17, 0.5, 0.07)).mesh(0xe9b9a4, 0.2));
      var vs = lathe([[0, 0], [0.08, 0], [0.12, 0.08], [0.1, 0.18], [0.05, 0.24], [0.06, 0.26], [0, 0.26]], 28);
      g.add(new Builder().push(vs[0], vs[1], at3(1, 1, 1, 0.2, 0.43, -0.05)).mesh(0xf6efe7, 0.6));
      var st = new Builder(), fl = new Builder();
      [[0.1, 0.3], [-0.12, 0.38], [0.02, 0.46]].forEach(function (s, k) {
        st.push(STEM[0], STEM[1], place(0.008, s[1], 0.008, Math.abs(s[0]) + 0.08, s[0] > 0 ? 0.3 : 2.6, 0.2, 0.68, -0.05));
        var tip = place(1, 1, 1, Math.abs(s[0]) + 0.08, s[0] > 0 ? 0.3 : 2.6, 0.2, 0.68, -0.05)(0, s[1], 0);
        for (var q = 0; q < 6; q++) { var an = (q / 6) * Math.PI * 2; fl.push(BALL8[0], BALL8[1], at3(0.035, 0.018, 0.035, tip[0] + Math.cos(an) * 0.035, tip[1], tip[2] + Math.sin(an) * 0.035)); }
      });
      g.add(st.mesh(0x8a6a55, 0)); g.add(fl.mesh(0xf6c2b0, 0.2));
      // the lamp: a brass arc from beside the sofa, a dome glowing over the table
      // the lamp stands beside the right end of the sofa; its arc rises, then reaches over the table
      var lx = 1.5, lz = -0.6, dl = Math.hypot(lx, lz), reach = dl * 0.9, high = 1.32;
      var lamp = new Group(); lamp.position.set(lx, 0, lz); lamp.rotation.y = Math.atan2(lz / dl, -lx / dl); g.add(lamp);
      lamp.add(new Builder().push(ROD[0], ROD[1], at3(0.2, 0.04, 0.2, 0, 0, 0)).mesh(0xc9a25a, 0.85));
      var arc = []; for (var k = 0; k <= 32; k++) { var u = (k / 32) * Math.PI / 2; arc.push([reach * (1 - Math.cos(u)), 0.04 + high * Math.sin(u)]); }
      var ab = tube(arc, 0.022, 10);
      lamp.add(new Builder().push(ab[0], ab[1]).mesh(0xc9a25a, 0.85));
      var shade = lathe([[0.04, 0.22], [0.2, 0.17], [0.3, 0.07], [0.33, 0]], 32);
      lamp.add(new Builder().push(shade[0], shade[1], at3(1, 1, 1, reach, high - 0.24, 0)).mesh(0xf3e6d2, 0.4));
      lamp.add(new Builder().push(BALL8[0], BALL8[1], at3(0.09, 0.09, 0.09, reach, high - 0.22, 0)).mesh(0xfff2cf, 0));
      // its warm pool of light on the table and rug
      var pool = new Mesh(new (H.water.geometry.constructor)(1, 1), new Shader({
        transparent: true, depthWrite: false, blending: 2,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(1.0, 0.86, 0.62, pow(max(1.0 - d, 0.0), 2.0) * 0.16); }',
      }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, 0); pool.scale.setScalar(2.4); pool.renderOrder = 3;
      g.add(pool);
      H.container.add(g);
      return g;
    }
    var lounging = lounge();

    var made = [
      // beside the stairs, on the left: a tall blush vase of blossom branches
      pot({ shape: 'tall', color: 0xe7b9a8, kind: 'blossom', x: -0.1335, z: -0.0705, yaw: 0.4, r: 0.26, h: 0.68, stem: 1.35, count: 12, flowers: [0xf6c2b0, 0xfff6ee, 0xf3a68f, 0xfde8e0], bigLeaves: 0 }),
    ];
    // phones see a narrow slice of the room: the pots step in from the edges, a touch smaller, to stay in view
    var spots = [
      { wide: [-0.1335, -0.0705, 1], narrow: [-0.104, -0.051, 0.72] },
    ];
    var loungeSpot = { wide: [-0.0655, -0.0175, 0.55], narrow: [-0.059, -0.006, 0.42] };
    function layout() {
      var narrow = (H.camera.aspect || window.innerWidth / window.innerHeight) < 0.9;
      var ls = loungeSpot[narrow ? 'narrow' : 'wide'];
      lounging.position.x = ls[0]; lounging.position.z = ls[1];
      lounging.scale.setScalar(M * ls[2]);
      // turned so the open side of the sofa faces the camera
      lounging.rotation.y = Math.atan2(H.camera.position.x - ls[0], H.camera.position.z - ls[1]);
      made.forEach(function (g, i) {
        var s = spots[i][narrow ? 'narrow' : 'wide'];
        g.position.x = s[0]; g.position.z = s[1];
        g.scale.setScalar(M * s[2]);
      });
    }
    layout();
    window.addEventListener('resize', function () { setTimeout(layout, 50); });

    // ---- paintings on the wall: a small rotating collection, framed and lit. Click one for its story ----
    // (all public domain; sources in brand/asset-credits.md)
    var ARTS = [
      {
        src: '/assets/art/monet-water-lilies.jpg', artist: 'Claude Monet', title: 'Water Lilies', year: '1906', medium: 'Oil on canvas',
        story: 'For the last thirty years of his life Monet painted the water garden he built at Giverny. Here the pond has no edge and no horizon: sky, water and blossom dissolve into one calm surface of lilac, rose and green.',
        room: 'Its lilacs and soft greens return in the cushions, the blossom and the stone.',
        credit: 'Art Institute of Chicago',
      },
      {
        src: '/assets/art/hiroshige-plum-garden.jpg', artist: 'Utagawa Hiroshige', title: 'Plum Park in Kameido', year: '1857', medium: 'Woodblock print',
        story: 'From One Hundred Famous Views of Edo. A single old plum branch fills the front of the picture, and through it a garden in blossom under a rose sky. Van Gogh loved it enough to copy it in oil.',
        room: 'The rose sky and the white blossom are the room\'s own colours, and the branch echoes the tall vase by the stairs.',
        credit: 'Chester Beatty, Dublin',
      },
      {
        src: '/assets/art/klimt-rosebushes.jpg', artist: 'Gustav Klimt', title: 'Rosebushes under the Trees', year: 'c. 1905', medium: 'Oil on canvas',
        story: 'Painted on summer holidays by the Attersee. A wall of leaves fills the square canvas edge to edge, laid on in small touches like a mosaic, with roses scattered at its foot.',
        room: 'A quiet field of green against the blush walls: the sage cushion and the plants in the room pick it up.',
        credit: 'Musée d\'Orsay, Paris',
      },
      {
        src: '/assets/art/morisot-summers-day.jpg', artist: 'Berthe Morisot', title: 'Summer\'s Day', year: '1879', medium: 'Oil on canvas',
        story: 'Two women in a boat on the lake in the Bois de Boulogne, painted in quick, feathered strokes. Morisot catches the light on water and muslin rather than every detail.',
        room: 'Its pale blues and creams sit with the linen throw and the light from the tall window.',
        credit: 'The National Gallery, London',
      },
      {
        src: '/assets/art/monet-water-lily-pond.jpg', artist: 'Claude Monet', title: 'The Water-Lily Pond', year: '1899', medium: 'Oil on canvas',
        story: 'The Japanese footbridge Monet built over his pond at Giverny, which he painted again and again. Willows and lilies in deep greens, touched with rose where the flowers open.',
        room: 'The bridge\'s arc answers the arches on the left of the room.',
        credit: 'The National Gallery, London',
      },
    ];
    var ART = { at: 0, tex: [], ratio: [], shown: [] };
    var WALL_Z = -0.1372;
    var artSpot = { wide: [-0.042, 0.0575, 1], narrow: [-0.0935, 0.0585, 0.85] };
    var art = new Group();
    var artU = { uTex: { value: null }, uTex2: { value: null }, uMix: { value: 0 }, uHover: { value: 0 }, uAspect: { value: 1 }, uAspect2: { value: 1 } };
    (function painting() {
      var W_ = 1.25, H_ = 1.2, FR = 0.085, MAT = 0.09; // metres: canvas, frame and mount
      // the canvas: the picture, a little canvas weave, lit warmly from the lamp above
      var canvas = new Mesh(new (H.water.geometry.constructor)(W_, H_), new Shader({
        uniforms: artU,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform sampler2D uTex; uniform sampler2D uTex2; uniform float uMix; uniform float uHover; uniform float uAspect; uniform float uAspect2; varying vec2 vUv;',
          // the whole picture, never cropped: a tall or wide one gets a deeper cream mat round it, as a framer mounts it
          'vec3 pic(sampler2D t, float asp){',
          '  vec2 uv = vUv - 0.5; float ca = ' + (W_ / H_).toFixed(4) + ';',
          '  if (asp > ca) uv.y *= asp / ca; else uv.x *= ca / asp;',
          '  vec2 m = (abs(uv) - 0.5) * vec2(' + W_.toFixed(3) + ', ' + H_.toFixed(3) + ');',
          '  float edge = max(m.x, m.y);',
          '  if (edge > 0.0) return vec3(0.957, 0.925, 0.886) * (1.0 - 0.08 * exp(-edge * 160.0));', // the mat, a faint shade at the cut
          '  return texture2D(t, uv + 0.5).rgb;',
          '}',
          'void main(){',
          '  vec3 c = pic(uTex, uAspect);',
          '  if (uMix > 0.0) c = mix(c, pic(uTex2, uAspect2), uMix);',
          '  float weave = (sin(vUv.x * 900.0) * sin(vUv.y * 900.0)) * 0.012;',
          '  float light = mix(0.86, 1.08, smoothstep(0.0, 1.0, vUv.y)) * (1.0 - 0.18 * pow(abs(vUv.x - 0.5) * 2.0, 2.0));',
          '  c = c * light + weave + uHover * 0.05;',
          '  gl_FragColor = vec4(mix(c, vec3(0.93, 0.86, 0.86), 0.06), 1.0);',
          '}',
        ].join('\n'),
      }));
      canvas.position.z = 0.03;
      art.add(canvas);
      // the mount and the frame: a cream mount in a slim walnut and brass frame
      var mount = new Builder(), frame = new Builder(), lip = new Builder();
      var BOXS = softBox(0.12, 4);
      var ow = W_ + MAT * 2, oh = H_ + MAT * 2;
      mount.push(BOXS[0], BOXS[1], at3(ow, oh, 0.02, 0, 0, 0.015));
      [[0, oh / 2 + FR / 2, ow + FR * 2, FR], [0, -oh / 2 - FR / 2, ow + FR * 2, FR], [-ow / 2 - FR / 2, 0, FR, oh], [ow / 2 + FR / 2, 0, FR, oh]].forEach(function (f) {
        frame.push(BOXS[0], BOXS[1], at3(f[2], f[3], 0.07, f[0], f[1], 0.035));
      });
      [[0, H_ / 2 + 0.008, W_ + 0.03, 0.016], [0, -H_ / 2 - 0.008, W_ + 0.03, 0.016], [-W_ / 2 - 0.008, 0, 0.016, H_], [W_ / 2 + 0.008, 0, 0.016, H_]].forEach(function (f) {
        lip.push(BOXS[0], BOXS[1], at3(f[2], f[3], 0.03, f[0], f[1], 0.035));
      });
      // the frame's profile: an outer gold bead, the walnut body, an inner walnut step down to the mount
      var bead = new Builder(), step = new Builder(), bevel = new Builder();
      var fw = ow + FR * 2, fh = oh + FR * 2;
      [[0, fh / 2 - 0.006, fw, 0.012], [0, -fh / 2 + 0.006, fw, 0.012], [-fw / 2 + 0.006, 0, 0.012, fh], [fw / 2 - 0.006, 0, 0.012, fh]].forEach(function (f) {
        bead.push(BOXS[0], BOXS[1], at3(f[2], f[3], 0.08, f[0], f[1], 0.04));
      });
      [[0, oh / 2 + 0.013, ow + 0.05, 0.026], [0, -oh / 2 - 0.013, ow + 0.05, 0.026], [-ow / 2 - 0.013, 0, 0.026, oh], [ow / 2 + 0.013, 0, 0.026, oh]].forEach(function (f) {
        step.push(BOXS[0], BOXS[1], at3(f[2], f[3], 0.05, f[0], f[1], 0.025));
      });
      // the mount's cut: a crisp white bevel round the picture
      [[0, H_ / 2 + 0.006, W_ + 0.012, 0.012], [0, -H_ / 2 - 0.006, W_ + 0.012, 0.012], [-W_ / 2 - 0.006, 0, 0.012, H_], [W_ / 2 + 0.006, 0, 0.012, H_]].forEach(function (f) {
        bevel.push(BOXS[0], BOXS[1], at3(f[2], f[3], 0.01, f[0], f[1], 0.027));
      });
      art.add(mount.mesh(0xf4ece2, 0.1, 0.35));
      art.add(frame.mesh(0x6f4a33, 0.45));
      art.add(step.mesh(0x5c3c29, 0.4));
      art.add(bead.mesh(0xc9a25a, 0.85));
      art.add(bevel.mesh(0xfbf7f0, 0.1));
      art.add(lip.mesh(0xc9a25a, 0.85));
      // glass: a faint sheen that slides across as you move
      var glass = new Mesh(new (H.water.geometry.constructor)(ow, oh), new Shader({
        transparent: true, depthWrite: false, blending: 2,
        vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'varying vec2 vUv; varying vec3 vW; void main(){ float k = vUv.x + vUv.y * 0.55 - 0.75 + (cameraPosition.x - vW.x) * 18.0; float a = exp(-k * k * 28.0) * 0.06 + exp(-pow(k - 0.22, 2.0) * 120.0) * 0.035; gl_FragColor = vec4(1.0, 0.98, 0.95, a); }',
      }));
      glass.position.z = 0.074; glass.renderOrder = 4;
      art.add(glass);
      // a soft shadow behind, the frame standing just off the wall
      var shade = new Mesh(new (H.water.geometry.constructor)(1, 1), new Shader({
        transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vUv; void main(){ vec2 d = abs(vUv - 0.5) * 2.0; float a = (1.0 - smoothstep(0.78, 1.0, d.x)) * (1.0 - smoothstep(0.74, 1.0, d.y)); gl_FragColor = vec4(0.32, 0.2, 0.2, a * 0.28); }',
      }));
      shade.scale.set(ow + FR * 2 + 0.3, oh + FR * 2 + 0.3, 1);
      shade.position.set(0.05, -0.1, 0.002);
      art.add(shade);
      // the picture light: a brass bar on a short arm, and its warm wash down the wall
      var lamp = new Builder();
      lamp.push(ROD[0], ROD[1], xf(0.035, 0.75, 0.035, 0, Math.PI / 2, 0, 0.375, oh / 2 + FR + 0.16, 0.2));
      lamp.push(ROD[0], ROD[1], xf(0.015, 0.22, 0.015, Math.PI / 2 - 0.5, 0, 0, 0, oh / 2 + FR + 0.12, 0.02));
      lamp.push(BOXS[0], BOXS[1], at3(0.09, 0.13, 0.02, 0, oh / 2 + FR + 0.12, 0.01));
      art.add(lamp.mesh(0xc9a25a, 0.85));
      // the beam: a soft fan of warm light from the bar down over the top of the picture
      var beam = new Mesh(new (H.water.geometry.constructor)(1, 1), new Shader({
        transparent: true, depthWrite: false, blending: 2, uniforms: { uHover: artU.uHover },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uHover; varying vec2 vUv; void main(){ float w = mix(0.5, 0.14, vUv.y); float side = 1.0 - smoothstep(w - 0.12, w, abs(vUv.x - 0.5)); float a = side * smoothstep(0.0, 0.75, vUv.y) * (0.05 + uHover * 0.03); gl_FragColor = vec4(1.0, 0.88, 0.66, a); }',
      }));
      beam.scale.set(ow + 0.3, oh * 0.62, 1);
      beam.position.set(0, oh / 2 + FR + 0.16 - oh * 0.31, 0.11);
      beam.renderOrder = 4;
      art.add(beam);
      var wash = new Mesh(new (H.water.geometry.constructor)(1, 1), new Shader({
        transparent: true, depthWrite: false, blending: 2,
        uniforms: { uHover: artU.uHover },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uHover; varying vec2 vUv; void main(){ vec2 p = vUv - vec2(0.5, 1.0); float a = exp(-dot(p * vec2(1.6, 1.2), p * vec2(1.6, 1.2)) * 3.0); gl_FragColor = vec4(1.0, 0.86, 0.62, a * (0.12 + uHover * 0.08)); }',
      }));
      wash.scale.set(ow + 0.9, oh + 0.9, 1);
      wash.position.set(0, 0.25, 0.08);
      wash.renderOrder = 3;
      art.add(wash);
      H.container.add(art);
      H.__decor = { lounging: lounging, made: made, art: art };

      // only where the old room is seen (Contact): /step-inside/ has the new room, with no painting
      if (location.pathname.indexOf('/contact') === 0) {
        artLoad(0, function () { artU.uTex.value = ART.tex[0]; artU.uAspect.value = ART.ratio[0]; artRotate(); });
      }
    })();

    // each painting is fetched once, when it is next to be shown
    function artLoad(i, done) {
      if (ART.tex[i]) return void done();
      var img = new Image();
      img.onload = function () {
        var tex = new (H.textRT.texture.constructor)(img);
        tex.needsUpdate = true;
        if ('colorSpace' in tex) tex.colorSpace = '';
        ART.tex[i] = tex;
        ART.ratio[i] = img.naturalWidth / img.naturalHeight;
        done();
      };
      img.src = ARTS[i].src;
    }
    // change the wall to painting i with a slow crossfade
    var artFading = false;
    function artShow(i, now) {
      if (i === ART.at) return;
      if (artFading) return void setTimeout(function () { artShow(i, now); }, 400);
      artLoad(i, function () {
        ART.at = i;
        if (now) { artU.uTex.value = ART.tex[i]; artU.uAspect.value = ART.ratio[i]; artU.uMix.value = 0; return; }
        artFading = true;
        artU.uTex2.value = ART.tex[i]; artU.uAspect2.value = ART.ratio[i];
        var end = function () { artU.uTex.value = ART.tex[i]; artU.uAspect.value = ART.ratio[i]; artU.uMix.value = 0; artFading = false; };
        if (window.gsap) window.gsap.fromTo(artU.uMix, { value: 0 }, { value: 1, duration: 1.8, ease: 'power2.inOut', onComplete: end });
        else end();
      });
    }
    // every few seconds the next painting, only while the room is on screen and no one is looking closely
    function artRotate() {
      setInterval(function () {
        if (ART.pinned || window.__mpLuxOn || !/^\/(step-inside|homev4)\//.test(location.pathname) || document.hidden || overArt || (panel && panel.classList.contains('on'))) return;
        artShow((ART.at + 1) % ARTS.length);
      }, 9000);
    }
    function placeArt() {
      var narrow = (H.camera.aspect || window.innerWidth / window.innerHeight) < 0.9;
      var s = artSpot[narrow ? 'narrow' : 'wide'];
      art.position.set(s[0], s[1], WALL_Z + 0.0004);
      art.scale.setScalar(M * s[2]);
    }
    placeArt();
    window.addEventListener('resize', function () { setTimeout(placeArt, 60); });

    // ---- clicking the painting: a popup over the room to choose the painting for the wall. A large preview with its
    // story, the collection below as thumbnails, and Hang it on the wall to put the chosen one up behind the popup ----
    var panel = null, panelAt = 0;
    var ARW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z"></path></svg>';
    var thumbOf = function (a) { return a.src.replace('/assets/art/', '/assets/art/thumbs/'); };
    function fillArt(i, first) {
      var a = ARTS[i], w = a.title.split(' ');
      var set = function () {
        var img = panel.querySelector('.mp-art__img');
        img.src = a.src; img.alt = a.title + ', ' + a.artist;
        panel.querySelector('.mp-art__title').innerHTML = '<em>' + w[0] + '</em>' + (w.length > 1 ? ' ' + w.slice(1).join(' ') : '');
        panel.querySelector('.mp-art__meta').innerHTML = a.artist + '<i>/</i>' + a.year + '<i>/</i>' + a.medium;
        panel.querySelector('.mp-art__story').textContent = a.story;
        panel.querySelector('.mp-art__room span').textContent = a.room;
        panel.querySelector('.mp-art__credit').textContent = 'Public domain. ' + a.credit + '.';
        panel.classList.remove('is-swap');
      };
      panelAt = i;
      panel.querySelectorAll('.mp-art__pick').forEach(function (b, k) { b.classList.toggle('is-on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      var hang = panel.querySelector('.mp-art__hang');
      var hung = i === ART.at;
      hang.classList.toggle('is-hung', hung);
      hang.querySelector('.mp-art__hang-t').textContent = hung ? 'On your wall now' : 'Hang it on the wall';
      if (first) return set();
      panel.classList.add('is-swap');
      setTimeout(set, 260);
    }
    function openArt() {
      if (!panel) {
        var st = document.createElement('style');
        st.textContent =
          '.mp-art{position:fixed;inset:0;z-index:2147470000;display:flex;align-items:center;justify-content:center;padding:clamp(.8rem,3vw,2.5rem);pointer-events:none;visibility:hidden;transition:visibility 0s .7s;color:#212121;font-family:"Hanken Grotesk",Helvetica,Arial,sans-serif}' +
          '.mp-art.on{pointer-events:auto;visibility:visible;transition:none}' +
          // behind the popup: the room, softly blurred under its own blush
          '.mp-art__veil{position:absolute;inset:0;background:rgba(214,186,178,.42);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;transition:opacity .7s cubic-bezier(.16,1,.3,1)}' +
          '.mp-art.on .mp-art__veil{opacity:1}' +
          // the popup: the room's cream, a hairline edge, no shadow
          '.mp-art__box{position:relative;width:min(1040px,100%);max-height:100%;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;background:#f4ece2;border:1px solid rgba(33,33,33,.14);border-radius:4px;opacity:0;transform:translateY(1.6rem) scale(.98);transition:opacity .5s ease,transform .8s cubic-bezier(.16,1,.3,1)}' +
          '.mp-art__box::-webkit-scrollbar{display:none}.mp-art__box:focus{outline:none}' +
          '.mp-art.on .mp-art__box{opacity:1;transform:none;transition-delay:.08s}' +
          '.mp-art__head{display:flex;align-items:flex-end;justify-content:space-between;gap:1.5rem;padding:clamp(1.4rem,2.6vw,2.2rem) clamp(1.4rem,3vw,2.6rem) clamp(1.1rem,2vw,1.5rem);border-bottom:1px solid rgba(33,33,33,.12)}' +
          '.mp-art__kick{margin:0 0 .55rem;font-size:11.52px;font-weight:500;line-height:1.5;letter-spacing:.12em;text-transform:uppercase;opacity:.7}' +
          '.mp-art__h{margin:0;font:400 clamp(1.7rem,2.6vw,2.4rem)/1.05 "Hanken Grotesk",Helvetica,Arial,sans-serif;letter-spacing:-.02em;text-transform:uppercase}' +
          '.mp-art__h em,.mp-art__title em{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic}' +
          '.mp-art__lede{margin:0;max-width:21rem;font-size:14.4px;line-height:1.4;opacity:.75}' +
          '.mp-art__body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:clamp(1.4rem,3vw,2.8rem);padding:clamp(1.4rem,2.6vw,2.2rem) clamp(1.4rem,3vw,2.6rem)}' +
          // the preview, framed as on the wall: walnut, a brass line, a cream mat
          '.mp-art__fig{margin:0;display:flex;align-items:center;justify-content:center;padding:clamp(1rem,2vw,1.6rem);background:#e9ddd0}' +
          '.mp-art__frame{padding:clamp(.4rem,.7vw,.6rem);background:linear-gradient(135deg,#7a5139,#5c3c29 60%,#6f4a33)}' +
          '.mp-art__mat{padding:clamp(.7rem,1.5vw,1.2rem);background:#f7f1e8;border:1px solid #c9a25a}' +
          '.mp-art__img{display:block;max-width:100%;max-height:min(44vh,400px);width:auto;height:auto;transition:opacity .26s ease}' +
          '.mp-art__info{display:flex;flex-direction:column;transition:opacity .26s ease}' +
          '.mp-art.is-swap .mp-art__img,.mp-art.is-swap .mp-art__info{opacity:0}' +
          '.mp-art__title{margin:0;font:400 clamp(1.7rem,2.4vw,2.3rem)/1 "Hanken Grotesk",Helvetica,Arial,sans-serif;letter-spacing:-.02em;text-transform:uppercase}' +
          '.mp-art__meta{margin:.8rem 0 1.1rem;font-size:14.4px;font-weight:500;line-height:1.1;letter-spacing:-.05em;text-transform:uppercase}' +
          '.mp-art__meta i{font-style:normal;margin:0 .45rem;opacity:.4}' +
          '.mp-art__story{margin:0;font-size:17.28px;line-height:1.3}' +
          '.mp-art__room{margin:1.2rem 0 0;padding-top:1rem;border-top:1px solid rgba(33,33,33,.14);font-size:14.4px;line-height:1.4}' +
          '.mp-art__room b{display:block;margin-bottom:.35rem;font-size:11.52px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;opacity:.7}' +
          '.mp-art__credit{margin:auto 0 0;padding-top:.9rem;font-size:11.52px;line-height:1.5;opacity:.55}' +
          // the collection: square thumbnails, the chosen one ringed in ink
          '.mp-art__pick-label{margin:1.4rem 0 .6rem;font-size:11.52px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;opacity:.7}' +
          '.mp-art__picks{display:grid;grid-template-columns:repeat(' + ARTS.length + ',minmax(0,1fr));gap:.6rem}' +
          '.mp-art__pick{position:relative;display:block;padding:0;border:0;background:none;cursor:pointer;text-align:left;font:inherit;color:inherit}' +
          '.mp-art__pick img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:2px;outline:1px solid transparent;outline-offset:3px;transition:outline-color .35s,opacity .35s,transform .6s cubic-bezier(.16,1,.3,1)}' +
          '.mp-art__pick:hover img{transform:scale(.97)}' +
          '.mp-art__pick:not(.is-on) img{opacity:.72}' +
          '.mp-art__pick.is-on img{outline-color:#212121}' +
          '.mp-art__pick span{display:none;margin-top:.55rem;font-size:11.52px;font-weight:500;line-height:1.3;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.75}' +
          '.mp-art__foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.9rem 1.2rem;padding:clamp(1.1rem,2vw,1.4rem) clamp(1.4rem,3vw,2.6rem);border-top:1px solid rgba(33,33,33,.12)}' +
          '.mp-art__note{margin:0;font-size:14.4px;line-height:1.4;opacity:.75}' +
          '.mp-art__btns{display:flex;flex-wrap:wrap;gap:.6rem}' +
          // the site's pill buttons with the corner arrow
          '.mp-art__btn{display:inline-flex;align-items:center;gap:.55rem;padding:9.5px 21.6px;border:1px solid #212121;border-radius:21.6px;background:transparent;color:#212121;text-decoration:none;cursor:pointer;font:400 14.4px/1.5 "Hanken Grotesk",Helvetica,Arial,sans-serif;white-space:nowrap;transition:background-color .45s cubic-bezier(.16,1,.3,1),color .45s}' +
          '.mp-art__btn svg{width:9px;height:9px;fill:currentColor}' +
          '.mp-art__btn:hover,.mp-art__hang{background:#212121;color:#f4ece2}' +
          '.mp-art__hang:hover{background:transparent;color:#212121}' +
          '.mp-art__hang.is-hung{background:transparent;color:#212121;cursor:default;opacity:.6}' +
          '.mp-art__x{position:absolute;top:clamp(.9rem,1.6vw,1.3rem);right:clamp(.9rem,1.6vw,1.3rem);width:44px;height:44px;display:flex;align-items:center;justify-content:center;padding:0;border:1px solid rgba(33,33,33,.25);border-radius:50%;background:transparent;cursor:pointer;color:#212121;transition:background-color .4s,color .4s}' +
          '.mp-art__x:hover{background:#212121;color:#f4ece2}' +
          '.mp-art__x::before,.mp-art__x::after{content:"";position:absolute;width:14px;height:1px;background:currentColor;transform:rotate(45deg)}.mp-art__x::after{transform:rotate(-45deg)}' +
          '.mp-art button:focus{outline:none}.mp-art button:focus-visible,.mp-art a:focus-visible{outline:1px solid #212121;outline-offset:3px}' +
          '.mp-art__head{padding-right:clamp(4.4rem,7vw,5.4rem)}' +
          '@media (max-width:820px){' +
          '.mp-art__head{flex-direction:column;align-items:flex-start;gap:.7rem}' +
          '.mp-art__body{grid-template-columns:1fr}' +
          '.mp-art__img{max-height:30vh}' +
          // phones: the collection right under the preview, before the story
          '.mp-art__pick-label{order:-2;margin-top:0}.mp-art__picks{order:-1;margin-bottom:1.4rem}' +
          '.mp-art__picks{grid-template-columns:repeat(' + ARTS.length + ',minmax(0,1fr))}' +
          '.mp-art__picks::-webkit-scrollbar{display:none}' +
          '.mp-art__foot{flex-direction:column;align-items:flex-start}}' +
          '@media (prefers-reduced-motion:reduce){.mp-art *,.mp-art__veil{transition:none!important}}' +
          // the hover hint: a line and a word beside the cursor, no badge
          '.mp-art-tag{position:fixed;left:0;top:0;z-index:2147469000;pointer-events:none;display:flex;align-items:center;gap:.7rem;font:500 11.52px/1 "Hanken Grotesk",Helvetica,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#212121;opacity:0;transition:opacity .25s ease}' +
          '.mp-art-tag::before{content:"";width:1.6rem;height:1px;background:#212121}';
        document.head.appendChild(st);
        panel = document.createElement('div');
        panel.className = 'mp-art';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', 'Choose the painting for your room');
        panel.innerHTML =
          '<div class="mp-art__veil"></div>' +
          '<div class="mp-art__box" tabindex="-1">' +
          '<button type="button" class="mp-art__x" aria-label="Close"></button>' +
          '<div class="mp-art__head">' +
          '<div><p class="mp-art__kick">The art wall</p><h2 class="mp-art__h"><em>Choose</em> the painting for your room</h2></div>' +
          '<p class="mp-art__lede">Pick a piece from the collection and we hang it on the wall behind you. In your home, we help you choose, frame and light it.</p>' +
          '</div>' +
          '<div class="mp-art__body">' +
          '<figure class="mp-art__fig"><div class="mp-art__frame"><div class="mp-art__mat"><img class="mp-art__img" alt=""></div></div></figure>' +
          '<div class="mp-art__info">' +
          '<h3 class="mp-art__title"></h3>' +
          '<p class="mp-art__meta"></p>' +
          '<p class="mp-art__story"></p>' +
          '<p class="mp-art__room"><b>In this room</b><span></span></p>' +
          '<p class="mp-art__pick-label">The collection</p>' +
          '<div class="mp-art__picks" role="group" aria-label="The collection">' +
          ARTS.map(function (a, k) { return '<button type="button" class="mp-art__pick" data-i="' + k + '" aria-pressed="false"><img src="' + thumbOf(a) + '" alt="" loading="lazy"><span>' + a.title + '</span></button>'; }).join('') +
          '</div>' +
          '<p class="mp-art__credit"></p>' +
          '</div></div>' +
          '<div class="mp-art__foot">' +
          '<p class="mp-art__note">Prefer your own art or family photographs? We plan the wall around them.</p>' +
          '<div class="mp-art__btns">' +
          '<button type="button" class="mp-art__btn mp-art__hang"><span class="mp-art__hang-t">Hang it on the wall</span>' + ARW + '</button>' +
          '<a class="mp-art__btn mp-art__cta" href="/contact/">Curate art for your home' + ARW + '</a>' +
          '</div></div>' +
          '</div>';
        document.body.appendChild(panel);
        panel.querySelector('.mp-art__x').addEventListener('click', closeArt);
        panel.querySelector('.mp-art__veil').addEventListener('click', closeArt);
        panel.querySelectorAll('.mp-art__pick').forEach(function (b) { b.addEventListener('click', function () { var i = Number(b.getAttribute('data-i')); if (i !== panelAt) fillArt(i); }); });
        // hang the chosen painting: the wall changes behind the popup, which then closes; the wall keeps it (no more turning)
        panel.querySelector('.mp-art__hang').addEventListener('click', function () {
          if (panelAt === ART.at) return;
          ART.pinned = true;
          artShow(panelAt);
          fillArt(panelAt, true);
          panel.querySelector('.mp-art__hang-t').textContent = 'On your wall now';
          panel.querySelector('.mp-art__hang').classList.add('is-hung');
          setTimeout(closeArt, 900);
        });
        // the room's own scroll and drag stay put while the popup is open
        ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'pointermove'].forEach(function (t) { panel.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
        window.addEventListener('keydown', function (e) {
          if (!panel.classList.contains('on')) return;
          if (e.key === 'Escape') closeArt();
          else if (e.key === 'ArrowRight') fillArt((panelAt + 1) % ARTS.length);
          else if (e.key === 'ArrowLeft') fillArt((panelAt - 1 + ARTS.length) % ARTS.length);
        });
        // the CTA leaves the popup first, so the room can glide to Contact behind it
        panel.querySelector('.mp-art__cta').addEventListener('click', function (e) { var nav = document.querySelector('.js-navigation a[href="/contact/"]'); closeArt(); if (nav) { e.preventDefault(); setTimeout(function () { nav.click(); }, 250); } });
      }
      fillArt(ART.at, true);
      panel.classList.add('on');
      setTimeout(function () { var c = panel.querySelector('.mp-art__box'); c && c.focus({ preventScroll: true }); }, 300);
    }
    function closeArt() {
      if (!panel || !panel.classList.contains('on')) return;
      panel.classList.remove('on');
    }

    // hover and click on the painting
    var rcA = null, ndcA = null, overArt = false, tag = null, downAt = null;
    function hitArt(e) {
      if (window.__mpLuxOn || !/^\/(step-inside|homev4)\//.test(location.pathname) || document.documentElement.classList.contains('mp-welcome') || (panel && panel.classList.contains('on'))) return false;
      var RC = S.Gl.fluidSim && S.Gl.fluidSim.raycaster && S.Gl.fluidSim.raycaster.constructor;
      if (!RC) return false;
      rcA = rcA || new RC();
      ndcA = ndcA || new (S.mouse.gl.constructor)();
      ndcA.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      rcA.setFromCamera(ndcA, H.camera);
      return rcA.intersectObject(art, true).length > 0;
    }
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var on = hitArt(e);
      if (on !== overArt) {
        overArt = on;
        document.documentElement.style.cursor = on ? 'pointer' : '';
        if (window.gsap) window.gsap.to(artU.uHover, { value: on ? 1 : 0, duration: 0.6, ease: 'power2.out' }); else artU.uHover.value = on ? 1 : 0;
      }
      if (!tag) { tag = document.createElement('div'); tag.className = 'mp-art-tag'; tag.textContent = 'View the painting'; document.body.appendChild(tag); }
      tag.style.opacity = on ? '1' : '0';
      if (on) tag.style.transform = 'translate(' + (e.clientX + 16) + 'px,' + (e.clientY + 16) + 'px)';
    }, { passive: true });
    window.addEventListener('pointerdown', function (e) { downAt = { x: e.clientX, y: e.clientY }; }, { passive: true });
    window.addEventListener('pointerup', function (e) {
      if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) return; // a drag, not a click
      if (e.target && e.target.closest && e.target.closest('a, button, .mp-art')) return;
      if (hitArt(e)) { if (tag) tag.style.opacity = '0'; openArt(); }
    }, { passive: true });

    // ---- butterflies: the project page's own butterfly (model, wing atlas and flapping wings) ----
    // They drift round the blossom and the lounge in slow loops, turn smoothly, glide between wingbeats, and come
    // to rest along the top of the View our projects button when it is hovered (and now and then on their own),
    // basking there with their wings slowly opening and closing.
    var flock = [];
    var V3 = H.camPos.constructor;
    var dummy = new Group();
    (function butterflies() {
      return; // the projects page swarm (end of this file) is the only one on home now
      var L = S.AssetLoader;
      if (!L || !L.loadGltf || !L.loadTexture) return;
      Promise.all([
        L.loadGltf('/assets/models/project-menu/butterfly.glb'),
        L.loadTexture('/assets/images/project-menu/butterfly-atlas-diffuse-1.png', { flipY: false }),
      ]).then(function (res) {
        var src = res[0].scene.children[0];
        var tex = res[1];
        var geo = src.geometry.clone();
        geo.rotateY(-Math.PI / 2);
        geo.computeBoundingBox();
        var bb = geo.boundingBox, span = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) || 1;
        var unit = 1 / span; // the model, scaled to a wingspan of one unit
        var VS = [
          'attribute vec3 color; attribute vec2 uv2;',
          'uniform float uPhase; uniform float uAmp; uniform float uBias;',
          'varying vec2 vUv; varying vec2 vUv2; varying float vWing; varying float vLift;',
          'void main(){',
          '  vUv = uv; vUv2 = uv2;',
          '  vec3 p = position;',
          // the wings turn about the body: beating, or held up and slowly opening and closing at rest
          '  float w = smoothstep(0.0, 1.0, pow(1.0 - color.r, 2.0));',
          '  float lift = sin(uPhase) * uAmp + uBias;',
          // the tips lag a little behind the roots, so the wing bends softly as it beats
          '  float r = length(p.xz);',
          '  p.y += lift * r * 0.95 * w + cos(uPhase) * uAmp * r * r * 0.25 * w;',
          '  vWing = w; vLift = lift;',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
          '}',
        ].join('\n');
        var FS = [
          'uniform sampler2D tDiffuse; uniform vec2 uOffset;',
          'varying vec2 vUv; varying vec2 vUv2; varying float vWing; varying float vLift;',
          'void main(){',
          '  vec4 body = texture2D(tDiffuse, vUv);',
          '  vec4 wings = texture2D(tDiffuse, vUv2 + uOffset / vec2(8.0, 2.0));',
          '  vec4 c = body + wings * (1.0 - body.a);',
          '  if (c.a < 0.5) discard;',
          // a soft sheen that slides across the scales as the wing turns to the light
          '  float sheen = pow(clamp(0.5 + 0.5 * vLift, 0.0, 1.0), 3.0) * vWing;',
          '  c.rgb = mix(c.rgb, c.rgb * 1.12 + 0.05, sheen * 0.6);',
          // in the room's soft blush air
          '  gl_FragColor = vec4(mix(c.rgb, vec3(0.94, 0.86, 0.87), 0.08), 1.0);',
          '}',
        ].join('\n');
        // where they live: round the blossom and over the lounge
        var homes = [
          { g: made[0], h: 1.95, r: 0.55 }, { g: made[0], h: 1.7, r: 0.75 }, { g: made[0], h: 2.2, r: 0.45 },
          { g: lounging, h: 1.35, r: 0.9 }, { g: lounging, h: 1.75, r: 1.3 }, { g: made[0], h: 1.5, r: 0.85 },
          { g: lounging, h: 1.55, r: 1.1 },
        ];
        var looks = [[0, 0], [3, 0], [4, 0], [1, 1], [3, 1], [4, 1], [2, 1]];
        var V2 = S.mouse.gl.constructor;
        homes.forEach(function (hm, i) {
          var u = { tDiffuse: { value: tex }, uOffset: { value: new V2(looks[i][0], looks[i][1]) }, uPhase: { value: Math.random() * 6 }, uAmp: { value: 1 }, uBias: { value: 0.1 } };
          var m = new Mesh(geo, new Shader({ vertexShader: VS, fragmentShader: FS, uniforms: u, side: 2 }));
          m.frustumCulled = false;
          m.renderOrder = 4;
          var size = (0.2 + Math.random() * 0.06) * M * unit;
          m.scale.setScalar(size);
          H.container.add(m);
          flock.push({
            m: m, u: u, home: hm, size: size,
            pos: null, vel: new V3(0, 0, 0),
            seed: Math.random() * 100, speed: 0.32 + Math.random() * 0.18, flap: 11 + Math.random() * 3, scare: 0,
            amp: 1, bias: 0.1, state: 'fly', perch: -1, until: 0,
          });
        });
      }).catch(function (e) { console.warn('[home] butterflies not added:', e); });
    })();

    // the cursor, as a ray into the room
    var ray = { on: false, o: null, d: null, at: 0 };
    window.addEventListener('pointermove', function (e) {
      var cam = H.camera;
      var d = new V3((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize();
      ray.o = cam.position.clone(); ray.d = d; ray.on = true; ray.at = performance.now();
    }, { passive: true });

    // ---- the button's top edge, as resting places ----
    var btnEl = null, btnHover = false, btnLeftAt = 0, nextVisit = performance.now() + 9000;
    var PERCH_AT = [0.22, 0.5, 0.78];
    function button() {
      if (!btnEl || !btnEl.isConnected) {
        btnEl = document.querySelector('.js-view-projects-btn a') || document.querySelector('.js-view-projects-btn');
        if (btnEl && !btnEl.__mpButterflies) {
          btnEl.__mpButterflies = true;
          btnEl.addEventListener('pointerenter', function () { btnHover = true; callToButton(3); });
          btnEl.addEventListener('pointerleave', function () { btnHover = false; btnLeftAt = performance.now(); });
        }
      }
      return btnEl;
    }
    function buttonShown() {
      var el = button();
      if (!el || !/^\/(step-inside|homev4)\//.test(location.pathname) || document.documentElement.classList.contains('mp-welcome')) return null;
      var r = el.getBoundingClientRect();
      if (r.width < 20 || r.bottom < 0 || r.top > window.innerHeight) return null;
      var host = document.querySelector('.js-view-projects-btn');
      if (host && parseFloat(getComputedStyle(host).opacity || '1') < 0.5) return null;
      return r;
    }
    function perchPoint(i, out) {
      var r = buttonShown();
      if (!r) return null;
      var cam = H.camera, b = H.viewProjectsBtn3D;
      var depth = b ? cam.position.distanceTo(new V3(b.position.x / 1000, b.position.y / 1000, b.position.z / 1000)) : 0.12;
      var sx = r.left + r.width * PERCH_AT[i], sy = r.top + 1;
      var d = new V3((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize();
      out.copy(cam.position).addScaledVector(d, depth * 0.985);
      return out;
    }
    function freePerch() {
      var used = flock.map(function (b) { return b.perch; });
      var order = [1, 0, 2];
      for (var k = 0; k < order.length; k++) if (used.indexOf(order[k]) < 0) return order[k];
      return -1;
    }
    function callToButton(n) {
      if (!buttonShown()) return;
      var cam = H.camera.position;
      // the nearest free fliers come
      var fliers = flock.filter(function (b) { return b.pos && b.state === 'fly'; })
        .sort(function (a, c) { return a.pos.distanceTo(cam) - c.pos.distanceTo(cam); });
      for (var i = 0; i < fliers.length && n > 0; i++) {
        var p = freePerch();
        if (p < 0) break;
        fliers[i].state = 'land'; fliers[i].perch = p; fliers[i].until = 0; n--;
      }
    }
    function leave(b) {
      b.state = 'fly'; b.perch = -1;
      b.vel.set((Math.random() - 0.5) * 0.4 * M, 0.9 * M, (Math.random() - 0.5) * 0.4 * M);
    }

    var tmp = new V3(), tgt = new V3(), want = new V3(), pp = new V3(), camRight = new V3();
    function flyFlock(dt, t) {
      if (!flock.length) return;
      var now = performance.now();
      var hoverAge = (now - ray.at) / 1000;
      var shown = buttonShown();
      // now and then, one comes to rest on the button by itself
      if (shown && now > nextVisit) {
        nextVisit = now + 16000 + Math.random() * 10000;
        if (!flock.some(function (b) { return b.state !== 'fly'; })) {
          var any = flock[Math.floor(Math.random() * flock.length)];
          if (any.pos) { any.state = 'land'; any.perch = 1; any.until = now + 6000 + Math.random() * 3000; }
        }
      }
      camRight.set(1, 0, 0).applyQuaternion(H.camera.quaternion).setY(0).normalize();
      for (var i = 0; i < flock.length; i++) {
        var b = flock[i], hm = b.home, g = hm.g;
        var s = g.scale.x / M;
        // ---- where it wants to be ----
        var k = t * b.speed + b.seed;
        tgt.set(
          g.position.x + Math.sin(k) * hm.r * M * s,
          g.position.y + (hm.h + Math.sin(k * 0.83 + 1.3) * 0.22) * M * s,
          g.position.z + Math.sin(k * 0.61) * hm.r * 0.7 * M * s
        );
        if (!b.pos) b.pos = tgt.clone();
        var landing = b.state === 'land' || b.state === 'perch';
        if (landing) {
          if (!shown || !perchPoint(b.perch, pp)) { leave(b); landing = false; }
          else {
            pp.y += b.size * 0.16; // its body just above the edge
            tgt.copy(pp);
            // stay while hovered, a little after, or until its own visit is over
            var stayUntil = b.until || (btnHover ? Infinity : btnLeftAt + 2500 + i * 400);
            if (!btnHover && now > stayUntil) { leave(b); landing = false; }
          }
        }
        // the cursor: near it they come to look; very near, they scatter (not when resting)
        if (!landing && ray.on && hoverAge < 2.5) {
          tmp.copy(b.pos).sub(ray.o);
          var along = tmp.dot(ray.d);
          var closest = ray.o.clone().addScaledVector(ray.d, along);
          var off = b.pos.clone().sub(closest), dist = off.length() / M;
          if (dist < 0.45) { b.scare = 1; off.normalize(); b.vel.addScaledVector(off, 1.4 * M * dt * 8); b.vel.y += 0.6 * M * dt * 8; }
          else if (dist < 2.2) tgt.lerp(closest, 0.3 * (1 - dist / 2.2));
        }
        b.scare = Math.max(0, b.scare - dt * 0.5);

        // ---- steering: a smooth, eased approach (units per second) ----
        want.copy(tgt).sub(b.pos);
        var dLen = want.length();
        var maxV = (landing ? 1.1 : 0.8 + b.scare * 1.2) * M;
        var arrive = landing ? Math.min(1, dLen / (0.35 * M)) : 1; // slows right down to land
        want.multiplyScalar(dLen > 1e-9 ? Math.min(maxV, dLen * 1.8) * arrive / dLen : 0);
        b.vel.lerp(want, Math.min(1, dt * (landing ? 3.2 : 1.8)));
        b.pos.addScaledVector(b.vel, dt);
        if (landing && dLen < 0.03 * M) b.state = 'perch';

        // ---- wings ----
        var resting = b.state === 'perch';
        var gliding = !resting && b.scare < 0.1 && Math.sin(t * 0.6 + b.seed) > 0.72;
        var ampT = resting ? 0.42 : gliding ? 0.18 : 1, biasT = resting ? 0.62 : gliding ? 0.22 : 0.08;
        b.amp += (ampT - b.amp) * Math.min(1, dt * 3);
        b.bias += (biasT - b.bias) * Math.min(1, dt * 3);
        var rate = resting ? 1.7 : b.flap * (1 + b.scare * 0.8) * (gliding ? 0.45 : 1);
        b.u.uPhase.value += dt * rate;
        b.u.uAmp.value = b.amp;
        b.u.uBias.value = b.bias;

        // ---- body: placed with a little bob on each wingbeat, turned smoothly ----
        b.m.position.copy(b.pos);
        if (!resting) b.m.position.y += Math.sin(b.u.uPhase.value) * 0.012 * M * b.amp;
        dummy.position.copy(b.pos);
        if (resting) {
          // resting along the edge, wings up, facing the room
          tmp.copy(b.pos).addScaledVector(camRight, i % 2 ? 1 : -1);
          dummy.lookAt(tmp);
          dummy.rotateY(Math.PI / 2);
          dummy.rotateZ(0.18);
        } else {
          var sp = b.vel.length();
          if (sp > 1e-6) {
            tmp.copy(b.pos).addScaledVector(b.vel, 1 / sp);
            tmp.y = b.pos.y + (b.vel.y / sp) * 0.35; // only a gentle pitch
            dummy.lookAt(tmp);
            dummy.rotateY(Math.PI / 2);
            dummy.rotateX(Math.sin(t * 1.1 + b.seed) * 0.12);
          }
        }
        b.m.quaternion.slerp(dummy.quaternion, Math.min(1, dt * (resting ? 5 : 3.5)));
      }
    }

    // a breeze
    var t0 = performance.now(), tPrev = t0;
    (function loop() {
      var t = (performance.now() - t0) / 1000;
      var now = performance.now(), dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
      flyFlock(dt, t);
      for (var i = 0; i < swaying.length; i++) {
        var s = swaying[i];
        s.g.rotation.z = Math.sin(t * s.f + s.ph) * s.a;
        s.g.rotation.x = Math.sin(t * s.f * 0.8 + s.ph * 1.7) * s.a * 0.7;
      }
      requestAnimationFrame(loop);
    })();
  }
})();

/*
 * The projects page's butterfly swarm, on the home page as well: the same flock (theme.js class Ls, exposed as
 * window.__mpFlockClass), the same 120 butterflies, GPU flocking, wing shader and the way new ones are born at the
 * cursor as it moves. It is drawn in its own scene, with the projects page's camera (z 2000, one unit to a pixel),
 * over the finished home frame. The projects page fades far butterflies into its grey fog; here they fade out to
 * transparent instead, so they sit over the room without a grey veil.
 */
(function () {
  if (window.__mpHomeFlock) return;
  window.__mpHomeFlock = true;
  var flock = null, scene = null, cam = null, S = null;

  (function wait() {
    S = window.store;
    var Ls = window.__mpFlockClass;
    var G = S && S.Gl, home = S && S.HomeContact;
    var ok = Ls && G && G.renderer && G.camera && G.assets && G.assets.textures && G.assets.textures.matcap &&
      G.assets.textures.projectModelMatcap && S.RAFCollection && home && home.scene;
    if (!ok) return void setTimeout(wait, 200);
    try { flock = new Ls(); flock.mpCount = 10; /* the projects page has 120; the rooms keep only a few */ } catch (e) { return void console.warn('[home] swarm not added:', e); }
    // its own copy of the model: the loader caches the file, and the projects page flock (built in the background)
    // scales and turns that shared geometry in place, so building from it again would scale it twice
    var own = null;
    S.AssetLoader.loadGltf('/assets/models/project-menu/butterfly.glb?home-flock').then(function (g) { own = g.scene.children[0]; },
      function (e) { console.warn('[home] swarm not added:', e); });
    (function built() {
      var a = flock.assets;
      if (!(own && a.textures.diffuse && a.textures.normal)) return void setTimeout(built, 150);
      a.models.butterfly = own;
      try { build(G, home); } catch (e) { console.warn('[home] swarm not added:', e); }
    })();
  })();

  function build(G, home) {
    scene = new home.scene.constructor();
    cam = G.camera.clone();
    cam.position.set(0, 0, 2000); cam.rotation.set(0, 0, 0);
    cam.near = 100; cam.far = 4500;
    fit();
    flock.build({ fogNear: { value: 500 }, fogFar: { value: 4500 }, fogColor: { value: home.scene.background && home.scene.background.clone ? home.scene.background.clone() : null } });
    var m = flock.material;
    // the projects page: far ones melt into its grey fog; here: far ones fade out
    m.uniforms.fogNear = { value: 500 }; m.uniforms.fogFar = { value: 4500 };
    m.fragmentShader = m.fragmentShader
      .replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', '')
      .replace('gl_FragColor.a = smoothstep( 50., 100., depth );', 'gl_FragColor.a = smoothstep( 50., 100., depth ) * (1.0 - fogFactor);');
    m.needsUpdate = true;
    // the projects page lets 1 in 100 butterflies a frame be born again at the cursor; here 1 in 400, so a hover
    // brings a few, not a cloud
    try {
      var sim = flock.positionSim, plane = sim && sim.scene && sim.scene.children[0], pm = plane && plane.material;
      if (pm && pm.fragmentShader.indexOf('randomVal < 0.01') >= 0) {
        pm.fragmentShader = pm.fragmentShader.replace('randomVal < 0.01', 'randomVal < 0.0025');
        pm.needsUpdate = true;
      }
    } catch (e) { console.warn('[home] swarm births not changed:', e); }
    flock.frustumCulled = false;
    scene.add(flock);
    window.addEventListener('resize', fit);
    S.RAFCollection.add(draw, 99.5); // right after the engine's own frame (index 99)
  }

  function fit() {
    var w = (S.window && S.window.w) || window.innerWidth, h = (S.window && S.window.fullHeight) || window.innerHeight;
    cam.fov = 2 * Math.atan(h / 2 / cam.position.z) * 180 / Math.PI;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }

  function shown() {
    return /^\/(step-inside|homev4)\//.test(location.pathname) && !document.documentElement.classList.contains('mp-welcome') && !document.hidden;
  }

  function draw() {
    if (!shown()) return;
    var r = S.Gl.renderer, auto = r.autoClear;
    flock.update();
    r.setRenderTarget(null);
    r.autoClear = false;
    r.clearDepth();
    r.render(scene, cam);
    r.autoClear = auto;
  }
})();

/*
 * World page, an opened picture: round left and right arrow buttons in place of the two pointing hands the engine
 * used to draw (hidden in theme.js, see scripts/patch-engine.mjs). No words, just the arrows. They show while a picture
 * is open, step aside while the pictures are being dragged, and call the engine's own switchItem. While the pointer is
 * on one, no hand shows (the browser's pointer is hidden there, as everywhere on the World page).
 */
(function () {
  if (window.__mpWorldNav) return;
  window.__mpWorldNav = true;
  var css = document.createElement('style');
  css.textContent =
    '.mpwn{position:fixed;top:50%;z-index:60;transform:translateY(-50%);display:grid;place-items:center;width:52px;height:52px;padding:0;' +
    'border-radius:50%;border:1px solid rgba(255,255,255,.55);background:rgba(20,18,16,.28);color:#fff;cursor:none;' +
    '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);' +
    'opacity:0;visibility:hidden;transition:opacity .4s ease,visibility 0s .4s,background .35s ease,color .35s ease,border-color .35s ease,transform .45s cubic-bezier(.22,1,.36,1)}' +
    '.mpwn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}' +
    '.mpwn:hover,.mpwn:focus-visible{background:#fff;color:#212121;border-color:#fff;transform:translateY(-50%) scale(1.06)}' +
    '.mpwn--prev{left:clamp(16px,3vw,48px)}.mpwn--next{right:clamp(16px,3vw,48px)}' +
    'html.mpwn-on .mpwn{opacity:1;visibility:visible;transition-delay:.2s,0s,0s,0s,0s,0s}' +
    '@media (max-width:767px){.mpwn{top:auto;bottom:96px;transform:none}.mpwn:hover{transform:scale(1.06)}.mpwn--prev{left:16px}.mpwn--next{right:16px}}';
  document.head.appendChild(css);
  var make = function (dir, path) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mpwn mpwn--' + dir;
    b.setAttribute('data-audio-enter', 'audio.hover');   // the site's own hover sound (theme.js plays it)
    b.setAttribute('aria-label', dir === 'prev' ? 'Previous picture' : 'Next picture');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
    // the engine listens for clicks on the whole page (a click away from the picture closes it): keep these to the button
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function (t) {
      b.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var w = window.__mpWorld;
      if (w && w.itemOpen && w.allowSwitch !== false) w.switchItem(dir === 'next' ? true : undefined);
    });
    return b;
  };
  var prev = make('prev', 'M15 5l-7 7 7 7');
  var next = make('next', 'M9 5l7 7-7 7');
  var mounted = false, dragAt = 0;
  function tick() {
    var w = window.__mpWorld;
    var open = !!(w && w.itemOpen && location.pathname.indexOf("/world") === 0);
    if (open && w.dragging) dragAt = performance.now();
    var on = open && performance.now() - dragAt > 500;   // out of the way while dragging, back a moment after
    if (open && !mounted && document.body) { document.body.appendChild(prev); document.body.appendChild(next); mounted = true; }
    document.documentElement.classList.toggle('mpwn-on', on);
  }
  // a drag anywhere on the page (pressed and moved) also counts: the arrows step aside until a moment after it ends
  var press = null;
  window.addEventListener('pointerdown', function (e) { press = { x: e.clientX, y: e.clientY, moved: false }; }, { passive: true });
  window.addEventListener('pointermove', function (e) { if (press && !press.moved && Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) > 6) press.moved = true; if (press && press.moved) dragAt = performance.now(); }, { passive: true });
  window.addEventListener('pointerup', function () { if (press && press.moved) dragAt = performance.now(); press = null; }, { passive: true });
  setInterval(tick, 120);
  // the arrow keys too, while a picture is open
  window.addEventListener('keydown', function (e) {
    var w = window.__mpWorld;
    if (!w || !w.itemOpen || !location.pathname.indexOf("/world") === 0) return;
    if (e.key === 'ArrowLeft') w.switchItem();
    else if (e.key === 'ArrowRight') w.switchItem(true);
  });
})();
