import type { NextApiRequest, NextApiResponse } from 'next';

/**
 * Design your space: the browser sends a photo of a room and the answers to a few questions; Google Gemini redraws the
 * room in that style and sends the picture back. With `mode: 'ask'` it answers a question about a design in words.
 *
 * The key stays on the server: set GEMINI_API_KEY in .env.local (see .env.example). The models can be changed with
 * GEMINI_IMAGE_MODEL and GEMINI_TEXT_MODEL. Nothing is stored: the photo goes to Gemini and the answer comes straight back.
 */
export const config = { api: { bodyParser: { sizeLimit: '12mb' } }, maxDuration: 60 };

const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image';
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash';

// the answers the page offers; anything else is refused, so the prompt only ever carries known words
const ROOMS = ['Living room', 'Bedroom', 'Kitchen', 'Dining room', 'Home office', 'Bathroom', 'Kids room', 'Pooja room', 'Balcony', 'Office', 'Cafe', 'Hotel room'];
const STYLES: Record<string, string> = {
  'Warm minimal': 'warm minimalism: calm, uncluttered, soft limewash walls, light oak, linen and travertine',
  'Modern Indian': 'modern Indian: teak and cane, brass accents, handloom textiles, terracotta and jaali details, kept clean and contemporary',
  'Japandi': 'Japandi: low furniture, pale ash wood, paper lamps, stone, muted earth tones and lots of calm space',
  'Contemporary luxe': 'contemporary luxury: marble, fluted panelling, bronze metal, velvet, layered warm lighting',
  'Mid-century': 'mid-century modern: walnut, tapered legs, curved forms, mustard and olive accents',
  'Coastal': 'relaxed coastal: whitewashed wood, rattan, linen, sand and sea-glass tones',
  'Industrial': 'refined industrial: exposed concrete, blackened steel, leather, warm Edison lighting',
  'Classic': 'timeless classic: panelled walls, mouldings, rich wood, tailored upholstery, symmetry',
};
const PALETTES: Record<string, string> = {
  'Sand and cream': 'sand, cream and soft white with natural wood',
  'Terracotta': 'terracotta, clay, rust and warm beige',
  'Sage and stone': 'sage green, stone grey and oat',
  'Plum and ochre': 'deep plum, ochre and warm ivory',
  'Charcoal and walnut': 'charcoal, walnut brown and warm brass',
  'Designer picks': 'whatever palette suits the style best',
};
const MOODS: Record<string, string> = {
  'Morning light': 'bright soft morning daylight',
  'Golden hour': 'warm low golden-hour sunlight',
  'Evening glow': 'evening, lit by warm lamps and concealed lighting',
};
const KEEP: Record<string, string> = {
  strict: 'Keep the room exactly as built: the same walls, windows, doors, ceiling, floor plan, camera angle and perspective. Only change furniture, finishes, colours, decor and lighting.',
  balanced: 'Keep the room\'s architecture, windows, camera angle and perspective. You may change flooring, wall treatments, ceiling details, built-in joinery, furniture and lighting.',
  free: 'Keep the camera angle and the overall size of the room, but feel free to reimagine the layout, joinery and architectural details.',
};
const BUDGETS: Record<string, string> = {
  Essential: 'a sensible, practical budget with good everyday materials',
  Premium: 'a premium budget with quality natural materials',
  Luxury: 'a luxury budget with the finest materials and bespoke pieces',
};
const MATERIALS = ['Wood', 'Marble', 'Travertine', 'Rattan and cane', 'Brass', 'Linen', 'Terrazzo', 'Limewash', 'Concrete', 'Leather'];
const MIMES = ['image/jpeg', 'image/png', 'image/webp'];

// a small guard so a public page cannot run up the bill: a few designs per visitor per hour
const hits = new Map<string, number[]>();
function allowed(ip: string, limit: number) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  if (list.length >= limit) return false;
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

const pick = (v: unknown, list: string[]) => (typeof v === 'string' && list.includes(v) ? v : null);
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max) : '');

type Part = { text?: string; inlineData?: { mimeType: string; data: string }; inline_data?: { mime_type: string; data: string } };

async function gemini(model: string, key: string, parts: Part[], image: boolean) {
  const res = await fetch(API + encodeURIComponent(model) + ':generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: image ? { responseModalities: ['TEXT', 'IMAGE'] } : { temperature: 0.6, maxOutputTokens: 700 },
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message || 'Gemini returned ' + res.status;
    throw Object.assign(new Error(msg), { status: res.status });
  }
  const out: Part[] = json?.candidates?.[0]?.content?.parts || [];
  return out;
}

// try the chosen model, then a steady fallback; when Google is only busy (503) or briefly rate-limited, wait and retry once
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function withFallback(models: string[], key: string, parts: Part[], image: boolean) {
  let last: (Error & { status?: number }) | null = null;
  for (const model of Array.from(new Set(models))) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await gemini(model, key, parts, image);
      } catch (e) {
        last = e as Error & { status?: number };
        console.warn('[redesign] ' + model + ' failed (' + (last.status || '?') + '): ' + last.message.slice(0, 200));
        const quotaZero = /limit: ?0|billing|free tier/i.test(last.message);
        if (quotaZero || last.status === 400 || last.status === 403 || last.status === 404) break; // retrying will not help: next model
        if (attempt === 0) await wait(1500);
      }
    }
  }
  throw last || new Error('No model answered');
}

// what to tell the visitor when Google says no
function explain(err: Error & { status?: number }) {
  if (/limit: ?0|billing|free tier/i.test(err.message)) {
    return { error: 'billing', message: 'Image design needs billing switched on for this Google AI Studio key (the free tier does not include image generation). Turn it on at aistudio.google.com, then try again.' };
  }
  if (err.status === 429) return { error: 'quota', message: 'The AI designer has reached its limit for now. Please try again in a few minutes.' };
  if (err.status === 503 || err.status === 500) return { error: 'busy', message: 'The AI designer is very busy right now. Please try again in a minute.' };
  if (err.status === 403) return { error: 'key', message: 'The Gemini key was refused. Check GEMINI_API_KEY in .env.local.' };
  return { error: 'gemini', message: 'The AI designer could not finish this one. Please try again.' };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(200).json({ ok: false, error: 'not_configured', message: 'The AI designer is not switched on yet. Add GEMINI_API_KEY to .env.local and restart the server.' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local').split(',')[0].trim();
  const body = req.body || {};
  const mode = body.mode === 'ask' ? 'ask' : 'design';
  if (!allowed(ip + ':' + mode, mode === 'ask' ? 40 : 12)) {
    return res.status(200).json({ ok: false, error: 'limit', message: 'That is a lot of designs for one hour. Please try again a little later, or talk to a designer.' });
  }

  const mime = pick(body.mime, MIMES);
  const data = typeof body.image === 'string' ? body.image.replace(/^data:[^,]+,/, '') : '';
  if (!mime || !data || data.length > 11_000_000 || !/^[A-Za-z0-9+/=]+$/.test(data.slice(0, 200))) {
    return res.status(200).json({ ok: false, error: 'bad_image', message: 'Please upload a JPG, PNG or WebP photo of the room.' });
  }

  try {
    if (mode === 'ask') {
      const question = clean(body.question, 500);
      if (!question) return res.status(200).json({ ok: false, error: 'no_question', message: 'Type a question about the design.' });
      const context = clean(body.summary, 600);
      const parts = await withFallback([TEXT_MODEL, 'gemini-2.5-flash', 'gemini-flash-latest'], key, [
        { text: 'You are a senior interior designer at M Prime Interiors, a studio in Tamil Nadu and Bengaluru, India. ' +
          'The picture is a design concept for a client\'s room' + (context ? ' (' + context + ')' : '') + '. ' +
          'Answer the client\'s question about it warmly and practically in under 140 words: name materials, colours, finishes and pieces they can actually buy or have made in India. ' +
          'If they ask about cost, give a rough range in Indian rupees and say a designer will confirm it after a site visit. ' +
          'Plain sentences, no markdown, no headings.\n\nQuestion: ' + question },
        { inline_data: { mime_type: mime, data } },
      ], false);
      const answer = parts.map((p) => p.text || '').join('').trim();
      return res.status(200).json({ ok: true, answer: answer || 'I could not read that one. Could you ask it another way?' });
    }

    const room = pick(body.room, ROOMS) || 'room';
    const style = pick(body.style, Object.keys(STYLES)) || 'Warm minimal';
    const palette = pick(body.palette, Object.keys(PALETTES)) || 'Designer picks';
    const mood = pick(body.mood, Object.keys(MOODS)) || 'Morning light';
    const keep = pick(body.keep, Object.keys(KEEP)) || 'strict';
    const budget = pick(body.budget, Object.keys(BUDGETS)) || 'Premium';
    const materials = Array.isArray(body.materials) ? body.materials.filter((m: unknown) => pick(m, MATERIALS)).slice(0, 4) : [];
    const keepFurniture = body.keepFurniture === true;
    const notes = clean(body.notes, 400);
    const refine = clean(body.refine, 300);

    const prompt = [
      refine
        ? 'This is an interior design concept. Change it as follows and keep everything else the same: ' + refine + '.'
        : 'Redesign this ' + room.toLowerCase() + ' as a finished interior by a high-end Indian design studio.',
      refine ? '' : 'Style: ' + STYLES[style] + '.',
      refine ? '' : 'Colour palette: ' + PALETTES[palette] + '.',
      refine ? '' : 'Light: ' + MOODS[mood] + '.',
      refine ? '' : 'Budget: ' + BUDGETS[budget] + '.',
      !refine && materials.length ? 'Feature these materials: ' + materials.join(', ').toLowerCase() + '.' : '',
      !refine && keepFurniture ? 'Keep the existing main furniture pieces in place and restyle around them.' : '',
      KEEP[keep],
      !refine && notes ? 'The client also says: ' + notes + '.' : '',
      'Make it a realistic, magazine-quality interior photograph with believable scale, real materials and natural shadows. No people, no text, no logos, no watermark.',
    ].filter(Boolean).join(' ');

    const parts = await withFallback([IMAGE_MODEL, 'gemini-2.5-flash-image'], key, [{ text: prompt }, { inline_data: { mime_type: mime, data } }], true);
    const img = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
    if (!img) {
      const said = parts.map((p) => p.text || '').join(' ').trim();
      return res.status(200).json({ ok: false, error: 'no_image', message: said ? 'The designer replied without a picture: ' + said.slice(0, 200) : 'No picture came back this time. Please try again.' });
    }
    const outMime = img.inlineData?.mimeType || img.inline_data?.mime_type || 'image/png';
    const outData = img.inlineData?.data || img.inline_data?.data || '';
    const note = parts.map((p) => p.text || '').join(' ').trim().slice(0, 400);
    return res.status(200).json({ ok: true, image: 'data:' + outMime + ';base64,' + outData, note, summary: refine ? refine : style + ' ' + room.toLowerCase() + ', ' + palette.toLowerCase() + ', ' + mood.toLowerCase() });
  } catch (e) {
    return res.status(200).json({ ok: false, ...explain(e as Error & { status?: number }) });
  }
}
