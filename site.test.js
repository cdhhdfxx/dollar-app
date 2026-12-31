import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import os from 'node:os'; import path from 'node:path';
import './public/lang.js'; import { CITIES } from './parser.js'; import { buildSite, localize } from './build.js'; import { control, DEFAULTS } from './settings.js'; import { message, telegram } from './telegram.js'; import { parseOil, withSeed } from './gold.js';
const read = f => fs.readFileSync(`public/${f}`, 'utf8'), AR = /[\u0600-\u06ff]/, NOW = Date.now(), H = 36e5;
// يشغل ملفات الواجهة بدون متصفح: عناصر وهمية تكفي لتحميل الدوال
const load = () => { const el = () => new Proxy(function () {}, { get: (_, k) => k === 'innerHTML' || k === 'textContent' ? '' : k === Symbol.toPrimitive ? () => '' : el(), set: () => true, apply: () => el() });
  const c = vm.createContext({ location: { hash: '#x' }, setInterval() {}, clearInterval() {}, document: { documentElement: { lang: 'ar' }, querySelector: el, getElementById: el, addEventListener() {} }, localStorage: {}, LANG, crypto, URL, Intl, console });
  vm.runInContext(['lib', 'image', 'tools', 'intro'].map(f => read(f + '.js')).join('\n') + ';globalThis.S=S', c); return c.S; };
const data = { cities: [{ key: 'baghdad', name: 'بغداد', sell: 168400, buy: null, t: NOW, change: 50, history: [[NOW - 48 * H, 168350], [NOW, 168400]] }, { key: 'basra', name: 'البصرة', sell: 168500, buy: null, t: NOW, change: 0, history: [[NOW, 168500]] }],
  world: { t: NOW, rates: { EUR: 0.9, TRY: 50 } }, gold: { t: NOW, ounce: 3545.820068, change: 1, days: [[NOW - 48 * H, 3500], [NOW, 3545.820068]] }, silver: { t: NOW, ounce: 42, change: 0, days: [] }, oil: { t: NOW, price: 88, change: -1 }, ...DEFAULTS, checked: NOW };

test('الترجمة: كل نص بالواجهة إله إنجليزي وكردي', () => {
  for (const [k, v] of Object.entries(LANG)) { assert.equal(v.length, 2, k); assert.ok(v[0] && v[1], k); assert.ok(!AR.test(v[0]), k);
    for (const x of v) assert.deepEqual((x.match(/\{\w+\}/g) || []).sort(), (k.match(/\{\w+\}/g) || []).sort(), k); }
  for (const [n] of Object.values(CITIES)) assert.ok(LANG[n], n);
  const html = read('index.html');
  assert.ok(!AR.test(localize(html, 'en').replace(/<style>[\s\S]*?<\/style>/, '').replace(/صرفها|>ع<|>کو</g, '')));
  localize(html, 'ckb');
  for (const f of ['app', 'image']) for (const [, s] of read(f + '.js').matchAll(/\bt\('([^']+)'/g)) if (AR.test(s)) assert.ok(LANG[s], s);
  for (const [, s] of read('intro.js').replace(/^\s*\/\/.*$/gm, '').matchAll(/'([^'\n<>`]*[\u0600-\u06ff][^'\n<>`]*)'/g)) assert.ok(LANG[s], s);
  const src = read('tools.js').replace(/^\s*\/\/.*$/gm, ''), cut = src.slice(0, src.indexOf('const ONES')) + src.slice(src.indexOf('const need='));
  for (const [, s] of cut.matchAll(/'([^'\n]*[\u0600-\u06ff][^'\n]*)'/g)) assert.ok(LANG[s], s);
});

test('الأدوات: كل حاسبة تعطي أرقام صحيحة', () => {
  const S = load(); S.D = data; const c = data.cities[0], T = S.tools, big = (k, v) => T[k].o(v, c).b, near = (a, b, d = 1) => assert.ok(Math.abs(S.num(a) - b) <= d, `${a} ≠ ${b}`);
  assert.equal(big('fair', { a: 100, p: 168900, w: 'b' }), '500'); assert.match(T.fair.o({ a: 100, p: 168900, w: 'b' }, c).l, /أكثر/);
  assert.match(T.fair.o({ a: 100, p: 168900, w: 's' }, c).l, /تستلم أكثر/); assert.match(T.fair.o({ a: 200, p: 168000, w: 's' }, c).l, /تستلم أقل/);
  assert.equal(big('fair', { a: 100, p: 1689, w: 'b' }), '');
  near(big('travel', { a: 3000 }), 3000 * (1684 - 1520));
  assert.equal(big('trader', { a: 10, e: 0, p: 15 }), '19,500');
  near(big('salary', { a: 1684000 }).slice(1), 1000);
  near(big('toman', { w: 'i', a: 57000, p: 5700 }), 1e7); near(big('toman', { w: 't', a: 1e6, p: 5700 }), 5700);
  const m21 = 839900;
  near(big('gold', { w: 1, u: 'm', k: '21', y: 'raw', c: 0 }), m21); near(big('gold', { w: 10, u: 'g', k: '21', y: 'raw', c: 5000 }), m21 * 2 + 50000);
  near(big('gold', { w: 5, u: 'g', k: '18', y: 'raw', c: 0, p: 800000 }), 800000);
  near(big('gfair', { w: 5, u: 'g', k: '21', y: 'raw', p: 900000 }), 900000 - m21); assert.match(T.gfair.o({ w: 5, u: 'g', k: '21', y: 'raw', p: 700000 }, c).l, /أقل/);
  near(big('budget', { a: m21, y: 'raw', c: NaN }), 5, 0.01);
  near(big('bars', { q: 2 }), 959886 * 4, 5);
  near(big('zakat', { h: '85', w: 100, k: '24', i: NaN, u: NaN }), 959886 / 5 * 100 * 0.025, 5); assert.equal(big('zakat', { h: '85', w: 10, k: '24' }), '0'); assert.equal(big('zakat', { h: 'sis', w: 1000, k: '24' }), '');
  near(big('silver', { w: 31.1035, p: '.999' }), 42 * 0.999 * 1684, 2);
  assert.match(big('all', { a: 100, k: 'EUR' }), /187,111/);
  const d = S.bday(NOW - 30 * H); assert.equal(T.date.o({ d, c: 'baghdad' }, c).b, '168,350'); assert.equal(T.date.o({ d: '2020-01-01', c: 'baghdad' }, c).b, '');
  for (const [k, x] of Object.entries(T)) if (x.f) x.o({}, c); // خانات فارغة ما توقف الأداة
});

test('أسئلة البداية: الأجوبة تختار أدوات موجودة', () => {
  const S = load(), p = m => [...S.picks(m)];
  assert.deepEqual(p({}), []); assert.deepEqual(p({ who: '__proto__', want: 'x', when: 'constructor' }), []);
  assert.deepEqual(p({ who: 'x', want: ['usd'], when: 'buy' }), ['bulletin', 'fair', 'screen', 'goal', 'hawala']);
  for (const who of 'pxjm') { const r = p({ who, want: ['usd', 'gold', 'conv', 'save', 'debt', 'trip'], when: 'all' }); assert.equal(r.length, 6); assert.equal(new Set(r).size, 6); for (const k of r) assert.ok(S.tools[k], k); }
  assert.equal(S.yearly(500, 500), 30000);
});

test('الأرقام المكتوبة', () => {
  const { num } = load(); assert.equal(num('١٦٨٬٤٠٠'), 168400); assert.equal(num('۱۲٫۵'), 12.5); assert.equal(num('1,250.5'), 1250.5); for (const x of ['', 'abc', '-5', '1e9', '1.2.3']) assert.ok(Number.isNaN(num(x)), x);
});

test('كتابة مبلغ الصك', () => {
  const { words } = load(), w = n => words(n, ['دينار', 'ديناران', 'دنانير', 'ديناراً']);
  for (const [n, s] of [[1, 'دينار واحد'], [2, 'ديناران'], [5, 'خمسة دنانير'], [11, 'أحد عشر ديناراً'], [25, 'خمسة وعشرون ديناراً'], [100, 'مئة دينار'], [101, 'مئة ودينار'], [200, 'مئتا دينار'], [1000, 'ألف دينار'], [2000, 'ألفا دينار'], [3000, 'ثلاثة آلاف دينار'], [11000, 'أحد عشر ألف دينار'], [25250, 'خمسة وعشرون ألفاً ومئتان وخمسون ديناراً'], [200000, 'مئتا ألف دينار'], [101000, 'مئة وواحد ألف دينار'], [1250000, 'مليون ومئتان وخمسون ألف دينار'], [2000000, 'مليونا دينار'], [1000000000, 'مليار دينار']]) assert.equal(w(n), s);
  for (const n of [0, -1, 1.5, NaN, 1e12]) assert.equal(w(n), '');
});

test('الدفاتر: ملف خارجي ما يدخل منه إلا المعروف', () => {
  const S = load(), r = S.clean('debts', { id: '"><img>', w: 'x', n: '<b>علي</b>'.repeat(20), a: 50, k: 'BTC', d: 'bad', evil: 1 });
  assert.match(r.id, /^[\w-]{1,40}$/); assert.equal(r.w, 'me'); assert.equal(r.k, 'USD'); assert.equal(r.n.length, 60); assert.match(r.d, /^\d{4}-/); assert.equal(r.evil, undefined);
  for (const x of [null, {}, { n: 'علي', a: -1 }, { n: 'علي', a: '5' }, { a: 5 }]) assert.equal(S.clean('debts', x), null);
  assert.equal(S.nextDay({ r: 'm', d: '2026-01-31' }, '2026-02-10'), '2026-02-28'); assert.equal(S.nextDay({ r: 'm', d: '2026-01-05' }, '2026-12-20'), '2027-01-05'); assert.equal(S.nextDay({ r: 'o', d: '2026-01-05' }, '2026-12-20'), '2026-01-05');
  const i = S.ics({ id: 'a1', n: 'إيجار\r\nATTACH:x;y', a: 100, k: 'USD', d: '2030-01-31', r: 'm' }); assert.ok(!/^ATTACH/m.test(i)); assert.match(i, /BYMONTHDAY=28,29,30,31;BYSETPOS=-1/);
});

test('لوحة التحكم', () => {
  const db = () => ({ history: [{ id: 5, t: 1, city: 'baghdad', sell: 168400, buy: null }], pending: [{ id: 9, t: 2, city: 'basra', sell: 180000 }], gold: { t: NOW, ounce: 3545.820068 } });
  let d = db(); control(d, { action: 'price', city: 'erbil', value: '١٦٩٬٠٠٠' }); assert.equal(d.history.at(-1).sell, 169000); control(d, { action: 'undo', city: 'erbil' }); assert.equal(d.history.length, 1);
  control(d, { action: 'approve', city: 'basra' }); assert.equal(d.pending.length, 0); assert.equal(d.history.length, 2);
  control(d, { action: 'official', value: '1520' }); assert.equal(d.set.official.v, 1520); control(d, { action: 'gulf', value: '840000' }); assert.ok(Math.abs(d.set.gulf.v - 1) < 0.001);
  control(d, { action: 'note', value: ' خبر\n قصير ' }); assert.equal(d.set.note.v, 'خبر قصير'); control(d, { action: 'note', value: '' }); assert.equal(d.set.note, null); control(d, { action: 'pause' }); assert.equal(d.set.paused, true);
  for (const x of [{ action: 'price', city: '__proto__', value: '168000' }, { action: 'price', city: 'erbil', value: '1680' }, { action: 'constructor' }, { action: 'undo', city: 'baghdad' }, { action: 'official', value: 'abc' }, { action: 'gulf', value: '4000000' }, { action: 'note', value: 'x'.repeat(201) }]) { d = db(); const before = JSON.stringify(d.history); assert.throws(() => control(d, x)); assert.equal(JSON.stringify(d.history), before); }
});

test('تيليجرام: ما ينشر بلا سر، وما يكرر، وما يكشف السر', async () => {
  const db = {}, env = { TG_TOKEN: 'SECRET', TG_CHAT: '@x' }; let n = 0, log = ''; const ok = async () => (n++, { ok: true });
  assert.equal(await telegram(db, data, {}, ok), false); assert.equal(await telegram(db, data, env, ok), true); assert.equal(await telegram(db, data, env, ok), false); assert.equal(n, 1);
  const old = console.error; console.error = (...a) => { log += a.join(' '); }; await telegram({}, data, env, async u => { throw new Error(u); }); console.error = old; assert.ok(log && !log.includes('SECRET'));
  assert.match(message(data), /168,400/); assert.equal(message({ cities: [] }), null);
});

test('النفط والسجل القديم', () => {
  const at = Date.parse('2026-12-31'); assert.deepEqual(parseOil('Date,Price\n2026-12-24,90.11\n2026-12-29,88.09\n', at), { t: Date.parse('2026-12-29'), price: 88.09, change: -2.02 });
  for (const s of ['', 'Date,Price\n2026-01-01,80', '<html>']) assert.throws(() => parseOil(s, at));
  const g = withSeed({ t: 100, ounce: 5, history: [[100, 5]] }, [[50, 4], [100, 9], [150, 9]]); assert.deepEqual(g.history, [[50, 4], [100, 5]]); assert.equal(withSeed(g, [[50, 4]]), g);
});

test('بناء الموقع: كل الصفحات موجودة وروابطها تشتغل', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 's-')); try {
    const evil = structuredClone(data); evil.cities[1].name = '<img src=x>';
    const urls = buildSite('public', dir, evil, [{ t: NOW - 48 * H, city: 'baghdad', sell: 168350 }, { t: NOW, city: 'baghdad', sell: 168400 }, { t: NOW, city: 'basra', sell: 168500 }]);
    assert.ok(urls.length >= 7);
    for (const u of urls) { const h = fs.readFileSync(path.join(dir, u, 'index.html'), 'utf8'); assert.match(h, /Content-Security-Policy" content="default-src 'none'/); assert.ok(!h.includes('<img src=x>')); assert.doesNotMatch(h, /undefined|NaN/);
      for (const [, l] of h.matchAll(/(?:href|src)="(\/[^"#]*)"/g)) assert.ok(fs.existsSync(path.join(dir, l)), `${u} → ${l}`); }
    for (const f of ['admin.html', 'admin.js']) assert.ok(!fs.existsSync(path.join(dir, f)));
    assert.match(fs.readFileSync(path.join(dir, 'lib.js'), 'utf8'), /rates\.json/);
    for (const [, f] of read('sw.js').match(/CORE=\[(.*?)\]/)[1].matchAll(/'\/([^']+)'/g)) assert.ok(fs.existsSync(path.join(dir, f)), f);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
