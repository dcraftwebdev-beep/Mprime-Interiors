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

  (function wait() {
    var S = window.store, H = S && S.HomeContact;
    var ok = H && H.water && H.water.material && H.water.material.uniforms && H.land && H.land.material && H.container && H.ball;
    if (!ok) return void setTimeout(wait, 150);
    try { tiles(H); } catch (e) { console.warn('[home] floor not changed:', e); }
    try { refitHeadline(S, H); } catch (e) { console.warn('[home] headline not refitted:', e); }
    try { pots(S, H); } catch (e) { console.warn('[home] pots not added:', e); }
  })();

  // ------------------------------------------------------------------ the headline
  // The engine measures and draws its 3D headline as soon as the last line ("interiors") is ready. The italic line
  // (Cormorant Garamond) is a larger font file and can arrive later, so it would be missing and cut off. Once every
  // line has its font, measure and draw again, exactly as the engine does.
  function refitHeadline(S, H) {
    var lines = [H.introText, H.line1, H.line2];
    var tries = 0;
    (function check() {
      var ready = lines.every(function (l) { return l && l.textRenderInfo && !l._needsSync; }) && H.homeText.bbox;
      if (!ready) { if (++tries < 150) setTimeout(check, 100); return; }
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

      // only where the room is seen (Contact and the room's own page, /step-inside/): elsewhere no picture is fetched
      if (location.pathname.indexOf('/contact') === 0 || location.pathname.indexOf('/step-inside/') === 0) {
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
        if (ART.pinned || location.pathname.indexOf('/step-inside/') !== 0 || document.hidden || overArt || (panel && panel.classList.contains('on'))) return;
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
      if (location.pathname.indexOf('/step-inside/') !== 0 || document.documentElement.classList.contains('mp-welcome') || (panel && panel.classList.contains('on'))) return false;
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
      if (!el || location.pathname.indexOf('/step-inside/') !== 0 || document.documentElement.classList.contains('mp-welcome')) return null;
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
    try { flock = new Ls(); flock.mpCount = 36; /* the projects page has 120; home stays light */ } catch (e) { return void console.warn('[home] swarm not added:', e); }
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
    return location.pathname.indexOf('/step-inside/') === 0 && !document.documentElement.classList.contains('mp-welcome') && !document.hidden;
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
