// يبني الموقع الثابت: التطبيق بثلاث لغات، وصفحة لكل مدينة ولكل يوم حتى يلكاها محرك البحث
import fs from 'node:fs';
import path from 'node:path';
import './public/lang.js';
import { day } from './gold.js';
const ORIGIN = 'https://sarrifha.com', LANGS = { ar: ['/', 0], ckb: ['/ku/', 1], en: ['/en/', 0] };
const f = n => Math.round(n).toLocaleString('en-US'), date = d => d.split('-').reverse().map(Number).join('/');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function localize(html, lang) {
  const i = lang === 'en' ? 0 : 1, tr = s => esc(globalThis.LANG[s]?.[i] ?? (() => { throw new Error(`بلا ترجمة: ${s}`); })());
  const [head, body] = html.split('</head>');
  const text = s => s.replace(/>([^<>]*[\u0600-\u06ff][^<>]*)</g, (m, x) => x.trim() === 'صرفها' || /^[ع]$|^کو$/.test(x) ? m : `>${x.replace(x.trim(), tr(x.trim()))}<`)
    .replace(/(content|aria-label|alt)="([^"]*[\u0600-\u06ff][^"]*)"/g, (m, a, x) => x === 'صرفها' ? m : `${a}="${tr(x)}"`);
  return (text(head.replace(/<style>[\s\S]*<\/style>/, '\u0001')).replace('\u0001', () => head.match(/<style>[\s\S]*<\/style>/)[0]) + '</head>' + text(body))
    .replace('<html lang="ar" dir="rtl">', `<html lang="${lang}" dir="${lang === 'en' ? 'ltr' : 'rtl'}">`)
    .replace(`<option value="${LANGS[lang][0]}">`, `<option value="${LANGS[lang][0]}" selected>`);
}

const alternates = Object.entries(LANGS).map(([l, [p]]) => `<link rel="alternate" hreflang="${l}" href="${ORIGIN}${p}">`).join('');
const page = (url, title, desc, body, css) => `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'"><title>${title}</title><meta name="description" content="${desc}"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#15130A"><link rel="canonical" href="${ORIGIN}${url}"><link rel="icon" href="/icon.svg">${css}</head><body>
<header><h1><a class="home" href="/">صرفها</a></h1><a class="home open" href="/">افتح الموقع</a></header><main><div class="view">${body}</div></main></body></html>`;
const rows = r => r.map(([a, b, href]) => `<div class="row pair"><span>${href ? `<a class="in" href="${href}">${a}</a>` : a}</span><b><bdi>${b}</bdi></b></div>`).join('');
const END = '<p class="end">الأسعار تقريبية حسب سعر السوق، وتختلف من مكان إلى آخر.</p>';

export function buildSite(pub, site, data, history) {
  fs.rmSync(site, { recursive: true, force: true });
  const write = (p, s) => { const to = path.join(site, p); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, s); };
  const read = n => fs.readFileSync(path.join(pub, n), 'utf8');
  for (const n of fs.readdirSync(pub)) if (!/\.html$|^admin/.test(n)) { fs.mkdirSync(site, { recursive: true }); fs.copyFileSync(path.join(pub, n), path.join(site, n)); }
  const api = "fetch('/api/rates')", lib = read('lib.js');
  if (!lib.includes(api)) throw new Error('lib.js تغيّر: لم أجد عنوان الأسعار');
  write('lib.js', lib.replace(api, "fetch('/rates.json',{cache:'no-cache'})"));
  write('rates.json', JSON.stringify(data));
  const index = read('index.html').replace('<link rel="manifest"', `<link rel="canonical" href="${ORIGIN}/">${alternates}<link rel="manifest"`);
  write('index.html', index.replace('<option value="/">', '<option value="/" selected>'));
  for (const l of ['en', 'ckb']) write(`${LANGS[l][0]}index.html`, localize(index, l).replace(`rel="canonical" href="${ORIGIN}/"`, `rel="canonical" href="${ORIGIN}${LANGS[l][0]}"`));
  for (const n of ['screen', 'embed']) write(`${n}/index.html`, read(n + '.html'));

  const css = index.match(/<style>[\s\S]*?<\/style>/)[0].replace('</style>', '.home{color:inherit;text-decoration:none}.open{font-size:15px;min-height:44px;display:flex;align-items:center}.in{color:inherit}.sheet h2:not(:first-child){margin-top:30px}.sheet{padding-bottom:40px}</style>');
  const urls = ['/', '/ku/', '/en/'], names = Object.fromEntries(data.cities.map(c => [c.key, esc(c.name)]));
  // آخر سعر لكل مدينة بكل يوم
  const days = {};
  for (const e of history) (days[day(e.t)] ||= {})[e.city] = e.sell;
  const order = Object.keys(days).sort(), g21 = d => {
    const oz = data.gold?.days.findLast(([t]) => day(t) <= d), usd = order.filter(x => x <= d).map(x => days[x].baghdad).filter(Boolean).at(-1);
    return oz && usd && day(data.gold.days[0][0]) <= d ? oz[1] / 31.1035 * 5 * 21 / 24 * usd / 100 : null;
  };
  for (const c of data.cities) {
    const url = `/dollar/${c.key}/`, n = names[c.key], mine = order.filter(d => days[d][c.key]).slice(-30).reverse();
    urls.push(url);
    write(url + 'index.html', page(url, `سعر الدولار اليوم في ${n} | صرفها`, `سعر 100 دولار في ${n}: ${f(c.sell)} دينار، حسب آخر تحديث بتاريخ ${date(day(c.t))}. ويا أسعار الأيام السابقة.`,
      `<section class="hero"><p class="lab">100 دولار في ${n}</p><p class="big">${f(c.sell)}<small> دينار</small></p><div class="meta"><span>آخر تحديث ${date(day(c.t))}</span></div>${data.official ? `<div class="off"><span>السعر الرسمي <b>${f(data.official.v * 100)}</b></span></div>` : ''}<div class="acts"><a class="go" href="/">السعر الحي والحاسبة</a></div></section>
<section class="sheet"><h2>الأيام السابقة في ${n}</h2>${rows(mine.map(d => [date(d), f(days[d][c.key]), `/day/${d}/`]))}<h2>باقي المدن</h2>${rows(data.cities.filter(x => x !== c).map(x => [names[x.key], f(x.sell), `/dollar/${x.key}/`]))}${END}</section>`, css));
  }
  order.forEach((d, i) => {
    const url = `/day/${d}/`, list = data.cities.filter(c => days[d][c.key]), first = days[d].baghdad ? 'baghdad' : list[0].key, g = g21(d);
    urls.push(url);
    write(url + 'index.html', page(url, `سعر الدولار يوم ${date(d)} في العراق | صرفها`, `سعر 100 دولار في ${names[first]} يوم ${date(d)}: ${f(days[d][first])} دينار.`,
      `<section class="hero"><p class="lab">100 دولار في ${names[first]} يوم ${date(d)}</p><p class="big">${f(days[d][first])}<small> دينار</small></p><div class="acts">${i ? `<a href="/day/${order[i - 1]}/">اليوم السابق</a>` : ''}${order[i + 1] ? `<a href="/day/${order[i + 1]}/">اليوم التالي</a>` : ''}<a class="go" href="/">سعر اليوم</a></div></section>
<section class="sheet"><h2>أسعار المدن</h2>${rows(list.map(c => [names[c.key], f(days[d][c.key]), `/dollar/${c.key}/`]))}${g ? `<h2>الذهب</h2>${rows([['مثقال عيار 21 (محسوب)', f(g)]])}` : ''}${END}</section>`, css));
  });
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${ORIGIN}${u}</loc></url>`).join('')}</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  return urls;
}
