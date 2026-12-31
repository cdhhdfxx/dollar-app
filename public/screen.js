{
const {$,f,esc,num}=S,q=new URLSearchParams(location.hash.slice(1)),n=k=>{const x=num(q.get(k)||0);return x<1e6?x:0};
S.city=q.get('c')||S.city;$('shop').textContent=(q.get('n')||'صرفها').slice(0,60);
const draw=()=>{const c=S.cur();$('clock').textContent=new Date().toLocaleString('en-GB',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Baghdad'});if(!c)return;
 // سعر قديم ما ينعرض على شاشة محل: أحسن فارغ من غلط
 const ok=!S.old(c),r=(a,b,d)=>`<tr><td>${a}</td><td class="n y">${ok&&b>0?esc(f(b)):'—'}</td><td class="n">${ok&&d>0?esc(f(d)):'—'}</td></tr>`,k=t=>Math.round(S.gram(21,t)*5/1000)*1000;
 $('rows').innerHTML=r('100 دولار',c.sell+n('b'),c.sell-n('s'))+r('مثقال 21 خليجي',k('gulf')+n('g'))+r('مثقال 21 عراقي',k('iraqi')+n('g'));
 $('when').textContent=`${S.failed?'لا يوجد اتصال · ':''}سعر السوق ${S.ago(c.t)}`};
S.on.push(draw);S.start();setInterval(draw,20000);addEventListener('hashchange',()=>location.reload());
const awake=()=>{if(!document.hidden)navigator.wakeLock?.request('screen').catch(()=>{})};awake();document.addEventListener('visibilitychange',awake);
}
