(() => {
'use strict';
const {SIZE,CHUNK,TILE,START,T,houses,hash,terrain,cell,walk,path,region}=MW;
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false});
let vw=1,vh=1,scale=2,camera={x:0,y:0},last=0,toastTimer,route=[],next=null,marker=null;
const saved=(()=>{try{const p=JSON.parse(localStorage.getItem('mw-v1'));return p&&walk(p.x,p.y)?p:START}catch{return START}})();
const hero={x:(saved.x+.5)*TILE,y:(saved.y+.5)*TILE,tx:saved.x,ty:saved.y,dir:'down',walkTime:0};
const chunkCache=new Map(), worldPixels=SIZE*TILE;
const wildSprites=new Map(),cooldowns=new Map();let pendingEncounter=null;
for(const id of Object.keys(MWMonsters.SPECIES)){const img=new Image();img.src='assets/monsters/'+id+'.png';wildSprites.set(id,img)}
const colors=['#73a65a','#c3a16c','#478c9d','#c5c38a','#aa7950'];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
function ground(c,x,y,wx,wy){
 const t=terrain(wx,wy), n=hash(wx,wy,5);
 rect(c,x,y,16,16,t===T.GRASS?(n>.66?'#78aa60':n<.27?'#6c9e57':'#73a45b'):colors[t]);
 if(t===T.GRASS){let xx=x+2+Math.floor(n*10),yy=y+3+Math.floor(hash(wx,wy,6)*9);rect(c,xx,yy,1,2,'#83b66c');rect(c,xx+2,yy-1,1,2,'#628f50')}
 if(t===T.PATH){rect(c,x+3+Math.floor(n*7),y+4,2,1,'#d7bb84');rect(c,x+11,y+12,2,1,'#ab8b60')}
 if(t===T.WATER){rect(c,x+2+Math.floor(n*4),y+4,5,1,'#65abba');rect(c,x+9,y+12,4,1,'#38798d')}
 if(t===T.BRIDGE){rect(c,x,y,16,1,'#77553b');rect(c,x+3,y+3,12,1,'#c89a64');rect(c,x,y+14,16,2,'#76563f')}
}
function getChunk(cx,cy){
 let key=cx+','+cy, data=chunkCache.get(key);
 if(data){chunkCache.delete(key);chunkCache.set(key,data);return data}
 let cv=document.createElement('canvas');cv.width=cv.height=CHUNK*TILE;let c=cv.getContext('2d',{alpha:false});c.imageSmoothingEnabled=false;
 for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++)ground(c,x*TILE,y*TILE,cx*CHUNK+x,cy*CHUNK+y);
 chunkCache.set(key,cv);if(chunkCache.size>16)chunkCache.delete(chunkCache.keys().next().value);
 return cv;
}
function tree(x,y,pine,variant){
 rect(ctx,x-8,y-2,16,4,'#517b48');rect(ctx,x-2,y-8,4,10,'#78553e');rect(ctx,x-1,y-7,1,8,'#b08151');
 if(pine){
  for(let i=0;i<3;i++){let w=10+i*5,yy=y-27+i*7;rect(ctx,x-w/2,yy+4,w,6,'#244b42');rect(ctx,x-w/2+2,yy+2,w-4,6,'#326b4b');rect(ctx,x-w/2+4,yy,w-8,5,'#4e8d55')}
 }else{
  rect(ctx,x-12,y-19,24,12,'#2d5840');rect(ctx,x-9,y-24,18,18,'#356f46');rect(ctx,x-11,y-20,20,10,'#4a8b4e');rect(ctx,x-6,y-27,12,13,'#5e9d55');rect(ctx,x-8,y-21,6,6,'#75ae61');rect(ctx,x+3,y-17,7,5,'#3a7545');if(variant>.65){rect(ctx,x-5,y-17,2,2,'#f1ac58');rect(ctx,x+6,y-12,2,2,'#e9ad58')}
 }
}
function flower(x,y,v){rect(ctx,x,y-2,1,3,'#4d8845');rect(ctx,x-1,y-4,3,2,v>.5?'#f7d8aa':'#efb3bf');rect(ctx,x,y-4,1,1,'#fbeb86')}
function rock(x,y){rect(ctx,x-5,y-2,11,3,'#537948');rect(ctx,x-5,y-6,10,6,'#6d8078');rect(ctx,x-3,y-8,6,4,'#a4afa0');rect(ctx,x-5,y-5,3,3,'#89998f')}
function house(b){
 let x=b.x*TILE-camera.x,y=b.y*TILE-camera.y,w=b.w*TILE,h=b.h*TILE,base=y+h;
 rect(ctx,x-2,base-3,w+5,6,'#527c48');rect(ctx,x, y+5,w,h-5,'#594435');rect(ctx,x+2,y+5,w-4,h-7,'#e1c59a');
 rect(ctx,x+2,base-13,w-4,11,'#c5a77e');rect(ctx,x,base-3,w,3,'#5e5147');
 const roofY=y-12,rh=Math.floor(h*.64);
 rect(ctx,x-4,roofY,w+8,rh+3,'#634438');rect(ctx,x-2,roofY+2,w+4,rh-1,b.roof);
 rect(ctx,x+2,roofY+1,w-4,3,'#e4b580');
 for(let i=6;i<rh;i+=6)rect(ctx,x-1,roofY+i,w+2,1,'#664738');
 for(let i=8;i<w-3;i+=12)for(let j=7;j<rh;j+=12)rect(ctx,x+i,roofY+j,1,5,'#795443');
 rect(ctx,x-4,roofY+rh,w+8,3,'#503a30');rect(ctx,x+w-15,roofY-6,8,11,'#785b49');rect(ctx,x+w-16,roofY-7,10,2,'#b28b70');
 const doorX=x+w/2-5;rect(ctx,doorX-1,base-17,12,15,'#654638');rect(ctx,doorX+1,base-15,8,13,'#9b7955');rect(ctx,doorX+6,base-9,1,1,'#f1ce7b');
 for(const wx of [x+9,x+w-19]){rect(ctx,wx,base-20,10,9,'#694d3d');rect(ctx,wx+1,base-19,8,7,'#8dc1bf');rect(ctx,wx+4,base-19,1,7,'#dfd4aa');rect(ctx,wx+1,base-15,8,1,'#dfd4aa')}
}
function drawHero(){
 const x=hero.x-camera.x,y=hero.y-camera.y,moving=!!next,phase=moving?Math.floor(hero.walkTime*9)%2:0,bob=moving?phase:0,back=hero.dir==='up',side=hero.dir==='left'||hero.dir==='right';
 rect(ctx,x-6,y-2,12,4,'#436b45');
 rect(ctx,x-4,y-4+phase,3,4,'#333f4d');rect(ctx,x+1,y-4+(moving?1-phase:0),3,4,'#333f4d');
 rect(ctx,x-5,y-12-bob,10,9,'#294f56');rect(ctx,x-4,y-11-bob,8,6,'#4b9d89');
 rect(ctx,x-6,y-10-bob,2,5,'#cda17d');rect(ctx,x+4,y-10-bob,2,5,'#cda17d');
 rect(ctx,x-4,y-19-bob,8,8,back?'#77513c':'#e7bd94');rect(ctx,x-5,y-21-bob,10,5,'#5d4035');rect(ctx,x-3,y-22-bob,6,3,'#8d6243');
 if(!back){rect(ctx,x+(hero.dir==='left'?-3:1),y-16-bob,1,2,'#303a3d');if(!side)rect(ctx,x-2,y-16-bob,1,2,'#303a3d')}
 if(back){rect(ctx,x-3,y-11-bob,6,6,'#bc8b54');rect(ctx,x-2,y-10-bob,4,1,'#e0ad6d')}
 else{rect(ctx,x-5,y-12-bob,10,2,'#e8be70')}
}
function wildPosition(mon){
 const phase=last*0.002+mon.x*1.7+mon.y;
 return {x:(mon.x+.5)*TILE-camera.x+Math.sin(phase)*2,y:(mon.y+.65)*TILE-camera.y-Math.abs(Math.sin(phase*1.4))*2};
}
function visibleWilds(){
 const x0=Math.max(0,Math.floor(camera.x/TILE)-2),x1=Math.min(SIZE-1,Math.floor((camera.x+vw)/TILE)+2);
 const y0=Math.max(0,Math.floor(camera.y/TILE)-2),y1=Math.min(SIZE-1,Math.floor((camera.y+vh)/TILE)+3);
 const now=Date.now();
 for(const [key,until] of cooldowns)if(until<=now)cooldowns.delete(key);
 return MWMonsters.wilds(MW,x0,y0,x1,y1).filter(mon=>!cooldowns.has(mon.key)&&!(mon.x===hero.tx&&mon.y===hero.ty&&!pendingEncounter));
}
function drawWild(mon){
 const p=wildPosition(mon),img=wildSprites.get(mon.species);
 rect(ctx,p.x-6,p.y-2,12,3,'#476b40');
 if(img?.complete&&img.naturalWidth)ctx.drawImage(img,Math.round(p.x-11),Math.round(p.y-22),22,22);
 else{rect(ctx,p.x-6,p.y-12,12,9,'#e6b45e');rect(ctx,p.x-3,p.y-10,2,2,'#293d35');rect(ctx,p.x+2,p.y-10,2,2,'#293d35')}
}
function draw(){
 ctx.fillStyle='#496e46';ctx.fillRect(0,0,vw,vh);
 const n=CHUNK*TILE;
 for(let cy=Math.max(0,Math.floor(camera.y/n));cy<=Math.min(SIZE/CHUNK-1,Math.floor((camera.y+vh)/n));cy++)for(let cx=Math.max(0,Math.floor(camera.x/n));cx<=Math.min(SIZE/CHUNK-1,Math.floor((camera.x+vw)/n));cx++)ctx.drawImage(getChunk(cx,cy),Math.round(cx*n-camera.x),Math.round(cy*n-camera.y));
 if(marker){let x=(marker.x+.5)*TILE-camera.x,y=(marker.y+.5)*TILE-camera.y;ctx.strokeStyle='#fff0a2';ctx.lineWidth=1;ctx.strokeRect(Math.round(x-5),Math.round(y-5),10,10);rect(ctx,x-1,y-1,2,2,'#fff0a2')}
 const drawable=[];
 const x0=Math.max(0,Math.floor(camera.x/TILE)-2),x1=Math.min(SIZE-1,Math.floor((camera.x+vw)/TILE)+2),y0=Math.max(0,Math.floor(camera.y/TILE)-2),y1=Math.min(SIZE-1,Math.floor((camera.y+vh)/TILE)+3);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let {object}=cell(x,y);let sx=(x+.5)*TILE-camera.x,sy=(y+.8)*TILE-camera.y;
 if(object==='flower')flower(sx,sy,hash(x,y,7));
 else if(object==='tree'||object==='pine')drawable.push({y:sy,fn:()=>tree(sx,sy,object==='pine',hash(x,y,4))});
 else if(object==='rock')drawable.push({y:sy,fn:()=>rock(sx,sy)});
 }
 for(const b of houses)if(b.x<x1+1&&b.x+b.w>x0&&b.y<y1+1&&b.y+b.h>y0)drawable.push({y:(b.y+b.h)*TILE-camera.y,fn:()=>house(b)});
 for(const mon of visibleWilds())drawable.push({y:wildPosition(mon).y,fn:()=>drawWild(mon)});
 drawable.push({y:hero.y-camera.y,fn:drawHero});drawable.sort((a,b)=>a.y-b.y).forEach(d=>d.fn());
}
function resize(){const r=canvas.getBoundingClientRect();scale=r.width<600?2:2.5;vw=Math.max(1,Math.round(r.width/scale));vh=Math.max(1,Math.round(r.height/scale));canvas.width=vw;canvas.height=vh;ctx.imageSmoothingEnabled=false;follow();draw()}
function follow(){camera.x=Math.round(Math.max(0,Math.min(worldPixels-vw,hero.x-vw/2)));camera.y=Math.round(Math.max(0,Math.min(worldPixels-vh,hero.y-vh/2)))}
function say(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2000)}
function save(){try{localStorage.setItem('mw-v1',JSON.stringify({x:hero.tx,y:hero.ty}))}catch{}}
function move(tx,ty,encounter=null){
 if(MonsterUI.busy())return;
 const origin=next||{x:hero.tx,y:hero.ty};const p=path(origin.x,origin.y,tx,ty);
 if(p===null){say('Kein begehbarer Weg gefunden.');return}
 pendingEncounter=encounter;route=p;marker=p.length?p[p.length-1]:next; if(!next&&!route.length){marker=null;if(pendingEncounter)beginEncounter();}
}
function beginEncounter(){
 const wild=pendingEncounter;pendingEncounter=null;
 route=[];next=null;marker=null;
 if(wild)MonsterUI.startEncounter(wild,region(wild.x,wild.y));
}
function update(dt){
 if(MonsterUI.busy()){follow();return;}
 let remaining=dt*54;
 while(remaining>0){
 if(!next){next=route.shift()||null;if(!next){marker=null;break}}
 const dx=(next.x+.5)*TILE-hero.x,dy=(next.y+.5)*TILE-hero.y,d=Math.hypot(dx,dy);
 if(d>0.001){hero.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');hero.walkTime+=Math.min(remaining,d)/54}
 if(d<=remaining){hero.x=(next.x+.5)*TILE;hero.y=(next.y+.5)*TILE;hero.tx=next.x;hero.ty=next.y;next=null;remaining-=d;save();$('region').textContent=region(hero.tx,hero.ty);$('coords').textContent=hero.tx+' / '+hero.ty;if(!$('mapPanel').hidden)drawMap();if(hero.tx===START.x&&hero.ty===START.y&&MonsterUI.healAtHome())say('Team geheilt und Fangsteine aufgefüllt!');if(pendingEncounter&&hero.tx===pendingEncounter.x&&hero.ty===pendingEncounter.y){beginEncounter();break}}
 else{hero.x+=dx/d*remaining;hero.y+=dy/d*remaining;remaining=0}
 }
 follow();
}
function frame(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(frame)}
canvas.addEventListener('pointerdown',e=>{if(MonsterUI.busy()||(e.button!==0&&e.pointerType==='mouse'))return;let r=canvas.getBoundingClientRect();const px=(e.clientX-r.left)*vw/r.width,py=(e.clientY-r.top)*vh/r.height;let selected=null,dist=Infinity;for(const mon of visibleWilds()){const p=wildPosition(mon),d=Math.hypot(px-p.x,py-(p.y-9));if(d<15&&d<dist){selected=mon;dist=d}}if(selected){move(selected.x,selected.y,selected);return}let tx=Math.floor((px+camera.x)/TILE),ty=Math.floor((py+camera.y)/TILE);move(tx,ty)});
$('home').addEventListener('click',()=>{if(hero.tx===START.x&&hero.ty===START.y&&!next){MonsterUI.healAtHome();say('Team geheilt und Fangsteine aufgefüllt!');return}move(START.x,START.y);say('Auf nach Sonnenruh!')});
window.addEventListener('keydown',e=>{if(MonsterUI.busy())return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();const p=next||{x:hero.tx,y:hero.ty};move(p.x+d[0],p.y+d[1])}});
const mapBase=document.createElement('canvas');mapBase.width=mapBase.height=SIZE;let mc=mapBase.getContext('2d');
for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const c=cell(x,y);rect(mc,x,y,1,1,c.object==='tree'||c.object==='pine'?'#345e43':c.object==='house'?'#a16c4e':colors[c.t])}
function drawMap(){let c=$('map').getContext('2d');c.drawImage(mapBase,0,0);rect(c,109,125,5,5,'#f1c47b');rect(c,hero.tx-2,hero.ty-2,5,5,'#263831');rect(c,hero.tx-1,hero.ty-1,3,3,'#fff1a7')}
function toggleMap(show){$('mapPanel').hidden=!show;$('mapToggle').setAttribute('aria-expanded',String(show));if(show)drawMap()}
$('mapToggle').addEventListener('click',()=>toggleMap($('mapPanel').hidden));$('mapClose').addEventListener('click',()=>toggleMap(false));
window.addEventListener('resize',resize);window.addEventListener('pagehide',save);
$('region').textContent=region(hero.tx,hero.ty);$('coords').textContent=hero.tx+' / '+hero.ty;
MonsterUI.init({
 onStarter:name=>say(name+' begleitet dich!'),
 onEncounterEnd:(mon,outcome)=>cooldowns.set(mon.key,Date.now()+(outcome==='flee'?12000:60000)),
 onDefeat:()=>{route=[];next=null;marker=null;pendingEncounter=null;hero.tx=START.x;hero.ty=START.y;hero.x=(START.x+.5)*TILE;hero.y=(START.y+.5)*TILE;save();$('region').textContent=region(START.x,START.y);$('coords').textContent=START.x+' / '+START.y;follow();say('Dein Team erholt sich in Sonnenruh.');}
});
resize();requestAnimationFrame(frame);
})();
