'use strict';
// أدوات مشتركة بين كل صفحات صرفها. النصوص تُكتب بالعربي، وS.t يترجمها حسب لغة الصفحة من lang.js
const S={D:null,spot:null,city:'baghdad',failed:false,lang:document.documentElement.lang,on:[]};
S.t=(s,v)=>{const l=S.lang==='ar'?s:globalThis.LANG?.[s]?.[S.lang==='en'?0:1]??s;return v?l.replace(/\{(\w+)\}/g,(_,k)=>v[k]):l};
S.$=i=>document.getElementById(i);
S.f=n=>Math.round(n).toLocaleString('en-US');
S.f2=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
S.esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
// رقم مكتوب بعربي أو فارسي أو إنجليزي. الفارغ والخاطئ = NaN
S.num=s=>{const x=String(s).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-0x6f0).replace(/٫/g,'.').replace(/[,،٬\s]/g,'');return /^\d*\.?\d*$/.test(x)&&/\d/.test(x)?+x:NaN};
S.get=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch{return d}};
S.put=(k,v)=>{try{localStorage[k]=JSON.stringify(v);return true}catch{return false}};
S.ago=t=>{const u=(n,k)=>{const [a,b,c]=S.lang==='en'?{m:['minute','minutes','minutes'],h:['hour','hours','hours'],d:['day','days','days']}[k]:S.lang==='ar'?{m:['دقيقة','دقيقتين','دقائق'],h:['ساعة','ساعتين','ساعات'],d:['يوم','يومين','أيام']}[k]:{m:['خولەک'],h:['کاتژمێر'],d:['ڕۆژ']}[k];
  return S.lang==='en'?`${n} ${n===1?a:b} ago`:S.lang==='ar'?`قبل ${n===1?a:n===2?b:`${n} ${n<=10?c:a}`}`:`پێش ${n} ${a}`};
 const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?S.t('الآن'):m<60?u(m,'m'):m<1440?u(Math.floor(m/60),'h'):u(Math.floor(m/1440),'d')};
S.date=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'numeric',year:'numeric',timeZone:'Asia/Baghdad'});
const mithqal=(oz,k,usd)=>oz/31.1035*5*k/24*usd/100;
// سعر الأونصة الحي من المصدر مباشرة، بنفس شروط السيرفر. إذا كان غير منطقي نبقى على السعر الموجود
const bday=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Asia/Baghdad'});
const liveGold=(g,j,now)=>{const p=j?.price,t=Date.parse(j?.updatedAt);
 if(!g||typeof p!=='number'||!(p>=500&&p<=20000)||!(t>g.t&&t<=now+6e5)||(t-g.t<2592e5&&Math.abs(p-g.ounce)/g.ounce>.1))return g;
 const base=bday(t)>bday(g.t)?g.ounce:g.change==null?null:g.ounce-g.change;
 return{t,ounce:p,change:base==null?null:+(p-base).toFixed(2)}};
S.bday=bday;S.mithqal=mithqal;
S.gold=()=>liveGold(S.D?.gold,S.spot,Date.now());
S.cur=()=>S.D?.cities.find(c=>c.key===S.city)||S.D?.cities[0];
S.old=c=>Date.now()-c.t>2592e5; // أقدم من 3 أيام
// سعر غرام الذهب بالدينار. type: raw محسوب من الأونصة، gulf خليجي وتركي، iraqi عراقي
S.gram=(k,type='raw')=>{const g=S.gold(),c=S.cur();return g&&c?mithqal(g.ounce,k,c.sell)/5*(S.D[type]?.v||1):NaN};
S.silver=p=>{const g=S.D?.silver,c=S.cur();return g&&c?g.ounce/31.1035*p*c.sell/100:NaN};
// كم دينار يسوي مبلغ بهاي العملة
S.iqd=(n,k)=>k==='IQD'?n:k==='USD'?n*S.cur().sell/100:n/S.D.world.rates[k]*S.cur().sell/100;
// آخر سعر لمدينة لحد نهاية يوم معين
S.at=(c,day)=>c?.history.findLast(x=>bday(x[0])<=day);
S.names={USD:'دولار',EUR:'يورو',GBP:'باوند بريطاني',TRY:'ليرة تركية',SAR:'ريال سعودي',AED:'درهم إماراتي',KWD:'دينار كويتي',QAR:'ريال قطري',BHD:'دينار بحريني',OMR:'ريال عماني',JOD:'دينار أردني',EGP:'جنيه مصري',CNY:'يوان صيني',INR:'روبية هندية',SEK:'كرون سويدي',CAD:'دولار كندي',AUD:'دولار أسترالي',CHF:'فرنك سويسري'};
S.world=()=>Object.keys(S.names).filter(k=>S.D?.world?.rates[k]>0);
S.load=async()=>{try{const r=await fetch('/api/rates');if(!r.ok)throw 0;S.D=await r.json();S.failed=false;S.put('rates',S.D)}catch{S.failed=true;S.D||=S.get('rates',null)}for(const fn of S.on)fn()};
S.tick=async()=>{if(document.hidden)return;try{const r=await fetch('https://api.gold-api.com/price/XAU',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(1e4)});if(r.ok)S.spot=await r.json()}catch{}for(const fn of S.on)fn()};
S.start=()=>{S.load();setInterval(S.load,30000);S.tick();setInterval(S.tick,30000);document.addEventListener('visibilitychange',S.tick)};
{const c=S.get('town',null);if(typeof c==='string')S.city=c}
