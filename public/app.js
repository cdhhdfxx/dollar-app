{
const {$,f,esc,t}=S;
let days=30,gdays=30,more=false;
// نكتب بالصفحة فقط إذا تغيّر المحتوى، حتى التحديث ما يقطع على المستخدم
const last={},put=(id,h)=>{if(last[id]!==h){last[id]=h;$(id).innerHTML=h}};
const dir=x=>x>0?'up':x<0?'down':'',arrow=x=>x>0?'▲':'▼';
// رسم بياني لنقاط [وقت، سعر]. كل نقطة بمكان وقتها
function chart(id,under,hist,n,min){const s=$(id),w=s.clientWidth,h=s.clientHeight;if(!w)return;
 const from=Date.now()-n*864e5,p=hist.filter(x=>x[0]>=from);
 if(p.length<2){s.innerHTML=`<text x="${w/2}" y="${h/2}" fill="#BDB48F" font-size="15" text-anchor="middle">${t('لا توجد أسعار كافية لهذه الفترة')}</text>`;put(under,'');return}
 const v=p.map(x=>x[1]),lo=Math.min(...v),hi=Math.max(...v),r=Math.max(hi-lo,min),lb=(lo+hi-r)/2,a=p[0][0],z=p.at(-1)[0]-a||1;
 const X=t=>(t-a)/z*(w-9),Y=n=>9+(1-(n-lb)/r)*(h-26);
 const d=p.map((x,i)=>`${i?'L':'M'}${X(x[0]).toFixed(1)} ${Y(x[1]).toFixed(1)}`).join(''),e=p.at(-1);
 const dt=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'numeric',timeZone:'Asia/Baghdad'});
 s.innerHTML=`<defs><linearGradient id="${id}g" x2="0" y2="1"><stop stop-color="#FFD21F" stop-opacity=".32"/><stop offset="1" stop-color="#FFD21F" stop-opacity="0"/></linearGradient></defs><path d="${d}V${h}H0Z" fill="url(#${id}g)"/><path d="${d}" fill="none" stroke="#FFD21F" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M${X(e[0])} ${Y(e[1])-8}l8 8-8 8-8-8z" fill="#FFD21F" stroke="#15130A" stroke-width="2"/>`;
 put(under,`<span>${t('من {a} إلى {b}',{a:dt(a),b:dt(e[0])})}</span><span>${t('أدنى')} <b>${f(lo)}</b></span><span>${t('أعلى')} <b>${f(hi)}</b></span>`)}
const spans=(id,n)=>put(id,[[1,'يوم'],[7,'أسبوع'],[30,'شهر']].map(([d,x])=>`<button data-d="${d}" aria-pressed="${d===n}">${t(x)}</button>`).join(''));
function charts(){const c=S.cur();if(!c)return;chart('chart','under',c.history,days,500);
 // مثقال 21 لكل يوم: أونصة ذاك اليوم بسعر دولار ذاك اليوم
 chart('gchart','gunder',(S.D.gold?.days||[]).map(([d,oz])=>{const r=S.at(c,S.bday(d));return r&&[d,S.mithqal(oz,21,r[1])]}).filter(Boolean),gdays,5000)}
function conv(){const c=S.cur();if(!c)return;const k=$('cur').value,o=$('cur').selectedOptions[0]?.text||'',n=S.num($('amt').value);
 if(!(n>=0)){$('olab').textContent=t('اكتب مبلغ صحيح');put('out','');return}
 $('olab').textContent=`${S.f2(n)} ${k==='IQD'?t('دينار'):t(S.names[k])} ${t('حسب سعر {c}',{c:t(c.name)})}`;
 put('out',k==='IQD'?`${S.f2(n/c.sell*100)}<small> ${t('دولار')}</small>`:`${f(S.iqd(n,k))}<small> ${t('دينار')}</small>`)}
function draw(){const c=S.cur(),D=S.D;if(!c){$('lab').textContent=t(S.failed?'تعذر تحميل الأسعار، نحاول مرة ثانية':'لا توجد أسعار بعد');return}
 const old=S.old,calm=Date.now()-c.t>864e5,seen=D.checked&&!S.failed?` · ${t('آخر فحص')} ${S.ago(D.checked)}`:'';
 $('lab').textContent=t('100 دولار في {c}',{c:t(c.name)});put('price',`${f(c.sell)}<small> ${t('دينار')}</small>`);
 $('chg').textContent=c.change==null||calm?'':c.change===0?t('بدون تغيير'):`${arrow(c.change)} ${t(c.change>0?'ارتفع':'انخفض')} ${f(Math.abs(c.change))}`;
 $('when').textContent=(S.failed?t('لا يوجد اتصال')+' · ':'')+(old(c)?`${t('السعر قديم')} · ${S.ago(c.t)}`:calm?t('السعر مستقر')+(seen||` · ${S.ago(c.t)}`):`${t('آخر تحديث')} ${S.ago(c.t)}`)+(c.buy&&c.buy!==c.sell?` · ${t('الشراء')} ${f(c.buy)}`:'');
 const o=D.official?.v,gap=c.sell/100-o;
 put('official',o?`<span>${t('السعر الرسمي')} <b>${f(o*100)}</b></span><span>${t('الفرق')} <b>${f(Math.abs(gap)*100)}</b> <bdi dir="ltr">(${(gap/o*100).toFixed(1)}%)</bdi></span>`:'');
 put('city',D.cities.map(x=>`<option value="${esc(x.key)}">${esc(t(x.name))}</option>`).join(''));$('city').value=c.key;
 const row=(x,o)=>`<button class="row" data-c="${esc(x.key)}" aria-pressed="${x===c}"><span>${esc(t(x.name))}</span><b>${f(x.sell)}</b>${o?`<small>${S.ago(x.t)}</small>`:`<small class="${dir(x.change)}">${x.change?`${arrow(x.change)} ${f(Math.abs(x.change))}`:t('ثابت')}</small>`}</button>`;
 // أول ثلاث مدن دائماً ظاهرة، والباقي خلف زر عرض المزيد
 const top=['baghdad','erbil','basra'].map(k=>D.cities.find(x=>x.key===k)).filter(Boolean),rest=D.cities.filter(x=>!top.includes(x));
 const now=rest.filter(x=>!old(x)),was=rest.filter(old).sort((a,b)=>b.t-a.t);
 put('cities',top.map(x=>row(x,old(x))).join('')+(!more?`<div class="peek" inert aria-hidden="true">${[...now,...was].slice(0,2).map(x=>row(x,old(x))).join('')}</div>`:now.map(x=>row(x)).join('')+(was.length?`<h3>${t('آخر سعر منشور قبل أكثر من 3 أيام')}</h3>${was.map(x=>row(x,1)).join('')}`:'')));
 $('more').hidden=!rest.length;$('more').setAttribute('aria-expanded',more);$('more').textContent=more?t('عرض أقل'):t('عرض المزيد ({n})',{n:rest.length});
 // أرخص مدينة: من المدن المحدثة خلال 3 أيام فقط
 const fresh=D.cities.filter(x=>!old(x)).sort((a,b)=>a.sell-b.sell),lo=fresh[0],hi=fresh.at(-1);
 put('cheap',lo&&lo.sell<hi.sell?t('الأرخص اليوم: {a}، أقل من {b} بـ {n} دينار',{a:`<b>${esc(t(lo.name))}</b>`,b:esc(t(hi.name)),n:f(hi.sell-lo.sell)}):'');
 put('note',D.note&&Date.now()-D.note.t<2*864e5&&S.lang==='ar'?`<b>ليش تحرك السعر؟</b> ${esc(D.note.v)}`:'');$('note').hidden=!last.note;
 const goal=S.get('goal',null),hit=goal&&(goal.d==='up'?c.sell>=goal.p:c.sell<=goal.p);
 put('goal',hit?`${t('وصل السعر اللي تنتظره')}: <b>${f(goal.p)}</b> <a href="#t-goal">${t('تعديل')}</a>`:'');$('goal').hidden=!hit;
 $('gcity').textContent=$('wcity').textContent=t(c.name);gold();
 const W=S.world(),k=$('cur').value||'USD';
 put('cur',[['USD','دولار'],['IQD',''],...W.filter(k=>k!=='USD').map(k=>[k,S.names[k]])].map(([k,n])=>`<option value="${k}">${k==='IQD'?t('دينار إلى دولار'):t('{c} إلى دينار',{c:t(n)})}</option>`).join(''));
 $('cur').value=k;if(!$('cur').value)$('cur').value='USD';
 spans('spans',days);spans('gspans',gdays);conv();rates();charts()}
function rates(){const s=$('cur').value;if(!S.cur())return;
 put('world',['USD',...S.world().filter(k=>k!=='USD')].map(k=>`<button class="row two" data-k="${k}" aria-pressed="${k===s}"><span>${t(S.names[k])}</span><b>${f(S.iqd(100,k))}</b></button>`).join(''));
 const o=S.D.oil;put('oil',o?`<h2>${t('النفط')}</h2><div class="row two"><span>${t('برميل برنت')}</span><b>$${S.f2(o.price)}</b></div><p class="note">${t('سعر يوم {d}',{d:S.date(o.t)})}</p>`:'')}
function gold(){const c=S.cur(),g=S.gold();if(!c)return;if(!g){put('oz',`<small>${t('السعر غير متوفر حالياً')}</small>`);put('karats','');put('market','');return}
 const x=g.change,m={minimumFractionDigits:2,maximumFractionDigits:2};
 put('oz',`<bdi dir="ltr">$${g.ounce.toLocaleString('en-US',m)}</bdi>`);
 $('gchg').textContent=x==null?'':x===0?t('بدون تغيير'):`${arrow(x)} ${t(x>0?'ارتفعت':'انخفضت')} ${Math.abs(x).toLocaleString('en-US',{maximumFractionDigits:1})}$`;
 put('gwhen',Date.now()-g.t<18e4?`<i class="live"></i>${t('سعر مباشر')}`:`${t('آخر تحديث')} ${S.ago(g.t)}`);
 const r1=v=>f(Math.round(v/1000)*1000);
 put('market',['gulf','iraqi'].map(k=>`<div class="row two"><span>${t(k==='gulf'?'خليجي وتركي':'عراقي')}</span><b>${r1(S.gram(21,k)*5)}</b></div>`).join(''));
 put('karats',[24,22,21,18].map(k=>`<div class="row two"><span>${t('عيار {k}',{k})}</span><b>${f(S.mithqal(g.ounce,k,c.sell))}</b></div>`).join(''))}
const pick=k=>{S.city=k;S.put('town',k);for(const fn of S.on)fn()};
S.pick=pick;
function view(){const h=location.hash.slice(1),tool=S.open?.(h),v=tool?'tool':['dollar','gold','convert','tools'].includes(h)?h:'dollar';
 for(const x of document.querySelectorAll('.view'))x.hidden=x.id!=='v-'+v;
 for(const a of document.querySelectorAll('nav a'))if(a.dataset.v===(tool?'tools':v))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 scrollTo(0,0);charts()}
const top=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
$('city').onchange=e=>pick(e.target.value);
$('lang').onchange=e=>{location.href=e.target.value+location.hash};
$('cities').onclick=e=>{const b=e.target.closest('[data-c]');if(b){pick(b.dataset.c);top()}};
$('more').onclick=()=>{more=!more;draw();if(!more)$('ctitle').scrollIntoView({block:'center'})};
$('spans').onclick=e=>{const b=e.target.closest('[data-d]');if(b){days=+b.dataset.d;draw()}};
$('gspans').onclick=e=>{const b=e.target.closest('[data-d]');if(b){gdays=+b.dataset.d;draw()}};
$('world').onclick=e=>{const b=e.target.closest('[data-k]');if(b){$('cur').value=b.dataset.k;conv();rates();scrollTo({top:0})}};
$('amt').oninput=conv;$('amt').onfocus=e=>e.target.select();$('cur').onchange=()=>{conv();rates()};
new ResizeObserver(charts).observe(document.body);addEventListener('hashchange',view);S.on.push(draw);
addEventListener('DOMContentLoaded',()=>{view();S.start()});
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('/sw.js').catch(()=>{});
}
