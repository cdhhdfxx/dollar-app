// أرقام ما يعطيها المصدر، تتعدل من لوحة التحكم (Actions ← «لوحة التحكم»). هذه القيم الأولى فقط
import { CITIES, MIN, MAX } from './parser.js';
const T = Date.parse('2026-12-31T12:00:00Z');
export const DEFAULTS = {
  official: { v: 1520, t: T },   // السعر الرسمي للجمهور، دينار لكل دولار
  gulf: { v: 0.994, t: T },      // سعر مثقال 21 الخليجي بالسوق ÷ السعر المحسوب من الأونصة
  iraqi: { v: 0.959, t: T },     // نفس الشي للعراقي
  toman: null, note: null, paused: false,
};
const number = s => +String(s).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[,،٬\s]/g, '');
const within = (n, lo, hi, what) => { if (!(n >= lo && n <= hi)) throw new Error(`${what} لازم بين ${lo} و ${hi}`); return n; };

// أمر واحد من لوحة التحكم. يغيّر db أو يرمي خطأ واضح
export function control(db, { action, city, value = '' }, now = Date.now()) {
  const set = db.set ||= {}, sell = db.history.findLast(e => e.city === 'baghdad')?.sell;
  const at = v => ({ v, t: now });
  const mithqal = kind => {
    const n = within(number(value), 100000, 5000000, 'سعر المثقال');
    if (!db.gold || !sell) throw new Error('سعر الذهب أو الدولار غير موجود بعد');
    set[kind] = at(+within(n / (db.gold.ounce / 31.1035 * 5 * 21 / 24 * sell / 100), 0.85, 1.15, 'نسبة السعر إلى المحسوب').toFixed(4));
  };
  const known = () => { if (!Object.hasOwn(CITIES, city)) throw new Error('مدينة غير معروفة'); };
  const ACTIONS = {
    price() { known(); db.history.push({ id: 0, t: now, city, sell: within(number(value), MIN, MAX, 'السعر'), buy: null }); db.history.sort((a, b) => a.t - b.t); },
    undo() { known(); const i = db.history.findLastIndex(e => e.city === city && e.id === 0); if (i < 0) throw new Error('ما أكو سعر مدخل باليد لهذه المدينة'); db.history.splice(i, 1); },
    approve() { known(); const p = db.pending.filter(e => e.city === city); if (!p.length) throw new Error('ما أكو سعر ينتظر لهذه المدينة'); db.pending = db.pending.filter(e => e.city !== city); db.history.push(...p); db.history.sort((a, b) => a.t - b.t); },
    official() { set.official = at(within(number(value), 1000, 3000, 'السعر الرسمي')); },
    gulf() { mithqal('gulf'); }, iraqi() { mithqal('iraqi'); },
    toman() { set.toman = value.trim() ? at(within(number(value), 1000, 100000, 'سعر المليون تومان')) : null; },
    note() { const s = value.replace(/\s+/g, ' ').trim(); if (s.length > 200) throw new Error('الخبر أطول من 200 حرف'); set.note = s ? at(s) : null; },
    pause() { set.paused = true; }, resume() { set.paused = false; },
  };
  if (!Object.hasOwn(ACTIONS, action)) throw new Error('أمر غير معروف');
  ACTIONS[action]();
}
