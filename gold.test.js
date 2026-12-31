import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { addOunce, publicGold } from './gold.js';
const T = Date.parse('2026-12-29T12:00:00Z'), H = 36e5;

test('الذهب: التغيّر عن آخر سعر باليوم السابق', () => {
  let g = { t: T - 24 * H, ounce: 3500 }; // الصيغة القديمة بدون سجل
  g = addOunce(g, 3510, T - H, T);
  g = addOunce(g, 3520.5, T, T);
  assert.equal(g.history.length, 3);
  assert.deepEqual(publicGold(g), { t: T, ounce: 3520.5, change: 20.5, days: [[T - 24 * H, 3500], [T, 3520.5]] });
  assert.equal(publicGold(addOunce(null, 3500, T, T)).change, null);
  assert.equal(publicGold(null), null);
});

test('الذهب: يرفض الأسعار الخاطئة', () => {
  const g = addOunce(null, 3500, T - H, T);
  for (const p of [0, 35, 4200, NaN, '3500', undefined]) assert.throws(() => addOunce(g, p, T, T));
  assert.throws(() => addOunce(g, 3500, NaN, T));
  assert.throws(() => addOunce(g, 3500, T + 24 * H, T));
  assert.equal(addOunce(g, 3400, T - 5 * H, T), g); // أقدم من الموجود
  assert.equal(addOunce(addOunce(g, 3501, T, T), 3501, T, T).history.length, 2); // نفس الوقت لا يتكرر
  const later = T + 450 * 24 * H;
  assert.equal(addOunce(g, 3500, later, later).history.length, 1);
});

test('الذهب: معادلة المثقال', () => {
  const src = fs.readFileSync('public/lib.js', 'utf8').match(/const mithqal=.*?;/)[0];
  const m = vm.runInNewContext(src + 'mithqal');
  assert.equal(Math.round(m(3545.820068, 24, 168400)), 959886);
  assert.equal(Math.round(m(3545.820068, 21, 168400)), 839900);
});

test('الذهب الحي: يقبل السعر الأحدث ويرفض الخاطئ', () => {
  const src = fs.readFileSync('public/lib.js', 'utf8').match(/const bday=[\s\S]*?(?=\nS\.bday=)/)[0];
  const live = vm.runInNewContext(src + ';liveGold');
  const g = { t: T, ounce: 3500, change: 10 }, j = (price, t) => ({ price, updatedAt: new Date(t).toISOString() });
  assert.deepEqual({ ...live(g, j(3504, T + H), T + H) }, { t: T + H, ounce: 3504, change: 14 });
  assert.equal(live(g, j(3504, T + 12 * H), T + 12 * H).change, 4); // يوم جديد ببغداد
  assert.equal(live({ ...g, change: null }, j(3504, T + H), T + H).change, null);
  for (const bad of [null, {}, j('3504', T + H), j(35, T + H), j(4200, T + H), j(3504, T - H), j(3504, T + 24 * H), { price: 3504, updatedAt: '<b>' }]) assert.equal(live(g, bad, T + H), g);
  assert.equal(live(null, j(3504, T), T), null);
});
