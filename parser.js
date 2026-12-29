// يحوّل منشورات القناة إلى أسعار. نص المنشور نفسه لا يصل للتطبيق أبداً، فقط الأرقام.
export const CITIES = {
  baghdad: ['بغداد', /بغداد|كفاح|حارثيه|سموا?[لء]ل|سموال|شورجه|كراده/],
  basra: ['البصرة', /بصر\s?ه/],
  erbil: ['أربيل', /اربيل|ههولير|هولير/],
  sulaymaniyah: ['السليمانية', /سليماني|سلماني/],
  duhok: ['دهوك', /دهوك/],
  kirkuk: ['كركوك', /كركوك/],
  mosul: ['الموصل', /موصل/],
  najaf: ['النجف', /نجف/],
  karbala: ['كربلاء', /كربلاء?/],
  babil: ['بابل', /بابل|حله/],
  nasiriyah: ['الناصرية', /ناصريه/],
  diwaniyah: ['الديوانية', /ديوانيه/],
  samawah: ['السماوة', /سماوه/],
  diyala: ['ديالى', /ديالي/],
};
const LINK = /https?:|t\.me|www\.|@\w/i;
const AD = /(?<!\p{L})(ال|لل|و)?(اعلان|ممول|خصم|عروض|تخفيض|توصيل|للبيع|حجز|احجز|اشترك|انضم|واتساب|للاستفسار|ارباح|استثمار|وظائف|وظيفه|للايجار|عياده|تقسيط)(?!\p{L})/u;
const KNOWN = /^(ال)?(دولار|سعر|اسعار|صرف|بورصه|بيع|شراء|عرض|معروض|طلب|مطلوب|ع|ط|و|اليوم|الان|دينار)$/;
export const MIN = 120000, MAX = 250000; // دينار لكل 100 دولار

export const norm = s => s
  .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0)
  .replace(/[\u064b-\u0652\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufe0f]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/[ةە]/g, 'ه').replace(/[ىیێ]/g, 'ي').replace(/ک/g, 'ك').replace(/ۆ/g, 'و').replace(/ؤ/g, 'و');

// يرجع {rates:{city:{sell,buy}}} أو {skip:'السبب'}. لا يقبل إلا منشوراً قصيراً فيه مدينة وسعر.
// أشكال القناة: "كفاح 168.450ع 168.400ط" و"167,000 بغداد" و"نجف / كربلاء 166,900" (ع/عرض = بيع، ط/طلب = شراء)
export function parsePost(raw) {
  const text = norm(String(raw || '').slice(0, 5000));
  if (!text.trim()) return { skip: 'بدون نص' };
  if (LINK.test(text) || AD.test(text)) return { skip: 'إعلان' };
  const cityRe = Object.values(CITIES).map(c => c[1]);
  const extra = (text.match(/\p{L}+/gu) || []).filter(w => !KNOWN.test(w) && !cityRe.some(re => re.test(w)));
  if (extra.length > 6) return { skip: 'ليس منشور أسعار' };

  let marks = [];
  for (const [city, [, re]] of Object.entries(CITIES))
    for (const m of text.matchAll(new RegExp(re.source, 'g'))) marks.push({ i: m.index, city });
  for (const m of text.matchAll(/\d[\d,،٬.]*/g)) {
    const n = +m[0].replace(/\D/g, '');
    if (n < MIN || n > MAX) continue;
    const after = text.slice(m.index + m[0].length).match(/^[ \t]*(عرض|معروض|طلب|مطلوب|ع|ط)(?!\p{L})/u)?.[1];
    const before = text.slice(0, m.index).match(/(بيع|شراء|عرض|معروض|طلب|مطلوب)[\s:：-]*$/)?.[1];
    marks.push({ i: m.index, n, side: /^(ط|م?طلو?ب|شراء)$/.test(after || before || '') ? 'buy' : 'sell' });
  }
  marks.sort((a, b) => a.i - b.i);
  if (!marks.some(m => m.n)) return { skip: 'لا يوجد سعر' };
  if (!marks.some(m => m.city)) return { skip: 'سعر بدون مدينة' };
  if (marks[0].n && marks.at(-1).city) marks.reverse(); // السعر مكتوب قبل المدينة

  const rates = {}; let group = [], priced = false;
  for (const m of marks) {
    if (m.city) { if (priced) { group = []; priced = false; } group.push(m.city); }
    else { priced = true; for (const c of group) (rates[c] ??= {})[m.side] ??= m.n; }
  }
  for (const r of Object.values(rates)) {
    r.sell ??= r.buy;
    if (r.buy >= r.sell) delete r.buy; // الطلب لا يكون أعلى من العرض: خطأ كتابة أو سعر واحد فقط
  }
  return { rates };
}

const decode = s => s.replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => { const c = parseInt(n, x ? 16 : 10); return c <= 0x10ffff ? String.fromCodePoint(c) : ''; })
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&[rl][lr]m;/g, '').replace(/&amp;/g, '&');

// يحذف وسوم HTML بالتقطيع بدل regex، حتى لا تفلت وسوم متداخلة
const plain = h => h.split('<').map((s, i) => i ? (/^br\b/i.test(s) ? '\n' : '') + s.slice(s.indexOf('>') + 1) : s).join('');

export function readChannel(html, channel) {
  return html.split('tgme_widget_message_wrap').slice(1).map(b => {
    const post = b.match(/data-post="([^"/]+)\/(\d{1,12})"/);
    const id = post?.[1].toLowerCase() === channel.toLowerCase() ? +post[2] : 0; // منشورات القناة نفسها فقط
    const t = Date.parse(b.match(/<time datetime="([^"]+)" class="time"/)?.[1] || '');
    const body = b.match(/class="tgme_widget_message_text js-message_text"[^>]*>([\s\S]*?)<\/div>/)?.[1] || '';
    return { id, t, text: decode(plain(body)) };
  }).filter(p => p.id && p.t && p.t < Date.now() + 6e5);
}
