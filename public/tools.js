{
const {$,f,f2,esc,t,num,gram}=S;
const D$=n=>`$${f2(n)}`,din=n=>`${f(n)} ${t('دينار')}`,pc=n=>`${n>0?'+':''}${n.toFixed(1)}%`,today=()=>S.bday(Date.now());
const opt=o=>o.map(([v,l])=>[v,t(l)]);
const KARAT=[21,24,22,18].map(k=>[k,'عيار {k}']),TYPE=[['gulf','خليجي أو تركي'],['iraqi','عراقي'],['raw','محسوب من الأونصة']],UNIT=[['g','غرام'],['m','مثقال (5 غرام)']];
const kf=['k','العيار','k'],ty=['y','نوع الذهب','s',TYPE],un=['u','الوحدة','s',UNIT];
const grams=v=>v.w*(v.u==='m'?5:1);
const APPROX='سعر الخليجي والعراقي تقدير من سعر السوق، مو سعر صايغ معين.';
// ── كتابة المبلغ بالحروف ──
const ONES=['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'],TENS=['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'],HUND=['','مئة','مئتان','ثلاثمئة','أربعمئة','خمسمئة','ستمئة','سبعمئة','ثمانمئة','تسعمئة'];
const small=n=>[HUND[n/100|0],n%100<20?ONES[n%100]:[ONES[n%10],TENS[n%100/10|0]].filter(Boolean).join(' و')].filter(Boolean).join(' و');
const pair=s=>s.replace(/(مئتا|ألفا|مليونا|مليارا)ن$/,'$1');
// العدد ويا المعدود: noun = [مفرد، مثنى، جمع، منصوب]
const count=(n,[one,two,many,acc],unit)=>{const r=n%100,h=n-r;if(n===1)return one;if(n===2)return two;if(r===1||r===2)return unit?`${small(h)} و${r===1?one:two}`:`${small(n)} ${one}`;return r>=3&&r<=10?`${small(n)} ${many}`:r>10?`${small(n)} ${acc}`:`${pair(small(n))} ${one}`};
S.words=(n,noun)=>{if(!(Number.isInteger(n)&&n>0&&n<1e12))return '';
 const sc=[[1e9,['مليار','ملياران','مليارات','ملياراً']],[1e6,['مليون','مليونان','ملايين','مليوناً']],[1e3,['ألف','ألفان','آلاف','ألفاً']]],p=[];let r=n;
 for(const [k,w] of sc){const q=Math.floor(r/k);r%=k;if(q)p.push(count(q,r?w:[w[0],w[1],w[2],w[0]]))}
 if(r)p.push(r===1&&n===1?`${noun[0]} واحد`:count(r,noun,1));else p.push(`${pair(p.pop())} ${noun[0]}`);
 return p.join(' و')};
const IQ=['دينار','ديناران','دنانير','ديناراً'],US=['دولار','دولاران','دولارات','دولاراً'];
// ── الحاسبات: f الخانات، o النتيجة {l عنوان، b الرقم، u الوحدة، r صفوف، n ملاحظة} ──
const need=s=>({l:t(s),b:'',r:[]});
const C={
fair:{g:0,n:'سعر صرافك زين؟',d:'قارن سعر الصراف ويا السوق',f:[['a','كم دولار؟','n',100],['p','سعر الصراف لكل 100 دولار','n',''],['w','انت شتسوي؟','s',[['b','أشتري دولار'],['s','أبيع دولار']]]],
 o(v,c){const m=c.sell;if(!(v.a>0)||!(v.p>0))return need('اكتب سعر الصراف حتى نقارنه');if(v.p<m/2||v.p>m*2)return need('تأكد من سعر الصراف: لازم يكون لكل 100 دولار');
  const x=(v.p-m)*v.a/100*(v.w==='b'?1:-1);
  return{l:t(x===0?'نفس سعر السوق':v.w==='b'?(x>0?'تدفع أكثر من السوق بـ':'تدفع أقل من السوق بـ'):(x>0?'تستلم أقل من السوق بـ':'تستلم أكثر من السوق بـ')),b:f(Math.abs(x)),u:t('دينار'),r:[[t('سعر السوق في {c}',{c:t(c.name)}),f(m)],[t('سعر الصراف'),f(v.p)],[t('الفرق بالنسبة'),pc((v.p-m)/m*100)],[t('المبلغ بسعر الصراف'),f(v.p*v.a/100)]],n:t('الصراف يربح من فرق بسيط، وهذا طبيعي.')}}},
goal:{g:0,n:'هدف سعري',d:'علامة بالصفحة الأولى إذا وصل السعر',x:'goal'},
date:{g:0,n:'سعر أي يوم سابق',d:'اختار التاريخ والمدينة',f:[['d','التاريخ','d',today],['c','المدينة','c']],
 o(v){const c=S.D.cities.find(x=>x.key===v.c),h=S.at(c,v.d),first=S.D.cities.map(x=>x.history[0][0]).sort((a,b)=>a-b)[0];
  if(!v.d||!h)return{l:t('ما عدنا سعر بهذا اليوم'),b:'',r:[],n:t('سجلنا يبدي من {d}',{d:S.date(first)})};
  const g=(S.D.gold?.days||[]).findLast(x=>S.bday(x[0])<=v.d);
  return{l:t('100 دولار في {c}',{c:t(c.name)}),b:f(h[1]),u:t('دينار'),r:[[t('تاريخ هذا السعر'),S.date(h[0])],...(g&&S.D.gold.days[0][0]<=h[0]+864e5?[[t('مثقال عيار 21 (محسوب)'),f(S.mithqal(g[1],21,h[1]))]]:[]),[t('الفرق عن اليوم'),`${h[1]>c.sell?'+':''}${f(h[1]-c.sell)}`]],n:t('إذا ما نُشر سعر بذاك اليوم، يظهر آخر سعر قبله.')}}},
all:{g:0,n:'مبلغ بكل العملات',d:'اكتب مبلغ واحد، وشوفه بكلهن',f:[['a','المبلغ','n',100],['k','العملة','w']],
 o(v){if(!(v.a>=0))return need('اكتب مبلغ صحيح');const i=S.iqd(v.a,v.k);return{l:`${f2(v.a)} ${t(v.k==='IQD'?'دينار':S.names[v.k])}`,b:f(i),u:t('دينار'),r:['USD',...S.world().filter(k=>k!=='USD')].filter(k=>k!==v.k).map(k=>[t(S.names[k]),f2(i/S.iqd(1,k))])}}},
map:{g:0,n:'خريطة الأسعار',d:'كل محافظة وسعرها',x:'map'},
travel:{g:0,n:'حاسبة المسافر',d:'كم توفر إذا أخذت بالسعر الرسمي',f:[['a','كم دولار؟','n',3000]],
 o(v,c){const o=S.D.official.v,m=c.sell/100;if(!(v.a>0))return need('اكتب مبلغ صحيح');return{l:t('توفر عن سعر السوق'),b:f(v.a*(m-o)),u:t('دينار'),r:[[t('بالسعر الرسمي'),f(v.a*o)],[t('بسعر السوق'),f(v.a*m)]],n:t('البنك المركزي أعلن إن حصة المسافر 3,000 دولار. الشروط والمدة تتبدل، فتأكد من المصرف قبل السفر. أي عمولة للمصرف مو محسوبة هنا.')}}},
trader:{g:0,n:'حاسبة التاجر',d:'من سعر البضاعة بالدولار إلى سعر البيع بالدينار',f:[['a','سعر البضاعة بالدولار','n',10],['e','شحن وكمرك %','n',0],['p','ربحك %','n',15]],
 o(v,c){if(!(v.a>0)||!(v.e>=0)||!(v.p>=0))return need('اكتب مبلغ صحيح');const cost=v.a*(1+v.e/100)*c.sell/100,s=Math.ceil(cost*(1+v.p/100)/250)*250;return{l:t('بيعها بـ'),b:f(s),u:t('دينار'),r:[[t('كلفتها عليك'),f(cost)],[t('ربحك'),f(s-cost)],[t('سعر البيع بالدولار'),D$(s/c.sell*100)]],n:t('السعر مدور لأقرب 250 دينار للأعلى.')}}},
salary:{g:0,n:'راتبك بالدولار',d:'كم يسوي اليوم، وكم كان يسوي قبل',f:[['a','الراتب بالدينار','n',1000000]],
 o(v,c){if(!(v.a>0))return need('اكتب مبلغ صحيح');const at=d=>S.at(c,S.bday(Date.now()-d*864e5))?.[1],r=[[7,'قبل أسبوع'],[30,'قبل شهر'],[365,'قبل سنة']].map(([d,l])=>[t(l),at(d)]).filter(x=>x[1]);return{l:t('راتبك اليوم'),b:D$(Math.round(v.a/c.sell*100)),u:'',r:r.map(([l,p])=>[l,D$(Math.round(v.a/p*100))])}}},
toman:{g:0,n:'حاسبة التومان',d:'للزوار والمسافرين',f:[['w','التحويل','s',[['i','دينار إلى تومان'],['t','تومان إلى دينار']]],['a','المبلغ','n',100000],['p','سعر مليون تومان بالدينار','n',()=>S.D?.toman?.v||'']],
 o(v){if(!(v.p>0))return need('اكتب سعر المليون تومان من صرافك');if(!(v.a>=0))return need('اكتب مبلغ صحيح');const r=v.w==='i'?v.a/v.p*1e6:v.a/1e6*v.p;return{l:t(v.w==='i'?'تستلم تقريباً':'يسوي تقريباً'),b:f(r),u:t(v.w==='i'?'تومان':'دينار'),r:[],n:t('ما أكو مصدر موثوق لسعر التومان بالسوق، فاكتب سعر صرافك. التومان يساوي 10 ريالات.')}}},
gold:{g:1,n:'حاسبة الذهب والصياغة',d:'السعر النهائي ويا أجور الصياغة',f:[['w','الوزن','n',10],un,kf,ty,['c','الصياغة لكل غرام (دينار)','n',0],['p','سعر المثقال عند الصايغ (اختياري)','n','']],
 o(v){const w=grams(v);if(!(w>0))return need('اكتب الوزن');const g=v.p>0?v.p/5:gram(+v.k,v.y),c=(v.c||0)*w;return{l:t('السعر النهائي'),b:f(g*w+c),u:t('دينار'),r:[[t('قيمة الذهب'),f(g*w)],[t('أجور الصياغة'),f(c)],[t('سعر الغرام بلا صياغة'),f(g)],[t('سعر المثقال بلا صياغة'),f(g*5)]],n:v.p>0?'':t(APPROX)}}},
gfair:{g:1,n:'سعر الصايغ زين؟',d:'شوف كم الزيادة على قيمة الذهب',f:[['w','الوزن','n',10],un,kf,ty,['p','كل السعر اللي طلبه (دينار)','n','']],
 o(v){const w=grams(v),m=gram(+v.k,v.y)*w;if(!(w>0))return need('اكتب الوزن');if(!(v.p>0))return{l:t('قيمة الذهب بلا صياغة'),b:f(m),u:t('دينار'),r:[],n:t('اكتب السعر اللي طلبه الصايغ حتى نحسب الزيادة.')};
  const x=v.p-m;return{l:t(x>=0?'الزيادة على قيمة الذهب':'أقل من قيمة الذهب بـ'),b:f(Math.abs(x)),u:t('دينار'),r:[[t('قيمة الذهب بلا صياغة'),f(m)],[t('الزيادة لكل غرام'),f(x/w)],[t('الزيادة بالنسبة'),pc(x/m*100)]],n:x<0?t('سعر أقل من قيمة الذهب غريب. تأكد من العيار والوزن قبل ما تشتري.'):`${t('الزيادة بيها الصياغة وربح المحل. القطعة المشغولة صياغتها أعلى من السبيكة. قارن الزيادة لكل غرام بين أكثر من صايغ.')} ${t(APPROX)}`}}},
budget:{g:1,n:'شكد أشتري بفلوسي؟',d:'كم غرام بمبلغك، لكل عيار',f:[['a','المبلغ بالدينار','n',1000000],ty,['c','الصياغة لكل غرام (دينار)','n',0]],
 o(v){if(!(v.a>0))return need('اكتب مبلغ صحيح');const w=k=>v.a/(gram(k,v.y)+(v.c||0));return{l:t('تشتري من عيار 21'),b:f2(w(21)),u:t('غرام'),r:[24,22,21,18].map(k=>[t('عيار {k}',{k}),t('{g} غرام · {m} مثقال',{g:f2(w(k)),m:f2(w(k)/5)})]),n:t(APPROX)}}},
bars:{g:1,n:'الليرات والسبائك',d:'قيمة الذهب بكل ليرة وسبيكة',f:[['q','العدد','n',1]],
 o(v){if(!(v.q>0))return need('اكتب العدد');const g=gram(24)*v.q;return{l:t('سبيكة 10 غرام'),b:f(g*10),u:t('دينار'),r:[['ليرة عثمانية (رشادية)',6.6147],['جنيه إنجليزي',7.3224],['سبيكة 1 غرام',1],['سبيكة 5 غرام',5],['سبيكة 20 غرام',20],['سبيكة 50 غرام',50],['سبيكة 100 غرام',100],['أونصة',31.1035],['كيلو',1000]].map(([n,w])=>[t(n),f(g*w)]),n:t('هاي قيمة الذهب الصافي بس. المحل يضيف عليها أجور وربح.')}}},
zakat:{g:1,n:'زكاة الذهب',d:'تختار الرأي الفقهي',f:[['h','النصاب','s',[['85','85 غرام ذهب صافي'],['sis','فتوى السيد السيستاني']]],['w','ذهبك (غرام)','n',''],kf,['i','فلوس بالدينار','n',''],['u','فلوس بالدولار','n','']],
 o(v,c){if(v.h==='sis')return{l:t('ماكو زكاة على الحلي والسبائك'),b:'',r:[],n:t('حسب رسالة مكتب السيد السيستاني، زكاة الذهب بالمسكوك المتداول كعملة بس، وهذا ما موجود اليوم. للأسئلة الثانية راجع المكتب.')};
  const g=gram(24),val=(v.w||0)*gram(+v.k)+(v.i||0)+(v.u||0)*c.sell/100,n=85*g;if(!(val>0))return need('اكتب ذهبك أو فلوسك');return{l:t(val>=n?'الزكاة 2.5%':'ما وصلت النصاب'),b:f(val>=n?val*.025:0),u:t('دينار'),r:[[t('مجموع ما عندك'),f(val)],[t('النصاب اليوم (85 غرام)'),f(n)]],n:t('إذا مرت سنة قمرية كاملة على المال. حلي الزينة الملبوسة بيها خلاف بين المذاهب، فاسأل عالم تثق بيه.')}}},
silver:{g:1,n:'الفضة',d:'الغرام والمثقال والكيلو',f:[['w','الوزن (غرام)','n',10],['p','النقاوة','s',[['.925','925 (استرليني)'],['.999','999 (صافي)'],['.8','800']]]],
 o(v){const g=S.silver(+v.p);if(!(g>0))return need('السعر غير متوفر حالياً');if(!(v.w>0))return need('اكتب الوزن');return{l:t('قيمة الفضة'),b:f(g*v.w),u:t('دينار'),r:[[t('الغرام'),f(g)],[t('المثقال'),f(g*5)],[t('كيلو'),f(g*1000)],[t('الأونصة عالمياً'),D$(S.D.silver.ounce)]],n:t('السعر بلا صياغة، محسوب من السعر العالمي.')}}},
debts:{g:2,n:'ديوني',d:'منو يطلبك ومنو تطلب، وقيمتها اليوم',x:'book'},wallet:{g:2,n:'محفظتي',d:'ذهبك ودولارك، وقيمتهم وربحهم',x:'book'},remind:{g:2,n:'أقساطي وإيجاري',d:'تذكير يدخل بتقويم موبايلك',x:'book'},backup:{g:2,n:'نسخة احتياطية',d:'احفظ دفاترك بملف، أو رجعها',x:'backup'},
bulletin:{g:3,n:'نشرة أسعار محلك',d:'صورة باسم محلك للواتساب',x:'bulletin'},screen:{g:3,n:'شاشة المحل',d:'أسعارك على تلفزيون المحل',x:'screen'},receipt:{g:3,n:'وصل بيع للصايغ',d:'وصل مرتب تدزه للزبون',x:'receipt'},hawala:{g:3,n:'دفتر الحوالات',d:'الوارد والصادر والعمولة',x:'book'},
cheque:{g:3,n:'كتابة مبلغ الصك',d:'الرقم يتحول إلى كلام',f:[['a','المبلغ','n',1250000],['k','العملة','s',[['i','دينار'],['u','دولار']]]],
 o(v){const w=S.words(v.a,v.k==='i'?IQ:US);return w?{l:`${f(v.a)} ${t(v.k==='i'?'دينار':'دولار')}`,w:`فقط ${w} لا غير`,b:'',r:[],copy:1}:need('اكتب رقم صحيح بدون كسور')}},
embed:{g:3,n:'السعر بموقعك',d:'صندوق جاهز للجرايد والمواقع',x:'embed'},
notes:{g:4,n:'شلون تعرف الدولار الأصلي',d:'علامات الـ100 دولار والـ50 ألف دينار',x:'notes'}};
const GROUPS=['الدولار والعملات','الذهب والفضة','دفاتري','للمحلات','معلومات'];
const field=([k,l,ty,d],v)=>{const val=v??(typeof d==='function'?d():d);
 const sel=o=>`<select data-f="${k}">${o.map(([x,n])=>`<option value="${esc(x)}"${String(x)===String(v)?' selected':''}>${esc(n)}</option>`).join('')}</select>`;
 return `<label>${t(l)}${ty==='s'?sel(opt(d)):ty==='k'?sel(KARAT.map(([k])=>[k,t('عيار {k}',{k})])):ty==='c'?`<select data-f="${k}">${S.D?S.D.cities.map(c=>`<option value="${esc(c.key)}"${c.key===(v||S.city)?' selected':''}>${esc(t(c.name))}</option>`).join(''):''}</select>`:ty==='w'?sel([['USD',t('دولار')],['IQD',t('دينار')],...S.world().filter(k=>k!=='USD').map(k=>[k,t(S.names[k])])]):`<input data-f="${k}" ${ty==='n'?'inputmode="decimal"':ty==='d'?`type="date" max="2100-01-01"`:'maxlength="60"'} autocomplete="off" value="${esc(val??'')}">`}</label>`};
const read=(el,fs)=>Object.fromEntries(fs.map(([k,,ty])=>{const v=el.querySelector(`[data-f="${k}"]`)?.value??'';return[k,ty==='n'?num(v):v.trim?v.trim():v]}));
const rowsHTML=r=>r.map(([a,b])=>`<div class="row pair"><span>${esc(a)}</span><b><bdi>${esc(b)}</bdi></b></div>`).join('');
let id=null,paint=()=>{};
const hero=h=>{$('thero').innerHTML=`<a class="back" href="#tools">${t('كل الأدوات')}</a><h2>${t(C[id].n)}</h2>${h}`},sheet=h=>{$('tsheet').innerHTML=h};
const END=()=>`<p class="end">${t('الأسعار تقريبية حسب سعر السوق، وتختلف من مكان إلى آخر.')}</p>`;
function calc(c){hero(`<div class="form">${c.f.map(x=>field(x)).join('')}</div><p class="lab" id="tl" aria-live="polite"></p><p class="big" id="tb" aria-live="polite"></p>`);sheet('');
 paint=()=>{if(!S.cur())return $('tl').textContent=t('جاري تحميل الأسعار');const r=c.o(read($('thero'),c.f),S.cur());
  $('tl').textContent=r.l;$('tb').className=r.w?'said':'big';$('tb').innerHTML=r.w?esc(r.w):r.b?`${esc(r.b)}<small> ${esc(r.u||'')}</small>`:'';
  sheet(`${rowsHTML(r.r)}${r.copy?`<button class="btn" id="tcopy">${t('انسخ النص')}</button>`:''}${r.n?`<p class="note">${esc(r.n)}</p>`:''}${END()}`);
  if(r.copy)$('tcopy').onclick=e=>copy(r.w,e.target)};
 $('thero').oninput=()=>paint();for(const i of $('thero').querySelectorAll('input[inputmode]'))i.onfocus=()=>i.select()}
const copy=async(s,b)=>{try{await navigator.clipboard.writeText(s);b.textContent=t('انتسخ')}catch{b.insertAdjacentHTML('afterend',`<p class="note">${esc(s)}</p>`)}};
// ── الدفاتر: تنحفظ بالجهاز فقط ──
const CUR=[['USD','دولار'],['IQD','دينار']],money=(a,c)=>c==='USD'?D$(a):din(a);
const worth=r=>{const k=r.k;return k==='USD'||k==='IQD'?S.iqd(r.a,k):k==='AG'?S.silver(.999)*r.a:gram(+k)*r.a};
const BOOK={
debts:{f:[['w','النوع','s',[['me','أطلبه (إلي)'],['him','يطلبني (عليّ)']]],['n','الاسم','t'],['a','المبلغ','n'],['k','العملة','s',CUR],['d','التاريخ','d',today],['x','ملاحظة','t']],
 ok:v=>v.n&&v.a>0,line:r=>[r.n,`${t(r.w==='me'?'إلي':'عليّ')} · ${money(r.a,r.k)}${r.k==='USD'?` · ${t('اليوم')} ${din(worth(r))}`:''}`,[r.d,r.x].filter(Boolean).join(' · ')],
 sum:l=>{const s=w=>l.filter(r=>r.w===w).reduce((n,r)=>n+worth(r),0),x=s('me')-s('him');return{l:t(x>=0?'الصافي إلك بسعر اليوم':'الصافي عليك بسعر اليوم'),b:f(Math.abs(x)),r:[[t('إلي'),f(s('me'))],[t('عليّ'),f(s('him'))]]}}},
wallet:{f:[['k','شنو عندك؟','s',[['USD','دولار'],['21','ذهب 21 (غرام)'],['24','ذهب 24 (غرام)'],['22','ذهب 22 (غرام)'],['18','ذهب 18 (غرام)'],['AG','فضة (غرام)'],['IQD','دينار']]],['a','الكمية','n'],['c','كم دفعت بيه؟ دينار (اختياري)','n'],['d','تاريخ الشراء','d',today]],
 ok:v=>v.a>0,line:r=>[`${f2(r.a)} ${t(BOOK.wallet.f[0][3].find(x=>x[0]===r.k)[1])}`,`${t('اليوم')} ${din(worth(r))}`,r.c>0?`${t(worth(r)>=r.c?'ربح':'خسارة')} ${din(Math.abs(worth(r)-r.c))}`:r.d],
 sum:l=>{const v=l.reduce((n,r)=>n+worth(r),0),p=l.filter(r=>r.c>0),g=p.reduce((n,r)=>n+worth(r)-r.c,0);return{l:t('قيمة محفظتك اليوم'),b:f(v),r:[[t('بالدولار'),D$(Math.round(v/S.cur().sell*100))],...(p.length?[[t(g>=0?'ربحك':'خسارتك'),f(Math.abs(g))]]:[])]}},note:'الذهب محسوب من السعر العالمي بلا صياغة. الصايغ ممكن يشتري منك بأقل.'},
remind:{f:[['n','شنو الدفعة؟','t'],['a','المبلغ','n'],['k','العملة','s',CUR],['d','موعد الدفعة','d',today],['r','تتكرر؟','s',[['m','كل شهر'],['o','مرة واحدة']]]],
 ok:v=>v.n&&v.a>0&&v.d,line:r=>[r.n,`${money(r.a,r.k)}${r.k==='USD'?` · ${t('اليوم')} ${din(worth(r))}`:''}`,`${nextDay(r)} · ${t(r.r==='m'?'كل شهر':'مرة واحدة')}`],act:[t('ضيف للتقويم'),r=>S.save(new Blob([ics(r)],{type:'text/calendar'}),'sarrifha.ics')],
 sum:l=>({l:t('مجموع دفعاتك بسعر اليوم'),b:f(l.reduce((n,r)=>n+worth(r),0)),r:[]}),note:'اضغط «ضيف للتقويم» حتى يذكرك موبايلك قبل الموعد بيوم.'},
hawala:{f:[['w','النوع','s',[['in','واردة'],['out','صادرة']]],['n','المرسل','t'],['m','المستلم','t'],['a','المبلغ','n'],['k','العملة','s',CUR],['c','العمولة بالدينار','n'],['z','رقم الحوالة','t'],['s','الحالة','s',[['0','بانتظار التسليم'],['1','تسلمت']]],['d','التاريخ','d',today]],
 ok:v=>v.n&&v.m&&v.a>0,line:r=>[`${r.n} ← ${r.m}`,`${t(r.w==='in'?'واردة':'صادرة')} · ${money(r.a,r.k)}${r.c>0?` · ${t('العمولة')} ${f(r.c)}`:''}`,[t(r.s==='1'?'تسلمت':'بانتظار التسليم'),r.z,r.d].filter(Boolean).join(' · ')],act:[t('بدل الحالة'),(r)=>{r.s=r.s==='1'?'0':'1'}],
 sum:l=>{const s=(w,k)=>l.filter(r=>r.w===w&&r.k===k).reduce((n,r)=>n+r.a,0);return{l:t('مجموع العمولات'),b:f(l.reduce((n,r)=>n+(r.c||0),0)),r:[[t('الوارد'),`${D$(s('in','USD'))} · ${din(s('in','IQD'))}`],[t('الصادر'),`${D$(s('out','USD'))} · ${din(s('out','IQD'))}`],[t('بانتظار التسليم'),String(l.filter(r=>r.s!=='1').length)]]}},note:'هذا دفتر للحساب بس، ما يحول فلوس. مكاتب الحوالات تحتاج إجازة من البنك المركزي.'}};
// الموعد القادم: إذا فات الموعد الشهري نروح للشهر اللي بعده، ونهاية الشهر تبقى نهاية الشهر
const nextDay=(r,now=today())=>{if(r.r!=='m'||r.d>=now)return r.d;const [y,m,d]=r.d.split('-').map(Number),[Y,M]=now.split('-').map(Number);for(let i=0;i<3;i++){const e=new Date(Date.UTC(Y,M-1+i,1)),z=new Date(Date.UTC(Y,M+i,0)).getUTCDate();e.setUTCDate(Math.min(d,z));const s=e.toISOString().slice(0,10);if(s>=now)return s}};
S.nextDay=nextDay;
const ics=r=>{const x=s=>String(s).replace(/[\\;,]/g,c=>'\\'+c).replace(/\s+/g,' '),d=nextDay(r).replace(/-/g,''),day=+r.d.slice(8);
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//sarrifha//AR','BEGIN:VEVENT',`UID:${r.id}@sarrifha.com`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART;VALUE=DATE:${d}`,
 ...(r.r==='m'?[`RRULE:FREQ=MONTHLY;BYMONTHDAY=${day>28?`${Array.from({length:day-27},(_,i)=>28+i).join()};BYSETPOS=-1`:day}`]:[]),`SUMMARY:${x(r.n)} ${x(money(r.a,r.k))}`,'BEGIN:VALARM','TRIGGER:-PT15H','ACTION:DISPLAY',`DESCRIPTION:${x(r.n)}`,'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')};
S.ics=ics;
// تنظيف أي سجل يدخل من ملف: فقط الخانات المعروفة وبأنواعها
const clean=(k,r)=>{const o={id:typeof r?.id==='string'&&/^[\w-]{1,40}$/.test(r.id)?r.id:crypto.randomUUID()};for(const [n,,ty,d] of BOOK[k].f){const v=r?.[n];o[n]=ty==='n'?(typeof v==='number'&&v>=0&&v<1e15?v:0):ty==='s'?(d.some(x=>x[0]===v)?v:d[0][0]):ty==='d'?(/^\d{4}-\d\d-\d\d$/.test(v)&&!isNaN(Date.parse(v))?v:today()):String(v??'').slice(0,60)}return BOOK[k].ok(o)?o:null};
S.clean=clean;
const book=k=>{const l=S.get('book-'+k,[]);return Array.isArray(l)?l.map(r=>clean(k,r)).filter(Boolean):[]};
const KEEP='هذا الدفتر محفوظ بجهازك بس، وما يوصلنا. إذا مسحت بيانات المتصفح يروح، فاحفظ نسخة احتياطية.';
const X={
book(){const b=BOOK[id];let list=book(id),sure=null;
 hero('<p class="lab" id="tl"></p><p class="big" id="tb"></p><div id="tr" class="sums"></div>');
 sheet(`<div id="blist"></div><h2>${t('إضافة')}</h2><div class="form lite" id="bform">${b.f.map(x=>field(x)).join('')}</div><p class="note" id="berr" role="alert"></p><button class="btn main" id="badd">${t('احفظ')}</button>${b.note?`<p class="note">${t(b.note)}</p>`:''}<p class="note">${t(KEEP)} <a href="#t-backup">${t('نسخة احتياطية')}</a></p>`);
 const save=()=>{if(!S.put('book-'+id,list))$('berr').textContent=t('ما انحفظ: المتصفح مانع الحفظ');paint()};
 paint=()=>{if(!S.cur())return $('tl').textContent=t('جاري تحميل الأسعار');const s=b.sum(list);$('tl').textContent=s.l;$('tb').innerHTML=`${s.b}<small> ${t('دينار')}</small>`;$('tr').innerHTML=rowsHTML(s.r);
  $('blist').innerHTML=list.length?list.map(r=>{const [a,m,z]=b.line(r);return `<div class="rec"><b dir="auto">${esc(a)}</b><span>${esc(m)}</span><small dir="auto">${esc(z)}</small><div>${b.act?`<button data-act="${r.id}">${b.act[0]}</button>`:''}<button data-del="${r.id}">${t(sure===r.id?'متأكد؟ اضغط مرة ثانية':'مسح')}</button></div></div>`}).join(''):`<p class="note">${t('بعد ما ضفت شي.')}</p>`};
 $('badd').onclick=()=>{const v=read($('bform'),b.f);for(const k in v)if(typeof v[k]==='number'&&isNaN(v[k]))v[k]=0;const r=clean(id,v);if(!r){$('berr').textContent=t('كمل الخانات المطلوبة: الاسم والمبلغ');return}$('berr').textContent='';list.unshift(r);save();for(const i of $('bform').querySelectorAll('input:not([type=date])'))i.value=''};
 $('blist').onclick=e=>{const d=e.target.dataset,r=list.find(x=>x.id===(d.act||d.del));if(!r)return;if(d.act){b.act[1](r);save()}else if(sure===r.id){sure=null;list=list.filter(x=>x!==r);save()}else{sure=r.id;paint()}}},
backup(){hero(`<p class="lab">${t('كل دفاترك بملف واحد عندك')}</p>`);
 sheet(`<button class="btn main" id="bout">${t('احفظ نسخة بجهازي')}</button><label class="btn">${t('رجع نسخة محفوظة')}<input type="file" id="bin" accept=".json,application/json" hidden></label><p class="note" id="bmsg" role="status"></p><p class="note">${t('الملف بيه أسماء ومبالغ وما عليه كلمة سر، فلا تدزه لأحد. الترجيع يضيف السجلات وما يمسح الموجود.')}</p>`);
 $('bout').onclick=()=>S.save(new Blob([JSON.stringify({sarrifha:1,...Object.fromEntries(Object.keys(BOOK).map(k=>[k,book(k)]))})],{type:'application/json'}),`sarrifha-${today()}.json`);
 $('bin').onchange=async e=>{try{const file=e.target.files[0];if(!file||file.size>2e6)throw 0;const j=JSON.parse(await file.text());if(j.sarrifha!==1)throw 0;let n=0;
  for(const k in BOOK){const have=book(k),ids=new Set(have.map(r=>r.id)),add=(Array.isArray(j[k])?j[k]:[]).slice(0,5000).map(r=>clean(k,r)).filter(r=>r&&!ids.has(r.id));n+=add.length;if(add.length&&!S.put('book-'+k,[...add,...have]))throw 0}
  $('bmsg').textContent=t('رجعنا {n} سجل',{n})}catch{$('bmsg').textContent=t('الملف مو نسخة من صرفها')}e.target.value=''}},
goal(){const g=S.get('goal',null),fs=[['p','السعر اللي تنتظره لكل 100 دولار','n',g?.p||''],['d','علمني إذا','s',[['up','صعد إله أو أكثر'],['down','نزل إله أو أقل']]]];
 hero(`<div class="form">${field(fs[0])}${field(fs[1],g?.d)}</div><p class="lab" id="tl" role="status"></p>`);sheet(`<button class="btn main" id="gset">${t('احفظ')}</button><button class="btn" id="gdel">${t('مسح الهدف')}</button><p class="note">${t('حالياً العلامة تظهر لما تفتح صرفها. إشعارات الموبايل بعدها ما جاهزة.')}</p>`);
 const say=()=>{const g=S.get('goal',null),c=S.cur();$('tl').textContent=g?t('هدفك {p}. السعر هسه {s}',{p:f(g.p),s:c?f(c.sell):'…'}):t('ما عندك هدف محفوظ')};paint=say;
 $('gset').onclick=()=>{const v=read($('thero'),fs);if(!(v.p>=120000&&v.p<=250000)){$('tl').textContent=t('اكتب السعر لكل 100 دولار، مثل 170,000');return}S.put('goal',v);for(const fn of S.on)fn()};
 $('gdel').onclick=()=>{S.put('goal',null);for(const fn of S.on)fn()}},
map(){hero(`<svg id="imap" viewBox="-4 -4 368 373" role="group" aria-label="${t('خريطة الأسعار')}"></svg><p class="lab">${t('كل ما الأصفر أغمق، السعر أعلى. اضغط على المحافظة.')}</p>`);sheet('');
 paint=()=>{if(!S.cur())return;const by=Object.fromEntries(S.D.cities.map(c=>[c.key,c])),fr=S.D.cities.filter(c=>!S.old(c)).map(c=>c.sell),lo=Math.min(...fr),hi=Math.max(...fr),has=k=>by[k]&&!S.old(by[k]);
  // من كريمي فاتح إلى أصفر غامق
  const mix=q=>`rgb(${[255,248,214].map((a,i)=>Math.round(a+([240,170,0][i]-a)*q)).join()})`;
  $('imap').innerHTML=Object.entries(S.map).map(([k,[d]])=>`<path d="${d}" ${has(k)?`data-c="${k}" tabindex="0" role="button" aria-label="${esc(t(by[k].name))} ${f(by[k].sell)}" fill="${mix(hi>lo?(by[k].sell-lo)/(hi-lo):.5)}"`:'fill="#3A3622"'} stroke="#15130A" stroke-width="1"/>`).join('')+(S.map[S.city]?`<path d="${S.map[S.city][0]}" fill="none" stroke="#fff" stroke-width="3" pointer-events="none"/>`:'')
   +Object.entries(S.map).filter(([k])=>has(k)).map(([k,[,x,y]])=>`<text x="${x}" y="${y+4}" text-anchor="middle" font-size="${k==='baghdad'||k==='karbala'||k==='babil'?9:11}" font-weight="600" fill="#15130A" pointer-events="none">${(by[k].sell/1000).toFixed(1)}</text>`).join('');
  const c=S.cur();sheet(`<h2>${esc(t(c.name))}</h2>${rowsHTML([[t('100 دولار'),f(c.sell)],[t('آخر تحديث'),S.ago(c.t)],[t('الفرق عن بغداد'),f(c.sell-by.baghdad.sell)]])}<p class="note">${t('الأرقام على الخريطة بالألف دينار. المحافظات الغامقة ما عدنا إلها سعر من آخر 3 أيام.')}</p>${END()}`)};
 $('imap').onclick=e=>{const k=e.target.dataset?.c;if(k)S.pick(k)};$('imap').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset?.c){e.preventDefault();const k=e.target.dataset.c;S.pick(k);$('imap').querySelector(`[data-c="${k}"]`)?.focus()}}},
bulletin(){const s=shop(),fs=[['n','اسم المحل','t',s.n],['h','العنوان أو الرقم','t',s.h],['a','نبيع 100 دولار بـ','n',''],['b','نشتري 100 دولار بـ','n',''],['g','مثقال خليجي 21 بيع','n',''],['q','مثقال عراقي 21 بيع','n',''],['z','مثقال 21 شراء','n',''],['x','سطر إضافي','t','']];
 hero(`<p class="lab">${t('اكتب أسعارك، والفارغ ما يظهر بالصورة')}</p>`);sheet(`<div class="form lite">${fs.map(x=>field(x)).join('')}</div>${logoBtn()}<p class="note" id="berr" role="alert"></p><button class="btn main" id="mk">${t('سوي الصورة')}</button><p class="note">${t('الأسعار أسعارك انت. اسم المحل والشعار ينحفظون بجهازك بس.')}</p>`);logoOn();
 $('mk').onclick=()=>{const v=read($('tsheet'),fs);if(!v.n)return $('berr').textContent=t('اكتب اسم المحل');const rows=fs.slice(2,7).filter(x=>v[x[0]]>0).map(x=>[t(x[1]).replace(/ بـ$/,''),f(v[x[0]])]);if(!rows.length)return $('berr').textContent=t('اكتب سعر واحد على الأقل');$('berr').textContent='';S.put('shop',{...shop(),n:v.n,h:v.h});
  S.preview({title:v.n,sub:[S.date(Date.now()),v.h].filter(Boolean).join(' · '),rows,note:v.x,foot:t('نشرة أسعار اليوم'),logo:shop().logo})}},
receipt(){const s=shop(),fs=[['n','اسم المحل','t',s.n],['h','العنوان أو الرقم','t',s.h],['c','اسم الزبون','t',''],['i','القطعة','t',''],['w','الوزن (غرام)','n',''],kf,['p','سعر الغرام (دينار)','n',''],['m','الصياغة لكل غرام (دينار)','n',0],['z','رقم الوصل','t','']];
 hero(`<p class="lab" id="tl">${t('المجموع')}</p><p class="big" id="tb"></p>`);sheet(`<div class="form lite">${fs.map(x=>field(x)).join('')}</div>${logoBtn()}<p class="note" id="berr" role="alert"></p><button class="btn main" id="mk">${t('سوي الوصل')}</button><p class="note">${t('الوصل ينعمل بجهازك وما ينحفظ عدنا. مو بديل عن الوصل الرسمي.')}</p>`);logoOn();
 const go=()=>{const v=read($('tsheet'),fs);return{...v,m:v.m||0,total:v.w*(v.p+(v.m||0))}};paint=()=>{const v=go();$('tb').innerHTML=v.total>0?`${f(v.total)}<small> ${t('دينار')}</small>`:''};$('tsheet').oninput=()=>paint();
 $('mk').onclick=()=>{const v=go();if(!v.n||!(v.total>0))return $('berr').textContent=t('اكتب اسم المحل والوزن وسعر الغرام');$('berr').textContent='';S.put('shop',{...shop(),n:v.n,h:v.h});
  S.preview({title:v.n,sub:[v.z&&`#${v.z}`,S.date(Date.now()),v.h].filter(Boolean).join(' · '),rows:[...(v.c?[[t('الزبون'),v.c]]:[]),...(v.i?[[t('القطعة'),v.i]]:[]),[t('العيار'),v.k],[t('الوزن (غرام)'),f2(v.w)],[t('سعر الغرام'),f(v.p)],[t('الصياغة لكل غرام'),f(v.m)],[t('المجموع'),din(v.total)]],foot:t('وصل بيع'),logo:shop().logo})}},
screen(){const s=S.get('screen',{}),fs=[['n','اسم المحل','t',s.n||shop().n],['b','زيد على السوق للبيع (لكل 100 دولار)','n',s.b||0],['s','نقص من السوق للشراء (لكل 100 دولار)','n',s.s||0],['g','زيد على مثقال 21','n',s.g||0]];
 hero(`<p class="lab">${t('الأسعار تتحدث وحدها على التلفزيون')}</p>`);sheet(`<div class="form lite">${fs.map(x=>field(x)).join('')}</div><button class="btn main" id="sgo">${t('افتح الشاشة')}</button><button class="btn" id="scp">${t('انسخ الرابط للتلفزيون')}</button><p class="note">${t('افتح الرابط بمتصفح التلفزيون، أو اعرض شاشة موبايلك عليه. الأسعار تنحسب من سعر السوق في {c} ويا زيادتك، وانت مسؤول عنها.',{c:t(S.cur()?.name||'بغداد')})}</p>`);
 const url=()=>{const v=read($('tsheet'),fs);for(const k of 'bsg')v[k]=v[k]||0;S.put('screen',v);return `${location.origin}/screen/#${new URLSearchParams({...v,c:S.city})}`};
 $('sgo').onclick=()=>{location.href=url()};$('scp').onclick=e=>copy(url(),e.target)},
embed(){const code=()=>`<iframe src="https://sarrifha.com/embed/#${S.cur()?.key||'baghdad'}" title="سعر الدولار اليوم - صرفها" width="320" height="170" style="border:0" loading="lazy"></iframe>`;
 hero(`<p class="lab">${t('مجاني لأي موقع، ويتحدث وحده')}</p>`);sheet(`<iframe src="/embed/#${esc(S.city)}" title="${t('معاينة')}" width="320" height="170" style="border:0;max-width:100%"></iframe><pre dir="ltr" class="code" id="ec"></pre><button class="btn main" id="cp">${t('انسخ الكود')}</button><p class="note">${t('الصق الكود بموقعك. المدينة هي المختارة فوق.')}</p>`);$('ec').textContent=code();$('cp').onclick=e=>copy(code(),e.target)},
notes(){hero(`<p class="lab">${t('افحصها باللمس والضوء والتمييل')}</p>`);const L=(h,l)=>`<h2>${t(h)}</h2><ul class="tips">${l.map(x=>`<li>${t(x)}</li>`).join('')}</ul>`;
 sheet(L('100 دولار الجديدة (الزرقاء، من 2013)',['شريط أزرق منسوج بالورقة، مو مطبوع عليها. إذا ميلتها تتحرك بيه أجراس ورقم 100.','جرس داخل محبرة نحاسية، يتبدل لونه من نحاسي إلى أخضر لما تميلها.','صورة فرانكلن المائية بالمكان الفارغ على يمين الصورة. تشوفها عكس الضوء من الجهتين.','خيط أمان على يسار الصورة، ويلمع وردي تحت الضوء البنفسجي.'])
 +L('100 دولار القديمة (البيضاء)',['الحكومة الأمريكية تكول كل طبعاتها تبقى صالحة، وما تحتاج تبديل.','البنك المركزي العراقي طلب من السوق بـ2026 ما يفرق بين القديمة والجديدة. إذا صراف نقص سعرها، اسأل غيره.'])
 +L('50 ألف دينار عراقي',['راس حصان عربي ورقم 50000 كعلامة مائية تشوفها عكس الضوء.','رقم 50000 يظهر لما تميل الورقة.','أربع خطوط بنية بارزة يم الحافة اليسرى، تحس بيها بأصبعك.'])
 +`<p class="note">${t('لا تعتمد على علامة وحدة، ولا على القلم الكاشف وحده. إذا شكيت، لا تاخذها واطلب ورقة غيرها.')}</p>`)}};
const shop=()=>{const s=S.get('shop',{})||{};return{n:String(s.n||''),h:String(s.h||''),logo:/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s.logo)?s.logo:''}};
const logoBtn=()=>`<label class="btn" id="lgl">${t(shop().logo?'بدل الشعار':'ضيف شعار المحل (اختياري)')}<input type="file" id="lg" accept="image/*" hidden></label>`;
const logoOn=()=>{$('lg').onchange=e=>{const file=e.target.files[0];if(!file)return;const i=new Image;i.onload=()=>{const k=Math.min(1,300/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,i.width*k);c.height=Math.max(1,i.height*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(i.src);const ok=S.put('shop',{...shop(),logo:c.toDataURL('image/png')});$('lgl').firstChild.textContent=t(ok?'انحفظ الشعار':'ما انحفظ: المتصفح مانع الحفظ')};i.onerror=()=>{$('lgl').firstChild.textContent=t('الصورة ما انفتحت')};i.src=URL.createObjectURL(file)}};
S.tools=C;
$('tlist').innerHTML=GROUPS.map((g,i)=>`<h3>${t(g)}</h3>${Object.entries(C).filter(([,c])=>c.g===i).map(([k,c])=>`<a class="tool" href="#t-${k}"><b>${t(c.n)}</b><span>${t(c.d)}</span></a>`).join('')}`).join('');
// يفتح أداة من الرابط #t-اسمها. يرجع false إذا ما موجودة
let waiting=false;
S.open=h=>{const k=h.startsWith('t-')?h.slice(2):'';if(!Object.hasOwn(C,k)){id=null;paint=()=>{};return false}id=k;paint=()=>{};$('thero').oninput=$('tsheet').oninput=null;waiting=!S.D;const c=C[k];c.f?calc(c):X[c.x]();paint();return true};
// أول ما توصل الأسعار نعيد فتح الأداة، حتى القوائم مثل المدن تنملي
S.on.push(()=>{if(id&&waiting&&S.D)S.open('t-'+id);else if(id)paint()});
}
