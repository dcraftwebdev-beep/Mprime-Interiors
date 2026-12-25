/*
 * Narration for The Symphony of Spaces: M Prime's own voice-over, in step with what is on screen.
 *
 * Clips live in voice/lines/ as .wav or .mp3 (VoiceLabs in ChatGPT, or scripts/make-voice.mjs, or recorded by hand with the same names):
 *   intro.mp3                 "M Prime Interiors presents. The Symphony of Spaces." when the experience starts
 *   title-chapter-one.mp3 ... each chapter's name, when its title card appears
 *   chapter-1-1.mp3 ...       each subtitle line, starting exactly with its line (the scene asks the sound player for
 *                             sfx.chapter-1-1 and so on at the moment it shows that line)
 *   end.mp3                   "The End.", when the closing card appears
 * The sound player's own narration clips are the original experience's narrator, saying other words, so they are never
 * played. A clip that is not there yet stays silent, so the voice never says something other than the screen.
 * While the voice speaks, the music dips well under it, then comes back up.
 * The voice plays clean, exactly as recorded, like a film or advert voice-over, and follows the page's own sound button.
 */
(function () {
  var BASE = '/symphony-of-spaces/voice/lines/';
  var V = '?v=16'; // change when the clips change, so browsers do not keep playing earlier copies
  var LINES = ['chapter-1-1', 'chapter-1-2', 'chapter-1-3', 'chapter-1-4', 'chapter-2-1', 'chapter-2-2', 'chapter-2-3',
    'chapter-2-4', 'chapter-3-1', 'chapter-3-2', 'chapter-4-1', 'chapter-4-2', 'outro-1', 'outro-2'];
  var TITLES = ['chapter-one', 'chapter-two-one', 'chapter-three', 'chapter-four-one'];
  var ALL = ['intro', 'end'].concat(TITLES.map(function (t) { return 'title-' + t; }), LINES);
  var MUSIC = 0.8, MUSIC_UNDER = 0.28;
  // The clips are made calm and slow by ElevenLabs itself (pauses in the text, a steady read), so they play exactly as
  // made: normal rate, no processing.
  var RATE = 1;

  var ctx = null, input = null, buffers = {}, current = null, A = null, duckTimer = 0, started = false, queue = [];

  // The clips are studio clean (ElevenLabs), so the voice plays exactly as recorded: no echo, no tone shaping, no
  // compression (an echo built from noise left a faint hiss after every line). Only a little gain, which keeps the
  // loudest clip just under full scale (its peak is about 0.78).
  function build() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    input = ctx.createGain();
    input.gain.value = 1.2;
    input.connect(ctx.destination);
    return true;
  }

  function load(name) {
    if (buffers[name] !== undefined) return buffers[name];
    // each clip may be MP3 (scripts/make-voice.mjs) or WAV (VoiceLabs)
    buffers[name] = fetch(BASE + name + '.mp3' + V)
      .then(function (r) { return r.ok ? r : fetch(BASE + name + '.wav' + V); })
      .then(function (r) { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .then(function (a) { return new Promise(function (ok, no) { ctx.decodeAudioData(a, ok, no); }); })
      .catch(function () { return null; }); // not recorded yet: stays silent
    return buffers[name];
  }

  function muted() {
    var b = document.querySelector('.js-audio-button');
    return !!b && !/\bunmuted\b/.test(b.className) && /\bmuted\b/.test(b.className);
  }

  function music(to, sec) {
    if (!A || !A.activeSounds || !A.activeSounds['sfx.bg']) return;
    try { A.fadeTo({ key: 'sfx.bg', to: to, duration: sec }); } catch (e) {}
  }
  function duck() { clearTimeout(duckTimer); music(MUSIC_UNDER, 0.6); }
  function unduck() { clearTimeout(duckTimer); duckTimer = setTimeout(function () { if (!current) music(MUSIC, 1.6); }, 700); }

  function stop(fast) {
    queue = [];
    if (!current) return;
    var c = current;
    current = null;
    try {
      var t = ctx.currentTime, d = fast ? 0.15 : 0.4;
      c.gain.gain.cancelScheduledValues(t);
      c.gain.gain.setValueAtTime(c.gain.gain.value, t);
      c.gain.gain.linearRampToValueAtTime(0, t + d);
      c.src.stop(t + d + 0.05);
    } catch (e) {}
    unduck();
  }

  // a clip that arrives while another is speaking waits for it (titles and the intro, and lines up to 1.5 s), so no
  // word is cut off; a line that would wait longer replaces it, so the voice never falls behind the screen
  function speak(name, patient) {
    if (muted()) return;
    if (!ctx && !build()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (current && (patient || current.left() < 1.5)) { queue.push(name); return; }
    say(name);
  }
  function next() {
    if (queue.length) say(queue.shift());
    else unduck();
  }
  function say(name) {
    Promise.resolve(load(name)).then(function (buf) {
      if (muted()) return;
      if (!buf) { if (!current) next(); return; }
      if (current) { var c = current; current = null; try { c.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05); c.src.stop(ctx.currentTime + 0.25); } catch (e) {} }
      var src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
      src.buffer = buf;
      src.playbackRate.value = RATE;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + 0.06);
      src.connect(g);
      g.connect(input);
      src.start(t + 0.05);
      var ends = t + 0.05 + buf.duration / RATE;
      var me = { src: src, gain: g, left: function () { return ends - ctx.currentTime; } };
      current = me;
      duck();
      src.onended = function () { if (current === me) { current = null; next(); } };
    });
  }

  // take over the sound player's narration requests: each line plays its M Prime clip instead
  function hook() {
    var S = window.__mpStore;
    if (!S || !S.Audio || typeof S.Audio.play !== 'function') return void setTimeout(hook, 200);
    A = S.Audio;
    if (A.__mpVoice) return;
    A.__mpVoice = true;
    var play = A.play;
    A.play = function (o) {
      var m = o && typeof o.key === 'string' && /^sfx\.((chapter-\d-\d)|(outro-\d))$/.exec(o.key);
      if (m) { speak(m[1], false); return; }
      var r = play.apply(this, arguments);
      if (o && o.key === 'sfx.bg') {
        // the experience has started: its name, then the music at its usual level under the voice
        speak('intro', true);
        setTimeout(function () { music(current ? MUSIC_UNDER : MUSIC, 0.8); }, 50);
      }
      return r;
    };
  }
  hook();

  // chapter title cards and the closing card: speak their names as they appear
  var shown = {};
  function visible(el) {
    if (!el) return false;
    var cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.5;
  }
  setInterval(function () {
    if (!started) return;
    var cards = document.querySelectorAll('.js-chapter-title-card');
    for (var i = 0; i < cards.length; i++) {
      var id = cards[i].dataset.chapter, v = visible(cards[i]);
      if (v && !shown[id] && TITLES.indexOf(id) >= 0) speak('title-' + id, true);
      shown[id] = v;
    }
    var end = visible(document.querySelector('.js-symphony-outro'));
    if (end && !shown.end) speak('end', true);
    shown.end = end;
  }, 150);

  // browsers only start sound after a click: prepare the voice on the first one (the Enter button)
  function unlock() {
    if (started) return;
    started = true;
    if (!ctx) build();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (ctx) ALL.forEach(load);
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, unlock, { once: true, capture: true }); });

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    // jumping to another chapter, skipping or restarting: the voice stops
    if (t.closest('.js-chapter-selector, [class*="restart"], .js-restart, [class*="skip"]')) stop(true);
    if (t.closest('.js-audio-button')) setTimeout(function () { if (muted()) stop(); }, 50);
  }, true);

  // The music track's last part (about 117 s to the end of its 151 s loop) has a crackling texture recorded into it,
  // and it falls under chapter 4 and the ending. That part is never played: when the music reaches it, the music
  // fades out for a moment and carries on from a calm earlier passage (58 s), then fades back in.
  var CRACKLE_FROM = 116.5, CALM_FROM = 58, skipping = false;
  setInterval(function () {
    var H = window.Howler;
    if (!started || skipping || !A || !H || !H.masterGain) return;
    var id = A.activeSounds && A.activeSounds['sfx.bg'], pos = -1;
    try { if (id !== undefined) pos = A.sprites.sfx.seek(id); } catch (e) { return; }
    if (typeof pos !== 'number' || pos < CRACKLE_FROM) return;
    skipping = true;
    var g = H.masterGain.gain, c = H.ctx, now = c.currentTime, level = g.value || 1;
    g.cancelScheduledValues(now);
    g.setValueAtTime(level, now);
    g.linearRampToValueAtTime(0.0001, now + 0.9);
    setTimeout(function () {
      try { A.sprites.sfx.seek(CALM_FROM, id); } catch (e) {}
      var t = c.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(0.0001, t);
      g.linearRampToValueAtTime(level, t + 1.6);
      setTimeout(function () { skipping = false; }, 1800);
    }, 950);
  }, 250);
})();
