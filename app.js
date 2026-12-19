// marti's closet — a small personal wardrobe app.
// Data and photos live in your own Supabase project; this page holds no secrets.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://pzaonzjquautnuwvunpw.supabase.co';
const SUPABASE_KEY = 'sb_publishable_62jzgP7_vYQ4JTMph9vOlw_m_KV01ty';
const BUCKET = 'closet';
const BG_REMOVAL_URL = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';
const JSZIP_URL = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm';
const CLIP_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

// ---------- constants ----------
const CITIES = ['london', 'milan'];
// the order sections are tidied into (any of your own extra sections go at the end)
const SECTION_ORDER_V3 = ['vests', 'tops', 'long sleeves', 'going out tops', 'shirts', 'jumpers', 'knits', 'trousers', 'jeans', 'shorts', 'skirts', 'short dresses', 'summer dresses', 'dresses', 'fancy dresses', 'jackets', 'coats', 'sneakers', 'shoes', 'heels', 'sandals', 'bags', 'evening bags', 'accessories', 'lingerie', 'pyjamas', 'swimwear', 'activewear'];
// listing category for each section (vinted / depop style), kept in step when you move a piece
const SECTION_CATEGORY = {
  vests: 'women › tops & t-shirts › vests & tank tops', tops: 'women › tops & t-shirts', 'long sleeves': 'women › tops & t-shirts › long-sleeved tops',
  'going out tops': 'women › tops & t-shirts › going-out tops', shirts: 'women › tops & t-shirts › shirts & blouses', jumpers: 'women › jumpers & sweaters › jumpers', knits: 'women › jumpers & sweaters',
  trousers: 'women › trousers & leggings', jeans: 'women › jeans', shorts: 'women › shorts', skirts: 'women › skirts',
  'short dresses': 'women › dresses › mini dresses', 'summer dresses': 'women › dresses › summer dresses', dresses: 'women › dresses', 'fancy dresses': 'women › dresses › going-out dresses',
  jackets: 'women › outerwear › jackets', coats: 'women › outerwear › coats', sneakers: 'women › shoes › trainers', shoes: 'women › shoes', heels: 'women › shoes › heels', sandals: 'women › shoes › sandals',
  bags: 'women › bags', 'evening bags': 'women › bags › clutches', accessories: 'women › accessories', lingerie: 'women › underwear & nightwear › lingerie',
  pyjamas: 'women › underwear & nightwear › nightwear', swimwear: 'women › swimwear', activewear: 'women › activewear',
};
// a category counts as "automatic" (safe to update) if it's empty or came from a section or an import
const autoCategory = (c) => !c || Object.values(SECTION_CATEGORY).includes(c) || /^women › [a-z &]+$/.test(c);
function categoryPatch(it, sec) { return SECTION_CATEGORY[sec] && autoCategory(it.category) ? { category: SECTION_CATEGORY[sec] } : {}; }
const DEFAULT_SECTIONS = ['tops', 'shirts', 'jumpers', 'knits', 'trousers', 'jeans', 'shorts', 'skirts', 'short dresses', 'summer dresses', 'dresses', 'fancy dresses', 'jackets', 'coats', 'shoes', 'heels', 'sandals', 'bags', 'evening bags', 'accessories', 'lingerie', 'pyjamas'];
// sections added in the december update, each placed after the one named
const NEW_SECTIONS = [['shorts', 'jeans'], ['short dresses', 'skirts'], ['summer dresses', 'short dresses'], ['jackets', 'fancy dresses'], ['heels', 'shoes'], ['sandals', 'heels'], ['evening bags', 'bags'], ['pyjamas', 'lingerie']];
// one-time tidy: [words in the name, sections it may currently be in, new section]
const AUTO_MOVE = [
  [/pyjama|pajama|nightie|nightdress/, null, 'pyjamas'],
  [/\bshorts\b/, ['trousers', 'jeans', 'activewear'], 'shorts'],
  [/sandal|espadrille/, ['shoes'], 'sandals'],
  [/heel|stiletto|pump|slingback/, ['shoes'], 'heels'],
  [/jacket|blazer|bomber|gilet/, ['coats', 'shirts', 'knits', 'tops'], 'jackets'],
  [/clutch|evening bag|minaudi/, ['bags', 'accessories'], 'evening bags'],
];
const CONDITIONS = ['new with tags', 'new without tags', 'very good', 'good', 'satisfactory'];
const PARCELS = ['small', 'medium', 'large'];
const COLOURS = {
  black: '#1a1a1a', grey: '#8a8a8a', white: '#f4f4f2', cream: '#efe6d0', beige: '#d8c3a0', apricot: '#f2b88f',
  orange: '#e8792b', coral: '#f07a6a', red: '#c62828', burgundy: '#7b1e2e', pink: '#f2a5c0', rose: '#d98b9a',
  purple: '#6f3c8f', lilac: '#c3a6d8', 'light blue': '#a9c8e8', blue: '#2f5fb3', navy: '#1f2b4d', turquoise: '#2bb3b1',
  mint: '#a8e0c6', green: '#3d8b3d', 'dark green': '#234d2c', khaki: '#8f8a55', brown: '#6b4a2f', mustard: '#c9a227',
  yellow: '#f2d94e', silver: '#c0c0c0', gold: '#c9a54a'
};
const SOURCES = ['shops', 'vinted', 'depop', 'vintage'];
// what the sorting helper can recognise: [what to look for, section, word used in the name]
const TYPES = [
  ['a t-shirt', 'tops', 'tee'], ['a tank top', 'tops', 'tank top'], ['a halter neck top', 'tops', 'halter top'], ['a corset top', 'tops', 'corset top'],
  ['a bodysuit', 'tops', 'bodysuit'], ['a blouse', 'shirts', 'blouse'], ['a button-up shirt', 'shirts', 'shirt'],
  ['a knitted sweater', 'jumpers', 'jumper'], ['a cardigan', 'knits', 'cardigan'], ['a sweatshirt or hoodie', 'knits', 'sweatshirt'],
  ['a pair of trousers', 'trousers', 'trousers'], ['a pair of shorts', 'trousers', 'shorts'], ['a pair of jeans', 'jeans', 'jeans'],
  ['a skirt', 'skirts', 'skirt'], ['a mini skirt', 'skirts', 'mini skirt'], ['a dress', 'dresses', 'dress'], ['a jumpsuit', 'dresses', 'jumpsuit'],
  ['a coat', 'coats', 'coat'], ['a jacket', 'coats', 'jacket'], ['a blazer', 'coats', 'blazer'], ['a leather jacket', 'coats', 'leather jacket'],
  ['a pair of sneakers', 'shoes', 'trainers'], ['a pair of high heels', 'shoes', 'heels'], ['a pair of mules', 'shoes', 'mules'],
  ['a pair of boots', 'shoes', 'boots'], ['a pair of sandals', 'shoes', 'sandals'], ['a pair of ballet flats', 'shoes', 'ballet flats'], ['a pair of loafers', 'shoes', 'loafers'],
  ['a handbag', 'bags', 'bag'], ['a tote bag', 'bags', 'tote'], ['a shoulder bag', 'bags', 'shoulder bag'],
  ['a belt', 'accessories', 'belt'], ['a scarf', 'accessories', 'scarf'], ['a hat', 'accessories', 'hat'], ['a pair of sunglasses', 'accessories', 'sunglasses'],
  ['a piece of jewellery', 'accessories', 'jewellery'], ['a swimsuit or bikini', 'swimwear', 'swimsuit'], ['lingerie', 'lingerie', 'lingerie'],
];
const REGIONS = ['italy', 'uk', 'us'];

// ---------- icons ----------
const I = {
  sun: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>',
  sunmoon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6a6 6 0 0 0 0 12z" fill="currentColor"/><circle cx="12" cy="12" r="6"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M4.9 19.1l1.4-1.4M2 12h2"/></svg>',
  palette: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5c.6 3.9 2.1 5.4 6 6-3.9.6-5.4 2.1-6 6-.6-3.9-2.1-5.4-6-6 3.9-.6 5.4-2.1 6-6z"/><path d="M18 13.5c.3 1.8 1 2.5 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.3 2.5-1 2.8-2.8z" fill="currentColor"/></svg>',
  star: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 5.6L20 9.3l-4.4 3.9 1.3 5.8L12 16l-4.9 3 1.3-5.8L4 9.3l5.8-.7z"/></svg>',
  moon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  grid: (n) => `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor">${[...Array(n * 2)].map((_, k) => { const s = n === 3 ? 4.6 : 3.4, g = (18 - n * s) / (n - 1); return `<rect x="${(k % n) * (s + g)}" y="${Math.floor(k / n) * (s + g) + 4}" width="${s}" height="${s}" rx="1"/>`; }).join('')}</svg>`,
  plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  heart: (on) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>`,
  closet: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" style="overflow:visible"><path d="M10 7a2 2 0 1 1 2 2v1.6l8 5V18H4v-2.4l8-5"/></svg>',
  collage: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="4" width="7" height="9" rx="1.5"/><rect x="13" y="4" width="7" height="5" rx="1.5"/><rect x="13" y="11" width="7" height="9" rx="1.5"/><rect x="4" y="15" width="7" height="5" rx="1.5"/></svg>',
  tag: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>',
  search: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  pin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></svg>',
  camera: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  up: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  list: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  link: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
};
const BUBBLE_TAIL = '<svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true"><path d="M0 0 C1 7 6 12 16 14 C9 14.5 3 12.5 0 9 Z" fill="currentColor"/></svg>';

// the looks you can pick from (sparkle button next to settings)
const LOOKS = {
  blue: { name: 'periwinkle & brick', css: 'style.css', cls: '', colours: ['#C9D3E9', '#A3402B', '#FAF4E6', '#141414'], meta: '#C9D3E9' },
  cornflower: { name: 'cornflower & cream', css: 'style.css', cls: 'th-cornflower', colours: ['#6F90BA', '#FBF7EE', '#E4EBF4', '#4E6E99'], meta: '#6F90BA' },
  roasted: { name: 'roasted & butter', css: 'style.css', cls: 'th-roasted', colours: ['#F6F3EE', '#4B2E1F', '#F4E6A6', '#6F90BA'], meta: '#F6F3EE' },
  classic: { name: 'classic navy', css: 'classic.css', cls: '', colours: ['#FFFFFF', '#D6E6F5', '#1F2B4D', '#B3261E'], meta: '#FFFFFF' },
  white: { name: 'classic, white title', css: 'classic.css', cls: 'title-white', colours: ['#FAF5EA', '#1F2B4D', '#B3261E', '#F4ECDD'], meta: '#FAF5EA' },
};
function applyLook(t) {
  const L = LOOKS[t] || LOOKS.blue; S.theme = LOOKS[t] ? t : 'blue'; localStorage.setItem('mc.theme', S.theme);
  const l = document.getElementById('theme-css');
  if (l) { const v = l.getAttribute('href').split('?')[1]; const want = L.css + (v ? '?' + v : ''); if (l.getAttribute('href') !== want) l.href = want; }
  document.documentElement.className = L.cls;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', L.meta);
}

// ---------- state ----------
const S = {
  user: null, loading: true,
  items: [], settings: null, wishlist: [], searches: [], results: [], collages: [],
  city: localStorage.getItem('mc.city') || 'milan',
  theme: Object.keys(LOOKS).includes(localStorage.getItem('mc.theme')) ? localStorage.getItem('mc.theme') : 'blue',
  season: ['summer', 'winter'].includes(localStorage.getItem('mc.season')) ? localStorage.getItem('mc.season') : 'all',
  folded: new Set(JSON.parse(localStorage.getItem('mc.folded') || '[]')),
  cols: localStorage.getItem('mc.cols') === '4' ? 4 : 3,
  section: 'all', reorder: false, selecting: false, selected: new Set(),
  sellTab: 'to_sell',
  pending: [],            // items being added
  processing: false,
  autoCut: localStorage.getItem('mc.autoCut') !== 'off',
  autoSort: localStorage.getItem('mc.autoSort') !== 'off',
  multi: false,
  searchFilter: 'all',
  selPiece: null,
  sheet: null,
};
const urlCache = new Map();
const URL_TTL = 60 * 60 * 24 * 7; // signed links last a week; reused so photos stay in the phone's cache
const missing = new Set();
try {
  const saved = JSON.parse(localStorage.getItem('mc.urls') || '{}'); const now = Date.now();
  for (const [p, v] of Object.entries(saved)) if (v.exp > now + 3600e3) urlCache.set(p, v.url);
} catch { /* ignore */ }
function persistUrls() {
  try {
    const exp = Date.now() + (URL_TTL - 3600) * 1000; const old = JSON.parse(localStorage.getItem('mc.urls') || '{}');
    for (const [p, u] of urlCache) if (!old[p] || old[p].url !== u) old[p] = { url: u, exp };
    localStorage.setItem('mc.urls', JSON.stringify(old));
  } catch { /* storage full: fine */ }
}

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (v, cur = '€') => (v === null || v === undefined || v === '' ? '—' : `${cur}${Number(v).toLocaleString('en-GB', { maximumFractionDigits: 2 })}`);
const uid = () => S.user?.id;
const parseNum = (v) => { const n = Number(String(v).replace(/[^0-9.,-]/g, '').replace(',', '.')); return String(v).trim() === '' || Number.isNaN(n) ? null : n; };
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}
// your own order for pieces (set by dragging); pieces you haven't moved keep their usual order
function posOf(id, i) { const p = S.settings?.data?.pos?.[id]; return p != null ? p : (i + 1) * 1000; }
function ordered(list) { return list.map((it, i) => [it, posOf(it.id, i)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]); }
function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'closet';
  const [name, id, sub] = h.split('/');
  return { name, id, sub };
}
function go(path) { location.hash = '#/' + path; }
function sections() {
  const order = S.settings?.section_order?.length ? [...S.settings.section_order] : [...DEFAULT_SECTIONS];
  for (const it of S.items) if (it.section && !order.includes(it.section)) order.push(it.section);
  return order;
}
const inCity = (it) => S.city === 'all' || it.city === S.city;
// seasons: each piece is summer, autumn/winter or all year. a first guess comes from its section and name; you can change it.
const SEASONS = { all: 'all year', summer: 'summer', winter: 'autumn / winter' };
function seasonGuess(it) {
  const n = (it.name || '').toLowerCase();
  if (['shorts', 'summer dresses', 'sandals', 'swimwear', 'vests'].includes(it.section) || /linen|bikini|swim|sandal|summer|crochet|espadrille|raffia|straw|broderie|halter/.test(n)) return 'summer';
  if (['knits', 'jumpers', 'coats'].includes(it.section) || /wool|cashmere|knit|cardigan|jumper|sweater|boot|coat|scarf|fleece|corduroy|cord |velvet|puffer|shearling|tartan|turtleneck|roll neck|christmas/.test(n)) return 'winter';
  return 'all';
}
const seasonOf = (it) => S.settings?.data?.season?.[it.id] || seasonGuess(it);
const inSeason = (it) => S.season === 'all' || [S.season, 'all'].includes(seasonOf(it));
const inView = (it) => inCity(it) && inSeason(it);
async function setSeason(ids, v) {
  const season = { ...(S.settings.data?.season || {}) };
  for (const id of ids) season[id] = v;
  await saveSettings({ data: { ...(S.settings.data || {}), season } });
}
const debouncers = new Map();
function debounce(key, fn, ms = 600) { clearTimeout(debouncers.get(key)); debouncers.set(key, setTimeout(fn, ms)); }

async function must(p) {
  const { data, error } = await p;
  if (error) { console.error(error); toast('something went wrong: ' + (error.message || error)); throw error; }
  return data;
}

// ---------- photos ----------
async function signedUrls(paths) {
  const need = [...new Set(paths.filter((p) => p && !urlCache.has(p) && !missing.has(p)))];
  if (!need.length) return;
  for (let i = 0; i < need.length; i += 100) {
    const chunk = need.slice(i, i + 100);
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(chunk, URL_TTL);
    if (error) { console.error(error); continue; }
    for (const d of data) { if (d.signedUrl && !d.error) urlCache.set(d.path, d.signedUrl); else if (d.path) missing.add(d.path); }
  }
  persistUrls();
}
async function hydrateImages() {
  const imgs = [...document.querySelectorAll('img[data-path]')];
  await signedUrls(imgs.map((i) => i.dataset.path));
  const fallbacks = imgs.filter((i) => !urlCache.has(i.dataset.path) && i.dataset.fallback);
  if (fallbacks.length) await signedUrls(fallbacks.map((i) => i.dataset.fallback));
  for (const img of imgs) {
    const u = urlCache.get(img.dataset.path) || (img.dataset.fallback && urlCache.get(img.dataset.fallback));
    if (u && img.src !== u) img.src = u;
    if (img.dataset.fallback) img.onerror = () => { const f = urlCache.get(img.dataset.fallback); if (f && img.src !== f) img.src = f; };
    if (img.dataset.fallback && missing.has(img.dataset.path)) queueThumb(img.dataset.path, img.dataset.fallback);
  }
}
// quietly make thumbnails for older items that don't have one yet
const thumbQueue = []; let thumbBusy = false; const thumbTried = new Set();
function queueThumb(path, from) {
  if (thumbTried.has(path)) return; thumbTried.add(path); thumbQueue.push([path, from]);
  if (!thumbBusy) runThumbs();
}
async function runThumbs() {
  thumbBusy = true;
  while (thumbQueue.length) {
    const [path, from] = thumbQueue.shift();
    try {
      const u = urlCache.get(from); if (!u) continue;
      const blob = await (await fetch(u)).blob();
      await upload(path, await makeThumb(blob)); missing.delete(path);
    } catch (e) { console.error(e); }
  }
  thumbBusy = false;
}
const pic = (path, alt = '', cls = '') => path
  ? `<img data-path="${esc(path)}" alt="${esc(alt)}" class="${cls}" loading="lazy">`
  : `<span class="muted small">no photo</span>`;
const itemPic = (it) => it.image_path ? pic(it.image_path, it.name) : pic(it.original_path, it.name, 'photo');
const thumbPath = (it) => (it.image_path ? it.image_path.replace(/[^/]+$/, 'thumb.webp') : null);
// small picture for grids and lists; falls back to the full cut-out if there's no thumbnail yet
const itemThumb = (it) => it.image_path
  ? `<img data-path="${esc(thumbPath(it))}" data-fallback="${esc(it.image_path)}" alt="${esc(it.name)}" loading="lazy">`
  : it.original_path ? pic(it.original_path, it.name, 'photo')
  : `<span style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:100%;height:100%;padding:10px;text-align:center;font-size:12px;line-height:1.3;color:var(--muted);border:1.5px dashed var(--line2);border-radius:10px">${I.camera}<span>${esc(it.name || 'untitled')}</span></span>`;
async function makeThumb(blob) {
  const c = canvasFrom(await loadImage(blob), 360);
  const webp = await toBlob(c, 'image/webp', 0.82);
  return webp && webp.type === 'image/webp' ? webp : toBlob(c, 'image/png');
}

async function upload(path, blob) {
  await must(sb.storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: blob.type || 'image/jpeg', cacheControl: '31536000' }));
  urlCache.delete(path);
  return path;
}

function loadImage(fileOrBlob) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(fileOrBlob);
    const img = new Image();
    img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = () => rej(new Error('could not read this photo'));
    img.src = url;
  });
}
function canvasFrom(img, max) {
  const s = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const c = document.createElement('canvas');
  c.width = Math.round((img.naturalWidth || img.width) * s); c.height = Math.round((img.naturalHeight || img.height) * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
const toBlob = (c, type, q) => new Promise((r) => c.toBlob(r, type, q));
async function encodeCutout(c) {
  const webp = await toBlob(c, 'image/webp', 0.86);
  if (webp && webp.type === 'image/webp') return webp;
  return toBlob(c, 'image/png');
}
function hasAlpha(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let transparent = 0;
  for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 200) transparent++;
  return transparent / (d.length / 28) > 0.05;
}
function trim(c, pad = 12) {
  const ctx = c.getContext('2d'); const { width: w, height: h } = c;
  const d = ctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 <= x0 || y1 <= y0) return c;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w, x1 + pad); y1 = Math.min(h, y1 + pad);
  const out = document.createElement('canvas'); out.width = x1 - x0; out.height = y1 - y0;
  out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

// colour detection: k-means on the cut-out's visible pixels, matched to vinted-style colour names
function toLab([r, g, b]) {
  const f = (v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
  let R = f(r), G = f(g), B = f(b);
  let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const g3 = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  X = g3(X); Y = g3(Y); Z = g3(Z);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const COLOUR_LAB = Object.entries(COLOURS).map(([n, h]) => [n, toLab(hexRgb(h))]);
function nearestColour(rgb) {
  const L = toLab(rgb); let best = null, bd = Infinity;
  for (const [n, l] of COLOUR_LAB) { const d = (L[0] - l[0]) ** 2 + (L[1] - l[1]) ** 2 + (L[2] - l[2]) ** 2; if (d < bd) { bd = d; best = n; } }
  return best;
}
function detectColours(c, transparentBg) {
  const ctx = c.getContext('2d'); const { width: w, height: h } = c;
  const d = ctx.getImageData(0, 0, w, h).data; const px = [];
  const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 5000)));
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    if (!transparentBg) { const cx = Math.abs(x / w - 0.5), cy = Math.abs(y / h - 0.5); if (cx > 0.3 || cy > 0.35) continue; }
    const i = (y * w + x) * 4; if (d[i + 3] < 200) continue; px.push([d[i], d[i + 1], d[i + 2]]);
  }
  if (px.length < 20) return [];
  const k = 3; let cents = [px[0], px[Math.floor(px.length / 2)], px[px.length - 1]].map((p) => [...p]); let counts = [];
  for (let it = 0; it < 10; it++) {
    const sums = cents.map(() => [0, 0, 0]); counts = cents.map(() => 0);
    for (const p of px) {
      let bi = 0, bd = Infinity;
      cents.forEach((cc, j) => { const dd = (p[0] - cc[0]) ** 2 + (p[1] - cc[1]) ** 2 + (p[2] - cc[2]) ** 2; if (dd < bd) { bd = dd; bi = j; } });
      sums[bi][0] += p[0]; sums[bi][1] += p[1]; sums[bi][2] += p[2]; counts[bi]++;
    }
    cents = cents.map((cc, j) => (counts[j] ? sums[j].map((s) => s / counts[j]) : cc));
  }
  const ranked = cents.map((cc, j) => ({ name: nearestColour(cc), share: counts[j] / px.length })).sort((a, b) => b.share - a.share);
  const out = [];
  for (const r of ranked) if (r.share >= 0.2 && !out.includes(r.name)) out.push(r.name);
  return out.slice(0, 2);
}

let bgModule = null;
async function cutOut(blob, onProgress) {
  if (!bgModule) bgModule = await import(BG_REMOVAL_URL);
  return bgModule.removeBackground(blob, {
    model: 'isnet_quint8',
    output: { format: 'image/png' },
    progress: (key, cur, total) => { if (key.startsWith('fetch') && total) onProgress?.(cur / total); },
  });
}

// split a cut-out that holds several separate pieces (laid apart on a bed or floor)
function components(c) {
  const w = c.width, h = c.height, g = 4, gw = Math.ceil(w / g), gh = Math.ceil(h / g);
  const d = c.getContext('2d').getImageData(0, 0, w, h).data;
  const on = new Uint8Array(gw * gh), lab = new Int32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const px = Math.min(w - 1, x * g + 2), py = Math.min(h - 1, y * g + 2);
    on[y * gw + x] = d[(py * w + px) * 4 + 3] > 40 ? 1 : 0;
  }
  const comps = []; let total = 0;
  for (let i = 0; i < on.length; i++) {
    if (!on[i] || lab[i]) continue;
    const id = comps.length + 1; const stack = [i]; lab[i] = id;
    let n = 0, x0 = gw, y0 = gh, x1 = 0, y1 = 0;
    while (stack.length) {
      const j = stack.pop(); n++; const x = j % gw, y = (j / gw) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const k = ny * gw + nx; if (on[k] && !lab[k]) { lab[k] = id; stack.push(k); }
      }
    }
    comps.push({ id, n, x0, y0, x1, y1 }); total += n;
  }
  const big = comps.filter((cp) => cp.n >= Math.max(40, total * 0.05));
  big.sort((a, b) => (Math.abs(a.y0 - b.y0) > gh * 0.15 ? a.y0 - b.y0 : a.x0 - b.x0));
  return { comps: big, lab, gw, gh, g };
}
function maskComponent(c, info, cp) {
  const { lab, gw, gh, g } = info; const pad = 2;
  const cx0 = Math.max(0, cp.x0 - pad), cy0 = Math.max(0, cp.y0 - pad), cx1 = Math.min(gw - 1, cp.x1 + pad), cy1 = Math.min(gh - 1, cp.y1 + pad);
  const x0 = cx0 * g, y0 = cy0 * g, w = Math.min(c.width, (cx1 + 1) * g) - x0, h = Math.min(c.height, (cy1 + 1) * g) - y0;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d'); ctx.drawImage(c, x0, y0, w, h, 0, 0, w, h);
  const im = ctx.getImageData(0, 0, w, h); const d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = ((x0 + x) / g) | 0, gy = ((y0 + y) / g) | 0; let mine = false;
    for (let dy = -1; dy <= 1 && !mine; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = gx + dx, ny = gy + dy;
      if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && lab[ny * gw + nx] === cp.id) { mine = true; break; }
    }
    if (!mine) d[(y * w + x) * 4 + 3] = 0;
  }
  ctx.putImageData(im, 0, 0);
  return { canvas: out, box: [x0 / c.width, y0 / c.height, w / c.width, h / c.height] };
}
function cropRel(c, [rx, ry, rw, rh]) {
  const out = document.createElement('canvas'); out.width = Math.max(1, Math.round(rw * c.width)); out.height = Math.max(1, Math.round(rh * c.height));
  out.getContext('2d').drawImage(c, rx * c.width, ry * c.height, rw * c.width, rh * c.height, 0, 0, out.width, out.height);
  return out;
}

// sorting helper: recognises the type of piece on the phone itself (downloaded once, then kept)
let clipPromise = null;
function getClassifier(onProgress) {
  if (!clipPromise) clipPromise = (async () => {
    const { pipeline, env } = await import(CLIP_URL);
    env.allowLocalModels = false;
    const files = {};
    return pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', {
      dtype: 'q8',
      progress_callback: (p) => {
        if (p.status === 'progress' && p.total) {
          files[p.file] = [p.loaded, p.total]; const v = Object.values(files);
          onProgress?.(v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0));
        }
      },
    });
  })().catch((e) => { clipPromise = null; throw e; });
  return clipPromise;
}
async function guessType(c, onStep) {
  try {
    const clf = await getClassifier((p) => onStep?.(`getting the sorting helper ready (first time only) ${Math.round(p * 100)}%`));
    onStep?.('recognising…');
    const flat = document.createElement('canvas'); const k = Math.min(1, 448 / Math.max(c.width, c.height));
    flat.width = Math.round(c.width * k); flat.height = Math.round(c.height * k);
    const ctx = flat.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, flat.width, flat.height); ctx.drawImage(c, 0, 0, flat.width, flat.height);
    const url = URL.createObjectURL(await toBlob(flat, 'image/jpeg', 0.9));
    const out = await clf(url, TYPES.map((t) => t[0]), { hypothesis_template: 'a product photo of {}' });
    URL.revokeObjectURL(url);
    const top = [...out].sort((a, b) => b.score - a.score)[0];
    return TYPES.find((t) => t[0] === top.label) || null;
  } catch (e) { console.error(e); return null; }
}

// prepare one photo: original (jpeg) + cut-out + colours + a guessed section and name.
// with "several items in each photo" on, returns one entry per separate piece.
async function preparePhoto(file, onStep, opts = {}) {
  const img = await loadImage(file);
  const big = canvasFrom(img, 1600);
  let pieces = []; let note = '';
  if (hasAlpha(big)) {
    pieces = [{ cut: trim(canvasFrom(img, 1000)), orig: big }];
  } else if (S.autoCut) {
    try {
      onStep?.('cutting out…');
      const small = canvasFrom(img, 1024);
      const pngBlob = await cutOut(await toBlob(small, 'image/jpeg', 0.9), (p) => onStep?.(`getting the cut-out helper ready (first time only) ${Math.round(p * 100)}%`));
      const full = document.createElement('canvas'); full.width = small.width; full.height = small.height;
      full.getContext('2d').drawImage(await loadImage(pngBlob), 0, 0, full.width, full.height);
      const info = S.multi && !opts.single ? components(full) : null;
      if (info && info.comps.length > 1) {
        pieces = info.comps.map((cp) => { const m = maskComponent(full, info, cp); return { cut: trim(m.canvas), orig: cropRel(big, m.box) }; });
      } else pieces = [{ cut: trim(full), orig: big }];
    } catch (e) {
      console.error(e); note = "couldn't cut this one out — the original photo is used";
      pieces = [{ cut: null, orig: big }];
    }
  } else pieces = [{ cut: null, orig: big }];

  const out = [];
  for (const pc of pieces) {
    const colours = detectColours(pc.cut || pc.orig, !!pc.cut);
    const guess = S.autoSort ? await guessType(pc.cut || pc.orig, onStep) : null;
    const cutBlob = pc.cut ? await encodeCutout(pc.cut) : null;
    const original = await toBlob(pc.orig, 'image/jpeg', 0.82);
    out.push({
      original, cut: cutBlob, colours, note,
      section: guess?.[1], name: guess ? `${colours[0] ? colours[0] + ' ' : ''}${guess[2]}` : '',
      preview: URL.createObjectURL(cutBlob || original),
    });
  }
  return out;
}

// ---------- data ----------
async function loadAll() {
  const [items, settings, wishlist, searches, results, collages] = await Promise.all([
    must(sb.from('items').select('*').order('created_at', { ascending: true })),
    must(sb.from('settings').select('*').maybeSingle()),
    must(sb.from('wishlist').select('*').order('created_at', { ascending: false })),
    must(sb.from('searches').select('*').order('created_at', { ascending: false })),
    must(sb.from('search_results').select('*').order('created_at', { ascending: false })),
    must(sb.from('collages').select('*').order('updated_at', { ascending: false })),
  ]);
  S.items = items; S.wishlist = wishlist; S.searches = searches; S.results = results; S.collages = collages;
  S.settings = settings || await must(sb.from('settings').insert({}).select().single());
  // one-time: add the "fancy dresses" section right after dresses
  if (!S.settings.data?.addedFancy) {
    const o = [...(S.settings.section_order || DEFAULT_SECTIONS)];
    if (!o.includes('fancy dresses')) o.splice(o.includes('dresses') ? o.indexOf('dresses') + 1 : o.length, 0, 'fancy dresses');
    await saveSettings({ section_order: o, data: { ...(S.settings.data || {}), addedFancy: true } });
  }
  // one-time: add summer dresses
  if (!S.settings.data?.addedSummer) {
    const o = sections();
    if (!o.includes('summer dresses')) o.splice(o.includes('short dresses') ? o.indexOf('short dresses') + 1 : o.includes('dresses') ? o.indexOf('dresses') : o.length, 0, 'summer dresses');
    await saveSettings({ section_order: o, data: { ...(S.settings.data || {}), addedSummer: true } });
  }
  // one-time: vests / long sleeves / going out tops / sneakers, a tidier order, and listing categories that match
  if (!S.settings.data?.sections3) {
    const cur = sections();
    const o = [...SECTION_ORDER_V3.filter((x) => cur.includes(x) || ['vests', 'long sleeves', 'going out tops', 'sneakers'].includes(x)), ...cur.filter((x) => !SECTION_ORDER_V3.includes(x))];
    const rules = [
      [/\b(vest|tank|cami|camisole)\b/, ['tops'], 'vests'],
      [/long[ -]?sleeve/, ['tops'], 'long sleeves'],
      [/corset|bustier|sequin|going[ -]out/, ['tops'], 'going out tops'],
      [/sneaker|trainer|runner|samba|gazelle/, ['shoes'], 'sneakers'],
    ];
    const moves = {};
    for (const it of S.items) {
      const n = (it.name || '').toLowerCase();
      const r = rules.find(([re, from]) => re.test(n) && from.includes(it.section));
      if (r) (moves[r[2]] ||= []).push(it);
    }
    for (const [sec, list] of Object.entries(moves)) {
      try { await must(sb.from('items').update({ section: sec }).in('id', list.map((x) => x.id))); for (const it of list) it.section = sec; } catch (e) { console.error(e); }
    }
    const bySec = {};
    for (const it of S.items) if (SECTION_CATEGORY[it.section] && autoCategory(it.category) && it.category !== SECTION_CATEGORY[it.section]) (bySec[it.section] ||= []).push(it);
    for (const [sec, list] of Object.entries(bySec)) {
      try { await must(sb.from('items').update({ category: SECTION_CATEGORY[sec] }).in('id', list.map((x) => x.id))); for (const it of list) it.category = SECTION_CATEGORY[sec]; } catch (e) { console.error(e); }
    }
    await saveSettings({ section_order: o, data: { ...(S.settings.data || {}), sections3: true } });
  }
  // one-time: trim imported notes down to the description and the original price
  if (!S.settings.data?.cleanNotes1) {
    const tidy = (n) => n
      .replace(/\s*Photo is the shop’s picture — swap in your own before selling\.?/g, '')
      .replace(/ \(ref [^,)]+, ([^)]+)\), size [^.]+\./, ' ($1).')
      .replace(/Bought online on \d+ \w+ \d{4} for (£[\d.]+) \(order \d+\)\./, 'Original price $1.')
      .replace(/^bought from [^.]*? on \d+ \w+ \d{4}(?: for (£[\d.]+))?(?: \(order [^)]*\))?\.?/i, (m, p) => (p ? `Original price ${p}.` : ''))
      .replace(/\s*Kids size [^.]+\./, '')
      .replace(/\s{2,}/g, ' ').trim();
    for (const it of S.items) {
      if (!it.notes) continue; const n = tidy(it.notes);
      if (n !== it.notes) { try { await must(sb.from('items').update({ notes: n }).eq('id', it.id)); it.notes = n; } catch (e) { console.error(e); } }
    }
    await saveSettings({ data: { ...(S.settings.data || {}), cleanNotes1: true } });
  }
  // one-time: a jumpers section (right before knits), with jumpers and sweaters moved out of knits
  if (!S.settings.data?.addedJumpers) {
    const o = sections();
    if (!o.includes('jumpers')) o.splice(o.includes('knits') ? o.indexOf('knits') : o.length, 0, 'jumpers');
    const list = S.items.filter((it) => it.section === 'knits' && /jumper|sweater|pullover|crew ?neck|turtleneck|roll ?neck|polo neck/.test((it.name || '').toLowerCase()) && !/cardigan/.test((it.name || '').toLowerCase()));
    if (list.length) {
      try {
        await must(sb.from('items').update({ section: 'jumpers' }).in('id', list.map((x) => x.id)));
        for (const it of list) { it.section = 'jumpers'; const c = categoryPatch(it, 'jumpers'); if (c.category) { it.category = c.category; sb.from('items').update(c).eq('id', it.id).then(() => {}); } }
      } catch (e) { console.error(e); }
    }
    await saveSettings({ section_order: o, data: { ...(S.settings.data || {}), addedJumpers: true } });
    if (list.length) setTimeout(() => toast(`new jumpers section — ${list.length} piece${list.length === 1 ? '' : 's'} moved in from knits`, 5000), 900);
  }
  // one-time: add the december sections and move obvious pieces into them
  if (!S.settings.data?.addedSections2) {
    const o = sections();
    for (const [name, after] of NEW_SECTIONS) if (!o.includes(name)) o.splice(o.includes(after) ? o.indexOf(after) + 1 : o.length, 0, name);
    const moves = {};
    for (const it of S.items) {
      const n = (it.name || '').toLowerCase();
      const rule = AUTO_MOVE.find(([re, from]) => re.test(n) && (!from || from.includes(it.section)));
      if (rule && it.section !== rule[2]) (moves[rule[2]] ||= []).push(it);
    }
    let moved = 0;
    for (const [sec, list] of Object.entries(moves)) {
      try { await must(sb.from('items').update({ section: sec }).in('id', list.map((x) => x.id))); for (const it of list) it.section = sec; moved += list.length; } catch (e) { console.error(e); }
    }
    await saveSettings({ section_order: o, data: { ...(S.settings.data || {}), addedSections2: true } });
    if (moved) setTimeout(() => toast(`new sections added — ${moved} pieces moved into them`, 5000), 800);
  }
}
async function saveItem(it, patch) {
  if (patch.section && patch.section !== it.section) patch = { ...categoryPatch(it, patch.section), ...patch };
  Object.assign(it, patch, { updated_at: new Date().toISOString() });
  await must(sb.from('items').update({ ...patch, updated_at: it.updated_at }).eq('id', it.id));
}
async function saveSettings(patch) {
  Object.assign(S.settings, patch);
  await must(sb.from('settings').update(patch).eq('user_id', uid()));
}

// ---------- views ----------
function nav(active) {
  const tab = (key, href, icon, label) => `<a href="#/${href}" class="${active === key ? 'on' : ''}" ${active === key ? 'aria-current="page"' : ''}>${icon}<span class="sr">${label}</span></a>`;
  return `<nav class="nav" aria-label="main">${tab('closet', 'closet', I.closet, 'closet')}${tab('collages', 'collages', I.collage, 'collages')}${tab('sell', 'sell', I.tag, 'to sell')}${tab('wishlist', 'wishlist', I.heart(false).replace('18', '22').replace('18', '22'), 'wishlist')}${tab('search', 'search', I.search, 'search')}</nav>`;
}

function viewLogin() {
  return `<main class="login">
    <h1 class="bubble">marti's closet${BUBBLE_TAIL}</h1>
    <p class="muted">sign in to your closet.</p>
    <form id="login" class="stack">
      <label class="stack" style="gap:6px"><span class="small muted">email</span><input class="input" type="email" name="email" autocomplete="username" required></label>
      <label class="stack" style="gap:6px"><span class="small muted">password</span><input class="input" type="password" name="password" autocomplete="current-password" minlength="8" required></label>
      <div class="err" id="login-err"></div>
      <button class="btn dark full" type="submit">sign in</button>
      <button class="btn full" type="button" data-act="signup">first time? create my account</button>
    </form>
  </main>`;
}

function tile(it) {
  // clean grid: just the picture; name, favourite and city live on the item page
  if (S.selecting) {
    const on = S.selected.has(it.id);
    return `<button class="tile" data-act="pick-item" data-id="${it.id}" aria-pressed="${on}" aria-label="${esc(it.name || 'untitled')}" style="border:none;background:none;padding:0;cursor:pointer">
      <span class="pic" style="${on ? 'outline:2px solid var(--accent);outline-offset:-2px;' : ''}">${itemThumb(it)}</span>
      <span style="position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:12px;border:2px solid ${on ? 'var(--accent)' : '#B8BFCC'};background:${on ? 'var(--accent)' : 'rgba(255,255,255,.9)'};color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1">${on ? '✓' : ''}</span></button>`;
  }
  return `<a href="#/item/${it.id}" class="tile" data-id="${it.id}" draggable="false" aria-label="${esc(it.name || 'untitled')}"><span class="pic">${itemThumb(it)}</span></a>`;
}

function viewCloset() {
  const closet = S.items.filter((i) => !['sold', 'listed', 'to_sell'].includes(i.status) && inView(i));
  const secs = sections();
  const chips = ['all', 'favourites', ...secs].map((s) => `<button class="chip ${S.section === s ? 'on' : ''}" data-act="section" data-v="${esc(s)}" ${s === 'favourites' ? `aria-label="favourites" style="padding:0 12px;display:flex;align-items:center"` : ''}>${s === 'favourites' ? I.heart(S.section === s) : esc(s)}</button>`).join('');
  let body = '';
  if (!S.items.length) {
    body = `<div class="empty stack"><p>your closet is empty.</p><p class="small">tap <b>+</b> to add photos — you can pick lots at once.</p></div>`;
  } else if (S.section === 'all' && S.reorder) {
    body = `<div class="card" style="padding:4px 6px 4px 14px">${secs.map((s, i) => {
      const n = closet.filter((x) => x.section === s).length;
      return `<div class="row" style="border-bottom:1px solid var(--tile);min-height:48px"><span style="flex:1;font-size:16px;font-weight:600">${esc(s)}</span><span class="muted">${n}</span>
        <button class="icon-btn" data-act="sec-up" data-i="${i}" aria-label="move ${esc(s)} up" ${i === 0 ? 'disabled style="opacity:.25"' : ''}>${I.up}</button>
        <button class="icon-btn" data-act="sec-down" data-i="${i}" aria-label="move ${esc(s)} down" ${i === secs.length - 1 ? 'disabled style="opacity:.25"' : ''}>${I.down}</button>
        ${n === 0 ? `<button class="icon-btn" data-act="sec-del" data-v="${esc(s)}" aria-label="remove section ${esc(s)}">${I.x}</button>` : ''}</div>`;
    }).join('')}
      <form id="add-section" class="row" style="padding:8px 0"><input class="input" name="name" placeholder="new section, e.g. swimwear" style="height:42px"><button class="btn" type="submit" style="height:42px">add</button></form></div>`;
  } else if (S.section === 'all') {
    body = secs.map((s) => {
      const list = ordered(closet.filter((x) => x.section === s)); if (!list.length) return '';
      const shut = S.folded.has(s);
      return `<section style="margin-bottom:${shut ? 10 : 22}px"><button class="section-head fold" data-act="fold" data-v="${esc(s)}" data-sec="${esc(s)}" aria-expanded="${!shut}"><h2 style="margin:0;font-size:17px;font-weight:600;color:var(--sechead);text-transform:lowercase">${esc(s)}</h2><span class="muted">${list.length}</span><span class="fold-arrow" style="margin-left:auto;color:var(--sechead);transform:rotate(${shut ? -90 : 0}deg)">${I.down}</span></button>${shut ? '' : `<div class="grid${S.cols}" data-sec="${esc(s)}">${list.map((i) => tile(i)).join('')}</div>`}</section>`;
    }).join('') || `<div class="empty">nothing in ${esc(S.city)} yet.</div>`;
  } else {
    const list = ordered(closet.filter((x) => (S.section === 'favourites' ? x.favourite : x.section === S.section)));
    body = list.length ? `<div class="grid${S.cols}">${list.map((i) => tile(i)).join('')}</div>` : `<div class="empty">nothing here yet.</div>`;
  }
  return `<main class="screen stack">
    <div class="hero-top stack">
    <div class="between">
      <div class="stack" style="gap:4px"><h1 class="bubble">marti's closet${BUBBLE_TAIL}</h1><span class="muted">${closet.length} items${S.season !== 'all' ? ` · ${SEASONS[S.season]}` : ''}</span></div>
      <div class="row" style="gap:6px">
        <a href="#/looks" class="round-btn looks-btn" aria-label="choose a look">${I.palette}</a>
        <button class="round-btn light season-btn" data-act="season" aria-label="season: ${SEASONS[S.season]}, tap to change" style="border:1px solid var(--line2)">${{ summer: I.sun, winter: I.moon, all: I.sunmoon }[S.season]}</button>
        <a href="#/more" class="round-btn light" aria-label="settings, import and backup" style="border:1px solid var(--line2)">${I.gear}</a>
        <button class="round-btn" aria-label="add items" data-act="add-sheet">${I.plus}</button>
      </div>
    </div>
    </div>
    <div class="seg" role="group" aria-label="city">${['london', 'milan', 'all'].map((c) => `<button class="${S.city === c ? 'on' : ''}" data-act="city" data-v="${c}" aria-pressed="${S.city === c}">${c}</button>`).join('')}</div>
    <div class="chips">${chips}</div>
    ${S.items.length && !S.reorder ? `<div class="between"><span class="muted">${S.selecting ? `${S.selected.size} selected` : ''}</span><div class="tlinks">
      ${S.selecting
        ? `<button data-act="select-all">select all</button><button class="on" data-act="selecting">cancel</button>`
        : `<button data-act="selecting">select</button>${S.section === 'all' ? '<button data-act="reorder">reorder</button>' : ''}${[3, 4].map((n) => `<button class="${S.cols === n ? 'on' : ''}" data-act="cols" data-v="${n}" aria-pressed="${S.cols === n}" aria-label="${n} per row">${n}</button>`).join('')}`}</div></div>` : ''}
    ${S.reorder ? `<div class="between"><span class="muted">move sections up or down</span><button class="btn dark" style="height:38px;font-size:14px" data-act="reorder">done</button></div>` : ''}
    ${body}
  </main>
  ${S.selecting && S.selected.size ? `<div class="bar"><div class="bar-inner" style="flex-wrap:wrap">
    <button class="btn accent" style="flex:1 1 100%" data-act="move-sheet">move to a section</button>
    <button class="btn" style="flex:1" data-act="season-sheet">season</button>
    <button class="btn" style="flex:1" data-act="bulk-city" data-v="london">to london</button>
    <button class="btn" style="flex:1" data-act="bulk-city" data-v="milan">to milan</button>
    <button class="btn" style="flex:none;color:#B3261E" data-act="bulk-delete" aria-label="delete selected">${I.x} delete</button>
  </div></div>` : ''}${nav('closet')}`;
}

function viewAdd() {
  const secs = sections();
  const rows = S.pending.map((p, i) => `<div class="card stack" style="gap:10px">
    <div class="row" style="align-items:flex-start">
      <div class="thumb" style="width:96px;height:96px">${p.preview ? `<img src="${p.preview}" alt="" class="${p.cut ? '' : 'photo'}">` : ''}</div>
      <div class="stack" style="gap:8px;flex:1;min-width:0">
        ${p.status === 'choose' ? `<span class="small" style="font-weight:600">${esc(p.fixedName || 'from your link')} — pick the photo to use</span><div class="row" style="gap:6px;overflow-x:auto">${p.images.map((u, k) => `<button class="thumb" style="width:64px;height:84px;border:none;padding:0;background:var(--cream);flex:none" data-act="link-img" data-i="${i}" data-k="${k}" aria-label="use photo ${k + 1}"><img src="${esc(u)}" alt="" class="photo" referrerpolicy="no-referrer"></button>`).join('')}</div>`
        : p.status === 'failed' ? `<span class="small">${esc(p.link || '')}</span>`
        : p.status !== 'ready' ? `<span class="muted small">${esc(p.status)}</span>${p.pct != null ? `<div class="progress"><div style="width:${Math.round(p.pct * 100)}%"></div></div>` : ''}` : `
        <input class="input" style="height:42px" data-act="p-name" data-i="${i}" value="${esc(p.name)}" placeholder="name, e.g. white poplin shirt" aria-label="name">
        <div class="row"><select class="input" style="height:42px" data-act="p-section" data-i="${i}" aria-label="section">${(secs.includes(p.section) ? secs : [...secs, p.section]).map((s) => `<option ${p.section === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <select class="input" style="height:42px" data-act="p-city" data-i="${i}" aria-label="city">${CITIES.map((c) => `<option ${p.city === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>`}
        ${p.note ? `<span class="small" style="color:var(--red)">${esc(p.note)}</span>` : ''}
      </div>
      <button class="icon-btn" data-act="p-remove" data-i="${i}" aria-label="remove this photo">${I.x}</button>
    </div>
    ${p.colours?.length ? `<div class="row small">${p.colours.map((c) => `<span class="swatch" style="background:${COLOURS[c]}"></span><span>${c}</span>`).join('')}</div>` : ''}
  </div>`).join('');
  const ready = S.pending.filter((p) => p.status === 'ready').length;
  return `<main class="screen has-bar stack">
    <div class="between"><a href="#/closet" class="icon-btn" aria-label="back">${I.back}</a><h1 class="hand" style="font-size:26px">add items</h1><span style="width:44px"></span></div>
    <div class="card stack" style="gap:0;padding:4px 16px">
      <label class="between" style="min-height:48px"><span>cut out backgrounds</span><input type="checkbox" data-act="autocut" ${S.autoCut ? 'checked' : ''} style="width:22px;height:22px"></label>
      <label class="between" style="min-height:48px;border-top:1px solid var(--line)"><span>sort and name automatically</span><input type="checkbox" data-act="autosort" ${S.autoSort ? 'checked' : ''} style="width:22px;height:22px"></label>
      <label class="between" style="min-height:48px;border-top:1px solid var(--line)"><span>several items in each photo</span><input type="checkbox" data-act="multi" ${S.multi ? 'checked' : ''} style="width:22px;height:22px"></label>
    </div>
    <p class="muted small" style="margin:0">${S.multi ? 'lay pieces flat with a hand’s width of space between them, on a plain background. pairs of shoes may come out as two — just delete one.' : 'one item per photo, on a plain background, in daylight.'} the first time, the helpers download once (about 200 mb), so use wi-fi.</p>
    ${rows || '<div class="empty">no photos yet.</div>'}
    <label class="btn ghost full">${I.plus} add more photos<input type="file" accept="image/*" multiple hidden data-act="pick"></label>
    ${linkBox()}
  </main>
  <div class="bar"><div class="bar-inner"><button class="btn accent full" data-act="save-pending" ${ready && !S.processing ? '' : 'disabled'}>${S.processing ? 'preparing photos…' : `save ${ready} item${ready === 1 ? '' : 's'}`}</button></div></div>${nav('closet')}`;
}

function listingReady(it) {
  const f = ['category', 'colours', 'brand', 'size', 'fabric', 'condition', 'price', 'parcel_size'];
  const done = f.filter((k) => (k === 'colours' ? it.colours?.length : it[k] !== null && it[k] !== undefined && it[k] !== '')).length;
  return [done, f.length];
}

function viewItem(id) {
  const it = S.items.find((x) => x.id === id);
  if (!it) return `<main class="screen"><a href="#/closet" class="icon-btn">${I.back}</a><div class="empty">this item isn't here any more.</div></main>${nav('closet')}`;
  const secs = sections();
  const [done, total] = listingReady(it);
  const showOriginal = S.showOriginal === it.id;
  const heroPath = showOriginal || !it.image_path ? it.original_path : it.image_path;
  const other = it.city === 'london' ? 'milan' : 'london';
  const field = (k, label, ph, type = 'text') => `<div class="field"><label for="f-${k}">${label}</label><input id="f-${k}" type="text" ${type === 'number' ? 'inputmode="decimal" data-num="1"' : ''} value="${esc(it[k] ?? '')}" placeholder="${ph}" data-act="field" data-k="${k}"></div>`;
  const select = (k, label, opts) => `<div class="field"><label for="f-${k}">${label}</label><select id="f-${k}" data-act="field" data-k="${k}"><option value="">choose</option>${opts.map((o) => `<option ${it[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`;
  const statusAction = {
    closet: `<button class="btn accent" style="flex:1" data-act="status" data-v="to_sell">${I.tag} sell this</button>`,
    to_sell: `<button class="btn" style="flex:1" data-act="unlist">not selling</button><button class="btn accent" style="flex:1" data-act="mark-listed">mark as listed</button>`,
    listed: `<button class="btn" style="flex:1" data-act="unlist">remove listing</button><button class="btn accent" style="flex:1" data-act="mark-sold">mark as sold</button>`,
    sold: `<button class="btn" style="flex:1" data-act="status" data-v="closet">back to my closet</button>`,
  }[it.status] || '';
  return `<main class="screen has-bar stack">
    <div class="between"><a href="javascript:history.back()" class="icon-btn" aria-label="back">${I.back}</a>
      <div class="row" style="gap:0"><button class="icon-btn" data-act="fav" data-id="${it.id}" style="color:var(--accent)" aria-label="${it.favourite ? 'remove from' : 'add to'} favourites" aria-pressed="${it.favourite}">${I.heart(it.favourite).replace(/18/g, '22')}</button>
      <button class="icon-btn" data-act="delete-item" aria-label="delete item">${I.x}</button></div></div>
    <div class="hero">${pic(heroPath, it.name, heroPath === it.original_path ? 'photo' : '')}</div>
    <label class="btn ${heroPath ? 'ghost' : 'accent'} full" style="${heroPath ? 'margin-top:-4px;font-size:13px;padding:6px' : ''}">${I.camera} ${heroPath ? 'replace photo' : 'add a photo — it makes the white cut-out'}<input type="file" accept="image/*" hidden data-act="mainphoto"></label>
    ${it.image_path && it.original_path ? `<div class="row" style="justify-content:center"><button class="chip ${showOriginal ? '' : 'on'}" data-act="hero" data-v="cut">clean cut-out</button><button class="chip ${showOriginal ? 'on' : ''}" data-act="hero" data-v="orig">original photo</button></div>` : ''}
    <div class="stack" style="gap:2px">
      <input class="hand" style="font-size:24px;border:none;background:transparent;padding:0;width:100%" value="${esc(it.name)}" placeholder="name this piece" data-act="field" data-k="name" aria-label="name">
    </div>
    <div class="between card" style="padding:6px 6px 6px 14px"><span class="row" style="gap:8px">${I.list} in ${esc(it.section || 'no section')}</span><button class="btn" style="height:38px;font-size:14px" data-act="move-sheet">change section</button></div>
    <div class="row" style="flex-wrap:wrap">${(it.colours || []).map((c) => `<button class="chip" data-act="colour-del" data-v="${esc(c)}" aria-label="remove colour ${esc(c)}" style="display:flex;align-items:center;gap:6px"><span class="swatch" style="background:${COLOURS[c] || '#ccc'}"></span>${esc(c)} ×</button>`).join('')}
      <select class="chip" data-act="colour-add" aria-label="add a colour"><option value="">+ colour</option>${Object.keys(COLOURS).map((c) => `<option>${c}</option>`).join('')}</select></div>
    <div class="between card" style="padding:6px 6px 6px 14px"><span class="row" style="gap:8px">${I.pin} in ${esc(it.city)}</span><button class="btn" style="height:38px;font-size:14px" data-act="move" data-v="${other}">move to ${other}</button></div>
    <div class="between card" style="padding:6px 6px 6px 14px;flex-wrap:wrap;gap:6px"><span class="row" style="gap:8px">${{ summer: I.sun, winter: I.moon, all: I.sunmoon }[seasonOf(it)]} ${SEASONS[seasonOf(it)]}</span><div class="row" style="gap:6px">${Object.entries(SEASONS).map(([k, v]) => `<button class="chip ${seasonOf(it) === k ? 'on' : ''}" style="height:34px;font-size:14px" data-act="set-season" data-v="${k}">${k === 'winter' ? 'autumn/winter' : v}</button>`).join('')}</div></div>
    ${it.status !== 'closet' ? `<div class="row"><span class="pill accent">${{ to_sell: 'ready to list', listed: 'listed' + (it.listed_on?.length ? ' on ' + it.listed_on.join(' & ') : ''), sold: 'sold' + (it.sold_price ? ' for ' + money(it.sold_price) : '') }[it.status]}</span></div>` : ''}
    <section class="card stack" style="gap:2px">
      <div class="between" style="padding-bottom:4px"><h2 class="hand" style="font-size:17px">listing details</h2><span class="small" style="font-weight:600;color:var(--accent)">${done} of ${total} ready</span></div>
      ${field('category', 'category', 'e.g. women › tops › shirts')}
      ${field('brand', 'brand', 'add brand')}
      ${field('size', 'size', 'add size')}
      ${field('fabric', 'fabric', 'e.g. 100% cotton')}
      ${select('condition', 'condition', CONDITIONS)}
      ${field('price', 'price (€)', 'add price', 'number')}
      ${select('parcel_size', 'parcel size', PARCELS)}
      <div class="field" style="align-items:flex-start;padding-top:10px"><label for="f-notes">notes</label><textarea id="f-notes" rows="2" style="flex:1;border:none;background:transparent;font-size:16px;resize:vertical" placeholder="anything a buyer should know" data-act="field" data-k="notes">${esc(it.notes)}</textarea></div>
      <div class="row" style="padding-top:10px;flex-wrap:wrap;gap:8px">
        ${it.label_path ? `<div class="thumb">${pic(it.label_path, 'label', 'photo')}</div>` : ''}
        ${(it.extra_paths || []).map((p) => `<div class="thumb">${pic(p, 'extra photo', 'photo')}</div>`).join('')}
      </div>
      <label class="btn ghost full" style="margin-top:6px">${I.camera} ${it.label_path ? 'replace label photo' : 'add a photo of the label'}<input type="file" accept="image/*" hidden data-act="label"></label>
      <label class="btn ghost full" style="margin-top:6px">${I.camera} add extra photos for listings<input type="file" accept="image/*" multiple hidden data-act="extras"></label>
      <a href="#/list/${it.id}" class="btn dark full" style="margin-top:6px">${I.tag} list this — copy & paste for vinted / depop</a>
    </section>
  </main>
  <div class="bar"><div class="bar-inner"><a href="#/collages" class="btn" aria-label="collages" style="width:52px;padding:0">${I.collage}</a>${statusAction}</div></div>${nav('closet')}`;
}

function viewList(id) {
  const it = S.items.find((x) => x.id === id);
  if (!it) return `<main class="screen"><a href="#/sell" class="icon-btn">${I.back}</a><div class="empty">item not found.</div></main>${nav('sell')}`;
  const f = listingFields(it);
  const photos = [it.original_path, ...(it.extra_paths || []), it.label_path].filter(Boolean);
  return `<main class="screen has-bar stack">
    <div class="between"><a href="#/item/${it.id}" class="icon-btn" aria-label="back">${I.back}</a><h1 class="hand" style="font-size:26px">list this</h1><span style="width:44px"></span></div>
    <div class="row">${photos.map((p) => `<div class="thumb" style="width:72px;height:72px">${pic(p, '', 'photo')}</div>`).join('')}</div>
    <button class="btn ${S.prepared?.id === it.id ? 'accent' : ''} full" data-act="save-photos" ${S.preparing ? 'disabled' : ''}>${I.camera} ${S.preparing ? 'getting photos…' : S.prepared?.id === it.id ? 'tap to save — choose "save images"' : `get ${photos.length} photo${photos.length === 1 ? '' : 's'} for the listing`}</button>
    ${(() => { const miss = [!it.condition && 'condition', !it.parcel_size && 'parcel size', !it.price && 'price', !photos.length && 'photos', !it.size && 'size'].filter(Boolean); return miss.length ? `<div class="card small" style="border-color:var(--red);color:var(--red)">still needed before listing: ${miss.join(', ')}. <a href="#/item/${it.id}" style="text-decoration:underline">add them on the item page</a>.</div>` : ''; })()}
    <p class="muted small" style="margin:0">then open vinted, depop or ebay, add the photos, and copy each field across.</p>
    ${f.map(([k, v], i) => `<div class="card stack" style="gap:6px;padding:12px 14px">
      <div class="between"><span class="small muted">${k}</span><button class="btn" style="height:36px;font-size:14px;padding:0 12px" data-act="copy-field" data-i="${i}" ${v ? '' : 'disabled'}>copy</button></div>
      <div style="white-space:pre-wrap;font-size:15px;text-transform:none">${v ? esc(v) : '<span class="muted">—</span>'}</div></div>`).join('')}
  </main>
  <div class="bar"><div class="bar-inner"><button class="btn accent full" data-act="mark-listed">done — mark as listed</button></div></div>${nav('sell')}`;
}

function viewSell() {
  const groups = [['to_sell', 'to sell'], ['listed', 'listed'], ['sold', 'sold']];
  const row = (it) => `<a href="#/item/${it.id}" class="list-row"><div class="thumb">${itemThumb(it)}</div>
    <div style="flex:1;min-width:0"><div style="font-weight:600">${esc(it.name || 'untitled')}</div><div class="muted small">${esc(it.city)}${it.size ? ' · size ' + esc(it.size) : ''} · ${it.status === 'sold' ? 'sold ' + money(it.sold_price) : money(it.price)}</div></div>
    <span class="pill ${it.status === 'sold' ? 'dark' : ''}">${it.status === 'to_sell' ? listingReady(it).join(' of ') : it.status === 'listed' ? (it.listed_on || []).join(' & ') || 'listed' : 'sold'}</span></a>`;
  const ready = S.items.filter((i) => i.status === 'to_sell').length;
  const earned = S.items.filter((i) => i.status === 'sold').reduce((a, i) => a + (Number(i.sold_price) || 0), 0);
  return `<main class="screen stack">
    <h1 class="hand">to sell</h1>
    <div class="card stack" style="gap:4px"><b>${ready} item${ready === 1 ? '' : 's'} ready to list</b><span class="small muted">tell claude "list my to sell items" and it will write the listings and post them on vinted or depop. you approve each one.${earned ? ` sold so far: ${money(earned)}.` : ''}</span></div>
    ${groups.map(([k, label]) => { const list = S.items.filter((i) => i.status === k); return `<section><div class="between"><h2 class="hand" style="font-size:17px">${label}</h2><span class="muted">${list.length}</span></div>${list.length ? list.map(row).join('') : '<p class="muted small" style="margin:4px 0 0">nothing here yet.</p>'}</section>`; }).join('')}
  </main>${nav('sell')}`;
}

function viewWishlist() {
  const card = (w) => {
    const good = w.good_price != null && w.current_price != null && Number(w.current_price) <= Number(w.good_price);
    const last = (w.history || []).slice(-1)[0];
    const status = good ? '<span class="pill accent">good price now</span>' : last?.error ? '<span class="pill">couldn’t read the price</span>' : w.last_checked ? '<span class="pill">watching</span>' : '<span class="pill">not checked yet</span>';
    const box = (k, label) => `<label style="background:${k === 'good_price' ? '#E8ECF3' : 'var(--tile)'};border-radius:10px;padding:6px 10px;display:flex;flex-direction:column;gap:2px"><span class="small muted">${label} (${esc(w.currency || '€')})</span><input type="text" inputmode="decimal" data-num="1" value="${esc(w[k] ?? '')}" placeholder="—" data-act="w-field" data-id="${w.id}" data-k="${k}" style="border:none;background:transparent;font-size:16px;font-weight:600;padding:0;width:100%"></label>`;
    return `<div class="card stack" style="gap:10px">
      <div class="row" style="align-items:flex-start">${w.image_path && /^https?:/.test(w.image_path) ? `<a href="${esc(w.url)}" target="_blank" rel="noopener" class="thumb" style="width:56px;height:56px;border-radius:10px;overflow:hidden;flex:none"><img src="${esc(w.image_path)}" alt="" class="photo" referrerpolicy="no-referrer" loading="lazy"></a>` : ''}<div style="flex:1;min-width:0" class="stack">
        <input value="${esc(w.name)}" placeholder="what is it?" data-act="w-field" data-id="${w.id}" data-k="name" style="border:none;background:transparent;font-weight:600;font-size:17px;padding:0" aria-label="name">
        <input value="${esc(w.shop)}" placeholder="shop" data-act="w-field" data-id="${w.id}" data-k="shop" class="small muted" style="border:none;background:transparent;padding:0;font-size:14px" aria-label="shop">
        ${(() => { try { const u = new URL(w.url); return u.pathname.length <= 1 ? '<span class="small" style="color:var(--red)">this is the shop’s homepage — paste the product page link instead</span>' : ''; } catch { return ''; } })()}
        <div class="row" style="gap:8px;flex-wrap:wrap">${status}${w.url ? `<a href="${esc(w.url)}" target="_blank" rel="noopener" class="pill" style="gap:4px">${I.link} open</a>` : ''}</div></div>
        <button class="icon-btn" data-act="w-del" data-id="${w.id}" aria-label="remove from wishlist">${I.x}</button></div>
      <div class="grid3" style="gap:8px">${box('current_price', 'now')}${box('usual_price', 'usually')}${box('good_price', 'good price')}</div>
      ${w.last_checked ? `<span class="small muted">checked ${new Date(w.last_checked).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${w.history?.some((h) => h.price) ? ' · recent prices: ' + esc(w.history.filter((h) => h.price).slice(-4).map((h) => money(h.price, w.currency)).join(', ')) : ''}</span>` : ''}
    </div>`;
  };
  return `<main class="screen stack">
    <h1 class="hand">wishlist</h1>
    <form id="add-wish" class="row"><input class="input" name="url" type="url" placeholder="paste a product link" aria-label="product link"><button class="btn dark" type="submit">add</button></form>
    ${S.wishlist.length ? S.wishlist.map(card).join('') : '<div class="empty">paste a link to start watching a price.</div>'}
    <p class="muted small">prices are checked automatically every morning. you get a notification when something drops to your good price. for vinted and depop finds, ask claude.</p>
  </main>${nav('wishlist')}`;
}

function viewSearchList() {
  return `<main class="screen stack">
    <div class="between"><h1 class="hand">search</h1><a href="#/search/new" class="btn dark" style="height:42px">${I.plus} new search</a></div>
    ${S.searches.length ? S.searches.map((s) => {
      const n = S.results.filter((r) => r.search_id === s.id && !r.dismissed).length;
      return `<a href="#/search/${s.id}" class="card row"><div class="row" style="gap:6px">${(s.photo_paths || []).slice(0, 3).map((p) => `<div class="thumb" style="width:48px;height:56px">${pic(p, '', 'photo')}</div>`).join('')}</div>
        <div style="flex:1;min-width:0"><div style="font-weight:600">${esc(s.title || 'untitled search')}</div><div class="small muted">${esc(s.regions.join(', '))}${s.keep_watching ? ' · ' + esc(s.check_every) : ''}</div></div><span class="pill">${n}</span></a>`;
    }).join('') : '<div class="empty">add a few inspiration photos and claude will look for similar pieces in shops, on vinted and depop.</div>'}
  </main>${nav('search')}`;
}

function viewSearchNew() {
  const d = S.draftSearch || (S.draftSearch = { title: '', note: '', regions: ['italy', 'uk'], keep_watching: true, files: [] });
  return `<main class="screen has-bar stack">
    <div class="between"><a href="#/search" class="icon-btn" aria-label="back">${I.back}</a><h1 class="hand" style="font-size:26px">new search</h1><span style="width:44px"></span></div>
    <label class="stack" style="gap:6px"><span class="muted small">what are you looking for?</span><input class="input" data-act="ds" data-k="title" value="${esc(d.title)}" placeholder="e.g. fur-trim coat"></label>
    <label class="stack" style="gap:6px"><span class="muted small">anything that matters (budget, size, colour, what to focus on)</span><textarea class="input" data-act="ds" data-k="note" placeholder="under €150, size s, brown or black, the trim matters most">${esc(d.note)}</textarea></label>
    <div class="stack" style="gap:8px"><span class="muted small">inspiration photos</span><div class="row" style="flex-wrap:wrap">${d.files.map((f, i) => `<div class="thumb" style="position:relative"><img src="${f.url}" alt="" class="photo"><button class="heart" style="width:26px;height:26px;top:2px;right:2px" data-act="ds-photo-del" data-i="${i}" aria-label="remove photo">${I.x}</button></div>`).join('')}
      <label class="thumb" style="cursor:pointer" aria-label="add photos">${I.plus}<input type="file" accept="image/*" multiple hidden data-act="ds-photos"></label></div></div>
    <div class="stack" style="gap:8px"><span class="muted small">where</span><div class="row">${REGIONS.map((r) => `<button class="chip ${d.regions.includes(r) ? 'on' : ''}" data-act="ds-region" data-v="${r}" aria-pressed="${d.regions.includes(r)}">${r}</button>`).join('')}</div>
      ${d.regions.includes('us') ? '<span class="small muted">us finds may add shipping and import fees.</span>' : ''}</div>
    <label class="row card" style="justify-content:space-between"><span>keep looking for new listings (every 3 days)</span><input type="checkbox" data-act="ds-keep" ${d.keep_watching ? 'checked' : ''} style="width:22px;height:22px"></label>
  </main>
  <div class="bar"><div class="bar-inner"><button class="btn accent full" data-act="save-search" ${d.title || d.files.length ? '' : 'disabled'}>save search</button></div></div>${nav('search')}`;
}

function viewSearch(id) {
  const s = S.searches.find((x) => x.id === id);
  if (!s) return `<main class="screen"><a href="#/search" class="icon-btn">${I.back}</a><div class="empty">search not found.</div></main>${nav('search')}`;
  const all = S.results.filter((r) => r.search_id === id && !r.dismissed);
  const list = all.filter((r) => S.searchFilter === 'all' || r.source === S.searchFilter);
  return `<main class="screen stack">
    <div class="between"><a href="#/search" class="icon-btn" aria-label="back">${I.back}</a><button class="icon-btn" data-act="search-del" aria-label="delete search">${I.x}</button></div>
    <div class="card stack" style="gap:10px">
      <div><div style="font-weight:600;font-size:18px">${esc(s.title || 'untitled search')}</div>${s.note ? `<div class="small muted">${esc(s.note)}</div>` : ''}</div>
      ${s.photo_paths?.length ? `<div class="row">${s.photo_paths.map((p) => `<div class="thumb" style="width:52px;height:60px">${pic(p, '', 'photo')}</div>`).join('')}</div>` : ''}
      <div class="row">${REGIONS.map((r) => `<button class="chip ${s.regions.includes(r) ? 'on' : ''}" data-act="s-region" data-v="${r}" aria-pressed="${s.regions.includes(r)}">${r}</button>`).join('')}</div>
      <span class="small muted">${s.last_run ? 'last checked ' + new Date(s.last_run).toLocaleDateString('en-GB') : 'not run yet'} — ask claude: "run my ${esc(s.title || 'new')} search".</span>
    </div>
    <div class="chips">${['all', ...SOURCES].map((f) => `<button class="chip ${S.searchFilter === f ? 'on' : ''}" data-act="s-filter" data-v="${f}">${f}</button>`).join('')}</div>
    ${list.length ? `<div class="grid2">${list.map((r) => `<div class="tile"><a href="${esc(r.url)}" target="_blank" rel="noopener" class="pic" style="aspect-ratio:4/5">${r.image_url ? `<img src="${esc(r.image_url)}" alt="" class="photo" referrerpolicy="no-referrer">` : '<span class="muted small">no picture</span>'}</a>
      <span class="badge">${esc(r.source)} · ${esc(r.region === 'italy' ? 'it' : r.region)}</span>
      <button class="heart" data-act="r-wish" data-id="${r.id}" aria-label="add to wishlist">${I.heart(false)}</button>
      <a href="${esc(r.url)}" target="_blank" rel="noopener" class="label">${esc(r.title)}</a><span class="small muted">${r.size ? 'size ' + esc(r.size) + ' · ' : ''}${money(r.price, r.currency)}</span>
      <button class="small muted" style="border:none;background:none;text-align:left;padding:4px 0;min-height:32px" data-act="r-dismiss" data-id="${r.id}">not for me</button></div>`).join('')}</div>` : '<div class="empty">no finds yet.</div>'}
  </main>${nav('search')}`;
}

function miniBoard(c) {
  return `<div class="mini-board">${(c.layout || []).map((p) => { const it = S.items.find((i) => i.id === p.item_id); if (!it) return ''; return `<img data-path="${esc(it.image_path || it.original_path)}" alt="" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;z-index:${p.z || 1}">`; }).join('')}</div>`;
}
function viewCollages() {
  return `<main class="screen stack">
    <div class="between"><h1 class="hand">collages</h1><button class="btn dark" style="height:42px" data-act="new-collage">${I.plus} new</button></div>
    ${S.collages.length ? `<div class="grid2">${S.collages.map((c) => `<a href="#/collage/${c.id}" class="stack" style="gap:6px">${miniBoard(c)}<span>${esc(c.name || 'untitled outfit')}</span></a>`).join('')}</div>` : '<div class="empty">put outfits together from your closet.</div>'}
  </main>${nav('collages')}`;
}
function viewCollage(id) {
  const c = S.collages.find((x) => x.id === id);
  if (!c) return `<main class="screen"><a href="#/collages" class="icon-btn">${I.back}</a><div class="empty">collage not found.</div></main>${nav('collages')}`;
  const sel = S.selPiece;
  return `<main class="screen has-bar stack">
    <div class="between"><a href="#/collages" class="icon-btn" aria-label="back">${I.back}</a><input class="hand" style="font-size:22px;border:none;background:transparent;text-align:center;flex:1;min-width:0" value="${esc(c.name)}" placeholder="name this outfit" data-act="c-name" aria-label="outfit name"><button class="icon-btn" data-act="c-del" aria-label="delete collage">${I.x}</button></div>
    <div class="board" id="board">${(c.layout || []).map((p, i) => { const it = S.items.find((x) => x.id === p.item_id); if (!it) return ''; return `<div class="piece ${sel === i ? 'sel' : ''}" data-i="${i}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;z-index:${p.z || 1}"><img data-path="${esc(it.image_path || it.original_path)}" alt="${esc(it.name)}"></div>`; }).join('')}</div>
    ${sel != null && c.layout[sel] ? `<div class="row" style="justify-content:center;flex-wrap:wrap"><button class="btn" data-act="p-size" data-v="-6">smaller</button><button class="btn" data-act="p-size" data-v="6">bigger</button><button class="btn" data-act="p-front">to front</button><button class="btn" data-act="p-remove-piece">remove</button></div>` : '<p class="muted small" style="text-align:center;margin:0">drag pieces to arrange them. tap one to resize it.</p>'}
  </main>
  <div class="bar"><div class="bar-inner"><button class="btn accent full" data-act="c-add">${I.plus} add from my closet</button></div></div>${nav('collages')}`;
}
function linkBox() {
  return `<div class="row"><input class="input" id="link-in" type="url" inputmode="url" placeholder="paste a link from a shop, vinted, depop…" style="height:46px" aria-label="link"><button class="btn dark" type="button" style="height:46px" data-act="add-link">add</button></div>`;
}
function sheetSeason() {
  const n = S.selected.size;
  return `<div class="sheet-bg" data-act="sheet-close"><div class="sheet stack" role="dialog" aria-label="season" data-stop="1">
    <div class="between"><h2 class="hand">${n} piece${n === 1 ? '' : 's'} are for…</h2><button class="icon-btn" data-act="sheet-close" aria-label="close">${I.x}</button></div>
    ${Object.entries(SEASONS).map(([k, v]) => `<button class="btn full" data-act="bulk-season" data-v="${k}">${{ summer: I.sun, winter: I.moon, all: I.sunmoon }[k]} ${v}</button>`).join('')}
  </div></div>`;
}
function sheetAdd() {
  return `<div class="sheet-bg" data-act="sheet-close"><div class="sheet stack" role="dialog" aria-label="add items" data-stop="1">
    <div class="between"><h2 class="hand">add to your closet</h2><button class="icon-btn" data-act="sheet-close" aria-label="close">${I.x}</button></div>
    <label class="btn accent full" data-act="pick-label">${I.camera} photos from your phone<input type="file" accept="image/*" multiple hidden data-act="pick"></label>
    <span class="muted small" style="text-align:center">or</span>
    ${linkBox()}
    <p class="muted small" style="margin:0">the app pulls the photo, name, brand and price from the page. some shops (like zara) block this — then just take a photo.</p>
  </div></div>`;
}

function sheetMove() {
  const one = route().name === 'item' ? S.items.find((x) => x.id === route().id) : null;
  const n = one ? 1 : S.selected.size;
  return `<div class="sheet-bg" data-act="sheet-close"><div class="sheet stack" role="dialog" aria-label="move to a section" data-stop="1">
    <div class="between"><h2 class="hand">move ${one ? 'this piece' : `${n} piece${n === 1 ? '' : 's'}`} to…</h2><button class="icon-btn" data-act="sheet-close" aria-label="close">${I.x}</button></div>
    <div class="row" style="flex-wrap:wrap;gap:8px">${sections().map((x) => `<button class="chip ${one?.section === x ? 'on' : ''}" data-act="move-to" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <form id="move-new" class="row"><input class="input" name="name" placeholder="or a new section" style="height:42px"><button class="btn" type="button" style="height:42px" data-act="move-new">add &amp; move</button></form>
  </div></div>`;
}

function sheetPicker() {
  const list = S.items.filter((i) => i.status !== 'sold' && inCity(i));
  return `<div class="sheet-bg" data-act="sheet-close"><div class="sheet stack" role="dialog" aria-label="choose pieces" data-stop="1">
    <div class="between"><h2 class="hand">pick pieces</h2><button class="icon-btn" data-act="sheet-close" aria-label="close">${I.x}</button></div>
    <div class="seg" role="group" aria-label="city">${['london', 'milan', 'all'].map((c) => `<button class="${S.city === c ? 'on' : ''}" data-act="city" data-v="${c}">${c}</button>`).join('')}</div>
    <div class="grid3">${list.map((it) => `<button class="tile" style="border:none;background:none;padding:0;text-align:left" data-act="c-pick" data-id="${it.id}"><span class="pic" style="width:100%">${itemThumb(it)}</span><span class="label">${esc(it.name || 'untitled')}</span></button>`).join('') || '<div class="empty">no items here.</div>'}</div>
  </div></div>`;
}

function viewLooks() {
  const row = ([k, L]) => `<button class="card look-row ${S.theme === k ? 'on' : ''}" data-act="pick-look" data-v="${k}" aria-pressed="${S.theme === k}">
      <span class="look-dots">${L.colours.map((c) => `<span style="background:${c}"></span>`).join('')}</span>
      <span class="look-name">${esc(L.name)}</span>
      <span class="look-tick">${S.theme === k ? '✓' : ''}</span></button>`;
  return `<main class="screen stack">
    <div class="between"><a href="#/closet" class="icon-btn" aria-label="back">${I.back}</a><h1 class="hand" style="font-size:26px">looks</h1><span style="width:44px"></span></div>
    <p class="muted small" style="margin:0">tap one to use it. you can switch back any time.</p>
    ${Object.entries(LOOKS).map(row).join('')}
  </main>${nav('closet')}`;
}

function viewMore() {
  const counts = `${S.items.length} items · ${S.wishlist.length} on wishlist · ${S.collages.length} collages`;
  return `<main class="screen stack">
    <div class="between"><a href="#/closet" class="icon-btn" aria-label="back">${I.back}</a><h1 class="hand" style="font-size:26px">settings</h1><span style="width:44px"></span></div>
    <div class="card stack" style="gap:6px"><b>your closet</b><span class="muted small">${counts}</span><span class="muted small">signed in as ${esc(S.user?.email)}</span></div>
    <div class="card stack"><b>import from claude</b><span class="muted small">open a batch file claude prepared for you (a .zip) and every item in it is added to your closet.</span>
      <label class="btn dark full">choose batch file<input type="file" hidden data-act="import"></label>
      ${S.importing ? `<span class="small muted">${esc(S.importing)}</span>` : ''}</div>
    <div class="card stack"><b>backup</b><span class="muted small">download everything to keep a copy on your phone or computer.</span>
      <button class="btn full" data-act="export-json">download my data (file)</button>
      <button class="btn full" data-act="export-photos">download all photos (zip)</button></div>
    <button class="btn full" data-act="signout">sign out</button>
  </main>${nav('closet')}`;
}

// ---------- render ----------
function render() {
  const app = $('#app');
  if (S.loading) { app.innerHTML = `<main class="login"><h1 class="bubble">marti's closet${BUBBLE_TAIL}</h1><p class="muted">opening…</p></main>`; return; }
  if (!S.user) { app.innerHTML = viewLogin(); return; }
  const r = route();
  let html;
  switch (r.name) {
    case 'add': html = viewAdd(); break;
    case 'item': html = viewItem(r.id); break;
    case 'list': html = viewList(r.id); break;
    case 'sell': html = viewSell(); break;
    case 'wishlist': html = viewWishlist(); break;
    case 'search': html = r.id === 'new' ? viewSearchNew() : r.id ? viewSearch(r.id) : viewSearchList(); break;
    case 'collages': html = viewCollages(); break;
    case 'collage': html = viewCollage(r.id); break;
    case 'more': html = viewMore(); break;
    case 'looks': html = viewLooks(); break;
    default: html = viewCloset();
  }
  if (S.sheet === 'picker') html += sheetPicker();
  if (S.sheet === 'move') html += sheetMove();
  if (S.sheet === 'add') html += sheetAdd();
  if (S.sheet === 'season') html += sheetSeason();
  const y = window.scrollY; const keep = render._last === location.hash;
  app.innerHTML = html;
  if (keep) window.scrollTo(0, y); else window.scrollTo(0, 0);
  render._last = location.hash;
  hydrateImages();
  if (r.name === 'collage') bindBoard(r.id);
}

// ---------- actions ----------
async function addFiles(files) {
  const list = [...files]; if (!list.length) return;
  S.sheet = null;
  for (const f of list) S.pending.push({ file: f, status: 'waiting…', name: '', section: S.section !== 'all' && S.section !== 'favourites' ? S.section : sections()[0], city: S.city === 'all' ? 'milan' : S.city });
  if (route().name !== 'add') go('add'); else render();
  await processQueue();
}
async function processQueue() {
  if (S.processing) return;
  S.processing = true; render();
  for (let qi = 0; qi < S.pending.length; qi++) {
    const p = S.pending[qi];
    if (p.status !== 'waiting…') continue;
    try {
      p.status = 'preparing…'; render();
      const out = await preparePhoto(p.file, (msg) => { const m = msg.match(/(\d+)%/); p.status = msg; p.pct = m ? Number(m[1]) / 100 : null; render(); }, { single: !!p.link });
      const entries = out.map((o, k) => {
        const e = k === 0 ? p : { city: p.city, section: p.section, name: '' };
        const keepSection = e.section, keepName = e.name;
        Object.assign(e, o, { status: 'ready', pct: null, file: null });
        if (!o.section) e.section = keepSection; if (!o.name) e.name = keepName || '';
        if (e.fixedName) e.name = e.fixedName; if (e.fixedSection) e.section = e.fixedSection;
        return e;
      });
      S.pending.splice(qi + 1, 0, ...entries.slice(1));
    } catch (e) { console.error(e); p.status = 'ready'; p.note = "couldn't read this photo"; }
    render();
  }
  S.processing = false; render();
}
// add from a link: a small helper in your supabase reads the page (see supabase/functions/read-link)
async function readLink(payload) {
  const { data } = await sb.auth.getSession();
  const r = await fetch(`${SUPABASE_URL}/functions/v1/read-link`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session?.access_token || SUPABASE_KEY}` }, body: JSON.stringify(payload) });
  if (r.status === 404) throw new Error('the link reader isn’t set up yet — see the steps in the readme');
  if (payload.image) { if (!r.ok) throw new Error("couldn't download that photo"); return r.blob(); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "couldn't read that link");
  return j;
}
function guessSection(name) {
  const n = (name || '').toLowerCase();
  const rules = [[/pyjama|pajama/, 'pyjamas'], [/\bshorts\b/, 'shorts'], [/jean|denim trouser/, 'jeans'], [/trouser|pant|chino|legging/, 'trousers'], [/skirt/, 'skirts'], [/maxi dress|midi dress|dress/, 'dresses'], [/blazer|jacket|bomber|gilet/, 'jackets'], [/coat|trench|parka/, 'coats'], [/cardigan|jumper|sweater|knit|pullover/, 'knits'], [/shirt|blouse/, 'shirts'], [/sandal|espadrille/, 'sandals'], [/heel|pump|stiletto|slingback/, 'heels'], [/boot|trainer|sneaker|loafer|shoe|mule|ballet|flat/, 'shoes'], [/clutch|evening bag/, 'evening bags'], [/bag|tote|purse|backpack/, 'bags'], [/bra|brief|knicker|thong|bodysuit|lingerie/, 'lingerie'], [/bikini|swim/, 'swimwear'], [/belt|scarf|hat|cap|earring|necklace|sunglasses|glove/, 'accessories'], [/top|tee|t-shirt|tank|cami|vest|bodysuit|corset/, 'tops']];
  const hit = rules.find(([re]) => re.test(n)); const secs = sections();
  return hit && secs.includes(hit[1]) ? hit[1] : null;
}
async function addLink(raw) {
  const url = (raw || '').trim(); if (!/^https?:\/\//i.test(url)) { toast('paste the full link, starting with https://'); return; }
  const p = { link: url, status: 'reading the link…', name: '', section: S.section !== 'all' && S.section !== 'favourites' ? S.section : sections()[0], city: S.city === 'all' ? 'milan' : S.city };
  S.pending.push(p); S.sheet = null;
  if (route().name !== 'add') go('add'); else render();
  try {
    const info = await readLink({ url });
    const name = (info.name || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const brand = (info.brand || '').toLowerCase();
    p.fixedName = brand && name.startsWith(brand + ' ') ? name.slice(brand.length + 1) : name;
    p.fixedSection = guessSection(name) || null;
    p.brand = brand || (info.host || '').split('.')[0];
    p.linkNote = [info.price ? `Original price ${info.currency || ''}${info.price}.` : '', url].filter(Boolean).join(' ');
    p.images = info.images || []; p.name = p.fixedName; if (p.fixedSection) p.section = p.fixedSection;
    if (p.images.length > 1) { p.status = 'choose'; render(); return; }
    if (!p.images.length) throw new Error('no photo on that page — you can add your own after saving');
    await useLinkImage(p, p.images[0]);
  } catch (e) { console.error(e); p.status = 'failed'; p.note = e.message; render(); }
}
async function useLinkImage(p, src) {
  p.status = 'downloading the photo…'; render();
  try {
    const blob = await readLink({ image: src });
    p.file = new File([blob], 'link.jpg', { type: blob.type || 'image/jpeg' }); p.status = 'waiting…';
    await processQueue();
  } catch (e) { console.error(e); p.status = 'failed'; p.note = e.message; render(); }
}

async function savePending() {
  const ready = S.pending.filter((p) => p.status === 'ready' && (p.original || p.cut));
  if (!ready.length) return;
  S.processing = true; render();
  let saved = 0;
  for (const p of ready) {
    try {
      const id = crypto.randomUUID(); const base = `${uid()}/items/${id}`;
      const original_path = p.original ? await upload(`${base}/original.jpg`, p.original) : null;
      const image_path = p.cut ? await upload(`${base}/cutout.${p.cut.type === 'image/webp' ? 'webp' : 'png'}`, p.cut) : null;
      if (p.cut) { try { await upload(`${base}/thumb.webp`, await makeThumb(p.cut)); } catch (e) { console.error(e); } }
      const row = await must(sb.from('items').insert({ id, name: p.name.trim(), section: p.section, city: p.city, colours: p.colours || [], original_path, image_path, ...(p.link ? { brand: p.brand || '', notes: p.linkNote || '' } : {}) }).select().single());
      S.items.push(row); saved++;
      S.pending = S.pending.filter((x) => x !== p);
      if (p.preview) URL.revokeObjectURL(p.preview);
    } catch (e) { console.error(e); }
  }
  S.processing = false;
  toast(`${saved} item${saved === 1 ? '' : 's'} added`);
  if (!S.pending.length) go('closet'); else render();
}

async function replaceMainPhoto(it, file) {
  try {
    toast('making the cut-out…', 60000);
    const [o] = await preparePhoto(file, (m) => toast(m, 60000));
    const base = `${uid()}/items/${it.id}`; const t = Date.now();
    const original_path = await upload(`${base}/original-${t}.jpg`, o.original);
    const patch = { original_path, image_path: null };
    if (o.cut) {
      patch.image_path = await upload(`${base}/cutout-${t}/cutout.${o.cut.type === 'image/webp' ? 'webp' : 'png'}`, o.cut);
      try { await upload(patch.image_path.replace(/[^/]+$/, 'thumb.webp'), await makeThumb(o.cut)); } catch (e) { console.error(e); }
    }
    if (!(it.colours || []).length && o.colours?.length) patch.colours = o.colours;
    await saveItem(it, patch); toast(o.note || 'photo added'); render();
  } catch (e) { console.error(e); toast("couldn't use that photo"); }
}
async function addPhotosTo(it, files, kind) {
  const list = [...files]; if (!list.length) return;
  S.sheet = null;
  toast('uploading…');
  const paths = [];
  for (const f of list) {
    const big = canvasFrom(await loadImage(f), 1600); const blob = await toBlob(big, 'image/jpeg', 0.82);
    paths.push(await upload(`${uid()}/items/${it.id}/${kind}-${Date.now()}.jpg`, blob));
  }
  if (kind === 'label') await saveItem(it, { label_path: paths[0] });
  else await saveItem(it, { extra_paths: [...(it.extra_paths || []), ...paths] });
  toast(kind === 'label' ? 'label added — ask claude to read brand, size and fabric from it' : 'photos added');
  render();
}

const cap = (t) => String(t || '').replace(/(^|\s)\S/g, (m) => m.toUpperCase());
function listingFields(it) {
  const title = [it.brand && cap(it.brand), cap(it.name || 'item'), it.size && `size ${it.size}`].filter(Boolean).join(' ').slice(0, 60);
  const lines = [];
  lines.push(`${cap(it.name || 'item')}${it.brand ? ` by ${cap(it.brand)}` : ''}.`);
  if (it.notes) lines.push(it.notes.charAt(0).toUpperCase() + it.notes.slice(1) + (/[.!?]$/.test(it.notes) ? '' : '.'));
  const facts = [
    it.size && `Size: ${it.size}`, it.fabric && `Fabric: ${it.fabric}`,
    it.colours?.length && `Colour: ${it.colours.join(', ')}`, it.condition && `Condition: ${it.condition}`,
  ].filter(Boolean);
  if (facts.length) lines.push('', ...facts);
  lines.push('', 'Happy to answer any questions or send more photos.');
  return [
    ['title', title], ['description', lines.join('\n')], ['category', it.category], ['brand', it.brand && cap(it.brand)],
    ['size', it.size], ['condition', it.condition], ['colour', (it.colours || []).join(', ')], ['fabric', it.fabric],
    ['price', it.price != null ? String(it.price) : ''], ['parcel size', it.parcel_size],
  ];
}
function listingText(it) {
  const lines = [it.name, '', it.notes || '', '',
    it.brand && `brand: ${it.brand}`, it.size && `size: ${it.size}`, it.fabric && `fabric: ${it.fabric}`,
    it.colours?.length && `colour: ${it.colours.join(', ')}`, it.condition && `condition: ${it.condition}`].filter((x) => x !== false && x !== undefined && x !== null);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// import a batch prepared by claude: a zip with items.json plus the photos it names
async function importBatch(file) {
  const { default: JSZip } = await import(JSZIP_URL);
  const zip = await JSZip.loadAsync(file);
  const manifest = zip.file('items.json'); if (!manifest) { toast("that file isn't a closet batch"); return; }
  const list = JSON.parse(await manifest.async('string')).items || [];
  const existing = new Set(S.settings?.data?.imported || []);
  let done = 0, skipped = 0;
  const allowed = ['name', 'section', 'city', 'colours', 'category', 'brand', 'size', 'fabric', 'condition', 'notes', 'favourite', 'status', 'price'];
  for (const it of list) {
    if (it.key && existing.has(it.key)) { skipped++; continue; }
    S.importing = `adding ${done + 1} of ${list.length}…`; render();
    try {
      const id = crypto.randomUUID(); const base = `${uid()}/items/${id}`;
      const blobOf = async (name, type) => { const f = name && zip.file(name); return f ? new Blob([await f.async('arraybuffer')], { type }) : null; };
      const cut = await blobOf(it.cutout, it.cutout?.endsWith('.png') ? 'image/png' : 'image/webp');
      const orig = await blobOf(it.original, 'image/jpeg');
      const label = await blobOf(it.label, 'image/jpeg');
      const row = { id };
      for (const k of allowed) if (it[k] !== undefined && it[k] !== null && it[k] !== '') row[k] = it[k];
      if (cut) row.image_path = await upload(`${base}/cutout.${cut.type === 'image/png' ? 'png' : 'webp'}`, cut);
      const thumb = await blobOf(it.thumb, 'image/webp');
      if (cut) { try { await upload(`${base}/thumb.webp`, thumb || await makeThumb(cut)); } catch (e) { console.error(e); } }
      if (orig) row.original_path = await upload(`${base}/original.jpg`, orig);
      if (label) row.label_path = await upload(`${base}/label.jpg`, label);
      const extras = [];
      for (const [n, e] of (it.extras || []).entries()) { const b = await blobOf(e, 'image/jpeg'); if (b) extras.push(await upload(`${base}/extra-${n + 1}.jpg`, b)); }
      if (extras.length) row.extra_paths = extras;
      const saved = await must(sb.from('items').insert(row).select().single());
      S.items.push(saved); done++; if (it.key) existing.add(it.key);
    } catch (e) { console.error(e); }
  }
  await saveSettings({ data: { ...(S.settings.data || {}), imported: [...existing] }, section_order: sections() });
  S.importing = `added ${done} item${done === 1 ? '' : 's'}${skipped ? ` (${skipped} were already in your closet)` : ''}.`;
  toast(S.importing); render();
}

function download(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
async function exportJson() {
  const data = { exported_at: new Date().toISOString(), items: S.items, settings: S.settings, wishlist: S.wishlist, searches: S.searches, search_results: S.results, collages: S.collages };
  download(`marti-closet-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
}
async function exportPhotos() {
  toast('gathering photos… keep this screen open', 8000);
  const { default: JSZip } = await import(JSZIP_URL);
  const zip = new JSZip();
  const paths = S.items.flatMap((i) => [i.image_path, i.original_path, i.label_path, ...(i.extra_paths || [])]).filter(Boolean);
  let n = 0;
  for (const p of paths) {
    const { data, error } = await sb.storage.from(BUCKET).download(p);
    if (!error && data) { zip.file(p.split('/').slice(1).join('/'), data); n++; }
  }
  download(`marti-closet-photos-${new Date().toISOString().slice(0, 10)}.zip`, await zip.generateAsync({ type: 'blob' }));
  toast(`${n} photos saved`);
}

const clickActs = {
  async fav(el) { const it = S.items.find((x) => x.id === el.dataset.id); await saveItem(it, { favourite: !it.favourite }); render(); },
  city(el) { S.city = el.dataset.v; localStorage.setItem('mc.city', S.city); render(); },
  async 'pick-look'(el) { applyLook(el.dataset.v); render(); toast(`${LOOKS[S.theme].name} look on`); },
  season() { S.season = { all: 'summer', summer: 'winter', winter: 'all' }[S.season]; localStorage.setItem('mc.season', S.season); toast(S.season === 'all' ? 'showing everything' : `${SEASONS[S.season]} closet`); render(); },
  async 'set-season'(el) { const it = S.items.find((x) => x.id === route().id); if (!it) return; await setSeason([it.id], el.dataset.v); render(); },
  'season-sheet'() { S.sheet = 'season'; render(); },
  async 'bulk-season'(el) { const ids = [...S.selected]; await setSeason(ids, el.dataset.v); S.sheet = null; toast(`${ids.length} piece${ids.length === 1 ? '' : 's'} set to ${SEASONS[el.dataset.v]}`); S.selected = new Set(); S.selecting = false; render(); },
  fold(el) { const s = el.dataset.v; S.folded.has(s) ? S.folded.delete(s) : S.folded.add(s); localStorage.setItem('mc.folded', JSON.stringify([...S.folded])); render(); },
  cols(el) { S.cols = +el.dataset.v; localStorage.setItem('mc.cols', S.cols); render(); },
  section(el) { S.section = el.dataset.v; S.reorder = false; render(); },
  reorder() { S.reorder = !S.reorder; S.selecting = false; render(); },
  selecting() { S.selecting = !S.selecting; S.selected = new Set(); render(); },
  'pick-item'(el) { const id = el.dataset.id; S.selected.has(id) ? S.selected.delete(id) : S.selected.add(id); render(); },
  'select-all'() {
    const visible = S.items.filter((i) => !['sold', 'listed', 'to_sell'].includes(i.status) && inView(i) && (S.section === 'all' || (S.section === 'favourites' ? i.favourite : i.section === S.section)));
    const all = visible.every((i) => S.selected.has(i.id));
    S.selected = all ? new Set() : new Set(visible.map((i) => i.id)); render();
  },
  'add-sheet'() { S.sheet = 'add'; render(); },
  async 'add-link'() { const v = $('#link-in')?.value; await addLink(v); },
  async 'link-img'(el) { const p = S.pending[+el.dataset.i]; if (p) await useLinkImage(p, p.images[+el.dataset.k]); },
  'move-sheet'() { S.sheet = 'move'; render(); },
  async 'move-to'(el) { await moveTo(el.dataset.v); },
  async 'move-new'() { const v = $('#move-new')?.name.value.trim().toLowerCase(); if (v) await moveTo(v); },
  async 'bulk-delete'() {
    const list = S.items.filter((x) => S.selected.has(x.id)); if (!list.length) return;
    if (!confirm(`delete ${list.length} piece${list.length === 1 ? '' : 's'} and ${list.length === 1 ? 'its' : 'their'} photos? this can't be undone.`)) return;
    toast('deleting…', 20000);
    const paths = list.flatMap((it) => [it.image_path, it.original_path, it.label_path, ...(it.extra_paths || [])]).filter(Boolean);
    for (let i = 0; i < paths.length; i += 100) await sb.storage.from(BUCKET).remove(paths.slice(i, i + 100));
    const thumbs = list.map((it) => it.image_path && it.image_path.replace(/[^/]+$/, 'thumb.webp')).filter(Boolean);
    for (let i = 0; i < thumbs.length; i += 100) await sb.storage.from(BUCKET).remove(thumbs.slice(i, i + 100));
    await must(sb.from('items').delete().in('id', list.map((x) => x.id)));
    S.items = S.items.filter((x) => !S.selected.has(x.id));
    toast(`${list.length} deleted`); S.selected = new Set(); S.selecting = false; render();
  },
  async 'bulk-city'(el) { await bulkUpdate({ city: el.dataset.v }, `moved to ${el.dataset.v}`); },
  async 'sec-up'(el) { const o = sections(); const i = +el.dataset.i; [o[i - 1], o[i]] = [o[i], o[i - 1]]; await saveSettings({ section_order: o }); render(); },
  async 'sec-down'(el) { const o = sections(); const i = +el.dataset.i; [o[i + 1], o[i]] = [o[i], o[i + 1]]; await saveSettings({ section_order: o }); render(); },
  async 'sec-del'(el) { await saveSettings({ section_order: sections().filter((s) => s !== el.dataset.v) }); render(); },
  'p-remove'(el) { S.pending.splice(+el.dataset.i, 1); render(); },
  'save-pending': savePending,
  hero(el) { S.showOriginal = el.dataset.v === 'orig' ? route().id : null; render(); },
  async move(el) { const it = S.items.find((x) => x.id === route().id); await saveItem(it, { city: el.dataset.v }); toast(`moved to ${el.dataset.v}`); render(); },
  async unlist() {
    const it = S.items.find((x) => x.id === route().id); if (!it) return;
    const where = it.listed_on?.length ? ` it'll go back to your closet. remember to delete it on ${it.listed_on.join(' & ')} too.` : ' it’ll go back to your closet.';
    if (!confirm('take this off sale?' + where)) return;
    await saveItem(it, { status: 'closet', listed_on: [] }); toast('back in your closet');
  },
  async status(el) {
    const it = S.items.find((x) => x.id === route().id); const patch = { status: el.dataset.v };
    if (el.dataset.v === 'to_sell' && !it.parcel_size) patch.parcel_size = ['coats', 'shoes', 'bags'].includes(it.section) ? 'medium' : 'small';
    await saveItem(it, patch); toast(el.dataset.v === 'to_sell' ? 'added to to sell' : 'back in your closet'); render(); },
  async 'mark-listed'() {
    const it = S.items.find((x) => x.id === route().id);
    const where = prompt('where is it listed? (vinted, depop, ebay — or several)', 'vinted'); if (where === null) return;
    const on = ['vinted', 'depop', 'ebay'].filter((w) => where.toLowerCase().includes(w) || where.toLowerCase().includes('all'));
    await saveItem(it, { status: 'listed', listed_on: on.length ? on : ['vinted'] }); render();
  },
  async 'mark-sold'() {
    const it = S.items.find((x) => x.id === route().id);
    const p = prompt('what did it sell for? (€)', it.price ?? ''); if (p === null) return;
    await saveItem(it, { status: 'sold', sold_price: p === '' ? null : Number(String(p).replace(',', '.')) || null }); toast('sold — well done'); render();
  },
  async 'delete-item'() {
    const it = S.items.find((x) => x.id === route().id);
    if (!confirm(`delete "${it.name || 'this item'}" and its photos? this can't be undone.`)) return;
    const paths = [it.image_path, it.original_path, it.label_path, ...(it.extra_paths || [])].filter(Boolean);
    if (paths.length) await sb.storage.from(BUCKET).remove(paths);
    await must(sb.from('items').delete().eq('id', it.id));
    S.items = S.items.filter((x) => x.id !== it.id); go('closet');
  },
  async 'colour-del'(el) { const it = S.items.find((x) => x.id === route().id); await saveItem(it, { colours: it.colours.filter((c) => c !== el.dataset.v) }); render(); },
  async 'copy-field'(el) {
    const it = S.items.find((x) => x.id === route().id); const [k, v] = listingFields(it)[+el.dataset.i];
    try { await navigator.clipboard.writeText(v); toast(`${k} copied`); } catch { prompt('copy this:', v); }
  },
  async 'save-photos'() {
    // iPhones only open the save sheet straight after a tap, so: first tap gets the photos, second tap saves them
    const it = S.items.find((x) => x.id === route().id);
    if (S.prepared?.id === it.id) {
      const files = S.prepared.files;
      if (navigator.canShare && navigator.canShare({ files })) { navigator.share({ files }).catch(() => {}); }
      else for (const f of files) download(f.name, f);
      return;
    }
    const paths = [it.original_path, ...(it.extra_paths || []), it.label_path].filter(Boolean);
    S.preparing = true; render();
    const files = [];
    for (const [n, p] of paths.entries()) {
      const { data, error } = await sb.storage.from(BUCKET).download(p);
      if (!error && data) files.push(new File([data], `${(it.name || 'item').replace(/[^a-z0-9]+/gi, '-')}-${n + 1}.jpg`, { type: 'image/jpeg' }));
    }
    S.preparing = false; S.prepared = files.length ? { id: it.id, files } : null;
    if (!files.length) toast('no photos to save'); render();
  },
  async 'copy-listing'() { const it = S.items.find((x) => x.id === route().id); try { await navigator.clipboard.writeText(listingText(it)); toast('listing text copied'); } catch { prompt('copy this:', listingText(it)); } },
  async 'w-del'(el) { if (!confirm('remove from wishlist?')) return; await must(sb.from('wishlist').delete().eq('id', el.dataset.id)); S.wishlist = S.wishlist.filter((w) => w.id !== el.dataset.id); render(); },
  'ds-region'(el) { const d = S.draftSearch; const r = el.dataset.v; d.regions = d.regions.includes(r) ? d.regions.filter((x) => x !== r) : [...d.regions, r]; render(); },
  'ds-photo-del'(el) { S.draftSearch.files.splice(+el.dataset.i, 1); render(); },
  async 'save-search'() {
    const d = S.draftSearch; const id = crypto.randomUUID(); toast('saving…');
    const photo_paths = [];
    for (const f of d.files) { const big = canvasFrom(await loadImage(f.file), 1400); photo_paths.push(await upload(`${uid()}/searches/${id}/${photo_paths.length}.jpg`, await toBlob(big, 'image/jpeg', 0.82))); }
    const row = await must(sb.from('searches').insert({ id, title: d.title.trim(), note: d.note.trim(), regions: d.regions, keep_watching: d.keep_watching, photo_paths }).select().single());
    S.searches.unshift(row); S.draftSearch = null; go('search/' + id);
  },
  async 's-region'(el) { const s = S.searches.find((x) => x.id === route().id); const r = el.dataset.v; const regions = s.regions.includes(r) ? s.regions.filter((x) => x !== r) : [...s.regions, r]; s.regions = regions; await must(sb.from('searches').update({ regions }).eq('id', s.id)); render(); },
  's-filter'(el) { S.searchFilter = el.dataset.v; render(); },
  async 'search-del'() { if (!confirm('delete this search and its finds?')) return; const id = route().id; await must(sb.from('searches').delete().eq('id', id)); S.searches = S.searches.filter((s) => s.id !== id); S.results = S.results.filter((r) => r.search_id !== id); go('search'); },
  async 'r-dismiss'(el) { const r = S.results.find((x) => x.id === el.dataset.id); r.dismissed = true; await must(sb.from('search_results').update({ dismissed: true }).eq('id', r.id)); render(); },
  async 'r-wish'(el) { const r = S.results.find((x) => x.id === el.dataset.id); const row = await must(sb.from('wishlist').insert({ url: r.url, name: r.title, shop: `${r.source} · ${r.region}`, current_price: r.price, currency: r.currency || '€' }).select().single()); S.wishlist.unshift(row); toast('added to your wishlist'); },
  async 'new-collage'() { const row = await must(sb.from('collages').insert({ name: '' }).select().single()); S.collages.unshift(row); S.selPiece = null; go('collage/' + row.id); },
  'c-add'() { S.sheet = 'picker'; render(); },
  'sheet-close'(el, ev) { if (ev.target.closest('[data-stop]') && !ev.target.closest('button[data-act="sheet-close"]')) return; S.sheet = null; render(); },
  async 'c-pick'(el) {
    const c = S.collages.find((x) => x.id === route().id); const n = c.layout.length;
    c.layout.push({ item_id: el.dataset.id, x: 10 + (n * 13) % 50, y: 8 + (n * 17) % 55, w: 38, z: n + 1 });
    S.sheet = null; S.selPiece = c.layout.length - 1; await saveCollage(c); render();
  },
  async 'p-size'(el) { const c = S.collages.find((x) => x.id === route().id); const p = c.layout[S.selPiece]; p.w = Math.max(12, Math.min(95, p.w + Number(el.dataset.v))); await saveCollage(c); render(); },
  async 'p-front'() { const c = S.collages.find((x) => x.id === route().id); const top = Math.max(...c.layout.map((p) => p.z || 1)); c.layout[S.selPiece].z = top + 1; await saveCollage(c); render(); },
  async 'p-remove-piece'() { const c = S.collages.find((x) => x.id === route().id); c.layout.splice(S.selPiece, 1); S.selPiece = null; await saveCollage(c); render(); },
  async 'c-del'() { if (!confirm('delete this collage?')) return; const id = route().id; await must(sb.from('collages').delete().eq('id', id)); S.collages = S.collages.filter((c) => c.id !== id); go('collages'); },
  'export-json': exportJson,
  'export-photos': exportPhotos,
  async signout() { await sb.auth.signOut(); },
  async signup() {
    const f = $('#login'); const email = f.email.value.trim(); const password = f.password.value;
    if (!email || password.length < 8) { $('#login-err').textContent = 'enter your email and a password of at least 8 characters, then tap this again.'; return; }
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) { $('#login-err').textContent = error.message; return; }
    if (!data.session) $('#login-err').textContent = 'check your email and tap the confirmation link, then come back and sign in.';
  },
};
async function bulkUpdate(patch, msg) {
  const ids = [...S.selected]; if (!ids.length) return;
  const updated_at = new Date().toISOString();
  await must(sb.from('items').update({ ...patch, updated_at }).in('id', ids));
  for (const it of S.items) if (S.selected.has(it.id)) Object.assign(it, patch, { updated_at });
  if (patch.section && SECTION_CATEGORY[patch.section]) {
    const fix = S.items.filter((it) => ids.includes(it.id) && autoCategory(it.category) && it.category !== SECTION_CATEGORY[patch.section]);
    if (fix.length) { await must(sb.from('items').update({ category: SECTION_CATEGORY[patch.section] }).in('id', fix.map((x) => x.id))); for (const it of fix) it.category = SECTION_CATEGORY[patch.section]; }
  }
  toast(`${ids.length} item${ids.length === 1 ? '' : 's'} ${msg}`);
  S.selected = new Set(); S.selecting = false; render();
}
async function moveTo(sec, ids) {
  if (!sec) return;
  if (!sections().includes(sec)) await saveSettings({ section_order: [...sections(), sec] });
  const one = !ids && route().name === 'item' ? S.items.find((x) => x.id === route().id) : null;
  S.sheet = null;
  if (one) { await saveItem(one, { section: sec }); toast(`moved to ${sec}`); render(); return; }
  if (ids) S.selected = new Set(ids);
  await bulkUpdate({ section: sec }, `moved to ${sec}`);
}
async function saveCollage(c) { c.updated_at = new Date().toISOString(); await must(sb.from('collages').update({ layout: c.layout, name: c.name, updated_at: c.updated_at }).eq('id', c.id)); }

document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const fn = clickActs[el.dataset.act]; if (!fn) return;
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.tagName === 'LABEL') return;
  ev.preventDefault();
  try { await fn(el, ev); } catch (e) { console.error(e); }
});

document.addEventListener('change', async (ev) => {
  const el = ev.target; const act = el.dataset?.act; if (!act) return;
  try {
    if (act === 'pick') { await addFiles(el.files); el.value = ''; }
    else if (act === 'autocut') { S.autoCut = el.checked; localStorage.setItem('mc.autoCut', el.checked ? 'on' : 'off'); }
    else if (act === 'autosort') { S.autoSort = el.checked; localStorage.setItem('mc.autoSort', el.checked ? 'on' : 'off'); }
    else if (act === 'multi') { S.multi = el.checked; render(); }
    else if (act === 'p-section') S.pending[+el.dataset.i].section = el.value;
    else if (act === 'bulk-section' && el.value) await bulkUpdate({ section: el.value }, `moved to ${el.value}`);
    else if (act === 'p-city') S.pending[+el.dataset.i].city = el.value;
    else if (act === 'colour-add' && el.value) { const it = S.items.find((x) => x.id === route().id); if (!it.colours.includes(el.value)) await saveItem(it, { colours: [...it.colours, el.value] }); render(); }
    else if (act === 'field' && el.tagName === 'SELECT') { const it = S.items.find((x) => x.id === route().id); await saveItem(it, { [el.dataset.k]: el.value }); render(); }
    else if (act === 'mainphoto') { const it = S.items.find((x) => x.id === route().id); const f = el.files[0]; el.value = ''; if (it && f) await replaceMainPhoto(it, f); }
    else if (act === 'label' || act === 'extras') { const it = S.items.find((x) => x.id === route().id); await addPhotosTo(it, el.files, act === 'label' ? 'label' : 'extra'); el.value = ''; }
    else if (act === 'ds-photos') { for (const f of el.files) S.draftSearch.files.push({ file: f, url: URL.createObjectURL(f) }); el.value = ''; render(); }
    else if (act === 'ds-keep') S.draftSearch.keep_watching = el.checked;
    else if (act === 'import') { const f = el.files[0]; el.value = ''; if (f) await importBatch(f); }
  } catch (e) { console.error(e); }
});

document.addEventListener('input', (ev) => {
  const el = ev.target; const act = el.dataset?.act; if (!act) return;
  if (act === 'p-name') S.pending[+el.dataset.i].name = el.value;
  else if (act === 'field' && el.tagName !== 'SELECT') {
    const it = S.items.find((x) => x.id === route().id); const k = el.dataset.k;
    const v = el.dataset.num ? parseNum(el.value) : el.value;
    it[k] = v; debounce('item-' + it.id + k, () => saveItem(it, { [k]: v }));
  } else if (act === 'w-field') {
    const w = S.wishlist.find((x) => x.id === el.dataset.id); const k = el.dataset.k;
    const v = el.dataset.num ? parseNum(el.value) : el.value;
    w[k] = v; debounce('w-' + w.id + k, () => must(sb.from('wishlist').update({ [k]: v }).eq('id', w.id)));
  } else if (act === 'ds') { S.draftSearch[el.dataset.k] = el.value; const b = $('[data-act="save-search"]'); if (b) b.disabled = !(S.draftSearch.title || S.draftSearch.files.length); }
  else if (act === 'c-name') { const c = S.collages.find((x) => x.id === route().id); c.name = el.value; debounce('c-' + c.id, () => saveCollage(c)); }
});

document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'link-in') { ev.preventDefault(); addLink(ev.target.value); } });
document.addEventListener('submit', async (ev) => {
  const f = ev.target; ev.preventDefault();
  try {
    if (f.id === 'login') {
      $('#login-err').textContent = '';
      const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      if (error) $('#login-err').textContent = error.message.toLowerCase().includes('confirm') ? 'please confirm your email first (check your inbox).' : 'wrong email or password.';
    } else if (f.id === 'add-section') {
      const name = f.name.value.trim().toLowerCase(); if (!name) return;
      if (!sections().includes(name)) await saveSettings({ section_order: [...sections(), name] });
      render();
    } else if (f.id === 'move-new') {
      const name = f.name.value.trim().toLowerCase(); if (name) await moveTo(name);
    } else if (f.id === 'add-wish') {
      const url = f.url.value.trim(); if (!url) return;
      let shop = ''; try { shop = new URL(url).hostname.replace(/^www\./, ''); } catch { /* not a url */ }
      const row = await must(sb.from('wishlist').insert({ url, shop }).select().single());
      S.wishlist.unshift(row); render(); toast('added — give it a name and a good price');
    }
  } catch (e) { console.error(e); }
});

// collage dragging
function bindBoard(id) {
  const board = $('#board'); if (!board) return;
  const c = S.collages.find((x) => x.id === id);
  let drag = null;
  board.addEventListener('pointerdown', (e) => {
    const piece = e.target.closest('.piece');
    if (!piece) { if (S.selPiece != null) { S.selPiece = null; render(); } return; }
    const i = +piece.dataset.i; const r = board.getBoundingClientRect(); const p = c.layout[i];
    drag = { i, piece, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, w: r.width, h: r.height, moved: false };
    piece.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag) return; const p = c.layout[drag.i];
    const dx = ((e.clientX - drag.sx) / drag.w) * 100, dy = ((e.clientY - drag.sy) / drag.h) * 100;
    if (Math.abs(dx) + Math.abs(dy) > 1) drag.moved = true;
    p.x = Math.max(-20, Math.min(95, drag.ox + dx)); p.y = Math.max(-20, Math.min(95, drag.oy + dy));
    drag.piece.style.left = p.x + '%'; drag.piece.style.top = p.y + '%';
  });
  const end = async () => {
    if (!drag) return; const d = drag; drag = null;
    if (d.moved) await saveCollage(c);
    if (S.selPiece !== d.i) { S.selPiece = d.i; render(); }
  };
  board.addEventListener('pointerup', end); board.addEventListener('pointercancel', end);
}

// closet drag and drop: hold a piece, then drop it on a section or a city
const DRAG = { timer: null, on: false, ids: [], ghost: null, panel: null, sx: 0, sy: 0, over: null, justDropped: 0, moved: false, menu: null };
function dragCancelTimer() { clearTimeout(DRAG.timer); DRAG.timer = null; }
function dragStart(tile, x, y) {
  const id = tile.dataset.id; if (!id) return;
  closeHoldMenu();
  DRAG.on = true; DRAG.moved = false;
  DRAG.ids = S.selecting && S.selected.has(id) ? [...S.selected] : [id];
  if (navigator.vibrate) navigator.vibrate(15);
  const img = tile.querySelector('img');
  const g = document.createElement('div'); g.className = 'drag-ghost';
  g.innerHTML = (img ? `<img src="${img.src}" alt="">` : '') + (DRAG.ids.length > 1 ? `<span>${DRAG.ids.length}</span>` : '');
  document.body.appendChild(g); DRAG.ghost = g;
  const cur = S.items.find((i) => i.id === id);
  const p = document.createElement('div'); p.className = 'drop-panel';
  p.innerHTML = `<div class="drop-inner"><div class="drop-hint small" style="width:100%">pick a section, or drag onto a piece to put it there</div>${sections().map((s) => `<div class="drop" data-drop-sec="${esc(s)}" ${DRAG.ids.length === 1 && cur?.section === s ? 'data-here="1"' : ''}>${esc(s)}</div>`).join('')}
    <div class="drop city" data-drop-city="london">${I.pin} london</div><div class="drop city" data-drop-city="milan">${I.pin} milan</div></div>`;
  p.classList.add('open');
  document.body.appendChild(p); DRAG.panel = p;
  document.body.classList.add('dragging');
  dragMove(x, y);
}
function dragMove(x, y) {
  if (!DRAG.ghost) return;
  DRAG.ghost.style.transform = `translate(${x - 70}px, ${y - 100}px)`;
  // until your finger actually moves, just show the options (nothing is picked)
  if (!DRAG.moved) { if (Math.hypot(x - DRAG.sx, y - DRAG.sy) < 14) return; DRAG.moved = true; }
  const hit = document.elementFromPoint(x, y);
  let t = hit?.closest('.drop') || hit?.closest('main .section-head[data-sec]');
  if (!t) { const tl = hit?.closest('main .tile[data-id]'); if (tl && !DRAG.ids.includes(tl.dataset.id)) t = tl; }
  if (DRAG.over !== t) { DRAG.over?.classList.remove('hot'); t?.classList.add('hot'); DRAG.over = t; }
  // the section panel stays a slim bar until your finger reaches it
  if (DRAG.panel) { const open = y > innerHeight - 70 || (DRAG.panel.classList.contains('open') && y > DRAG.panel.getBoundingClientRect().top - 10); DRAG.panel.classList.toggle('open', open); }
  // scroll the page when you hold a piece near the top, or just above the bar
  const pTop = DRAG.panel ? DRAG.panel.getBoundingClientRect().top : innerHeight;
  DRAG.scroll = y < 90 ? -14 : (!DRAG.panel?.classList.contains('open') && y > pTop - 90 && y < pTop) ? 14 : 0;
  if (DRAG.scroll && !DRAG.scrolling) { DRAG.scrolling = setInterval(() => { if (!DRAG.on || !DRAG.scroll) { clearInterval(DRAG.scrolling); DRAG.scrolling = null; return; } window.scrollBy(0, DRAG.scroll); }, 30); }
}
async function placeBefore(ids, targetId) {
  const target = S.items.find((x) => x.id === targetId); if (!target) return;
  const sec = target.section;
  const list = ordered(S.items.filter((x) => x.section === sec && !ids.includes(x.id)));
  const at = list.findIndex((x) => x.id === targetId);
  const pos = { ...(S.settings.data?.pos || {}) };
  list.forEach((x, i) => { if (pos[x.id] == null) pos[x.id] = posOf(x.id, i); });
  const before = at > 0 ? pos[list[at - 1].id] : pos[targetId] - 1000;
  const step = (pos[targetId] - before) / (ids.length + 1);
  ids.forEach((id, k) => { pos[id] = before + step * (k + 1); });
  const moving = S.items.filter((x) => ids.includes(x.id) && x.section !== sec);
  await saveSettings({ data: { ...(S.settings.data || {}), pos } });
  if (moving.length) await moveTo(sec, moving.map((x) => x.id)); else { toast('moved'); render(); }
}
// lifted without moving: keep the options up as a menu you can tap
function closeHoldMenu() { DRAG.menu?.remove(); DRAG.menu = null; document.getElementById('hold-bg')?.remove(); }
function openHoldMenu(panel, ids) {
  DRAG.over?.classList.remove('hot');
  panel.classList.add('open', 'menu');
  const hint = panel.querySelector('.drop-hint'); if (hint) hint.textContent = ids.length > 1 ? `move ${ids.length} pieces to…` : 'move to…';
  const inner = panel.querySelector('.drop-inner');
  if (ids.length === 1) inner.insertAdjacentHTML('beforeend', `<div class="drop city" data-hold="open">open piece</div>`);
  inner.insertAdjacentHTML('beforeend', `<div class="drop city" data-hold="select">select</div><div class="drop city" data-hold="cancel">${I.x} cancel</div>`);
  const bg = document.createElement('div'); bg.id = 'hold-bg'; bg.className = 'hold-bg';
  document.body.appendChild(bg);
  DRAG.menu = panel;
  const opened = Date.now();
  bg.addEventListener('click', () => { if (Date.now() - opened > 350) closeHoldMenu(); });
  panel.addEventListener('click', async (e) => {
    if (Date.now() - opened < 350) return;
    const d = e.target.closest('.drop'); if (!d) return;
    closeHoldMenu();
    if (d.dataset.hold === 'open') go('item/' + ids[0]);
    else if (d.dataset.hold === 'select') { S.selecting = true; S.selected = new Set(ids); render(); }
    else if (d.dataset.dropSec) await moveTo(d.dataset.dropSec, ids);
    else if (d.dataset.dropCity) { S.selected = new Set(ids); await bulkUpdate({ city: d.dataset.dropCity }, `moved to ${d.dataset.dropCity}`); }
  });
}
async function dragEnd() {
  const t = DRAG.over, ids = DRAG.ids, moved = DRAG.moved;
  DRAG.ghost?.remove(); document.body.classList.remove('dragging');
  if (!moved && DRAG.panel) openHoldMenu(DRAG.panel, ids); else DRAG.panel?.remove();
  Object.assign(DRAG, { on: false, ghost: null, panel: null, over: null, ids: [], moved: false, justDropped: Date.now() });
  if (!t || !moved) return;
  if (t.classList.contains('tile')) await placeBefore(ids, t.dataset.id);
  else if (t.dataset.sec) await moveTo(t.dataset.sec, ids);
  else if (t.dataset.dropSec) await moveTo(t.dataset.dropSec, ids);
  else if (t.dataset.dropCity) { S.selected = new Set(ids); await bulkUpdate({ city: t.dataset.dropCity }, `moved to ${t.dataset.dropCity}`); }
}
document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || route().name !== 'closet' && route().name !== '') return;
  const tile = e.target.closest('.tile[data-id]'); if (!tile || !tile.closest('main')) return;
  DRAG.sx = e.clientX; DRAG.sy = e.clientY; dragCancelTimer();
  DRAG.timer = setTimeout(() => dragStart(tile, DRAG.sx, DRAG.sy), e.pointerType === 'mouse' ? 250 : 420);
});
document.addEventListener('pointermove', (e) => {
  if (DRAG.on) { dragMove(e.clientX, e.clientY); return; }
  if (DRAG.timer && Math.hypot(e.clientX - DRAG.sx, e.clientY - DRAG.sy) > 8) dragCancelTimer();
});
document.addEventListener('pointerup', () => { dragCancelTimer(); if (DRAG.on) dragEnd(); });
document.addEventListener('pointercancel', () => { dragCancelTimer(); if (DRAG.on) dragEnd(); });
// while dragging on a phone, stop the page from scrolling under your finger
document.addEventListener('touchmove', (e) => { if (DRAG.on) { e.preventDefault(); const t = e.touches[0]; dragMove(t.clientX, t.clientY); } }, { passive: false });
document.addEventListener('touchend', () => { if (DRAG.on) dragEnd(); });
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.tile[data-id]') || DRAG.on) e.preventDefault(); });
// a drop shouldn't also open the item
document.addEventListener('click', (e) => { if (Date.now() - DRAG.justDropped < 400 && e.target.closest('.tile')) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('dragstart', (e) => { if (e.target.closest?.('.tile')) e.preventDefault(); });

// ---------- start ----------
window.addEventListener('hashchange', () => { closeHoldMenu(); S.sheet = null; S.selecting = false; S.selected = new Set(); if (route().name !== 'collage') S.selPiece = null; render(); });
sb.auth.onAuthStateChange((_e, session) => {
  // run outside the auth callback: calling supabase inside it can stall
  setTimeout(async () => {
    const was = S.user?.id; S.user = session?.user || null;
    if (S.user && S.user.id !== was) { S.loading = true; render(); try { await loadAll(); } catch (e) { console.error(e); } }
    S.loading = false; render();
  }, 0);
});
(async () => {
  const { data } = await sb.auth.getSession();
  if (!data.session) { S.loading = false; render(); }
})();
