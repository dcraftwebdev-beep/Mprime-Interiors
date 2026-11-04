/*
 * Narration for The Symphony of Spaces: a clear female voice, played in 3D for headphones.
 *
 * The page shows its story as subtitle lines (.js-subtitles). Each time the first line of a chapter fades in, the matching
 * clip (voice/voice-N.mp3) is played. The voice goes through Web Audio:
 *   - high pass and a little presence boost, so every word stays clear
 *   - an HRTF panner that lets the voice drift slowly around the listener's head (binaural on headphones)
 *   - a soft room reverb blended in behind it, like a cinema, never over the words
 *   - a compressor so quiet words are not lost under the music and effects
 * It follows the page's own sound button (muted or not).
 */
(function () {
  var BASE = '/symphony-of-spaces/voice/';
  // subtitle line index that starts each clip
  var STARTS = [0, 4, 8, 10, 12];
  var ctx = null;
  var graph = null;
  var buffers = {};
  var current = null;
  var played = {};
  var started = false;

  function impulse(c, seconds, decay) {
    var rate = c.sampleRate;
    var len = Math.floor(rate * seconds);
    var buf = c.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        // early reflections first, then a smooth tail
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (i < rate * 0.04 ? 0.4 : 1);
      }
    }
    return buf;
  }

  function build() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    var master = ctx.createGain();
    master.gain.value = 1;

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -22;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.008;
    comp.release.value = 0.22;

    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 160;

    // thin out the low "boom" that muddies words, then lift the consonants (s, t, k) that carry the meaning
    var body = ctx.createBiquadFilter();
    body.type = 'lowshelf';
    body.frequency.value = 280;
    body.gain.value = -4;

    var presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 3600;
    presence.Q.value = 0.8;
    presence.gain.value = 5;

    var air = ctx.createBiquadFilter();
    air.type = 'highshelf';
    air.frequency.value = 9000;
    air.gain.value = 2;

    var input = ctx.createGain();
    input.connect(hp);
    hp.connect(body);
    body.connect(presence);
    presence.connect(air);

    // dry path: the voice, placed in 3D
    var panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1.2;
    panner.rolloffFactor = 0.6;
    panner.setPosition(0, 0.1, -1.4);
    var dry = ctx.createGain();
    dry.gain.value = 1;
    air.connect(panner);
    panner.connect(dry);
    dry.connect(comp);

    // wet path: a soft hall behind the voice
    var verb = ctx.createConvolver();
    verb.buffer = impulse(ctx, 2.6, 2.4);
    var verbHp = ctx.createBiquadFilter();
    verbHp.type = 'highpass';
    verbHp.frequency.value = 500;
    var wet = ctx.createGain();
    wet.gain.value = 0.07;
    panner.connect(verbHp);
    verbHp.connect(verb);
    verb.connect(wet);
    wet.connect(comp);

    comp.connect(master);
    master.connect(ctx.destination);

    graph = { input: input, panner: panner, master: master };

    // slow orbit around the head: an arc in front, never behind, so the words stay forward and intelligible
    var t0 = performance.now();
    (function orbit() {
      var t = (performance.now() - t0) / 1000;
      var az = Math.sin(t * 0.14) * 0.32; // radians, about +-18 degrees: wide moves dull the words
      var el = Math.sin(t * 0.1) * 0.06;
      var r = 1.4;
      panner.positionX && (panner.positionX.value = Math.sin(az) * r);
      panner.positionY && (panner.positionY.value = Math.sin(el) * r + 0.1);
      panner.positionZ && (panner.positionZ.value = -Math.cos(az) * r);
      requestAnimationFrame(orbit);
    })();
    return true;
  }

  function load(n) {
    if (buffers[n]) return buffers[n];
    buffers[n] = fetch(BASE + 'voice-' + n + '.mp3')
      .then(function (r) { return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { ctx.decodeAudioData(a, ok, no); }); })
      .catch(function () { buffers[n] = null; return null; });
    return buffers[n];
  }

  function muted() {
    var b = document.querySelector('.js-audio-button');
    return !!b && !/\bunmuted\b/.test(b.className) && /\bmuted\b/.test(b.className);
  }

  function stop() {
    if (!current) return;
    try {
      var g = current.gain;
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      current.src.stop(ctx.currentTime + 0.45);
    } catch (e) {}
    current = null;
  }

  function play(n) {
    if (muted()) return;
    if (!ctx && !build()) return;
    if (ctx.state === 'suspended') ctx.resume();
    Promise.resolve(load(n)).then(function (buf) {
      if (!buf) return;
      stop();
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(1.15, ctx.currentTime + 0.6);
      src.connect(g);
      g.connect(graph.input);
      src.start(ctx.currentTime + 0.25);
      current = { src: src, gain: g };
      src.onended = function () { if (current && current.src === src) current = null; };
    });
  }

  // follow the subtitle lines: when the first line of a chapter becomes visible, speak that chapter
  function watch() {
    var box = document.querySelector('.js-subtitles');
    if (!box) return void setTimeout(watch, 500);
    var lines = box.children;
    (function tick() {
      for (var k = 0; k < STARTS.length; k++) {
        var el = lines[STARTS[k]];
        if (!el) continue;
        var vis = parseFloat(getComputedStyle(el).opacity) > 0.4;
        if (vis && !played[k]) { played[k] = true; play(k + 1); }
        if (!vis && played[k] && parseFloat(getComputedStyle(el).opacity) < 0.02 && k === STARTS.length - 1) { /* keep */ }
      }
      requestAnimationFrame(tick);
    })();
    // restarting the experience speaks every chapter again
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('[class*="restart"], .js-restart')) { played = {}; stop(); }
    }, true);
  }

  // browsers only start sound after a click: prepare the audio on the first one (the Enter button)
  function unlock() {
    if (started) return;
    started = true;
    if (!ctx) build();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    for (var n = 1; n <= STARTS.length; n++) load(n);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, unlock, { once: true, capture: true }); });

  // sound button muted: fade the voice out
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('.js-audio-button')) setTimeout(function () { if (muted()) stop(); }, 50);
  }, true);

  watch();
})();
