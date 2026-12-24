import { useEffect, useRef, useState } from 'react';

/*
 * The site's music on the plain pages (home, Our Clients): the M Prime theme from /assets/audio/audio.webm, the same
 * file the Welcome page plays (public/welcome/js/music.js); here only the theme, looped.
 * It starts on its own as soon as the browser allows sound. Browsers hold sound back until the visitor has clicked,
 * tapped or pressed a key on the site, so on a first visit it starts on that first touch. The round button turns it
 * off and on, and the choice is remembered (the same key as the Welcome page's sound button).
 */
// only the looped part of the theme (68.2 s to 81 s of audio.webm, cut with half a second either side): 180 KB
// instead of the whole 950 KB file
const SRC = '/assets/audio/theme-loop.webm';
const SEG = { loop: [0.5, 12.8] } as const;
const KEY = 'mp-residence-sound';
const VOL = 0.85;
// where the loop had got to when the last page closed, so the next page carries on from there
const POS = 'mp-music-pos';

type AC = AudioContext;
const eng = {
  ctx: null as AC | null,
  master: null as GainNode | null,
  buf: null as AudioBuffer | null,
  loading: null as Promise<AudioBuffer | null> | null,
  started: false,
  on: true,
  t0: 0, // the context time the loop started from its beginning
};

function ensure() {
  if (eng.ctx) return true;
  const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return false;
  eng.ctx = new C();
  eng.master = eng.ctx.createGain();
  eng.master.gain.value = 0;
  eng.master.connect(eng.ctx.destination);
  return true;
}
function load() {
  if (!eng.loading) {
    eng.loading = fetch(SRC)
      .then((r) => r.arrayBuffer())
      .then((raw) => (ensure() ? new Promise<AudioBuffer | null>((res) => eng.ctx!.decodeAudioData(raw, res, () => res(null))) : null))
      .catch(() => null)
      .then((b) => (eng.buf = b));
  }
  return eng.loading;
}
function level(to: number, sec: number) {
  const { ctx, master } = eng;
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(to, t + sec);
}
function voice(seg: readonly [number, number], at: number, loop: boolean, vol: number, off = 0) {
  const ctx = eng.ctx!, s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = eng.buf; g.gain.value = vol; s.connect(g); g.connect(eng.master!);
  if (loop) { s.loop = true; s.loopStart = seg[0]; s.loopEnd = seg[0] + seg[1]; s.start(at, seg[0] + off); } else s.start(at, seg[0], seg[1]);
  return g;
}
/** the theme, looped */
async function begin() {
  if (!ensure() || eng.started) return;
  if (eng.ctx!.state === 'suspended') { try { await eng.ctx!.resume(); } catch { /* not allowed yet */ } }
  if (eng.ctx!.state !== 'running') return;
  await load();
  if (!eng.buf || eng.started) return;
  eng.started = true;
  // the theme alone, rising in (the entry sweep is the same melody, so with the two overlapping it sounded doubled)
  const t = eng.ctx!.currentTime + 0.05;
  // coming from another page of the site a moment ago: carry on where it was, with only a short fade in
  let off = 0, fade = 2.5;
  try {
    const p = JSON.parse(sessionStorage.getItem(POS) || 'null') as { off: number; at: number } | null;
    if (p && Date.now() - p.at < 60000) { off = (p.off + (Date.now() - p.at) / 1000) % SEG.loop[1]; fade = 0.8; }
  } catch { /* storage blocked */ }
  eng.t0 = t - off;
  const theme = voice(SEG.loop, t, true, 0, off);
  theme.gain.setValueAtTime(0, t); theme.gain.linearRampToValueAtTime(VOL, t + fade);
  level(eng.on ? 1 : 0, 0.4);
}

export default function SiteMusic() {
  const [on, setOn] = useState(true);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      eng.on = localStorage.getItem(KEY) !== 'off' && !sessionStorage.getItem('mp-audio-off');
    } catch { /* storage blocked */ }
    setOn(eng.on);
    load();
    const tick = () => setPlaying(eng.started && eng.on);
    // on home the theme waits for the loader to lift (html.hm-loading), then starts as it goes; a touch during the
    // loader only unlocks the sound, so it can start the moment the page is in
    const html = document.documentElement;
    const loading = () => html.classList.contains('hm-loading');
    const tryStart = () => {
      if (!eng.on) return;
      if (loading()) { if (ensure() && eng.ctx!.state === 'suspended') eng.ctx!.resume().catch(() => {}); return; }
      begin().then(tick);
    };
    const mo = new MutationObserver(() => { if (!loading() && !eng.started) tryStart(); });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    // at once (a browser that already allows sound on this site), then on the first touch of the page
    tryStart();
    const evs = ['pointerdown', 'keydown', 'touchend'] as const;
    const first = (e: Event) => {
      if (root.current && e.target instanceof Node && root.current.contains(e.target)) return; // the button handles itself
      tryStart();
      if (eng.started) evs.forEach((n) => window.removeEventListener(n, first, true));
    };
    evs.forEach((n) => window.addEventListener(n, first, true));
    // quiet while the tab is hidden, back when it returns
    const vis = () => { if (eng.started) level(document.hidden || !eng.on ? 0 : 1, 0.8); };
    document.addEventListener('visibilitychange', vis);
    // leaving for another page: note where the loop is, so that page picks the music up from the same place
    const save = () => {
      if (!eng.started || !eng.on || !eng.ctx) return;
      try { sessionStorage.setItem(POS, JSON.stringify({ off: (eng.ctx.currentTime - eng.t0) % SEG.loop[1], at: Date.now() })); } catch { /* storage blocked */ }
    };
    addEventListener('pagehide', save);
    return () => {
      removeEventListener('pagehide', save);
      mo.disconnect();
      evs.forEach((n) => window.removeEventListener(n, first, true));
      document.removeEventListener('visibilitychange', vis);
      level(0, 0.4);
    };
  }, []);

  const toggle = () => {
    // on, but the browser has kept it silent (no click on the page yet): this click starts it instead of switching it off
    if (eng.on && !eng.started) { begin().then(() => setPlaying(eng.started && eng.on)); return; }
    eng.on = !eng.on;
    try {
      localStorage.setItem(KEY, eng.on ? 'on' : 'off');
      if (eng.on) sessionStorage.removeItem('mp-audio-off');
    } catch { /* storage blocked */ }
    setOn(eng.on);
    if (eng.on && !eng.started) begin().then(() => setPlaying(eng.started && eng.on));
    else { level(eng.on ? 1 : 0, 0.6); setPlaying(eng.started && eng.on); }
  };

  return (
    <button
      ref={root}
      type="button"
      className={`smu${playing ? ' is-on' : on ? ' is-wait' : ''}`}
      aria-label={on && !playing ? 'Play the music' : on ? 'Turn the music off' : 'Turn the music on'}
      aria-pressed={on}
      onClick={toggle}
    >
      <span className="smu-bars" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--k': i } as React.CSSProperties} />)}
      </span>
      <style jsx>{`
        .smu { position: fixed; left: 2rem; bottom: 2rem; z-index: 60; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: #111; color: #edeee5; cursor: pointer; display: grid; place-items: center; transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
        .smu:hover { transform: scale(1.08); }
        .smu:focus-visible { outline: 2px solid #efded9; outline-offset: 3px; }
        .smu-bars { display: flex; align-items: center; gap: 2.5px; height: 14px; }
        .smu-bars i { display: block; width: 2px; height: 2px; border-radius: 1px; background: currentColor; transition: height 0.4s; }
        .smu.is-on .smu-bars i { animation: smu-eq 1.1s ease-in-out infinite alternate; animation-delay: calc(var(--k) * -0.27s); }
        @keyframes smu-eq { 0% { height: 3px; } 50% { height: 14px; } 100% { height: 6px; } }
        /* on but still silent (the browser waits for a first click): a soft ring and a small "tap for sound" */
        .smu.is-wait::before { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 1px solid #edeee5; animation: smu-ring 1.8s ease-out infinite; pointer-events: none; }
        .smu.is-wait::after { content: 'Tap for sound'; position: absolute; left: 0; bottom: calc(100% + 10px); white-space: nowrap; padding: 7px 11px; border-radius: 999px; background: #111; color: #edeee5;
          font: 500 10px/1 'Hanken Grotesk', system-ui, sans-serif; letter-spacing: 0.16em; text-transform: uppercase; pointer-events: none; animation: smu-tip 0.6s cubic-bezier(0.16, 1, 0.3, 1) 1.2s both; }
        @keyframes smu-ring { from { transform: scale(1); opacity: 0.8; } to { transform: scale(1.7); opacity: 0; } }
        @keyframes smu-tip { from { opacity: 0; transform: translateY(6px); } }
        @media (prefers-reduced-motion: reduce) { .smu.is-on .smu-bars i { animation: none; height: 9px; } .smu.is-wait::before { animation: none; opacity: 0; } }
        @media (max-width: 767px) { .smu { left: 1.5rem; bottom: 1.5rem; } }
        :global(html.hm-loading) .smu { opacity: 0; pointer-events: none; }
      `}</style>
    </button>
  );
}
