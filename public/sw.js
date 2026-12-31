// يخلي صرفها يفتح بدون نت: دائماً نجرب الشبكة أول، والنسخة المحفوظة إذا ما أكو اتصال
const NAME='sarrifha-2',CORE=['/','/lib.js','/lang.js','/app.js','/map.js','/tools.js','/intro.js','/image.js','/arabic.woff2','/latin.woff2','/changa.woff2','/chevron.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==NAME).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 // الأسعار ما تمر من هنا: الصفحة نفسها تحفظ آخر سعر وتكتب إنه بدون اتصال
 if(e.request.method!=='GET'||u.origin!==location.origin||/rates/.test(u.pathname))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(NAME).then(x=>x.put(e.request,c)))}return r},err=>caches.match(e.request,{ignoreSearch:true}).then(r=>{if(r)return r;throw err})))});
