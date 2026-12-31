{
S.city=location.hash.slice(1)||'baghdad';
S.on.push(()=>{const c=S.cur();if(!c)return;S.$('l').textContent=`100 دولار في ${c.name}`;S.$('p').textContent=`${S.f(c.sell)} دينار`;S.$('w').textContent=`آخر تحديث ${S.ago(c.t)}`});
S.load();setInterval(S.load,3e5);
}
