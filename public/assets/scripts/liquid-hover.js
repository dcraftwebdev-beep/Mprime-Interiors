/*
 * Cloth hover on pictures, everywhere: the picture under the cursor behaves like a hanging sheet of fabric. Ripples
 * spread from the cursor as it moves, soft folds trail behind it in the direction it travels, the folds catch the
 * light, and the sheet settles flat when the cursor rests or leaves. (The file keeps its old name: pages and
 * curtain.js load it as liquid-hover.js, and pictures still opt in with data-liquid.)
 *
 * Two ways in, one look:
 *   - Pages drawn by the 3D site (M Prime World, the project pages): its picture shaders are given the same liquid
 *     step, a few lines added where they read the picture. The picture under the cursor is the one the World is
 *     pointing at, or the one whose place on the page is under the cursor.
 *   - Pages built with plain pictures (Our Clients: the opening picture, the spinning ribbon and the grid cards): the
 *     picture under the cursor is drawn with the liquid shader and laid over it, then fades out when the cursor leaves.
 * Loaded on every page by curtain.js.
 */
(function () {
  if (window.__mpLiquid) return;
  window.__mpLiquid = true;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var mouse = { x: -1, y: -1, in: false, vx: 0, vy: 0, t: 0, move: 0 };
  addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var now = performance.now(), dt = Math.max(8, now - mouse.t) / 1000;
    if (mouse.in && mouse.t) {
      // the cursor's speed in px/s, capped, smoothed a little
      var vx = (e.clientX - mouse.x) / dt, vy = (e.clientY - mouse.y) / dt, sp = Math.hypot(vx, vy), k = sp > 2600 ? 2600 / sp : 1;
      mouse.vx += (vx * k - mouse.vx) * 0.4; mouse.vy += (vy * k - mouse.vy) * 0.4;
    }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = now; mouse.in = true;
  }, { passive: true });
  // how much the cursor is moving, 0 to 1: rises at once, eases away over about a second once the cursor rests
  var lastNow = performance.now();
  function motion(now) {
    var dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
    var f = Math.exp(-dt * 6); mouse.vx *= f; mouse.vy *= f;
    var want = Math.min(1, Math.hypot(mouse.vx, mouse.vy) / 1100);
    mouse.move += (want - mouse.move) * (want > mouse.move ? 0.35 : Math.min(1, dt * 2.2));
  }
  // the cursor's travel in a picture's own coordinates (y up), scaled so a brisk move reads about 1
  function velIn(w, h) { return { x: mouse.vx / Math.max(1, w) * 0.25, y: -mouse.vy / Math.max(1, h) * 0.25 }; }
  document.addEventListener('mouseleave', function () { mouse.in = false; });
  var t0 = performance.now();

  // the cloth step: the picture hangs like a sheet of fabric. Moving the cursor over it sends ripples out from the
  // cursor and drags soft folds along behind it, freer towards the edges than in the middle; the folds catch a light
  // from the upper right, and when the cursor rests or leaves the sheet settles flat again (a flat sheet is the
  // picture exactly).
  var GLSL =
    'uniform float u_lqHover; uniform vec2 u_lqMouse; uniform float u_lqTime; uniform float u_lqAspect; uniform float u_lqScale;\n' +
    'uniform vec2 u_lqVel; uniform float u_lqMove;\n' +
    'float lqH(vec2 p) {\n' +
    '  vec2 q = (p - u_lqMouse) * vec2(u_lqAspect, 1.0) / max(u_lqScale, 0.3);\n' +
    '  float d = length(q);\n' +
    '  vec2 e2 = abs(p - 0.5) * 2.0;\n' +
    '  float edge = min(1.0, 0.78 * pow(e2.x, 1.4) + 0.32 * e2.y * e2.y);\n' +
    '  float s = length(u_lqVel);\n' +
    '  vec2 dir = s > 0.001 ? u_lqVel / s : vec2(1.0, 0.0);\n' +
    '  float ring = sin(d * 13.0 - u_lqTime * 8.0) * exp(-d * d * 5.0) * (0.3 + u_lqMove);\n' +
    '  float drag = sin(dot(q, dir) * 7.0 - u_lqTime * 5.5 + p.y * 2.2) * u_lqMove * (0.4 + edge) * exp(-d * 1.4);\n' +
    '  float drift = sin(p.x * 5.2 + p.y * 2.2 - u_lqTime * 2.2) * 0.3 * (0.15 + edge);\n' +
    '  return (ring + drag + drift) * u_lqHover;\n' +
    '}\n' +
    'vec4 lqTex(sampler2D t, vec2 uv) {\n' +
    '  if (u_lqHover < 0.001) return texture2D(t, uv);\n' +
    '  float e = 0.004;\n' +
    '  vec2 g = vec2(lqH(vUv + vec2(e, 0.0)) - lqH(vUv - vec2(e, 0.0)), lqH(vUv + vec2(0.0, e)) - lqH(vUv - vec2(0.0, e))) / (2.0 * e);\n' +
    '  vec4 c = texture2D(t, uv - g * 0.0009 * u_lqScale);\n' +
    '  vec3 n = normalize(vec3(-g * 0.045, 1.0));\n' +
    '  vec3 l = normalize(vec3(0.35, 0.55, 1.0));\n' +
    '  float fs = clamp(0.3 + 0.7 * dot(n, l) / l.z, 0.62, 1.14);\n' +
    '  c.rgb *= fs;\n' +
    '  return c;\n' +
    '}\n';

  // the old floor's pictures were about 260 px wide: on bigger pictures the same movement is scaled down to match
  function size(w) { return Math.max(0.3, Math.min(1, 340 / Math.max(1, w))); }

  // ---------------- the 3D site ----------------
  var patched = [];
  window.__mpLiquidState = { patched: patched, mouse: mouse };
  function patch(mesh) {
    var m = mesh.material;
    if (!m || Array.isArray(m) || !m.uniforms || m.__lq) return;
    var fs = m.fragmentShader || '';
    var name = m.uniforms.u_texture ? 'u_texture' : m.uniforms.uTexture ? 'uTexture' : null;
    if (!name || !/varying\s+vec2\s+vUv\s*;/.test(fs)) return;
    var at = fs.search(/void\s+main\s*\(/);
    if (at < 0) return;
    var head = fs.slice(0, at), main = fs.slice(at);
    var re = new RegExp('texture2D\\(\\s*' + name + '\\s*,', 'g');
    if (!re.test(main)) return;
    main = main.replace(new RegExp('texture2D\\(\\s*' + name + '\\s*,', 'g'), 'lqTex(' + name + ',');
    m.fragmentShader = head + GLSL + main;
    m.uniforms.u_lqHover = { value: 0 };
    m.uniforms.u_lqMouse = { value: { x: 0.5, y: 0.5 } }; // three.js takes any {x, y} for a vec2
    m.uniforms.u_lqTime = { value: 0 };
    m.uniforms.u_lqAspect = { value: 1 };
    m.uniforms.u_lqScale = { value: 1 };
    m.uniforms.u_lqVel = { value: { x: 0, y: 0 } };
    m.uniforms.u_lqMove = { value: 0 };
    m.__lq = true;
    m.needsUpdate = true;
    patched.push({ mesh: mesh, mat: m, h: 0 });
  }
  function scenes() {
    var out = [], G = window.store && window.store.Gl;
    if (G && G.composer && G.composer.passes) G.composer.passes.forEach(function (p) { if (p.scene && p.scene.traverse && out.indexOf(p.scene) < 0) out.push(p.scene); });
    var w = window.__mpWorld;
    if (w && w.scene && out.indexOf(w.scene) < 0) out.push(w.scene);
    if (w && w.detailsScene && out.indexOf(w.detailsScene) < 0) out.push(w.detailsScene);
    return out;
  }
  function scan() {
    scenes().forEach(function (s) { s.traverse(function (o) { if (o.isMesh) patch(o); }); });
    for (var i = patched.length - 1; i >= 0; i--) if (!patched[i].mesh.parent) patched.splice(i, 1); // gone with its page
  }
  function domOf(o) { for (var k = 0; o && k < 4; k++, o = o.parent) if (o.domEl) return o.domEl; return null; }
  function engineFrame(time) {
    if (!patched.length) return;
    var target = null, uv = null, aspect = 1, scale = 1, vel = { x: 0, y: 0 };
    var w = window.__mpWorld, onWorld = location.pathname.indexOf('/world') === 0;
    if (mouse.in && onWorld && w && w.intersects && w.intersects.length && !w.dragging) {
      var hit = w.intersects[0];
      if (hit.object && hit.object.material && hit.object.material.__lq && hit.uv) { target = hit.object.material; uv = hit.uv; var sc = hit.object.scale; aspect = sc && sc.y ? Math.abs(sc.x / sc.y) : 1; vel = velIn(innerWidth * 0.3, innerWidth * 0.3 / aspect); }
    }
    if (!target && mouse.in) {
      for (var i = 0; i < patched.length; i++) {
        var d = domOf(patched[i].mesh); if (!d) continue;
        var r = d.getBoundingClientRect();
        if (r.width < 20 || mouse.x < r.left || mouse.x > r.right || mouse.y < r.top || mouse.y > r.bottom) continue;
        target = patched[i].mat; uv = { x: (mouse.x - r.left) / r.width, y: 1 - (mouse.y - r.top) / r.height }; aspect = r.width / r.height; scale = size(r.width); vel = velIn(r.width, r.height);
        break;
      }
    }
    for (var j = 0; j < patched.length; j++) {
      var p = patched[j], on = p.mat === target ? 1 : 0;
      p.h += (on - p.h) * 0.08;
      if (p.h < 0.002 && !on) { if (p.mat.uniforms.u_lqHover.value !== 0) p.mat.uniforms.u_lqHover.value = 0; continue; }
      p.mat.uniforms.u_lqHover.value = p.h;
      p.mat.uniforms.u_lqTime.value = time;
      if (on && uv) {
        var mv = p.mat.uniforms.u_lqMouse;
        // ease the point so the rings glide, like the old floor
        mv.value.x += (uv.x - mv.value.x) * 0.2; mv.value.y += (uv.y - mv.value.y) * 0.2;
        p.mat.uniforms.u_lqAspect.value = aspect;
        p.mat.uniforms.u_lqScale.value = scale;
        var pv = p.mat.uniforms.u_lqVel.value; pv.x += (vel.x - pv.x) * 0.25; pv.y += (vel.y - pv.y) * 0.25;
      }
      p.mat.uniforms.u_lqMove.value = on ? mouse.move : p.mat.uniforms.u_lqMove.value * 0.94;
    }
  }

  // ---------------- plain pictures ----------------
  // Pictures are found by where the cursor is, not by hover events, because some sit on layers that ignore the mouse
  // (the Clients grid). Each target is drawn whole, with the liquid shader, on one offscreen WebGL canvas and copied
  // into small canvases laid over its pieces: one for a picture, one per strip for the Clients ribbon, whose pictures
  // are cut into thin strips (background images) that spin together.
  var gl = null, glcv = null, prog = null, U = {}, targets = [], imgCache = {};
  function setupGl() {
    glcv = document.createElement('canvas');
    gl = glcv.getContext('webgl', { premultipliedAlpha: false, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return false;
    var vs = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
    var fsrc = 'precision highp float; varying vec2 vUv; uniform sampler2D u_texture; uniform vec2 u_cover; uniform vec2 u_off;\n' + GLSL +
      'void main(){ vec2 uv = vec2(vUv.x, 1.0 - vUv.y) * u_cover + u_off; gl_FragColor = vec4(lqTex(u_texture, uv).rgb, 1.0); }';
    function sh(type, src) { var x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; }
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fsrc)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['u_texture', 'u_cover', 'u_off', 'u_lqHover', 'u_lqMouse', 'u_lqTime', 'u_lqAspect', 'u_lqScale', 'u_lqVel', 'u_lqMove'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    return true;
  }
  function texFor(img) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    return t;
  }
  function loadImg(src) {
    if (imgCache[src]) return imgCache[src].complete && imgCache[src].naturalWidth ? imgCache[src] : null;
    var i = new Image(); i.src = src; imgCache[src] = i; return null;
  }
  function overlay(host) {
    var c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2;opacity:0';
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(c);
    return { host: host, c: c, ctx: c.getContext('2d') };
  }
  function bgUrl(el) { var m = /url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage || ''); return m ? m[1] : null; }
  function px(v, k) { return parseFloat(String(v || '').split(' ')[k] || 0) || 0; }
  function visible(el) { for (var e = el; e && e !== document.body; e = e.parentElement) { var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity < 0.25 || cs.display === 'none') return false; } return true; }

  // a picture cut by an inset() clip (the before half of the divider) only counts where it shows
  function unclipped(el) {
    for (var e = el, k = 0; e && k < 3; e = e.parentElement, k++) {
      var m = /inset\(([^)]+)\)/.exec(e.style.clipPath || '');
      if (!m) continue;
      var v = m[1].trim().split(/\s+/).map(parseFloat), r = e.getBoundingClientRect();
      var t = v[0] || 0, ri = v[1] != null ? v[1] : t, b = v[2] != null ? v[2] : t, l = v[3] != null ? v[3] : ri;
      if (mouse.x < r.left + r.width * l / 100 || mouse.x > r.right - r.width * ri / 100 || mouse.y < r.top + r.height * t / 100 || mouse.y > r.bottom - r.height * b / 100) return false;
    }
    return true;
  }
  // what is under the cursor: {key, kind, img, el, slices, hit}
  function find() {
    if (!mouse.in) return null;
    // the Clients grid cards (on a layer that ignores the mouse)
    var cards = document.querySelectorAll('.hrh-card-img img, img[data-liquid], [data-liquid] img');
    // the last one first: where pictures lie on top of each other (the before and after divider), the top one wins
    for (var i = cards.length - 1; i >= 0; i--) {
      var r = cards[i].getBoundingClientRect();
      if (r.width > 20 && mouse.x >= r.left && mouse.x <= r.right && mouse.y >= r.top && mouse.y <= r.bottom && unclipped(cards[i]) && visible(cards[i])) return { key: 'img:' + cards[i].src + i, kind: 'img', el: cards[i] };
    }
    var stack = document.elementsFromPoint(mouse.x, mouse.y);
    for (var k = 0; k < stack.length && k < 8; k++) {
      var e = stack[k];
      if (e.classList && e.classList.contains('mpc-panel')) return null;
      if (e.tagName === 'IMG' && e.closest('.hrh-port')) return { key: 'img:' + e.src, kind: 'img', el: e };
      if (e.classList && e.classList.contains('hrh-slice')) {
        var src = bgUrl(e); if (!src) continue;
        return { key: 'rib:' + src, kind: 'ribbon', src: src, hit: e };
      }
    }
    return null;
  }
  function begin(f) {
    var t = { key: f.key, kind: f.kind, h: 0, lm: { x: 0.5, y: 0.5 }, v: { x: 0, y: 0 }, mv: 0, views: [], tex: null };
    if (f.kind === 'img') {
      if (!f.el.complete || !f.el.naturalWidth) return null;
      t.el = f.el; t.img = f.el; t.views.push(overlay(f.el.parentElement));
    } else {
      t.src = f.src; t.img = loadImg(f.src); if (!t.img) return null;
      var all = document.querySelectorAll('.hrh-slice');
      for (var i = 0; i < all.length; i++) if (bgUrl(all[i]) === f.src) { var v = overlay(all[i]); v.slice = all[i]; t.views.push(v); }
    }
    try { t.tex = texFor(t.img); } catch (e) { return null; }
    return t;
  }
  function end(t) { t.views.forEach(function (v) { if (v.c.parentNode) v.c.parentNode.removeChild(v.c); }); if (t.tex) gl.deleteTexture(t.tex); }

  function domFrame(time) {
    var f = find();
    if (!f && !targets.length) return;
    if (!gl && (!f || !setupGl())) { if (f) gl = null; return; }
    var cur = null;
    if (f) { for (var i = 0; i < targets.length; i++) if (targets[i].key === f.key) cur = targets[i]; if (!cur) { cur = begin(f); if (cur) targets.push(cur); } }
    if (cur && f) {
      // the cursor, in the picture's own coordinates
      if (cur.kind === 'img') {
        var r = cur.el.getBoundingClientRect();
        cur.mx = (mouse.x - r.left) / r.width; cur.my = 1 - (mouse.y - r.top) / r.height; cur.vt = velIn(r.width, r.height);
      } else {
        var s = f.hit, sr = s.getBoundingClientRect(), bw = px(s.style.backgroundSize, 0), bx = px(s.style.backgroundPosition, 0);
        if (bw) { cur.mx = (-bx + (mouse.x - sr.left) / sr.width * s.offsetWidth) / bw; cur.my = 1 - (mouse.y - sr.top) / sr.height; }
      }
    }
    for (var j = targets.length - 1; j >= 0; j--) {
      var t = targets[j], on = t === cur;
      t.h += ((on ? 1 : 0) - t.h) * 0.08;
      if (!on && t.h < 0.003) { end(t); targets.splice(j, 1); continue; }
      if (on && t.mx != null) { t.lm.x += (t.mx - t.lm.x) * 0.2; t.lm.y += (t.my - t.lm.y) * 0.2; }
      if (on && t.vt) { t.v.x += (t.vt.x - t.v.x) * 0.25; t.v.y += (t.vt.y - t.v.y) * 0.25; }
      t.mv = on ? mouse.move : t.mv * 0.94;
      draw(t, time);
    }
  }
  function draw(t, time) {
    var dpr = Math.min(devicePixelRatio || 1, 2), W, H, cx = 1, cy = 1, aspect, wcss;
    if (t.kind === 'img') {
      var r = t.el.parentElement.getBoundingClientRect(); wcss = r.width;
      W = r.width * dpr; H = r.height * dpr; aspect = r.width / r.height;
      var ir = t.img.naturalWidth / t.img.naturalHeight;
      if (ir > aspect) cx = aspect / ir; else cy = ir / aspect;
    } else {
      var s0 = t.views[0] && t.views[0].slice; if (!s0) return;
      wcss = px(s0.style.backgroundSize, 0); var hcss = px(s0.style.backgroundSize, 1) || s0.offsetHeight;
      if (!wcss || !hcss) return;
      aspect = wcss / hcss; W = wcss * dpr; H = hcss * dpr;
    }
    var k = Math.min(1, 1400 / W); W = Math.max(1, Math.round(W * k)); H = Math.max(1, Math.round(H * k));
    if (glcv.width !== W || glcv.height !== H) { glcv.width = W; glcv.height = H; }
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform1i(U.u_texture, 0);
    gl.uniform2f(U.u_cover, cx, cy); gl.uniform2f(U.u_off, (1 - cx) / 2, (1 - cy) / 2);
    gl.uniform1f(U.u_lqHover, t.h); gl.uniform2f(U.u_lqMouse, t.lm.x, t.lm.y); gl.uniform1f(U.u_lqTime, time);
    gl.uniform1f(U.u_lqAspect, aspect); gl.uniform1f(U.u_lqScale, size(wcss));
    gl.uniform2f(U.u_lqVel, t.v.x, t.v.y); gl.uniform1f(U.u_lqMove, t.mv);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    var op = String(Math.min(1, t.h * 4)), ppx = W / wcss; // render pixels per css pixel
    t.views.forEach(function (v) {
      var cw, ch, sx = 0, sw = W;
      if (v.slice) { cw = v.slice.offsetWidth; ch = v.slice.offsetHeight; sx = -px(v.slice.style.backgroundPosition, 0) * ppx; sw = cw * ppx; }
      else { cw = v.host.clientWidth; ch = v.host.clientHeight; }
      var dw = Math.max(1, Math.round(cw * dpr)), dh = Math.max(1, Math.round(ch * dpr));
      if (v.c.width !== dw || v.c.height !== dh) { v.c.width = dw; v.c.height = dh; }
      v.ctx.clearRect(0, 0, dw, dh);
      v.ctx.drawImage(glcv, sx, 0, sw, H, 0, 0, dw, dh);
      v.c.style.opacity = op;
    });
  }

  var lastScan = 0;
  (function loop(now) {
    var time = (now - t0) / 1000;
    motion(now);
    if (now - lastScan > 1000) { lastScan = now; try { scan(); } catch (e) {} }
    try { engineFrame(time); } catch (e) {}
    try { domFrame(time); } catch (e) {}
    requestAnimationFrame(loop);
  })(performance.now());
})();
