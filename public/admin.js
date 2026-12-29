const $=i=>document.getElementById(i),dt=t=>new Date(t).toLocaleString('en-GB',{timeZone:'Asia/Baghdad'});let pw='',names={};
function item(t,s){const d=document.createElement('div');d.className='i';d.textContent=t;if(s){const m=document.createElement('small');m.textContent=s;d.append(m)}return d}
async function call(b){$('msg').textContent='';try{const r=await fetch('/api/admin',{method:b?'POST':'GET',headers:{'x-admin':encodeURIComponent(pw)},body:b&&JSON.stringify(b)}),j=await r.json();if(!r.ok){$('msg').textContent=j.error;return}
names=Object.fromEntries(j.cities);$('login').hidden=true;$('app').hidden=false;$('st').textContent=j.status.error?`مشكلة في قراءة القناة: ${j.status.error}`:j.status.lastOk?`القناة تعمل، آخر قراءة ${dt(j.status.lastOk)}`:'جاري أول قراءة';
if(!$('city').options.length)j.cities.forEach(([k,n])=>$('city').add(new Option(n,k)));
$('pend').replaceChildren(...(j.pending.length?j.pending.map(e=>{const d=item(`${names[e.city]}: ${e.sell.toLocaleString('en-US')} `,dt(e.t));for(const[a,t]of[['approve','نشر'],['reject','رفض']]){const x=document.createElement('button');x.textContent=t;x.style.marginInlineEnd='8px';x.onclick=()=>call({action:a,id:e.id,city:e.city});d.append(x)}return d}):[item('لا يوجد')]));
$('posts').replaceChildren(...j.posts.map(p=>item(`${p.verdict} · ${dt(p.t)}`,p.text)))}catch{$('msg').textContent='تعذر الاتصال بالسيرفر'}}
$('login').onsubmit=e=>{e.preventDefault();pw=$('pw').value;call()};
$('set').onsubmit=e=>{e.preventDefault();call({action:'set',city:$('city').value,sell:$('sell').value.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/\D/g,'')});$('sell').value=''};
