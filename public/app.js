{
const $=i=>document.getElementById(i),f=n=>Math.round(n).toLocaleString('en-US'),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const names={EUR:'يورو',GBP:'باوند بريطاني',TRY:'ليرة تركية',SAR:'ريال سعودي',AED:'درهم إماراتي',JOD:'دينار أردني',KWD:'دينار كويتي'};
let D=null,spot=null,city='baghdad',days=30,failed=false,more=false;try{city=localStorage.city||city}catch{}
// نكتب بالصفحة فقط إذا تغيّر المحتوى، حتى التحديث ما يقطع على المستخدم
const last={},put=(id,h)=>{if(last[id]!==h){last[id]=h;$(id).innerHTML=h}};
const ar=(n,a,b,c)=>n===1?a:n===2?b:`${n} ${n<=10?c:a}`;
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'الآن':m<60?`قبل ${ar(m,'دقيقة','دقيقتين','دقائق')}`:m<1440?`قبل ${ar(Math.floor(m/60),'ساعة','ساعتين','ساعات')}`:`قبل ${ar(Math.floor(m/1440),'يوم','يومين','أيام')}`};
const dir=x=>x>0?'up':x<0?'down':'',arrow=x=>x>0?'▲':'▼';
const mithqal=(oz,k,usd)=>oz/31.1035*5*k/24*usd/100;
// سعر الأونصة الحي من المصدر مباشرة، بنفس شروط السيرفر. إذا كان غير منطقي نبقى على السعر الموجود
const bday=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Asia/Baghdad'});
const liveGold=(g,j,now)=>{const p=j?.price,t=Date.parse(j?.updatedAt);
 if(!g||typeof p!=='number'||!(p>=500&&p<=20000)||!(t>g.t&&t<=now+6e5)||(t-g.t<2592e5&&Math.abs(p-g.ounce)/g.ounce>.1))return g;
 const base=bday(t)>bday(g.t)?g.ounce:g.change==null?null:g.ounce-g.change;
 return{t,ounce:p,change:base==null?null:+(p-base).toFixed(2)}};
const cur=()=>D?.cities.find(c=>c.key===city)||D?.cities[0];
function chart(){const s=$('chart'),c=cur(),w=s.clientWidth,h=s.clientHeight;if(!c||!w)return;
 const from=Date.now()-days*864e5,p=c.history.filter(x=>x[0]>=from);
 if(p.length<2){s.innerHTML=`<text x="${w/2}" y="${h/2}" fill="#BDB48F" font-size="15" text-anchor="middle">لا توجد أسعار كافية لهذه الفترة</text>`;put('under','');return}
 const v=p.map(x=>x[1]),lo=Math.min(...v),hi=Math.max(...v),r=Math.max(hi-lo,500),lb=(lo+hi-r)/2,a=p[0][0],z=p.at(-1)[0]-a||1;
 const X=t=>(t-a)/z*(w-9),Y=n=>9+(1-(n-lb)/r)*(h-26);
 const d=p.map((x,i)=>`${i?'L':'M'}${X(x[0]).toFixed(1)} ${Y(x[1]).toFixed(1)}`).join(''),e=p.at(-1);
 const dt=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'numeric',timeZone:'Asia/Baghdad'});
 s.innerHTML=`<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#FFD21F" stop-opacity=".32"/><stop offset="1" stop-color="#FFD21F" stop-opacity="0"/></linearGradient></defs><path d="${d}V${h}H0Z" fill="url(#g)"/><path d="${d}" fill="none" stroke="#FFD21F" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/><path d="M${X(e[0])} ${Y(e[1])-8}l8 8-8 8-8-8z" fill="#FFD21F" stroke="#15130A" stroke-width="2"/>`;
 put('under',`<span>من ${dt(a)} إلى ${dt(e[0])}</span><span>أدنى <b>${f(lo)}</b></span><span>أعلى <b>${f(hi)}</b></span>`)}
function conv(){const c=cur();if(!c)return;const k=$('cur').value,o=$('cur').selectedOptions[0]?.text||'';
 const n=parseFloat($('amt').value.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[,،٬]/g,''));
 if(!(n>=0)){$('olab').textContent='اكتب مبلغ صحيح';put('out','');return}
 const u=c.sell/100,q=n.toLocaleString('en-US',{maximumFractionDigits:2});
 $('olab').textContent=`${q} ${k==='IQD'?'دينار':o.replace(' إلى دينار','')} حسب سعر ${c.name}`;
 put('out',k==='IQD'?`${(n/u).toLocaleString('en-US',{maximumFractionDigits:2})}<small> دولار</small>`:`${f(k==='USD'?n*u:n/D.world.rates[k]*u)}<small> دينار</small>`)}
function draw(){const c=cur();if(!c){$('lab').textContent=failed?'تعذر تحميل الأسعار، نحاول مرة ثانية':'لا توجد أسعار بعد';return}
 const old=x=>Date.now()-x.t>864e5,name=esc(c.name);
 $('lab').textContent=`100 دولار في ${c.name}`;put('price',`${f(c.sell)}<small> دينار</small>`);
 $('chg').textContent=c.change==null?'':c.change===0?'بدون تغيير':`${arrow(c.change)} ${c.change>0?'ارتفع':'انخفض'} ${f(Math.abs(c.change))}`;
 $('when').textContent=(failed?'لا يوجد اتصال، ':old(c)?'السعر قديم، ':'')+`آخر تحديث ${ago(c.t)}`+(c.buy&&c.buy!==c.sell?`، الشراء ${f(c.buy)}`:'');
 put('city',D.cities.map(x=>`<option value="${esc(x.key)}">${esc(x.name)}</option>`).join(''));$('city').value=c.key;
 const row=(x,o)=>`<button class="row" data-c="${esc(x.key)}" aria-pressed="${x===c}"><span>${esc(x.name)}</span><b>${f(x.sell)}</b>${o?`<small>${ago(x.t)}</small>`:`<small class="${dir(x.change)}">${x.change?`${arrow(x.change)} ${f(Math.abs(x.change))}`:'ثابت'}</small>`}</button>`;
 // أول ثلاث مدن دائماً ظاهرة، والباقي خلف زر عرض المزيد
 const top=['baghdad','erbil','basra'].map(k=>D.cities.find(x=>x.key===k)).filter(Boolean),rest=D.cities.filter(x=>!top.includes(x));
 const now=rest.filter(x=>!old(x)),was=rest.filter(old).sort((a,b)=>b.t-a.t);
 put('cities',top.map(x=>row(x,old(x))).join('')+(!more?`<div class="peek" inert aria-hidden="true">${[...now,...was].slice(0,2).map(x=>row(x,old(x))).join('')}</div>`:now.map(x=>row(x)).join('')+(was.length?`<h3>آخر سعر منشور قبل أكثر من يوم</h3>${was.map(x=>row(x,1)).join('')}`:'')));
 $('more').hidden=!rest.length;$('more').setAttribute('aria-expanded',more);$('more').textContent=more?'عرض أقل':`عرض المزيد (${rest.length})`;
 $('gcity').textContent=$('wcity').textContent=c.name;gold();
 const W=Object.entries(D.world?.rates||{}).filter(([k,v])=>names[k]&&v>0),k=$('cur').value||'USD';
 put('cur',[['USD','دولار إلى دينار'],['IQD','دينار إلى دولار'],...W.map(([k])=>[k,`${names[k]} إلى دينار`])].map(([k,n])=>`<option value="${k}">${n}</option>`).join(''));
 $('cur').value=k;if(!$('cur').value)$('cur').value='USD';
 put('spans',[[1,'يوم'],[7,'أسبوع'],[30,'شهر']].map(([n,t])=>`<button data-d="${n}" aria-pressed="${n===days}">${t}</button>`).join(''));
 conv();rates();chart()}
function rates(){const c=cur(),s=$('cur').value;if(!c)return;const W=Object.entries(D.world?.rates||{}).filter(([k,v])=>names[k]&&v>0);
 put('world',[['USD',1],...W].map(([k,v])=>`<button class="row two" data-k="${k}" aria-pressed="${k===s}"><span>${names[k]||'دولار'}</span><b>${f(c.sell/v)}</b></button>`).join(''))}
function gold(){const c=cur(),g=liveGold(D?.gold,spot,Date.now());if(!c)return;if(!g){put('oz','<small>السعر غير متوفر حالياً</small>');put('karats','');return}
 const x=g.change,m={minimumFractionDigits:2,maximumFractionDigits:2};
 put('oz',`<bdi dir="ltr">$${g.ounce.toLocaleString('en-US',m)}</bdi>`);
 $('gchg').textContent=x==null?'':x===0?'بدون تغيير':`${arrow(x)} ${x>0?'ارتفعت':'انخفضت'} ${Math.abs(x).toLocaleString('en-US',{maximumFractionDigits:1})}$`;
 put('gwhen',Date.now()-g.t<18e4?'<i class="live"></i>سعر مباشر':`آخر تحديث ${ago(g.t)}`);
 put('karats',[24,22,21,18].map(k=>`<div class="row two"><span>عيار ${k}</span><b>${f(mithqal(g.ounce,k,c.sell))}</b></div>`).join(''))}
async function tick(){if(document.hidden)return;try{const r=await fetch('https://api.gold-api.com/price/XAU',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(1e4)});if(r.ok)spot=await r.json()}catch{}gold()}
async function load(){try{const r=await fetch('/api/rates');if(!r.ok)throw 0;D=await r.json();failed=false}catch{failed=true}draw()}
const pick=k=>{city=k;try{localStorage.city=k}catch{}draw()};
function view(){const h=location.hash.slice(1),v=['dollar','gold','convert'].includes(h)?h:'dollar';
 for(const a of document.querySelectorAll('nav a')){const on=a.dataset.v===v;$('v-'+a.dataset.v).hidden=!on;if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}scrollTo(0,0);chart()}
$('city').onchange=e=>pick(e.target.value);
$('cities').onclick=e=>{const b=e.target.closest('[data-c]');if(b){pick(b.dataset.c);scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}};
$('more').onclick=()=>{more=!more;draw();if(!more)$('ctitle').scrollIntoView({block:'center'})};
$('spans').onclick=e=>{const b=e.target.closest('[data-d]');if(b){days=+b.dataset.d;draw()}};
$('world').onclick=e=>{const b=e.target.closest('[data-k]');if(b){$('cur').value=b.dataset.k;conv();rates();scrollTo({top:0})}};
$('amt').oninput=conv;$('amt').onfocus=e=>e.target.select();$('cur').onchange=()=>{conv();rates()};
const ro=new ResizeObserver(chart);ro.observe($('chart'));addEventListener('hashchange',view);view();
load();setInterval(load,30000);tick();setInterval(tick,30000);document.addEventListener('visibilitychange',tick);
}
