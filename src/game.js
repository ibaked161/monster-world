(() => {
'use strict';
const {SIZE,CHUNK,TILE,START,T,houses,hash,terrain,cell,walk,path,region}=MW;
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false});
let vw=1,vh=1,scale=2,camera={x:0,y:0},last=0,toastTimer,route=[],next=null,marker=null;
const saved=(()=>{try{const p=JSON.parse(localStorage.getItem('mw-v1'));return p&&walk(p.x,p.y)?p:START}catch{return START}})();
const hero={x:(saved.x+.5)*TILE,y:(saved.y+.5)*TILE,tx:saved.x,ty:saved.y,dir:'down',walkTime:0};
const chunkCache=new Map(), worldPixels=SIZE*TILE;
const wildSprites=new Map(),cooldowns=new Map();let pendingAction=null;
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
 if(b.kind==='heal'){const sx=x+w/2-7,sy=roofY+rh-11;rect(ctx,sx,sy,14,12,'#5e3b30');rect(ctx,sx+1,sy+1,12,10,'#f4ede0');rect(ctx,sx+5,sy+2,4,8,'#d9574f');rect(ctx,sx+3,sy+4,8,4,'#d9574f')}
 if(b.kind==='shop'){const sx=x+w/2-10,sy=roofY+rh-11;rect(ctx,sx,sy,20,12,'#3c2a22');rect(ctx,sx+1,sy+1,18,10,'#3f6f9e');rect(ctx,sx+7,sy+3,6,6,'#f0c45c');rect(ctx,sx+8,sy+4,4,4,'#c8952f');rect(ctx,sx+9,sy+5,2,2,'#f6dc8a');
  const ay=base-26;for(let i=0;i<w;i+=8){rect(ctx,x+i,ay,4,5,'#e9e2cf');rect(ctx,x+i+4,ay,4,5,'#c9573f')}}
}
const HERO_PAL={shirt:'#4b9d89',dark:'#294f56',trim:'#e8be70',hair:'#5d4035',hair2:'#8d6243',skin:'#e7bd94',arm:'#cda17d',pants:'#333f4d',pack:'#bc8b54'};
function drawPerson(x,y,dir,moving,walkTime,pal,small){
 const phase=moving?Math.floor(walkTime*9)%2:0,bob=moving?phase:0,back=dir==='up',side=dir==='left'||dir==='right';
 const k=small?3:0;
 rect(ctx,x-6,y-2,12,4,'#00000033');
 rect(ctx,x-4,y-4+phase,3,4,pal.pants);rect(ctx,x+1,y-4+(moving?1-phase:0),3,4,pal.pants);
 rect(ctx,x-5,y-12-bob+k,10,9-k,pal.dark||'#2c2c3a');rect(ctx,x-4,y-11-bob+k,8,6-k,pal.shirt);
 rect(ctx,x-6,y-10-bob+k,2,5-k,pal.arm||pal.skin);rect(ctx,x+4,y-10-bob+k,2,5-k,pal.arm||pal.skin);
 const hy=y-19-bob+k;
 rect(ctx,x-4,hy,8,8,back?pal.hair:pal.skin);rect(ctx,x-5,hy-2,10,5,pal.hair);rect(ctx,x-3,hy-3,6,3,pal.hair2||pal.hair);
 if(pal.hat){rect(ctx,x-7,hy-2,14,2,pal.hat);rect(ctx,x-4,hy-5,8,4,pal.hat);rect(ctx,x-4,hy-2,8,1,'#7a5a30')}
 if(!back){rect(ctx,x+(dir==='left'?-3:1),hy+3,1,2,'#303a3d');if(!side)rect(ctx,x-2,hy+3,1,2,'#303a3d');if(pal.beard)rect(ctx,x-3,hy+5,6,4,pal.hair)}
 if(back&&pal.pack){rect(ctx,x-3,y-11-bob,6,6,pal.pack);rect(ctx,x-2,y-10-bob,4,1,'#e0ad6d')}
 else if(!back)rect(ctx,x-5,y-12-bob+k,10,2,pal.trim);
}
function drawHero(){drawPerson(hero.x-camera.x,hero.y-camera.y,hero.dir,!!next,hero.walkTime,HERO_PAL)}
function npcFacing(n){
 const dx=hero.tx-n.x,dy=hero.ty-n.y;
 if(Math.abs(dx)+Math.abs(dy)>4)return n.dir;
 return Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
}
function bubble(x,y,text,color){
 const b=Math.round(Math.sin(last*0.006)*1.5);
 rect(ctx,x-4,y-10+b,9,9,'#1a2b25');rect(ctx,x-3,y-9+b,7,7,color);rect(ctx,x,y-1+b,2,2,'#1a2b25');
 ctx.fillStyle='#1a2b25';ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.fillText(text,x+1,y-3+b);
}
function drawNpc(n){
 const x=(n.x+.5)*TILE-camera.x,y=(n.y+.8)*TILE-camera.y,idle=Math.sin(last*0.003+n.x)>0.6?1:0;
 drawPerson(x,y-idle,npcFacing(n),false,0,{...n.pal,dark:'#2b2f3a',arm:n.pal.skin},n.small);
 const mark=MonsterUI.npcMarker(n.id);
 if(mark)bubble(x,y-(n.small?21:24),mark,mark==='!'?'#f8d36a':'#bfe3a3');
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
 return MWMonsters.wilds(MW,x0,y0,x1,y1,{boss:MonsterUI.bossActive()}).filter(mon=>!cooldowns.has(mon.key)&&!(mon.x===hero.tx&&mon.y===hero.ty&&!pendingAction));
}
function drawWild(mon){
 const p=wildPosition(mon),img=wildSprites.get(mon.species),size=mon.boss?34:22;
 if(mon.boss){const pulse=6+Math.sin(last*0.004)*2;ctx.fillStyle='#3a1f5a55';ctx.beginPath();ctx.ellipse(p.x,p.y-12,size*.55+pulse,size*.45+pulse,0,0,Math.PI*2);ctx.fill()}
 rect(ctx,p.x-size/2+4,p.y-2,size-8,3,'#00000038');
 if(img?.complete&&img.naturalWidth)ctx.drawImage(img,Math.round(p.x-size/2),Math.round(p.y-size),size,size);
 else{rect(ctx,p.x-6,p.y-12,12,9,'#e6b45e');rect(ctx,p.x-3,p.y-10,2,2,'#293d35');rect(ctx,p.x+2,p.y-10,2,2,'#293d35')}
 const sway=Math.round(Math.sin(last*0.008+mon.x)*1.2),gx=(mon.x+.5)*TILE-camera.x,gy=(mon.y+.95)*TILE-camera.y;
 for(const [ox,h,c] of [[-7,5,'#5e9a4f'],[-4,7,'#77b062'],[-1,4,'#5e9a4f'],[3,6,'#77b062'],[6,5,'#5e9a4f']]){rect(ctx,gx+ox+sway,gy-h,1,h,c);rect(ctx,gx+ox+1,gy-h+2,1,h-2,c)}
 if(mon.boss)bubble(p.x,p.y-size-2,'!','#d6a8ff');
}
function sparkles(x0,y0,x1,y1){
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  if(terrain(x,y)!==T.WATER)continue;const h=hash(x,y,8);if(h<.7)continue;
  const t=(last*0.0012+h*7)%3;if(t>1)continue;
  const sx=x*TILE-camera.x+2+Math.floor(h*9),sy=y*TILE-camera.y+3+Math.floor(hash(x,y,9)*10);
  rect(ctx,sx+Math.round(t*3),sy,t<.5?3:2,1,'#c8f0f2');if(t>.3&&t<.7)rect(ctx,sx+1+Math.round(t*3),sy-1,1,1,'#ffffff');
 }
}
function butterflies(x0,y0,x1,y1){
 for(let by=Math.floor(y0/6);by<=Math.floor(y1/6);by++)for(let bx=Math.floor(x0/6);bx<=Math.floor(x1/6);bx++){
  const h=hash(bx,by,90);if(h<.72)continue;const cx=bx*6+3,cy=by*6+3;if(terrain(cx,cy)!==T.GRASS)continue;
  const t=last*0.0007+h*40,x=(cx+.5)*TILE-camera.x+Math.sin(t*1.3)*22,y=(cy+.5)*TILE-camera.y+Math.sin(t*2.1)*10-14;
  const flap=Math.floor(last*0.02+h*9)%2,col=h>.9?'#f2c94c':h>.82?'#f4a6c0':'#ffffff';
  rect(ctx,x,y,1,3,'#3b3328');if(flap){rect(ctx,x-2,y,2,2,col);rect(ctx,x+1,y,2,2,col)}else{rect(ctx,x-1,y-1,1,3,col);rect(ctx,x+1,y-1,1,3,col)}
 }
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
 sparkles(x0,y0,x1,y1);
 for(const n of MW.npcs)if(n.x>=x0&&n.x<=x1&&n.y>=y0&&n.y<=y1)drawable.push({y:(n.y+.8)*TILE-camera.y,fn:()=>drawNpc(n)});
 for(const b of houses)if(b.x<x1+1&&b.x+b.w>x0&&b.y<y1+1&&b.y+b.h>y0)drawable.push({y:(b.y+b.h)*TILE-camera.y,fn:()=>house(b)});
 for(const mon of visibleWilds())drawable.push({y:wildPosition(mon).y,fn:()=>drawWild(mon)});
 drawable.push({y:hero.y-camera.y,fn:drawHero});drawable.sort((a,b)=>a.y-b.y).forEach(d=>d.fn());
 butterflies(x0,y0,x1,y1);
}
function resize(){const r=canvas.getBoundingClientRect();scale=r.width<600?2:2.5;vw=Math.max(1,Math.round(r.width/scale));vh=Math.max(1,Math.round(r.height/scale));canvas.width=vw;canvas.height=vh;ctx.imageSmoothingEnabled=false;follow();draw()}
function follow(){camera.x=Math.round(Math.max(0,Math.min(worldPixels-vw,hero.x-vw/2)));camera.y=Math.round(Math.max(0,Math.min(worldPixels-vh,hero.y-vh/2)))}
function say(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2000)}
function save(){try{localStorage.setItem('mw-v1',JSON.stringify({x:hero.tx,y:hero.ty}))}catch{}}
const HEAL=houses.find(b=>b.kind==='heal');
function adjacentTo(x,y){
 const options=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>({x:x+dx,y:y+dy})).filter(p=>walk(p.x,p.y));
 const o=next||{x:hero.tx,y:hero.ty};
 options.sort((a,b)=>(Math.abs(a.x-o.x)+Math.abs(a.y-o.y))-(Math.abs(b.x-o.x)+Math.abs(b.y-o.y)));
 return options[0]||null;
}
function move(tx,ty,action=null){
 if(MonsterUI.busy())return;
 const origin=next||{x:hero.tx,y:hero.ty};const p=path(origin.x,origin.y,tx,ty);
 if(p===null){say('Kein begehbarer Weg gefunden.');return}
 pendingAction=action?{...action,x:p.length?p[p.length-1].x:origin.x,y:p.length?p[p.length-1].y:origin.y}:null;
 route=p;marker=p.length?p[p.length-1]:next;
 if(!next&&!route.length){marker=null;if(pendingAction)runAction();}
}
function face(x,y){const dx=x-hero.tx,dy=y-hero.ty;if(dx||dy)hero.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}
function runAction(){
 const a=pendingAction;pendingAction=null;route=[];next=null;marker=null;
 if(!a)return;
 if(a.type==='wild'){MonsterUI.startEncounter(a.mon,region(a.mon.x,a.mon.y));}
 else if(a.type==='npc'){face(a.npc.x,a.npc.y);MonsterUI.talk(a.npc.id);}
 else if(a.type==='door'){hero.dir='up';MonsterUI.openBuilding(a.house.kind);}
}
function interactNpc(n){const spot=adjacentTo(n.x,n.y);if(!spot){say('Hier kommst du nicht hin.');return}move(spot.x,spot.y,{type:'npc',npc:n})}
function enterHouse(b){move(b.door.x,b.door.y,{type:'door',house:b})}
function teleport(x,y){route=[];next=null;marker=null;pendingAction=null;hero.tx=x;hero.ty=y;hero.x=(x+.5)*TILE;hero.y=(y+.5)*TILE;hero.dir='up';save();$('region').textContent=region(x,y);$('coords').textContent=x+' / '+y;follow()}
function update(dt){
 if(MonsterUI.busy()){follow();return;}
 let remaining=dt*54;
 while(remaining>0){
 if(!next){next=route.shift()||null;if(!next){marker=null;break}}
 const dx=(next.x+.5)*TILE-hero.x,dy=(next.y+.5)*TILE-hero.y,d=Math.hypot(dx,dy);
 if(d>0.001){hero.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');hero.walkTime+=Math.min(remaining,d)/54}
 if(d<=remaining){hero.x=(next.x+.5)*TILE;hero.y=(next.y+.5)*TILE;hero.tx=next.x;hero.ty=next.y;next=null;remaining-=d;save();$('region').textContent=region(hero.tx,hero.ty);$('coords').textContent=hero.tx+' / '+hero.ty;if(!$('mapPanel').hidden)drawMap();if(pendingAction&&!route.length&&hero.tx===pendingAction.x&&hero.ty===pendingAction.y){runAction();break}}
 else{hero.x+=dx/d*remaining;hero.y+=dy/d*remaining;remaining=0}
 }
 follow();
}
function frame(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(frame)}
canvas.addEventListener('pointerdown',e=>{
 if(MonsterUI.busy()||(e.button!==0&&e.pointerType==='mouse'))return;
 const r=canvas.getBoundingClientRect(),px=(e.clientX-r.left)*vw/r.width,py=(e.clientY-r.top)*vh/r.height;
 let selected=null,dist=Infinity;
 for(const mon of visibleWilds()){const p=wildPosition(mon),d=Math.hypot(px-p.x,py-(p.y-(mon.boss?16:9)));if(d<(mon.boss?22:15)&&d<dist){selected=mon;dist=d}}
 if(selected){move(selected.x,selected.y,{type:'wild',mon:selected});return}
 for(const n of MW.npcs){const nx=(n.x+.5)*TILE-camera.x,ny=(n.y+.8)*TILE-camera.y;if(Math.abs(px-nx)<10&&py>ny-26&&py<ny+3){interactNpc(n);return}}
 const tx=Math.floor((px+camera.x)/TILE),ty=Math.floor((py+camera.y)/TILE),c=cell(tx,ty);
 if(c.object==='house'&&c.house.kind){enterHouse(c.house);return}
 const roof=houses.find(b=>b.kind&&tx>=b.x&&tx<b.x+b.w&&ty>=b.y-1&&ty<b.y);if(roof){enterHouse(roof);return}
 move(tx,ty);
});
$('home').addEventListener('click',()=>{if(MonsterUI.busy())return;enterHouse(HEAL);if(hero.tx!==HEAL.door.x||hero.ty!==HEAL.door.y)say('Auf zum Heilhaus!')});
window.addEventListener('keydown',e=>{if(MonsterUI.busy())return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();const p=next||{x:hero.tx,y:hero.ty};move(p.x+d[0],p.y+d[1])}});
const mapBase=document.createElement('canvas');mapBase.width=mapBase.height=SIZE;let mc=mapBase.getContext('2d');
for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const c=cell(x,y);rect(mc,x,y,1,1,c.object==='tree'||c.object==='pine'?'#345e43':c.object==='house'?'#a16c4e':colors[c.t])}
function drawMap(){let c=$('map').getContext('2d');c.drawImage(mapBase,0,0);rect(c,109,125,5,5,'#f1c47b');if(MonsterUI.bossActive()){const B=MWMonsters.BOSS;rect(c,B.x-3,B.y-3,7,7,'#1d0f2c');rect(c,B.x-2,B.y-2,5,5,'#b884ff')}rect(c,hero.tx-2,hero.ty-2,5,5,'#263831');rect(c,hero.tx-1,hero.ty-1,3,3,'#fff1a7')}
function toggleMap(show){$('mapPanel').hidden=!show;$('mapToggle').setAttribute('aria-expanded',String(show));if(show)drawMap()}
$('mapToggle').addEventListener('click',()=>toggleMap($('mapPanel').hidden));$('mapClose').addEventListener('click',()=>toggleMap(false));
window.addEventListener('resize',resize);window.addEventListener('pagehide',save);
$('region').textContent=region(hero.tx,hero.ty);$('coords').textContent=hero.tx+' / '+hero.ty;
MonsterUI.init({
 onStarter:name=>say(name+' begleitet dich! Sprich mit Ruben (!).'),
 onEncounterEnd:(mon,outcome)=>cooldowns.set(mon.key,Date.now()+(outcome==='flee'?12000:mon.boss?4000:60000)),
 onDefeat:()=>{teleport(HEAL.door.x,HEAL.door.y);say('Lina hat dein Team im Heilhaus versorgt.');},
 say
});
resize();requestAnimationFrame(frame);
})();
