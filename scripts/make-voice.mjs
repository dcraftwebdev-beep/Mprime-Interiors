// Makes the Symphony of Spaces voice-over with ElevenLabs or OpenAI text to speech: one clip per subtitle line, chapter
// name, intro and end, in a film or advert voice-over style, so every word is clear and each starts with its own moment.
//
//   1. put ELEVENLABS_API_KEY=... (or OPENAI_API_KEY=...) in .env.local (never committed)
//   2. node scripts/make-voice.mjs --samples    makes one line in several voices (symphony-voice-for-editing/samples/)
//      node scripts/make-voice.mjs --voice Brian   makes all 20 clips in that voice
//      (also: --only chapter-2-3, --dry to see the lines, --engine openai)
//
// It writes public/symphony-of-spaces/voice/lines/<clip>.mp3 (20 clips), checks each fits the time its moment is on
// screen, and bumps the clips' version so browsers fetch the new ones.
// The words come from the subtitles in public/symphony-of-spaces/index.html, so voice and text always say the same.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SYM = path.join(root, 'public/symphony-of-spaces');
const OUT = path.join(SYM, 'voice/lines');
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DRY = args.includes('--dry');
const ONLY = arg('--only', null);
const SAMPLES = args.includes('--samples');

const STYLE = [
  'Voice-over for a premium interior design film, like a cinematic trailer or a luxury advert.',
  'Warm, rich, confident and inviting, with a calm, unhurried authority.',
  'Every word crisp and fully clear: clean consonants, no mumbling, no breathiness, no trailing off at the end of a line.',
  'Natural, measured pace with short pauses at commas; gentle emphasis on the key words (stone, light, warmth, M Prime).',
  'Close, dry studio sound: no echo, no music. Chapter names are said slowly, like a film title.',
].join(' ');

// the most time the scene gives each line before the next begins (seconds), measured on the page; a clip longer than
// this still plays whole (the next line waits up to 1.5 s), but should be avoided
const SLOT = {
  intro: 5, 'title-chapter-one': 5, 'title-chapter-two-one': 4, 'title-chapter-three': 5, 'title-chapter-four-one': 5,
  'chapter-1-1': 9, 'chapter-1-2': 6.5, 'chapter-1-3': 5, 'chapter-1-4': 6.5, 'chapter-2-1': 9.5, 'chapter-2-2': 14,
  'chapter-2-3': 15, 'chapter-2-4': 9.5, 'chapter-3-1': 13, 'chapter-3-2': 13.5, 'chapter-4-1': 17, 'chapter-4-2': 10,
  'outro-1': 5, 'outro-2': 10, end: 25,
};

function readEnv(name) {
  if (process.env[name]) return process.env[name];
  for (const f of ['.env.local', '.env']) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) continue;
    const m = fs.readFileSync(p, 'utf8').match(new RegExp('^\\s*' + name + '\\s*=\\s*"?([^"\\r\\n]+)"?', 'm'));
    if (m) return m[1].trim();
  }
  return null;
}
const ELEVEN = readEnv('ELEVENLABS_API_KEY'), OPENAI = readEnv('OPENAI_API_KEY');
const ENGINE = arg('--engine', ELEVEN ? 'elevenlabs' : 'openai');
// ElevenLabs: a deep narrator by default (its premade voices include Brian, Daniel, George, Adam, Bill); OpenAI: onyx
const VOICE = arg('--voice', ENGINE === 'elevenlabs' ? 'Brian' : 'onyx');
const MODEL = arg('--model', ENGINE === 'elevenlabs' ? 'eleven_multilingual_v2' : 'gpt-4o-mini-tts');

// ElevenLabs voice names to ids, from the account's voice list
let voiceIds = null;
async function elevenVoice(name) {
  if (!voiceIds) {
    // ElevenLabs' premade voices have fixed ids; a key without the voices_read permission can still use them
    voiceIds = [['Brian', 'nPczCjzI2devNBz1zQrb'], ['Daniel', 'onwK4e9ZLuTAKqWW03F9'], ['George', 'JBFqnCBsd6RMkjVDRZzb'],
      ['Adam', 'pNInz6obpgDQGcFmaJgB'], ['Bill', 'pqHfZKP75CvOlQylNhV4'],
      // female
      ['Sarah', 'EXAVITQu4vr4xnSDxMaL'], ['Charlotte', 'XB0fDUnXU5powFXDhCwa'], ['Alice', 'Xb7hH8MSUJpSbSDYk0k2'],
      ['Matilda', 'XrExE9yKIg1WjnnlVkGX'], ['Lily', 'pFZP5JQG7iQjIQuC4Bku'], ['Rachel', '21m00Tcm4TlvDq8ikWAM'], ['Laura', 'FGY2WhTYpPnrIDTdsKH5']];
    const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': ELEVEN } });
    if (r.ok) voiceIds = voiceIds.concat((await r.json()).voices.map((v) => [v.name, v.voice_id]));
  }
  const hit = voiceIds.find(([n, id]) => id === name || n.toLowerCase().split(/[ -]/)[0] === name.toLowerCase() || n.toLowerCase() === name.toLowerCase());
  if (!hit) throw new Error('No ElevenLabs voice "' + name + '". Voices: ' + voiceIds.map(([n]) => n).join(', '));
  return hit[1];
}

// longer, unhurried pauses: after each sentence and at commas, so the read is slow without stretching the voice
function calm(text) {
  return text.replace(/([.?!])\s+(?=\S)/g, '$1 ... ').replace(/,\s+/g, ', ... ').replace(/(\.\.\.\s*){2,}/g, '... ');
}

// one clip of speech, as MP3 bytes
async function speak(text, voice) {
  if (ENGINE === 'elevenlabs') {
    const id = await elevenVoice(voice);
    const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + id + '?output_format=mp3_44100_128', {
      method: 'POST',
      headers: { 'xi-api-key': ELEVEN, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      // a calm film voice-over. The slowness comes from pauses written into the text, never from the speed setting
      // (ElevenLabs' slow speeds stretch the voice and add a gritty crackle). Steady (high stability), no added style,
      // and no speaker boost, which can make the voice harsh.
      body: JSON.stringify({ text: calm(text), model_id: MODEL, voice_settings: { stability: 0.85, similarity_boost: 0.75, style: 0, use_speaker_boost: false, speed: Number(arg('--speed', '1')) } }),
    });
    if (!r.ok) throw new Error(r.status + ' ' + (await r.text()));
    return Buffer.from(await r.arrayBuffer());
  }
  const body = { model: MODEL, voice, input: text, response_format: 'mp3' };
  if (MODEL.startsWith('gpt-4o')) body.instructions = STYLE;
  const r = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${OPENAI}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()));
  return Buffer.from(await r.arrayBuffer());
}

// every clip: the intro, each chapter's name, the subtitle lines as the page shows them, and the end
const EXTRA_BEFORE = [
  ['intro', 'M Prime Interiors presents. The Symphony of Spaces.'],
  ['title-chapter-one', 'The Shape of Stone.'],
  ['title-chapter-two-one', 'The Rhythm of Rooms.'],
  ['title-chapter-three', 'The Crescendo of Light.'],
  ['title-chapter-four-one', 'The Harmony of Timber.'],
];
// the closing card: its title, then the farewell under it (the card stays up, so this one can be long)
const EXTRA_AFTER = [['end', 'The End. ... Symphony of Spaces was created for M Prime Interiors, an interior design studio for homes, workspaces and hospitality. If you are planning a new space and would like it to feel this considered, we would love to hear from you.']];
function lines() {
  const html = fs.readFileSync(path.join(SYM, 'index.html'), 'utf8');
  const out = [];
  for (const m of html.matchAll(/data-subtitle="([^"]+)">([^<]+)</g)) out.push([m[1], m[2].trim()]);
  return [...EXTRA_BEFORE, ...out, ...EXTRA_AFTER];
}

// an MP3's length, by walking its frames
function mp3Seconds(b) {
  let i = 0;
  if (b.slice(0, 3).toString() === 'ID3') i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]);
  const BR = { 3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
  const SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  let sec = 0;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) { i++; continue; }
    const ver = (b[i + 1] >> 3) & 3, bri = (b[i + 2] >> 4) & 15, sri = (b[i + 2] >> 2) & 3, pad = (b[i + 2] >> 1) & 1;
    const br = (ver === 3 ? BR[3] : BR[2])[bri], sr = SR[ver]?.[sri];
    if (!br || !sr) { i++; continue; }
    const spf = ver === 3 ? 1152 : 576;
    const size = Math.floor((spf / 8) * br * 1000 / sr) + pad;
    sec += spf / sr;
    i += size;
  }
  return sec;
}

const todo = lines().filter(([k]) => !ONLY || k === ONLY);
if (!todo.length) throw new Error('no subtitle lines found');
console.log(`${todo.length} lines, ${ENGINE}, voice ${VOICE}, model ${MODEL}`);
if (DRY) { for (const [k, t] of todo) console.log(`  ${k}: ${t}`); process.exit(0); }
if (ENGINE === 'elevenlabs' ? !ELEVEN : !OPENAI) { console.error('Put ELEVENLABS_API_KEY=... (or OPENAI_API_KEY=...) in .env.local first.'); process.exit(1); }

// samples: the same line in several voices, to choose from
if (SAMPLES) {
  const dir = path.join(root, 'symphony-voice-for-editing/samples');
  fs.mkdirSync(dir, { recursive: true });
  const names = (arg('--voices', null) || (ENGINE === 'elevenlabs' ? 'Brian,Daniel,George,Adam,Bill' : 'onyx,ash,ballad,verse')).split(',');
  const line = 'Outside, the storm gathers. Rain against the glass, a restless, angry sky. Inside, the light stays warm.';
  for (const n of names) {
    try {
      const buf = await speak(line, n.trim());
      fs.writeFileSync(path.join(dir, `sample-${n.trim()}.mp3`), buf);
      console.log(`  sample-${n.trim()}.mp3: ${mp3Seconds(buf).toFixed(1)} s`);
    } catch (e) { console.log(`  ${n}: ${e.message.slice(0, 160)}`); }
  }
  process.exit(0);
}

fs.mkdirSync(OUT, { recursive: true });
// earlier clips of another voice (.wav from VoiceLabs) would be played before these: keep them aside, out of the page
const aside = path.join(root, 'symphony-voice-for-editing/earlier-voice');
let over = 0;
for (const [k, text] of todo) {
  let buf;
  try { buf = await speak(text, VOICE); } catch (e) { console.error(`${k}: ${e.message}`); process.exit(1); }
  fs.writeFileSync(path.join(OUT, `${k}.mp3`), buf);
  const wav = path.join(OUT, `${k}.wav`);
  if (fs.existsSync(wav)) { fs.mkdirSync(aside, { recursive: true }); fs.renameSync(wav, path.join(aside, `${k}.wav`)); }
  const s = mp3Seconds(buf), slot = SLOT[k] ?? 8, fits = s <= slot;
  if (!fits) over++;
  console.log(`  ${k}: ${s.toFixed(1)} s (room for ${slot} s)${fits ? '' : '  LONGER: try again with --only ' + k}`);
}

// the page plays these clips: bump their version so browsers fetch the new ones
const vp = path.join(SYM, 'voice.js');
fs.writeFileSync(vp, fs.readFileSync(vp, 'utf8').replace(/var V = '\?v=(\d+)';/, (_, n) => `var V = '?v=${Number(n) + 1}';`));
const ip = path.join(SYM, 'index.html');
fs.writeFileSync(ip, fs.readFileSync(ip, 'utf8').replace(/voice\.js\?v=(\d+)/, (_, n) => `voice.js?v=${Number(n) + 1}`));
console.log('Done: the page plays the new clips.');
if (over) console.log(`${over} clip(s) run longer than their line's time.`);
