import { useEffect, useRef, useState } from 'react';

/*
 * The site's music on the plain pages (home, Our Clients): the M Prime theme from /assets/audio/audio.webm, the same
 * file and segments the Welcome page plays (public/welcome/js/music.js): the entry sweep, then the theme looped.
 * It starts on its own as soon as the browser allows sound. Browsers hold sound back until the visitor has clicked,
 * tapped or pressed a key on the site, so on a first visit it starts on that first touch. The round button turns it
 * off and on, and the choice is remembered (the same key as the Welcome page's sound button).
 */
const SRC = '/assets/audio/audio.webm';
const SEG = { sweep: [48.8, 5.295], loop: [68.2, 12.8] } as const;
const KEY = 'mp-residence-sound';
const VOL = 0.85;

type AC = AudioContext;
const eng = {
  ctx: null as AC | null,
  master: null as GainNode | null,
  buf: null as AudioBuffer | null,
  loading: null as Promise<AudioBuffer | null> | null,
  started: false,
  on: true,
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
function voice(seg: readonly [number, number], at: number, loop: boolean, vol: number) {
  const ctx = eng.ctx!, s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = eng.buf; g.gain.value = vol; s.connect(g); g.connect(eng.master!);
  if (loop) { s.loop = true; s.loopStart = seg[0]; s.loopEnd = seg[0] + seg[1]; s.start(at, seg[0]); } else s.start(at, seg[0], seg[1]);
  return g;
}
/** the sweep first, then the theme rising in as it fades (never two pieces on top of each other) */
async function begin() {
  if (!ensure() || eng.started) return;
  if (eng.ctx!.state === 'suspended') { try { await eng.ctx!.resume(); } catch { /* not allowed yet */ } }
  if (eng.ctx!.state !== 'running') return;
  await load();
  if (!eng.buf || eng.started) return;
  eng.started = true;
  const t = eng.ctx!.currentTime + 0.05;
  const sweep = voice(SEG.sweep, t, false, 0.7);
  sweep.gain.setValueAtTime(0.7, t + 4.1); sweep.gain.linearRampToValueAtTime(0, t + 5.2);
  const theme = voice(SEG.loop, t + 4.3, true, 0);
  theme.gain.setValueAtTime(0, t + 4.3); theme.gain.linearRampToValueAtTime(VOL, t + 6.3);
  level(eng.on ? 1 : 0, 0.4);
}

export default function SiteMusic({ right = 'calc(var(--gut, 24px) + 70px)' }: { right?: string }) {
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
    const tryStart = () => { if (eng.on) begin().then(tick); };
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
    return () => {
      evs.forEach((n) => window.removeEventListener(n, first, true));
      document.removeEventListener('visibilitychange', vis);
      level(0, 0.4);
    };
  }, []);

  const toggle = () => {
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
      className={`smu${playing ? ' is-on' : ''}`}
      style={{ right }}
      aria-label={on ? 'Turn the music off' : 'Turn the music on'}
      aria-pressed={on}
      onClick={toggle}
    >
      <span className="smu-bars" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--k': i } as React.CSSProperties} />)}
      </span>
      <style jsx>{`
        .smu { position: fixed; bottom: var(--gut, 24px); z-index: 40; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: #111; color: #edeee5; cursor: pointer; display: grid; place-items: center; transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
        .smu:hover { transform: scale(1.08); }
        .smu:focus-visible { outline: 2px solid #efded9; outline-offset: 3px; }
        .smu-bars { display: flex; align-items: center; gap: 2.5px; height: 14px; }
        .smu-bars i { display: block; width: 2px; height: 2px; border-radius: 1px; background: currentColor; transition: height 0.4s; }
        .smu.is-on .smu-bars i { animation: smu-eq 1.1s ease-in-out infinite alternate; animation-delay: calc(var(--k) * -0.27s); }
        @keyframes smu-eq { 0% { height: 3px; } 50% { height: 14px; } 100% { height: 6px; } }
        @media (prefers-reduced-motion: reduce) { .smu.is-on .smu-bars i { animation: none; height: 9px; } }
        :global(html.hm-loading) .smu { opacity: 0; pointer-events: none; }
      `}</style>
    </button>
  );
}
