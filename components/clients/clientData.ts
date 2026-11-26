import { PROJECTS } from '../../content/projects.mjs';

/** One client on the Our Clients floor: six pictures for its tile cluster, more (pictures and films) for its gallery. */
export type ClientEntry = {
  slug: string;
  client: string;
  title: string;
  city: string;
  year: number;
  category: string;
  overview: string;
  services: string[];
  link: string;
  /** the six cluster pictures, in reading order: top row left to right, then bottom row */
  tiles: string[];
  /** pictures and films that follow the six in the gallery (a .mp4 plays as a muted loop) */
  more: string[];
};

// the studio's own interior photography and films (also used on the World page)
const PHOTOS = Array.from({ length: 11 }, (_, i) => `/assets/world/media/world-${String(i + 1).padStart(2, '0')}.jpg`);
// world-09 is small (360px): keep it out of the big first tile
const LEAD = PHOTOS.filter((_, i) => i !== 8);
const FILM_WIDE = '/assets/world/media/world-video-02.mp4';
const FILM_TALL = '/assets/world/media/world-video-01.mp4';

export const isFilm = (src: string) => /\.mp4$/i.test(src);

const at = (k: number) => PHOTOS[((k % PHOTOS.length) + PHOTOS.length) % PHOTOS.length];

/** six different photos per client, each client starting at a different place so neighbouring clusters differ */
const tilesFor = (idx: number) => {
  const first = LEAD[(idx * 4) % LEAD.length];
  const rest: string[] = [];
  for (let k = 1; rest.length < 5; k++) {
    const s = at(PHOTOS.indexOf(first) + k * 3);
    if (s !== first && !rest.includes(s)) rest.push(s);
  }
  return [first, ...rest];
};

// seven: a wide film, then one; the tall film, then a wide one; then three (fills every row of three)
const moreFor = (idx: number, tiles: string[]) => {
  const left = PHOTOS.filter((s) => !tiles.includes(s));
  const pick = (k: number) => left[(idx + k) % left.length];
  return [FILM_WIDE, pick(0), FILM_TALL, pick(1), pick(2), pick(3), pick(4)];
};

export const CLIENTS: ClientEntry[] = PROJECTS.map((p, idx) => {
  const tiles = tilesFor(idx);
  return {
    slug: String(p.slug),
    client: String(p.client),
    title: String(p.title),
    city: String(p.city),
    year: Number(p.year),
    category: String(p.category),
    overview: String(p.overview),
    services: [...p.services, ...p.scope],
    link: String(p.link),
    tiles,
    more: moreFor(idx, tiles),
  };
});

/** every picture the floor uses, once each (they are packed into one texture) */
export const FLOOR_IMAGES: string[] = Array.from(new Set(CLIENTS.flatMap((c) => c.tiles)));
