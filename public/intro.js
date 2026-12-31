{
// أسئلة أول زيارة. الأجوبة تنحفظ بالجهاز فقط، وكل جواب يغيّر شي: المدينة، الاختصارات، صفحة البداية، الهدف
const {$,f,esc,t}=S,d=$('intro');
const WHO=[['p','شخص عادي','أتابع السعر لنفسي'],['x','عندي صيرفة','أبيع وأشتري عملة'],['j','صايغ','أبيع ذهب'],['m','تاجر','أشتري بضاعة بالدولار']];
const WANT=[['usd','سعر الدولار','ومقارنة صرافي ويا السوق'],['gold','الذهب والمثقال','والصياغة وسعر الصايغ'],['conv','التحويل بين العملات','بسرعة وبكل العملات'],['save','أحفظ مدخراتي','وأشوف ربحها اليوم'],['debt','ديون وأقساط','ويا تذكير بالتقويم'],['trip','السفر','حصة المسافر والتومان']];
const WHEN=[['day','كل يوم',''],['buy','وقت البيع والشراء',''],['trip','قبل السفر',''],['all','أتابع دائماً','']];
const TOOLS={x:['bulletin','screen','hawala'],j:['bulletin','receipt','gfair'],m:['trader','debts'],p:[],usd:['fair','goal'],gold:['gfair','gold'],conv:['all'],save:['wallet'],debt:['debts','remind'],trip:['travel','toman'],buy:['fair'],day:[],all:['goal']};
// أهم 6 أدوات حسب الأجوبة، وأول أداة من كل جواب قبل الثانية
S.picks=m=>{const g=[m.who,...(Array.isArray(m.want)?m.want:[]),m.when].map(k=>Object.hasOwn(TOOLS,k)?TOOLS[k]:[]),o=[];for(let i=0;i<3;i++)for(const x of g)if(x[i]&&!o.includes(x[i]))o.push(x[i]);return o.slice(0,6)};
// كم يسوي فرق صغير بالسعر على مبلغك خلال سنة
S.yearly=(a,gap)=>a/100*gap*12;
let me={},step=0,gap=500,timer=0;
const list=(k,o,many)=>`<div class="opts" role="${many?'group':'radiogroup'}">${o.map(([v,a,b])=>{const on=many?me[k]?.includes(v):me[k]===v;return `<button class="opt" role="${many?'checkbox':'radio'}" aria-checked="${!!on}" data-k="${k}" data-v="${v}"><span><b>${t(a)}</b>${b?`<small>${t(b)}</small>`:''}</span><i aria-hidden="true"></i></button>`}).join('')}</div>`;
const H=(a,b)=>`<h2 tabindex="-1">${a}</h2>${b?`<p class="lab">${b}</p>`:''}`,next=()=>t('كمل');
const amount=()=>me.amt>=5000?'5,000+':f(me.amt);
const goal0=()=>Math.round((S.cur()?.sell||168000)/250)*250;
const PAGES=[
{h:()=>{const c=S.cur();return `${H(t('هلا بيك بصرفها'),c?t('100 دولار في {c}',{c:t(c.name)}):t('جاري تحميل الأسعار'))}${c?`<p class="big">${f(c.sell)}<small> ${t('دينار')}</small></p>`:''}<p>${t('كم سؤال سريع حتى نرتب الموقع على شغلك. كل سؤال تكدر تعبره.')}</p>`},b:'يلا نبدي'},
{h:()=>H(t('انت منو؟'),t('حتى نطلعلك الأدوات اللي تفيدك أول'))+list('who',WHO)},
{h:()=>H(t('شنو يهمك؟'),t('اختار كل اللي تحتاجه'))+list('want',WANT,1)},
{h:()=>H(t('وين مدينتك؟'),t('سعرها يظهرلك أول ما تفتح'))+`<div class="opts two" role="radiogroup">${(S.D?.cities||[]).map(c=>`<button class="opt" role="radio" aria-checked="${me.city===c.key}" data-k="city" data-v="${esc(c.key)}"><span><b>${esc(t(c.name))}</b><small>${f(c.sell)}</small></span><i aria-hidden="true"></i></button>`).join('')}</div>`},
{h:()=>H(t('شوكت تحتاج السعر؟'))+list('when',WHEN)},
{h:()=>H(t('كم دولار تتعامل بالشهر؟'),t('تقريباً يكفي. الرقم يبقى بموبايلك.'))+`<p class="big mid"><bdi dir="ltr" id="iamt">$${amount()}</bdi></p><input type="range" id="irange" min="0" max="5000" step="100" value="${me.amt}" aria-label="${t('كم دولار تتعامل بالشهر؟')}">`},
{skip:()=>!me.amt,h:()=>H(t('الفرق الصغير يكبر'),t('إذا الصراف أخذ منك زيادة لكل 100 دولار:'))+`<div class="seg" id="igap">${[250,500,1000].map(n=>`<button data-gap="${n}" aria-pressed="${n===gap}">${f(n)}</button>`).join('')}</div><p class="big mid" id="iyear"></p><p class="lab mid" id="iyl"></p><p>${t('لهذا سوينا «سعر صرافك زين؟»: تقارن قبل ما تدفع.')}</p>`,after:year},
{h:()=>H(t('تنتظر سعر معين؟'),t('نحطلك علامة بالصفحة الأولى لما يوصل'))+`<div class="step"><button data-add="-250" aria-label="${t('نقص 250')}">−</button><p class="big mid" id="ig">${f(me.goal||goal0())}</p><button data-add="250" aria-label="${t('زيد 250')}">+</button></div><p class="lab mid" id="igl"></p>`,after:target,b:'احفظ الهدف',no:'ما أحتاج هدف'},
{h:()=>H(t('هاي أدواتك'),t('تلكاها بالصفحة الأولى، والباقي بتبويب الأدوات'))+`<ul class="mine">${(S.picks(me).length?S.picks(me):['fair','gold','all']).map(k=>`<li><b>${t(S.tools[k].n)}</b><small>${t(S.tools[k].d)}</small></li>`).join('')}</ul>${me.when==='day'||me.when==='all'?`<p class="lab">${t('نصيحة: ضيف صرفها للشاشة الرئيسية من زر المشاركة بالمتصفح، ويفتح مثل التطبيق.')}</p>`:''}`},
{h:()=>H(t('كلشي جاهز'),t('خلي إيدك على الشعار لحد ما يمتلي'))+`<button id="hold" aria-label="${t('ابدي')}"><svg viewBox="10 10 80 78" aria-hidden="true"><defs><clipPath id="hc"><rect id="hr" x="10" y="88" width="80" height="78"/></clipPath></defs><path class="dimm" d="${MARK()}"/><path clip-path="url(#hc)" d="${MARK()}"/></svg></button>`,b:'ابدي'}];
function MARK(){return document.querySelector('header h1 path').getAttribute('d')}
function year(){$('iyear').innerHTML=`${f(S.yearly(me.amt,gap))}<small> ${t('دينار')}</small>`;$('iyl').textContent=t('بالسنة، على {a} دولار بالشهر',{a:amount()})}
function target(){const p=me.goal||goal0(),s=S.cur()?.sell;$('ig').textContent=f(p);$('igl').textContent=!s||p===s?t('نفس سعر السوق'):p>s?t('علمني إذا صعد إله'):t('علمني إذا نزل إله')}
const shown=i=>!PAGES[i].skip?.();
function show(dir=1){clearInterval(timer);while(PAGES[step]&&!shown(step))step+=dir;const p=PAGES[step],n=PAGES.length;
 $('ibar').style.width=`${(step+1)/n*100}%`;$('istep').setAttribute('aria-valuenow',step+1);$('iback').style.visibility=step?'visible':'hidden';
 $('ibody').innerHTML=p.h();$('inext').textContent=p.b?t(p.b):next();$('ino').hidden=!p.no;if(p.no)$('ino').textContent=t(p.no);p.after?.();$('ibody').querySelector('h2')?.focus({preventScroll:true});$('ibody').scrollTop=0}
const close=()=>{clearInterval(timer);S.put('me',me);if(d.open)d.close();for(const fn of S.on)fn();S.mine()};
function done(){if(me.city)S.pick(me.city);me.done=1;close();if(me.who==='j')location.hash='gold'}
const forward=()=>{if(step===PAGES.length-1)return done();step++;show()};
$('inext').onclick=()=>{if(PAGES[step].no){const p=me.goal||goal0(),c=S.cur();if(c&&p!==c.sell)S.put('goal',{p,d:p>c.sell?'up':'down'})}forward()};
$('ino').onclick=forward;$('iback').onclick=()=>{step--;show(-1)};$('iskip').onclick=()=>{me.done=1;close()};
d.addEventListener('cancel',e=>{e.preventDefault();$('iskip').click()});
$('ibody').onclick=e=>{const b=e.target.closest('button');if(!b)return;const {k,v,gap:g,add}=b.dataset;
 if(k){if(k==='want'){const w=me.want||[];me.want=w.includes(v)?w.filter(x=>x!==v):[...w,v]}else me[k]=v;
  // المدينة المختارة هي أساس كل الأرقام بعدها
  if(k==='city')S.pick(v);
  for(const o of $('ibody').querySelectorAll('.opt'))o.setAttribute('aria-checked',k==='want'?me.want.includes(o.dataset.v):o.dataset.v===v)}
 if(g){gap=+g;for(const o of $('igap').children)o.setAttribute('aria-pressed',o===b);year()}
 if(add){me.goal=Math.min(25e4,Math.max(12e4,(me.goal||goal0())+ +add));target()}};
$('ibody').oninput=e=>{if(e.target.id==='irange'){me.amt=+e.target.value;$('iamt').textContent='$'+amount()}};
// الضغط المستمر يملي الشعار. لوحة المفاتيح وزر «ابدي» يكملون بلا ضغط مستمر
const press=e=>{if(!e.target.closest?.('#hold'))return;e.preventDefault();clearInterval(timer);const t0=Date.now();timer=setInterval(()=>{const q=Math.min(1,(Date.now()-t0)/1100);$('hr')?.setAttribute('y',88-78*q);if(q===1){clearInterval(timer);navigator.vibrate?.(30);done()}},30)},lift=()=>{if(PAGES[step]?.b==='ابدي'){clearInterval(timer);$('hr')?.setAttribute('y',88)}};
$('ibody').addEventListener('pointerdown',press);for(const x of['pointerup','pointercancel','pointerleave'])$('ibody').addEventListener(x,lift);
$('ibody').addEventListener('contextmenu',e=>{if(e.target.closest('#hold'))e.preventDefault()});
$('ibody').addEventListener('keydown',e=>{if(e.target.id==='hold'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();done()}});
S.intro=()=>{const o=S.get('me',null)||{};me={who:o.who,want:Array.isArray(o.want)?o.want:[],when:o.when,city:o.city,amt:typeof o.amt==='number'?o.amt:500};step=0;if(!d.open)d.showModal();show()};
// اختصارات الصفحة الأولى
S.mine=()=>{const m=S.get('me',null)||{},p=S.picks(m);$('mine').hidden=!p.length;$('mlist').innerHTML=p.map(k=>`<a href="#t-${k}">${t(S.tools[k].n)}</a>`).join('')};
$('again').onclick=$('medit').onclick=S.intro;S.mine();
// أول زيارة للصفحة الرئيسية فقط. إذا المتصفح يمنع الحفظ ما نسأل، حتى ما تتكرر الأسئلة كل مرة
let first=!location.hash&&!S.get('me',null)&&S.put('probe',1);try{localStorage.removeItem('probe')}catch{}
S.on.push(()=>{if(first&&(S.D||S.failed)){first=false;S.intro()}});
if(!location.hash&&S.get('me',null)?.who==='j')location.hash='gold';
}
