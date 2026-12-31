// ينشر السعر بقناة صرفها إذا تغيّر. يحتاج سرّين بإعدادات المستودع: TG_TOKEN و TG_CHAT. بدونهم ما يسوي شي
const n = x => Math.round(x).toLocaleString('en-US');
export function message(data) {
  const [b, ...rest] = data.cities.filter(c => Date.now() - c.t < 3 * 864e5);
  if (b?.key !== 'baghdad') return null;
  const g = data.gold, m = g && g.ounce / 31.1035 * 5 * 21 / 24 * b.sell / 100;
  return [`100 دولار ببغداد: ${n(b.sell)} دينار`, b.change ? `${b.change > 0 ? '▲ ارتفع' : '▼ انخفض'} ${n(Math.abs(b.change))} عن اليوم السابق` : '',
    '', ...rest.slice(0, 5).map(c => `${c.name}: ${n(c.sell)}`), m ? `\nمثقال الذهب عيار 21 (محسوب): ${n(m)} دينار` : '', '\nsarrifha.com'].join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
export async function telegram(db, data, { TG_TOKEN, TG_CHAT } = process.env, send = fetch) {
  const b = data.cities.find(c => c.key === 'baghdad'), text = message(data);
  if (!TG_TOKEN || !TG_CHAT || !text || db.tg?.sell === b.sell) return false;
  try {
    const r = await send(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, { method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: TG_CHAT, text, link_preview_options: { is_disabled: true } }) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    db.tg = { sell: b.sell, t: Date.now() };
    return true;
  } catch (e) { console.error('تيليجرام: ما وصلت الرسالة', /^HTTP \d+$/.test(e.message) ? e.message : ''); return false; } // الرابط بيه السر، فما نطبعه
}
