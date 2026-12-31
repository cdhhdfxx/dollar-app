// صورة بهوية صرفها، تنشاف قبل المشاركة. o: {title, sub, big, unit, rows:[[نص, رقم]], note, foot, logo}
S.poster=async o=>{const W=1080,P=84,rtl=S.lang!=='en',ff=S.lang==='ckb'?'Vazirmatn':'"Readex Pro"',hf=S.lang==='ckb'?'Vazirmatn':'Changa,"Readex Pro"';
 await Promise.all([document.fonts.load(`800 40px ${hf}`,'صرفها'),document.fonts.load(`600 40px ${ff}`,'س1'),document.fonts.load(`400 40px ${ff}`,'س1'),document.fonts.ready]).catch(()=>{});
 const rh=104,top=o.big?620:o.sub?330:260,H=Math.max(o.big?1080:900,top+o.rows.length*rh+(o.note?80:0)+190),c=document.createElement('canvas'),x=c.getContext('2d');c.width=W;c.height=H;
 x.fillStyle='#15130A';x.fillRect(0,0,W,H);x.direction=rtl?'rtl':'ltr';x.textBaseline='alphabetic';
 const S0=rtl?W-P:P,E0=rtl?P:W-P;
 const T=(s,px,y,size,w,col,al,font=ff,max=W-2*P)=>{x.font=`${w} ${size}px ${font},Tahoma,sans-serif`;while(size>24&&x.measureText(s).width>max)x.font=`${w} ${--size}px ${font},Tahoma,sans-serif`;x.fillStyle=col;x.textAlign=al;x.fillText(s,px,y)};
 const mark=(px,y,h)=>{const k=h/70;x.save();x.translate(px,y);x.scale(k,k);x.translate(-16,-14);x.fillStyle='#FFD21F';for(const [a,b,h2] of[[16,61,23],[40.5,47,37],[65,33,51]]){x.beginPath();x.roundRect(a,b,19,h2,3);x.fill()}x.beginPath();x.moveTo(30,14);x.lineTo(43,27);x.lineTo(30,40);x.lineTo(17,27);x.fill();x.restore();return 68*k};
 let room=W-2*P;
 if(o.logo)await new Promise(ok=>{const i=new Image;i.onload=()=>{const s=Math.min(150/i.width,150/i.height),w=i.width*s,h=i.height*s;x.drawImage(i,rtl?P:W-P-w,70+(150-h)/2,w,h);room-=190;ok()};i.onerror=ok;i.src=o.logo});
 if(o.brand){const w=mark(rtl?W-P-68:P,84,70);T('صرفها',rtl?W-P-w-24:P+w+24,144,62,800,'#FFF8DC',rtl?'right':'left','Changa');if(o.sub)T(o.sub,E0,140,32,400,'#BDB48F',rtl?'left':'right')}
 else{T(o.title,S0,158,64,800,'#FFF8DC',rtl?'right':'left',hf,room);if(o.sub)T(o.sub,S0,224,32,400,'#BDB48F',rtl?'right':'left',ff,room)}
 if(o.big){T(o.label,S0,300,40,400,'#BDB48F',rtl?'right':'left');T(o.big,S0,460,170,600,'#FFD21F',rtl?'right':'left');T(o.unit,S0,530,36,400,'#BDB48F',rtl?'right':'left')}
 let y=top;for(const [a,b] of o.rows){x.fillStyle='#3A3622';x.fillRect(P,y-rh+34,W-2*P,2);T(a,S0,y,40,500,'#FFF8DC',rtl?'right':'left',ff,560);T(b,E0,y,46,600,'#FFF8DC',rtl?'left':'right',ff,340);y+=rh}
 if(o.note)T(o.note,S0,y+6,32,400,'#BDB48F',rtl?'right':'left');
 x.fillStyle='#FFD21F';x.fillRect(0,H-104,W,104);T(o.foot,S0,H-38,34,600,'#15130A',rtl?'right':'left',ff,560);T('sarrifha.com',E0,H-38,34,600,'#15130A',rtl?'left':'right');
 return new Promise(ok=>c.toBlob(ok,'image/png'))};
S.save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
let shown=null;
S.preview=async o=>{const blob=await S.poster(o),d=S.$('dlg'),i=S.$('dimg');if(!blob)return;if(i.src)URL.revokeObjectURL(i.src);shown=new File([blob],'sarrifha.png',{type:'image/png'});i.src=URL.createObjectURL(blob);if(!d.open)d.showModal()};
S.$('dshare').onclick=async()=>{if(navigator.canShare?.({files:[shown]}))try{await navigator.share({files:[shown]});return}catch(e){if(e.name==='AbortError')return}S.save(shown,'sarrifha.png')};
S.$('dsave').onclick=()=>S.save(shown,'sarrifha.png');
S.$('dclose').onclick=()=>S.$('dlg').close();
S.$('share').onclick=()=>{const c=S.cur(),{t,f}=S;if(!c)return;const g=S.gram(21)*5;
 S.preview({brand:1,sub:new Date(c.t).toLocaleString('en-GB',{day:'numeric',month:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Baghdad'}),label:t('100 دولار في {c}',{c:t(c.name)}),big:f(c.sell),unit:t('دينار'),
  rows:[...S.D.cities.filter(x=>x!==c&&!S.old(x)).slice(0,3).map(x=>[t(x.name),f(x.sell)]),...(g?[[t('مثقال عيار 21 (محسوب)'),f(g)]]:[])],foot:t('سعر السوق، تقريبي')})};
