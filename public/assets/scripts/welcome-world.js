/*
 * The M Prime Welcome intro (three.js, loaded by welcome-gate.js as a module).
 *
 * A night courtyard built in Blender (blender/build_courtyard.py): a dark square pool, a heavy canopy floating over
 * it, concrete walls and columns, warm uplights, terraces and an olive tree. The flow:
 *   1. the waiting room: only a dark perforated floor in mist, wandering pools of light, current running along the
 *      floor seams, fine rain and dust under a slow night sky (the architecture is not there yet)
 *   2. enter(): light shafts open overhead; the courtyard draws itself in white wire lines that grow from their corners
 *      with bright heads, sparks where they land; the tree and planting appear as dots; a cold glow sweeps out from the
 *      canopy and leaves the real materials behind; then points rain from the canopy's grid and gather into the form
 *   3. the form: tens of thousands of points, turning slowly, breathing at the edges, pushed aside by the cursor;
 *      step(+1 / -1) breaks it apart and re-forms it as the next shape (arch, column, vessel, stones)
 *
 * createWorld(container) -> { loaded, ready, start, stop, resume, enter(), finish(), step(dir), index, count,
 *                             anchor() (screen point at the form's right edge), progress (unused, kept for the API) }
 */
import * as THREE from '/assets/vendor/three/three.module.js';
import { GLTFLoader } from '/assets/vendor/three/GLTFLoader.js';
import { DRACOLoader } from '/assets/vendor/three/DRACOLoader.js';
import { EffectComposer } from '/assets/vendor/three/EffectComposer.js';
import { RenderPass } from '/assets/vendor/three/RenderPass.js';
import { UnrealBloomPass } from '/assets/vendor/three/UnrealBloomPass.js';
import { OutputPass } from '/assets/vendor/three/OutputPass.js';
import { GTAOPass } from '/assets/vendor/three/GTAOPass.js';
import { ShaderPass } from '/assets/vendor/three/ShaderPass.js';
import { Reflector } from '/assets/vendor/three/Reflector.js';

const SCENE_URL = '/assets/welcome/courtyard.glb';
const B = (x, y, z) => new THREE.Vector3(x, z, -y); // Blender (Z up) to three.js (Y up)
const FORM_C = B(0, 0, 4.9); // the form floats here, between the pool and the canopy
const CANOPY_Y = 9.0;

// small GLSL helpers shared by every shader
const NOISE = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * vn(p); p *= 2.03; a *= .5; } return s; }
`;

export function createWorld(container) {
  const mobile = window.innerWidth < 768 || matchMedia('(pointer: coarse)').matches;
  const api = { progress: 0, loaded: 0, ready: null, start, stop, resume, enter, finish, step, anchor, index: 0, count: 4 };

  // ---------------------------------------------------------------- renderer and post
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.3 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.className = 'mpw__canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070a12, 0.024);
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 400);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // the occlusion sees only the architecture (layer 1), through a camera that follows the real one
  const aoCam = camera.clone(); aoCam.layers.set(1);
  let gtao = null;
  if (!mobile) {
    gtao = new GTAOPass(scene, aoCam, window.innerWidth, window.innerHeight);
    gtao.output = GTAOPass.OUTPUT.Default;
    gtao.blendIntensity = 0;
    gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 2, scale: 1.25, samples: 12 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, radiusExponent: 1, rings: 2, samples: 12 });
    gtao.enabled = false;
    composer.addPass(gtao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.45, 0.5, 0.86);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // film: fine grain, a soft vignette and a whisper of colour fringing at the edges
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2() }, tTrail: { value: null }, uFluid: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tTrail; uniform float uFluid; uniform float uTime; uniform vec2 uRes; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
      void main(){
        vec4 tr = texture2D(tTrail, vUv); tr.xy = (tr.xy * 2. - 1.) * uFluid; tr.z *= uFluid;
        // liquid: the picture is bent along the cursor's wake, with a little colour split where it bends most
        vec2 bend = tr.xy * .1 * tr.z;
        vec2 uv = vUv - bend;
        vec2 q = uv - .5; float r2 = dot(q, q);
        vec2 off = q * r2 * .006 + bend * .12;
        vec3 c = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b);
        vec2 px = 1. / uRes; float rad = .9 + 10. * r2; vec3 bl = vec3(0.);
        for (int i = 0; i < 8; i++){ float a = float(i) * .785 + .39; bl += texture2D(tDiffuse, uv + vec2(cos(a), sin(a)) * px * rad).rgb; }
        c = mix(c, bl / 8., .55 * (1. - tr.z));
        // smoke: a thin, slow-curling haze in the wake
        float sm = n2(vUv * vec2(9., 6.) + vec2(uTime * .05, -uTime * .11) + tr.xy * 3.) * n2(vUv * 22. - uTime * .08);
        c += vec3(.66, .7, .78) * smoothstep(.03, .8, tr.z) * (.2 + 1.1 * sm) * .32;
        c *= 1. - r2 * 1.15;
        c += (h(vUv * uRes + fract(uTime) * 91.) - .5) * .05;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  composer.addPass(film);
  const trail = (() => {
    const W = 192, H = 120, opt = { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    const rt = [new THREE.WebGLRenderTarget(W, H, opt), new THREE.WebGLRenderTarget(W, H, opt)];
    const m = new THREE.ShaderMaterial({
      uniforms: { tPrev: { value: null }, uM: { value: new THREE.Vector2(-1, -1) }, uV: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uT: { value: 0 }, uDt: { value: 0.016 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tPrev; uniform vec2 uM; uniform vec2 uV; uniform float uAsp; uniform float uT; uniform float uDt; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
        void main(){
          // drift up a little and curl, like smoke in still air
          vec2 curl = vec2(n2(vUv * 7. + uT * .3) - .5, n2(vUv * 7. - uT * .3 + 4.) - .5);
          vec4 p = texture2D(tPrev, vUv - (vec2(0., .0025) + curl * .004) * uDt * 60.); p.xy = p.xy * 2. - 1.;
          p *= pow(.972, uDt * 60.);
          vec2 d = (vUv - uM) * vec2(uAsp, 1.);
          float sp = exp(-dot(d, d) / .0045);
          float v = min(length(uV) * 22., 1.);
          p.xy += uV * 14. * sp;
          p.z += sp * v * .9;
          p.xy = clamp(p.xy, -1., 1.); p.z = clamp(p.z, 0., 1.);
          gl_FragColor = vec4(p.xy * .5 + .5, p.z, 1.);
        }`,
    });
    // start both buffers at rest (no movement = 0.5)
    const keep = renderer.getClearColor(new THREE.Color()), keepA = renderer.getClearAlpha();
    renderer.setClearColor(new THREE.Color(0.5, 0.5, 0), 1);
    rt.forEach((r) => { renderer.setRenderTarget(r); renderer.clear(); });
    renderer.setRenderTarget(null); renderer.setClearColor(keep, keepA);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false;
    const sc = new THREE.Scene(); sc.add(quad);
    const cam = new THREE.Camera();
    let i = 0, last = null;
    return {
      step(dt, t) {
        const P = api.pointer;
        const cur = P ? new THREE.Vector2(P.x, 1 - P.y) : null;
        m.uniforms.uV.value.set(0, 0);
        if (cur) { if (last) m.uniforms.uV.value.subVectors(cur, last); m.uniforms.uM.value.copy(cur); last = cur; }
        m.uniforms.uAsp.value = camera.aspect; m.uniforms.uT.value = t; m.uniforms.uDt.value = Math.min(dt, 0.05);
        m.uniforms.tPrev.value = rt[i].texture;
        renderer.setRenderTarget(rt[1 - i]); renderer.render(sc, cam); renderer.setRenderTarget(null);
        i = 1 - i;
        film.uniforms.tTrail.value = rt[i].texture;
      },
      // for checks: the trail under a point of the screen (0..1)
      read(x, y) { const b = new Uint8Array(4); renderer.readRenderTargetPixels(rt[i], Math.floor(x * W), Math.floor((1 - y) * H), 1, 1, b); return Array.from(b); },
    };
  })();

  // ---------------------------------------------------------------- shared timeline uniforms
  const U = {
    uTime: { value: 0 },
    uSweep: { value: 0 },      // 0..1: the cold glow front moving out from the canopy, leaving real materials
    uWire: { value: 0 },       // seconds into the wire drawing
    uWireAlpha: { value: 0 },
    uShaft: { value: 0.32 },
    uSky: { value: 0.35 },
    uPools: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
    uPoolK: { value: 1 },
    uLift: { value: 0 },       // the sky brightening while the wire draws in
    uCurtain: { value: 0 },    // the blue curtain of light pouring from the canopy into the pool
    uWet: { value: 0 },        // the perforated floor becoming dark wet stone
    uWash: { value: 0 },       // the warm light rising up the columns
  };
  const SWEEP_C = B(0, 0, 9.5);

  // inject the reveal (and per material extras) into a standard material
  function reveal(m, extra = {}) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vW; uniform float uTime; uniform float uSweep; uniform float uPoolK; uniform float uWet; uniform vec4 uPools[3];
          ${NOISE}
          ${extra.head || ''}`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float rcol = floor(vW.x * 2.6 + vW.z * 2.6);
          float rrag = (vn(vec3(vW.x * .8, 1.7, vW.z * .8)) - .5) * 2.6 + (h21(vec2(rcol, 2.)) - .5) * .9;
          float rfront = 22. - uSweep * ${extra.early ? "1.5" : "1."} * 40. + length(vW.xz) * .6 + rrag * ${extra.early ? "0.4" : "1."};
          float rab = ${extra.always ? "1." : "vW.y - rfront"};
          float rdrip = 0.;
          if (rab < 0.) {
            float rlen = (.6 + 3.4 * pow(h21(vec2(rcol, 9.)), 1.6)) * ${extra.early ? "0.35" : "1."};
            rdrip = 1. + rab / rlen;
            if (rdrip <= 0.) discard;
          }
          float rglow = rab >= 0. ? (1. - smoothstep(0., .45, rab)) * .55 : 0.;`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${extra.color || ''}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${extra.rough || ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${extra.emit || ''}`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          float rst = .45 + .55 * step(.42, h21(vec2(floor(vW.x * 15. + vW.z * 15.), 4.)));
          float rfl = .8 + .2 * vn(vec3(vW.x * 3., vW.y * .6 - uTime * 1.8, vW.z * 3.));
          vec3 rblue = vec3(.2, .42, 1.05);
          if (rdrip > 0.) gl_FragColor.rgb = rblue * pow(rdrip, 1.4) * rst * rfl * 1.3;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, rblue * 1.6 * rfl, rglow);`);
    };
    m.customProgramCacheKey = () => 'mp-' + (extra.key || 'base');
    return m;
  }

  const WASH_GLSL = `uniform float uWash;
      float wash(vec3 w, float t){
        vec4 L[4];
        L[0] = vec4(-8.0, -7.6 + .66, 0., 1.); L[1] = vec4(8.0, -7.6 + .66, 0., 1.);
        L[2] = vec4(-8.6, 3.8 - .66, 0., 1.); L[3] = vec4(8.6, 3.8 - .66, 0., 1.);
        float s = 0.;
        for (int i = 0; i < 4; i++){
          vec2 d = w.xz - L[i].xy;
          float r = length(d * vec2(1., 1.6));
          float rise = 1.5 * exp(-max(w.y, 0.) / 1.45) * (1. - smoothstep(.2, 1.9, r));
          float fl = .6 + .4 * vn(vec3(w.x * 2.4 + float(i) * 7., w.y * 2.2 - t * 2.6, w.z * 2.4)) * (.75 + .25 * sin(t * 9. + float(i) * 2.1) * sin(t * 5.3 + float(i)));
          float lick = .8 + .4 * vn(vec3(w.x * 6. + float(i), w.y * .9 - t * .9, w.z * 6.));
          s += rise * fl * lick;
        }
        return s;
      }`;
  // board formed concrete: horizontal board lines, slow stains, a little grain
  const CONCRETE_X = {
    key: 'concrete',
    head: WASH_GLSL,
    color: `float along = vW.x + vW.z;
      float bw = .21;
      float plank = floor(along / bw);
      float inb = fract(along / bw);
      float ph = h21(vec2(plank, 4.2));
      float grain = fbm(vec3(along * 34. + ph * 9., vW.y * 1.1 + ph * 20., plank));
      float fine = vn(vec3(along * 140., vW.y * 6., plank));
      float seam = 1. - smoothstep(.0, .06, min(inb, 1. - inb));
      float runs = smoothstep(.45, .8, fbm(vec3(along * 3.2, vW.y * .08, 3.1)));
      float worn = smoothstep(.5, .85, fbm(vW * .45 + 7.));
      float ground = .5 + .5 * smoothstep(-.2, 3.4, vW.y);
      vec3 wood = vec3(.13, .09, .06) * (.72 + .5 * ph) * (.7 + .45 * grain) * (.9 + .2 * fine);
      wood = mix(wood, vec3(.16, .15, .14) * (.8 + .3 * grain), worn * .55);
      wood *= (1. - .5 * runs) * ground * (1. - .55 * seam);
      diffuseColor.rgb = wood * (diffuseColor.r / .205);`,
    rough: 'roughnessFactor = clamp(roughness * (.8 + .35 * fbm(vW * 2.)), .3, 1.);',
    emit: 'totalEmissiveRadiance += vec3(1., .68, .38) * wash(vW, uTime) * uWash * (diffuseColor.rgb * 4. + vec3(.014, .009, .005));',
  };
  // the perforated metal floor: large panels, tiny round holes, pools of light, and current along the seams
  const FLOOR_X = {
    key: 'floor', always: true,
    head: WASH_GLSL + `
      float streak(float id, float s, float t){
        float P = 5.5 + h21(vec2(id, 3.1)) * 4.;
        float ph = t / P + h21(vec2(id, 7.7));
        float cyc = floor(ph), u = fract(ph);
        float on = step(.6, h21(vec2(id, cyc * 1.37)));
        float dir = h21(vec2(id, cyc + .5)) > .5 ? 1. : -1.;
        float head = mix(-30., 30., u) * dir;
        float x = (head - s) * dir;
        float v = x > 0. ? exp(-x / 1.6) : exp(x / .06);
        return on * v * sin(3.14159 * clamp(u * 1.2 - .1, 0., 1.));
      }
      const mat2 FROT = mat2(.7071, -.7071, .7071, .7071);`,
    color: `vec2 fq = FROT * vW.xz;
      vec2 hg = fract(fq / .17) - .5; float hole = 1. - smoothstep(.12, .18, max(abs(hg.x), abs(hg.y)));
      vec2 sp = abs(fract(fq / 9.) - .5) * 9.; float seamD = min(4.5 - sp.x, 4.5 - sp.y);
      float seam = 1. - smoothstep(0., .03, seamD);
      float pv = fbm(vec3(floor(fq / 9.) * 3.1, 1.));
      float perf = 1. - uWet;
      float pud = smoothstep(.42, .66, fbm(vec3(vW.xz * .3, 3.)));
      vec3 plate = diffuseColor.rgb * (.32 + .22 * pv) * (1. - .5 * hole);
      // the courtyard floor: the same old dark timber as the walls, laid as long boards, darker and glossy where it is wet
      float fpl = floor(vW.z / .24), finb = fract(vW.z / .24);
      float fph = h21(vec2(fpl, 8.3));
      float fseg = floor((vW.x + fph * 2.4) / 2.4), fend = fract((vW.x + fph * 2.4) / 2.4);
      float fsh = h21(vec2(fpl, fseg));
      float fgrain = fbm(vec3(vW.x * 1.1 + fsh * 20., vW.z * 34. + fph * 9., fpl));
      float ffine = vn(vec3(vW.x * 6., vW.z * 140., fpl));
      float fseam = max(1. - smoothstep(.0, .05, min(finb, 1. - finb)), 1. - smoothstep(.0, .006, min(fend, 1. - fend)));
      float fworn = smoothstep(.5, .85, fbm(vec3(vW.xz * .4, 7.)));
      vec3 boards = vec3(.13, .09, .06) * (.7 + .55 * fsh) * (.7 + .45 * fgrain) * (.9 + .2 * ffine);
      boards = mix(boards, vec3(.16, .15, .14) * (.8 + .3 * fgrain), fworn * .45);
      boards *= 1. - .6 * fseam;
      vec3 wet = boards * (1. - .45 * pud);
      diffuseColor.rgb = mix(wet, plate, perf);`,
    rough: 'roughnessFactor = mix(mix(.62, .05, pud), mix(roughness, .9, hole), perf);',
    emit: `float pool = 0.;
      for (int i = 0; i < 3; i++){ vec4 P = uPools[i]; float d = length(vW.xz - P.xy) / P.z; pool += P.w * exp(-d * d * 2.2); }
      float near = exp(-length(vW.xz - cameraPosition.xz) * .09);
      float kz = floor(fq.y / 9. + .5), kx = floor(fq.x / 9. + .5);
      float dz = abs(fq.y - kz * 9.), dx = abs(fq.x - kx * 9.);
      float s1 = streak(kz, fq.x, uTime), s2 = streak(kx + 41., fq.y, uTime);
      float cur = s1 * (1. - smoothstep(0., .035, dz)) + s2 * (1. - smoothstep(0., .035, dx));
      float halo = s1 * (1. - smoothstep(0., .6, dz)) + s2 * (1. - smoothstep(0., .6, dx));
      totalEmissiveRadiance += perf * (
          vec3(.55, .6, .74) * hole * near * (.05 + pool * uPoolK * .32)
        + vec3(.5, .55, .68) * pool * uPoolK * .025
        + vec3(.42, .47, .6) * seam * (.045 + .08 * near)
        + vec3(.8, .88, 1.) * (cur * 2.0 + halo * .05))
        + vec3(1., .5, .2) * wash(vW, uTime) * uWash * .5;`,
  };
  // the canopy's underside: a grid of points of light that twinkle
  const GRID_X = {
    key: 'grid', early: true,
    emit: `vec2 gg = fract(vW.xz / .25) - .5; float pt = 1. - smoothstep(.04, .09, length(gg));
      float tw = .4 + .6 * sin(uTime * (1.5 + 3. * h21(floor(vW.xz / .25))) + 6.28 * h21(floor(vW.xz / .25) + 3.));
      totalEmissiveRadiance += vec3(.75, .85, 1.) * pt * (.4 + .9 * tw) * 1.6;`,
  };

  // ---------------------------------------------------------------- environment: a night sky to light metal and water
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform float uTime; uniform float uSky; uniform float uLift; ${NOISE}
      void main(){
        float y = vD.y;
        vec3 c = mix(vec3(.008, .011, .019), vec3(.026, .034, .056), smoothstep(-.05, .7, y));
        vec2 p = vD.xz / max(.08, y + .15);
        float cl = fbm(vec3(p * .35 + vec2(uTime * .01, uTime * .004), uTime * .008));
        float cs = smoothstep(.38, .82, cl);
        c += vec3(.03, .037, .056) * cs * smoothstep(0., .45, y);
        float az = atan(vD.x, -vD.z);
        float colm = exp(-pow((az + .2) * 3.1, 2.)) * smoothstep(-.06, .5, y) * (.8 + .2 * vn(vec3(az * 30., y * 3. - uTime * .05, 1.)));
        c += vec3(.045, .06, .095) * colm;
        vec3 lift = vec3(.07, .095, .14) * (.55 + .9 * cs) * smoothstep(-.05, .55, y) + vec3(.02, .028, .045);
        c = mix(c, lift, uLift);
        c *= uSky;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), skyMat);
  scene.add(sky);
  {
    const pm = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.MeshBasicMaterial({ color: 0x0a0f18, side: THREE.BackSide })));
    const top = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.6, 0.8) }));
    top.position.set(-2, 9, 2); top.lookAt(0, 0, 0); es.add(top);
    const warm = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.42, 0.2) }));
    warm.position.set(0, 1.5, -9); es.add(warm);
    scene.environment = pm.fromScene(es, 0.03).texture;
    scene.environmentIntensity = 0.03;
    pm.dispose();
  }

  // ---------------------------------------------------------------- lights
  const moon = new THREE.DirectionalLight(0x9db6ff, 0);
  moon.position.copy(B(-16, -20, 28)); moon.target.position.copy(B(0, 4, 0));
  moon.castShadow = true;
  moon.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(moon.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
  moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.04;
  scene.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight(0x5a5f6c, 0x17130f, 0.03);
  scene.add(hemi);
  const under = new THREE.SpotLight(0xdce8ff, 0, 22, 0.62, 0.85, 1.4);
  under.position.copy(B(0, 0, CANOPY_Y - 0.1)); under.target.position.copy(B(0, 0, 0));
  scene.add(under, under.target);
  const warmLights = [];
  const coolKeys = [
    [B(-22, -10, 30), B(-12, 11, 10), 0.42],
    [B(-18, -12, 26), B(14, 10, 14), 0.34],
  ].map(([at, to, ang]) => {
    const l = new THREE.SpotLight(0xa9c1ff, 0, 90, ang, 1, 1.2);
    l.position.copy(at); l.target.position.copy(to);
    scene.add(l, l.target);
    return l;
  });

  // ---------------------------------------------------------------- loading
  const manager = new THREE.LoadingManager();
  const draco = new DRACOLoader(manager).setDecoderPath('/assets/vendor/three/draco/');
  const loader = new GLTFLoader(manager).setDRACOLoader(draco);
  let room = null, water = null, wire = null, sparks = null, dots = null, form = null;
  const solids = [];

  setTimeout(sampleAll, 0);
  api.ready = new Promise((res, rej) => loader.load(SCENE_URL, res, (e) => {
    if (e.total) api.loaded = Math.max(api.loaded, 0.85 * e.loaded / e.total);
  }, rej)).then((gltf) => {
    room = gltf.scene;
    const mats = {};
    const std = (name, o) => mats[name] || (mats[name] = reveal(new THREE.MeshStandardMaterial(o.p), o.x || {}));
    const LOOK = {
      'Concrete': { p: { color: 0x7d7d7d, roughness: 0.86 }, x: CONCRETE_X },
      'Concrete Dark': { p: { color: 0x5a5a5a, roughness: 0.9 }, x: Object.assign({}, CONCRETE_X, { key: 'concrete2' }) },
      'Timber': { p: { color: 0x5a4532, roughness: 0.72 }, x: { key: 'timber', early: true, color: 'diffuseColor.rgb *= .75 + .4 * fbm(vW * vec3(.2, .2, 6.));' } },
      'Stone': { p: { color: 0x7d7d7d, roughness: 0.7 }, x: Object.assign({}, CONCRETE_X, { key: 'stone' }) },
      'Glass Dark': { p: { color: 0x0b1016, roughness: 0.12, metalness: 0.7 } },
      'Plant': { p: { color: 0x3f4c2d, roughness: 0.8 } },
      'Plant Light': { p: { color: 0x5d6a3d, roughness: 0.75 } },
      'Bark': { p: { color: 0x3a3027, roughness: 0.95 } },
      'Soil': { p: { color: 0x15130f, roughness: 1 } },
      'Light Warm': { p: { color: 0x000000, emissive: 0xffa458, emissiveIntensity: 0.35 } },
      'Light Cool': { p: { color: 0x000000, emissive: 0xbfd2f2, emissiveIntensity: 0.3 } },
      'Canopy Grid': { p: { color: 0x1d1c1b, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide }, x: GRID_X },
      'Floor': { p: { color: 0x2a2c31, roughness: 0.5, metalness: 0.3 }, x: FLOOR_X },
    };
    room.traverse((o) => {
      if (!o.isMesh) return;
      const name = (o.material && o.material.name) || '';
      if (name === 'Water') { o.visible = false; water = o; return; }
      const look = LOOK[name] || { p: { color: 0x777777, roughness: 0.8 } };
      o.material = std(name, look);
      o.castShadow = !/Floor|Grid|Light/.test(name);
      o.receiveShadow = true;
      o.layers.enable(1);
      if (name !== 'Floor') solids.push(o);
      if (/^Light_Up/.test(o.name)) {
        o.updateWorldMatrix(true, false); const p = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
        const l = new THREE.PointLight(0xffa25a, 0, 5.5, 2); l.position.copy(p); l.position.y = 0.9;
        warmLights.push(l); scene.add(l);
      }
    });
    scene.add(room);
    room.updateMatrixWorld(true);
    // the water: a dark mirror (a plain dark gloss on phones)
    if (water) {
      const box = new THREE.Box3().setFromObject(water), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const geo = new THREE.PlaneGeometry(size.x, size.z);
      let w;
      if (!mobile) {
        w = new Reflector(geo, { textureWidth: 512, textureHeight: 512, color: 0x2a3340, clipBias: 0.003 });
      } else {
        w = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x05080b, roughness: 0.04, metalness: 0.9 }));
      }
      w.rotation.x = -Math.PI / 2; w.position.copy(c);
      w.visible = false;
      water = w; scene.add(w);
    }
    buildWire();
    buildDots();
    api.loaded = 0.92;
    setView(0);
    const done = () => { api.loaded = 1; formsP = buildForms().then(warmHidden).catch((e) => console.warn('[welcome] forms:', e)); return api; };
    const c = renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera));
    return c.then(done, done);
  });

  let formsP = null;
  function warmHidden() {
    const tmp = new THREE.Scene();
    const add = (o) => {
      if (!o) return;
      const c = o.isPoints ? new THREE.Points(o.geometry, o.material) : o.isLineSegments ? new THREE.LineSegments(o.geometry, o.material) : new THREE.Mesh(o.geometry, o.material);
      c.frustumCulled = false; tmp.add(c);
    };
    [wire, sparks, dots, curtain, water, mists[2], form].forEach(add);
    return renderer.compileAsync ? renderer.compileAsync(tmp, camera, scene) : renderer.compile(tmp, camera, scene);
  }

  // ---------------------------------------------------------------- the wire drawing
  // Every edge of the architecture becomes a line that grows out of one corner with a bright head (current running
  // along it), in order from the canopy and the pool outward. Sparks flash where lines land on the floor.
  function buildWire() {
    const pos = [], aT = [], aE = [], sp = [], spT = [];
    const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
    const add = (a, b, t) => {
      // grow from the lower end upward, or from the end nearer the centre
      if (a.y > b.y + 0.01 || (Math.abs(a.y - b.y) < 0.01 && a.length() > b.length())) { const s = a; a = b; b = s; }
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z); aT.push(t, t); aE.push(0, 1);
      if (a.y < 0.3) { sp.push(a.x, Math.max(a.y, 0.02), a.z); spT.push(t); }
    };
    solids.forEach((m) => {
      const name = m.material.name || '';
      if (/Plant|Bark|Soil/.test(m.name) || m.name.indexOf('Tree') === 0 || m.name.indexOf('Plants') === 0) return;
      const eg = new THREE.EdgesGeometry(m.geometry, 28);
      const p = eg.attributes.position;
      const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
      const d = c.distanceTo(B(0, 0, 4));
      const first = /Canopy|Pool/.test(m.name);
      for (let i = 0; i < p.count; i += 2) {
        tmp.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        tmp2.fromBufferAttribute(p, i + 1).applyMatrix4(m.matrixWorld);
        const t = first ? 0.05 + Math.random() * 0.45 : 1.1 + Math.min(1, d / 22) * 1.6 + Math.random() * 0.45;
        add(tmp.clone(), tmp2.clone(), t);
      }
      void name;
    });
    // long lines from the canopy's corners down to the floor
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], i) => add(B(sx * 3.5, sy * 3.5, 1.1), B(sx * 3.5, sy * 3.5, CANOPY_Y), 0.25 + i * 0.08));
    for (let i = 0; i < 10; i++) { const x = (Math.random() - 0.5) * 30, y = 6 + Math.random() * 8; add(B(x, y, 0), B(x, y, 18 + Math.random() * 8), 0.8 + Math.random()); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
    g.setAttribute('aE', new THREE.Float32BufferAttribute(aE, 1));
    wire = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'attribute float aT; attribute float aE; varying float vT; varying float vE; void main(){ vT = aT; vE = aE; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uWire; uniform float uWireAlpha; varying float vT; varying float vE;
        void main(){
          float p = clamp((uWire - vT) / .55, 0., 1.);
          if (vE > p + .001) discard;
          float head = (1. - smoothstep(0., .07, p - vE)) * (1. - step(.999, p));
          float a = (.78 + head * 1.0) * uWireAlpha;
          gl_FragColor = vec4(mix(vec3(.66, .76, .92), vec3(1.4, 1.8, 2.6), head) * a, 1.);
        }`,
    }));
    wire.frustumCulled = false; wire.visible = false;
    scene.add(wire);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    sg.setAttribute('aT', new THREE.Float32BufferAttribute(spT, 1));
    sparks = new THREE.Points(sg, new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float aT; uniform float uWire; varying float vK;
        void main(){ float t = uWire - aT; vK = t > 0. ? exp(-t * 5.) : 0.;
          vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = (2. + 7. * vK) * (14. / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying float vK; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vec3(.9, 1.2, 1.7) * vK * .6 * pow(1. - d * 2., 2.), 1.); }',
    }));
    sparks.frustumCulled = false; sparks.visible = false;
    scene.add(sparks);
  }

  // the tree and the planting are drawn as clouds of dots while the wire draws in
  function sampleSurface(meshes, n) {
    const tris = [];
    let total = 0;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    meshes.forEach((m) => {
      const g = m.geometry, p = g.attributes.position, idx = g.index;
      const cnt = idx ? idx.count : p.count;
      for (let i = 0; i < cnt; i += 3) {
        const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
        a.fromBufferAttribute(p, i0).applyMatrix4(m.matrixWorld);
        b.fromBufferAttribute(p, i1).applyMatrix4(m.matrixWorld);
        c.fromBufferAttribute(p, i2).applyMatrix4(m.matrixWorld);
        const area = new THREE.Triangle(a, b, c).getArea();
        total += area; tris.push([a.clone(), b.clone(), c.clone(), total]);
      }
    });
    const out = [];
    for (let k = 0; k < n; k++) {
      const r = Math.random() * total;
      let lo = 0, hi = tris.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (tris[mid][3] < r) lo = mid + 1; else hi = mid; }
      const [A, Bv, C] = tris[lo];
      let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      out.push(A.clone().addScaledVector(Bv.clone().sub(A), u).addScaledVector(C.clone().sub(A), v));
    }
    return out;
  }
  function buildDots() {
    const greens = solids.filter((m) => m.name.indexOf('Tree') === 0 || m.name.indexOf('Plants') === 0);
    if (!greens.length) return;
    const pts = sampleSurface(greens, mobile ? 3000 : 7000);
    const pos = [], aT = [];
    pts.forEach((p) => { pos.push(p.x, p.y, p.z); aT.push(0.9 + Math.random() * 0.9 + (p.y < 1.5 ? 0 : 0.3)); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(aT, 1));
    dots = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float aT; uniform float uWire; uniform float uWireAlpha; varying float vK;
        void main(){ float t = uWire - aT; vK = clamp(t * 3., 0., 1.) * uWireAlpha * (1. + 2. * exp(-max(t, 0.) * 6.) * step(0., t));
          vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = 1.4 * (14. / -mv.z) + .8; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying float vK; void main(){ if (vK <= 0.) discard; gl_FragColor = vec4(vec3(.6, .72, .95) * vK * .38, 1.); }',
    }));
    dots.frustumCulled = false; dots.visible = false;
    scene.add(dots);
  }

  // ---------------------------------------------------------------- light shafts, mist, rain and dust
  const shafts = [];
  {
    const mk = (bottom, top, r0, r1, k) => {
      const len = bottom.distanceTo(top);
      const g = new THREE.CylinderGeometry(r1, r0, len, 40, 1, true);
      g.translate(0, len / 2, 0);
      const m = new THREE.ShaderMaterial({
        uniforms: Object.assign({ uK: { value: k } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending, fog: false,
        vertexShader: `varying vec3 vN; varying vec3 vV; varying float vH; varying vec3 vP;
          void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
            vH = uv.y; vP = position; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform float uShaft; uniform float uK; uniform float uTime; varying vec3 vN; varying vec3 vV; varying float vH; varying vec3 vP; ${NOISE}
          void main(){
            float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
            float ang = atan(vP.x, vP.z);
            float rays = .45 + .55 * vn(vec3(ang * 3.5, vH * 2. - uTime * .05, uTime * .08));
            float fade = smoothstep(0., .35, vH) * (1. - smoothstep(.75, 1., vH));
            float a = f * rays * fade * uShaft * uK;
            gl_FragColor = vec4(vec3(.55, .68, .95) * a, 1.);
          }`,
      });
      const mesh = new THREE.Mesh(g, m);
      mesh.position.copy(bottom);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bottom).normalize());
      mesh.frustumCulled = false;
      scene.add(mesh); shafts.push(mesh);
    };
    mk(B(-3.5, 6, 0), B(-13, 11, 34), 4.6, 2.0, 0.14);
    mk(B(-7.5, 8.5, 0), B(-16, 12, 34), 3.2, 1.4, 0.1);
    mk(B(-1.5, 3.5, 0), B(-10, 8, 34), 2.4, 1.0, 0.07);
  }
  const mists = [];
  {
    const mk = (y, size, k, speed) => {
      const m = new THREE.ShaderMaterial({
        uniforms: Object.assign({ uK: { value: k }, uS: { value: speed } }, U), transparent: true, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform float uK; uniform float uS; uniform float uTime; varying vec3 vW; ${NOISE}
          void main(){
            float n = fbm(vec3(vW.xz * .06 + vec2(uTime * uS, uTime * uS * .4), uTime * .025));
            float a = smoothstep(.36, .8, n) * uK * (1. - smoothstep(12., 30., length(vW.xz)));
            gl_FragColor = vec4(vec3(.34, .38, .47), a);
          }`,
      });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
      p.rotation.x = -Math.PI / 2; p.position.y = y; p.renderOrder = 2;
      scene.add(p); mists.push(p);
    };
    mk(0.3, 70, 0.16, 0.012);
    mk(1.1, 70, 0.08, -0.009);
    mk(0.55, 9, 0.16, 0.03); // over the pool
    mists[2].position.copy(B(0, 0, 1.2)); mists[2].visible = false;
  }
  const curtain = (() => {
    const h = CANOPY_Y - 1.0, r = 3.15 * Math.SQRT2;
    const g = new THREE.CylinderGeometry(r, r, h, 4, 1, true);
    g.rotateY(Math.PI / 4); g.translate(0, 1.0 + h / 2, 0);
    const m = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uCurtain; uniform float uTime; varying vec2 vUv; varying vec3 vW; ${NOISE}
        void main(){
          float x = vUv.x * 4. * 6.5;
          float streaks = .35 + .65 * vn(vec3(x * 2.2, vW.y * .35 - uTime * 2.4, uTime * .3));
          streaks *= .6 + .4 * vn(vec3(x * 9., vW.y * 1.4 - uTime * 3.5, 1.));
          float bottom = pow(1. - vUv.y, 1.8);
          float front = smoothstep(0., .12, uCurtain * 1.3 - (1. - vUv.y) + (vn(vec3(x * 1.3, 0., uTime * .5)) - .5) * .3);
          float a = uCurtain * front * (pow(bottom, 2.2) * .85 + .02) * streaks;
          gl_FragColor = vec4(vec3(.22, .46, 1.1) * a * 1.3, 1.);
        }`,
    });
    const c = new THREE.Mesh(g, m); c.frustumCulled = false; c.visible = false; scene.add(c); return c;
  })();
  const poolGlow = (() => {
    const m = new THREE.ShaderMaterial({
      uniforms: Object.assign({ uK: { value: 0 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uK; uniform float uTime; varying vec3 vW; varying vec2 vUv; ${NOISE}
        void main(){
          vec2 q = vUv - .5; float r = length(q) * 2.;
          float n = fbm(vec3(vW.xz * .45 + vec2(uTime * .05, -uTime * .035), uTime * .09));
          float breath = .8 + .2 * sin(uTime * .6);
          float a = (1. - smoothstep(.0, 1., r)) * (.35 + .9 * n) * breath * uK;
          gl_FragColor = vec4(vec3(.32, .5, .95) * a * .55, 1.);
        }`,
    });
    const g = new THREE.Group();
    [1.25, 1.9, 2.7].forEach((y, i) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(9 - i * 1.4, 9 - i * 1.4), m);
      p.rotation.x = -Math.PI / 2; p.position.set(0, y, 0); g.add(p);
    });
    g.visible = false; scene.add(g);
    return { g, m };
  })();
  const vapour = (() => {
    const N = mobile ? 160 : 380, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos.set([(Math.random() - 0.5) * 6, 1.1, (Math.random() - 0.5) * 6], i * 3); seed[i] = Math.random(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.BufferAttribute(seed, 1));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: Object.assign({ uK: { value: 0 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float aS; uniform float uTime; uniform float uK; varying float vA;
        void main(){
          float life = fract(uTime * (.07 + aS * .05) + aS * 7.);
          vec3 p = position; p.y += life * 6.5; p.x += sin(uTime * .4 + aS * 30.) * .5 * life; p.z += cos(uTime * .3 + aS * 20.) * .5 * life;
          vA = sin(3.14159 * life) * .16 * uK;
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = (60. + 170. * life) * (6. / -mv.z); gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = pow(max(0., 1. - d * 2.), 3.) * vA; gl_FragColor = vec4(vec3(.42, .55, .82) * a * .35, 1.); }',
    }));
    p.frustumCulled = false; p.visible = false; scene.add(p);
    return p;
  })();
  const puddles = (() => {
    if (mobile) return null;
    const shader = {
      name: 'Puddles',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uK: { value: 0 } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWp;
        #include <common>
        #include <logdepthbuf_pars_vertex>
        void main(){
          vUv = textureMatrix * vec4(position, 1.0);
          vWp = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float uTime; uniform float uK; varying vec4 vUv; varying vec3 vWp;
        #include <logdepthbuf_pars_fragment>
        ${NOISE}
        void main(){
          #include <logdepthbuf_fragment>
          float pud = smoothstep(.42, .66, fbm(vec3(vWp.xz * .3, 3.)));
          vec2 rip = vec2(vn(vec3(vWp.xz * 2.2, uTime * .6)) - .5, vn(vec3(vWp.xz * 2.2 + 7., uTime * .6)) - .5) * .012 * vUv.w;
          vec4 base = texture2DProj(tDiffuse, vec4(vUv.xy + rip, vUv.zw));
          float edge = 1. - smoothstep(14., 30., length(vWp.xz));
          gl_FragColor = vec4(base.rgb * color * (.06 + .62 * pud) * edge * uK, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    };
    const r = new Reflector(new THREE.PlaneGeometry(60, 60), { textureWidth: 1024, textureHeight: 1024, color: 0x9aa4b4, clipBias: 0.003, shader });
    r.rotation.x = -Math.PI / 2; r.position.y = 0.012;
    r.material.transparent = true; r.material.blending = THREE.AdditiveBlending; r.material.depthWrite = false;
    r.visible = false;
    scene.add(r);
    return r;
  })();
  const rain = (() => {
    const N = mobile ? 260 : 600, pos = new Float32Array(N * 6), seed = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * 50, z = (Math.random() - 0.5) * 40, y = Math.random() * 30;
      pos.set([x, y, z, x + 0.45, y + 1.1, z], i * 6);
      seed[i * 2] = seed[i * 2 + 1] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float aS; uniform float uTime; varying float vA;
        void main(){ vec3 p = position; float fall = mod(uTime * (14. + aS * 6.) + aS * 30., 30.); p.y = mod(p.y - fall, 30.); p.x -= (30. - p.y) * .4;
          vA = (.012 + .02 * aS) * smoothstep(4., 14., -(modelViewMatrix * vec4(p, 1.)).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(.6, .7, .85) * vA, 1.); }',
    });
    const l = new THREE.LineSegments(g, m); l.frustumCulled = false; scene.add(l); return l;
  })();
  const dust = (() => {
    const N = mobile ? 500 : 1400, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 34, Math.random() * 14, (Math.random() - 0.5) * 30 + 2], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `uniform float uTime; varying float vA; ${NOISE}
        void main(){ vec3 p = position; p += vec3(sin(uTime * .1 + p.z), sin(uTime * .07 + p.x) * .6, cos(uTime * .09 + p.y)) * .8;
          vec4 mv = modelViewMatrix * vec4(p, 1.); vA = (.3 + .5 * smoothstep(-2., -12., p.x) * smoothstep(2., 10., p.y)) * smoothstep(40., 6., -mv.z); gl_PointSize = 2.4 * (10. / -mv.z) + .6; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.75, .82, .95) * vA * (1. - d * 2.), 1.); }',
    }));
    p.frustumCulled = false; scene.add(p); return p;
  })();
  void rain; void dust;

  // ---------------------------------------------------------------- the form: points that rain from the canopy and re-form
  const N_PTS = mobile ? 16000 : 36000;
  const SDF = [
    // the arch: two piers and a round head, an opening through it
    (x, y, z) => {
      const outer = Math.min(Math.max(Math.abs(x) - 1.3, Math.abs(y + 0.9) - 1.5), Math.hypot(x, y - 0.6) - 1.3);
      const inner = Math.min(Math.max(Math.abs(x) - 0.64, Math.abs(y + 1.1) - 1.7), Math.hypot(x, y - 0.6) - 0.64);
      return Math.max(Math.max(outer, -inner), Math.abs(z) - 0.55);
    },
    // the column: a tall twisted square column on a plinth
    (x, y, z) => {
      const a = y * 0.42, c = Math.cos(a), s = Math.sin(a);
      const rx = c * x - s * z, rz = s * x + c * z;
      const col = Math.max(Math.abs(rx) - 0.55, Math.abs(rz) - 0.55, Math.abs(y) - 2.3);
      const plinth = Math.max(Math.abs(x) - 0.9, Math.abs(z) - 0.9, Math.abs(y + 2.35) - 0.25);
      return Math.min(col, plinth);
    },
    // the vessel: an amphora, turned
    (x, y, z) => {
      const r = Math.hypot(x, z);
      const t = (y + 2.2) / 4.4;
      const prof = 0.35 + 1.15 * Math.sin(Math.min(Math.max(t, 0), 1) * Math.PI) ** 1.2 * (1 - 0.35 * t) + (t > 0.86 ? (t - 0.86) * 2.4 : 0);
      return Math.max(r - prof, Math.abs(y) - 2.2);
    },
    // the stones: four smooth stones balanced in a stack
    (x, y, z) => {
      const st = [[0, -1.65, 0, 1.45, 0.55], [0.15, -0.6, 0.05, 1.15, 0.5], [-0.1, 0.35, 0, 0.9, 0.45], [0.05, 1.2, 0.05, 0.62, 0.38], [0, 1.85, 0, 0.36, 0.28]];
      let d = 1e9;
      for (const [cx, cy, cz, rr, ry] of st) {
        const dx = (x - cx) / rr, dy = (y - cy) / ry, dz = (z - cz) / (rr * 0.85);
        d = Math.min(d, (Math.hypot(dx, dy, dz) - 1) * Math.min(rr, ry));
      }
      return d;
    },
  ];
  const NAMES = ['arch', 'column', 'vessel', 'stones'];
  const shapes = [];
  function sampleShape(f, n) {
    const out = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let k = 0, guard = 0;
    const e = 0.02;
    while (k < n && guard++ < n * 200) {
      const x = (Math.random() - 0.5) * 5.2, y = (Math.random() - 0.5) * 5.2, z = (Math.random() - 0.5) * 5.2;
      const d = f(x, y, z);
      if (d > 0 || d < -0.16) continue;
      if (d < -0.05 && Math.random() < 0.7) continue;
      const nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e);
      const l = Math.hypot(nx, ny, nz) || 1;
      out.set([x, y, z], k * 3); nor.set([nx / l, ny / l, nz / l], k * 3); k++;
    }
    for (; k < n; k++) { out.set(out.subarray(0, 3), k * 3); nor.set([0, 1, 0], k * 3); }
    return { p: out, n: nor };
  }
  // Sampling the four shapes takes a few seconds of maths, so it runs in background workers (all four at once) and
  // never freezes the page. If workers are not available it falls back to the page itself, one shape per frame.
  let shapesReady = null;
  function sampleAll() {
    if (shapesReady) return shapesReady;
    const one = (i) => new Promise((res, rej) => {
      let w;
      try {
        const src = 'const f = ' + SDF[i].toString() + ';\n' + sampleShape.toString() +
          '\nonmessage = (e) => { const r = sampleShape(f, e.data); postMessage(r, [r.p.buffer, r.n.buffer]); };';
        w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      } catch (e) { return rej(e); }
      w.onmessage = (e) => { w.terminate(); res(e.data); };
      w.onerror = (e) => { w.terminate(); rej(e); };
      w.postMessage(N_PTS);
    });
    const inPage = (i) => new Promise((res) => setTimeout(() => res(sampleShape(SDF[i], N_PTS)), 0));
    shapesReady = Promise.all(SDF.map((_, i) => one(i).catch(() => inPage(i))));
    return shapesReady;
  }
  function buildForms() {
    return sampleAll().then((all) => { all.forEach((r) => shapes.push(r)); makeForm(); });
  }
  const formU = Object.assign({
    uMorph: { value: 0 }, uRain: { value: 0 }, uRayO: { value: new THREE.Vector3(0, 0, 99) }, uRayD: { value: new THREE.Vector3(0, 0, -1) },
    uPush: { value: 0 }, uDA: { value: new THREE.Vector3() }, uDB: { value: new THREE.Vector3() }, uDK: { value: 0 }, uFlash: { value: 0 }, uSize: { value: mobile ? 1.7 : 1.45 }, uShow: { value: 0 }, uRainTop: { value: (CANOPY_Y - FORM_C.y) / 1.45 },
  }, U);
  function makeForm() {
    const g = new THREE.BufferGeometry();
    const from = new Float32Array(N_PTS * 3), to = new Float32Array(N_PTS * 3), nf = new Float32Array(N_PTS * 3), nt = new Float32Array(N_PTS * 3);
    const rnd = new Float32Array(N_PTS * 4), grid = new Float32Array(N_PTS * 3);
    for (let i = 0; i < N_PTS; i++) {
      // where it falls from: a point on the canopy's grid
      const gx = Math.round(((Math.random() - 0.5) * 6.0) / 0.25) * 0.25 / 1.45, gz = Math.round(((Math.random() - 0.5) * 6.0) / 0.25) * 0.25 / 1.45;
      grid.set([gx, formU.uRainTop.value, gz], i * 3);
      rnd.set([Math.random(), 0.6 + Math.random() * 0.8, Math.random(), Math.random()], i * 4);
    }
    from.set(grid); to.set(shapes[0].p); nf.fill(0); nt.set(shapes[0].n);
    g.setAttribute('position', new THREE.BufferAttribute(to, 3));
    g.setAttribute('aFrom', new THREE.BufferAttribute(from, 3));
    g.setAttribute('aTo', new THREE.BufferAttribute(to, 3));
    g.setAttribute('aNF', new THREE.BufferAttribute(nf, 3));
    g.setAttribute('aNT', new THREE.BufferAttribute(nt, 3));
    g.setAttribute('aR', new THREE.BufferAttribute(rnd, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);
    const m = new THREE.ShaderMaterial({
      uniforms: formU, transparent: false, depthWrite: true, fog: false,
      vertexShader: `attribute vec3 aFrom; attribute vec3 aTo; attribute vec3 aNF; attribute vec3 aNT; attribute vec4 aR;
        uniform float uMorph; uniform float uRain; uniform float uTime; uniform vec3 uRayO; uniform vec3 uRayD; uniform float uPush; uniform vec3 uDA; uniform vec3 uDB; uniform float uDK;
        uniform float uSize; uniform float uFlash; uniform float uShow;
        varying vec3 vN; varying float vSpark; varying float vLit; varying float vWarm; ${NOISE}
        void main(){
          // each point leaves on its own beat; the path bows out through the air between the two shapes
          float m = clamp(uMorph * 1.7 - aR.x * .7, 0., 1.);
          m = m < .5 ? 4. * m * m * m : 1. - pow(-2. * m + 2., 3.) / 2.;
          vec3 p = mix(aFrom, aTo, m);
          float bow = sin(3.14159 * m);
          vec3 sw = vec3(vn(aTo * .7 + 1.3) - .5, vn(aTo * .7 + 7.1) - .5, vn(aTo * .7 + 3.9) - .5);
          p += sw * bow * 3.2 * (1. - uRain);
          // the rain from the canopy: a straight fall that curls in at the end
          if (uRain > 0.) { p.xz = mix(aFrom.xz, aTo.xz, smoothstep(.55, 1., m)); p.y = mix(aFrom.y, aTo.y, m * m); p += sw * bow * .6; }
          // the edges breathe: a few points drift off and come back
          float drift = step(.86, aR.w) * (.5 + .5 * sin(uTime * (.4 + aR.y * .3) + aR.x * 40.));
          p += (vec3(vn(p + uTime * .2), vn(p + 9. + uTime * .2), vn(p + 4. - uTime * .2)) - .5) * drift * 1.4 * (1. - bow);
          // the cursor drags: points near the path from where the cursor was (A) to where it is (B) are pulled along it,
          // most where it started, so they stretch into a tail; as A catches up with B they settle back
          vec3 dab = uDB - uDA; float dl2 = dot(dab, dab) + 1e-4;
          float dt_ = clamp(dot(p - uDA, dab) / dl2, 0., 1.);
          float dd = length(p - (uDA + dab * dt_));
          // like sand or sugar: each grain is thrown on its own, by its own amount, and the loose ones sprinkle down
          float f = (1. - smoothstep(0., 1.35, dd)) * uDK;
          float g = pow(f, .7);
          float mvd = min(length(dab), 2.6);
          float kick = .25 + 1.75 * aR.y * aR.y;
          vec3 spray = normalize(vec3(aR.x - .5, aR.w - .45, aR.z - .5) + 1e-3);
          p += dab * g * (1. - dt_ * .8) * .75 * kick
             + spray * g * mvd * .95 * kick
             + vec3(0., -1., 0.) * g * mvd * mvd * .22 * (.3 + aR.x);
          vN = normalize(mix(aNF + vec3(0, 1e-3, 0), aNT, m));
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * aR.y * (18. / -mv.z) * (1. + uFlash * .6) * uShow;
          vSpark = step(.935, aR.z) * (.4 + .6 * pow(.5 + .5 * sin(uTime * (2. + aR.w * 4.) + aR.x * 60.), 6.));
          vWarm = step(.985, aR.w);
          vLit = 1.;
        }`,
      fragmentShader: `uniform float uFlash; varying vec3 vN; varying float vSpark; varying float vLit; varying float vWarm;
        void main(){
          vec2 q = abs(gl_PointCoord - .5); if (max(q.x, q.y) > .5) discard;
          vec3 L = normalize(vec3(-.35, 1., .45));
          float dif = max(dot(vN, L), 0.);
          float rim = pow(1. - abs(vN.z), 2.);
          vec3 c = vec3(.07, .09, .13) + vec3(.3, .36, .48) * dif + vec3(.06, .08, .12) * rim;
          c *= 1. - .25 * smoothstep(.3, .5, max(q.x, q.y));
          c = mix(c, vec3(1.5, 1.7, 2.), vSpark);
          c = mix(c, vec3(2.6, 1.9, 1.2), vWarm * vSpark);
          c += vec3(.7, .85, 1.1) * uFlash;
          gl_FragColor = vec4(c, 1.);
        }`,
    });
    form = new THREE.Points(g, m);
    form.position.copy(FORM_C); form.scale.setScalar(1.45);
    form.visible = false;
    form.frustumCulled = false;
    scene.add(form);
  }
  function morphTo(i, fromRain) {
    const g = form.geometry, A = g.attributes;
    if (!fromRain) {
      // start from where the points are now (the current shape)
      A.aFrom.array.set(A.aTo.array); A.aNF.array.set(A.aNT.array);
    }
    A.aTo.array.set(shapes[i].p); A.aNT.array.set(shapes[i].n);
    A.aFrom.needsUpdate = A.aTo.needsUpdate = A.aNF.needsUpdate = A.aNT.needsUpdate = true;
    formU.uMorph.value = 0;
  }

  // ---------------------------------------------------------------- camera
  // the waiting room looks low across the floor; the courtyard view looks up at the form under the canopy
  const VIEWS = {
    wait: { at: B(0, -18, 1.3), look: B(0, 0, 3.9) },
    close: { at: B(0, -15.5, 1.0), look: B(0, 0, 6.2) },
    yard: { at: B(0, -15.2, 1.6), look: B(0.5, 0, 4.7) },
    waitM: { at: B(0, -22, 1.8), look: B(0, 0, 4.4) },
    closeM: { at: B(0, -21, 1.2), look: B(0, 0, 6.4) },
    yardM: { at: B(0, -21, 1.8), look: B(0, 0, 5.0) },
  };
  const cam = { at: new THREE.Vector3(), look: new THREE.Vector3(), k: 0, k2: 0 };
  function setView(k) { cam.k = k; cam.k2 = k; }
  function narrow() { return camera.aspect < 0.9; }
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, moved: 0 };
  const lookNow = new THREE.Vector3();
  const tA = new THREE.Vector3(), tL = new THREE.Vector3();
  let firstPlace = true;
  function placeCamera(dt, t) {
    const n = narrow();
    const a = n ? VIEWS.waitM : VIEWS.wait, b = n ? VIEWS.closeM : VIEWS.close, c = n ? VIEWS.yardM : VIEWS.yard;
    // two legs: the push toward the canopy (k), then the settle into the courtyard view (k2)
    cam.at.lerpVectors(a.at, b.at, cam.k); cam.look.lerpVectors(a.look, b.look, cam.k);
    tA.lerpVectors(cam.at, c.at, cam.k2); tL.lerpVectors(cam.look, c.look, cam.k2);
    cam.at.copy(tA); cam.look.copy(tL);
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 1.6);
    mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 1.6);
    camera.position.copy(cam.at);
    const lean = 1.7 - 0.7 * cam.k;
    camera.position.x += Math.sin(t * 0.13) * 0.22 + Math.sin(t * 0.31) * 0.06 + mouse.sx * 0.35 * lean;
    camera.position.y += Math.sin(t * 0.17) * 0.1 + Math.sin(t * 0.41) * 0.03 - mouse.sy * 0.15;
    const look = cam.look.clone();
    look.x += mouse.sx * 2.2 * lean; look.y -= mouse.sy * 1.3 * lean;
    if (firstPlace) { lookNow.copy(look); firstPlace = false; }
    lookNow.lerp(look, Math.min(1, dt * 3));
    camera.lookAt(lookNow);
  }
  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster(), inv = new THREE.Matrix4();
  const dragPlane = new THREE.Plane(), dragA = new THREE.Vector3(), dragB = new THREE.Vector3(), tmpV = new THREE.Vector3();
  let dragInit = false;
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), floorHit = new THREE.Vector3(), cursorPool = new THREE.Vector2(0, 4);
  let lastPx = null;
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    pointer.set(mouse.x, -mouse.y);
    if (lastPx) { const v = Math.hypot(e.clientX - lastPx[0], e.clientY - lastPx[1]); mouse.moved = Math.min(1, mouse.moved + v / 160); }
    lastPx = [e.clientX, e.clientY];
    api.pointer = { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight };
  }, { passive: true });

  // ---------------------------------------------------------------- the timeline
  let phase = 'wait', T0 = 0, busyMorph = false;
  const ease = (x) => x * x * (3 - 2 * x);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  // pools of light wander slowly over the floor in the waiting room
  const tmpV2 = new THREE.Vector2();
  function pools(t) {
    const P = U.uPools.value;
    P[0].set(-3 + Math.sin(t * 0.11) * 5, 4 + Math.cos(t * 0.09) * 3, 3.2, 1.0);
    P[1].set(5 + Math.sin(t * 0.07 + 2) * 4, 1 + Math.sin(t * 0.13) * 4, 2.6, 0.75);
    // the third pool follows the cursor across the floor while waiting
    if (phase === 'wait' && api.pointer) {
      ray.setFromCamera(pointer, camera);
      if (ray.ray.intersectPlane(floorPlane, floorHit) && floorHit.distanceTo(camera.position) < 40) cursorPool.lerp(tmpV2.set(floorHit.x, floorHit.z), 0.06);
      P[2].set(cursorPool.x, cursorPool.y, 2.6, 0.95);
    } else P[2].set(-8 + Math.cos(t * 0.05) * 3, -2 + Math.sin(t * 0.1 + 1) * 3, 2.2, 0.55);
  }
  let resolveEnter = null;
  const SHAFT0 = 0.32;
  const PRE = 1.0; // seconds of the build that the hold itself plays
  function preview(h) {
    if (phase !== 'wait' || !wire) return;
    const t = h * PRE;
    const on = h > 0.002;
    wire.visible = sparks.visible = on;
    U.uShaft.value = SHAFT0 + (1 - SHAFT0) * ease(clamp01(t / 1.0));
    U.uLift.value = ease(clamp01(t / 1.0));
    U.uWire.value = t;
    U.uWireAlpha.value = ease(clamp01(t / 0.3));
    bloom.strength = 0.45 + U.uLift.value * 0.15;
  }
  api.preview = preview;
  function enter() {
    if (phase !== 'wait') return Promise.resolve();
    if (!room || !wire) return Promise.reject(new Error('courtyard not ready'));
    phase = 'build'; T0 = performance.now() / 1000 - PRE;
    wire.visible = sparks.visible = true; if (dots) dots.visible = true;
    return new Promise((r) => { resolveEnter = r; });
  }
  function finish() { // straight to the finished courtyard (coming back from home)
    if (!form) { if (formsP) formsP.then(finish); return; }
    phase = 'idle';
    U.uShaft.value = 0.6; U.uSky.value = 1; U.uSweep.value = 1.02; U.uWireAlpha.value = 0; U.uPoolK.value = 0;
    U.uLift.value = 0; U.uCurtain.value = 0; U.uWet.value = 1; curtain.visible = false;
    wire.visible = sparks.visible = false; if (dots) dots.visible = false;
    if (water) water.visible = true;
    mists[2].visible = true;
    lights(1);
    cam.k = 1; cam.k2 = 1; form.visible = true; formU.uShow.value = 1; formU.uRain.value = 0; formU.uMorph.value = 1;
    morphTo(api.index, false); formU.uMorph.value = 1;
  }
  // the courtyard's own light comes up as the materials arrive
  const FOG_A = new THREE.Color(0x070a12), FOG_B = new THREE.Color(0x272d36);
  function lights(k) {
    poolGlow.g.visible = vapour.visible = k > 0.01;
    if (puddles) { puddles.visible = !noPuddles && k > 0.01; puddles.material.uniforms.uK.value = k; }
    coolKeys.forEach((l) => { l.intensity = 520 * k; });
    poolGlow.m.uniforms.uK.value = k; vapour.material.uniforms.uK.value = k;
    scene.fog.color.copy(FOG_A).lerp(FOG_B, k); scene.fog.density = 0.024 - 0.0135 * k;
    moon.intensity = 2.7 * k; hemi.intensity = 0.03 + 0.42 * k; scene.environmentIntensity = 0.03 + 0.22 * k;
    warmLights.forEach((l) => { l.intensity = 0.7 * k; }); U.uWash.value = k; under.intensity = 26 * k;
  }
  const bell = (t, c, w) => Math.exp(-Math.pow((t - c) / w, 2));
  function build(t) {
    // t: seconds since the hold completed
    const up = (a, b) => ease(clamp01((t - a) / (b - a)));
    U.uShaft.value = (SHAFT0 + (1 - SHAFT0) * up(0, 1.0)) * (1 - 0.4 * up(5.4, 7.2));
    U.uLift.value = up(0, 1.0) * (1 - up(4.6, 6.2));
    U.uWire.value = t;
    U.uWireAlpha.value = up(0, 0.3) * (1 - up(5.0, 6.2));
    U.uSweep.value = 1.02 * clamp01((t - 2.3) / 3.7);
    U.uCurtain.value = up(3.0, 3.7) * (1 - up(4.5, 5.6));
    curtain.visible = U.uCurtain.value > 0.001;
    U.uWet.value = up(4.2, 5.6);
    U.uPoolK.value = 1 - up(3.6, 5.0);
    if (t > 4.4 && water && !water.visible) { water.visible = true; mists[2].visible = true; }
    lights(up(3.8, 5.8));
    cam.k = up(1.2, 3.9);
    cam.k2 = up(4.4, 7.4);
    // the rain of points from the canopy grid, then the flash as the form gathers
    if (t > 5.9 && form) {
      if (!form.visible) { form.visible = true; formU.uRain.value = 1; formU.uShow.value = 1; formU.uMorph.value = 0; }
      formU.uMorph.value = clamp01((t - 5.9) / 1.9);
    }
    formU.uFlash.value = bell(t, 7.5, 0.35) * 0.7;
    bloom.strength = 0.45 + formU.uFlash.value * 0.9 + bell(t, 4.4, 1.0) * 0.45 + U.uLift.value * 0.15;
    if (t > 7.7 && resolveEnter) { const r = resolveEnter; resolveEnter = null; r(); }
    if (t > 8.4) {
      phase = 'idle'; formU.uRain.value = 0; formU.uMorph.value = 1;
      wire.visible = sparks.visible = false; if (dots) dots.visible = false;
    }
  }
  function step(dir) {
    if (phase !== 'idle' || busyMorph || !form) return false;
    api.index = (api.index + dir + shapes.length) % shapes.length;
    busyMorph = true;
    morphTo(api.index, false);
    const t0 = performance.now();
    (function run() {
      const k = clamp01((performance.now() - t0) / 1500);
      formU.uMorph.value = k;
      if (k < 1) requestAnimationFrame(run); else busyMorph = false;
    })();
    return true;
  }
  // where the label's leader line attaches: the form's right side, a little above its middle
  const anchorV = new THREE.Vector3();
  function anchor() {
    anchorV.copy(FORM_C).add(new THREE.Vector3(narrow() ? 0 : 2.3, 1.3, 0)).project(camera);
    return { x: (anchorV.x * 0.5 + 0.5) * window.innerWidth, y: (-anchorV.y * 0.5 + 0.5) * window.innerHeight };
  }

  // ---------------------------------------------------------------- quality
  // on a slow device the heaviest layers step down one at a time: first the puddle reflections, then the contact shading
  const perf = { acc: 0, n: 0, level: 0 };
  let noPuddles = false;
  function adapt(dt) {
    if (phase !== 'idle' || perf.level >= 2) return;
    perf.acc += dt; perf.n++;
    if (perf.acc < 2.5) return;
    const fps = perf.n / perf.acc; perf.acc = 0; perf.n = 0;
    if (fps >= 40) return;
    perf.level++;
    if (perf.level === 1 && puddles) { noPuddles = true; puddles.visible = false; }
    else if (gtao) { gtao.enabled = false; gtao = null; }
  }

  // ---------------------------------------------------------------- loop
  let running = false, raf = 0, last = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!room || document.hidden) return;
    const t = now / 1000;
    U.uTime.value = t;
    film.uniforms.uTime.value = t;
    pools(t);
    if (phase === 'build' && !form && t - T0 > 5.8) T0 += dt;
    if (phase === 'build') build(t - T0);
    if (form && form.visible) {
      form.rotation.y += dt * 0.11;
      // the cursor ray, in the form's own space
      ray.setFromCamera(pointer, camera);
      form.updateMatrixWorld();
      inv.copy(form.matrixWorld).invert();
      formU.uRayO.value.copy(ray.ray.origin).applyMatrix4(inv);
      formU.uRayD.value.copy(ray.ray.direction).transformDirection(inv);
      formU.uPush.value += (Math.min(1, mouse.moved) - formU.uPush.value) * Math.min(1, dt * 4);
      // the drag path, on a plane through the form facing the camera
      dragPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(tmpV).negate(), FORM_C);
      if (ray.ray.intersectPlane(dragPlane, dragB)) {
        if (!dragInit) { dragA.copy(dragB); dragInit = true; }
        dragA.lerp(dragB, Math.min(1, dt * 0.9));
        if (dragA.distanceTo(dragB) > 3.2) dragA.copy(dragB).addScaledVector(tmpV.subVectors(dragA, dragB).normalize(), 3.2);
      }
      formU.uDA.value.copy(dragA).applyMatrix4(inv);
      formU.uDB.value.copy(dragB).applyMatrix4(inv);
      formU.uDK.value = phase === 'idle' ? 1 : 0;
      api.overForm = phase === 'idle' && ray.ray.distanceSqToPoint(FORM_C) < 3.3 * 3.3;
    }
    mouse.moved *= Math.pow(0.08, dt);
    if (phase === 'idle') bloom.strength += (0.62 - bloom.strength) * Math.min(1, dt * 2);
    placeCamera(dt, t);
    if (gtao) {
      aoCam.position.copy(camera.position); aoCam.quaternion.copy(camera.quaternion);
      aoCam.fov = camera.fov; aoCam.aspect = camera.aspect; aoCam.near = camera.near; aoCam.far = camera.far; aoCam.updateProjectionMatrix(); aoCam.updateMatrixWorld();
      const want = phase === 'idle' ? 1 : 0;
      gtao.blendIntensity += (want - gtao.blendIntensity) * Math.min(1, dt * 1.2);
      gtao.enabled = gtao.blendIntensity > 0.01;
    }
    if (puddles) puddles.material.uniforms.uTime.value = t;
    adapt(dt);
    trail.step(dt, t);
    api.trailAt = trail.read;
    film.uniforms.uFluid.value += ((phase === 'idle' ? 1 : 0) - film.uniforms.uFluid.value) * Math.min(1, dt * 1.5);
    composer.render(dt);
  }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function resume() { start(); }

  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h); composer.setSize(w, h); bloom.setSize(w, h);
    if (gtao) gtao.setSize(w, h);
    camera.aspect = w / h; camera.fov = w / h < 0.9 ? 58 : 50; camera.updateProjectionMatrix();
    film.uniforms.uRes.value.set(w, h);
  });
  camera.fov = window.innerWidth / window.innerHeight < 0.9 ? 58 : 50; camera.updateProjectionMatrix();
  film.uniforms.uRes.value.set(window.innerWidth, window.innerHeight);

  // the waiting room is drawn behind the loader as soon as it is ready
  api.ready.then(() => { placeCamera(1, performance.now() / 1000); composer.render(0.016); }, () => {});
  void NAMES;
  return api;
}
