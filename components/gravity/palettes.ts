// Sphere palettes in the site's own colours. The hero palette is chosen in the drawer;
// the scroll then morphs it to MUSTARD (the drop) and BLUSH (the heart).

export type Pal = { pastel: string; light: string; medium: string; deep: string; glass: string };

export const MUSTARD: Pal = { pastel: '#FBF3DC', light: '#F1D68A', medium: '#DBA62B', deep: '#A87A12', glass: '#E6BC4E' };
export const BLUSH: Pal = { pastel: '#FFF4F2', light: '#F6DCD8', medium: '#E7BFB9', deep: '#C98079', glass: '#EBC8C2' };

export type Preset = { id: string; name: string; desc: string; swatch: string; pal: Pal; bg: string };

const bgFor = (p: Pal) => `radial-gradient(circle at center, #ffffff 0%, ${p.pastel} 38%, ${p.light} 100%)`;

export const PRESETS: Preset[] = [
  {
    id: 'lilac',
    name: 'Lilac & Mist',
    desc: 'Soft lilac spheres floating in a pale pearl studio.',
    swatch: '#C9C0E2',
    pal: { pastel: '#F4F1FA', light: '#DDD6EE', medium: '#C9C0E2', deep: '#8F82BC', glass: '#D3CAEA' },
    bg: '',
  },
  {
    id: 'blush',
    name: 'Blush & Cream',
    desc: 'Warm blush pinks in the same pink as our home page.',
    swatch: '#E7BFB9',
    pal: { pastel: '#FFF4F2', light: '#F6DCD8', medium: '#E7BFB9', deep: '#C98079', glass: '#EBC8C2' },
    bg: '',
  },
  {
    id: 'mustard',
    name: 'Mustard & Pearl',
    desc: 'Golden mustard against a clean cream horizon.',
    swatch: '#DBA62B',
    pal: MUSTARD,
    bg: '',
  },
  {
    id: 'sage',
    name: 'Sage & Stone',
    desc: 'Quiet sage greens with a translucent glass sheen.',
    swatch: '#9DB5A8',
    pal: { pastel: '#F2F6F3', light: '#CFDDD5', medium: '#9DB5A8', deep: '#5B7A6B', glass: '#A9C0B3' },
    bg: '',
  },
].map((p) => ({ ...p, bg: bgFor(p.pal) }));

export const BG_MUSTARD = bgFor(MUSTARD);
export const BG_BLUSH = bgFor(BLUSH);
