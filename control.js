// تشغله «لوحة التحكم» بـGitHub: ينفذ أمر واحد على ملف الأسعار
import fs from 'node:fs';
import { control } from './settings.js';
const { DATA_FILE, ACTION = '', CITY = '', VALUE = '' } = process.env;
const db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
try { control(db, { action: ACTION.split(' ')[0], city: CITY.split(' ')[0], value: VALUE }); } catch (e) { console.error(`::error::${e.message}`); process.exit(1); }
fs.writeFileSync(DATA_FILE, JSON.stringify(db));
console.log('تم');
