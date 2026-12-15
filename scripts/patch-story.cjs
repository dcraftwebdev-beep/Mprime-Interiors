// Rebuilds public/story/ from the untouched premotio files in backup/story-original/ (run: node scripts/patch-story.cjs): M Prime words and photos, served under
// /story/, analytics off, header and cookie bar hidden, and a bridge so the home page's scroll drives the story.
const fs = require('fs');
const path = require('path');
const ORIG = path.join(__dirname, '..', 'backup', 'story-original'); // the untouched premotio files
const OUT = path.join(__dirname, '..', 'public', 'story');
const SITE = path.join(__dirname, '..');
const sharp = require('sharp');

const copyDir = (a, b) => {
  fs.mkdirSync(b, { recursive: true });
  for (const f of fs.readdirSync(a)) {
    const s = path.join(a, f), d = path.join(b, f);
    fs.statSync(s).isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
};
if (fs.existsSync(OUT)) for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
copyDir(ORIG, OUT);

// M Prime's ground: the project pages' blush in place of premotio's grey-white
const GROUND = [[/#f5f5f7/gi, '#efded9'], [/245,\s?245,\s?247/g, '239,222,217'], [/245\/255,\s?245\/255,\s?247\/255/g, '239/255,222/255,217/255']];
const reground = (dir) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) { reground(p); continue; }
    if (!/\.(html|js|css|json)$/.test(f)) continue;
    const s = fs.readFileSync(p, 'utf8');
    const t = GROUND.reduce((a, [re, to]) => a.replace(re, to), s);
    if (t !== s) fs.writeFileSync(p, t);
  }
};

const NAMES_OLD = ['Carousels', 'Rings', 'Grids', 'Rolls', 'Fields', 'Reveals', 'Trails'];
const NAMES_NEW = ['Living', 'Kitchens', 'Bedrooms', 'Wardrobes', 'Bathrooms', 'Dining', 'Studies'];

// words: [old, new]; each must be found at least once in the files it is applied to
const WORDS = [
  [' Premotio turns finished design into polished motion — without sending you into a video editor ', ' M Prime turns finished plans into lived in interiors, without the site chaos '],
  [' Drop in your work. Pick a starting point. Take it as far as you want ', ' Share your floor plan. Pick a style. Take it as far as you want '],
  ['No account required', 'First consultation free'],
  [' Hundreds of handcrafted motion presets, built for designers. ', ' Hundreds of homes, offices and stores, finished by our studio. '],
  [' Pick the movement. Drop in your work. Skip the blank timeline ', ' Pick a look you love. Bring your floor plan. Skip the guesswork '],
  ['Explore presets', 'Explore projects'],
  ['Preset categories', 'Rooms we design'],
  [' Take the shortcut. Kill the (template) look ', ' Skip the guesswork. Kill the (catalogue) look '],
];

let errors = 0;
const must = (s, a, b, file) => {
  if (!s.includes(a)) { console.log('MISSING in', file, ':', a.slice(0, 60)); errors++; return s; }
  return s.split(a).join(b);
};

// ---------- scripts
const JS = path.join(OUT, '_nuxt');
for (const f of fs.readdirSync(JS).filter((f) => f.endsWith('.js'))) {
  let s = fs.readFileSync(path.join(JS, f), 'utf8');
  const before = s;
  for (const p of ['pictures', 'customization', 'devices', 'handoff']) s = s.split('`/' + p + '/').join('`/story/' + p + '/');
  s = s.split('url(/customization/').join('url(/story/customization/');
  if (f === 'auDzjcX3.js') {
    for (const [a, b] of WORDS) if (a !== 'Explore presets' || s.includes(a)) s = must(s, a, b, f);
    s = must(s, '[`Designed `,`already `,`Now make `,`it `,`move`]', '[`Designed `,`already `,`Now make `,`it `,`home`]', f);
    s = must(s, '[' + NAMES_OLD.map((n) => '`' + n + '`').join(',') + ']', '[' + NAMES_NEW.map((n) => '`' + n + '`').join(',') + ']', f);
  }
  if (f === 'DvlB7Sp6.js') s = must(s, 'Qt.lenis=e;', 'Qt.lenis=e;window.__storyLenis=e;', f);
  if (s !== before) fs.writeFileSync(path.join(JS, f), s);
}

// ---------- page
const HTML = path.join(OUT, 'index.html');
let h = fs.readFileSync(HTML, 'utf8');
h = h.split('"/_nuxt/').join('"/story/_nuxt/').split("'/_nuxt/").join("'/story/_nuxt/");
h = h.split('/_payload.json').join('/story/_payload.json');
h = h.split('url(/fonts/').join('url(/story/fonts/');
h = h.split('"/fonts/').join('"/story/fonts/');
h = h.split('"/pictures/').join('"/story/pictures/').split('"/customization/').join('"/story/customization/');
h = must(h, 'app:{baseURL:"/"', 'app:{baseURL:"/story/"', 'html');
h = must(h, 'appUrl:"https://app.premotio.com"', 'appUrl:"/projects/"', 'html');
h = must(h, 'gtag:{enabled:true', 'gtag:{enabled:false', 'html');
h = h.split('href="https://app.premotio.com"').join('href="/projects/"');
for (const [a, b] of WORDS) h = must(h, a, b, 'html');
h = must(h, 'data-word="move"', 'data-word="home"', 'html');
h = h.split('hero__marquee-word" data-v-321f34ea>move<').join('hero__marquee-word" data-v-321f34ea>home<');
h = h.replace(/(<span class="hero__marquee-word"[^>]*>)move</, '$1home<');
// the category names: the screen reader copy and one span per letter
NAMES_OLD.forEach((old, j) => {
  const re = new RegExp('(<span class="sr-only"[^>]*>)' + old + '(</span><span class="categories__name"[^>]*><!--\\[-->)((?:<span class="categories__letter"[^>]*>.</span>)+)');
  const m = re.exec(h);
  if (!m) { console.log('MISSING category', old); errors++; return; }
  const tag = /<span class="categories__letter"[^>]*>/.exec(m[3])[0];
  const letters = NAMES_NEW[j].split('').map((c) => tag + c + '</span>').join('');
  h = h.replace(re, '$1' + NAMES_NEW[j] + '$2' + letters);
});
h = must(h, 'Start with<br data-v-d4641817>the good part', 'Start with<br data-v-d4641817>the good part', 'html');

// what the home page needs: no header, cookie bar, loader mark or scrollbars; the scroll bridge; links open in the page
const STYLE = `<style id="mprime-story">
.app-nav,.app-consent,.app-loader__mark,.app-loader__count,.scroll-ruler,.handoff,.handoff-layer{display:none!important}
html{scrollbar-width:none}html::-webkit-scrollbar{display:none}
</style>`;
const BRIDGE = `<script id="mprime-bridge">
(function(){
  // the home page sets the target scroll; this page's own smooth scroll eases to it, as it does for a wheel here
  var want=null;
  window.addEventListener('message',function(e){
    if(e.origin!==location.origin||!e.data||e.data.mprime!=='story')return;
    if(typeof e.data.y==='number'){want=e.data.y;go(!!e.data.now)}
  });
  function go(now){
    var l=window.__storyLenis;
    if(l){l.scrollTo(want,{immediate:now,force:true});}
    else window.scrollTo(0,want);
  }
  // the wheel and touch belong to the home page: hand them up
  window.addEventListener('wheel',function(e){e.preventDefault();e.stopImmediatePropagation();parent.postMessage({mprime:'story',wheel:e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)},location.origin)},{capture:true,passive:false});
  window.addEventListener('keydown',function(e){parent.postMessage({mprime:'story',key:e.key},location.origin)},true);
  // links open in the page itself
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;e.preventDefault();e.stopImmediatePropagation();parent.postMessage({mprime:'story',go:a.getAttribute('href')},location.origin)},true);
  // tell the home page where the story's shortcut ends, once the page has its size
  // ready once the page's smooth scroll is up (it starts after the scripts load): then the home page sends where to be
  function tell(){parent.postMessage({mprime:'story',ready:true},location.origin)}
  var wait=setInterval(function(){if(window.__storyLenis&&document.querySelector('.story')){clearInterval(wait);tell()}},100);
  window.addEventListener('resize',function(){if(window.__storyLenis)setTimeout(tell,300)});
})();
</script>`;
h = must(h, '</head>', STYLE + '</head>', 'html');
h = must(h, '</body>', BRIDGE + '</body>', 'html');
fs.writeFileSync(HTML, h);

// ---------- photos: nine of M Prime's own interiors at the posters' 720 x 1019
(async () => {
  const src = [
    'public/assets/interiors/living-arc-lamp.webp',
    'public/assets/interiors/bedroom-olive-throw.webp',
    'public/assets/interiors/dining-rope-chairs.webp',
    'public/assets/interiors/attic-bed-pillows.webp',
    'public/assets/interiors/herringbone-living.webp',
    'public/assets/interiors/attic-blue-dining.webp',
    'public/assets/interiors/tiled-dining-room.webp',
    'public/dummy/tall-12.jpg',
    'public/dummy/tall-13.jpg',
  ];
  for (let i = 0; i < 9; i++) {
    await sharp(path.join(SITE, src[i])).resize(720, 1019, { fit: 'cover', position: 'attention' }).webp({ quality: 82 }).toFile(path.join(OUT, 'pictures', i + 1 + '.webp'));
  }
  // the still wall (shown only when motion is reduced): a grid of the same photos
  const tiles = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    const i = (r * 5 + c) % 9;
    tiles.push({ input: await sharp(path.join(OUT, 'pictures', i + 1 + '.webp')).resize(150, 212).toBuffer(), left: 8 + c * 162, top: 8 + r * 188 - 40 });
  }
  await sharp({ create: { width: 816, height: 760, channels: 3, background: '#efded9' } }).composite(tiles.filter((t) => t.top >= 0 && t.top + 212 <= 760)).webp({ quality: 80 }).toFile(path.join(OUT, 'library', 'wall.webp'));
  reground(OUT);
  console.log(errors ? errors + ' problems' : 'patched ok');
})();
