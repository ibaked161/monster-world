/* Zuhause: eigenes Grundstück mit Haus, Beeten, Deko und Weedmon-Bewohnern */
(function(){
const M=window.MWMonsters,A=window.MWHomeArt;
let el=null,cv=null,ctx=null,tab='garden',placing=null,msg='',raf=0,tile=32,walkers=[],tapInfo=null,lastT=0,pixelRatio=1,backdrop=null,backdropKey='';
const S=()=>MonsterUI.getState();
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save=()=>MonsterUI.save();
function sprite(id,shiny){return window.Game?.sprite?.(id,shiny)||null;}
function ensure(){
 if(el)return;
 el=document.createElement('section');el.id='homeOverlay';el.className='home-overlay';el.hidden=true;
 el.innerHTML='<div class="home-card"><div class="home-top"><div><p class="eyebrow">🏡 Zuhause</p><strong id="homeTitle"></strong></div><span id="homeGold" class="home-gold"></span><button class="home-x" data-h="close" aria-label="Schließen">×</button></div><canvas id="homeCanvas"></canvas><button class="home-main" data-h="enter" hidden>🚪 Haus betreten</button><p id="homeMsg" class="home-msg"></p><nav class="home-tabs"></nav><div id="homePanel" class="home-panel"></div></div>';
 document.body.appendChild(el);cv=el.querySelector('#homeCanvas');ctx=cv.getContext('2d');
 el.addEventListener('click',onClick);cv.addEventListener('click',onCanvas);
}
function open(){ensure();const st=S();const n=st.home.level?M.homeVisit(st):0;if(n)msg='💚 Deine '+n+' Bewohner freuen sich über deinen Besuch (+Freundschaft).';else msg='';save();tab='garden';placing=null;el.hidden=false;layout();render();loop();}
function close(){if(!el)return;el.hidden=true;cancelAnimationFrame(raf);raf=0;window.Game?.refreshHome?.();}
function layout(){
 const L=M.homeInfo(S());if(!L)return;const card=el.querySelector('.home-card'),inner=card?card.clientWidth-28:window.innerWidth-48,maxW=Math.max(200,Math.min(inner,520));
 tile=Math.max(8,Math.floor(maxW/L.w));pixelRatio=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(L.w*tile*pixelRatio);cv.height=Math.round(L.h*tile*pixelRatio);cv.style.width=L.w*tile+'px';cv.style.height=L.h*tile+'px';ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);backdropKey='';
 const res=S().home.residents.map(id=>S().reserve.find(m=>m.id===id)).filter(Boolean);
 walkers=res.map((m,i)=>{const old=walkers.find(w=>w.mon.id===m.id);if(old){old.mon=m;return old;}const p=freeSpot(i*7+3);return {mon:m,x:p[0]+.5,y:p[1]+.5,tx:p[0]+.5,ty:p[1]+.5,wait:Math.random()*2,face:1};});
}
function freeSpot(seed){const st=S(),L=M.homeInfo(st);for(let k=0;k<80;k++){const x=1+Math.floor(Math.random()*(L.w-2)),y=1+Math.floor(Math.random()*(L.h-2));if(M.homeFree(st,x,y))return [x,y];}return [L.w-2,1];}
/* ---------- Zeichnen ---------- */
function px(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));}
function draw(){
 const st=S(),L=M.homeInfo(st);if(!L)return;const T=tile,now=Date.now();
 drawBackdrop(st,L);
 // Beete
 M.homeBedSpots(L).forEach(([bx,by],i)=>bed(bx*T,by*T,st.home.beds[i],now,placing==null));
 // Deko und Bewohner nach Bodenkontakt sortiert.
 const props=st.home.deco.map(d=>({d,y:d.y+.875}));
 const objects=[...props,...walkers.map(w=>({w,y:w.y+.35}))].sort((a,b)=>a.y-b.y);
 // Bewohner
 for(const o of objects){if(o.d){deco(o.d);continue;}const w=o.w,img=sprite(w.mon.species,w.mon.shiny),s=T*.95,bx=w.x*T,by=w.y*T+T*.35,bob=w.moving?Math.abs(Math.sin(now*.012))*2:0;
  ctx.fillStyle='#0000002a';ctx.beginPath();ctx.ellipse(bx,by,s*.28,s*.09,0,0,Math.PI*2);ctx.fill();
  if(img&&(img.getContext||(img.complete&&img.naturalWidth))){ctx.save();ctx.translate(bx,by-bob);ctx.scale(w.face,1);ctx.imageSmoothingEnabled=true;ctx.drawImage(img,-s/2,-s,s,s);ctx.restore();}
  if(w.heart&&now<w.heart){ctx.font=Math.round(T*.4)+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText('💚',bx,by-s-2-(1-(w.heart-now)/1500)*8);}}
 // Platzier-Vorschau
 if(placing){for(let y=1;y<L.h-1;y++)for(let x=1;x<L.w-1;x++)if(M.homeFree(st,x,y)){ctx.strokeStyle='#ffffffaa';ctx.setLineDash([3,3]);ctx.strokeRect(x*T+2,y*T+2,T-4,T-4);ctx.setLineDash([]);}}
 if(tapInfo&&now<tapInfo.until){const t=tapInfo;ctx.font='bold '+Math.max(11,Math.round(T*.34))+'px sans-serif';const tw=ctx.measureText?ctx.measureText(t.text).width:80;const x=Math.min(Math.max(t.x*T-tw/2-6,2),L.w*T-tw-14),y=Math.max(t.y*T-T*1.3,2);
  px(x,y,tw+12,T*.5,'#fffaf0ee');ctx.fillStyle='#2b2a22';ctx.textAlign='left';ctx.fillText(t.text,x+6,y+T*.37);}
}
// Share the exact overworld facade and fence atlas. Cache only the static
// plot; residents, plants, interactions and decoration remain live.
function drawBackdrop(st,L){
 const T=tile,W=window.MWWorldArt,G=window.MWTerrainArt,lv=st.home.level;
 const key=[lv,T,cv.width,cv.height,window.MWHouseArt?.mode?.(),G?.ready?.(),W?.ready?.('home-'+lv),W?.ready?.('fence-h'),W?.ready?.('fence-v')].join('|');
 if(!backdrop||key!==backdropKey){
  if(!backdrop)backdrop=document.createElement('canvas');
  backdrop.width=cv.width;backdrop.height=cv.height;
  const live=ctx;ctx=backdrop.getContext('2d');ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  try{drawPlot(st,L);}finally{ctx=live;}
  backdropKey=key;
 }
 ctx.drawImage(backdrop,0,0,L.w*T,L.h*T);
}
function drawPlot(st,L){
 const T=tile;
 for(let y=0;y<L.h;y++)for(let x=0;x<L.w;x++){if(window.MWTerrainArt?.drawNamed(ctx,'grass',x,y,x*T,y*T,T))continue;const h=((x*73856093)^(y*19349663))>>>0;px(x*T,y*T,T,T,h%3===0?'#7cb35e':h%3===1?'#74ab57':'#80b862');if(h%7===0)px(x*T+T*.3,y*T+T*.5,2,3,'#5e9446');}
 // Weg vom Tor zur Tür
 const door=1+Math.floor(L.house[0]/2);for(let y=1+L.house[1];y<L.h;y++){if(window.MWTerrainArt?.drawNamed(ctx,'path',door,y,door*T,y*T,T))continue;px(door*T+T*.15,y*T,T*.7,T,'#d8c08a');px(door*T+T*.2,y*T+T*.4,3,2,'#c4a86e');}
 // Zaun
 for(let x=0;x<L.w;x++){if(x===door)continue;fence(x*T,0);fence(x*T,(L.h-1)*T);}
 for(let y=1;y<L.h-1;y++){fenceV(0,y*T);fenceV((L.w-1)*T,y*T);}
 // Haus
 house(T,T,L.house[0]*T,L.house[1]*T,st.home.level);
}
function fence(x,y){const T=tile;if(window.MWWorldArt?.draw(ctx,'fence-h',x+T/2,y+T*.90,T,{width:T,height:T*.68}))return;px(x,y+T*.55,T,T*.12,'#8a6238');px(x,y+T*.3,T,T*.1,'#a5763f');px(x+T*.1,y+T*.15,T*.14,T*.75,'#9a6c3a');px(x+T*.6,y+T*.15,T*.14,T*.75,'#9a6c3a');}
function fenceV(x,y){const T=tile;if(window.MWWorldArt?.draw(ctx,'fence-v',x+T/2,y+T,T,{width:T*.43,height:T}))return;px(x+T*.42,y,T*.16,T,'#9a6c3a');px(x+T*.3,y+T*.3,T*.4,T*.12,'#a5763f');}
function house(x,y,w,h,lv){
 const T=tile,doorX=x+(Math.floor(w/T/2)+.5)*T;
 if(window.MWWorldArt?.draw(ctx,'home-'+lv,doorX,y+h,w,{width:w,height:h+T*.32}))return;
 const roof=lv>=3?'#4a6aa8':lv>=2?'#b0503a':'#a86a3a',wall=lv>=4?'#f1e6d2':'#e8d7b6';
 px(x+4,y+h*.42,w-8,h*.58,wall);px(x+4,y+h-4,w-8,4,'#b9a17a');
 ctx.fillStyle=roof;ctx.beginPath();ctx.moveTo(x-2,y+h*.46);ctx.lineTo(x+w/2,y-T*.2);ctx.lineTo(x+w+2,y+h*.46);ctx.closePath();ctx.fill();
 px(x-2,y+h*.42,w+4,T*.12,'#00000033');
 const dw=T*.55,dx=x+w/2-dw/2;px(dx,y+h-T*.85,dw,T*.85-4,'#6b4426');px(dx+dw-6,y+h-T*.45,3,3,'#e8c46a');
 const win=(wx)=>{px(wx,y+h*.55,T*.5,T*.42,'#8fc4e8');px(wx+T*.23,y+h*.55,2,T*.42,'#ffffff');px(wx,y+h*.55+T*.19,T*.5,2,'#ffffff');};
 win(x+T*.35);win(x+w-T*.85);if(lv>=3)win(x+w/2-T*1.5);
 px(x+w*.72,y-T*.05,T*.3,T*.5,'#7a5a4a');if(lv>=4){ctx.font=Math.round(T*.5)+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText('🚩',x+w*.25,y+T*.15);}
}
function bed(x,y,b,now){
 const T=tile;
 if(window.MWWorldArt?.enabled?.()!==false&&A.bedBase(ctx,x+T/2,y+T*.875,T)){
  if(!b||!b.seed){ctx.font=Math.round(T*.26)+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffffffaa';ctx.fillText('+',x+T/2,y+T*.65);return;}
  const S=M.SEEDS[b.seed],p=Math.max(0,Math.min(1,(now-b.t)/(S.min*60000)));
  A.plant(ctx,b.seed,x+T/2,y+T*.875,T,p);
  if(p<1){px(x+T*.1,y+T*.91,T*.8,2,'#4c5138');px(x+T*.1,y+T*.91,T*.8*p,2,'#b4e77d');}
  return;
 }
 px(x+2,y+4,T-4,T-6,'#6b4a2e');px(x+4,y+6,T-8,T-10,'#7d5636');for(let i=0;i<3;i++)px(x+5,y+8+i*(T-14)/3,T-10,2,'#5c3d24');
 if(!b||!b.seed){ctx.font=Math.round(T*.32)+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffffffaa';ctx.fillText('+',x+T/2,y+T*.62);return;}
 const S=M.SEEDS[b.seed],p=Math.min(1,(now-b.t)/(S.min*60000));
 if(p<1){const h=T*(.15+p*.45);px(x+T/2-1,y+T-6-h,3,h,'#3f8a3a');px(x+T/2-5,y+T-6-h*.7,5,3,'#5aa84a');if(p>.5)px(x+T/2+1,y+T-6-h*.9,5,3,'#5aa84a');
  px(x+4,y+T-4,(T-8)*p,3,'#9be07a');}
 else{const bob=Math.sin(now*.004)*1.5;ctx.font=Math.round(T*.62)+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText(S.icon,x+T/2,y+T*.72+bob);
  ctx.fillStyle='#ffe680';for(let i=0;i<3;i++){const a=now*.003+i*2.1;ctx.fillRect(x+T/2+Math.cos(a)*T*.42,y+T*.45+Math.sin(a)*T*.3,2,2);}}
}
function deco(d){
 const T=tile,x=d.x*T,y=d.y*T,D=M.DECOS[d.id];
 const hour=new Date().getHours();
 if(window.MWWorldArt?.enabled?.()!==false&&A.decoration(ctx,d.id,x+T/2,y+T*.875,T,hour>=18||hour<7))return;
 if(d.id==='teich'){ctx.fillStyle='#4f9ccf';ctx.beginPath();ctx.ellipse(x+T/2,y+T*.6,T*.6,T*.34,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#8fd0f0';ctx.beginPath();ctx.ellipse(x+T*.4,y+T*.52,T*.2,T*.06,0,0,Math.PI*2);ctx.fill();return;}
 ctx.fillStyle='#0000002a';ctx.beginPath();ctx.ellipse(x+T/2,y+T*.85,T*.32,T*.1,0,0,Math.PI*2);ctx.fill();
 ctx.font=Math.round(T*(d.id==='baum'?.95:.72))+'px sans-serif';ctx.fillStyle='#000';ctx.textAlign='center';ctx.fillText(D.icon,x+T/2,y+T*.82);
 if(d.id==='laterne'){const h=new Date().getHours();if(h>=18||h<7){ctx.fillStyle='#ffd36a33';ctx.beginPath();ctx.arc(x+T/2,y+T*.4,T*.8,0,Math.PI*2);ctx.fill();}}
}
/* ---------- Bewegung ---------- */
function loop(t){
 if(el.hidden)return;const dt=Math.min(.1,((t||0)-lastT)/1000||0);lastT=t||0;
 const st=S();for(const w of walkers){
  if(w.wait>0){w.wait-=dt;w.moving=false;continue;}
  const dx=w.tx-w.x,dy=w.ty-w.y,d=Math.hypot(dx,dy);
  if(d<.05){w.wait=1+Math.random()*3;const p=freeSpot(0);w.tx=p[0]+.5;w.ty=p[1]+.5;continue;}
  const sp=1.1*dt;w.x+=dx/d*Math.min(sp,d);w.y+=dy/d*Math.min(sp,d);w.moving=true;if(Math.abs(dx)>.02)w.face=dx>0?-1:1;
 }
 draw();raf=requestAnimationFrame(loop);
}
function artIcon(id,fallback){
 const p=A.iconPosition(id);
 return p?'<span class="home-ico home-art-icon" aria-hidden="true" style="background-position:'+p[0]+'% '+p[1]+'%"></span>':'<span class="home-ico">'+esc(fallback)+'</span>';
}
/* ---------- Panel ---------- */
function render(){
 const st=S(),L=M.homeInfo(st);
 el.querySelector('#homeGold').textContent='🪙 '+st.gold;
 el.querySelector('#homeMsg').innerHTML=msg;
 const entry=el.querySelector('[data-h=enter]');entry.hidden=!L;entry.textContent=window.Game?.inOwnHome?.()?'🚪 Zurück ins Haus':'🚪 Zum Haus / Betreten';
 if(!L){
  el.querySelector('#homeTitle').textContent='Noch kein Zuhause';el.querySelector('.home-top .eyebrow').textContent='🏡 Zuhause';cv.hidden=true;el.querySelector('.home-tabs').innerHTML='';
  const N=M.HOME_LEVELS[1];
  el.querySelector('#homePanel').innerHTML='<div class="home-buy"><span class="home-big">🏡</span><h3>'+esc(N.name)+' am Rand von Sonnenruh</h3><p>Das Grundstück liegt nordwestlich von Sonnenruh direkt an der Straße (Schild „Zu verkaufen“). Ein eigenes Grundstück mit begehbarem kleinen Haus, '+N.beds+' Beeten für Beeren und Kräuter und Platz für '+N.residents+' Weedmons aus deiner Box. Später kannst du es zum Gartenhaus, Landhaus und Anwesen ausbauen.</p><button class="home-main" data-h="buy" '+(st.gold>=N.price?'':'disabled')+'>Kaufen · '+N.price+' 🪙</button></div>';return;
 }
 cv.hidden=false;el.querySelector('#homeTitle').textContent=L.name;el.querySelector('.home-top .eyebrow').textContent='🏡 Zuhause · Stufe '+st.home.level+' von 4';
 const ready=st.home.beds.filter(b=>M.bedReady(b)).length;
 el.querySelector('.home-tabs').innerHTML=[['garden','🌱 Garten'+(ready?' ('+ready+')':'')],['deco','🪑 Einrichten'],['res','🐾 Bewohner'],['up','🏗️ Ausbau']].map(([id,t])=>'<button data-h="tab" data-id="'+id+'" class="'+(tab===id?'on':'')+'">'+t+'</button>').join('');
 const P=el.querySelector('#homePanel');
 if(tab==='garden'){
  P.innerHTML='<p class="home-note">Tippe ein Beet im Bild oder hier unten an. Pflanzen wachsen auch, wenn du unterwegs bist.</p>'+st.home.beds.map((b,i)=>{const S=b.seed&&M.SEEDS[b.seed];
   if(!S)return '<div class="home-row">'+artIcon('beet','🟫')+'<div><strong>Beet '+(i+1)+'</strong><small>leer</small></div><button data-h="pick" data-i="'+i+'">Pflanzen</button></div>';
   const left=Math.max(0,S.min*60000-(Date.now()-b.t));return '<div class="home-row">'+artIcon(b.seed,S.icon)+'<div><strong>'+esc(S.name)+'</strong><small>'+(left?'reif in '+fmt(left):'✨ reif!')+'</small></div>'+(left?'':'<button data-h="harvest" data-i="'+i+'">Ernten</button>')+'</div>';}).join('')
   +(pickBed!=null?'<h3 class="home-h">Was pflanzen in Beet '+(pickBed+1)+'?</h3>'+Object.entries(M.SEEDS).map(([id,S])=>'<div class="home-row">'+artIcon(id,S.icon)+'<div><strong>'+esc(S.name)+' <small>'+(S.min>=60?S.min/60+' Std':S.min+' Min')+'</small></strong><small>'+esc(S.text)+'</small></div><button data-h="plant" data-id="'+id+'" '+(st.gold>=S.price?'':'disabled')+'>'+S.price+' 🪙</button></div>').join(''):'');
 }else if(tab==='deco'){
  P.innerHTML=(placing?'<p class="home-note">📍 Tippe im Bild auf ein freies Feld (gestrichelt), um '+esc(M.DECOS[placing].name)+' aufzustellen. <button class="home-link" data-h="cancel">Abbrechen</button></p>':'<p class="home-note">'+st.home.deco.length+' / '+L.deco+' Plätze belegt. Tippe eine Deko im Bild an, um sie für den halben Preis zurückzugeben.</p>')
   +Object.entries(M.DECOS).map(([id,D])=>'<div class="home-row">'+artIcon(id,D.icon)+'<div><strong>'+esc(D.name)+'</strong><small>'+st.home.deco.filter(d=>d.id===id).length+'× aufgestellt</small></div><button data-h="place" data-id="'+id+'" '+(st.gold>=D.price&&st.home.deco.length<L.deco?'':'disabled')+'>'+D.price+' 🪙</button></div>').join('');
 }else if(tab==='res'){
  const box=st.reserve;P.innerHTML='<p class="home-note">'+st.home.residents.length+' / '+L.residents+' Bewohner. Weedmons aus der Box können hier leben. Bei jedem ersten Besuch am Tag wächst ihre Freundschaft.</p>'
   +(box.length?'<div class="home-res">'+[...box].sort((a,b)=>(st.home.residents.includes(b.id)-st.home.residents.includes(a.id))||(b.fav?1:0)-(a.fav?1:0)).map(m=>{const on=st.home.residents.includes(m.id);return '<button data-h="res" data-id="'+m.id+'" class="'+(on?'on':'')+'">'+'<span>'+(m.shiny?'✦ ':'')+esc(M.monName(m))+'</span><small>Lv '+m.level+(on?' · wohnt hier':'')+'</small></button>';}).join('')+'</div>':'<p class="home-note">Deine Box ist leer. Fang mehr Weedmons!</p>');
 }else{
  const N=M.HOME_LEVELS[st.home.level+1];
  P.innerHTML='<div class="home-row"><span class="home-ico">🏡</span><div><strong>'+esc(L.name)+'</strong><small>'+L.w+'×'+L.h+' Felder · '+L.beds+' Beete · '+L.residents+' Bewohner · '+L.deco+' Deko</small></div></div>'
   +(N?'<div class="home-buy"><h3>Ausbau: '+esc(N.name)+'</h3><p>'+N.w+'×'+N.h+' Felder · '+N.beds+' Beete · '+N.residents+' Bewohner · '+N.deco+' Deko-Plätze'+' · größerer Innenraum'+'</p><button class="home-main" data-h="buy" '+(st.gold>=N.price?'':'disabled')+'>Ausbauen · '+N.price+' 🪙</button></div>':'<p class="home-note">🏆 Dein Anwesen ist voll ausgebaut!</p>');
 }
}
let pickBed=null;
const fmt=ms=>{const m=Math.ceil(ms/60000);return m>=60?Math.floor(m/60)+' Std '+(m%60)+' Min':m+' Min';};
function onClick(e){
 const b=e.target.closest('[data-h]');if(!b)return;const h=b.dataset.h,st=S();
 if(h==='close'){close();return;}
 if(h==='enter'){close();window.Game?.enterHome?.();return;}
 if(h==='tab'){tab=b.dataset.id;placing=null;pickBed=null;msg='';render();return;}
 if(h==='buy'){const was=st.home.level;if(M.homeBuy(st)){msg=was?'🏗️ Ausgebaut! Willkommen im '+esc(M.homeInfo(st).name)+'.':'🎉 Das Grundstück gehört dir! Pflanze Beeren und lade Weedmons ein.';save();layout();tab='garden';}render();return;}
 if(h==='pick'){pickBed=+b.dataset.i;render();return;}
 if(h==='plant'){if(pickBed!=null&&M.homePlant(st,pickBed,b.dataset.id)){msg='🌱 '+esc(M.SEEDS[b.dataset.id].name)+' gepflanzt.';save();}pickBed=null;render();return;}
 if(h==='harvest'){harvest(+b.dataset.i);return;}
 if(h==='place'){placing=b.dataset.id;render();return;}
 if(h==='cancel'){placing=null;render();return;}
 if(h==='res'){if(M.homeToggleResident(st,+b.dataset.id)){save();layout();}else msg='Kein Platz mehr – bau dein Zuhause aus!';render();return;}
}
function harvest(i){const got=M.homeHarvest(S(),i);if(got){msg='🧺 Ernte: '+got.map(esc).join(', ');save();}render();}
function onCanvas(e){
 const st=S(),L=M.homeInfo(st);if(!L)return;const r=cv.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width*L.w,fy=(e.clientY-r.top)/r.height*L.h,x=Math.floor(fx),y=Math.floor(fy);
 if(placing){if(M.homeDecoBuy(st,placing,x,y)){msg=esc(M.DECOS[placing].name)+' aufgestellt.';placing=null;save();}else msg='Dort ist kein Platz.';render();return;}
 const w=walkers.find(w=>Math.abs(w.x-fx)<.6&&Math.abs(w.y-fy+.3)<.7);
 if(w){const f=M.friendTier?M.friendTier(w.mon):0;w.heart=Date.now()+1500;tapInfo={x:w.x,y:w.y-.4,text:(w.mon.shiny?'✦ ':'')+M.monName(w.mon)+' · Lv '+w.mon.level+' '+'♥'.repeat(Math.max(1,f)),until:Date.now()+2200};return;}
 const bi=M.homeBedSpots(L).findIndex(([bx,by])=>bx===x&&by===y);
 if(bi>=0){const b=st.home.beds[bi];if(M.bedReady(b))harvest(bi);else{tab='garden';pickBed=b.seed?null:bi;render();}return;}
 const d=st.home.deco.find(d=>d.x===x&&d.y===y);
 if(d&&tab==='deco'){M.homeDecoRemove(st,x,y);msg=esc(M.DECOS[d.id].name)+' zurückgegeben (+'+Math.floor(M.DECOS[d.id].price/2)+' Taler).';save();render();}
}
setInterval(()=>{if(el&&!el.hidden&&tab==='garden')render();},15000);
window.addEventListener('resize',()=>{if(el&&!el.hidden){layout();}});
window.MWHome={open,close,isOpen:()=>!!el&&!el.hidden};
})();
