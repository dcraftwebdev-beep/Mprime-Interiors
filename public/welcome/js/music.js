/*
 * The site's music for the Welcome page: the M Prime World theme from /assets/audio/audio.webm (the same file and the
 * same segments the old Welcome gate and the World page use, public/assets/scripts/welcome-gate.js).
 *   static: the entry sweep, 48.8 s for 5.295 s
 *   loop:   the theme, 68.2 s for 12.8 s, looped
 * Browsers only let sound start from a click, so unlock() is called from the Step inside click.
 */
const SRC = '/assets/audio/audio.webm';
const SEG = { static: [48.8, 5.295], loop: [68.2, 12.8] };
const KEY = 'mp-residence-sound';
const VOL = 0.85;

let ctx = null, master = null, buf = null, decoding = null, fetched = null, started = false;
let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

const prefetch = () => fetched || (fetched = fetch(SRC).then((r) => r.arrayBuffer()).catch(() => null));

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  return true;
}
function ready() {
  if (!decoding) decoding = prefetch().then((raw) => (raw && ensure() ? new Promise((res) => ctx.decodeAudioData(raw.slice(0), res, () => res(null))) : null)).then((b) => (buf = b));
  return decoding;
}
function level(to, sec) {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(to, t + sec);
}
function voice(name, at, loop, vol) {
  const s = ctx.createBufferSource(), v = ctx.createGain(), seg = SEG[name];
  s.buffer = buf; v.gain.value = vol; s.connect(v); v.connect(master);
  if (loop) { s.loop = true; s.loopStart = seg[0]; s.loopEnd = seg[0] + seg[1]; s.start(at, seg[0]); } else s.start(at, seg[0], seg[1]);
  return v;
}

export const music = {
  get on() { return on; },
  prefetch,
  /** from the first click: the sweep at once, then the theme rising in as the sweep ends */
  async start() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    await ready();
    if (!buf || started) return;
    started = true;
    const t = ctx.currentTime + 0.05;
    // one at a time: the sweep plays, eases away over its last second, and the theme rises in as it goes (no two pieces of music on top of each other)
    const sweep = voice('static', t, false, 0.7);
    sweep.gain.setValueAtTime(0.7, t + 4.1); sweep.gain.linearRampToValueAtTime(0, t + 5.2);
    const theme = voice('loop', t + 4.3, true, 0);
    theme.gain.setValueAtTime(0, t + 4.3); theme.gain.linearRampToValueAtTime(VOL, t + 6.3);
    level(on ? 1 : 0, 0.4);
  },
  toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
    if (on && ctx && ctx.state === 'suspended') ctx.resume();
    if (started) level(on ? 1 : 0, 0.6);           // before Step inside it only remembers the choice: music starts on that click
    return on;
  },
  /** quiet while the page is hidden, back when it returns */
  fade(to, sec = 0.8) { if (started) level(on ? to : 0, sec); },
};
