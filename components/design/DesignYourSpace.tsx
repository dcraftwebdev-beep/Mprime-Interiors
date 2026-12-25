import { useCallback, useEffect, useRef, useState } from 'react';
import ImageCompare from '../ui/image-compare';
import Roll from '../standalone/Roll';
import NavBar from '../standalone/NavBar';
import { ProjectGround, RiseText, usePeel } from '../standalone/ProjectLook';
import styles from './designYourSpace.module.css';

/**
 * Design your space: a visitor uploads a photo of their room, answers a few questions (room, style, palette, light, and
 * more under Advanced), and Google Gemini redraws the room (pages/api/redesign.ts). The result opens in the same
 * before/after divider as "From sketch to space" on Our Clients, under a project-card caption. They can then change
 * something ("add more plants"), ask about the design ("what would this cost?"), go back to earlier versions, download
 * the picture or book a designer.
 */

const ROOMS = ['Living room', 'Bedroom', 'Kitchen', 'Dining room', 'Home office', 'Bathroom', 'Kids room', 'Pooja room', 'Balcony', 'Office', 'Cafe', 'Hotel room'];
const STYLES = [
  { name: 'Warm minimal', tone: ['#efe6d8', '#cdb89a', '#8c7258'] },
  { name: 'Modern Indian', tone: ['#e9d2b0', '#b0703c', '#5d3a22'] },
  { name: 'Japandi', tone: ['#ece6dc', '#bfae94', '#55504a'] },
  { name: 'Contemporary luxe', tone: ['#efe9e2', '#9a7a5a', '#2c2420'] },
  { name: 'Mid-century', tone: ['#e8c87a', '#8a6a3a', '#5a6b4a'] },
  { name: 'Coastal', tone: ['#f2eee6', '#c9b79c', '#7f9aa3'] },
  { name: 'Industrial', tone: ['#bdb7ae', '#6e655c', '#2b2724'] },
  { name: 'Classic', tone: ['#efe4d0', '#9b7b55', '#4a3424'] },
];
const PALETTES = [
  { name: 'Sand and cream', tone: ['#f4ecdf', '#dcc7a6', '#a88a63'] },
  { name: 'Terracotta', tone: ['#e9cdb4', '#c0703f', '#7a3a22'] },
  { name: 'Sage and stone', tone: ['#e6e4da', '#a9b39a', '#6e7466'] },
  { name: 'Plum and ochre', tone: ['#f1e8da', '#c79a3e', '#5e2e46'] },
  { name: 'Charcoal and walnut', tone: ['#d9d2c8', '#6b4a32', '#2d2a28'] },
  { name: 'Designer picks', tone: ['#efe7dc', '#c9b8a4', '#9a6a3e'] },
];
const MOODS = ['Morning light', 'Golden hour', 'Evening glow'];
const KEEPS = [
  { id: 'strict', name: 'Keep my room', hint: 'Same walls, windows and layout' },
  { id: 'balanced', name: 'Refresh', hint: 'New floors, walls and joinery' },
  { id: 'free', name: 'Reimagine', hint: 'Free to change the layout' },
];
const BUDGETS = ['Essential', 'Premium', 'Luxury'];
const MATERIALS = ['Wood', 'Marble', 'Travertine', 'Rattan and cane', 'Brass', 'Linen', 'Terrazzo', 'Limewash', 'Concrete', 'Leather'];
const SAMPLES = [
  { src: '/assets/clients/compare/living-sketch.jpg', label: 'Living room sketch', room: 'Living room' },
  { src: '/assets/clients/compare/kitchen-sketch.jpg', label: 'Kitchen sketch', room: 'Kitchen' },
  { src: '/assets/clients/compare/bedroom-sketch.jpg', label: 'Bedroom sketch', room: 'Bedroom' },
];
const REFINES = ['Make it warmer', 'Add more plants', 'Lighter wood', 'Add a statement light', 'More storage'];
const QUESTIONS = ['What would this cost?', 'Which materials are these?', 'How long would it take?', 'Will it suit our climate?'];

type Photo = { src: string; mime: string; w: number; h: number };
type Version = { id: number; image: string; summary: string; note: string };
type QA = { q: string; a: string };

// shrink a photo to at most 1600px on the long side, as a JPEG, so it travels quickly
function readPhoto(file: Blob | string): Promise<Photo> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) return reject(new Error('canvas'));
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ src: c.toDataURL('image/jpeg', 0.88), mime: 'image/jpeg', w, h });
      if (typeof file !== 'string') URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error('read'));
    img.src = typeof file === 'string' ? file : URL.createObjectURL(file);
  });
}

function fmtSize(b: number) {
  return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
}

const Arrow = () => (
  <svg className={styles.arrow} viewBox="0 0 20 20" aria-hidden="true">
    <path d="M.4 2.6l13.8 13.8H1.5v3.2h18.1V1.5h-3.2v12.7L2.6.4.4 2.6z" />
  </svg>
);
const Swatch = ({ tone }: { tone: string[] }) => (
  <span className={styles.swatch} aria-hidden="true">
    {tone.map((t) => <span key={t} style={{ background: t }} />)}
  </span>
);

// inEngine: mounted inside the 3D site (components/engine/EnginePageMount.tsx), whose own header stands in for NavBar
export default function DesignYourSpace({ inEngine = false }: { inEngine?: boolean } = {}) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [room, setRoom] = useState('Living room');
  const [style, setStyle] = useState('Warm minimal');
  const [palette, setPalette] = useState('Designer picks');
  const [mood, setMood] = useState('Morning light');
  const [keep, setKeep] = useState('strict');
  const [budget, setBudget] = useState('Premium');
  const [materials, setMaterials] = useState<string[]>([]);
  const [keepFurniture, setKeepFurniture] = useState(false);
  const [notes, setNotes] = useState('');
  const [versions, setVersions] = useState<Version[]>([]);
  const [current, setCurrent] = useState<number | null>(null);
  const [busy, setBusy] = useState<'' | 'design' | 'refine' | 'ask'>('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'refine' | 'ask'>('refine');
  const [input, setInput] = useState('');
  const [answers, setAnswers] = useState<QA[]>([]);
  const [drag, setDrag] = useState(false);
  // the upload sequence: idle, the photo dropping into the folder (in), being read (reading), done
  const [stage, setStage] = useState<'idle' | 'in' | 'reading' | 'done'>('idle');
  const [incoming, setIncoming] = useState<Photo | null>(null);
  const [pct, setPct] = useState(0);
  const [incomingMeta, setIncomingMeta] = useState({ name: '', size: 0 });
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((x) => clearTimeout(x)), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  usePeel();

  const shown = versions.find((v) => v.id === current) || null;
  const ratio = photo ? photo.w + ' / ' + photo.h : '3 / 2';

  const load = useCallback(async (file: Blob | string, sampleRoom?: string) => {
    setError('');
    if (typeof file !== 'string') {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError('Please choose a JPG, PNG or WebP photo. iPhone HEIC photos can be shared as JPG from the Photos app.');
      if (file.size > 15 * 1024 * 1024) return setError('That photo is over 15 MB. Please choose a smaller one.');
    }
    try {
      const p = await readPhoto(file);
      const open = () => {
        setPhoto(p);
        setVersions([]);
        setCurrent(null);
        setAnswers([]);
        setStage('idle');
        setIncoming(null);
        if (sampleRoom) setRoom(sampleRoom);
      };
      if (photo || matchMedia('(prefers-reduced-motion: reduce)').matches) return open();
      const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
      setIncomingMeta(typeof file === 'string'
        ? { name: file.split('/').pop() || 'room.jpg', size: Math.round(p.src.length * 0.75) }
        : { name: (file as File).name || 'room.jpg', size: file.size });
      setIncoming(p);
      setPct(0);
      setStage('in');
      at(60, () => setStage('reading'));
      // the bar fills while the photo is prepared
      const t0 = performance.now() + 150;
      const tick = () => {
        const k = Math.min(1, Math.max(0, (performance.now() - t0) / 1300));
        setPct(Math.round((1 - Math.pow(1 - k, 3)) * 100));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      at(1550, () => setStage('done'));
      at(2200, open);
    } catch {
      setError('That photo could not be opened. Please try another one.');
    }
  }, [photo]);

  function cancelUpload() {
    timers.current.forEach((x) => clearTimeout(x));
    timers.current = [];
    setIncoming(null);
    setStage('idle');
    setPct(0);
  }

  // paste a photo straight in
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = Array.from(e.clipboardData?.files || []).find((x) => x.type.startsWith('image/'));
      if (f) load(f);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [load]);

  async function call(body: Record<string, unknown>) {
    const res = await fetch('/api/redesign/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.ok === false) throw new Error(json.message || 'Something went wrong. Please try again.');
    return json;
  }

  async function design(refine?: string) {
    if (!photo || busy) return;
    setError('');
    setBusy(refine ? 'refine' : 'design');
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try {
      // a change is made to the design on screen; a new design always starts from the visitor's own photo
      const base = refine && shown ? shown.image : photo.src;
      const json = await call({
        mode: 'design',
        image: base,
        mime: base.slice(5, base.indexOf(';')) || photo.mime,
        room, style, palette, mood, keep, budget, materials, keepFurniture, notes,
        refine: refine || '',
      });
      const v = { id: ++seq.current, image: json.image, summary: json.summary, note: json.note || '' };
      setVersions((list) => [...list, v]);
      setCurrent(v.id);
      if (refine) setInput('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  }

  async function ask(q: string) {
    if (!shown || !q.trim() || busy) return;
    setError('');
    setBusy('ask');
    try {
      const json = await call({ mode: 'ask', image: shown.image, mime: shown.image.slice(5, shown.image.indexOf(';')), question: q.trim(), summary: shown.summary });
      setAnswers((list) => [...list, { q: q.trim(), a: json.answer }]);
      setInput('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  }

  function submitFollow(e: React.FormEvent) {
    e.preventDefault();
    if (tab === 'refine') design(input.trim());
    else ask(input);
  }

  function toggleMaterial(m: string) {
    setMaterials((list) => (list.includes(m) ? list.filter((x) => x !== m) : list.length >= 4 ? list : [...list, m]));
  }

  const roomName = 'Your ' + room.toLowerCase();

  return (
    <main className={styles.page}>
      <ProjectGround />
      {!inEngine && <NavBar tone="light" current="/design-your-space/" />}

      {/* the head, as on a project page: the client line, the two-part title and the words on the right */}
      <header className={styles.head}>
        <p className={styles.kicker}>You &amp; Us</p>
        <h1 className={styles.titles}>
          <RiseText className={styles.serifLine} text="AI Studio/" delay={0.25} />
          <RiseText className={styles.sansLine} text="Design your space" delay={0.25} />
        </h1>
        <p className={styles.words}>
          <RiseText className={styles.sansLine} text="Your room," delay={0.25} />
          <RiseText className={styles.serifLine} text="reimagined" delay={0.55} />
        </p>
      </header>

      {/* the overview row, as "Project Overview" with Services and the facts */}
      <section className={styles.overview} aria-label="How it works">
        <div className={styles.overviewText} dom2webgl="c:TextReveal" style={{ visibility: 'visible' }} suppressHydrationWarning>
          <h2 className={styles.label}>How it works</h2>
          <p className={styles.big}>Upload a photo of your room, tell us how you want to live in it, and see it designed in about a minute. Drag across to compare, ask our designer anything, and keep refining until it feels like home.</p>
        </div>
        <div className={styles.facts}>
          <div>
            <h2 className={styles.label}>Steps</h2>
            <ul className={styles.list}>
              <li>Upload a photo</li>
              <li>Choose your style</li>
              <li>Design in a minute</li>
              <li>Refine and ask</li>
            </ul>
            <a className={styles.pill} href="/contact/">Talk to a designer <Arrow /></a>
          </div>
          <div>
            {[['Time', 'About a minute'], ['Powered by', 'Google Gemini'], ['Cost', 'Free'], ['Your photo', 'Never stored']].map(([k, v]) => (
              <div key={k} className={styles.fact}>
                <h2 className={styles.label}>{k}</h2>
                <p>{v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.studio} aria-label="Design studio">
        {/* the picture: upload, then your room and the design with a divider to drag */}
        <div className={styles.stageCol} ref={stageRef}>
          {!photo ? (
            <>
              {/* the upload: a plain drop zone (icon, one line, the formats, a Browse button); once a photo is chosen a
                  file row shows it uploading, then the room opens */}
              <div data-peel="">
                <div
                  className={`${styles.drop} ${drag ? styles.dropOn : ''}`}
                  data-stage={stage}
                  onDragOver={(e) => { e.preventDefault(); if (stage === 'idle') setDrag(true); }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files?.[0]; if (f && stage === 'idle') load(f); }}
                >
                  <button type="button" className={styles.dropHit} disabled={stage !== 'idle'} onClick={() => fileRef.current?.click()} aria-label="Choose a photo of your room to upload" />
                  <span className={styles.dzIcon} aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="M7 17.5a4.5 4.5 0 01-.6-8.96 6 6 0 0111.47 1.2A3.75 3.75 0 0117.25 17.5" /><path d="M12 20v-8m0 0l-3 3m3-3l3 3" /></svg>
                  </span>
                  <p className={styles.dzTitle}>{drag ? 'Drop it here to upload.' : 'Choose a photo or drag & drop it here.'}</p>
                  <p className={styles.dzHint}>JPG, PNG or WebP, up to 15 MB. You can paste a photo too.</p>
                  <span className={styles.dzBtn} aria-hidden="true">Browse photo</span>
                </div>
                {incoming ? (
                  <div className={styles.fileRow} data-stage={stage} role="status">
                    <span className={styles.fileThumb}><img src={incoming.src} alt="" /></span>
                    <span className={styles.fileInfo}>
                      <b>{incomingMeta.name}</b>
                      <small>
                        {fmtSize((incomingMeta.size * pct) / 100)} of {fmtSize(incomingMeta.size)} ·{' '}
                        {stage === 'done' ? (
                          <span className={styles.fileDone}>Uploaded</span>
                        ) : (
                          <>
                            <i className={styles.fileSpin} aria-hidden="true" />
                            Uploading...
                          </>
                        )}
                      </small>
                      <span className={styles.fileBar}><i style={{ transform: 'scaleX(' + pct / 100 + ')' }} /></span>
                    </span>
                    <button type="button" className={styles.fileX} onClick={cancelUpload} aria-label="Cancel upload">
                      <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
                    </button>
                  </div>
                ) : null}
              </div>
              {/* or one of ours, as small project cards */}
              <div className={styles.samples}>
                <h3 className={styles.label}>Or start from one of ours</h3>
                <div className={styles.sampleGrid}>
                  {SAMPLES.map((s) => (
                    <button key={s.src} type="button" className={styles.sample} onClick={() => load(s.src, s.room)} aria-label={'Use the ' + s.label}>
                      <span className={styles.sampleImg} data-liquid="">
                        <img src={s.src} alt="" loading="lazy" />
                      </span>
                      <span className={styles.sampleCap}>
                        <span>{s.room}</span>
                        <Arrow />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <article className={styles.card}>
              <div className={styles.frame} data-peel="" data-liquid="">
                {shown ? (
                  <ImageCompare
                    key={shown.id}
                    before={<img src={photo.src} alt="Your room as it is" draggable={false} />}
                    after={<img src={shown.image} alt={'Your room designed: ' + shown.summary} draggable={false} />}
                    labels={['Your room', 'Designed']}
                    label="Your room and the design"
                    aspectRatio={ratio}
                    defaultPosition={50}
                  />
                ) : (
                  <div className={styles.still} style={{ aspectRatio: ratio }}>
                    <img src={photo.src} alt="Your room as it is" />
                    <span className={styles.chip}>Your room</span>
                  </div>
                )}
                {busy === 'design' || busy === 'refine' ? (
                  <div className={styles.working} role="status">
                    <span className={styles.scan} aria-hidden="true" />
                    <span className={styles.workingText}>{busy === 'refine' ? 'Making your change' : 'Designing your ' + room.toLowerCase()}<i>.</i><i>.</i><i>.</i></span>
                  </div>
                ) : null}
              </div>
              <div className={styles.info}>
                <span className={styles.text}>
                  <span className={styles.name}>{roomName}</span>
                  <span className={styles.meta}>{shown ? shown.summary : 'Ready to design. Choose your style on the right.'}</span>
                </span>
                <span className={styles.actions}>
                  {shown ? (
                    <a className={styles.action} href={shown.image} download={'m-prime-' + room.toLowerCase().replace(/\s+/g, '-') + '-design.png'}>Download</a>
                  ) : null}
                  <button type="button" className={styles.action} onClick={() => fileRef.current?.click()}>New photo</button>
                  <a className={styles.action} href="/contact/">Book a designer <Arrow /></a>
                </span>
                <span className={styles.rule} aria-hidden="true" />
              </div>

              {versions.length > 1 ? (
                <div className={styles.versions} aria-label="Your designs">
                  {versions.map((v, i) => (
                    <button key={v.id} type="button" data-liquid="" className={`${styles.version} ${v.id === current ? styles.versionOn : ''}`} onClick={() => setCurrent(v.id)}>
                      <img src={v.image} alt="" />
                      <span>{String(i + 1).padStart(2, '0')}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              {shown ? (
                <div className={styles.follow}>
                  <div className={styles.tabs} role="tablist">
                    <button type="button" role="tab" aria-selected={tab === 'refine'} className={tab === 'refine' ? styles.tabOn : ''} onClick={() => setTab('refine')}>Change something</button>
                    <button type="button" role="tab" aria-selected={tab === 'ask'} className={tab === 'ask' ? styles.tabOn : ''} onClick={() => setTab('ask')}>Ask about this design</button>
                  </div>
                  {tab === 'ask' && answers.length ? (
                    <div className={styles.answers} aria-live="polite">
                      {answers.map((x, i) => (
                        <div key={i} className={styles.qa}>
                          <p className={styles.q}>{x.q}</p>
                          <p className={styles.a}>{x.a}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <div className={styles.suggest}>
                    {(tab === 'refine' ? REFINES : QUESTIONS).map((s) => (
                      <button key={s} type="button" disabled={!!busy} onClick={() => (tab === 'refine' ? design(s) : ask(s))}>{s}</button>
                    ))}
                  </div>
                  <form className={styles.followForm} onSubmit={submitFollow}>
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      maxLength={tab === 'refine' ? 300 : 500}
                      placeholder={tab === 'refine' ? 'For example: swap the sofa for a sectional in olive' : 'For example: where can I get this kind of lamp?'}
                      aria-label={tab === 'refine' ? 'What would you like to change?' : 'Your question about the design'}
                    />
                    <button type="submit" disabled={!input.trim() || !!busy}>{busy === 'ask' ? 'Thinking' : tab === 'refine' ? 'Apply' : 'Ask'}</button>
                  </form>
                </div>
              ) : null}
            </article>
          )}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) load(f); e.target.value = ''; }} />
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
        </div>

        {/* the brief, written like the project pages' lists: numbered questions, the answers as words */}
        <aside className={styles.panel} aria-label="Your brief">
          <div className={styles.panelHead}>
            <h2 className={styles.label}>Your brief</h2>
            <span className={styles.label}>{photo ? 'Ready to design' : 'Add a photo first'}</span>
          </div>

          <fieldset className={styles.q}>
            <legend className={styles.qHead}><b>01</b>Which room is it?</legend>
            <div className={styles.opts}>
              {ROOMS.map((r) => (
                <button key={r} type="button" aria-pressed={room === r} className={styles.opt + (room === r ? ' ' + styles.on : '')} onClick={() => setRoom(r)}>{r}</button>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.q}>
            <legend className={styles.qHead}><b>02</b>Which style feels like you?</legend>
            <div className={styles.optsGrid}>
              {STYLES.map((s) => (
                <button key={s.name} type="button" aria-pressed={style === s.name} className={styles.opt + (style === s.name ? ' ' + styles.on : '')} onClick={() => setStyle(s.name)}>
                  <Swatch tone={s.tone} />
                  {s.name}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.q}>
            <legend className={styles.qHead}><b>03</b>Colours</legend>
            <div className={styles.palettes}>
              {PALETTES.map((p) => (
                <button key={p.name} type="button" aria-pressed={palette === p.name} aria-label={p.name} title={p.name} className={styles.paletteDot + (palette === p.name ? ' ' + styles.dotOn : '')} onClick={() => setPalette(p.name)}>
                  <Swatch tone={p.tone} />
                </button>
              ))}
            </div>
            <p className={styles.paletteName}>{palette}</p>
          </fieldset>

          <fieldset className={styles.q}>
            <legend className={styles.qHead}><b>04</b>Light</legend>
            <div className={styles.opts}>
              {MOODS.map((m) => (
                <button key={m} type="button" aria-pressed={mood === m} className={styles.opt + (mood === m ? ' ' + styles.on : '')} onClick={() => setMood(m)}>{m}</button>
              ))}
            </div>
          </fieldset>

          <details className={styles.advanced}>
            <summary><span>Advanced design</span><span className={styles.plus} aria-hidden="true" /></summary>
            <fieldset className={styles.q}>
              <legend className={styles.qHead}><b>05</b>How much can we change?</legend>
              <div className={styles.keepList}>
                {KEEPS.map((k) => (
                  <button key={k.id} type="button" aria-pressed={keep === k.id} className={styles.opt + ' ' + styles.keep + (keep === k.id ? ' ' + styles.on : '')} onClick={() => setKeep(k.id)}>
                    <span>{k.name}</span>
                    <small>{k.hint}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className={styles.q}>
              <legend className={styles.qHead}><b>06</b>Budget</legend>
              <div className={styles.opts}>
                {BUDGETS.map((b) => (
                  <button key={b} type="button" aria-pressed={budget === b} className={styles.opt + (budget === b ? ' ' + styles.on : '')} onClick={() => setBudget(b)}>{b}</button>
                ))}
              </div>
            </fieldset>
            <fieldset className={styles.q}>
              <legend className={styles.qHead}><b>07</b>Materials you love <small>up to 4</small></legend>
              <div className={styles.opts}>
                {MATERIALS.map((m) => (
                  <button key={m} type="button" aria-pressed={materials.includes(m)} className={styles.opt + (materials.includes(m) ? ' ' + styles.on : '')} onClick={() => toggleMaterial(m)}>{m}</button>
                ))}
              </div>
            </fieldset>
            <fieldset className={styles.q}>
              <legend className={styles.qHead}><b>08</b>Your furniture</legend>
              <div className={styles.opts}>
                <button type="button" aria-pressed={!keepFurniture} className={styles.opt + (!keepFurniture ? ' ' + styles.on : '')} onClick={() => setKeepFurniture(false)}>Design it fresh</button>
                <button type="button" aria-pressed={keepFurniture} className={styles.opt + (keepFurniture ? ' ' + styles.on : '')} onClick={() => setKeepFurniture(true)}>Keep my main pieces</button>
              </div>
            </fieldset>
            <label className={styles.q + ' ' + styles.notes}>
              <span className={styles.qHead}><b>09</b>Anything else?</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={400} rows={2} placeholder="A reading corner by the window, a swing, Vastu friendly..." />
            </label>
          </details>

          <button type="button" className={styles.go} data-roll="" disabled={!photo || !!busy} onClick={() => design()}>
            <Roll>{busy === 'design' ? 'Designing' : shown ? 'Design it again' : 'Design my space'}</Roll>
            <span className={styles.goCircle} style={{ position: 'relative', zIndex: 1 }} aria-hidden="true"><Arrow /></span>
          </button>
          <p className={styles.small}>{photo ? 'Each design is a concept by AI (Google Gemini). Our designers make it real, measured and buildable.' : 'Your photo is only used to make your design and is never stored.'}</p>
        </aside>
      </section>
    </main>
  );
}
