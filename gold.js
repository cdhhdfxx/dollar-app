// سجل سعر الأونصة العالمي بالدولار: سعر جديد كل ساعة، ونحتفظ بـ45 يوم
const KEEP = 45 * 864e5, JUMP = 0.1, STALE = 3 * 864e5;
const day = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Baghdad' }).format(t);

export function addOunce(gold, price, t, now = Date.now()) {
  if (!(typeof price === 'number' && price >= 500 && price <= 20000)) throw new Error('سعر الأونصة غير منطقي');
  if (!Number.isFinite(t) || t > now + 6e5) throw new Error('وقت سعر الذهب غير صحيح');
  if (gold && t < gold.t) return gold;
  // قفزة فوق 10% بين سعرين قريبين: خطأ بالمصدر على الأغلب، نبقى على السعر السابق
  if (gold && t - gold.t < STALE && Math.abs(price - gold.ounce) / gold.ounce > JUMP) throw new Error(`قفزة غير طبيعية بالأونصة: ${price}`);
  const old = gold?.history || (gold ? [[gold.t, gold.ounce]] : []);
  return { t, ounce: price, history: [...old.filter(([x]) => x > now - KEEP && x < t), [t, price]] };
}

// الفرق عن آخر سعر بيوم سابق، مثل طريقة الدولار
export function publicGold(gold) {
  if (!gold) return null;
  const prev = gold.history?.findLast(([t]) => day(t) < day(gold.t));
  return { t: gold.t, ounce: gold.ounce, change: prev ? +(gold.ounce - prev[1]).toFixed(2) : null };
}
