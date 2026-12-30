{
const $=i=>document.getElementById(i),f=n=>Math.round(n).toLocaleString('en-US'),esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const names={EUR:'يورو',GBP:'باوند بريطاني',TRY:'ليرة تركية',SAR:'ريال سعودي',AED:'درهم إماراتي',JOD:'دينار أردني',KWD:'دينار كويتي'};
let D=null,spot=null,city='baghdad',days=7,failed=false;try{city=localStorage.city||city}catch{}
const ar=(n,a,b,c)=>n===1?a:n===2?b:`${n} ${n<=10?c:a}`;
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'الآن':m<60?`قبل ${ar(m,'دقيقة','دقيقتين','دقائق')}`:m<1440?`قبل ${ar(Math.floor(m/60),'ساعة','ساعتين','ساعات')}`:`قبل ${ar(Math.floor(m/1440),'يوم','يومين','أيام')}`};
const chg=c=>c==null?'':c===0?'بدون تغيير':c>0?`▲ ارتفع ${f(c)}`:`▼ انخفض ${f(-c)}`;
const mithqal=(oz,k,usd)=>oz/31.1035*5*k/24*usd/100;
// سعر الأونصة الحي من المصدر مباشرة، بنفس شروط السيرفر. إذا كان غير منطقي نبقى على السعر الموجود
const bday=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Asia/Baghdad'});
const liveGold=(g,j,now)=>{const p=j?.price,t=Date.parse(j?.updatedAt);
 if(!g||typeof p!=='number'||!(p>=500&&p<=20000)||!(t>g.t&&t<=now+6e5)||(t-g.t<2592e5&&Math.abs(p-g.ounce)/g.ounce>.1))return g;
 const base=bday(t)>bday(g.t)?g.ounce:g.change==null?null:g.ounce-g.change;
 return{t,ounce:p,change:base==null?null:+(p-base).toFixed(2)}};
const cur=()=>D?.cities.find(c=>c.key===city)||D?.cities[0];
function chart(){const s=$('chart'),c=cur(),w=s.clientWidth,h=170;s.innerHTML='';if(!c||!w)return;
 const from=Date.now()-days*864e5,p=c.history.filter(x=>x[0]>=from);if(p.length<2){s.innerHTML=`<text x="${w/2}" y="85" fill="#FFF8DC" font-size="14" text-anchor="middle">لا توجد أسعار كافية لهذه الفترة</text>`;return}
 const v=p.map(x=>x[1]),lo=Math.min(...v),hi=Math.max(...v),r=Math.max(hi-lo,1000),lb=(lo+hi-r)/2,a=p[0][0],z=p.at(-1)[0]-a||1;
 const X=t=>8+(t-a)/z*(w-16),Y=n=>28+(1-(n-lb)/r)*(h-60);
 const d=p.map((x,i)=>`${i?'L':'M'}${X(x[0]).toFixed(1)} ${Y(x[1]).toFixed(1)}`).join('');
 const dt=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'numeric',timeZone:'Asia/Baghdad'});
 s.innerHTML=`<path d="${d}V${h-24}H8Z" fill="#FFD21F24"/><path d="${d}" fill="none" stroke="#FFD21F" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(p.at(-1)[0])}" cy="${Y(p.at(-1)[1])}" r="5" fill="#FFD21F"/><g fill="#FFF8DC" font-size="13" direction="ltr"><text x="8" y="16">${f(lo)} – ${f(hi)}</text><text x="8" y="${h-6}">${dt(a)}</text><text x="${w-8}" y="${h-6}" text-anchor="end">${dt(p.at(-1)[0])}</text></g>`}
function conv(){const c=cur(),k=$('cur').value,n=parseFloat($('amt').value.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[,،٬]/g,''));if(!c)return;
 if(!(n>=0)){$('out').textContent='اكتب مبلغ صحيح';return}const u=c.sell/100;
 $('out').textContent=k==='IQD'?`${(n/u).toLocaleString('en-US',{maximumFractionDigits:2})} دولار`:`${f(k==='USD'?n*u:n/D.world.rates[k]*u)} دينار`}
function draw(){const c=cur();$('fresh').textContent=failed?'لا يوجد اتصال':'';if(!c){$('lab').textContent=failed?'تعذر تحميل الأسعار، نحاول مرة ثانية':'لا توجد أسعار بعد';return}
 $('lab').textContent=`100 دولار في ${c.name}`;$('price').innerHTML=`${f(c.sell)} <small>دينار</small>`;$('chg').textContent=chg(c.change);$('when').textContent=`${Date.now()-c.t>864e5?'السعر قديم، ':''}آخر تحديث ${ago(c.t)}`+(c.buy&&c.buy!==c.sell?`، الشراء ${f(c.buy)}`:'');
 $('cities').innerHTML=D.cities.map(x=>`<button class="row" data-c="${esc(x.key)}" aria-pressed="${x===c}"><span>${esc(x.name)}</span><b>${f(x.sell)}</b><small>${ago(x.t)}</small><small class="${x.change>0?'up':x.change<0?'down':''}">${chg(x.change)}</small></button>`).join('');
 const W=Object.entries(D.world?.rates||{}).filter(([k,v])=>names[k]&&v>0);$('wsec').hidden=!W.length;
 $('world').innerHTML=W.map(([k,v])=>`<div class="row"><span>${names[k]}</span><b>${f(c.sell/v)}</b></div>`).join('');
 gold();
 const o=$('cur').value||'USD',opt=[['USD','دولار إلى دينار'],['IQD','دينار إلى دولار'],...W.map(([k])=>[k,`${names[k]} إلى دينار`])];$('cur').innerHTML=opt.map(([k,n])=>`<option value="${k}">${n}</option>`).join('');$('cur').value=opt.some(x=>x[0]===o)?o:'USD';
 $('spans').innerHTML=[[1,'يوم'],[7,'أسبوع'],[30,'شهر']].map(([n,t])=>`<button data-d="${n}" aria-pressed="${n===days}">${t}</button>`).join('');conv();chart()}
function gold(){const c=cur(),g=liveGold(D?.gold,spot,Date.now());if(!c)return;$('gsec').hidden=!g;if(!g)return;const x=g.change,n=Math.abs(x).toLocaleString('en-US',{maximumFractionDigits:1});
 $('oz').innerHTML=`<div class="row"><span>الأونصة</span><b><bdi dir="ltr">$${g.ounce.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</bdi></b><small>${Date.now()-g.t<18e4?'<i class="live"></i>مباشر':`آخر تحديث ${ago(g.t)}`}</small><small class="${x>0?'up':x<0?'down':''}">${x==null?'':x===0?'بدون تغيير':`${x>0?'▲ ارتفعت':'▼ انخفضت'} ${n} دولار`}</small></div>`;
 $('gcity').textContent=c.name;$('gold').innerHTML=[24,22,21,18].map(k=>`<div class="row"><span>عيار ${k}</span><b>${f(mithqal(g.ounce,k,c.sell))}</b></div>`).join('')}
async function tick(){if(document.hidden)return;try{const r=await fetch('https://api.gold-api.com/price/XAU',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(1e4)});if(r.ok)spot=await r.json()}catch{}gold()}
async function load(){try{const r=await fetch('/api/rates');if(!r.ok)throw 0;D=await r.json();failed=false}catch{failed=true}draw()}
$('cities').onclick=e=>{const b=e.target.closest('[data-c]');if(b){city=b.dataset.c;try{localStorage.city=city}catch{}draw();scrollTo({top:0})}};
$('spans').onclick=e=>{const b=e.target.closest('[data-d]');if(b){days=+b.dataset.d;draw()}};
$('amt').oninput=conv;$('cur').onchange=conv;const ro=new ResizeObserver(chart);ro.observe($('chart'));load();setInterval(load,30000);tick();setInterval(tick,30000);document.addEventListener('visibilitychange',tick);
}
