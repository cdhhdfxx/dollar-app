// سجل سعر الأونصة العالمي بالدولار (ذهب أو فضة). آخر 3 أيام كل الأسعار، وقبلها سعر واحد لكل يوم
const KEEP = 400 * 864e5, FULL = 3 * 864e5, JUMP = 0.1, STALE = 3 * 864e5;
export const day = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baghdad' }).format(t);
export const LIMITS = { gold: [500, 20000], silver: [5, 500] };

export function addOunce(gold, price, t, now = Date.now(), [lo, hi] = LIMITS.gold) {
  if (!(typeof price === 'number' && price >= lo && price <= hi)) throw new Error('سعر الأونصة غير منطقي');
  if (!Number.isFinite(t) || t > now + 6e5) throw new Error('وقت سعر الأونصة غير صحيح');
  if (gold && t < gold.t) return gold;
  // قفزة فوق 10% بين سعرين قريبين: خطأ بالمصدر على الأغلب، نبقى على السعر السابق
  if (gold && t - gold.t < STALE && Math.abs(price - gold.ounce) / gold.ounce > JUMP) throw new Error(`قفزة غير طبيعية بالأونصة: ${price}`);
  const old = (gold?.history || (gold ? [[gold.t, gold.ounce]] : [])).filter(([x]) => x > now - KEEP && x < t);
  const kept = old.filter(([x], i) => x > now - FULL || i + 1 === old.length || day(x) !== day(old[i + 1][0]));
  return { t, ounce: price, history: [...kept, [t, price]] };
}
// أسعار الأيام اللي قبل بداية سجلنا، مرة واحدة
export function withSeed(gold, seed) {
  if (!gold) return gold;
  const old = gold.history || [[gold.t, gold.ounce]], add = seed.filter(([t]) => t < old[0][0]);
  return add.length ? { ...gold, history: [...add, ...old] } : gold;
}

// الفرق عن آخر سعر بيوم سابق، مثل طريقة الدولار. days: سعر واحد لكل يوم للرسم
export function publicGold(gold) {
  if (!gold) return null;
  const h = gold.history || [], prev = h.findLast(([t]) => day(t) < day(gold.t));
  return { t: gold.t, ounce: gold.ounce, change: prev ? +(gold.ounce - prev[1]).toFixed(2) : null,
    days: h.filter(([t], i) => i + 1 === h.length || day(t) !== day(h[i + 1][0])) };
}

// آخر سعرين لنفط برنت من ملف CSV (تاريخ,سعر)
export function parseOil(csv, now = Date.now()) {
  const rows = String(csv).trim().split('\n').slice(-10).map(l => l.trim().split(',')).map(([d, p]) => [Date.parse(d), +p]).filter(([t, p]) => t <= now && p >= 5 && p <= 500);
  const last = rows.at(-1), prev = rows.at(-2);
  if (!last || now - last[0] > 21 * 864e5) throw new Error('سعر النفط قديم أو غير موجود');
  return { t: last[0], price: last[1], change: prev ? +(last[1] - prev[1]).toFixed(2) : null };
}
