import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { CITIES, MIN, MAX, parsePost, readChannel } from './parser.js';
import { LIMITS, addOunce, day, parseOil, publicGold, withSeed } from './gold.js';
import { DEFAULTS } from './settings.js';
import { buildSite } from './build.js';
import { telegram } from './telegram.js';

const env = process.env, ROOT = import.meta.dirname;
const CHANNEL = env.CHANNEL || 'borsat_alkfah', PORT = env.PORT || 3000;
const EVERY = Math.max(30, +env.POLL_SECONDS || 60) * 1000, MAX_JUMP = 0.03;
const FILE = env.DATA_FILE || path.join(ROOT, 'data', 'db.json');
const ONCE = process.argv.includes('--once'); // فحص واحد ثم بناء موقع ثابت (GitHub Pages)
const SEED = JSON.parse(fs.readFileSync(path.join(ROOT, 'seed.json'), 'utf8'));
if (!/^\w{4,40}$/.test(CHANNEL)) throw new Error('اسم القناة غير صحيح');
const HOST = env.HOST || '127.0.0.1'; // للإنترنت: ضع أمامه HTTPS (مثل Caddy)
const PASS = env.ADMIN_PASSWORD || '';

fs.mkdirSync(path.dirname(FILE), { recursive: true });
if (PASS && PASS.length < 12) throw new Error('ADMIN_PASSWORD لازم 12 حرف أو أكثر');
let db = { history: [], pending: [], posts: {}, world: null, gold: null, silver: null, oil: null, set: {}, checked: null, tg: null };
if (fs.existsSync(FILE)) db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
const save = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); };
const status = { lastOk: null, error: null };
const hash = s => createHash('sha256').update(s).digest('hex');

const get = async url => {
  const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (rates reader)' } });
  if (!r.ok) throw new Error(`${new URL(url).host}: HTTP ${r.status}`);
  const chunks = []; let size = 0;
  for await (const c of r.body) { if ((size += c.length) > 3e6) throw new Error('رد كبير غير طبيعي'); chunks.push(c); }
  return Buffer.concat(chunks).toString('utf8');
};
const num = (n, lo, hi) => typeof n === 'number' && n >= lo && n <= hi;
const add = e => { db.history.push(e); db.history.sort((a, b) => a.t - b.t); };

function ingest(posts) {
  const parsed = posts.sort((a, b) => a.t - b.t).map(p => ({ ...p, h: hash(p.text), res: parsePost(p.text) }));
  // أول تشغيل: الوسيط مرجع حتى لا يصبح أول رقم خاطئ هو الأساس
  const all = parsed.flatMap(p => Object.values(p.res.rates || {}).map(r => r.sell)).sort((a, b) => a - b);
  const median = all[all.length >> 1];
  let changed = false;
  for (const p of parsed) {
    if (db.posts[p.id]?.h === p.h) continue;
    changed = true;
    db.history = db.history.filter(e => e.id !== p.id); // منشور معدّل
    db.pending = db.pending.filter(e => e.id !== p.id);
    let verdict = p.res.skip || 'نُشر';
    for (const [city, r] of Object.entries(p.res.rates || {})) {
      const e = { id: p.id, t: p.t, city, sell: r.sell, buy: r.buy ?? null };
      const ref = db.history.findLast(x => x.city === city && x.t <= p.t)?.sell ?? median;
      const odd = Math.abs(e.sell - ref) / ref > MAX_JUMP || (e.buy && Math.abs(e.sell - e.buy) / e.sell > MAX_JUMP);
      // بدون لوحة تحكم: القفزة الكبيرة تُقبل فقط إذا أكدها منشور ثانٍ بسعر قريب
      const twin = ONCE && db.pending.find(x => x.city === city && x.id !== p.id && Math.abs(x.sell - e.sell) / e.sell < 0.01);
      if (odd && twin) { db.pending = db.pending.filter(x => x.city !== city); add(twin); add(e); }
      else if (odd) { db.pending.push(e); verdict = 'ينتظر المراجعة'; } else add(e);
    }
    db.posts[p.id] = { h: p.h, t: p.t, verdict, ...(ONCE ? {} : { text: p.text.slice(0, 160) }) };
  }
  const old = Date.now() - 400 * 864e5;
  db.history = db.history.filter(e => e.t > old);
  for (const id of Object.keys(db.posts).map(Number).sort((a, b) => b - a).slice(500)) delete db.posts[id];
  if (changed) save();
}

async function poll() {
  if (db.set.paused) { status.error = null; return; } // متوقف من لوحة التحكم
  try {
    const base = `https://t.me/s/${CHANNEL}`;
    let posts = readChannel(await get(base), CHANNEL);
    if (!posts.length) throw new Error('لم أجد منشورات في صفحة القناة');
    if (!Object.keys(db.posts).length) for (let i = 0; i < 8; i++) { // تاريخ للرسم البياني
      const more = readChannel(await get(`${base}?before=${Math.min(...posts.map(p => p.id))}`), CHANNEL);
      if (!more.length) break;
      posts = more.concat(posts);
    }
    ingest([...new Map(posts.map(p => [p.id, p])).values()]);
    status.lastOk = db.checked = Date.now(); status.error = null;
  } catch (e) { status.error = e.cause?.message || e.message; console.error('القناة:', status.error); }
}
async function world() {
  try {
    // مصدر CC0 (ملكية عامة)، لا يشترط ذكره في الموقع
    const j = JSON.parse(await get('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json'));
    const rates = Object.fromEntries(['EUR', 'GBP', 'TRY', 'SAR', 'AED', 'KWD', 'QAR', 'BHD', 'OMR', 'JOD', 'EGP', 'CNY', 'INR', 'SEK', 'CAD', 'AUD', 'CHF'].map(k => [k, j.usd?.[k.toLowerCase()]]).filter(([, v]) => num(v, 0.01, 10000)));
    if (Object.keys(rates).length) db.world = { t: Date.parse(j.date) || Date.now(), rates };
  } catch (e) { console.error('العملات:', e.cause?.message || e.message); }
  for (const [kind, code] of [['gold', 'XAU'], ['silver', 'XAG']]) try {
    const j = JSON.parse(await get(`https://api.gold-api.com/price/${code}`));
    db[kind] = withSeed(addOunce(db[kind], j.price, Date.parse(j.updatedAt), Date.now(), LIMITS[kind]), SEED[kind]);
  } catch (e) { console.error(`${kind}:`, e.cause?.message || e.message); }
  // برنت اليومي من إدارة معلومات الطاقة الأمريكية (بيانات عامة)، يتأخر كم يوم
  try { db.oil = parseOil(await get('https://raw.githubusercontent.com/datasets/oil-prices/main/data/brent-daily.csv')); }
  catch (e) { console.error('النفط:', e.cause?.message || e.message); }
  save();
}

export function publicData() {
  const cities = [];
  for (const [key, [name]] of Object.entries(CITIES)) {
    const h = db.history.filter(e => e.city === key), last = h.at(-1);
    if (!last) continue;
    const prev = h.findLast(e => day(e.t) < day(last.t));
    cities.push({ key, name, sell: last.sell, buy: last.buy, t: last.t, change: prev ? last.sell - prev.sell : null,
      history: h.slice(-400).map(e => [e.t, e.sell]) });
  }
  const { paused, ...set } = { ...DEFAULTS, ...db.set };
  return { cities, world: db.world, gold: publicGold(db.gold), silver: publicGold(db.silver), oil: db.oil, ...set, checked: db.checked };
}

const fails = new Map();
// scrypt بطيء عمداً حتى يصعب تخمين كلمة المرور
const derive = promisify(scrypt), salt = randomBytes(16);
const passKey = PASS ? await derive(encodeURIComponent(PASS), salt, 32) : null;
async function auth(req) {
  const ip = req.socket.remoteAddress, f = fails.get(ip);
  if (f && f.n >= 10 && Date.now() - f.t < 6e5) return 429;
  if (fails.size > 5000) fails.clear();
  fails.set(ip, { n: (f && Date.now() - f.t < 6e5 ? f.n : 0) + 1, t: Date.now() }); // نحسب المحاولة قبل الفحص
  const key = await derive(String(req.headers['x-admin'] || '').slice(0, 500), salt, 32);
  if (!timingSafeEqual(key, passKey)) return 401;
  fails.delete(ip);
  return 200;
}
const body = async req => { let s = ''; for await (const c of req) { s += c; if (s.length > 5000) throw new Error('كبير'); } return JSON.parse(s || '{}'); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const FILES = { '/': 'index.html', '/admin': 'admin.html', '/admin.js': 'admin.js' };
for (const f of fs.readdirSync(path.join(ROOT, 'public'))) if (!f.endsWith('.html') && f !== 'admin.js') FILES['/' + f] = f;
for (const f of ['screen', 'embed']) FILES[`/${f}/`] = f + '.html';
const SAFE = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'same-origin' };

const server = http.createServer(async (req, res) => {
  const json = (o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
  for (const [k, v] of Object.entries(SAFE)) res.setHeader(k, v);
  try {
    if (!['GET', 'HEAD', 'POST'].includes(req.method)) return json({ error: 'غير مسموح' }, 405);
    const { pathname: p } = new URL(req.url, 'http://x');
    if (p === '/api/rates') return json(publicData());
    if (p === '/api/admin') {
      if (!PASS) return json({ error: 'شغّل السيرفر مع ADMIN_PASSWORD أولاً' }, 403);
      const a = await auth(req); if (a !== 200) return json({ error: a === 429 ? 'محاولات كثيرة، انتظر 10 دقائق' : 'كلمة المرور غير صحيحة' }, a);
      if (req.method === 'POST') {
        const b = await body(req);
        if (b.action === 'set') {
          const n = +b.sell;
          if (!Object.hasOwn(CITIES, b.city) || !(n >= MIN && n <= MAX)) return json({ error: `السعر لازم بين ${MIN} و ${MAX}` }, 400);
          add({ id: 0, t: Date.now(), city: b.city, sell: n, buy: null });
        } else if (b.action === 'approve' || b.action === 'reject') {
          const e = db.pending.find(x => x.id === b.id && x.city === b.city);
          if (!e) return json({ error: 'غير موجود' }, 404);
          db.pending = db.pending.filter(x => x !== e);
          if (b.action === 'approve') add(e);
          if (db.posts[e.id]) db.posts[e.id].verdict = b.action === 'approve' ? 'نُشر بموافقتك' : 'مرفوض';
        } else return json({ error: 'أمر غير معروف' }, 400);
        save();
      }
      return json({ status, pending: db.pending, cities: Object.entries(CITIES).map(([k, [n]]) => [k, n]),
        posts: Object.entries(db.posts).map(([id, x]) => ({ id: +id, t: x.t, verdict: x.verdict, text: x.text })).sort((a, b) => b.t - a.t).slice(0, 40) });
    }
    if (!Object.hasOwn(FILES, p)) return json({ error: 'غير موجود' }, 404);
    const f = path.join(ROOT, 'public', FILES[p]);
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] }); res.end(fs.readFileSync(f));
  } catch (e) { console.error(e); if (!res.headersSent) json({ error: 'خطأ' }, 500); }
});

if (ONCE) {
  await Promise.all([poll(), world()]);
  if (status.error) process.exit(1); // الموقع يبقى على آخر نسخة، وGitHub يرسل تنبيه
  buildSite(path.join(ROOT, 'public'), path.join(ROOT, 'site'), publicData(), db.history);
  await telegram(db, publicData());
  save();
  console.log(`تم: ${publicData().cities.length} مدينة، ${db.pending.length} سعر مشكوك به`);
} else {
  server.requestTimeout = 15000; server.listen(PORT, HOST, () => console.log(`http://localhost:${PORT}`));
  const loop = async () => { await poll(); setTimeout(loop, EVERY); };
  loop(); world(); setInterval(world, 36e5);
}
