import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { parsePost, readChannel } from './parser.js';
const post = (ch, id, text, t = '2026-01-01T00:00:00+00:00') => `tgme_widget_message_wrap data-post="${ch}/${id}"<div class="tgme_widget_message_text js-message_text" dir="auto">${text}</div><time datetime="${t}" class="time">`;
test('سكربت داخل منشور لا يخرج منه إلا رقم', () => {
  const [p] = readChannel(post('chan', 1, 'بغداد &lt;img src=x onerror=alert(1)&gt; 168,000'), 'chan');
  const { rates } = parsePost(p.text); assert.deepEqual(rates, { baghdad: { sell: 168000 } });
});
test('يرفض منشورات قناة أخرى والتواريخ المستقبلية', () => {
  assert.equal(readChannel(post('evil', 1, 'بغداد 168,000'), 'chan').length, 0);
  assert.equal(readChannel(post('chan', 1, 'بغداد 168,000', '2999-01-01T00:00:00+00:00'), 'chan').length, 0);
});
test('رموز تالفة ونصوص ضخمة لا توقف البرنامج', () => {
  readChannel(post('chan', 1, '&#99999999999;'), 'chan');
  const t = Date.now(); for (const s of ['1,'.repeat(1e5), 'بيع ' + ' '.repeat(1e5), 'بغداد'.repeat(5e4), '1 '.repeat(1e5)]) parsePost(s);
  assert.ok(Date.now() - t < 1500);
});
test('حذف الوسوم المتداخلة', () => {
  assert.equal(readChannel(post('chan', 1, 'بغداد<br/><b>168,000</b><scr<script>ipt>'), 'chan')[0].text.includes('<'), false);
  assert.equal(readChannel(post('chan', 1, 'بغداد<br/><b>168,000</b>'), 'chan')[0].text, 'بغداد\n168,000');
});
test('الملفات تمنع السكربتات المزروعة', () => { for (const f of ['index', 'admin', 'screen', 'embed']) { const h = fs.readFileSync(`public/${f}.html`, 'utf8'); assert.match(h, /script-src 'self';/); assert.ok(h.toLowerCase().split('<script').slice(1).every(s => s.startsWith(' src="'))); assert.doesNotMatch(h, /\son\w+=|https:\/\/fonts/); } });
test('السيرفر', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd-')), port = 3950 + process.pid % 40, env = { ...process.env, PORT: port, DATA_FILE: dir + '/db.json' };
  assert.notEqual(spawnSync(process.execPath, ['server.js'], { env: { ...env, ADMIN_PASSWORD: 'short' }, timeout: 5000 }).status, 0);
  const s = spawn(process.execPath, ['server.js'], { env: { ...env, ADMIN_PASSWORD: 'long-enough-pass' } });
  t.after(() => { s.kill(); fs.rmSync(dir, { recursive: true, force: true }); });
  await new Promise(r => s.stdout.once('data', r));
  const q = (p, o = {}, body) => new Promise((ok, no) => { const r = http.request({ host: '127.0.0.1', port, path: p, ...o }, x => { x.resume(); x.on('end', () => ok(x)); }); r.on('error', no); r.end(body); });
  for (const p of ['/../server.js', '/data/db.json', '/%2e%2e/server.js', '/constructor', '/__proto__']) assert.equal((await q(p)).statusCode, 404, p);
  const h = await q('/'); assert.equal(h.statusCode, 200); assert.equal(h.headers['x-frame-options'], 'DENY');
  assert.equal((await q('/', { method: 'DELETE' })).statusCode, 405);
  const A = { 'x-admin': 'long-enough-pass' };
  assert.equal((await q('/api/admin', { headers: A })).statusCode, 200);
  assert.equal((await q('/api/admin', { method: 'POST', headers: A }, JSON.stringify({ action: 'set', city: '__proto__', sell: 168000 }))).statusCode, 400);
  for (let i = 0; i < 10; i++) assert.equal((await q('/api/admin')).statusCode, 401);
  assert.equal((await q('/api/admin', { headers: A })).statusCode, 429);
});
test('الموقع لا يذكر مصدر الأسعار', () => { for (const f of fs.readdirSync('public').filter(f => /\.(html|js|webmanifest)$/.test(f) && !f.startsWith('admin'))) assert.doesNotMatch(fs.readFileSync(`public/${f}`, 'utf8'), /alkfah|تيلي|Exchange Rate API/i); });
