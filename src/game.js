(() => {
'use strict';
/* Zoomen mit zwei Fingern und Doppeltippen verhindern (iOS ignoriert user-scalable=no) */
for(const ev of ['gesturestart','gesturechange','gestureend'])document.addEventListener?.(ev,e=>e.preventDefault(),{passive:false});
document.addEventListener?.('touchmove',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
const {SIZE,CHUNK,TILE,START,T,houses,hash,terrain,cell,walk,path,region}=MW;
const S=MWShadowCity;
const L=MWLegends,legendState=()=>L.state(MonsterUI.getState());
const F=MWFrontiers,frontierState=()=>F.state(MonsterUI.getState());
const coordText=(x,y)=>MW.isCave(x,y)?'':x+' / '+y;
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false});
// Draw at twice the logical world resolution; navigation still uses the original tile grid.
const WORLD_DETAIL=2;
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||false;
const lifeTime=()=>reducedMotion?0:last;
let footprints=[];
let healerTravel=null;
const TRAVEL_SWITCH=360,TRAVEL_REVEAL=410,TRAVEL_END=800;
let vw=1,vh=1,scale=2,camera={x:0,y:0},last=0,toastTimer,route=[],next=null,marker=null;
MW.setVillageStages(frontierState().villages);
MWAdventure.syncBridges(MonsterUI.getState().adventure);
const saved=(()=>{try{const p=JSON.parse(localStorage.getItem('mw-v1'));if(p&&walk(p.x,p.y))return p;const b=p&&cell(p.x,p.y).house;if((b?.kind==='tavern'||b?.kind==='collector'||b?.kind==='fruitshop')&&walk(b.door.x,b.door.y))return {...p,x:b.door.x,y:b.door.y,interior:null};return START}catch{return START}})();
const hero={x:(saved.x+.5)*TILE,y:(saved.y+.5)*TILE,tx:saved.x,ty:saved.y,dir:'down',walkTime:0};
let scanKey='',scanItems=[],scanSparks=[],scanPuddles=[];
let waterLayer=false;const WATER_PAD=2;let waterView={cv:null,step:-1,x0:0,y0:0,w:0,h:0,any:false};
const TREE_SWAY_KEY='mw-treesway-v1';let treeSway=(()=>{try{return localStorage.getItem(TREE_SWAY_KEY)==='on';}catch{return false;}})(); // Grundeinstellung: still (spart Leistung)
const treeChunks=new Map();let treeChunkSig='';
const chunkCache=new Map();let terrainHD=false,terrainDetailHD=false,terrainPropsHD=false,grassArtHD=0,visitedKey='',indoor=null;
const wildSprites=new Map(),cooldowns=new Map();let pendingAction=null;
function wildSprite(id){if(MWMonsters.SPECIES[id]?.atlas!==undefined)return MWMonsterArt.canvas(id);if(!wildSprites.has(id)){const img=new Image();img.src='assets/monsters/'+id+'.png';window.MWRetryImg?.(img);wildSprites.set(id,img);}return wildSprites.get(id);}
const shinySprites=new Map(),mountShinySprites=new Map();
// Filter only the monster artwork when reducing its original 64/96px texture.
 // Terrain, text and UI retain their crisp original pixel grid.
function drawWeedmonSprite(img,x,y,size){
 const smoothing=ctx.imageSmoothingEnabled,quality=ctx.imageSmoothingQuality;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(img,x,y,size,size);
 ctx.imageSmoothingEnabled=smoothing;ctx.imageSmoothingQuality=quality||'low';
}
function wildSize(mon){const sp=MWMonsters.SPECIES[mon.species];return mon.boss?36:sp.legendary?44:sp.elite||mon.bounty?32:25;}
function companionSize(mon){const sp=MWMonsters.SPECIES[mon.species];return sp.legendary?34:sp.elite?26:21;}
function shinySprite(id){
 if(id==='mx1454')return tintShinySprite(id,wildSprite(id),shinySprites,256);
 if(shinySprites.has(id))return shinySprites.get(id);
 return tintShinySprite(id,wildSprite(id),shinySprites,256);
}
function tintShinySprite(id,img,cache,limit){
 if(id==='mx1454'&&img&&img===MWMonsterArt.photoCanvas(id))id+=':photo';
 if(cache.has(id))return cache.get(id);
 if(!img||(!img.getContext&&(!img.complete||!img.naturalWidth)))return null;
 const n=Math.min(96,img.naturalWidth||img.width||64),c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.drawImage(img,0,0,n,n);
 try{const d=g.getImageData(0,0,n,n),p=d.data;for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const r=p[i],gg=p[i+1],b=p[i+2];p[i]=Math.min(255,b*0.9+gg*0.25);p[i+1]=Math.min(255,r*0.75+40);p[i+2]=Math.min(255,gg*0.9+r*0.2)}g.putImageData(d,0,0);}catch{}
 cache.set(id,c);if(cache.size>limit)cache.delete(cache.keys().next().value);return c;
}
/* Spielzeit: 1 echte Minute = 1 Spielstunde */
function gameHour(){return (Date.now()/60000)%24;}
function darkness(){const h=gameHour();if(h>=21||h<4)return .55;if(h>=18)return (h-18)/3*.55;if(h<7)return (7-h)/3*.55;return 0;}
function isNight(){const h=gameHour();return h>=20||h<5;}
function weatherAt(x,y,t=Date.now()){
 if(MW.isCave(x,y))return '';
 const slot=Math.floor(t/240000),h=hash(Math.floor(x/160)+slot*31,Math.floor(y/160),990),z=zone(x,y);
 if(snowy(z))return h<0.4?'Schnee':'';
 if(z==='Wüste'||z==='Vulkanland'||z==='ash')return '';
 return h<0.18?'Regen':h<0.28?'Gewitter':'';
}
const colors=['#73a65a','#c3a16c','#478c9d','#c5c38a','#aa7950','#7d7a74','#e0582a'];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
const ZONES={'':['#78aa60','#6c9e57','#73a45b','#83b66c','#628f50'],snow:['#eef4f8','#d9e6ee','#e4eef4','#ffffff','#bccfdc'],ash:['#a9865a','#93714a','#9e7c52','#c49a62','#7a5a3a'],
 Wald:['#5f9450','#558a48','#5a8f4c','#6aa35a','#4a7a40'],Tannenwald:['#5a8a62','#4f7f58','#55855d','#6a9a70','#44704c'],Schneefeld:['#eef4f8','#d9e6ee','#e4eef4','#ffffff','#bccfdc'],
 'Wüste':['#e3c98d','#d9bd7f','#dec386','#efd9a3','#c4a56a'],Vulkanland:['#6f5a4c','#645044','#6a5548','#80695a','#4e3e34'],Sumpf:['#5d7a4a','#536f42','#587546','#6b8a55','#46603a'],
 'Blütenwiese':['#8cbc64','#80b05a','#86b65f','#9cc874','#6e9a4e'],Bergland:['#8f9a78','#85906e','#8a9573','#a0aa88','#717b5e'],'Höhle':['#4a4552','#433e4a','#47424e','#56505e','#36323c']};
function zone(wx,wy){
 if(!MW.isHomeLook(wx,wy)){const b=cell(wx,wy).biome;return ZONES[b]?b:'';}
 const r=region(wx,wy+Math.floor(hash(wx,wy,11)*5)-2);return r==='Frosthang'?'snow':r==='Glutsenke'?'ash':'';
}
const snowy=z=>z==='snow'||z==='Schneefeld';
function invalidateTerrain(){chunkCache.clear();waterView.step=-1;treeChunks.clear();scanKey='';MWTerrainDetail.reset();}
function ground(c,x,y,wx,wy){
 const t=terrain(wx,wy), n=hash(wx,wy,5), zn=zone(wx,wy), z=ZONES[t===T.GRASS||t===T.ROCK?zn:''];
 if(terrainHD&&MWTerrainArt.drawWorld(c,t,zn,wx,wy,x,y,TILE)){
  if(terrainDetailHD&&MWTerrainDetail.base(c,t,zn,wx,wy,x,y,TILE,terrain))return;
  MWTerrainArt.drawTransitions(c,t,zn,wx,wy,x,y,TILE,terrain,zone);
  if(t===T.ROCK){
   if(terrainDetailHD&&MWTerrainDetail.cliff(c,zn,wx,wy,x,y,TILE,terrain))return;
   const cave=zn==='Höhle',snow=snowy(zn),up=terrain(wx,wy-1)!==T.ROCK,down=terrain(wx,wy+1)!==T.ROCK;
   if(up)rect(c,x,y,16,2,cave?'#9b93a03b':snow?'#ffffff8c':'#d7cdb04d');
   if(down){rect(c,x,y+12,16,4,cave?'#17141cb3':snow?'#73879a66':'#302a2666');rect(c,x,y+12,16,1,'#00000026');}
  }
  return;
 }
 if(t===T.ROCK){
  const cave=zn==='Höhle',snow=snowy(zn),up=terrain(wx,wy-1)!==T.ROCK,down=terrain(wx,wy+1)!==T.ROCK;
  const base=cave?'#2b2732':snow?'#c4ced6':zn==='Vulkanland'?'#5a4a42':'#7d7a74',dark=cave?'#1d1a22':snow?'#9aa8b4':zn==='Vulkanland'?'#3e322c':'#5f5c57',light=cave?'#3a3542':snow?'#ffffff':zn==='Vulkanland'?'#76625a':'#a19d95';
  rect(c,x,y,16,16,base);rect(c,x+2+Math.floor(n*8),y+3,5,3,light);rect(c,x+8,y+9+Math.floor(n*3),6,3,dark);
  if(up)rect(c,x,y,16,4,cave?'#3a3542':snow?'#ffffff':light);
  if(down){rect(c,x,y+11,16,5,dark);rect(c,x+3,y+12,1,4,base);rect(c,x+10,y+12,1,4,base)}
  return;
 }
 if(t===T.LAVA){rect(c,x,y,16,16,'#d4501f');rect(c,x+2+Math.floor(n*6),y+3,6,3,'#ff9a3c');rect(c,x+8,y+10,5,2,'#ffd36a');rect(c,x+1,y+12,4,2,'#a8361a');return;}
 rect(c,x,y,16,16,t===T.GRASS?(n>.66?z[0]:n<.27?z[1]:z[2]):t===T.WATER&&zn==='Höhle'?'#2c4f6a':colors[t]);
 if(t===T.GRASS){let xx=x+2+Math.floor(n*10),yy=y+3+Math.floor(hash(wx,wy,6)*9);rect(c,xx,yy,1,2,z[3]);rect(c,xx+2,yy-1,1,2,z[4]);if((zn==='ash'||zn==='Vulkanland')&&n>.93){rect(c,x+6,y+7,2,2,'#ff8a3a');rect(c,x+7,y+7,1,1,'#ffd36a')}if(zn==='Höhle'&&n>.9){rect(c,x+5,y+6,2,2,'#7f78a0')}}
 if(t===T.PATH){rect(c,x+3+Math.floor(n*7),y+4,2,1,'#d7bb84');rect(c,x+11,y+12,2,1,'#ab8b60')}
 if(t===T.WATER){rect(c,x+2+Math.floor(n*4),y+4,5,1,'#65abba');rect(c,x+9,y+12,4,1,'#38798d')}
 if(t===T.BRIDGE){rect(c,x,y,16,1,'#77553b');rect(c,x+3,y+3,12,1,'#c89a64');rect(c,x,y+14,16,2,'#76563f')}
}
function getChunk(cx,cy){
 let key=cx+','+cy, data=chunkCache.get(key);
 if(data){chunkCache.delete(key);chunkCache.set(key,data);return data}
 const detail=terrainHD?WORLD_DETAIL:1;let cv=document.createElement('canvas');cv.width=cv.height=CHUNK*TILE*detail;let c=cv.getContext('2d',{alpha:false});c.setTransform(detail,0,0,detail,0,0);c.imageSmoothingEnabled=false;
 for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++)ground(c,x*TILE,y*TILE,cx*CHUNK+x,cy*CHUNK+y);
 // Static grass is baked once into each terrain chunk, including a one-tile
 // border for tufts that overlap a neighbouring chunk. No per-frame sway.
 for(let y=-1;y<=CHUNK;y++)for(let x=-1;x<=CHUNK;x++){
  const wx=cx*CHUNK+x,wy=cy*CHUNK+y,wc=cell(wx,wy);
  if(wc.t!==T.GRASS||wc.object)continue;
  const z=!MW.isHomeLook(wx,wy)&&ZONES[wc.biome]?wc.biome:zone(wx,wy);
  MWLife.ground(c,wx,wy,x*TILE,y*TILE,0,'grass',z,ZONES[z]||ZONES['']);
 }
 chunkCache.set(key,cv);if(chunkCache.size>(terrainHD?16:24))chunkCache.delete(chunkCache.keys().next().value);
 return cv;
}
function tree(x,y,pine,variant){
 rect(ctx,x-8,y-2,16,4,'#517b48');rect(ctx,x-2,y-8,4,10,'#78553e');rect(ctx,x-1,y-7,1,8,'#b08151');
 const drift=Math.round(MWLife.wind(lifeTime(),x+camera.x,y+camera.y)*1.8);x+=drift;
 if(pine){
  for(let i=0;i<3;i++){let w=10+i*5,yy=y-27+i*7;rect(ctx,x-w/2,yy+4,w,6,'#244b42');rect(ctx,x-w/2+2,yy+2,w-4,6,'#326b4b');rect(ctx,x-w/2+4,yy,w-8,5,'#4e8d55');rect(ctx,x-w/2+5,yy+1,Math.max(2,w/3),1,'#76a96a');rect(ctx,x+w/2-5,yy+5,3,1,'#285740')}
 }else{
  rect(ctx,x-12,y-19,24,12,'#2d5840');rect(ctx,x-9,y-24,18,18,'#356f46');rect(ctx,x-11,y-20,20,10,'#4a8b4e');rect(ctx,x-6,y-27,12,13,'#5e9d55');rect(ctx,x-8,y-21,6,6,'#75ae61');rect(ctx,x+3,y-17,7,5,'#3a7545');rect(ctx,x-5,y-25,5,2,'#82b26c');rect(ctx,x+2,y-23,4,2,'#6ba760');rect(ctx,x-10,y-14,4,2,'#387247');if(variant>.65){rect(ctx,x-5,y-17,2,2,'#f1ac58');rect(ctx,x+6,y-12,2,2,'#e9ad58')}
 }
}
function snowcap(x,y,pine){x+=Math.round(MWLife.wind(lifeTime(),x+camera.x,y+camera.y)*1.8);if(pine){rect(ctx,x-2,y-27,4,2,'#ffffff');rect(ctx,x-4,y-20,8,2,'#f2f7fb');rect(ctx,x-6,y-13,12,2,'#e6eff6')}else{rect(ctx,x-6,y-27,12,3,'#ffffff');rect(ctx,x-9,y-24,6,2,'#eef5fa');rect(ctx,x+4,y-23,5,2,'#e6eff6')}}
function cactus(x,y){rect(ctx,x-6,y-2,12,3,'#00000022');rect(ctx,x-2,y-18,5,18,'#3f8a4a');rect(ctx,x-1,y-17,1,16,'#6cbf6a');rect(ctx,x-7,y-12,4,3,'#3f8a4a');rect(ctx,x-7,y-16,3,6,'#3f8a4a');rect(ctx,x+4,y-10,4,3,'#3f8a4a');rect(ctx,x+6,y-14,3,6,'#3f8a4a');rect(ctx,x,y-20,2,2,'#f28ab0')}
function deadtree(x,y){rect(ctx,x-6,y-2,12,3,'#00000033');rect(ctx,x-2,y-20,4,20,'#3b2e28');rect(ctx,x-8,y-16,7,2,'#3b2e28');rect(ctx,x+2,y-13,7,2,'#3b2e28');rect(ctx,x-8,y-19,2,4,'#3b2e28');rect(ctx,x+7,y-17,2,5,'#3b2e28')}
function swamptree(x,y){rect(ctx,x-9,y-2,18,4,'#3a5232');rect(ctx,x-3,y-12,6,12,'#4a3a2c');rect(ctx,x-12,y-22,24,12,'#3f6a3c');rect(ctx,x-9,y-26,18,8,'#4f7c46');for(const ox of [-10,-4,3,9])rect(ctx,x+ox,y-11,1,7,'#6f9a5a')}
// All five vegetation objects share the HD setting; classic art is also the
// loading/error fallback. The original ground anchor and depth sort are kept.
const TREE_OBJECTS=new Set(['tree','pine','deadtree','swamptree','cactus']);
function drawTreeObject(kind,wx,wy,x,y){
 const z=zone(wx,wy),sway=reducedMotion?0:MWLife.wind(lifeTime(),x+camera.x,y+camera.y)*.035;
 if(MWTreeArt.draw(ctx,kind,z,wx,wy,x,y,sway))return true;
 if(kind==='tree'||kind==='pine'){tree(x,y,kind==='pine',hash(wx,wy,4));if(snowy(z))snowcap(x,y,kind==='pine');}
 else if(kind==='deadtree')deadtree(x,y);
 else if(kind==='swamptree')swamptree(x,y);
 else if(kind==='cactus')cactus(x,y);
 return false;
}
function reed(x,y,v){for(const ox of [-3,0,3]){rect(ctx,x+ox,y-8-(ox===0?3:0),1,9,'#6b8a3a');}rect(ctx,x-1,y-12-(v>.5?2:0),2,4,'#7a5232')}
function bones(x,y){rect(ctx,x-4,y-3,8,2,'#efe6d2');rect(ctx,x-5,y-4,2,4,'#efe6d2');rect(ctx,x+3,y-4,2,4,'#efe6d2')}
function crystal(x,y,v){const c=v>.5?['#9ad8ff','#d8f3ff','#4f8fd0']:['#d4a6ff','#f1e0ff','#8a5fd0'];rect(ctx,x-7,y-2,14,3,'#00000044');rect(ctx,x-3,y-16,6,15,c[0]);rect(ctx,x-1,y-15,2,12,c[1]);rect(ctx,x-7,y-9,4,8,c[2]);rect(ctx,x+3,y-11,4,10,c[0]);const g=Math.sin(last*0.004+v*9)>.7;if(g)rect(ctx,x-1,y-18,2,2,'#ffffff')}
function chest(x,y,open){rect(ctx,x-8,y-2,16,3,'#00000044');rect(ctx,x-7,y-11,14,10,'#7a4a24');rect(ctx,x-6,y-10,12,8,'#a5652f');rect(ctx,x-7,y-7,14,2,'#e0b04a');if(open){rect(ctx,x-7,y-16,14,5,'#5a3418');rect(ctx,x-5,y-12,10,2,'#ffe28a')}else{rect(ctx,x-7,y-14,14,4,'#8a5428');rect(ctx,x-1,y-8,2,3,'#ffe28a');if(Math.sin(last*0.006)>.6)rect(ctx,x+5,y-15,2,2,'#ffffff')}}
function caveMouth(x,y){rect(ctx,x-8,y-15,16,15,'#1a1620');rect(ctx,x-6,y-17,12,3,'#1a1620');rect(ctx,x-9,y-15,2,15,'#4a4540');rect(ctx,x+7,y-15,2,15,'#4a4540');rect(ctx,x-7,y-18,14,2,'#4a4540');rect(ctx,x-4,y-5,8,4,'#2a2430')}
function caveExit(x,y){const a=0.25+Math.sin(last*0.003)*0.08;ctx.fillStyle='rgba(255,240,190,'+a+')';ctx.fillRect(Math.round(x-9),Math.round(y-40),18,40);rect(ctx,x-5,y-14,2,14,'#8a6a3a');rect(ctx,x+3,y-14,2,14,'#8a6a3a');for(let i=0;i<4;i++)rect(ctx,x-5,y-13+i*4,10,1,'#b08a4a')}
function stairsDown(x,y){rect(ctx,x-8,y-13,16,14,'#141118');for(let i=0;i<4;i++)rect(ctx,x-7+i,y-12+i*3,14-i*2,2,'#4a4356');rect(ctx,x-1,y-17,2,3,'#ffe28a');}
function well(x,y){rect(ctx,x-8,y-2,16,3,'#00000033');rect(ctx,x-7,y-9,14,8,'#8a8a90');rect(ctx,x-5,y-8,10,3,'#3a6a8a');rect(ctx,x-7,y-19,2,10,'#6b4a30');rect(ctx,x+5,y-19,2,10,'#6b4a30');rect(ctx,x-9,y-21,18,3,'#a8553a')}
function flower(x,y,v){const sway=Math.round(MWLife.wind(lifeTime(),x+camera.x,y+camera.y));rect(ctx,x,y-2,1,3,'#4d8845');rect(ctx,x+sway-1,y-4,3,2,v>.5?'#f7d8aa':'#efb3bf');rect(ctx,x+sway,y-4,1,1,'#fbeb86')}
function rock(x,y){rect(ctx,x-5,y-2,11,3,'#537948');rect(ctx,x-5,y-6,10,6,'#6d8078');rect(ctx,x-3,y-8,6,4,'#a4afa0');rect(ctx,x-5,y-5,3,3,'#89998f')}
const PROP_SIZES={flower:9,rock:14,reed:17,bones:13,cave:28,exit:22,up:22,down:18,well:26,crystal:22,chest:18};
function drawWorldProp(kind,wx,wy,x,y){
 const z=zone(wx,wy),v=hash(wx,wy,7),open=kind==='chest'&&MonsterUI.chestOpened(cell(wx,wy).chest);
 const id=kind==='chest'?(open?'chest-open':'chest-closed'):kind==='down'?'stairs-down':kind==='exit'||kind==='up'?'stairs-up':MWWorldArt.variant(kind,z,wx,wy);
 let size=PROP_SIZES[kind];
 if(kind==='flower'||kind==='rock'||kind==='reed')size*=.88+.24*v;
 if(MWWorldArt.draw(ctx,id,x,y,size)){
  if(kind==='exit'||kind==='up')MWWorldArt.glow(ctx,x,y-14,18,.38);
  if(kind==='crystal'&&Math.sin(last*.004+v*9)>.7)MWWorldArt.glow(ctx,x,y-12,7,.25);
  return true;
 }
 if(kind==='flower')flower(x,y,v);
 else if(kind==='reed')reed(x,y,v);
 else if(kind==='bones')bones(x,y);
 else if(kind==='rock')rock(x,y);
 else if(kind==='cave')caveMouth(x,y);
 else if(kind==='exit'||kind==='up')caveExit(x,y);
 else if(kind==='down')stairsDown(x,y);
 else if(kind==='well')well(x,y);
 else if(kind==='crystal')crystal(x,y,v);
 else if(kind==='chest')chest(x,y,open);
 return false;
}

function tavernSign(x,y){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));
 rect(ctx,-19,-6,38,12,'#281923');rect(ctx,-18,-5,36,10,'#ffc471');rect(ctx,-17,-4,34,8,'#492535');
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 6px sans-serif';ctx.fillStyle='#ffeca5';ctx.fillText('♠ Kneipe',0,.5);ctx.restore();
}
function house(b){
 const hd=MWHouseArt.draw(ctx,b,camera,TILE);if(hd){if(b.kind==='tavern'){const g=MWHouseArt.geometry(b,camera,TILE);tavernSign(g.x+g.w/2,g.y+g.h*.54);}if(b.kind==='collector'){const g=MWHouseArt.geometry(b,camera,TILE);MWCollectorArt.sign(ctx,g.x+g.w/2,g.y+g.h*.57,g.w-6);}return hd;}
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
 if(b.kind==='arena'){const sx=x+w/2-11,sy=roofY+rh-13;rect(ctx,sx,sy,22,14,'#3c2a22');rect(ctx,sx+1,sy+1,20,12,'#2a2a3a');rect(ctx,sx+7,sy+2,8,8,'#f0c45c');rect(ctx,sx+9,sy+4,4,4,'#c8952f');rect(ctx,sx+8,sy+10,2,3,'#c9573f');rect(ctx,sx+12,sy+10,2,3,'#3f6f9e');for(let i=4;i<w-4;i+=10){rect(ctx,x+i,y-22,2,10,'#6b4a30');rect(ctx,x+i+2,y-22,6,4,i%20?'#c9573f':'#3f6f9e')}}
 if(b.kind==='tavern')tavernSign(x+w/2,base-29);
 if(b.kind==='collector')MWCollectorArt.sign(ctx,x+w/2,base-29,w);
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
 if(pal.long){const side=dir==='left'?1:dir==='right'?-1:0;rect(ctx,x-5,hy+1,2,8,pal.hair);rect(ctx,x+3,hy+1,2,8,pal.hair);if(back){rect(ctx,x-4,hy+2,8,9,pal.hair);rect(ctx,x-1,hy+10,2,3,pal.hair2)}else if(side){rect(ctx,x+side*5-1,hy,3,10,pal.hair)}rect(ctx,x-2,hy-4,4,2,'#e86a8a')}
 if(pal.hat){rect(ctx,x-7,hy-2,14,2,pal.hat);rect(ctx,x-4,hy-5,8,4,pal.hat);rect(ctx,x-4,hy-2,8,1,'#7a5a30')}
 if(!back){rect(ctx,x+(dir==='left'?-3:1),hy+3,1,2,'#303a3d');if(!side)rect(ctx,x-2,hy+3,1,2,'#303a3d');if(pal.beard)rect(ctx,x-3,hy+5,6,4,pal.hair)}
 if(back&&pal.pack){rect(ctx,x-3,y-11-bob,6,6,pal.pack);rect(ctx,x-2,y-10-bob,4,1,'#e0ad6d')}
 else if(!back)rect(ctx,x-5,y-12-bob+k,10,2,pal.trim);
}
const HEROINE_PAL={shirt:'#c25a7a',dark:'#5a2a44',trim:'#f2c46a',hair:'#8a4a2a',hair2:'#b0683a',skin:'#efc6a0',arm:'#e2b893',pants:'#3a3550',pack:'#8a6ab8',long:true};
/* Hero sprites: 3 directions, mirrored right, idle + two walk frames. */
const heroSprites=new Map(),HERO_FRAME_W=40,HERO_FRAME_H=56;
const PHOTO_KEY='mw-neon-photo-v1';
let photoMode=true,photoSheet,sideWalk;
try{photoMode=localStorage.getItem(PHOTO_KEY)!=='off';}catch{}
function setPhotoMode(on){
 photoMode=!!on;
 try{localStorage.setItem(PHOTO_KEY,on?'on':'off');}catch{}
}
function photoReady(key){
 if(!photoMode||key!=='neon-m')return false;
 if(!photoSheet){
  sideWalk=new Image();
  sideWalk.src='assets/heroes/neon-walk.webp';
  window.MWRetryImg?.(sideWalk);
  photoSheet=new Image();
  photoSheet.src='assets/heroes/neon-photo.webp';
  window.MWRetryImg?.(photoSheet);
 }
 return photoSheet.complete&&photoSheet.naturalWidth===384&&photoSheet.naturalHeight===576;
}
function drawHeroSprite(x,y,dir,moving,walkTime){
 const st=MonsterUI.getState(),gender=st.hero?.gender==='w'?'w':'m',id=MWMonsters.heroSkin(st),key=id+'-'+gender;
 if(!heroSprites.has(key)){const img=new Image();img.src=MWMonsters.skinAsset(id,gender);window.MWRetryImg?.(img);heroSprites.set(key,img);}
 const img=heroSprites.get(key),photo=photoReady(key);
 if(!photo&&(!img.complete||img.naturalWidth!==HERO_FRAME_W*3)){drawPerson(x,y,dir,moving,walkTime,gender==='w'?HEROINE_PAL:HERO_PAL);return;}
 const row=dir==='up'?1:dir==='left'||dir==='right'?2:0,
  frame=moving?[0,1,0,2][Math.floor(walkTime*10)%4]:0,w=20,h=28;
 rect(ctx,x-6,y-2,12,4,'#00000033');
 ctx.save();ctx.translate(Math.round(x),Math.round(y+1));if(dir==='right')ctx.scale(-1,1);
 if(photo){
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(row===2&&moving&&sideWalk.complete&&sideWalk.naturalWidth===384&&sideWalk.naturalHeight===576){
   // Each planted foot travels 12 world units in half a cycle.
   const step=Math.floor(walkTime*54*16/24)%16;
   ctx.drawImage(sideWalk,(step%4)*96,(step>>2)*144,96,144,-12,-35.5,24,36);
  }else ctx.drawImage(photoSheet,frame*128,row*192,128,192,-11,-33,22,33);
 }else ctx.drawImage(img,frame*HERO_FRAME_W,row*HERO_FRAME_H,HERO_FRAME_W,HERO_FRAME_H,-w/2,-h,w,h);ctx.restore();
}
/* ---------- Begleiter ---------- */
let trail=[];
function recordTrail(){const l=trail[trail.length-1];if(!l||Math.hypot(l.x-hero.x,l.y-hero.y)>=2)trail.push({x:hero.x,y:hero.y});if(trail.length>60)trail.shift();}
/* ---------- Reittiere: Reiten, Schwimmen, Fliegen ---------- */
let mount=null; // null | 'ride' | 'fly'
const mountBtn=$('mountBtn');
function mounts(){return MWMonsters.mountsOf(MonsterUI.getState());}
const onWater=(x,y)=>cell(x,y).t===T.WATER&&cell(x,y).blocked;
function moveMode(){if(mount==='fly')return 'fly';return mounts().swim?'swim':'walk';}
function speedFactor(){if(mount==='fly')return 2.4;if(onWater(hero.tx,hero.ty))return 1.4;return mount==='ride'?1.8:1;}
function riddenMon(){const m=mounts();if(mount==='fly')return m.fly;if(onWater(hero.tx,hero.ty))return m.swim;if(mount==='ride')return m.land;return null;}
function checkMount(){
 const m=mounts();
 if(mount==='ride'&&!m.land)mount=null;
 if(mount==='fly'&&(!m.fly||MW.isCave(hero.tx,hero.ty)))mount=null;
}
function mountOptions(){
 const m=mounts(),cave=MW.isCave(hero.tx,hero.ty),opts=[null];
 if(m.land)opts.push('ride');
 if(m.fly&&m.flyUnlocked&&!cave)opts.push('fly');
 return opts;
}
function updateMountBtn(){
 if(!mountBtn)return;if(indoor){mountBtn.hidden=true;return;}
 checkMount();
 const opts=mountOptions(),m=mounts(),busy=MonsterUI.busy()||camOn;
 const show=!busy&&(opts.length>1||mount);mountBtn.hidden=!show;if(!show)return;
 const nm=x=>x?(x.nick||MWMonsters.SPECIES[x.species].name):'';
 let label;
 if(mount==='fly')label='🛬 Landen';
 else if(mount==='ride')label=opts.includes('fly')?'🪽 Fliegen':'🚶 Absteigen';
 else label=opts.includes('ride')?'🐾 Reiten':'🪽 Fliegen';
 mountBtn.textContent=label;mountBtn.title=mount==='fly'?nm(m.fly):mount==='ride'?nm(m.land):'';
}
function toggleMount(){
 if(indoor||MonsterUI.busy())return;
 checkMount();const opts=mountOptions();
 const i=opts.indexOf(mount),nextMount=opts[(i+1)%opts.length];
 if(mount==='fly'&&nextMount!=='fly'){
  const here=next||{x:hero.tx,y:hero.ty};
  if(!MW.passable(here.x,here.y,mounts().swim?'swim':'walk')){say('Hier kannst du nicht landen – flieg über Land oder einen Weg.');return}
 }
 route=[];marker=null;pendingAction=null;
 const m=mounts(),nm=x=>x.nick||MWMonsters.SPECIES[x.species].name;
 mount=nextMount;fishing=null;trail=[];
 if(mount==='ride')say('Du reitest auf '+nm(m.land)+'. 🐾');
 else if(mount==='fly')say(nm(m.fly)+' hebt mit dir ab! 🪽');
 else say(onWater(hero.tx,hero.ty)?'Du schwimmst weiter.':'Du bist wieder zu Fuß unterwegs.');
 updateMountBtn();
}
mountBtn?.addEventListener('click',toggleMount);
// Each original side-view Weedmon has its own saddle position (x/y in sprite space).
// The same rider and mount transform keeps their movements perfectly synchronized.
const MOUNT_SEATS={
 hainfenn:[.56,.52],glutdrak:[.57,.49],glutkeiler:[.58,.48],rindenbaer:[.59,.43],
 felsbock:[.58,.48],raureiffuchs:[.57,.53],kieselkatz:[.58,.52],tannengroll:[.55,.47],
 brandmarder:[.56,.45],quarzgeweih:[.59,.48],gletscherluchs:[.60,.51],hagelhirsch:[.59,.53],
 blitzlaeufer:[.57,.49],nachtgalopp:[.57,.45],granitkoloss:[.57,.42],
 blubbon:[.56,.49],wellenhai:[.53,.39],gletscherrobbe:[.55,.45],kaiserpingeis:[.56,.43],
 flutkoala:[.56,.46],perlwyrm:[.56,.48],riffpanzer:[.58,.37],schollenwyrm:[.56,.48],
 sturmfalke:[.53,.50],funkenfalter:[.50,.49],fahnenwyrm:[.56,.50],
 prismagreif:[.55,.50],sonnenphoenix:[.56,.51],felswyvern:[.56,.50],
 polarwyrm:[.57,.54],donnerrabe:[.53,.49],kosmowacht:[.57,.47],
 moospanzer:[.59,.48],daemmerkrone:[.53,.49],minzspringer:[.59,.46],
 sturmwidder:[.58,.46],sumpftitan:[.58,.47],granitpanther:[.59,.51],
 sturmkaiserfalke:[.54,.48],frostjaeger:[.57,.48],eklipsenflatter:[.52,.46],
 korallenaxol:[.59,.48],waldurbaer:[.60,.43],gipfelbock:[.57,.48],lavadrakon:[.57,.49]
};
// All other mounts get a standard saddle by movement kind (swimmers sit lower in the water).
for(const [k,list] of Object.entries(MWMonsters.MOUNTS))for(const id of list)if(!MOUNT_SEATS[id])MOUNT_SEATS[id]=k==='swim'?[.56,.45]:k==='fly'?[.55,.50]:[.57,.48];
const RIDER_PALS={
 neon:['#151c25','#303f4b','#58717a','#111922','#4b8c84'],
 explorer:['#342a22','#674b30','#a77b45','#37251a','#ddbb76'],
 ranger:['#30221d','#5b3928','#9e6544','#271c1b','#d9a367']
};
let mountFace=1;
function drawSeatedRider(x,y,lean,swim){
 const st=MonsterUI.getState(),gender=st.hero?.gender==='w'?'w':'m',id=MWMonsters.heroSkin(st),key=id+'-'+gender;
 if(!heroSprites.has(key)){const img=new Image();img.src=MWMonsters.skinAsset(id,gender);window.MWRetryImg?.(img);heroSprites.set(key,img);}
 const img=heroSprites.get(key),pal=RIDER_PALS[id]||MWMonsters.HERO_SKINS[id]?.rider||RIDER_PALS.neon;
 const [outline,pants,light,boot,trim]=pal;
 ctx.save();ctx.translate(x,y);
 // A small saddle blanket follows the actual back, not the shadow or ground.
 if(!swim){
  rect(ctx,-6,-2,13,5,'#392820');rect(ctx,-5,-3,11,4,'#79503a');
  rect(ctx,-5,1,11,1,'#e1ba77');rect(ctx,3,2,2,3,'#49362c');
 }
 // Seated upper body: original skin/hair, cropped above the standing legs.
 ctx.save();ctx.translate(lean,0);
 if(photoReady(key)){
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(photoSheet,0,384,128,108,-11,-18,22,19);
 }else if(img.complete&&img.naturalWidth===HERO_FRAME_W*3){
  ctx.drawImage(img,0,2*HERO_FRAME_H,HERO_FRAME_W,39,-10,-20,20,19.5);
 }else{
  const fallback=gender==='w'?HEROINE_PAL:HERO_PAL;
  rect(ctx,-4,-18,8,7,fallback.hair);rect(ctx,-5,-15,6,6,fallback.skin);
  rect(ctx,-4,-10,8,10,fallback.shirt);rect(ctx,-5,-10,2,5,fallback.dark);
 }
 ctx.restore();
 // Bent thigh, knee, lower leg and boot on the visible flank.
 rect(ctx,-4,-2,8,5,outline);rect(ctx,-3,-1,6,3,pants);rect(ctx,-3,-1,4,1,light);
 rect(ctx,-5,1,4,6,outline);rect(ctx,-4,2,2,4,pants);
 rect(ctx,-6,6,6,2,boot);rect(ctx,-5,6,3,1,trim);
 ctx.restore();
}
function drawMounted(){
 const mon=riddenMon();if(!mon)return false;
 const high=MWHouseArt.mode()==='hd'?MWMonsterArt.mountCanvas?.(mon.species):null;
 const img=high?(mon.shiny?tintShinySprite(mon.species,high,mountShinySprites,8)||high:high):
  (mon.shiny&&shinySprite(mon.species))||wildSprite(mon.species);
 if(!img||!(img.getContext||(img.complete&&img.naturalWidth)))return false;
 const x=hero.x-camera.x,y=hero.y-camera.y,moving=!!next,fly=mount==='fly',swim=!fly&&onWater(hero.tx,hero.ty);
 const t=last*.001,step=hero.walkTime*10,phase=moving?step:t*2;
 if(hero.dir==='left')mountFace=1;else if(hero.dir==='right')mountFace=-1;
 const size=fly?48:swim?42:(mon.species==='granitkoloss'||mon.species==='tannengroll'?50:46);
 const lift=fly?19+Math.sin(t*3)*2.5:0,bob=fly?0:swim?Math.sin(t*3)*1.1:moving?Math.abs(Math.sin(phase))*2.2:Math.sin(phase)*.55;
 const top=y+5-lift-bob;
 const [sx,sy]=MOUNT_SEATS[mon.species]||[.56,.49];
 // Only one shadow, grounded beneath the complete mount-rider composition.
 ctx.save();ctx.beginPath();ctx.ellipse(x,y+3,fly?12:15,fly?3:4,0,0,Math.PI*2);
 ctx.fillStyle=fly?'#00000026':'#0000003c';ctx.fill();ctx.restore();drawMonAura(mon,x,top,size);
 ctx.save();ctx.translate(Math.round(x),Math.round(top));ctx.scale(mountFace,1);
 if(fly)ctx.rotate((moving?-.035:0)+Math.sin(t*3)*.035);
 else if(swim)ctx.rotate(Math.sin(t*3)*.025);
 else if(moving)ctx.rotate(Math.sin(phase)*.025);
 if(swim){ctx.save();ctx.beginPath();ctx.rect(-size/2-2,-size-4,size+4,size-2);ctx.clip();}
 drawWeedmonSprite(img,-size/2,-size,size);
 if(swim)ctx.restore();
 // As the mount rocks, the saddle and rider follow it together.
 drawSeatedRider((sx-.5)*size,(sy-1)*size,moving?-.7+Math.sin(phase)*.45:0,swim);
 ctx.restore();
 if(swim){const w=Math.sin(t*4)*2;rect(ctx,x-16+w,top-5,13,1,'#e8f6ff');rect(ctx,x+3-w,top-3,14,1,'#bfe6ff');}
 return true;
}
let friendSteps=0,emote=null;
function walkFriend(){MonsterUI.eggStep?.();if(++friendSteps<60)return;friendSteps=0;const m=MonsterUI.activeMon?.();if(m&&m.hp>0)MonsterUI.befriend(m,1);}
const EMOTES=['…','?','♪','♪','♥'];
function companionTap(c){
 const m=c.mon,t=MWMonsters.friendTier(m),n=MWMonsters.NATURES[MWMonsters.natureOf(m)];
 emote={text:EMOTES[t],until:last+1600};
 const extra={mutig:' Es will sofort weiterkämpfen!',vorsichtig:' Es schaut sich wachsam um.',lernbegierig:' Es mustert neugierig deine Umgebung.',verfressen:' Sein Magen knurrt laut.',anhaenglich:' Es will gar nicht mehr loslassen.',frech:' Es streckt dir die Zunge raus.',gelassen:' Es gähnt ganz entspannt.',glueckspilz:' Es scharrt neugierig im Boden.'}[MWMonsters.natureOf(m)];
 say(MonsterUI.name(m.species)+' ('+n.name+') '+MWMonsters.FRIEND_TIERS[t][2]+(t>=2?extra:''));
}
function companionPos(){
 if(mount||onWater(hero.tx,hero.ty))return null;
 const mon=MonsterUI.activeMon?.();if(!mon||trail.length<2)return null;
 let need=18,i=trail.length-1,px=hero.x,py=hero.y;
 while(i>=0){const t=trail[i],d=Math.hypot(px-t.x,py-t.y);if(d>=need){const f=need/d;return {x:px+(t.x-px)*f,y:py+(t.y-py)*f,mon,dx:hero.x-(px+(t.x-px)*f)};}need-=d;px=t.x;py=t.y;i--;}
 const t=trail[0];return {x:t.x,y:t.y,mon,dx:hero.x-t.x};
}
let compFace=1;
/* Die Aura gehört dem einzelnen Weedmon; keine Kampfwerte, nur ein leichter Canvas-Effekt. */
function drawMonAura(mon,x,y,size){
 const aura=MWMonsters.auraFor(MonsterUI.getState(),mon);if(!aura)return;
 const t=lifeTime()*.002+mon.id*.73,r=size*.43;
 ctx.save();ctx.globalAlpha=.46;ctx.strokeStyle=aura.color;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y-2,r,size*.13,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.86;
 for(let i=0;i<6;i++){
  const angle=t+i*Math.PI/3,px=x+Math.cos(angle)*r,py=y-size*(.25+.28*(1+Math.sin(angle*1.6+i)));
  ctx.fillStyle=i%2?aura.accent:aura.color;ctx.strokeStyle=ctx.fillStyle;
  if(aura.kind==='bolt'){ctx.beginPath();ctx.moveTo(px,py-4);ctx.lineTo(px-3,py);ctx.lineTo(px+1,py);ctx.lineTo(px-1,py+4);ctx.stroke();}
  else if(aura.kind==='frost'||aura.kind==='emerald'){ctx.beginPath();ctx.moveTo(px,py-3);ctx.lineTo(px+2.5,py);ctx.lineTo(px,py+3);ctx.lineTo(px-2.5,py);ctx.closePath();ctx.fill();}
  else if(aura.kind==='galaxy'||aura.kind==='solar'){const rr=i%2?2:1.2;ctx.fillRect(Math.round(px-rr),Math.round(py),rr*2+1,1);ctx.fillRect(Math.round(px),Math.round(py-rr),1,rr*2+1);}
  else if(aura.kind==='flame'){const dy=((t+i*.35)%1+1)%1*size*.35;ctx.beginPath();ctx.moveTo(px,py-dy-4);ctx.lineTo(px+2,py-dy+1);ctx.lineTo(px-2,py-dy+1);ctx.closePath();ctx.fill();}
  else{ctx.globalAlpha=.25+.3*Math.sin(angle)**2;ctx.beginPath();ctx.ellipse(px,py,3.8,2.4,angle,0,Math.PI*2);ctx.fill();}
 }
 ctx.restore();
}
function drawCompanion(c){
 const img=(c.mon.shiny&&shinySprite(c.mon.species))||wildSprite(c.mon.species);if(!img)return;
 if(Math.abs(c.dx)>2)compFace=c.dx>0?-1:1;
 const moving=!!next,b=moving?Math.abs(Math.sin(last*0.018))*3:Math.abs(Math.sin(last*0.004))*1.5,x=c.x-camera.x,y=c.y-camera.y,size=companionSize(c.mon);
 rect(ctx,x-6,y+2,12,3,'#00000033');drawMonAura(c.mon,x,y+4-b,size);
 if(img.getContext||(img.complete&&img.naturalWidth)){ctx.save();ctx.translate(Math.round(x),Math.round(y+4-b));ctx.scale(compFace,1);drawWeedmonSprite(img,-size/2,-size,size);ctx.restore();}
 const t=MWMonsters.friendTier(c.mon);
 if(!emote&&!moving&&t>=3&&Math.sin(last*0.0011+c.mon.id)>0.995)emote={text:'♥',until:last+1400};
 if(emote){if(last>emote.until)emote=null;else bubble(x,y-size+1,emote.text,emote.text==='♥'?'#ff9fb5':'#cfe8ff');}
}
/* ---------- Trainer und Story-Gegner ---------- */
const actorCache=new Map();
function actorsIn(x0,y0,x1,y1){
 const st=MonsterUI.getState(),out=[];
 for(const t of MW.trainersIn(x0,y0,x1,y1)){let a=actorCache.get(t.key);if(!a){a={...MWMonsters.roadTrainer(t,Math.max(3,levelHere(t.x,t.y)+1)),x:t.x,y:t.y};actorCache.set(t.key,a);}out.push(a);}
 for(const a of MonsterUI.storyActors(x0,y0,x1,y1))out.push(a);
 for(const a of out){a.beaten=st.beaten.includes(a.key);a.nemesisReady=a.kind==='road'&&a.beaten&&legendState().nemeses.some(n=>n.key===a.key&&Date.now()>=n.next);}
 for(const a of nightMerchants(x0,y0,x1,y1))out.push(a);
 for(const a of blackMarkets(x0,y0,x1,y1))if(!out.some(b=>b.x===a.x&&b.y===a.y))out.push(a);
 for(const a of out)patrol(a);
 for(const a of travelersIn(x0,y0,x1,y1))out.push(a);
 return out;
}
/* Geheimnisvoller Händler: erscheint nachts zufällig in Dörfern, Städten und manchmal in Sonnenruh */
const NOX_PAL={shirt:'#3b2a5c',trim:'#c9a6ff',hair:'#1d1530',skin:'#c9b3d9',pants:'#241a38',hat:'#2a1d44'};
function nightIndex(){return Math.floor((Date.now()/60000+4)/24);}
function nightMerchants(x0,y0,x1,y1){
 if(!isNight()||MW.isCave(hero.tx,hero.ty))return [];
 const n=nightIndex(),out=[],add=(key,x,y,label)=>{if(x>=x0&&x<=x1&&y>=y0&&y<=y1&&walk(x,y))out.push({key:'nox@'+key,kind:'nightshop',name:'Wanderer Nox',pal:NOX_PAL,x,y,beaten:true,town:label});};
 if(hash(n,7,771)<0.5)add('home',106,131,'Sonnenruh');
 for(let cj=Math.floor(y0/MW.CELL);cj<=Math.floor(y1/MW.CELL);cj++)for(let ci=Math.floor(x0/MW.CELL);ci<=Math.floor(x1/MW.CELL);ci++){
  const s=MW.settlement(ci,cj);if(!s||hash(ci*31+n,cj,772)>0.45)continue;
  const h=s.npcs.find(p=>p.role==='healer');if(!h)continue;
  for(const [dx,dy] of [[2,1],[-2,1],[3,0],[-3,0],[0,2]]){const x=h.x+dx,y=h.y+dy;if(walk(x,y)&&!s.npcs.some(p=>p.x===x&&p.y===y)){add(s.key,x,y,s.label);break;}}
 }
 return out;
}
/* Vesper's hidden night market: a fixed clue in Sonnenruh and rotating city alleys. */
const MARKET_PAL={shirt:'#252238',trim:'#d7ac70',hair:'#332641',skin:'#a98b78',pants:'#191a29',hat:'#252238'};
function blackMarkets(x0,y0,x1,y1,now=Date.now()){
 const st=MonsterUI.getState(),n=MWMonsters.marketNight(now);if(n===null||MWMonsters.badgeCount(st)<MWMonsters.MARKET_BADGES||MW.isCave(hero.tx,hero.ty))return [];
 const out=[],add=(key,x,y,label)=>{if(x>=x0&&x<=x1&&y>=y0&&y<=y1&&walk(x,y))out.push({key:'vesper@'+key,kind:'blackmarket',name:'Vesper',pal:MARKET_PAL,x,y,beaten:true,town:label});};
 add('home',121,126,'Sonnenruh');
 for(let cj=Math.floor(y0/MW.CELL);cj<=Math.floor(y1/MW.CELL);cj++)for(let ci=Math.floor(x0/MW.CELL);ci<=Math.floor(x1/MW.CELL);ci++){
  const s=MW.settlement(ci,cj);if(!s||!s.town||hash(ci*17+n,cj,819)>.55)continue;const shop=s.npcs.find(p=>p.role==='merchant');if(!shop)continue;
  for(const [dx,dy] of [[3,2],[-3,2],[4,0],[0,3]]){const x=shop.x+dx,y=shop.y+dy;if(walk(x,y)&&!MW.cell(x,y).object&&!s.npcs.some(p=>p.x===x&&p.y===y)){add(s.key,x,y,s.label);break;}}
 }
 return out;
}

function drawNpcArt(n,x,y,dir,small=false){
 if(MWNpcArt.draw(ctx,n,x,y,dir))return;
 const pal=n.pal||{shirt:'#4c81ad',hair:'#765039',skin:'#e3bc95',pants:'#3b465b',trim:'#ddba86'};
 drawPerson(x,y,dir,false,0,{...pal,dark:'#2b2f3a',arm:pal.skin},small);
}
function drawActor(a){
 const x=(a.x+.5)*TILE-camera.x,y=(a.y+.8)*TILE-camera.y,dx=hero.tx-a.x,dy=hero.ty-a.y,near=Math.abs(dx)+Math.abs(dy)<=6;
 const dir=near?(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')):'down';
 if(a.kind==='blackmarket'){ctx.save();ctx.fillStyle='#bd853c55';ctx.beginPath();ctx.ellipse(x,y-10,13,16,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 if(a.kind==='nightshop'){const g=4+Math.sin(last*0.004)*2;ctx.fillStyle='#8f6bff33';ctx.beginPath();ctx.ellipse(x,y-12,11+g,15+g,0,0,Math.PI*2);ctx.fill();
  for(let i=0;i<3;i++){const t=last*0.002+i*2.1;rect(ctx,x+Math.cos(t)*12,y-18+Math.sin(t*1.3)*9,2,2,'#e6d8ff');}}
 const wdir=(a.kind==='traveler'||a.kind==='cart')?(near&&!a.moving?dir:a.dir):a.walkDir||dir;
 if(a.kind==='cart')drawCart(a,x,y);
 if(a.kind!=='nightshop')drawActorPet({...a,walkDir:wdir},x,y);
 drawNpcArt(a,x+(a.kind==='cart'?({right:-14,left:14}[a.dir]??10):0),y+(a.kind==='cart'?({down:-12,up:12}[a.dir]??0):0),wdir);
 if((a.kind==='traveler'||a.kind==='cart')&&near)bubble(x,y-29,a.kind==='cart'?'🪙':'…','#f0e0b0');
 if(a.kind==='nightshop'&&near)bubble(x,y-29,'?','#c9a6ff');
 if(a.kind==='blackmarket'&&near)bubble(x,y-29,'☾','#e9c289');
 if(a.nemesisReady&&near)bubble(x,y-30,'⚔','#ffd78b');
 if(!a.beaten&&near)bubble(x,y-29,'!',a.kind==='road'?'#ffb070':'#d6a8ff');
}
function checkSight(){
 if(indoor||MonsterUI.busy()||camOn||!MonsterUI.hasTeam())return;
 for(const a of actorsIn(hero.tx-4,hero.ty-4,hero.tx+4,hero.ty+4)){
  if(a.beaten)continue;const dx=a.x-hero.tx,dy=a.y-hero.ty;
  if((dx===0&&Math.abs(dy)<=3)||(dy===0&&Math.abs(dx)<=3)||(Math.abs(dx)+Math.abs(dy)<=2)){
   route=[];pendingAction=null;marker=null;face(a.x,a.y);say('!');
   setTimeout(()=>{if(!indoor&&!MonsterUI.busy())MonsterUI.challenge(a)},350);return true;
  }
 }
 return false;
}
/* ---------- Angeln ---------- */
let fishing=null;
const fishBtn=$('fishBtn');
function fishArea(){const c=cell(hero.tx,hero.ty);if(MW.isCave(hero.tx,hero.ty))return 'Höhle';if(c.biome)return c.biome;const r=region(hero.tx,hero.ty);return r==='Frosthang'?'Frosthang':'default';}
function updateFishBtn(){
 if(indoor){fishBtn.hidden=true;return;}
 const st=MonsterUI.getState(),can=mount!=='fly'&&st.keyItems.includes('rod')&&!next&&!route.length&&!MonsterUI.busy()&&!camOn&&!!MW.nearWater(hero.tx,hero.ty);
 const show=can||!!fishing;fishBtn.hidden=!show;
 if(show)fishBtn.textContent=fishing?(fishing.phase==='bite'?'❗ Jetzt ziehen!':'🎣 Warten …'):'🎣 Angeln';
 fishBtn.classList.toggle('bite',fishing?.phase==='bite');
}
function startFishing(){
 if(indoor)return;
 const w=MW.nearWater(hero.tx,hero.ty);if(!w)return;
 face(hero.tx+w[0],hero.ty+w[1]);
 const now=performance.now();fishing={x:hero.tx+w[0],y:hero.ty+w[1],phase:'wait',biteAt:now+1500+Math.random()*3500};
}
function reel(){
 if(!fishing)return;
 if(fishing.phase!=='bite'){fishing=null;say('Zu früh gezogen! Nichts hat angebissen.');updateFishBtn();return;}
 fishing=null;updateFishBtn();
 const area=fishArea(),lvl=levelHere(hero.tx,hero.ty)+1,f=MWMonsters.fishFor(area,lvl);
 say('Da hängt etwas dran!');
 MonsterUI.startFishing({key:'fish'+Date.now(),x:hero.tx,y:hero.ty,species:f.species,level:f.level,shiny:f.shiny,biome:area==='default'?'See':area,fished:true},region(hero.tx,hero.ty));
}
function tickFishing(){
 if(!fishing)return;const now=performance.now();
 if(next||route.length||MonsterUI.busy()){fishing=null;return;}
 if(fishing.phase==='wait'&&now>=fishing.biteAt){fishing.phase='bite';fishing.until=now+1100;if(navigator.vibrate)try{navigator.vibrate(80)}catch{}}
 else if(fishing.phase==='bite'&&now>fishing.until){fishing=null;say('Entwischt! Versuch es noch einmal.');}
}
function drawFishing(){
 if(!fishing)return;
 const bx=(fishing.x+.5)*TILE-camera.x,by=(fishing.y+.5)*TILE-camera.y,hx=hero.x-camera.x,hy=hero.y-camera.y-14;
 ctx.strokeStyle='#e8e0c8';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(hx+(bx>hx?6:-6),hy-6);ctx.quadraticCurveTo((hx+bx)/2,Math.min(hy,by)-14,bx,by);ctx.stroke();
 const bite=fishing.phase==='bite',dip=bite?Math.sin(last*0.04)*2+2:Math.sin(last*0.006)*0.8,r=(last*0.02)%10;
 ctx.strokeStyle='rgba(220,240,255,'+(1-r/10)+')';ctx.beginPath();ctx.ellipse(bx,by+2,4+r,2+r/2,0,0,Math.PI*2);ctx.stroke();
 if(!MWTerrainDetail.prop(ctx,'bobber',bx-2.5,by-5+dip,5,7)){rect(ctx,bx-2,by-3+dip,4,3,'#e0402f');rect(ctx,bx-2,by+dip,4,2,'#ffffff');}
 if(bite)bubble(bx,by-8,'!','#ffd84a');
}
fishBtn.addEventListener('click',()=>{if(fishing)reel();else startFishing();updateFishBtn();});
setInterval(()=>{if(healerTravel)return;tickFishing();updateFishBtn();updateMountBtn();updateAutoBtn();eventTick();},120);
function drawHero(){if(drawMounted())return;drawHeroSprite(hero.x-camera.x,hero.y-camera.y,hero.dir,!!next||route.length>0,hero.walkTime)}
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
function npcPosition(n){const held=!!MonsterUI.npcMarker(n.id)||(pendingAction?.type==='npc'&&pendingAction.npc.id===n.id)||Math.abs(hero.tx-n.x)+Math.abs(hero.ty-n.y)<3;
 const m=MWLife.npcMotion(n,lifeTime(),isNight(),held||reducedMotion);return {x:(n.x+.5)*TILE-camera.x+m.dx,y:(n.y+.8)*TILE-camera.y+m.dy,bob:m.bob,dir:held?npcFacing(n):m.dir};}
function drawNpc(n){
 const {x,y,bob,dir}=npcPosition(n);
 const fruit=n.role==='fruitSeller';
 if(fruit){
  rect(ctx,x-12,y-2,24,4,'#29173755');
  for(const dx of [-11,9])rect(ctx,x+dx,y-31,2,30,'#694127');
  rect(ctx,x-13,y-35,26,7,'#482338');
  for(let i=0;i<6;i++){
   const u=x-12+i*4;
   rect(ctx,u,y-34,4,5,i%2?'#fff0bb':'#eb5352');
   rect(ctx,u,y-29,4,2,i%2?'#e7b063':'#ac3442');
   rect(ctx,u+1,y-27,2,1,'#642f3b');
  }
 }
 drawNpcArt(n,x,y-bob,dir,n.small);
 if(fruit){
  rect(ctx,x-11,y-7,22,8,'#492535');
  rect(ctx,x-10,y-5,20,5,'#ab5934');
  rect(ctx,x-10,y-6,20,2,'#ffc471');
  rect(ctx,x-9,y-2,18,1,'#703725');
  ['#ff4a42','#ffa628','#84d838','#51cafa','#b080ff'].forEach((color,i)=>{
   const u=x-10+i*4;
   rect(ctx,u,y-10,4,4,'#492535');rect(ctx,u+1,y-9,3,3,color);
   rect(ctx,u+1,y-9,1,1,'#fff9ce');rect(ctx,u+2,y-11,2,1,'#74dc55');
  });
 }
 const mark=MonsterUI.npcMarker(n.id);
 if(mark)bubble(x,y-(MWNpcArt.profile(n).small?24:29),mark,mark==='!'?'#f8d36a':'#bfe3a3');
}
const wanderCache=new Map();
/* Wilde Weedmons laufen bei jeder Runde einen anderen kleinen Weg (bis zu 4 Felder) vom Spawnpunkt weg und wieder zurück */
const WANDER_RANGE=4;
function wanderRoute(mon,cycle){
 const key=mon.x+','+mon.y+','+cycle;
 if(wanderCache.has(key))return wanderCache.get(key);
 const ok=(x,y)=>{const c=cell(x,y);return walk(x,y)&&c.t===T.GRASS&&!c.object&&!c.settlement;};
 let route=null;
 for(let k=0;k<6&&!route;k++){
  const a=MWLife.hash(mon.x+cycle*13,mon.y+k*7,321)*Math.PI*2,r=2+Math.floor(MWLife.hash(mon.x,mon.y+cycle,322+k)*(WANDER_RANGE-1)),tx=Math.round(mon.x+Math.cos(a)*r),ty=Math.round(mon.y+Math.sin(a)*r*0.8);
  if(!ok(tx,ty))continue;
  const p=MW.path(mon.x,mon.y,tx,ty,'walk',260);
  if(p&&p.length&&p.length<=WANDER_RANGE+2&&p.every(q=>ok(q.x,q.y)))route=[{x:mon.x,y:mon.y},...p];
 }
 if(!route){const dirs=[[1,0],[0,1],[-1,0],[0,-1]],off=Math.floor(MWLife.hash(mon.x,mon.y,320+cycle)*4);for(let i=0;i<4;i++){const [dx,dy]=dirs[(i+off)%4];if(ok(mon.x+dx,mon.y+dy)){route=[{x:mon.x,y:mon.y},{x:mon.x+dx,y:mon.y+dy}];break;}}}
 wanderCache.set(key,route);if(wanderCache.size>400)wanderCache.delete(wanderCache.keys().next().value);return route;
}
function routeAt(route,f){
 const n=route.length-1,d=Math.max(0,Math.min(1,f))*n,i=Math.min(n-1,Math.floor(d)),u=d-i,a=route[i],b=route[i+1];
 return {dx:(a.x+(b.x-a.x)*u)-route[0].x,dy:(a.y+(b.y-a.y)*u)-route[0].y,sx:b.x-a.x};
}
function wildPosition(mon){
 const target=pendingAction?.type==='wild'&&pendingAction.mon.key===mon.key?pendingAction.mon.renderPos:null;
 if(target)return {x:target.x-camera.x,y:target.y-camera.y,face:target.face,mode:'watch',tx:target.tx,ty:target.ty};
 const near=Math.abs(hero.tx-mon.x)+Math.abs(hero.ty-mon.y)<2;
 const m=MWLife.wildMotion(mon,lifeTime(),isNight(),reducedMotion,near);
 let dx=m.dx,dy=m.dy,face=m.face;
 // Catchable Weedmons keep their stable spawn IDs, but can walk one clear grass tile away.
 if(m.mode==='roam'&&m.travel>0&&!mon.boss&&!mon.bounty&&!mon.rumor&&!mon.nest&&!MW.isCave(mon.x,mon.y)){
  const cycle=Math.floor((lifeTime()+MWLife.hash(mon.x,mon.y,317)*9700)/10500),route=wanderRoute(mon,cycle);
  if(route){const r=routeAt(route,m.travel);dx=r.dx*TILE;dy=r.dy*TILE;if(r.sx)face=(r.sx>0)!==m.returning?-1:1;}
 }
 const wx=(mon.x+.5)*TILE+dx,wy=(mon.y+.65)*TILE+dy;
 return {...m,face,x:wx-camera.x,y:wy-camera.y-m.bob,tx:Math.floor(wx/TILE),ty:Math.floor(wy/TILE)};
}
function caveGuard(){
 if(!MW.isCave(hero.tx,hero.ty))return null;
 const c=MW.caveFromPoint(hero.tx,hero.ty);if(!c.entrance||c.L!==c.levels-1)return null;
 const info=MW.caveInfo(c.entrance,c.L);if(MonsterUI.getState().caveBosses.includes(info.boss.key))return null;
 const b=cell(c.entrance.x,c.entrance.y).biome,opts=b==='Schneefeld'?['gletscherrobbe','raureiffuchs']:b==='Vulkanland'?['glutkeiler','felsbrock']:['donnerigel','felsbrock','kieselkatz'];
 const species=opts[Math.floor(hash(c.ci,c.cj,505)*opts.length)];
 return {key:info.boss.key,x:info.boss.x,y:info.boss.y,species,level:levelHere(hero.tx,hero.ty)+8,boss:true,cave:true,biome:'Höhle'};
}
function visibleWilds(){
 if(indoor)return [];
 const x0=Math.floor(camera.x/TILE)-2,x1=Math.floor((camera.x+vw)/TILE)+2;
 const y0=Math.floor(camera.y/TILE)-2,y1=Math.floor((camera.y+vh)/TILE)+3;
 const now=Date.now();
 for(const [key,until] of cooldowns)if(until<=now)cooldowns.delete(key);
 const list=MWMonsters.wilds(MW,x0,y0,x1,y1,{boss:MonsterUI.bossActive(),night:isNight(),weather:weatherAt(hero.tx,hero.ty),shinySeed:Math.floor(Date.now()/600000)%997,day:MW.isCave(hero.tx,hero.ty)?undefined:Math.floor(Date.now()/86400000)});
 const g=caveGuard();if(g&&g.x>=x0&&g.x<=x1&&g.y>=y0&&g.y<=y1)list.push(g);
 if(!MW.isCave(hero.tx,hero.ty))for(const r of MonsterUI.getState().rumors||[])if(r.x>=x0&&r.x<=x1&&r.y>=y0&&r.y<=y1)list.push({key:'r'+r.key,rumorKey:r.key,rumor:true,species:r.species,level:r.level,x:r.x,y:r.y,biome:cell(r.x,r.y).biome});
 if(!MW.isCave(hero.tx,hero.ty))for(const b of MonsterUI.getState().bounties)if(b.x>=x0&&b.x<=x1&&b.y>=y0&&b.y<=y1)list.push({key:'b'+b.key,bountyKey:b.key,bounty:true,title:b.title,species:b.species,level:b.level,x:b.x,y:b.y,biome:cell(b.x,b.y).biome});
 return list.filter(mon=>!cooldowns.has(mon.key)&&!(mon.x===hero.tx&&mon.y===hero.ty&&!pendingAction));
}
// Nest am Boden: Ring aus Zweigen und Stroh mit ein paar Eiern
function drawNest(n){
 const cx=(n.x+.5)*TILE-camera.x,cy=(n.y+.75)*TILE-camera.y,rx=TILE*2.6,ry=TILE*1.5;
 if(MWWorldArt.draw(ctx,'nest',cx,cy+ry,90,{width:rx*2,height:ry*2}))return;
 ctx.fillStyle='#8a6a3a33';ctx.beginPath();ctx.ellipse(cx,cy,rx+4,ry+3,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<34;i++){const a=i/34*Math.PI*2,h=hash(n.x+i,n.y,911),x=cx+Math.cos(a)*rx*(.92+h*.12),y=cy+Math.sin(a)*ry*(.92+h*.12),l=5+h*5,t=a+1.2+h;
  ctx.strokeStyle=i%3?'#7a5530':'#b08a52';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-Math.cos(t)*l/2,y-Math.sin(t)*l/2);ctx.lineTo(x+Math.cos(t)*l/2,y+Math.sin(t)*l/2);ctx.stroke();}
 for(let i=0;i<3;i++){const ex=cx+TILE*1.7+i*5-5,ey=cy-TILE*.5+(i%2)*4;ctx.fillStyle='#f4ead2';ctx.beginPath();ctx.ellipse(ex,ey,3,4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#c9b48a';ctx.fillRect(Math.round(ex-1),Math.round(ey),2,1);}
}
function drawWild(mon){
 const p=wildPosition(mon),img=(mon.shiny&&shinySprite(mon.species))||wildSprite(mon.species),sp=MWMonsters.SPECIES[mon.species],size=wildSize(mon);
 if(sp.legendary||sp.elite){const pulse=3+Math.sin(last*.004)*2;ctx.beginPath();ctx.ellipse(p.x,p.y-4,size*.46+pulse,size*.20+pulse,0,0,Math.PI*2);ctx.strokeStyle=sp.legendary?'#ffe58daa':'#c8a9ff88';ctx.lineWidth=1.5;ctx.stroke();}
 if(mon.bounty){const pulse=5+Math.sin(last*0.005)*2;ctx.fillStyle='#c9302c44';ctx.beginPath();ctx.ellipse(p.x,p.y-11,size*.55+pulse,size*.42+pulse,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ff6b4a99';ctx.lineWidth=1;ctx.stroke();}
 if(mon.boss){const pulse=6+Math.sin(last*0.004)*2;ctx.fillStyle='#3a1f5a55';ctx.beginPath();ctx.ellipse(p.x,p.y-12,size*.55+pulse,size*.45+pulse,0,0,Math.PI*2);ctx.fill()}
 if(mon.shiny&&ctx.createRadialGradient){
  // Goldener Schimmer: pulsierende Aura hinter dem Weedmon + goldener Bodenring
  const pulse=.75+Math.sin(last*.005+mon.x)*.25,cy=p.y-size*.45,r=size*.75*(0.9+pulse*.15);
  const g=ctx.createRadialGradient(p.x,cy,size*.1,p.x,cy,r);g.addColorStop(0,'rgba(255,226,120,'+(.55*pulse).toFixed(2)+')');g.addColorStop(.55,'rgba(255,196,60,'+(.28*pulse).toFixed(2)+')');g.addColorStop(1,'rgba(255,190,40,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,cy,r,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.ellipse(p.x,p.y,size*.42+pulse*2,size*.13+pulse,0,0,Math.PI*2);ctx.strokeStyle='rgba(255,215,90,'+(.55+pulse*.35).toFixed(2)+')';ctx.lineWidth=1.5;ctx.stroke();
 }
 rect(ctx,p.x-size/2+4,p.y-2,size-8,3,'#00000038');
 if(img&&(img.getContext||(img.complete&&img.naturalWidth))){
  ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.scale(p.face||1,p.mode==='sleep'?.85:p.mode==='feed'?.94:1);drawWeedmonSprite(img,-size/2,-size,size);ctx.restore();
 }
 else if(!sp.minLevel){rect(ctx,p.x-6,p.y-12,12,9,'#e6b45e');rect(ctx,p.x-3,p.y-10,2,2,'#293d35');rect(ctx,p.x+2,p.y-10,2,2,'#293d35')}
 if(mon.shiny){const t=last*0.006+mon.x,rx=size*.42,ry=size*.32,cy=p.y-size*.5;for(let i=0;i<4;i++){const a=t+i*1.57,sx=Math.round(p.x+Math.cos(a)*rx),sy=Math.round(cy+Math.sin(a)*ry),b=Math.sin(t*2.2+i*1.3);if(b>-.2){const l=b>.6?3:2;rect(ctx,sx-l,sy,l*2+1,1,'#fff6a8');rect(ctx,sx,sy-l,1,l*2+1,'#fff6a8');rect(ctx,sx,sy,1,1,'#ffffff');}}}
 if(p.mode==='sleep'&&Math.sin(last*.003+mon.x)>-.2){ctx.fillStyle='#e2f4ff';ctx.font='bold 6px monospace';ctx.fillText('z',p.x+size*.23,p.y-size-1);}
 const sway=Math.round(MWLife.wind(lifeTime(),mon.x*16,mon.y*16)),gx=p.x,gy=p.y+4;
 const zc=ZONES[zone(mon.x,mon.y)]||ZONES[''];
 if(p.mode==='feed'&&!snowy(zone(mon.x,mon.y))&&!MW.isCave(mon.x,mon.y))for(const [ox,h,c] of [[-7,5,zc[4]],[-4,7,zc[3]],[-1,4,zc[4]],[3,6,zc[3]],[6,5,zc[4]]]){rect(ctx,gx+ox+sway,gy-h,1,h,c);rect(ctx,gx+ox+1,gy-h+2,1,h-2,c)}
 if(mon.boss)bubble(p.x,p.y-size-2,'!','#d6a8ff');
 if(sp.legendary)bubble(p.x,p.y-size-2,'✦','#ffe58d');else if(sp.elite)bubble(p.x,p.y-size-2,'✦','#c8a9ff');
 if(mon.bounty)bubble(p.x,p.y-size-2,'$','#ff8a5c');
 if(mon.rumor)bubble(p.x,p.y-size-2,'★','#ffd36a');
 if(mon.alpha)bubble(p.x,p.y-size-2,'♛','#e8c46a');
}
function sparkles(x0,y0,x1,y1){
 scanObjects(x0,y0,x1,y1);
 for(const sp of scanSparks){const {x,y,tt,h}=sp;
  const t=(last*0.0012+h*7)%3;if(t>1)continue;
  const sx=x*TILE-camera.x+2+Math.floor(h*9),sy=y*TILE-camera.y+3+Math.floor(sp.h9*10);
  if(terrainDetailHD){if(!reducedMotion&&h>.90){const a=ctx.globalAlpha;ctx.globalAlpha=(1-Math.abs(t-.5)*2)*.5;MWTerrainDetail.prop(ctx,tt===T.LAVA?'ember':'ripple',sx-2,sy-1,tt===T.LAVA?4:8,tt===T.LAVA?4:3);ctx.globalAlpha=a;}continue;}
  rect(ctx,sx+Math.round(t*3),sy,t<.5?3:2,1,tt===T.LAVA?'#ffe08a':'#c8f0f2');if(t>.3&&t<.7)rect(ctx,sx+1+Math.round(t*3),sy-1,1,1,'#ffffff');
 }
}
function butterflies(x0,y0,x1,y1){
 for(let by=Math.floor(y0/6);by<=Math.floor(y1/6);by++)for(let bx=Math.floor(x0/6);bx<=Math.floor(x1/6);bx++){
  const h=hash(bx,by,90);if(h<.72)continue;const cx=bx*6+3,cy=by*6+3;if(terrain(cx,cy)!==T.GRASS)continue;
  const t=last*0.0007+h*40,x=(cx+.5)*TILE-camera.x+Math.sin(t*1.3)*22,y=(cy+.5)*TILE-camera.y+Math.sin(t*2.1)*10-14;
  const flap=Math.floor(last*0.02+h*9)%2,col=h>.9?'#f2c94c':h>.82?'#f4a6c0':'#ffffff';
  if(MWWorldArt.draw(ctx,'butterfly-'+(h>.9?'gold':h>.82?'pink':'white')+'-'+flap,x,y+2,7,{center:true}))continue;
  rect(ctx,x,y,1,3,'#3b3328');if(flap){rect(ctx,x-2,y,2,2,col);rect(ctx,x+1,y,2,2,col)}else{rect(ctx,x-1,y-1,1,3,col);rect(ctx,x+1,y-1,1,3,col)}
 }
}

/* ================= Lebendige Welt: Reisende, Karren, Trainer-Runden, Gebüsch, Ereignisse ================= */
const TRAVELER_PALS=[{shirt:'#8a6a3a',trim:'#e9d9a8',hair:'#5a3a26',skin:'#e0b48f',pants:'#4a4136',hat:'#a8844e'},{shirt:'#4f7d9c',trim:'#e0e6ea',hair:'#2a2226',skin:'#c9966f',pants:'#3a4250'},{shirt:'#9c4f5f',trim:'#f0d0a0',hair:'#d9b060',skin:'#f0c9a3',pants:'#4a3a46'},{shirt:'#5a8a4f',trim:'#dfe8c0',hair:'#7a7a72',skin:'#d7a77f',pants:'#3f4a36',hat:'#6a5a3a'}];
const CART_PULLERS=['felsbock','glutkeiler','rindenbaer','hainfenn'];
function routePoint(pts,d){
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],len=Math.abs(b.x-a.x)+Math.abs(b.y-a.y);if(d<=len||i===pts.length-2){const f=len?Math.min(1,d/len):0;return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,dir:b.x>a.x?'right':b.x<a.x?'left':b.y>a.y?'down':'up'};}d-=len;}
 return {...pts[pts.length-1],dir:'down'};
}
function travelersIn(x0,y0,x1,y1){
 if(MW.isCave(hero.tx,hero.ty)||isNight())return [];
 const out=[],t=Date.now()/1000;
 for(const r of MW.routesIn(x0-4,y0-4,x1+4,y1+4)){
  const L=r.pts.reduce((s,p,i)=>i?s+Math.abs(p.x-r.pts[i-1].x)+Math.abs(p.y-r.pts[i-1].y):s,0);if(L<8)continue;
  const seed=hash(r.pts[0].x,r.pts[2].y,903),kinds=seed<.55?['traveler','cart']:['traveler'];
  kinds.forEach((kind,k)=>{
   const d0=Math.min(L/3,(r.ra||6)+2+k*2),L2=Math.max(4,L-d0-Math.min(L/3,(r.rb||6)+2+k)),speed=kind==='cart'?0.9:1.25,walk=L/speed,period=walk*2+16,ph=(t+seed*977+k*period/2)%period;
   let d,back=false;if(ph<8)d=0;else if(ph<8+walk)d=(ph-8)*speed;else if(ph<16+walk)d=L;else{d=L-(ph-16-walk)*speed;back=true;}
   d=d0+d*(L2/L);
   const p=routePoint(r.pts,Math.max(0,Math.min(L,d)));
   let dir=p.dir;if(back)dir={right:'left',left:'right',down:'up',up:'down'}[dir];if(ph<8||(ph>=8+walk&&ph<16+walk))dir='down';
   const moving=!(ph<8||(ph>=8+walk&&ph<16+walk));
   if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)return;
   const id=Math.floor(seed*1e6)+k;
   out.push({key:'tr~'+r.key+'~'+k,kind,route:r,seed:id,x:p.x,y:p.y,dir,moving,beaten:true,
    name:kind==='cart'?'Händler'+(id%2?'in ':' ')+['Bodo','Wanda','Ludwig','Imke','Fritz','Selma'][id%6]:['Wanderer','Pilgerin','Reisender','Botin'][id%4],
    pal:TRAVELER_PALS[id%TRAVELER_PALS.length],puller:CART_PULLERS[id%CART_PULLERS.length],
    pet:kind==='traveler'&&id%3!==0?['blubbi','glutling','leafenn','wolkenschaf','eichhorni','voltmaus'][id%6]:null});
  });
 }
 return out;
}
/* Trainer laufen kleine Runden mit ihrem Weedmon */
function patrol(a){
 if(a.kind!=='road'||a.beaten===undefined)return a;
 const bx=a.bx??a.x,by=a.by??a.y;a.bx=bx;a.by=by;
 const near=Math.abs(hero.tx-bx)+Math.abs(hero.ty-by)<=6||MonsterUI.busy();
 const axis=hash(bx,by,901)<.5,step=(k)=>axis?[bx+k,by]:[bx,by+k];
 let lo=0,hi=0;while(lo>-2&&walk(...step(lo-1)))lo--;while(hi<2&&walk(...step(hi+1)))hi++;
 if(hi-lo<1){a.x=bx;a.y=by;return a;}
 const cyc=9000,ph=(Date.now()+hash(bx,by,902)*cyc)%cyc,span=hi-lo;
 let o,dir;if(ph<2500){o=lo;dir='down';}else if(ph<4500){o=lo+span*(ph-2500)/2000;dir=axis?'right':'down';}else if(ph<7000){o=hi;dir='down';}else{o=hi-span*(ph-7000)/2000;dir=axis?'left':'up';}
 if(near)o=Math.round(o);
 const [x,y]=axis?[bx+o,by]:[bx,by+o];a.x=x;a.y=y;a.walkDir=near?null:dir;a.moving=!near&&(ph>=2500&&ph<4500||ph>=7000);
 return a;
}
function drawActorPet(a,x,y){
 const sp=a.kind==='cart'?a.puller:a.kind==='traveler'?a.pet:a.team?.[0]?.species;if(!sp)return;
 const img=wildSprite(sp);if(!img||!(img.getContext||(img.complete&&img.naturalWidth)))return;
 const d=a.walkDir||a.dir||'down',back={right:-1,left:1}[d]??0,size=a.kind==='cart'?24:18,b=a.moving?Math.abs(Math.sin(last*0.012))*2:0;
 const px=a.kind==='cart'?x+({right:22,left:-22}[d]??0):x+back*13+(back?0:11),py=a.kind==='cart'?y+({down:14,up:-14}[d]??0):y+(back?2:3);
 ctx.save();ctx.translate(Math.round(px),Math.round(py-b));ctx.scale(d==='right'?-1:1,1);ctx.drawImage(img,-size/2,-size,size,size);ctx.restore();
}
function drawCart(a,x,y){
 const d=a.dir,side=d==='left'||d==='right',w=side?26:18,h=side?14:20,cx=x-w/2,cy=y-h-4;
 if(MWWorldArt.draw(ctx,side?'cart-side':d==='up'?'cart-rear':'cart-front',x,y,side?31:30,{flip:d==='right'}))return;
 rect(ctx,cx+2,y-2,w-4,3,'#00000033');
 rect(ctx,cx,cy,w,h,'#7a5230');rect(ctx,cx+1,cy+1,w-2,3,'#a5733f');rect(ctx,cx+2,cy+5,w-4,h-7,'#8f6236');
 rect(ctx,cx-1,cy-6,w+2,6,'#e8dcc0');rect(ctx,cx,cy-7,w,2,'#c9b58c');for(let i=2;i<w;i+=6)rect(ctx,cx+i,cy-6,2,6,'#d27a4f');
 const wheel=(wx,wy)=>{const r=last*0.01*(a.moving?1:0);rect(ctx,wx-3,wy-3,6,6,'#3b2a1c');rect(ctx,wx-1+Math.round(Math.cos(r)),wy-1+Math.round(Math.sin(r)),2,2,'#c9a06a');};
 if(side){wheel(cx+5,y-3);wheel(cx+w-5,y-3);}else{wheel(cx+1,y-3);wheel(cx+w-1,y-3);}
 rect(ctx,cx+w/2-3,cy+6,6,4,'#d9b060');rect(ctx,cx+w/2-1,cy+7,2,2,'#7a5230');
}
/* Raschelndes Gebüsch: seltene Weedmons verstecken sich */
const rustleUsed=new Set();
function rustlesIn(x0,y0,x1,y1){
 if(MW.isCave(hero.tx,hero.ty))return [];
 const slot=Math.floor(Date.now()/300000),B=18,out=[];
 for(let by=Math.floor(y0/B);by<=Math.floor(y1/B);by++)for(let bx=Math.floor(x0/B);bx<=Math.floor(x1/B);bx++){
  if(hash(bx*7+slot,by,911)>.32)continue;
  const x=bx*B+2+Math.floor(hash(bx,by+slot,912)*(B-4)),y=by*B+2+Math.floor(hash(bx+slot,by,913)*(B-4)),key='r'+x+','+y+','+slot;
  if(rustleUsed.has(key)||x<x0||x>x1||y<y0||y>y1)continue;
  const c=cell(x,y);if(c.t!==T.GRASS||c.object||c.settlement||!walk(x,y))continue;
  out.push({key,x,y,seed:hash(x,y,914+slot)});
 }
 return out;
}
function drawRustle(r){
 const x=(r.x+.5)*TILE-camera.x,y=(r.y+.8)*TILE-camera.y,t=last*0.02+r.seed*10,shake=Math.round(Math.sin(t)*1.5*(Math.sin(last*0.003+r.seed*9)>-.2?1:0));
 const hd=MWWorldArt.draw(ctx,MWWorldArt.choose('bush',zone(r.x,r.y),r.seed),x+shake*.45,y,21);
 const col=['#3f7a3a','#4f9446','#5fae52'];
 if(!hd){for(let i=0;i<5;i++){const a=i/5*Math.PI,bx=x+Math.cos(a)*5+shake,by=y-4-Math.sin(a)*6;rect(ctx,bx-3,by-2,6,5,col[i%3]);}
 rect(ctx,x-6+shake,y-5,12,5,'#356b31');}
 if(Math.sin(last*0.003+r.seed*9)>.2){for(let i=0;i<3;i++){const p=(last*0.0015+i/3+r.seed)%1;rect(ctx,x-6+i*6+Math.sin(p*9)*2,y-12-p*10,2,2,'#7fc06a');}}
 const dx=hero.tx-r.x,dy=hero.ty-r.y;if(Math.abs(dx)+Math.abs(dy)<=5)bubble(x,y-18,'…','#d8f0c8');
}
/* Zufallsereignisse: verletztes Weedmon, Dieb, verwehter Schatz */
let worldEvents=[],nextEventAt=Date.now()+30000,eventSeq=1,nextMeteorAt=Date.now()+20000;
const compass=(dx,dy)=>{const d=Math.hypot(dx,dy)||1,ns=dy<-d*.38?'Nord':dy>d*.38?'Süd':'',ew=dx>d*.38?'ost':dx<-d*.38?'west':'';return ns&&ew?ns+ew+'en':ns?ns+'en':ew?ew[0].toUpperCase()+ew.slice(1)+'en':'';};
function meteorTick(now){
 if(!isNight()||indoor||MW.isCave(hero.tx,hero.ty)||!MonsterUI.hasTeam()||now<nextMeteorAt||worldEvents.some(e=>e.type==='meteor'))return;
 nextMeteorAt=now+90000;if(Math.random()>.3)return;
 for(let i=0;i<40;i++){
  const a=Math.random()*Math.PI*2,d=16+Math.random()*18,x=Math.round(hero.tx+Math.cos(a)*d),y=Math.round(hero.ty+Math.sin(a)*d);
  const c=cell(x,y);if(c.t!==T.GRASS||c.object||c.settlement||!walk(x,y)||MW.isCave(x,y))continue;
  worldEvents.push({id:eventSeq++,type:'meteor',x,y,fallAt:now,until:now+8*60000,lastStep:now});
  const st=MonsterUI.getState();if(!st.waypoint){st.waypoint={x,y,label:'Sternschnuppe'};MonsterUI.save();}
  say('☄️ Eine Sternschnuppe! Sie ist im '+(compass(x-hero.tx,y-hero.ty)||'Umkreis')+' eingeschlagen – etwa '+Math.round(Math.hypot(x-hero.tx,y-hero.ty))+' m entfernt.');
  break;
 }
}
function eventTick(){
 const now=Date.now();
 frontierTick(now);
 worldEvents=worldEvents.filter(e=>{
  if(now>e.until){if(e.type==='thief')say('Das Dieb-Weedmon ist mit seiner Beute entkommen …');return false;}
  return Math.abs(e.x-hero.tx)+Math.abs(e.y-hero.ty)<(e.type==='meteor'?160:40);});
 meteorTick(now);
 for(const e of worldEvents){
  if(e.type==='thief'&&!MonsterUI.busy()&&now-e.lastStep>850){e.lastStep=now;const dx=Math.sign(e.x-hero.tx)||1,dy=Math.sign(e.y-hero.ty)||1;
   const opts=[[e.x+dx,e.y],[e.x,e.y+dy],[e.x+dx,e.y+dy],[e.x-dy,e.y+dx]].filter(([x,y])=>walk(x,y)&&!cell(x,y).settlement);if(opts.length){const [x,y]=opts[Math.floor(Math.random()*opts.length)];e.x=x;e.y=y;}}
  if(e.type==='treasure'&&now-e.lastStep>2600){e.lastStep=now;const w=MWLife.wind(last,e.x,e.y),nx=e.x+(w>0?1:-1);if(walk(nx,e.y))e.x=nx;}
 }
 roadEventTick(now);
 if(indoor||camOn||MonsterUI.busy()||!MonsterUI.hasTeam()||MW.isCave(hero.tx,hero.ty)||cell(hero.tx,hero.ty).settlement||now<nextEventAt||worldEvents.some(e=>e.type!=='meteor'))return;
 nextEventAt=now+40000+Math.random()*50000;
 for(let i=0;i<24;i++){
  const a=Math.random()*Math.PI*2,d=4+Math.random()*3,x=Math.round(hero.tx+Math.cos(a)*d),y=Math.round(hero.ty+Math.sin(a)*d*0.8);
  const c=cell(x,y);if(c.t!==T.GRASS||c.object||c.settlement||!walk(x,y))continue;
  const r=Math.random(),type=r<.35?'hurt':r<.7?'thief':'treasure';
  const w=MWMonsters.areaWild(MW,x,y,Math.random(),false);
  worldEvents.push({id:eventSeq++,type,x,y,species:w.species,level:w.level,until:now+(type==='thief'?30000:type==='hurt'?120000:70000),lastStep:now});
  if(type==='thief')say('Hey! Ein Weedmon hat eine Tasche geklaut und rennt davon! Schnapp es dir!');
  else if(type==='hurt')say('Da hinten liegt ein verletztes Weedmon …');
  else say('✨ Da glitzert etwas im Wind!');
  break;
 }
}

/* ---------- Dimensionstore, Kopfgeldjäger und wachsende Siedlungen ---------- */
let islandCheck=0;
let hunter=null,hunterCheck=Date.now()+45000,riftCheck=Date.now()+30000;
function safeHaven(x,y){return !!cell(x,y).settlement||(MW.isHomeLook(x,y)&&Math.abs(x-112)<15&&Math.abs(y-127)<15);}
function frontierSpot(min,max){
 for(let i=0;i<36;i++){
  const a=Math.random()*Math.PI*2,d=min+Math.random()*(max-min),x=Math.round(hero.tx+Math.cos(a)*d),y=Math.round(hero.ty+Math.sin(a)*d),c=cell(x,y);
  if(c.t!==T.GRASS||c.object||safeHaven(x,y)||!walk(x,y)||MW.isCave(x,y)||inHomePlot(x,y))continue;
  if(path(hero.tx,hero.ty,x,y,'walk',1800)===null)continue;
  return {x,y};
 }return null;
}
function frontierTick(now){
 const st=MonsterUI.getState(),f=frontierState(),p=f.portal;
 if(now>=islandCheck&&!indoor&&!MonsterUI.busy()&&legendState().sites.island&&!L.active(st,'island',now)&&!MW.isCave(hero.tx,hero.ty)){islandCheck=now+60000;expeditionSurvey('island');}
 if(F.expirePortal(st,now)){if(st.waypoint?.label==='Dimensionstor'&&st.waypoint.x===p.x&&st.waypoint.y===p.y)st.waypoint=null;MonsterUI.save();}
 if(indoor||camOn||MonsterUI.busy()||window.MWHome?.isOpen?.()||!MonsterUI.hasTeam())return;
 if(MW.isCave(hero.tx,hero.ty)||safeHaven(hero.tx,hero.ty)||mount==='fly'){if(hunter){hunter=null;F.hunterResult(st,'escape',now);MonsterUI.save();say('Du hast den Kopfgeldjäger abgeschüttelt.');}return;}
 if(!f.portal&&now>=Math.max(riftCheck,f.riftNext)&&F.fame(st).top>=5){
  riftCheck=now+45000;
  if(Math.random()<.48){
   const spot=frontierSpot(9,17);
   if(spot){const kind=F.KINDS[Math.floor(Math.random()*F.KINDS.length)],lv=Math.max(5,Math.min(MWMonsters.MAX_LEVEL,Math.max(levelHere(spot.x,spot.y)+3,F.fame(st).top-1)));
    const newP=F.makePortal(st,spot.x,spot.y,kind,now,MWMonsters,lv);
    if(newP){MonsterUI.save();say('🌀 Ein Dimensionstor leuchtet '+Math.round(Math.hypot(spot.x-hero.tx,spot.y-hero.ty))+' m im '+compass(spot.x-hero.tx,spot.y-hero.ty)+'! Sieh im Radar oder im Expeditions-Handy nach.');}
   }
  }
 }
 if(hunter){
  const dist=Math.abs(hunter.x-hero.tx)+Math.abs(hunter.y-hero.ty);
  if(now>hunter.until||dist>27){hunter=null;F.hunterResult(st,'escape',now);MonsterUI.save();say('Der Kopfgeldjäger hat deine Spur verloren.');return;}
  if(dist<=2){
   const a=hunter;hunter=null;stopAuto();route=[];next=null;pendingAction=null;marker=null;face(a.x,a.y);
   // Snap to the last completed tile before interrupting an animated step.
   hero.x=(hero.tx+.5)*TILE;hero.y=(hero.ty+.5)*TILE;follow();MonsterUI.challenge(a);return;
  }
  if(now>=hunter.stepAt){
   hunter.stepAt=now+Math.max(330,800-145*F.fame(st).rank);const p=path(hunter.x,hunter.y,hero.tx,hero.ty,'walk',1200),n=p?.[0];
   if(n&&!safeHaven(n.x,n.y)){hunter.walkDir=Math.abs(n.x-hunter.x)>0?(n.x>hunter.x?'right':'left'):(n.y>hunter.y?'down':'up');hunter.x=n.x;hunter.y=n.y;hunter.moving=true;}else hunter.moving=false;
  }
  return;
 }
 if(now>=hunterCheck){hunterCheck=now+40000;
  if(F.hunterDue(st,now)){
   const spot=frontierSpot(7,12);if(!spot)return;
   const tr=F.newHunter(st,now,MWMonsters);if(!tr)return;
   hunter={...tr,...spot,until:now+85000,stepAt:now,moving:false};MonsterUI.save();say('⚠ Ein Kopfgeldjäger verfolgt deine Spur! Flieh in ein Dorf oder stell dich dem Kampf.');
  }
 }
}
/* Nachtgrund: a persistent, walkable secret town entered from Vesper's night market. */
function enterShadowCity(position=null,restoring=false){
 const st=MonsterUI.getState(),M=MWMonsters;
 if(indoor||camOn||MW.isCave(hero.tx,hero.ty)||!walk(hero.tx,hero.ty))return false;
 if(restoring){if(!S.state(st).visited||M.badgeCount(st)<S.ENTRY_BADGES)return false;}
 else if(MonsterUI.busy()||!S.discover(st,M)){say('Nachtgrund öffnet erst ab vier Orden und bei Nacht.');return false;}
 if(hunter){hunter=null;F.hunterResult(st,'escape');}
 MonsterUI.save();openRoom({kind:'shadowcity',x:hero.tx,y:hero.ty,door:{x:hero.tx,y:hero.ty}},S.room(),position);return true;
}
function shadowCityAction(e){
 const st=MonsterUI.getState(),M=MWMonsters;
 if(e.action==='cityshop'){MonsterUI.openCityShop();return;}
 if(e.action==='cityheal'){M.heal(st);MonsterUI.save();say('Morun heilt alle deine Weedmons.');return;}
 if(e.action==='citylore'){say('Der Mondschrein ruft jede Nacht eines von 33 mythischen Urwesen. 25 davon können sich fünfmal entwickeln.');return;}
 if(e.action==='cityprestige'){MonsterUI.openPrestige();say('Erreiche Level 250, besiege Gegner ab Level 200 und aktiviere Prestige in der Kampfmeisterschaft.');return;}
 if(e.action==='mythshrine'){
  const p=S.shrine(st,M);if(!p.species){say(p.reason);return;}
  if((cooldowns.get('myth:'+p.night)||0)>Date.now()){say('Die Energie des Schreins sammelt sich neu.');return;}
  MonsterUI.startEncounter({key:'myth:'+p.night,mythNight:p.night,species:p.species,level:p.level,x:hero.tx,y:hero.ty,biome:'Höhle',shiny:Math.random()<.01},'Mythischer Schrein');return;
 }
}
function drawShadowCity(i,r){
 const st=MonsterUI.getState(),T=TILE;
 rect(ctx,0,0,r.w*T,r.h*T,'#141521');
 for(let y=1;y<r.h-1;y++)for(let x=1;x<r.w-1;x++){
  const ax=x*T,ay=y*T,main=x>=6&&x<=10||y===5||y===12,c=main?'#4b465a':'#303044';
  rect(ctx,ax,ay,T,T,c);rect(ctx,ax+1,ay+1,14,1,main?'#625b6e':'#414154');rect(ctx,ax,ay+15,16,1,'#20212f');
  if((x+y)%3===0){rect(ctx,ax+3,ay+5,4,1,'#696075');rect(ctx,ax+9,ay+11,3,1,'#242334');}
  if((x===6||x===10)&&y>5&&y<15){rect(ctx,ax+7,ay+6,2,2,'#ac8c63');}
 }
 // City walls and golden archway, then the building roofs and stone facades.
 for(let x=0;x<r.w;x++){let ax=x*T;rect(ctx,ax,0,15,12,'#42364d');rect(ctx,ax,0,15,3,'#746078');rect(ctx,ax+2,11,11,4,'#282438');}
 for(let y=1;y<r.h;y++){for(const x of [0,r.w-1]){rect(ctx,x*T,y*T,16,16,'#3b374a');rect(ctx,x*T+1,y*T+1,14,2,'#5e5169');}}
 rect(ctx,r.exit.x*T,(r.h-1)*T,T,T,'#a98761');rect(ctx,r.exit.x*T-2,(r.h-1)*T-3,20,3,'#e1bd87');
 const drawn=[];
 for(const e of r.entities){
  const ax=e.x*T,ay=e.y*T,w=e.w*T,h=e.h*T,x=ax+w/2,y=ay+h;
  drawn.push({y,fn:()=>{
   if(e.type==='house'){
    rect(ctx,ax+2,ay+5,w-4,h-4,'#22202c');rect(ctx,ax+3,ay+18,w-6,h-19,'#444253');rect(ctx,ax+3,ay+28,w-6,2,'#655369');
    rect(ctx,ax+1,ay+1,w-2,20,e.color);rect(ctx,ax+4,ay+2,w-8,3,'#ac8aa8');for(let k=ay+7;k<ay+20;k+=5){rect(ctx,ax+1,k,w-2,1,'#332940');for(let j=ax+5;j<ax+w-5;j+=9)rect(ctx,j+(k%2?3:0),k,1,4,'#3e2e48');}
    rect(ctx,x-6,y-16,12,16,'#201e2d');rect(ctx,x-4,y-15,8,2,'#b38f6c');rect(ctx,x+3,y-9,1,2,'#f2ce90');
    for(const wx of [ax+8,ax+w-18]){rect(ctx,wx,y-20,10,9,'#171725');rect(ctx,wx+1,y-19,8,7,'#f0b976');rect(ctx,wx+4,y-19,2,7,'#5d4352');}
   }else if(e.type==='lamp'){
    rect(ctx,x-1,y-20,2,20,'#a68b7c');rect(ctx,x-4,y-23,8,8,'#251e30');rect(ctx,x-3,y-22,6,6,'#ffe0a0');rect(ctx,x-5,y-25,10,2,'#d7ae77');
    ctx.fillStyle='#ffcf8220';ctx.beginPath();ctx.ellipse(x,y-18,13,13,0,0,Math.PI*2);ctx.fill();
   }else if(e.type==='stall'){
    const c=e.action==='cityshop'?'#7b396d':'#327c87';rect(ctx,ax+2,ay+10,w-4,h-8,'#261e30');rect(ctx,ax+4,ay+20,w-8,9,'#b68c64');rect(ctx,ax+2,ay+3,w-4,9,c);for(let n=0;n<5;n++)rect(ctx,ax+3+n*9,ay+3,4,9,'#e8c1a8');rect(ctx,ax+2,ay+12,w-4,2,'#e9b978');
    drawNpcArt({id:e.id,pal:{shirt:c,hair:'#37303f',trim:'#f0c893',skin:'#e3bc95',pants:'#272632'}},x,y-4,'down');bubble(x,y-36,e.action==='cityshop'?'◆':'+','#f1d59d');
   }else if(e.type==='shrine'){
    rect(ctx,ax,ay+4,w,h-4,'#211d36');rect(ctx,ax+2,ay+3,w-4,h-5,'#4e406b');rect(ctx,ax+5,ay+7,w-10,h-11,'#232138');
    rect(ctx,ax+1,ay+1,w-2,4,'#bfa3d6');rect(ctx,ax+5,y-10,w-10,7,'#8e77b7');rect(ctx,ax+9,y-13,w-18,4,'#c7add9');
    for(const dx of [-16,16]){rect(ctx,x+dx-2,ay+8,4,26,'#c1a5d7');rect(ctx,x+dx-4,ay+6,8,4,'#e2cbf3');}
    const p=S.shrine(st,MWMonsters);drawWorldProp('crystal',e.x,e.y,x,y-7);bubble(x,ay-3,p.species?'✧':'?','#e8bdff');
    if(p.species){const img=wildSprite(p.species);if(img&&(img.getContext||(img.complete&&img.naturalWidth)))drawWeedmonSprite(img,x-18,y-41,36);}
   }else if(e.type==='fountain'){
    rect(ctx,ax,ay+4,w,h-5,'#716783');rect(ctx,ax+3,ay+7,w-6,h-11,'#234958');rect(ctx,ax+5,ay+9,w-10,h-15,'#46878e');rect(ctx,x-4,ay+5,8,14,'#8f8ea8');rect(ctx,x-9,ay+5,18,3,'#c5bfdb');rect(ctx,x-2,ay+1,4,5,'#a2e8e7');
   }else if(e.type==='npc'){
    drawNpcArt({id:e.id,pal:{shirt:e.action==='cityprestige'?'#846042':'#5f4b7f',hair:'#332741',trim:'#f2ca8b',skin:'#e3bc95',pants:'#232435'}},x,y-3,'down');bubble(x,y-28,e.action==='cityprestige'?'✧':'…','#f5d69c');
   }else if(e.type==='exit')bubble(x,y-18,'↩','#f5d69c');
  }});
 }
 drawn.push({y:i.py,fn:()=>drawHeroSprite(i.px,i.py,i.dir,!!i.next||i.route.length>0,i.time)});drawn.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
}

/* ---------- Expeditionen jenseits des Horizonts ---------- */
function expeditionSites(){
 if(MW.isCave(hero.tx,hero.ty))return [];
 const st=MonsterUI.getState(),f=legendState();
 return L.KINDS.map(k=>L.active(st,k)).filter(p=>p&&!(p.kind==='legend'&&f.cleared.legend===p.epoch));
}
function expeditionSurvey(kind){
 if(indoor||camOn||MW.isCave(hero.tx,hero.ty)||!L.unlocked(MonsterUI.getState(),kind))return null;
 const st=MonsterUI.getState(),old=L.active(st,kind);if(old)return old;
 const spot=frontierSpot(8,19)||frontierSpot(4,8);if(!spot){say('Hier ist kein gesicherter Zugang. Versuche es in der Wildnis.');return null;}
 if(expeditionSites().some(p=>p.x===spot.x&&p.y===spot.y))return null;
 const p=L.site(st,kind,spot,Date.now(),MWMonsters);if(p){if(kind==='island'&&st.waypoint?.label===L.LABEL.island)st.waypoint={x:p.x,y:p.y,label:L.LABEL.island};MonsterUI.save();say(L.LABEL[kind]+' entdeckt! Setze einen Wegpunkt im Expeditions-Handy.');}return p;
}
function legendHint(npc){
 const st=MonsterUI.getState(),f=legendState();
 if(st.wins<3||indoor||MW.isCave(hero.tx,hero.ty)||npc.prof==='child')return '';
 if(f.clues<2&&!st.flags.includes('legendhint:'+String(npc.id).slice(0,24))){
  st.flags.push('legendhint:'+String(npc.id).slice(0,24));L.clue(st);MonsterUI.save();
  return f.clues===1?'Meine Großmutter erzählte vom vergessenen Reich Auralis. Andere Bewohner kennen den zweiten Hinweis.':'Auralis existiert wirklich! Suche den verborgenen Zugang über dein Handy unter Horizont.';
 }
 if(!L.active(st,'legend')){const p=expeditionSurvey('legend');
  if(p)return 'Ich habe '+MWMonsters.SPECIES[p.species].name+' gesehen! Im '+compass(p.x-hero.tx,p.y-hero.ty)+'en. Das Signal steht jetzt in deinem Horizont-Tagebuch.';}
 return '';
}
function enterExpedition(kind,position=null,restoring=false,epoch){
 const st=MonsterUI.getState(),f=legendState(),p=kind==='ship'?{x:hero.tx,y:hero.ty,epoch:L.tick()}:restoring?f.sites[kind]:L.active(st,kind);
 if(!p||MW.isCave(hero.tx,hero.ty)||!walk(hero.tx,hero.ty)||(kind==='ship'&&!f.ship))return false;
 if(!restoring&&kind!=='ship'&&(Math.abs(hero.tx-p.x)+Math.abs(hero.ty-p.y)>1||indoor))return false;
 if(kind==='ship'&&!restoring&&(indoor||mount==='fly'))return false;
 if(kind==='legend'){
  if(restoring||f.cleared.legend===p.epoch)return false;
  return MonsterUI.startEncounter({key:'legend:'+p.epoch,expKind:kind,expEpoch:p.epoch,x:p.x,y:p.y,species:p.species,level:p.level,biome:'Wiese'},L.LABEL.legend);
 }
 if(restoring&&kind!=='ship'&&(hero.tx!==p.x||hero.ty!==p.y))return false;
 if(kind!=='ship'){hero.tx=p.x;hero.ty=p.y;hero.x=(p.x+.5)*TILE;hero.y=(p.y+.5)*TILE;}
 const validEpoch=Number.isSafeInteger(epoch)&&epoch>=0&&epoch<=L.tick()?epoch:undefined;
 const room=L.room(kind,p,st,Date.now(),restoring?validEpoch:undefined);
 if(hunter){hunter=null;F.hunterResult(st,'escape');MonsterUI.save();}
 openRoom({kind:'expedition',x:hero.tx,y:hero.ty,door:{x:hero.tx,y:hero.ty}},room,position);return true;
}
function shipIsland(){
 if(indoor?.room.expKind!=='ship')return false;
 const p=L.active(MonsterUI.getState(),'island');if(!p||!walk(p.x,p.y))return false;
 teleport(p.x,p.y);return enterExpedition('island');
}
function shipTravel(key){
 if(indoor?.room.expKind!=='ship'||legendState().ship<3)return false;
 const h=MonsterUI.getState().healers.find(h=>h.key===key);if(!h||!walk(h.x,h.y))return false;
 startHealerTravel(h.x,h.y,h.label);return true;
}
function expeditionAction(e){
 const st=MonsterUI.getState(),f=legendState(),r=indoor.room,p=f.sites[r.expKind];
 if(e.action==='expguard'&&p){MonsterUI.startEncounter({key:'exp:'+r.expKind+':'+r.epoch,expKind:r.expKind,expEpoch:r.epoch,species:e.species,level:p.level,x:p.x,y:p.y,biome:r.expKind==='cave'?'Höhle':'Wiese'},r.label);return;}
 if(e.action==='expdone')say('Der Wächter wurde bereits überwunden.');
 if(e.action==='expinfo')say('Die Insel driftet jeden Spieltag zu einem neuen Ankerpunkt. Dein Rückweg bleibt sicher.');
 if(e.action==='shipbox'){MonsterUI.openShipBox();return;}
 if(e.action==='shipnav'||e.action==='shipupgrade'){window.Phone?.open('legends');return;}
 if(e.action==='shipheal'||e.action==='kingdomheal'&&f.kingdom){MWMonsters.heal(st);MonsterUI.save();say('Deine Weedmons sind wieder fit!');}
 if(e.action==='kingdomtalk')say(f.kingdom?'Willkommen, Freund von Auralis! Unsere Händler und Heiler stehen dir offen.':'Bezwinge den Wächter, um das Vertrauen von Auralis zu gewinnen.');
 if(e.action==='kingdomshop'){if(!f.kingdom){say('Gewinne zuerst das Vertrauen der Königin.');return;}MonsterUI.openBuilding('shop',{id:'auralis-shop',name:'Elion',role:'merchant',pal:{shirt:'#534d8b',trim:'#f5d992',skin:'#e3bc95',hair:'#342338',pants:'#252b40'}},null);}
}
function drawExpeditionSite(p){
 const x=(p.x+.5)*TILE-camera.x,y=(p.y+.8)*TILE-camera.y;
 if(p.kind==='island'){
  const b=reducedMotion?0:Math.sin(last*.002)*2;ctx.save();ctx.translate(x,y+b);
  rect(ctx,-23,-5,46,3,'#222c4055');rect(ctx,-20,-27,40,9,'#689c6b');rect(ctx,-17,-18,34,8,'#68596b');rect(ctx,-12,-10,24,7,'#3b405f');rect(ctx,-7,-3,14,4,'#474e6e');
  rect(ctx,-17,-29,34,3,'#b3d58c');drawWorldProp('crystal',p.x,p.y,8,-27);ctx.restore();
 }else if(p.kind==='cave')drawWorldProp('cave',p.x,p.y,x,y);
 else if(p.kind==='kingdom'){rect(ctx,x-14,y-28,28,28,'#4e5565');rect(ctx,x-10,y-30,20,3,'#a4a8ba');rect(ctx,x-5,y-23,10,23,'#30243e');rect(ctx,x-13,y-25,3,15,'#e5bf74');rect(ctx,x+10,y-25,3,15,'#e5bf74');}
 else {const img=wildSprite(p.species);if(img&&(img.getContext||(img.complete&&img.naturalWidth)))drawWeedmonSprite(img,x-21,y-42,42);}
 bubble(x,y-48,p.kind==='legend'?'✦':p.kind==='island'?'↑':p.kind==='kingdom'?'♛':'◆','#f9d98b');
}
function drawExpedition(i,r){
 const kind=r.expKind,ship=kind==='ship',cave=kind==='cave',base=ship?'#876449':cave?'#414352':kind==='kingdom'?'#67687e':'#67916a',edge=ship?'#40303a':cave?'#24232d':'#243b4c';
 rect(ctx,0,0,r.w*TILE,r.h*TILE,edge);
 // Existing HD tiles and world-detail artwork keep the familiar visual direction.
 for(let y=1;y<r.h-1;y++)for(let x=1;x<r.w-1;x++){const ax=x*TILE,ay=y*TILE;rect(ctx,ax,ay,TILE,TILE,base);if(ship){rect(ctx,ax,ay,16,1,'#c79862');rect(ctx,ax,ay+15,16,1,'#593e37');}
 else {ctx.globalAlpha=.72;MWTerrainArt.drawNamed(ctx,cave?'caverock':kind==='kingdom'?'stonefloor':'forest',x,y,ax,ay,TILE);ctx.globalAlpha=1;}}
 rect(ctx,r.exit.x*TILE,(r.h-1)*TILE,TILE,TILE,'#e1c888');
 const drawn=[];
 for(const e of r.entities){const x=(e.x+.5)*TILE,y=(e.y+.8)*TILE;drawn.push({y,fn:()=>{
  if(e.type==='monster'){const img=wildSprite(e.species);if(img&&(img.getContext||(img.complete&&img.naturalWidth)))drawWeedmonSprite(img,x-20,y-40,40);bubble(x,y-42,'!','#ffdc91');}
  else if(e.type==='tree')drawTreeObject('tree',e.x,e.y,x,y);
  else if(e.type==='rock')drawWorldProp('rock',e.x,e.y,x,y);
  else if(e.type==='npc'){drawNpcArt({id:e.id,pal:{shirt:'#7669b3',hair:'#4b3442',trim:'#dfc37f',skin:'#e3bc95',pants:'#323842'}},x,y,'down');bubble(x,y-28,'…','#f5d69c');}
  else if(e.type==='exit')bubble(x,y-11,'↩','#fff1b1');
  else if(e.type==='bed'){rect(ctx,x-10,y-18,20,18,'#694633');rect(ctx,x-8,y-16,16,14,'#5da997');rect(ctx,x-7,y-15,14,5,'#fff4d6');bubble(x,y-22,'+','#f5d69c');}
  else if(e.type==='helm'){rect(ctx,x-13,y-17,26,17,'#443347');rect(ctx,x-10,y-15,20,8,'#67c7c0');rect(ctx,x-5,y-7,10,3,'#e5c16e');bubble(x,y-23,'✧','#f5d69c');}
  else if(e.type==='core'){drawWorldProp('crystal',e.x,e.y,x,y);bubble(x,y-25,e.action==='expdone'?'✓':'?','#f5d69c');}
  else {rect(ctx,x-7,y-17,14,17,'#66566c');rect(ctx,x-5,y-15,10,11,'#b2a1ad');rect(ctx,x-7,y-4,14,4,'#3a3541');}
 }});}
 drawn.push({y:i.py,fn:()=>drawHeroSprite(i.px,i.py,i.dir,!!i.next||i.route.length>0,i.time)});drawn.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
}
function drawRift(p){
 const x=(p.x+.5)*TILE-camera.x,y=(p.y+.8)*TILE-camera.y,b=.7+Math.sin(lifeTime()*.004)*.3;
 ctx.fillStyle='rgba(104,150,255,'+(.18+b*.1)+')';ctx.beginPath();ctx.ellipse(x,y-8,20,10,0,0,Math.PI*2);ctx.fill();
 if(!F.prop(ctx,0,x,y+1,49,terrainHD)){
  ctx.fillStyle='#272d59';ctx.beginPath();ctx.ellipse(x,y-17,13,19,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#8feaff';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#b49bff';ctx.beginPath();ctx.ellipse(x,y-17,7,13,0,0,Math.PI*2);ctx.fill();
 }
 for(let i=0;i<5;i++){const t=lifeTime()*.002+i*1.257;rect(ctx,x+Math.cos(t)*19,y-22+Math.sin(t)*18,1,1,'#c7ffff');}
 bubble(x,y-48,'✧','#98e9ff');
}
function riftAt(px,py){
 const p=frontierState().portal;if(!p||p.inside||p.claimed||Date.now()>p.expires)return null;
 const x=(p.x+.5)*TILE-camera.x,y=(p.y+.8)*TILE-camera.y;
 return Math.abs(px-x)<24&&py>y-50&&py<y+5?p:null;
}
function enterRift(serial,position=null,restoring=false){
 const st=MonsterUI.getState(),p=frontierState().portal;
 if(!p||p.serial!==serial||!F.validPortal(p,MWMonsters)||(!restoring&&Math.abs(hero.tx-p.x)+Math.abs(hero.ty-p.y)>1))return false;
 if(!restoring&&!F.enter(st,Date.now())){say('Das Dimensionstor ist erloschen.');return false;}
 if(restoring&&!p.inside)return false;
 const room=F.room(p),b={kind:'dimension',x:p.x,y:p.y,door:{x:p.x,y:p.y}};
 // Exterior position is the gate anchor; the parallel map is a separate room.
 hero.tx=p.x;hero.ty=p.y;hero.x=(p.x+.5)*TILE;hero.y=(p.y+.5)*TILE;
 if(st.waypoint?.label==='Dimensionstor'&&st.waypoint.x===p.x&&st.waypoint.y===p.y)st.waypoint=null;
 if(hunter){hunter=null;F.hunterResult(st,'escape');}openRoom(b,room,position);MonsterUI.save();say(F.REALMS[p.kind].law);return true;
}
function refreshRiftRoom(){if(indoor?.room.kind==='dimension'&&frontierState().portal){indoor.room=F.room(frontierState().portal);indoor.route=[];indoor.next=null;indoor.action=null;}}
function realmAction(e){
 const st=MonsterUI.getState(),p=frontierState().portal;if(!p||!p.inside)return;
 if(e.action==='riftguard'){
  if(p.cleared.includes(e.slot))return;
  const level=Math.min(MWMonsters.MAX_LEVEL,p.level+e.slot*2);
  MonsterUI.startEncounter({key:e.id,riftSerial:p.serial,riftSlot:e.slot,species:e.species,level,x:p.x,y:p.y,biome:'Höhle',shiny:hash(p.serial,e.slot,p.x)<.035},F.REALMS[p.kind].name);
 }else if(e.action==='riftheal'){
  if(F.healCrystal(st,p.serial,e.slot,MWMonsters)){refreshRiftRoom();MonsterUI.save();say('⌛ Dein Team erhält bis zu 50 % KP zurück.');}else say('Der Zeitkristall wartet, bis deine fitten Weedmons Heilung benötigen.');
 }else if(e.action==='riftcore'){
  if(p.claimed){say('Die Dimensionskammer ist bereits gesichert. Kehre durchs Tor zurück.');return;}
  const r=F.claim(st,p.serial,MWMonsters);if(!r){say('Bezwinge oder fange zuerst beide Dimensionswächter.');return;}
  refreshRiftRoom();MonsterUI.save();say('✨ Dimensionskern gesichert! +'+r.gold+' Taler · bis zu 2 Supersteine und 2 Sternensplitter.');
 }
}
function drawRealm(i,r){
 const realm=F.REALMS[r.realm],p=frontierState().portal,[voidColor,base,stone,light]=realm.colors,hd=MWHouseArt.mode()!=='classic';
 rect(ctx,0,0,r.w*TILE,r.h*TILE,voidColor);
 for(let y=1;y<r.h-1;y++)for(let x=1;x<r.w-1;x++){
  const wall=r.entities.find(e=>e.x===x&&e.y===y&&['rift-rock','rift-gate'].includes(e.type));
  const ax=x*TILE,ay=y*TILE,n=hash(x,y,p.serial+914);
  if(r.realm==='aether'&&wall?.type==='rift-rock'){rect(ctx,ax,ay,TILE,TILE,voidColor);rect(ctx,ax+2,ay+2,1,1,'#9bdefb');continue;}
  rect(ctx,ax,ay,TILE,TILE,n>.65?stone:base);
  if(hd){ctx.globalAlpha=.48;MWTerrainArt.drawNamed(ctx,r.realm==='chrono'?'forest':r.realm==='echo'?'caverock':'stonefloor',x,y,ax,ay,TILE);ctx.globalAlpha=1;}
  rect(ctx,ax,ay+15,TILE,1,voidColor);rect(ctx,ax+15,ay,1,TILE,voidColor);
  if(n>.86){rect(ctx,ax+3,ay+5,4,1,light);rect(ctx,ax+6,ay+6,1,3,light);}
  if(r.realm==='aether'&&(x===7||y===6)){rect(ctx,ax+1,ay+2,14,1,'#65b1c8');rect(ctx,ax+1,ay+13,14,1,'#65b1c8');}
  else if(r.realm==='chrono'&&n>.8){rect(ctx,ax+4,ay+8,7,1,'#b4a762');rect(ctx,ax+7,ay+4,1,8,'#b4a762');}
 }
 // Void border has tiny, deterministic stars. No generated backdrop is
 // stretched across the terrain; tiles stay crisp and actors sort by depth.
 for(let k=0;k<34;k++){const x=hash(k,p.serial,916)*r.w*TILE,y=hash(k,p.serial,917)*r.h*TILE;if(x<TILE||x>(r.w-1)*TILE||y<TILE||y>(r.h-1)*TILE)rect(ctx,x,y,1,1,light);}
 const drawn=[];
 for(const e of r.entities){
  const x=(e.x+.5)*TILE,y=(e.y+.8)*TILE;
  if(e.type==='monster'){drawn.push({y,fn:()=>{const img=wildSprite(e.species);if(img&&(img.getContext||(img.complete&&img.naturalWidth)))drawWeedmonSprite(img,x-15,y-30,30);bubble(x,y-33,'!','#ffd288');}});continue;}
  const slot=e.type==='rift-exit'?0:e.type==='rift-core'?(p.cleared.length===2?4:realm.prop):e.type==='rift-heal'?3:e.type==='rift-gate'?2:5;
  const size=e.type==='rift-exit'?34:e.type==='rift-core'?35:e.type==='rift-gate'?27:24;
  drawn.push({y,fn:()=>{
   if(!F.prop(ctx,slot,x,y+2,size,hd)){rect(ctx,x-7,y-14,14,14,stone);rect(ctx,x-4,y-22,8,17,light);rect(ctx,x-2,y-19,4,5,'#fff');}
   if(e.type==='rift-core')bubble(x,y-35,p.claimed?'✓':p.cleared.length===2?'✧':'🔒',light);
   if(e.type==='rift-exit')bubble(x,y-33,'↩',light);
   if(e.type==='rift-heal')bubble(x,y-25,'+',light);
  }});
 }
 drawn.push({y:i.py,fn:()=>drawHeroSprite(i.px,i.py,i.dir,!!i.next||i.route.length>0,i.time)});drawn.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
 const target=i.route.at(-1)||i.next;if(target){ctx.strokeStyle=light;ctx.lineWidth=1;ctx.strokeRect(target.x*TILE+3,target.y*TILE+3,10,10);}
}
function localVillage(){return !indoor&&!MW.isCave(hero.tx,hero.ty)?cell(hero.tx,hero.ty).settlement||null:null;}
function growVillage(expectedKey){
 const st=MonsterUI.getState(),town=localVillage();if(!town||town.key!==expectedKey)return false;
 const stage=F.contribute(st,town);if(!stage)return false;
 stopAuto();route=[];next=null;pendingAction=null;marker=null;
 MW.setVillageStages(frontierState().villages);villages.clear();agents.clear();invalidateTerrain();
 if(!walk(hero.tx,hero.ty)){hero.tx=town.houses[0].door.x;hero.ty=town.houses[0].door.y;}
 hero.x=(hero.tx+.5)*TILE;hero.y=(hero.ty+.5)*TILE;
 const grown=MW.settlement(town.ci,town.cj),healer=st.healers.find(h=>h.key===town.key);if(healer)healer.label=grown.label;
 visitedKey=grown.key;follow();save();MonsterUI.save();say('🏗 '+grown.label+' ist gewachsen!');return true;
}
function frontierSignals(){
 const p=frontierState().portal;return {portal:p&&!p.inside&&!p.claimed&&Date.now()<=p.expires?p:null,hunter:hunter?{x:hunter.x,y:hunter.y,leader:hunter.leader}:null,realm:indoor?.room.kind==='dimension'?p:null};
}

function drawWorldEvent(e){
 const x=(e.x+.5)*TILE-camera.x,y=(e.y+.8)*TILE-camera.y;
 if(e.type==='meteor'){
  const age=Date.now()-e.fallAt;if(age<1500)return;
  const glow=.6+Math.sin(last*.006)*.4;
  const hd=MWWorldArt.draw(ctx,'meteor',x,y,37);
  if(!hd){ctx.fillStyle='#2a2238aa';ctx.beginPath();ctx.ellipse(x,y-2,15,7,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#4a3a5a';ctx.beginPath();ctx.ellipse(x,y-2,11,5,0,0,Math.PI*2);ctx.fill();}
  if(ctx.createRadialGradient){const g=ctx.createRadialGradient(x,y-6,1,x,y-6,22);g.addColorStop(0,'rgba(160,200,255,'+(.7*glow).toFixed(2)+')');g.addColorStop(1,'rgba(120,90,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y-6,22,0,Math.PI*2);ctx.fill();}
  if(!hd){rect(ctx,x-4,y-9,8,6,'#5b5f8a');rect(ctx,x-3,y-10,6,2,'#8fa0d8');rect(ctx,x-1,y-8,2,2,'#e8f2ff');}
  for(let i=0;i<5;i++){const t=last*.003+i*1.26;rect(ctx,x+Math.cos(t)*12,y-8+Math.sin(t)*7,1+(i%2),1+(i%2),i%2?'#bcd4ff':'#ffffff');}
  bubble(x,y-20,'✧','#9fc3ff');return;}
 if(e.road){drawRoadEvent(e,x,y);return;}
 if(e.type==='treasure'){const b=Math.sin(last*0.005)*2;if(!MWWorldArt.draw(ctx,'treasure',x,y+b,15)){rect(ctx,x-4,y-1,8,2,'#00000033');rect(ctx,x-4,y-9+b,8,7,'#c98a3a');rect(ctx,x-4,y-10+b,8,2,'#e8b25a');rect(ctx,x-1,y-7+b,2,2,'#fff2a8');}
  for(let i=0;i<4;i++){const t=last*0.004+i*1.6;rect(ctx,x+Math.cos(t)*9,y-8+Math.sin(t)*6+b,1+(i%2),1+(i%2),'#fff7c0');}return;}
 const img=wildSprite(e.species);if(!img||!(img.getContext||(img.complete&&img.naturalWidth)))return;
 if(e.type==='hurt'){rect(ctx,x-9,y-2,18,3,'#00000033');ctx.save();ctx.translate(Math.round(x),Math.round(y-6));ctx.rotate(Math.PI/2);ctx.globalAlpha=.85;ctx.filter='grayscale(.5)';ctx.drawImage(img,-10,-10,20,20);ctx.restore();ctx.filter='none';ctx.globalAlpha=1;
  bubble(x,y-20,'!','#ff9a9a');return;}
 const run=Math.abs(Math.sin(last*0.02))*2;rect(ctx,x-6,y-1,12,3,'#00000033');ctx.save();ctx.translate(Math.round(x),Math.round(y+2-run));ctx.scale(e.x>hero.tx?-1:1,1);ctx.drawImage(img,-11,-22,22,22);ctx.restore();
 ctx.font='9px sans-serif';ctx.textAlign='center';ctx.fillText('💰',x+8,y-14-run);
}
/* Zufallsereignisse auf den Straßen zwischen Dörfern und Städten */
const ROAD_TYPES=['wagon','camp','herd','lostmon','bandit','pilgrim'];
let nextRoadAt=Date.now()+45000,lostEscort=null;
const onRoad=(x,y)=>{const c=cell(x,y);return (c.t===T.PATH||c.t===T.BRIDGE)&&!c.settlement;};
function nearestTown(x,y){let best=null,bd=1e9;const ci=Math.floor(x/MW.CELL),cj=Math.floor(y/MW.CELL);for(let j=cj-2;j<=cj+2;j++)for(let i=ci-2;i<=ci+2;i++){const s=MW.settlement(i,j);if(!s)continue;const d=Math.abs(s.x-x)+Math.abs(s.y-y);if(d<bd){bd=d;best=s;}}return best;}
function roadEventTick(now){
 if(lostEscort&&cell(hero.tx,hero.ty).settlement&&!MonsterUI.busy()){const e=lostEscort;lostEscort=null;const st=MonsterUI.getState(),g=60+e.level*6;st.gold+=g;st.items.freundkeks=Math.min(MWMonsters.ITEM_MAX,(st.items.freundkeks||0)+2);MonsterUI.save();
  say('🏠 '+MWMonsters.SPECIES[e.species].name+' ist zu Hause! Die Familie bedankt sich mit '+g+' Talern und 2× Freundkeks.');}
 if(lostEscort&&now>lostEscort.until){lostEscort=null;say('Das verlaufene Weedmon hat allein nach Hause gefunden.');}
 if(now<nextRoadAt||indoor||camOn||MonsterUI.busy()||!MonsterUI.hasTeam()||MW.isCave(hero.tx,hero.ty)||!onRoad(hero.tx,hero.ty)||worldEvents.some(e=>e.road))return;
 nextRoadAt=now+70000+Math.random()*80000;if(Math.random()<.35)return;
 // ein Stück voraus auf der Straße platzieren
 for(let k=0;k<40;k++){const x=hero.tx+Math.round((Math.random()-.5)*16),y=hero.ty+Math.round((Math.random()-.5)*16),d=Math.abs(x-hero.tx)+Math.abs(y-hero.ty);
  if(d<5||d>9||!onRoad(x,y)||cell(x,y).object||!walk(x,y))continue;
  const type=ROAD_TYPES[Math.floor(Math.random()*ROAD_TYPES.length)];if(type==='lostmon'&&lostEscort)continue;
  const w=MWMonsters.areaWild(MW,x,y,Math.random(),false),seed=Math.floor(Math.random()*1e6);
  const e={id:eventSeq++,type,road:true,x,y,species:w.species,level:w.level,seed,until:now+4*60000,lastStep:now};
  if(type==='herd')e.herd=[0,1,2].map(i=>MWMonsters.areaWild(MW,x+i,y,Math.random(),false).species);
  worldEvents.push(e);
  say({wagon:'🛞 Vorne auf dem Weg steckt ein Karren fest …',camp:'🔥 Am Wegesrand brennt ein Lagerfeuer.',herd:'🐾 Eine Weedmon-Herde zieht über den Weg!',lostmon:'❓ Da sitzt ein Weedmon mit Halsband allein auf dem Weg …',bandit:'⚠️ Jemand versperrt den Weg!',pilgrim:'🎒 Eine Wanderin rastet am Weg.'}[type]);
  break;}
}
const ROAD_PAL={wagon:{shirt:'#8a6a3a',trim:'#e7d7a5',hair:'#6a4a2a',skin:'#e0b48f',pants:'#4f4a3a',hat:'#c9a45a'},camp:{shirt:'#5d8a8a',trim:'#e9e0b8',hair:'#c0643f',skin:'#efc6a0',pants:'#3f5f8a'},bandit:{shirt:'#2f2a36',trim:'#8a3a3a',hair:'#1f1a24',skin:'#c99673',pants:'#2a2a30'},pilgrim:{shirt:'#b5484a',trim:'#f0d0a0',hair:'#e8e4dc',skin:'#e2b893',pants:'#4a4136'}};
function drawRoadEvent(e,x,y){
 const ex=Math.round(x),ey=Math.round(y),mon=id=>{const img=wildSprite(id);return img&&(img.getContext||(img.complete&&img.naturalWidth))?img:null;};
 const drawMon=(id,mx,my,size,flip)=>{const img=mon(id);if(!img)return;rect(ctx,mx-6,my-1,12,3,'#00000030');ctx.save();ctx.translate(Math.round(mx),Math.round(my));ctx.scale(flip?-1:1,1);drawWeedmonSprite(img,-size/2,-size,size);ctx.restore();};
 if(e.type==='wagon'){rect(ctx,ex-14,ey-2,28,3,'#00000033');rect(ctx,ex-13,ey-15,24,9,'#8a5a32');rect(ctx,ex-13,ey-15,24,2,'#a8743f');rect(ctx,ex-10,ey-21,18,6,'#e8dcc0');rect(ctx,ex-10,ey-21,18,1,'#cbbd9a');
  rect(ctx,ex+5,ey-7,6,6,'#3a2a1e');rect(ctx,ex+6,ey-6,4,4,'#6a4a30');rect(ctx,ex-12,ey-4,6,3,'#3a2a1e');rect(ctx,ex+11,ey-12,6,2,'#6a4a30');
  drawNpcArt({pal:ROAD_PAL.wagon},ex-19,ey+1,'right',false);}
 else if(e.type==='camp'){const f=Math.sin(last*.02)*1.5;rect(ctx,ex-8,ey-2,16,3,'#00000033');rect(ctx,ex-7,ey-4,14,3,'#5a3a22');rect(ctx,ex-5,ey-6,10,2,'#6a4a30');
  ctx.fillStyle='#ff9a3a';ctx.beginPath();ctx.moveTo(ex-5,ey-5);ctx.quadraticCurveTo(ex-2,ey-15-f,ex,ey-19-f);ctx.quadraticCurveTo(ex+3,ey-12,ex+5,ey-5);ctx.fill();ctx.fillStyle='#ffe27a';ctx.beginPath();ctx.moveTo(ex-2,ey-5);ctx.quadraticCurveTo(ex,ey-12-f,ex+1,ey-13-f);ctx.quadraticCurveTo(ex+2,ey-9,ex+3,ey-5);ctx.fill();
  if(darkness()>.1){ctx.fillStyle='rgba(255,170,80,.18)';ctx.beginPath();ctx.arc(ex,ey-8,26,0,Math.PI*2);ctx.fill();}
  drawNpcArt({pal:ROAD_PAL.camp},ex+16,ey+1,'left',false);if(e.species)drawMon(e.species,ex-17,ey+2,20,false);}
 else if(e.type==='herd'){(e.herd||[e.species]).forEach((id,i)=>{const t=last*.004+i*1.7;drawMon(id,ex+(i-1)*16+Math.sin(t)*2,ey+2+(i%2)*5-Math.abs(Math.sin(t*2))*2,22,i%2===0);});}
 else if(e.type==='lostmon'){const b=Math.abs(Math.sin(last*.005))*1.5;drawMon(e.species,ex,ey+2-b,24,false);rect(ctx,ex-4,ey-9-b,8,2,'#d9574f');rect(ctx,ex-1,ey-8-b,2,2,'#ffd84a');bubble(ex,ey-30,'?','#ffd27a');return;}
 else if(e.type==='bandit'){drawNpcArt({pal:ROAD_PAL.bandit},ex-7,ey+1,'down',false);drawMon(e.species,ex+12,ey+2,24,true);}
 else if(e.type==='pilgrim'){drawNpcArt({pal:ROAD_PAL.pilgrim},ex,ey+1,'down',false);rect(ctx,ex+7,ey-12,2,13,'#6a4a30');}
 bubble(ex,ey-34,e.type==='bandit'?'!':'…',e.type==='bandit'?'#ff8a7a':'#fff2c0');
}
function runRoadEvent(e){
 const st=MonsterUI.getState(),lvl=levelHere(e.x,e.y),gone=()=>{worldEvents=worldEvents.filter(x=>x!==e);},sp=MWMonsters.SPECIES[e.species]?.name||'Weedmon';face(e.x,e.y);
 const give=(it,n)=>{st.items[it]=Math.min(MWMonsters.ITEM_MAX,(st.items[it]||0)+n);return n+'× '+MWMonsters.ITEMS[it].name;};
 const ev=(who,title,text,opts)=>MonsterUI.roadEvent(who,title,text,opts);
 if(e.type==='wagon')ev({pal:ROAD_PAL.wagon,name:'Fuhrmann'},'Liegengebliebener Karren','Ein Rad ist im Schlamm stecken geblieben. Der Fuhrmann schwitzt: „Kannst du mit anpacken? Ich lass mich nicht lumpen!“',[
  {label:'💪 Mit anpacken',primary:true,run:()=>{gone();const g=25+lvl*4;st.gold+=g;const it=give(['superpotion','hyperpotion','superstone','revive'][Math.floor(Math.random()*4)],1);MonsterUI.save();return 'Mit einem Ruck ist das Rad frei! Der Fuhrmann gibt dir '+g+' Taler und '+it+'.';}},
  {label:'Weitergehen',run:()=>null}]);
 else if(e.type==='camp')ev({pal:ROAD_PAL.camp,name:'Reisende'},'Lagerfeuer','„Setz dich ruhig dazu! Das Feuer wärmt, und deine Weedmons können sich ausruhen.“',[
  {label:'🔥 Ausruhen',primary:true,run:()=>{gone();MWMonsters.heal(st);MonsterUI.save();return 'Ihr wärmt euch am Feuer und hört Geschichten aus fernen Städten. Dein ganzes Team ist wieder fit!';}},
  {label:'Weitergehen',run:()=>null}]);
 else if(e.type==='herd')ev({mon:e.species,name:sp},'Weedmon-Herde','Eine kleine Herde '+sp+' zieht gemächlich über den Weg. Eines bleibt neugierig stehen …',[
  {label:'🐾 Anpirschen',primary:true,run:()=>{gone();MonsterUI.startEncounter({key:'herd'+e.id,species:e.herd?.[Math.floor(Math.random()*e.herd.length)]||e.species,level:e.level+3,x:e.x,y:e.y,biome:cell(e.x,e.y).biome||null,shiny:Math.random()<.04},region(e.x,e.y));return false;}},
  {label:'Vorbeiziehen lassen',run:()=>{gone();return null;}}]);
 else if(e.type==='lostmon'){const t=nearestTown(e.x,e.y);ev({mon:e.species,name:sp},'Verlaufenes Weedmon','Ein '+sp+' mit rotem Halsband sitzt allein auf dem Weg. Auf der Marke steht: „Ich wohne in '+(t?t.label:'der nächsten Stadt')+'.“',[
  {label:'🏠 Nach Hause bringen',primary:true,run:()=>{gone();lostEscort={species:e.species,level:lvl,until:Date.now()+15*60000};if(t){st.waypoint={x:t.x,y:t.y,label:'🏠 '+t.label};}MonsterUI.save();return sp+' trottet hinter dir her. Bring es nach '+(t?t.label:'in die nächste Stadt')+' – ein Wegpunkt ist gesetzt.';}},
  {label:'Liegen lassen',run:()=>null}]);}
 else if(e.type==='bandit'){const toll=40+lvl*5;ev({pal:ROAD_PAL.bandit,name:'Wegelagerer'},'Wegezoll','„Halt! Wer hier lang will, zahlt '+toll+' Taler. Oder willst du dich mit meinem '+sp+' anlegen?“',[
  {label:'⚔️ Kämpfen',primary:true,run:()=>{gone();MonsterUI.startEncounter({key:'band'+e.id,species:e.species,level:e.level+4,x:e.x,y:e.y,biome:cell(e.x,e.y).biome||null,thief:true},region(e.x,e.y));return false;}},
  {label:'🪙 '+toll+' Taler zahlen',run:()=>{gone();if(st.gold<toll)return '„Pah, so wenig? Hau ab!“ Der Wegelagerer lässt dich ziehen.';st.gold-=toll;MonsterUI.save();return 'Du zahlst '+toll+' Taler. Grummelnd tritt er zur Seite.';}}]);}
 else if(e.type==='pilgrim')ev({pal:ROAD_PAL.pilgrim,name:'Wanderin'},'Rast am Weg','„Ich bin schon seit Wochen unterwegs. Magst du ein Stück Proviant? Ich hab mehr, als ich tragen kann.“',[
  {label:'🙏 Gern',primary:true,run:()=>{gone();const r=Math.random(),txt=r<.4?give('freundkeks',2):r<.75?(st.stones=Math.min(MWMonsters.ITEM_MAX,st.stones+4),'4 Fangsteine'):give('superpotion',2);MonsterUI.save();return 'Die Wanderin schenkt dir '+txt+'. „Gute Reise!“';}},
  {label:'Danke, nein',run:()=>null}]);
}
function eventAt(px,py){
 for(const e of worldEvents){const x=(e.x+.5)*TILE-camera.x,y=(e.y+.8)*TILE-camera.y-8;if(Math.hypot(px-x,py-y)<15)return e;}
 for(const r of rustlesIn(hero.tx-14,hero.ty-26,hero.tx+14,hero.ty+26)){const x=(r.x+.5)*TILE-camera.x,y=(r.y+.8)*TILE-camera.y-5;if(Math.hypot(px-x,py-y)<12)return {type:'rustle',x:r.x,y:r.y,r};}
 return null;
}
function runEvent(e){
 if(e.type==='rustle'){rustleUsed.add(e.r.key);const w=MWMonsters.areaWild(MW,e.x,e.y,e.r.seed,true);say('Aus dem Gebüsch springt ein Weedmon!');
  MonsterUI.startEncounter({key:e.r.key,species:w.species,level:w.level,x:e.x,y:e.y,biome:cell(e.x,e.y).biome||null,rustle:true},region(e.x,e.y));return;}
 if(!worldEvents.includes(e))return;
 if(Math.abs(e.x-hero.tx)+Math.abs(e.y-hero.ty)>2){const spot=adjacentTo(e.x,e.y);if(spot)move(spot.x,spot.y,{type:'event',ev:e});return;}
 if(e.road){runRoadEvent(e);return;}
 if(e.type==='treasure'){worldEvents=worldEvents.filter(x=>x!==e);const st=MonsterUI.getState(),r=Math.random();
  if(r<.45){const g=20+levelHere(e.x,e.y)*4;st.gold+=g;say('✨ Ein verwehter Beutel mit '+g+' Talern!');}
  else if(r<.7){st.stones=Math.min(MWMonsters.ITEM_MAX,st.stones+3);say('✨ Du findest 3 Fangsteine!');}
  else{const it=['hyperpotion','superstone','revive','antidote','freundkeks'][Math.floor(Math.random()*5)];st.items[it]=Math.min(MWMonsters.ITEM_MAX,(st.items[it]||0)+1);say('✨ Du findest 1× '+MWMonsters.ITEMS[it].name+'!');}
  MonsterUI.save();return;}
 if(e.type==='meteor'){worldEvents=worldEvents.filter(x=>x!==e);const st=MonsterUI.getState();face(e.x,e.y);
  if(st.waypoint&&st.waypoint.x===e.x&&st.waypoint.y===e.y)st.waypoint=null;
  if(Math.random()<.55){const lvl=levelHere(e.x,e.y)+6,sp=MWMonsters.spaceWild(lvl);say('☄️ Aus dem Krater steigt ein Weedmon von den Sternen!');
   MonsterUI.startEncounter({key:'met'+e.id,species:sp,level:lvl,x:e.x,y:e.y,biome:cell(e.x,e.y).biome||null,shiny:Math.random()<.05,meteor:true},region(e.x,e.y));}
  else{const n=1+Math.floor(Math.random()*3);st.items.sternsplitter=Math.min(MWMonsters.ITEM_MAX,(st.items.sternsplitter||0)+n);say('✧ Im Krater liegen '+n+'× Sternensplitter! Wanderer Nox tauscht sie gegen Sternen-Eier.');MonsterUI.save();}
  return;}
 if(e.type==='hurt'){face(e.x,e.y);MonsterUI.helpHurt(e,()=>{worldEvents=worldEvents.filter(x=>x!==e);});return;}
 if(e.type==='thief'){worldEvents=worldEvents.filter(x=>x!==e);face(e.x,e.y);MonsterUI.startEncounter({key:'ev'+e.id,species:e.species,level:e.level+2,x:e.x,y:e.y,biome:cell(e.x,e.y).biome||null,thief:true},region(e.x,e.y));}
}
/* Straßenlaternen neben den Häusern */
let lampsInView=[];
function lampSpots(b){const d=b.door;if(!d)return [];const out=[];for(const [dx,dy] of [[2,1],[-2,1]]){const x=d.x+dx,y=d.y+dy;if(walk(x,y)&&!cell(x,y).object){out.push({x,y});break;}}return out;}
function drawLamp(l){
 const x=Math.round((l.x+.5)*TILE-camera.x),y=Math.round((l.y+.8)*TILE-camera.y),lit=darkness()>0.12;
 if(MWWorldArt.lamp(ctx,MWWorldArt.variant('lamp',zone(l.x,l.y),l.x,l.y),x,y,lit))return;
 rect(ctx,x-2,y-1,4,2,'#00000044');rect(ctx,x-1,y-20,2,20,'#3a3a40');rect(ctx,x-3,y-2,6,2,'#2a2a30');
 rect(ctx,x-3,y-25,6,5,'#2a2a30');rect(ctx,x-2,y-24,4,3,lit?'#ffe08a':'#9aa4a8');rect(ctx,x-4,y-26,8,1,'#2a2a30');
 if(lit){ctx.fillStyle='rgba(255,214,120,.22)';ctx.beginPath();ctx.arc(x,y-22,9+Math.sin(last*0.004+l.x)*0.8,0,Math.PI*2);ctx.fill();}
}
/* Pfützen (bei und nach Regen) */
function rainSlot(x,y,slot){const h=hash(Math.floor(x/160)+slot*31,Math.floor(y/160),990),z=zone(x,y);if(MW.isCave(x,y)||snowy(z)||z==='Wüste'||z==='Vulkanland'||z==='ash')return false;return h<0.28;}
function puddleLevel(){const s=Math.floor(Date.now()/240000);if(rainSlot(hero.tx,hero.ty,s))return 1;if(rainSlot(hero.tx,hero.ty,s-1))return Math.max(0,1-(Date.now()%240000)/240000);return 0;}
function drawPuddles(x0,y0,x1,y1){
 const lv=puddleLevel();if(lv<=0.02||!ctx.ellipse)return;const raining=['Regen','Gewitter'].includes(weatherAt(hero.tx,hero.ty));
 scanObjects(x0,y0,x1,y1);for(const {x,y} of scanPuddles){
  const sx=(x+.5)*TILE-camera.x+(hash(x,y,558)-.5)*6,sy=(y+.6)*TILE-camera.y,w=4+hash(x,y,559)*4;
  ctx.globalAlpha=.55*lv;if(!MWTerrainDetail.prop(ctx,hash(x,y,561)>.5?'puddle-a':'puddle-b',sx-w,sy-w*.48,w*2,w*.96)){ctx.fillStyle='#4f7392';ctx.beginPath();ctx.ellipse(sx,sy,w,w*.38,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b9d6ea';ctx.fillRect(Math.round(sx-w*.4),Math.round(sy-1),2,1);}
  if(raining){const p=((last*0.0012)+hash(x,y,560))%1;ctx.strokeStyle='rgba(220,236,255,'+(0.7*(1-p))+')';ctx.lineWidth=.6;ctx.beginPath();ctx.ellipse(sx,sy,1+p*w*.8,(1+p*w*.8)*.38,0,0,Math.PI*2);ctx.stroke();}
  ctx.globalAlpha=1;}
}
/* Morgennebel, Morgen-/Abendrot, Blitze */
// Sternschnuppe: leuchtender Schweif vom Himmel zur Einschlagstelle, dann ein heller Blitz
function meteorStreaks(){
 const now=Date.now();
 for(const e of worldEvents){if(e.type!=='meteor')continue;const age=now-e.fallAt;if(age>2100)continue;
  const ix=(e.x+.5)*TILE-camera.x,iy=(e.y+.8)*TILE-camera.y,tx=Math.max(20,Math.min(vw-20,ix)),ty=Math.max(30,Math.min(vh-30,iy));
  const sx=tx+vw*.6,sy=ty-vh*.75,k=Math.min(1,age/1500),hx=sx+(tx-sx)*k,hy=sy+(ty-sy)*k;
  if(age<1500){const tail=.28;const bx=sx+(tx-sx)*Math.max(0,k-tail),by=sy+(ty-sy)*Math.max(0,k-tail);
   if(ctx.createLinearGradient){const g=ctx.createLinearGradient(bx,by,hx,hy);g.addColorStop(0,'rgba(160,190,255,0)');g.addColorStop(1,'rgba(255,255,255,.95)');ctx.strokeStyle=g;}else ctx.strokeStyle='#fff';
   ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(hx,hy);ctx.stroke();ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(hx,hy,3.5,0,Math.PI*2);ctx.fill();}
  else{const f=1-(age-1500)/600;ctx.fillStyle='rgba(200,220,255,'+(f*.35).toFixed(2)+')';ctx.fillRect(0,0,vw,vh);}
 }
}
function skyEffects(here){
 if(here==='Höhle'||!ctx.createLinearGradient)return;
 const h=gameHour();
 // Morgen- und Abendrot
 const glow=h>=4.5&&h<7.5?Math.sin((h-4.5)/3*Math.PI):h>=17&&h<20.5?Math.sin((h-17)/3.5*Math.PI):0;
 if(glow>0.01){ctx.fillStyle='rgba(255,'+(h<12?140:110)+',80,'+(0.16*glow)+')';ctx.fillRect(0,0,vw,vh);
  const g=ctx.createLinearGradient(0,0,0,vh*.45);g.addColorStop(0,'rgba(255,170,110,'+(0.22*glow)+')');g.addColorStop(1,'rgba(255,170,110,0)');ctx.fillStyle=g;ctx.fillRect(0,0,vw,vh*.45);}
 // Morgennebel
 const fog=h>=4.5&&h<9&&!['Wüste','Vulkanland','ash'].includes(here)?Math.max(0,1-Math.abs(h-6.3)/2.4):0;
 if(fog>0.01){for(let i=0;i<7;i++){const a=hash(i,77,921),b=hash(i,78,922),x=((a*vw*1.6+last*0.006*(1+a))%(vw+200))-100,y=b*vh,r=70+a*70;
   const g=ctx.createRadialGradient(x,y,4,x,y,r);g.addColorStop(0,'rgba(235,240,245,'+(0.38*fog)+')');g.addColorStop(1,'rgba(235,240,245,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}}
 // Blitze bei Gewitter
 if(weatherAt(hero.tx,hero.ty)==='Gewitter'&&!reducedMotion){const cyc=Math.floor(Date.now()/6500),ph=Date.now()%6500,s=hash(cyc,5,931);
  if(s<.7){const o=500+s*4000;if((ph>o&&ph<o+90)||(ph>o+170&&ph<o+230)){ctx.fillStyle='rgba(235,240,255,.45)';ctx.fillRect(0,0,vw,vh);
   let bx=hash(cyc,6,932)*vw,by=0;ctx.strokeStyle='#fffbe0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(bx,by);for(let i=0;i<7;i++){bx+=(hash(cyc,i,933)-.5)*30;by+=vh*.07;ctx.lineTo(bx,by);}ctx.stroke();}}}
}
function adventureSites(x0,y0,x1,y1){return MW.isCave(hero.tx,hero.ty)?[]:MWAdventure.sitesIn(x0,y0,x1,y1,MonsterUI.getState().adventure);}
function drawAdventure(p){
 const x=(p.x+.5)*TILE-camera.x,y=(p.y+.8)*TILE-camera.y,s=MonsterUI.getState().adventure;
 if(p.kind==='bridge'&&s.done[p.id])return;
 const R=(a,b,w,h,c)=>rect(ctx,x+a,y+b,w,h,c);
 if(p.kind==='material'){
  if(MWWorldArt.draw(ctx,p.material,x,y,17)){R(-1,-17,2,2,'#fff7cd');return;}
  R(-6,-3,12,4,'#293b4066');if(p.material==='herb'){R(-1,-9,2,9,'#73bc62');R(-5,-8,5,4,'#b2e681');R(1,-12,5,5,'#8bd572');R(0,-14,2,3,'#f8da80');}
  else if(p.material==='wood'){R(-5,-7,11,6,'#744a30');R(-6,-6,4,4,'#c89b5d');R(-5,-5,2,2,'#805237');}
  else if(p.material==='ore'){R(-6,-7,12,7,'#485563');R(-4,-10,7,5,'#a1b7c8');R(1,-7,4,3,'#e1db94');}
  else{R(-5,-6,10,6,'#b47f78');R(-4,-8,8,7,'#f2c5ad');R(-1,-9,2,7,'#fff2d6');}
  R(-1,-17,2,2,'#fff7cd');return;
 }
 if(p.kind==='bridge'&&MWWorldArt.ready('bridge-broken')&&MWWorldArt.ready('warning-sign')){for(const tile of p.tiles){const a=(tile.x+.5)*TILE-camera.x,b=(tile.y+.5)*TILE-camera.y;MWWorldArt.draw(ctx,'bridge-broken',a,b,17);}MWWorldArt.draw(ctx,'warning-sign',x,y,21);}
 else if(p.kind==='bridge'){for(const tile of p.tiles){const a=(tile.x+.5)*TILE-camera.x,b=(tile.y+.5)*TILE-camera.y;rect(ctx,a-6,b-3,12,3,'#8e6849');rect(ctx,a+2,b-6,3,5,'#bb925b');}R(-5,-17,10,13,'#6a452d');R(-4,-16,8,7,'#e7c186');R(-1,-15,2,4,'#47342b');}
 else if(p.kind==='light'){if(!MWWorldArt.draw(ctx,s.done[p.id]?'light-on':'light-off',x,y,37)){R(-7,-3,14,4,'#35424c');R(-5,-28,10,26,'#c9ccc4');R(-5,-19,10,3,'#a95147');R(-7,-31,14,8,'#46585b');R(-4,-30,8,5,s.done[p.id]?'#ffeb8b':'#343b42');R(-8,-33,16,3,'#9b5549');}if(s.done[p.id]){ctx.save();ctx.globalAlpha=.16;ctx.fillStyle='#ffec8c';ctx.beginPath();ctx.moveTo(x,y-27);ctx.lineTo(x+65*Math.cos(last*.001),y-27+24*Math.sin(last*.001)-20);ctx.lineTo(x+65*Math.cos(last*.001),y-27+24*Math.sin(last*.001)+20);ctx.fill();ctx.restore();}}
 else if(p.kind==='lab'){if(!MWWorldArt.draw(ctx,'lab',x,y,36)){R(-13,-5,26,6,'#32393d');R(-12,-22,24,17,'#697980');R(-15,-25,30,4,'#384a52');R(-10,-19,6,6,'#8bd4c8');R(4,-19,6,6,'#3b5f69');R(-3,-15,6,10,'#273437');R(-2,-24,4,2,'#f5ad55');}}
 else if(p.kind==='ghost'){if(!MWWorldArt.draw(ctx,'ghost',x,y,47,{width:46,height:26})){ctx.save();ctx.globalAlpha=.8;for(let i=-1;i<=1;i++){R(i*13-6,-17-Math.abs(i)*3,12,14,'#53617e');R(i*13-7,-20-Math.abs(i)*3,14,4,'#b9b5df');R(i*13-2,-13,4,5,'#bef1f4');}ctx.globalAlpha=.27;R(-22,-7,44,6,'#d7efff');ctx.restore();}}
 else if(p.kind==='duel'){const a=MWAdventure.encounter(p,'first'),b=MWAdventure.encounter(p,'second'),j=reducedMotion?0:Math.sin(last*.006)*3;for(const [m,dx] of [[a,-10+j],[b,10-j]]){const im=wildSprite(m.species);if(im&&(im.getContext||im.complete&&im.naturalWidth))drawWeedmonSprite(im,x+dx-12,y-26,24);}R(-1,-24,2,8,'#ffec99');R(-4,-21,8,2,'#fff4c4');}
 if(!s.done[p.id]){R(-2,3,4,3,'#ffe19b');}
}

/* ================= Dorfleben: Tagesablauf, Wege, Berufe, Gespräche, Reaktionen, Regen ================= */
const HOME_FOLK=[
 {id:'hv1',name:'Bauer Hannes',prof:'farmer',pal:{shirt:'#8a6a3a',trim:'#e7d7a5',hair:'#6a4a2a',skin:'#e0b48f',pants:'#4f4a3a',hat:'#c9a45a'}},
 {id:'hv2',name:'Fischerin Wiebke',prof:'angler',pal:{shirt:'#3f6f8f',trim:'#e6eef2',hair:'#c9a060',skin:'#f0c9a3',pants:'#34404a'}},
 {id:'hv3',name:'Kind',prof:'child',small:true,pal:{shirt:'#e06a8a',trim:'#ffe0a0',hair:'#5a3a26',skin:'#f0c9a3',pants:'#4a5f8a'}},
 {id:'hv4',name:'Kind',prof:'child',small:true,pal:{shirt:'#5fae52',trim:'#f6f0a0',hair:'#e1b65a',skin:'#e0b48f',pants:'#3f4a6a'}},
 {id:'hv5',name:'Nachbarin Gerda',prof:'social',pal:{shirt:'#9a5f8a',trim:'#f0d0e0',hair:'#c8c0b8',skin:'#e9c09a',pants:'#4a3a46'}},
 {id:'hv6',name:'Schmied Bernd',prof:'social',pal:{shirt:'#5a4a40',trim:'#c98a4a',hair:'#2a2226',skin:'#d7a77f',pants:'#3a3330'}}
];
const PROF_BY_NAME={Bauer:'farmer',Hirte:'farmer',Fischerin:'angler',Kind:'child'};
/* Mehr Leben in Dörfern: zusätzliche Bewohner (nur Alltagsfiguren, keine Händler oder Quests)
   und Haus-Weedmons, die ihren Besitzern hinterherlaufen. */
const EXTRA_FOLK=[['Bäckerin','social'],['Gärtner','farmer'],['Hirtin','farmer'],['Fischer','angler'],['Kind','child'],['Kind','child'],['Oma','social'],['Opa','social'],['Postbotin','social'],['Musikant','social'],['Wanderer','social'],['Weedmon-Fan','social'],['Bäuerin','farmer'],['Anglerin','angler'],['Händlersohn','child']];
const FOLK_SHIRTS=['#4f7d5c','#7a5b9a','#3f6f9e','#d9763f','#b5484a','#5d8a8a','#8a6a3a','#c9a03f','#6b5aa8','#e06a8a'],FOLK_HAIR=['#3a2b26','#c0643f','#e1b65a','#7a7a72','#5d4035','#e8e4dc','#1f1a24','#9a5a2a'],FOLK_SKIN=['#efc6a0','#e2b893','#c99673','#a8754f','#f0c9a3','#8a5a3a'],FOLK_PANTS=['#3d3550','#2f3a4a','#4a4136','#3f5f8a','#5a4a3a'];
function extraFolk(key,n,base){
 const out=[];for(let i=0;i<n;i++){const h=k=>hash(base+i*13,k,881),[name,prof]=EXTRA_FOLK[Math.floor(h(1)*EXTRA_FOLK.length)],old=name==='Oma'||name==='Opa';
  out.push({id:'x'+i+'@'+key,role:'villager',name,prof,small:prof==='child',seed:Math.floor(h(2)*1000)+40+i,
   pal:{shirt:FOLK_SHIRTS[Math.floor(h(3)*FOLK_SHIRTS.length)],trim:'#e9e0b8',hair:old?'#e8e4dc':FOLK_HAIR[Math.floor(h(4)*FOLK_HAIR.length)],skin:FOLK_SKIN[Math.floor(h(5)*FOLK_SKIN.length)],pants:FOLK_PANTS[Math.floor(h(6)*FOLK_PANTS.length)]}});}
 return out;
}
let petPool=null;
function petSpecies(seed){
 if(!petPool){const S=MWMonsters.SPECIES;petPool=Object.keys(S).filter(id=>{const d=S[id];return d&&!d.from&&d.evolve&&!d.legendary&&!d.elite&&!d.meteorOnly&&!d.boss&&!d.starter;});}
 return petPool.length?petPool[Math.floor(hash(seed,7,883)*petPool.length)]:null;
}
function drawFolkPet(a,x,y){
 if(!a.pet)return;const img=wildSprite(a.pet);if(!img||!(img.getContext||(img.complete&&img.naturalWidth)))return;
 const side=a.dir==='left'?1:a.dir==='right'?-1:(a.seed%2?1:-1),size=a.f.small?20:24,hop=a.moving?Math.abs(Math.sin(last*0.02+a.seed))*3:Math.abs(Math.sin(last*0.003+a.seed))*1.2;
 const px=x+side*13,py=y+(a.dir==='up'?-3:2);rect(ctx,px-5,py+1,10,2,'#00000030');
 ctx.save();ctx.translate(Math.round(px),Math.round(py-hop));ctx.scale(side,1);drawWeedmonSprite(img,-size/2,-size,size);ctx.restore();
}
const villages=new Map(),agents=new Map();let agentLast=0;
function homeVillage(){
 if(villages.has('home'))return villages.get('home');
 const res=MW.houses.filter(b=>!b.kind);
 const v={key:'home',label:'Sonnenruh',x:112,y:127,r:12,houses:MW.houses,resid:res.length?res:MW.houses,merchant:null,folk:[...HOME_FOLK.map((f,i)=>({...f,role:'villager',seed:i*7+3,home:{key:'home',label:'Sonnenruh',name:'Sonnenruh'}})),...extraFolk('home',4,77)]};
 villages.set('home',v);return v;
}
function settlementVillage(s){
 if(villages.has(s.key))return villages.get(s.key);
 const res=s.houses.filter(b=>!b.kind),m=s.npcs.find(n=>n.role==='merchant');
 const v={key:s.key,label:s.label,x:s.x,y:s.y,r:s.r,houses:s.houses,resid:res.length?res:s.houses,merchant:m,s,
  folk:[...s.npcs.filter(n=>n.role==='villager').map((n,i)=>({...n,prof:n.small||n.name==='Kind'?'child':PROF_BY_NAME[n.name]||'social',seed:Math.floor(hash(s.ci+i,s.cj,441)*1000)+i})),...extraFolk(s.key,s.town?6:4,s.ci*977+s.cj*131)]};
 villages.set(s.key,v);if(villages.size>40)villages.delete(villages.keys().next().value);return v;
}
function villagesNear(){
 const out=[];if(indoor||MW.isCave(hero.tx,hero.ty))return out;
 if(MW.isHome(hero.tx,hero.ty)&&Math.abs(hero.tx-112)<40&&Math.abs(hero.ty-127)<40)out.push(homeVillage());
 const ci=Math.floor(hero.tx/MW.CELL),cj=Math.floor(hero.ty/MW.CELL);
 for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){const s=MW.settlement(i,j);if(s&&Math.abs(s.x-hero.tx)<s.r+30&&Math.abs(s.y-hero.ty)<s.r+40)out.push(settlementVillage(s));}
 return out;
}
const okTile=(x,y)=>walk(x,y)&&!cell(x,y).object&&!(cell(x,y+1).house?.y===y+1);
function nearOk(x,y,rad=3){for(let r=0;r<=rad;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;if(okTile(x+dx,y+dy))return {x:x+dx,y:y+dy};}return null;}
function villageSpot(v,kind,seed){
 v.spots=v.spots||{};const key=kind+seed;if(v.spots[key]!==undefined)return v.spots[key];let p=null;
 if(kind==='plaza')p=nearOk(v.x+Math.round((hash(seed,1,451)-.5)*4),v.y+Math.round((hash(seed,2,452)-.5)*4));
 else if(kind==='field'){for(let k=0;k<12&&!p;k++){const a=hash(seed,k,453)*Math.PI*2,d=v.r+2+hash(seed,k,454)*4,x=Math.round(v.x+Math.cos(a)*d),y=Math.round(v.y+Math.sin(a)*d);const c=cell(x,y);if(okTile(x,y)&&c.t===T.GRASS)p={x,y};}}
 else if(kind==='shore'){let best=null,bd=1e9;for(let y=v.y-v.r-16;y<=v.y+v.r+16;y++)for(let x=v.x-v.r-16;x<=v.x+v.r+16;x++){if(!okTile(x,y))continue;if(![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>cell(x+a,y+b).t===T.WATER))continue;const d=(x-v.x)**2+(y-v.y)**2+hash(x,y,455)*30;if(d<bd){bd=d;best={x,y};}}p=best;}
 else if(kind==='market')p=v.merchant?nearOk(v.merchant.x,v.merchant.y+1,2):null;
 else if(kind==='neighbor'){const b=v.resid[seed%v.resid.length];p=b?nearOk(b.door.x+1,b.door.y+1,2):null;}
 v.spots[key]=p;return p;
}
function homeDoor(v,f){const b=v.resid[f.seed%v.resid.length];return nearOk(b.door.x,b.door.y,2)||{x:v.x,y:v.y};}
const raining=()=>['Regen','Gewitter'].includes(weatherAt(hero.tx,hero.ty));
function wantsHome(f){const h=gameHour();return h<6.5||h>=21.2||(h>=20.4&&hash(f.seed,3,456)<.6)||(raining()&&hash(f.seed,4,457)<.5);}
function nextGoal(a){
 const f=a.f,v=a.v,s=a.seed+(a.step++)*17;
 if(wantsHome(f))return {to:a.door,act:'home',stay:0};
 if(f.prof==='farmer')return {to:villageSpot(v,'field',f.seed)||a.door,act:'work',stay:35+hash(s,1,458)*40};
 if(f.prof==='angler'&&villageSpot(v,'shore',f.seed))return {to:villageSpot(v,'shore',f.seed),act:'fish',stay:50+hash(s,1,459)*50};
 if(f.prof==='child'){const c=villageSpot(v,'plaza',3);return {to:c?nearOk(c.x+Math.round((hash(s,2,460)-.5)*7),c.y+Math.round((hash(s,3,461)-.5)*5),2):a.door,act:'play',stay:.6+hash(s,4,462)*2.4,run:true};}
 if(f.prof==='farmer'&&!villageSpot(v,'field',f.seed))f.prof='social';
 const r=hash(s,5,463),kind=r<.65?'plaza':r<.75&&v.merchant?'market':'neighbor';
 const base=villageSpot(v,kind,kind==='neighbor'?Math.floor(hash(s,6,464)*9):0)||villageSpot(v,'plaza',0);
 const idx=v.folk.indexOf(f),off=(idx%2?1:-1)*(1+(Math.floor(idx/2)%2)),spot=base&&okTile(base.x+off,base.y)?{x:base.x+off,y:base.y}:base;
 return {to:spot,act:kind==='market'?'shop':'chat',stay:14+hash(s,7,465)*24};
}
/* Wege für Dorfbewohner: meiden zusätzlich die Reihe direkt hinter (über) einem Haus,
   weil das Dach dort über die Figuren ragt und es sonst so aussieht, als liefen sie durchs Haus. */
function behindHouse(x,y){const h=cell(x,y+1).house;return !!h&&h.y===y+1&&!cell(x,y).house;}
function folkPath(sx,sy,tx,ty){
 const ok=(x,y)=>walk(x,y)&&!behindHouse(x,y);
 if(!walk(sx,sy))return null;
 let gx=tx,gy=ty;if(!ok(gx,gy)){const n=[[0,1],[1,0],[-1,0],[0,2],[1,1],[-1,1]].map(([dx,dy])=>[tx+dx,ty+dy]).find(([x,y])=>ok(x,y));if(!n)return null;[gx,gy]=n;}
 const key=(x,y)=>x+','+y,prev=new Map([[key(sx,sy),null]]),q=[[sx,sy]];let found=false;
 for(let i=0;i<q.length&&q.length<2500;i++){const [x,y]=q[i];if(x===gx&&y===gy){found=true;break;}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(prev.has(k)||!ok(nx,ny))continue;prev.set(k,[x,y]);q.push([nx,ny]);}}
 if(!found)return null;const out=[];for(let c=[gx,gy];c&&!(c[0]===sx&&c[1]===sy);c=prev.get(key(c[0],c[1])))out.push({x:c[0],y:c[1]});return out.reverse();
}
function agentFor(v,f){
 let a=agents.get(f.id);if(a)return a;
 a={f,v,id:f.id,seed:f.seed,step:0,path:[],stay:0,act:'idle',dir:'down',moving:false,inside:false,wave:0,talk:null};
 if(f.prof!=='angler'&&hash(f.seed,5,882)<.45)a.pet=petSpecies(f.seed);
 a.door=homeDoor(v,f);
 if(wantsHome(f)){a.x=a.door.x;a.y=a.door.y;a.inside=true;a.act='home';}
 else{const g=nextGoal(a),p=g.to||a.door;a.x=p.x;a.y=p.y;a.act=g.act;a.stay=Date.now()+hash(a.seed,9,466)*g.stay*1000;a.run=g.run;}
 agents.set(f.id,a);if(agents.size>120)agents.delete(agents.keys().next().value);return a;
}
function updateAgents(){
 const now=Date.now(),dt=Math.min(0.2,(now-(agentLast||now))/1000);agentLast=now;
 const list=[];for(const v of villagesNear())for(const f of v.folk)list.push(agentFor(v,f));
 for(const a of list){
  const near=Math.abs(hero.tx-a.x)+Math.abs(hero.ty-a.y);
  if(a.inside){if(!wantsHome(a.f)&&hash(a.seed,Math.floor(now/20000),467)<.5){a.inside=false;a.act='idle';a.stay=0;}else continue;}
  if(a.path.length){
   if(near<1.6&&!a.run){a.moving=false;continue;}           // bleibt kurz stehen, wenn du im Weg bist
   const sp=(a.run?2.4:raining()?2.1:1.25)*dt;let left=sp;
   while(left>0&&a.path.length){const t=a.path[0],dx=t.x-a.x,dy=t.y-a.y,d=Math.hypot(dx,dy);if(d<=left){a.x=t.x;a.y=t.y;a.path.shift();left-=d;}else{a.x+=dx/d*left;a.y+=dy/d*left;left=0;}if(Math.abs(dx)>Math.abs(dy))a.dir=dx>0?'right':'left';else if(dy)a.dir=dy>0?'down':'up';}
   a.moving=true;
   if(!a.path.length){a.moving=false;if(a.goal.act==='home'){a.inside=true;a.act='home';}else{a.act=a.goal.act;a.stay=now+a.goal.stay*1000;}}
   continue;
  }
  a.moving=false;
  if(now<a.stay&&!(wantsHome(a.f)&&a.act!=='home'))continue;
  const g=nextGoal(a);a.goal=g;a.run=!!g.run;
  if(!g.to){a.stay=now+5000;continue;}
  const p=folkPath(Math.round(a.x),Math.round(a.y),g.to.x,g.to.y)||MW.path(Math.round(a.x),Math.round(a.y),g.to.x,g.to.y,'walk',2500);
  if(p&&p.length)a.path=p;else if(g.act==='home'){a.inside=true;a.act='home';}else{a.act=g.act;a.stay=now+g.stay*1000;}
 }
 // Gespräche: zwei Plauderer stehen nah beieinander
 const chatters=list.filter(a=>!a.inside&&!a.moving&&(a.act==='chat'||a.act==='shop'));
 for(const a of chatters){a.talk=null;}
 for(let i=0;i<chatters.length;i++)for(let j=i+1;j<chatters.length;j++){const a=chatters[i],b=chatters[j];if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<=2.5&&!a.talk&&!b.talk){a.talk=b;b.talk=a;a.dir=b.x>a.x?'right':b.x<a.x?'left':b.y>a.y?'down':'up';b.dir=a.x>b.x?'right':a.x<b.x?'left':a.y>b.y?'down':'up';}}
 return list;
}
const CHAT_LINES=['…','Haha!','Echt?','Na so was!','Hmm …','Genau!','Ach was!','♪','Hihi','Stimmt!'];
function speech(x,y,text,col='#fffbe8'){
 if(!ctx.measureText)return;ctx.font='bold 7px sans-serif';const w=Math.ceil(ctx.measureText(text).width)+7,b=Math.round(Math.sin(last*0.006)*1);
 const bx=Math.round(x-w/2),by=Math.round(y-12+b);rect(ctx,bx-1,by-1,w+2,11,'#1a2b25');rect(ctx,bx,by,w,9,col);rect(ctx,Math.round(x)-1,by+9,3,2,'#1a2b25');rect(ctx,Math.round(x),by+9,1,1,col);
 ctx.fillStyle='#1a2b25';ctx.textAlign='center';ctx.fillText(text,Math.round(x)+.5,by+7);
}
// Rain gear, painted once per colour at the same density as the NPC sheets.
const rainDyes=[
 ['#792e47','#c13e50','#f66052','#ffaf79'],
 ['#243764','#325497','#438dd2','#8ce3ff'],
 ['#884a2b','#d77c30','#ffb937','#ffeb8c'],
 ['#124947','#137567','#3ab989','#a2edac'],
 ['#4c2b64','#824488','#c768af','#ffb6cf']
];
const rainCaps=new Map();
function rainCap(index){
 if(rainCaps.has(index))return rainCaps.get(index);
 const cv=document.createElement('canvas');cv.width=50;cv.height=28;
 const g=cv.getContext('2d'),[shade,deep,base,shine]=rainDyes[index],ink='#211d35';
 g.lineJoin='round';g.lineCap='round';
 function paint(fill,edge,width){
  if(fill){g.fillStyle=fill;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke()}
 }
 // The curved back hem shows through below the panels.
 g.beginPath();g.moveTo(2,22);g.quadraticCurveTo(25,31,48,22);
 g.lineTo(25,10);g.closePath();paint(shade,ink,1.5);
 const ribs=[[2,22,6,5],[10,24,12,5],[20,25,20,6],[31,25,31,6],[41,24,39,5],[48,22,44,5]];
 const panels=[deep,base,base,deep,shade];
 for(let i=0;i<5;i++){
  const [x,y,c,d]=ribs[i],[X,Y,C,D]=ribs[i+1];
  g.beginPath();g.moveTo(25,4);g.quadraticCurveTo(c,d,x,y);
  g.quadraticCurveTo((x+X)/2,Math.min(y,Y)-4,X,Y);
  g.quadraticCurveTo(C,D,25,4);g.closePath();paint(panels[i],ink,1.35);
  g.beginPath();g.moveTo(x+.5,y-2);g.quadraticCurveTo((x+X)/2,Math.min(y,Y)-5,X-.5,Y-2);
  paint(null,i<3?shine:base,1.2);
 }
 g.beginPath();g.moveTo(11,17);g.quadraticCurveTo(14,9,22,6);g.lineTo(16,14);g.closePath();paint(shine);
 g.beginPath();g.moveTo(22,16);g.lineTo(24,7);g.quadraticCurveTo(28,9,28,14);g.closePath();paint(shine);
 g.fillStyle=ink;g.fillRect(23,0,4,5);g.fillRect(21,3,8,2);
 g.fillStyle='#ffcb70';g.fillRect(24,1,2,3);
 g.fillStyle='#fff5d8';g.fillRect(16,10,2,2);g.fillRect(13,13,2,1);
 rainCaps.set(index,cv);return cv;
}
function rainHandle(x,y,side,s,profileView){
 // Draw behind the body so the shaft never crosses a face.
 ctx.save();ctx.translate(x,y);ctx.scale(side*s,s);
 ctx.lineCap='round';
 const grip=profileView?3.3:5.5;
 ctx.beginPath();ctx.moveTo(2,-29);ctx.lineTo(grip,-8.5);
 ctx.quadraticCurveTo(grip+.5,-6.2,grip+1.8,-8.4);
 ctx.strokeStyle='#271f31';ctx.lineWidth=1.8;ctx.stroke();
 ctx.strokeStyle='#f1c58a';ctx.lineWidth=.72;ctx.stroke();ctx.restore();
}
function drawAgent(a){
 const x=(a.x+.5)*TILE-camera.x,y=(a.y+.8)*TILE-camera.y,now=Date.now(),near=Math.abs(hero.tx-a.x)+Math.abs(hero.ty-a.y);
 let dir=a.dir,bob=a.moving?Math.abs(Math.sin(last*(a.run?0.03:0.018)))*1.3:0,dy=0;
 if(!a.moving&&near<=3&&!a.talk)dir=hero.tx>a.x+.4?'right':hero.tx<a.x-.4?'left':hero.ty>a.y?'down':'up';
 if(!a.moving&&a.act==='work'){dy=Math.max(0,Math.sin(last*0.008+a.seed))*2;if(Math.sin(last*0.008+a.seed)>.95)for(let i=0;i<2;i++)rect(ctx,x+(dir==='left'?-8:8)+i*2,y-2-i,2,2,'#7a5a3a');}
 if(!a.moving&&a.act==='play')bob=Math.abs(Math.sin(last*0.014+a.seed))*3;
 if(!a.moving&&a.act==='fish'){const water=[[1,0,'right'],[-1,0,'left'],[0,1,'down'],[0,-1,'up']].find(([dx,dy2])=>cell(Math.round(a.x)+dx,Math.round(a.y)+dy2).t===T.WATER);if(water&&near>3)dir=water[2];
  if(water){const wd=water,hx=x+(dir==='left'?-4:dir==='right'?4:2),hy=y-14,tx=x+wd[0]*20,ty=y+wd[1]*16-2+Math.sin(last*0.004+a.seed)*1.5;
  ctx.strokeStyle='#5a4030';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx+wd[0]*10,hy-6+wd[1]*4);ctx.stroke();ctx.strokeStyle='#e8eef0aa';ctx.beginPath();ctx.moveTo(hx+wd[0]*10,hy-6+wd[1]*4);ctx.lineTo(tx,ty);ctx.stroke();rect(ctx,tx-1,ty-1,3,3,'#e2533f');}}
 if(a.dir==='up')drawFolkPet(a,x,y);
 const npc={...a.f,x:a.x,y:a.y},px=Math.round(x),py=Math.round(y-bob+dy);
 const wet=raining(),small=wet?MWNpcArt.profile(npc).small:a.f.small;
 const side=dir==='left'?-1:dir==='right'?1:a.seed%2?1:-1,s=small ? .82 : 1;
 if(wet)rainHandle(px,py,side,s,dir==='left'||dir==='right');
 drawNpcArt(npc,px,py,dir,a.f.small);
 if(a.dir!=='up')drawFolkPet(a,x,y);
 const top=wet?py-39*s:y-(a.f.small?24:29)-bob;
 if(wet)ctx.drawImage(rainCap(Math.abs(a.seed)%rainDyes.length),px+(side*2-12.5)*s,top,25*s,14*s);
 if(a.talk&&!a.moving){const k=Math.floor((now+a.seed*311)/1700),mine=(k%2===0)===(a.seed<a.talk.seed);if(mine&&hash(k,a.seed,468)<.8)speech(x,top,CHAT_LINES[Math.floor(hash(k,a.seed,469)*CHAT_LINES.length)]);}
 else if(near<=4&&!a.moving){
  if(!a.wave||now-a.wave>45000)a.wave=now;
  if(now-a.wave<2200){const st=MonsterUI.getState(),badges=new Set(st.badges.map(b=>b.key)).size,nm=(MonsterUI.hero()?.name||'').slice(0,10);
   speech(x,top,badges&&nm?'Hallo '+nm+'! 👋':['Hallo! 👋','Hi! 👋','Moin! 👋'][a.seed%3]);}
 }
}
function merchantStall(v){
 const m=v.merchant;if(!m)return null;const sx=m.x+1,sy=m.y;if(!walk(sx,sy))return null;return {x:sx,y:sy,v};
}
function drawStall(st){
 const x=Math.round((st.x+.5)*TILE-camera.x),y=Math.round((st.y+.85)*TILE-camera.y),h=gameHour(),open=h>=7&&h<20,setting=h>=6.3&&h<7;
 if(!setting&&MWWorldArt.draw(ctx,open?MWWorldArt.variant('stall',zone(st.x,st.y),st.x,st.y):'stall-closed',x,y,26))return;
 rect(ctx,x-9,y-2,18,3,'#00000033');rect(ctx,x-8,y-10,16,8,'#8a6236');rect(ctx,x-8,y-10,16,2,'#a5733f');
 if(open||setting){rect(ctx,x-9,y-22,2,12,'#6a4a2a');rect(ctx,x+7,y-22,2,12,'#6a4a2a');for(let i=0;i<5;i++)rect(ctx,x-10+i*4,y-24,4,4,i%2?'#f0e6d0':'#d9574f');
  if(open){rect(ctx,x-6,y-13,3,3,'#e2533f');rect(ctx,x-2,y-13,3,3,'#f2c94c');rect(ctx,x+2,y-13,3,3,'#7fc06a');}
  else{const p=(h-6.3)/0.7;rect(ctx,x-6,y-13,Math.round(10*p),3,'#c9a06a');}}
 else{rect(ctx,x-8,y-13,16,3,'#5f6a5a');rect(ctx,x-7,y-14,14,1,'#7a8574');}
}
/* Sichtbare Objekte/Wasser nur neu einsammeln, wenn sich der Ausschnitt oder die Welt ändert (spart viele cell()-Abfragen pro Bild) */
function scanObjects(x0,y0,x1,y1){
 const key=x0+','+y0+','+x1+','+y1+'|'+clearedSig+'|'+homeSig+'|'+terrainDetailHD;if(key===scanKey)return scanItems;
 const items=[],sparks=[],puds=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const c=cell(x,y),{object,t}=c;
  {const tt=terrain(x,y);if((tt===T.WATER||tt===T.LAVA)&&hash(x,y,8)>=.7)sparks.push({x,y,tt,h:hash(x,y,8),h9:hash(x,y,9)});}
  if(hash(x,y,557)>=.9&&(t===T.GRASS||t===T.PATH)&&!object)puds.push({x,y});
  if(TREE_OBJECTS.has(object)){const z=zone(x,y);items.push({x,y,object,t,z,tv:terrainHD&&MWTreeArt.ready()?MWTreeArt.variant(object,z,x,y):-1});}
  else if(object==='flower'||object==='reed'||object==='bones'||object==='cave'||object==='down'||object==='rock'||object==='exit'||object==='up'||object==='well'||object==='crystal'||object==='chest')items.push({x,y,object,t});
  else if(object==='obst')items.push({x,y,object,t,obst:c.obst,z:zone(x,y)});
  else if(!object&&(t===T.WATER||t===T.LAVA))items.push({x,y,object,t,z:!MW.isHomeLook(x,y)&&ZONES[c.biome]?c.biome:zone(x,y)});}
 scanKey=key;scanItems=items;scanSparks=sparks;scanPuddles=puds;return items;
}
function invalidateScan(){scanKey='';}
/* Bäume ohne Wind: alle HD-Bäume eines Gebiets einmal auf eine Ebene zeichnen statt jedes Bild einzeln.
   Nur Bäume, hinter denen gerade etwas steht, werden zusätzlich darübergezeichnet. */
function treeLayerActive(){return !treeSway&&terrainHD&&MWTreeArt.ready();}
function getTreeChunk(cx,cy){
 const sig=clearedSig+'|'+homeSig;if(sig!==treeChunkSig){treeChunks.clear();treeChunkSig=sig;}
 const key=cx+','+cy;let cv=treeChunks.get(key);if(cv)return cv;
 const n=CHUNK*TILE;cv=document.createElement('canvas');cv.width=cv.height=n*WORLD_DETAIL;const c=cv.getContext('2d');c.setTransform(WORLD_DETAIL,0,0,WORLD_DETAIL,0,0);
 const list=[];for(let ty=cy*CHUNK-1;ty<cy*CHUNK+CHUNK+5;ty++)for(let tx=cx*CHUNK-3;tx<cx*CHUNK+CHUNK+3;tx++){const o=cell(tx,ty).object;if(TREE_OBJECTS.has(o))list.push([tx,ty,o]);}
 list.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 for(const [tx,ty,o] of list)MWTreeArt.draw(c,o,zone(tx,ty),tx,ty,(tx+.5)*TILE-cx*n,(ty+.8)*TILE-cy*n,0);
 treeChunks.set(key,cv);if(treeChunks.size>20)treeChunks.delete(treeChunks.keys().next().value);return cv;
}
function treeOccluders(drawable,trees){
 const ents=drawable.filter(d=>d.ex!==undefined);if(!ents.length)return;
 for(const t of trees){
  const z=zone(t.x,t.y),i=MWTreeArt.variant(t.object,z,t.x,t.y);if(i<0)continue;const g=MWTreeArt.geometry(i,t.x,t.y),half=g.size/2,top=t.sy-g.offset,bottom=top+g.size;
  for(const e of ents){if(e.y>=t.sy)continue;const ew=(e.ew||22)/2,eh=e.eh||34;
   if(e.ex+ew>t.sx-half&&e.ex-ew<t.sx+half&&e.y>top&&e.y-eh<bottom){drawable.push({y:t.sy,fn:()=>MWTreeArt.draw(ctx,t.object,z,t.x,t.y,t.sx,t.sy,0)});break;}}
 }
}
function setTreeSway(on){treeSway=!!on;try{localStorage.setItem(TREE_SWAY_KEY,on?'on':'off');}catch{}scanKey='';}
/* Bewegtes Wasser/Lava: die Strömung ändert sich nur alle ~135 ms um einen Pixel.
   Deshalb wird sie in ein Bild für den Ausschnitt (+2 Felder Rand) gezeichnet und nur bei einem neuen
   Strömungsschritt oder nach größerer Kamerabewegung neu erstellt. */
function waterOverlay(step){
 const x0=Math.floor(camera.x/TILE)-WATER_PAD,y0=Math.floor(camera.y/TILE)-WATER_PAD,w=Math.ceil(vw/TILE)+WATER_PAD*2+1,h=Math.ceil(vh/TILE)+WATER_PAD*2+1,v=waterView;
 const inside=v.cv&&x0>=v.x0&&y0>=v.y0&&x0+w<=v.x0+v.w&&y0+h<=v.y0+v.h;
 if(v.step===step&&inside)return v.any?v:null;
 const nx=x0-WATER_PAD,ny=y0-WATER_PAD,nw=w+WATER_PAD*2,nh=h+WATER_PAD*2;
 if(!v.cv)v.cv=document.createElement('canvas');
 if(v.cv.width!==nw*TILE*WORLD_DETAIL||v.cv.height!==nh*TILE*WORLD_DETAIL){v.cv.width=nw*TILE*WORLD_DETAIL;v.cv.height=nh*TILE*WORLD_DETAIL;}
 const c=v.cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,v.cv.width,v.cv.height);c.setTransform(WORLD_DETAIL,0,0,WORLD_DETAIL,0,0);
 const time=step*135||1;let any=false;
 for(let y=ny;y<ny+nh;y++)for(let x=nx;x<nx+nw;x++){const cl=cell(x,y);if(cl.object||(cl.t!==T.WATER&&cl.t!==T.LAVA))continue;any=true;MWTerrainDetail.flow(c,cl.t,zone(x,y),x,y,(x-nx)*TILE,(y-ny)*TILE,TILE,time,terrain);}
 Object.assign(v,{step,x0:nx,y0:ny,w:nw,h:nh,any});return any?v:null;
}
function draw(){
 if(indoor){drawIndoor();return;}
 const hd=MWTerrainArt.worldReady(),detail=hd&&MWTerrainDetail.ready(),props=hd&&MWTerrainDetail.ready("props"),grassArt=(MWWorldArt.ready("grass-tuft")?1:0)|(MWWorldArt.ready("fern")?2:0);
 if(terrainHD!==hd||terrainDetailHD!==detail||terrainPropsHD!==props||grassArtHD!==grassArt){terrainHD=hd;terrainDetailHD=detail;terrainPropsHD=props;grassArtHD=grassArt;invalidateTerrain();}
 ctx.fillStyle='#496e46';ctx.fillRect(0,0,vw,vh);
 const n=CHUNK*TILE;
 for(let cy=Math.floor(camera.y/n);cy<=Math.floor((camera.y+vh)/n);cy++)for(let cx=Math.floor(camera.x/n);cx<=Math.floor((camera.x+vw)/n);cx++)ctx.drawImage(getChunk(cx,cy),Math.round(cx*n-camera.x),Math.round(cy*n-camera.y),n,n);
 waterLayer=!!(terrainDetailHD&&!reducedMotion&&MWTerrainDetail.ready?.('materials'));
 if(waterLayer){const wv=waterOverlay(Math.floor(lifeTime()/135));if(wv)ctx.drawImage(wv.cv,Math.round(wv.x0*TILE-camera.x),Math.round(wv.y0*TILE-camera.y),wv.w*TILE,wv.h*TILE);}
 const treeLayer=treeLayerActive(),layeredTrees=[];
 if(marker){let x=(marker.x+.5)*TILE-camera.x,y=(marker.y+.5)*TILE-camera.y;ctx.strokeStyle='#fff0a2';ctx.lineWidth=1;ctx.strokeRect(Math.round(x-5),Math.round(y-5),10,10);rect(ctx,x-1,y-1,2,2,'#fff0a2')}
 const drawable=[];
 const x0=Math.floor(camera.x/TILE)-2,x1=Math.floor((camera.x+vw)/TILE)+2,y0=Math.floor(camera.y/TILE)-2,y1=Math.floor((camera.y+vh)/TILE)+3;
 for(const it of scanObjects(x0,y0,x1,y1)){const {x,y,object,t}=it,worldCell=it;let sx=(x+.5)*TILE-camera.x,sy=(y+.8)*TILE-camera.y;
 if(!object&&(t===T.WATER||t===T.LAVA)){
  const z=it.z;const flowed=terrainDetailHD&&(waterLayer||MWTerrainDetail.flow(ctx,t,z,x,y,Math.round(x*TILE-camera.x),Math.round(y*TILE-camera.y),TILE,lifeTime(),terrain));if(!flowed)MWLife.ground(ctx,x,y,sx-8,sy-13,lifeTime(),t===T.WATER?'water':'lava',z,ZONES[z]||ZONES['']);
 }
 if(object==='flower')drawWorldProp(object,x,y,sx,sy);
 else if(TREE_OBJECTS.has(object)){if(treeLayer&&it.tv>=0)layeredTrees.push({x,y,object,sx,sy});else drawable.push({y:sy,fn:()=>drawTreeObject(object,x,y,sx,sy)});}
 else if(object==='rock')drawable.push({y:sy,ex:sx,fn:()=>drawWorldProp(object,x,y,sx,sy)});
 else if(object==='reed'||object==='bones'||object==='cave')drawWorldProp(object,x,y,sx,sy);
 else if(object==='exit'||object==='up')drawable.push({y:sy-30,ex:sx,fn:()=>drawWorldProp(object,x,y,sx,sy)});
 else if(object==='down')drawWorldProp(object,x,y,sx,sy);
 else if(object==='obst'){const k=worldCell.obst,hh=hash(x,y,9),z=it.z;drawable.push({y:sy,ex:sx,fn:()=>drawObstacle(k,sx,sy,hh,z)});}
 else if(object==='well'||object==='crystal'||object==='chest')drawable.push({y:sy,ex:sx,fn:()=>drawWorldProp(object,x,y,sx,sy)});
 }
 drawPuddles(x0,y0,x1,y1);
 sparkles(x0,y0,x1,y1);
 footprints=footprints.filter(f=>last-f.at<7500);
 if(!indoor&&!MW.isCave(hero.tx,hero.ty))for(const n of MWMonsters.nestsIn(MW,x0,y0,x1,y1,Math.floor(Date.now()/86400000)))drawNest(n);
 for(const f of footprints)MWLife.footprint(ctx,(f.x+.5)*TILE-camera.x,(f.y+.5)*TILE-camera.y,f.dir,f.zone,last-f.at);
 for(const n of MW.npcsIn(x0,y0,x1,y1))if(n.role!=='villager'){const q=npcPosition(n);drawable.push({y:q.y,ex:q.x,fn:()=>drawNpc(n)});}
 for(const a of updateAgents())if(!a.inside&&a.x>=x0-1&&a.x<=x1+1&&a.y>=y0-1&&a.y<=y1+1)drawable.push({y:(a.y+.8)*TILE-camera.y,ex:(a.x+.5)*TILE-camera.x,fn:()=>drawAgent(a)});
 for(const v of villagesNear()){const st=merchantStall(v);if(st&&st.x>=x0&&st.x<=x1&&st.y>=y0&&st.y<=y1)drawable.push({y:(st.y+.85)*TILE-camera.y,ex:(st.x+.5)*TILE-camera.x,ew:40,fn:()=>drawStall(st)});}
 lampsInView=[];for(const b of MW.housesIn(x0,y0,x1+1,y1+1))for(const l of lampSpots(b)){lampsInView.push(l);drawable.push({y:(l.y+.8)*TILE-camera.y,ex:(l.x+.5)*TILE-camera.x,fn:()=>drawLamp(l)});}
 for(const r of rustlesIn(x0,y0,x1,y1))drawable.push({y:(r.y+.8)*TILE-camera.y,ex:(r.x+.5)*TILE-camera.x,fn:()=>drawRustle(r)});
 for(const e of worldEvents)drawable.push({y:(e.y+.8)*TILE-camera.y,ex:(e.x+.5)*TILE-camera.x,fn:()=>drawWorldEvent(e)});
 const sig=frontierSignals();if(sig.portal){const p=sig.portal;drawable.push({y:(p.y+.8)*TILE-camera.y,ex:(p.x+.5)*TILE-camera.x,fn:()=>drawRift(p)});}
 for(const p of expeditionSites())if(p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1)drawable.push({y:(p.y+.8)*TILE-camera.y,ex:(p.x+.5)*TILE-camera.x,fn:()=>drawExpeditionSite(p)});
 if(hunter)drawable.push({y:(hunter.y+.8)*TILE-camera.y,ex:(hunter.x+.5)*TILE-camera.x,fn:()=>hunter&&drawActor(hunter)});

 for(const b of MW.housesIn(x0,y0,x1+1,y1+1))drawable.push({y:(b.y+b.h)*TILE-camera.y,ex:(b.x+b.w/2)*TILE-camera.x,ew:b.w*TILE+8,eh:b.h*TILE+30,fn:()=>{const art=house(b);if(!reducedMotion){const c=art?art.chimney:{x:(b.x+b.w)*TILE-camera.x-11,y:b.y*TILE-camera.y-18};if(c)MWLife.smoke(ctx,c.x,c.y,lifeTime(),hash(b.x,b.y,314),isNight());}}});
 for(const p of adventureSites(x0,y0,x1,y1))drawable.push({y:(p.y+.8)*TILE-camera.y,ex:(p.x+.5)*TILE-camera.x,fn:()=>drawAdventure(p)});
 if(!MW.isCave(hero.tx,hero.ty))for(const a of MWLife.wildlifeIn(MW,x0,y0,x1,y1,last,isNight(),hero.x,hero.y,zone,reducedMotion))drawable.push({y:a.y-camera.y,ex:a.x-camera.x,fn:()=>MWLife.drawWildlife(ctx,a,a.x-camera.x,a.y-camera.y)});
 for(const mon of visibleWilds()){const q=wildPosition(mon);drawable.push({y:q.y,ex:q.x,fn:()=>drawWild(mon)});}
 const comp=companionPos();if(comp)drawable.push({y:comp.y-camera.y,ex:comp.x-camera.x,fn:()=>drawCompanion(comp)});
 for(const a of actorsIn(x0,y0,x1,y1))drawable.push({y:(a.y+.8)*TILE-camera.y,ex:(a.x+.5)*TILE-camera.x,fn:()=>drawActor(a)});
 if(!MW.isCave(hero.tx,hero.ty))drawHomePlot(x0,y0,x1,y1,drawable);
 drawFishing();
 drawClearFx();
 drawable.push({y:hero.y-camera.y,ex:hero.x-camera.x,fn:drawHero});
 if(treeLayer){for(let cy=Math.floor(camera.y/n);cy<=Math.floor((camera.y+vh)/n);cy++)for(let cx=Math.floor(camera.x/n);cx<=Math.floor((camera.x+vw)/n);cx++)ctx.drawImage(getTreeChunk(cx,cy),Math.round(cx*n-camera.x),Math.round(cy*n-camera.y),n,n);
  if(layeredTrees.length)treeOccluders(drawable,layeredTrees);}
 drawable.sort((a,b)=>a.y-b.y).forEach(d=>d.fn());
 const here=zone(hero.tx,hero.ty);
 if(snowy(here))weather('#ffffff',0.03,1);else if(here==='Vulkanland'||here==='ash')weather('#ff9a3c',-0.02,0.6);
 else if(here!=='Höhle'&&here!=='Wüste'&&!isNight())butterflies(x0,y0,x1,y1);
 atmosphere(here,x0,y0,x1,y1);
 skyEffects(here);
 meteorStreaks();
 if(!reducedMotion)MWLife.air(ctx,here,lifeTime(),vw,vh,isNight(),camera.x,camera.y);
 drawWaypoint();
}
const shade=document.createElement('canvas');
function atmosphere(here,x0,y0,x1,y1){
 const cave=here==='Höhle',dark=cave?0.35:darkness(),w=weatherAt(hero.tx,hero.ty);
 if(w==='Regen'||w==='Gewitter'){ctx.strokeStyle='rgba(205,225,255,.8)';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<(w==='Gewitter'?110:70);i++){const h=hash(i,3,93),h2=hash(i,5,94),x=((h*vw*1.4+last*0.09)%(vw+40))-20,y=((h2*vh+last*0.32*(0.8+h))%(vh+20))-10;ctx.moveTo(x,y);ctx.lineTo(x-3,y+9)}ctx.stroke();}
 if(w==='Schnee')weather('#ffffff',0.04,1);
 const total=Math.min(.7,dark+(w==='Regen'?.12:w==='Gewitter'?.22:w==='Schnee'?.05:0));
 if(total>0.01){
  if(shade.width!==vw||shade.height!==vh){shade.width=vw;shade.height=vh;}
  const g=shade.getContext('2d');g.globalCompositeOperation='source-over';g.clearRect(0,0,vw,vh);
  g.fillStyle=dark>0.2||cave?'rgba(12,16,48,'+total+')':'rgba(40,48,70,'+total+')';g.fillRect(0,0,vw,vh);
  if(dark>0.05||cave){
   g.globalCompositeOperation='destination-out';
   const hx=hero.x-camera.x,hy=hero.y-camera.y-8,rg=g.createRadialGradient(hx,hy,6,hx,hy,cave?60:80);rg.addColorStop(0,'rgba(0,0,0,.95)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(0,0,vw,vh);
   for(const l of lampsInView){const lx=(l.x+.5)*TILE-camera.x,ly=(l.y+.8)*TILE-camera.y-20,lg=g.createRadialGradient(lx,ly,2,lx,ly,36);lg.addColorStop(0,'rgba(0,0,0,.85)');lg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=lg;g.fillRect(lx-36,ly-36,72,72);}
   for(const b of MW.housesIn(x0,y0,x1+1,y1+1)){const bx=(b.x+b.w/2)*TILE-camera.x,by=(b.y+b.h)*TILE-camera.y-12,lg=g.createRadialGradient(bx,by,2,bx,by,34);lg.addColorStop(0,'rgba(0,0,0,.8)');lg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=lg;g.fillRect(bx-40,by-40,80,80);}
  }
  ctx.drawImage(shade,0,0);
  if(dark>0.2&&!cave){for(let i=0;i<14;i++){const h=hash(i,11,95),h2=hash(i,13,96),t=last*0.0006+h*30,x=(h*vw+Math.sin(t*1.7)*20+vw)%vw,y=(h2*vh+Math.cos(t*1.3)*14+vh)%vh;if(Math.sin(t*5+i)>-0.2){rect(ctx,x,y,1,1,'#fff7a0');ctx.fillStyle='rgba(255,240,140,.25)';ctx.fillRect(Math.round(x)-1,Math.round(y)-1,3,3)}}}
 }
 if(w==='Gewitter'){const t=Math.floor(last/700),h=hash(t,1,97);if(h<0.04&&(last%700)<120){ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(0,0,vw,vh)}}
}
function weather(color,speed,size){for(let i=0;i<40;i++){const h=hash(i,7,91),h2=hash(i,9,92);const x=((h*vw*1.3+last*0.01*(1+h2))%(vw+20))-10,y=((h2*vh+last*speed*(1+h))%vh+vh)%vh;rect(ctx,x,y,size>0.8?2:1,size>0.8?2:1,color)}}
function resize(){const r=canvas.getBoundingClientRect();scale=r.width<600?2:2.5;vw=Math.max(1,Math.round(r.width/scale));vh=Math.max(1,Math.round(r.height/scale));canvas.width=vw*WORLD_DETAIL;canvas.height=vh*WORLD_DETAIL;ctx.setTransform(WORLD_DETAIL,0,0,WORLD_DETAIL,0,0);ctx.imageSmoothingEnabled=false;follow();draw()}
function follow(){camera.x=Math.round(hero.x-vw/2);camera.y=Math.round(hero.y-vh/2)}
function say(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2000)}
function save(){if(window.__mwLoading||!walk(hero.tx,hero.ty))return;try{localStorage.setItem('mw-v1',JSON.stringify({x:hero.tx,y:hero.ty,...(indoor?.room.kind==='shadowcity'?{interior:{shadowCity:true,x:indoor.x,y:indoor.y}}:indoor?.room.kind==='expedition'?{interior:{expedition:indoor.room.expKind,epoch:indoor.room.epoch,x:indoor.x,y:indoor.y}}:indoor?.room.kind==='dimension'?{interior:{dimension:frontierState().portal?.serial,x:indoor.x,y:indoor.y}}:indoor?{interior:{houseX:indoor.building.x,houseY:indoor.building.y,level:indoor.room.level,x:indoor.x,y:indoor.y,...(indoor.room.kind==='ownhome'?{ownHome:true}: {})}}:{})}))}catch{}}

/* ---------- Begehbare, deterministische Häuser ---------- */
function indoorLayout(){
 const r=indoor.room,w=r.w*TILE,h=r.h*TILE;
 const z=Math.max(.35,Math.min(2,(vw-12)/w,(vh-88)/h));
 return {z,ox:(vw-w*z)/2,oy:(vh-h*z)/2};
}
const interiorNpcCache=new WeakMap();
function interiorNpc(i,e){
 if(e.action==='cards')return HOME_FOLK[[0,1,5][e.player]];
 const cached=interiorNpcCache.get(e);if(cached)return cached;
 const kind=i.building.kind,home=i.settlement||{name:'Sonnenruh',label:'Sonnenruh'};
 if(e.action==='service'){
  if(kind==='fruitshop')return MW.npcs.find(n=>n.id==='fynn');
  if(kind==='collector'){const n=MW.collectorNpc(i.building,i.settlement);interiorNpcCache.set(e,n);return n;}
  if(kind==='arena'&&i.settlement){const a=MonsterUI.arenaNpcFor(i.settlement);interiorNpcCache.set(e,a);return a;}
  const role=kind==='heal'?'healer':'merchant';
  const n=i.settlement?.npcs.find(n=>n.role===role)||MW.npcs.find(n=>n.id===(kind==='heal'?'lina':'mira'));
  if(n){interiorNpcCache.set(e,n);return n;}
 }
 const n={id:i.room.key+':npc',name:e.name,role:'villager',seed:e.seed,home,x:i.building.door.x,y:i.building.door.y,dir:'down',pal:{shirt:e.shirt||'#4c81ad',hair:'#765039',skin:'#e3bc95',pants:'#3b465b',trim:'#ddba86'}};interiorNpcCache.set(e,n);return n;
}
function indoorService(){
 const r=indoor,kind=r.building.kind;
 if(!kind)return;
 if(kind==='tavern'){MonsterUI.openCards(0);return;}
 if(kind==='fruitshop'){MonsterUI.openBuilding(kind);return;}
 if(kind==='collector'){MonsterUI.openBuilding(kind,MW.collectorNpc(r.building,r.settlement),r.settlement);return;}
 const role=kind==='heal'?'healer':'merchant';
 MonsterUI.openBuilding(kind,r.settlement?.npcs.find(n=>n.role===role)||null,r.settlement);
}
function enterInterior(b,level=0,position=null,quick=false){
 openRoom(b,MWInteriors.roomFor(b,level),position,quick);
}
function openRoom(b,room,position=null,quick=false){
 const s=cell(b.door.x,b.door.y).settlement;
 const p=position&&MWInteriors.walk(room,position.x,position.y)?position:room.spawn;
 stopAuto();mount=null;fishing=null;route=[];next=null;marker=null;pendingAction=null;trail=[];footprints=[];
 indoor={building:b,settlement:s,room,x:p.x,y:p.y,px:(p.x+.5)*TILE,py:(p.y+.8)*TILE,dir:'up',time:0,route:[],next:null,action:null};
 save();updateLocation();updateFishBtn();updateMountBtn();updateAutoBtn();
 if(quick)indoorService();else say(room.level?'Du hast einen geheimen Keller entdeckt!':room.label+' betreten');
}
function ownHomeBuilding(h){return {kind:'ownhome',x:h.HP.x,y:h.HP.y,door:h.step};}
function anchorAtHome(h){hero.tx=h.step.x;hero.ty=h.step.y;hero.x=(hero.tx+.5)*TILE;hero.y=(hero.ty+.5)*TILE;hero.dir='up';}
function enterOwnHome(position=null,restoring=false){
 const h=homePlotLayout(),st=MonsterUI.getState();
 if(!h.owned)return;
 if(!restoring&&(hero.tx!==h.step.x||hero.ty!==h.step.y))return;
 anchorAtHome(h);
 openRoom(ownHomeBuilding(h),MWInteriors.ownHome(st.home.level),position);
 if(!restoring){MWMonsters.homeVisit(st);MonsterUI.save();say('Willkommen zuhause! Tippe aufs Bett zum Heilen oder auf den Schreibtisch für deinen Garten.');}
}
function refreshOwnHome(){
 const h=homePlotLayout();
 if(indoor?.room.kind==='ownhome'&&h.owned&&indoor.room.tier!==MonsterUI.getState().home.level){
  // An upgrade while using the home desk replaces the plan safely.
  enterOwnHome(null,true);
 }else if(!indoor&&h.owned&&inHomePlot(hero.tx,hero.ty)&&!walk(hero.tx,hero.ty)){
  // An expanded building or fence can cover the old exterior position.
  anchorAtHome(h);route=[];next=null;marker=null;pendingAction=null;save();follow();updateLocation();
 }
}
function leaveInterior(){
 if(!indoor)return;
 const wasRift=indoor.room.kind==='dimension';if(wasRift)F.leave(MonsterUI.getState(),Date.now());
 if(indoor.room.kind==='ownhome'){const h=homePlotLayout();if(h.owned)anchorAtHome(h);}
 indoor=null;mount=null;hero.dir='down';trail=[];save();if(wasRift)MonsterUI.save();updateLocation();follow();updateFishBtn();updateMountBtn();updateAutoBtn();say('Wieder draußen!');
}
function restoreInterior(d=saved.interior){
 if(d?.shadowCity&&enterShadowCity({x:d.x,y:d.y},true))return;
 if(d?.expedition&&enterExpedition(d.expedition,{x:d.x,y:d.y},true,d.epoch))return;
 if(d?.dimension&&enterRift(d.dimension,{x:d.x,y:d.y},true))return;
 if(frontierState().portal?.inside){F.leave(MonsterUI.getState(),Date.now());MonsterUI.save();}
 if(d?.ownHome){if(homePlotLayout().owned)enterOwnHome({x:d.x,y:d.y},true);return;}
 if(!d||!Number.isInteger(d.houseX)||!Number.isInteger(d.houseY)||![0,1].includes(d.level))return;
 const b=MW.housesIn(d.houseX,d.houseY,d.houseX,d.houseY).find(b=>b.x===d.houseX&&b.y===d.houseY&&b.door.x===hero.tx&&b.door.y===hero.ty);
 if(b&&(!d.level||MWInteriors.hasCellar(b)))enterInterior(b,d.level,{x:d.x,y:d.y});
}
function indoorMove(x,y,e=null){
 if(!indoor||MonsterUI.busy()||window.MWHome?.isOpen?.())return;
 const i=indoor,from=i.next||{x:i.x,y:i.y};
 const p=e?MWInteriors.pathTo(i.room,from,e):MWInteriors.path(i.room,from,{x,y});
 if(p===null){say('Hier ist kein Weg.');return;}
 i.route=p;i.action=e;
 if(!i.next&&!p.length&&e){i.action=null;indoorAction(e);}
}
function indoorAction(e){
 if(!indoor)return;
 const i=indoor;
 if(e.action==='exit'){if(i.room.level){const stairs=MWInteriors.roomFor(i.building,0).entities.find(e=>e.action==='down');enterInterior(i.building,0,stairs||null);}else leaveInterior();return;}
 if(i.room.kind==='shadowcity'){shadowCityAction(e);return;}
 if(i.room.kind==='dimension'){realmAction(e);return;}
 if(i.room.kind==='expedition'){expeditionAction(e);return;}
 if(e.action==='down'){enterInterior(i.building,1);return;}
 if(e.action==='cards'){MonsterUI.openCards(e.player);return;}
 if(e.action==='service'){indoorService();return;}
 if(e.action==='exhibit'){MonsterUI.openExhibit(e.slot);return;}
 const dx=e.x-i.x,dy=e.y-i.y;if(dx||dy)i.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
 if(e.action==='rest'&&i.room.kind==='ownhome'){MWMonsters.heal(MonsterUI.getState());MonsterUI.save();say('Gut ausgeruht! Deine Weedmons sind wieder fit.');}
 else if(e.action==='managehome'&&i.room.kind==='ownhome'){window.MWHome?.open();}
 else if(e.action==='talk'){
  MonsterUI.talk(interiorNpc(i,e));
 }else if(e.action==='loot'){
  const st=MonsterUI.getState();
  if(st.houseLoot?.includes(e.id)){say('Hier ist nichts mehr.');return;}
  const loot=MWMonsters.claimHouseLoot(st,e);
  if(!loot){say('Dein Inventar ist voll.');return;}
  MonsterUI.save();
  say('Gefunden: '+[loot.gold?'🪙 '+loot.gold+' Taler':'',...Object.entries(loot.items).map(([k,n])=>n+'× '+MWMonsters.ITEMS[k].name)].filter(Boolean).join(' · '));
 }else if(e.action==='monster'){
  if((cooldowns.get(e.id)||0)>Date.now()){say('Das Weedmon ist gerade verschwunden.');return;}
  MonsterUI.startEncounter({key:e.id,x:i.building.door.x,y:i.building.door.y,species:e.species,level:Math.max(8,Math.min(MWMonsters.MAX_LEVEL||250,levelHere(hero.tx,hero.ty)+5)),shiny:hash(i.building.x,i.building.y,997)<.01},'Geheimer Keller');
 }
}
function updateIndoor(dt){
 if(!indoor||MonsterUI.busy()||window.MWHome?.isOpen?.())return;
 const i=indoor;let remaining=dt*54*(i.room.kind==='dimension'?F.REALMS[i.room.realm].speed:1);
 while(remaining>0){
  if(!i.next){i.next=i.route.shift()||null;if(!i.next)break;}
  const tx=(i.next.x+.5)*TILE,ty=(i.next.y+.8)*TILE,dx=tx-i.px,dy=ty-i.py,d=Math.hypot(dx,dy);
  if(d>.001){i.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');i.time+=Math.min(remaining,d)/54;}
  if(d<=remaining){i.px=tx;i.py=ty;i.x=i.next.x;i.y=i.next.y;i.next=null;remaining-=d;save();
   if(!i.route.length&&i.action){const e=i.action;i.action=null;indoorAction(e);break;}
  }else{i.px+=dx/d*remaining;i.py+=dy/d*remaining;remaining=0;}
 }
}
function drawIndoor(){
 const i=indoor,r=i.room,{z,ox,oy}=indoorLayout();
 rect(ctx,0,0,vw,vh,'#211d26');ctx.save();ctx.translate(Math.round(ox),Math.round(oy));ctx.scale(z,z);ctx.imageSmoothingEnabled=false;
 const st=MonsterUI.getState();
 if(r.kind==='shadowcity'){drawShadowCity(i,r);ctx.restore();return;}
 if(r.kind==='dimension'){drawRealm(i,r);ctx.restore();return;}
 if(r.kind==='expedition'){drawExpedition(i,r);ctx.restore();return;}
 MWInteriors.draw(ctx,r,{claimed:st.houseLoot||[],time:last,player:i,drawPlayer:()=>drawHeroSprite(i.px,i.py,i.dir,!!i.next||i.route.length>0,i.time),drawExhibit:(e,x,y,w,h)=>{
  if(r.kind!=='collector')return;for(let j=0;j<2;j++){const m=st.collectorStock?.[e.slot*2+j];if(!m)continue;const img=wildSprite(m.species),shiny=m.shiny&&shinySprite(m.species);if(img&&(img.getContext||(img.complete&&img.naturalWidth)))drawWeedmonSprite(img,x+4+j*13,y+8,12);if(shiny&&shiny.getContext)drawWeedmonSprite(shiny,x+4+j*13,y+8,12);if(m.shiny)rect(ctx,x+6+j*13,y+7,2,2,'#fff2a1');}
 },drawActor:(e,x,y)=>{
  if(e.type==='monster'){if((cooldowns.get(e.id)||0)>Date.now())return;const img=wildSprite(e.species);if(img&&(img.getContext||(img.complete&&img.naturalWidth)))drawWeedmonSprite(img,x-12,y-24,24);return;}
  drawNpcArt(interiorNpc(i,e),x,y,'down');
  if(e.action==='cards')bubble(x,y-28,'♠','#ffdb83');else if(r.kind==='collector')bubble(x+11,y-13,'…','#ecd58d');else bubble(x,y-28,'…','#ecd58d');
 }});
 const target=i.route[i.route.length-1]||i.next;
 if(target){ctx.strokeStyle='#fff0a2';ctx.lineWidth=1;ctx.strokeRect(target.x*TILE+3,target.y*TILE+3,10,10);}
 ctx.restore();
}
function indoorTap(px,py){
 const r=indoor.room,{z,ox,oy}=indoorLayout(),lx=(px-ox)/z,ly=(py-oy)/z,x=Math.floor(lx/TILE),y=Math.floor(ly/TILE);
 const st=MonsterUI.getState(),e=MWInteriors.hit(r,x,y,st.houseLoot||[])||r.entities.find(e=>(e.type==='npc'||e.type==='monster'||((r.kind==='dimension'||r.kind==='expedition')&&e.action))&&Math.abs(lx-(e.x+.5)*TILE)<(['dimension','expedition'].includes(r.kind)?13:8)&&ly>(e.y+.8)*TILE-(['dimension','expedition'].includes(r.kind)?35:28)&&ly<(e.y+1)*TILE);
 indoorMove(x,y,e||null);
}

function adjacentTo(x,y){
 const options=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>({x:x+dx,y:y+dy})).filter(p=>walk(p.x,p.y));
 const o=next||{x:hero.tx,y:hero.ty};
 options.sort((a,b)=>(Math.abs(a.x-o.x)+Math.abs(a.y-o.y))-(Math.abs(b.x-o.x)+Math.abs(b.y-o.y)));
 return options[0]||null;
}
function move(tx,ty,action=null){
 if(MonsterUI.busy())return;
 const origin=next||{x:hero.tx,y:hero.ty};const p=path(origin.x,origin.y,tx,ty,moveMode());
 if(p===null){say(mount==='fly'?'Dort kannst du nicht hinfliegen.':'Kein begehbarer Weg gefunden.');return}
 pendingAction=action?{...action,x:p.length?p[p.length-1].x:origin.x,y:p.length?p[p.length-1].y:origin.y}:null;
 route=p;marker=p.length?p[p.length-1]:next;
 if(!next&&!route.length){marker=null;if(pendingAction)runAction();}
}
/* ---------- Auto-Lauf zum Wegpunkt ---------- */
let auto=false,autoBest=Infinity,autoStuck=0;
const autoBtn=$('autoBtn');
function autoLabel(){return mount==='fly'?'🪽 Auto-Flug':mount==='ride'?'🐾 Auto-Ritt':'🧭 Auto-Lauf';}
function stopAuto(msg){if(!auto)return;auto=false;if(msg)say(msg);updateAutoBtn();}
function startAuto(){
 const wp=MonsterUI.getState().waypoint;
 if(!wp){say('Setz zuerst einen Wegpunkt in der Karten-App.');return false;}
 if(indoor||MW.isCave(hero.tx,hero.ty)){say('Auto-Lauf geht nur draußen.');return false;}
 if(MonsterUI.busy())return false;
 auto=true;autoBest=Infinity;autoStuck=0;pendingAction=null;route=[];marker=null;
 say(autoLabel().slice(2)+' zu '+wp.label+' gestartet. Tippe irgendwo hin zum Anhalten.');
 autoLeg();updateAutoBtn();return true;
}
function autoLeg(){
 const wp=MonsterUI.getState().waypoint;
 if(!wp){stopAuto();return;}
 if(indoor||MW.isCave(hero.tx,hero.ty)){stopAuto('Auto-Lauf angehalten.');return;}
 const o=next||{x:hero.tx,y:hero.ty},dx=wp.x-o.x,dy=wp.y-o.y,dist=Math.hypot(dx,dy);
 if(dist<4){checkWaypoint();stopAuto();return;}
 if(dist<autoBest-0.5){autoBest=dist;autoStuck=0;}else if(++autoStuck>4){stopAuto('Hier komme ich nicht weiter – such dir einen anderen Weg.');return;}
 const mode=moveMode(),base=Math.atan2(dy,dx);
 // Lange Strecken in Etappen von bis zu ~110 Feldern, mit gewichtetem A* (schnell, fast optimal)
 const tryPath=(x,y)=>path(o.x,o.y,x,y,mode,40000,1.6);
 if(dist<=110){const p=tryPath(wp.x,wp.y);if(p&&p.length){route=p;marker=p[p.length-1];return;}}
 let best=null,bestD=Infinity;
 for(const len of [Math.min(dist,110),70,40])for(const turn of [0,0.45,-0.45,0.9,-0.9,1.4,-1.4]){
  const p=tryPath(Math.round(o.x+Math.cos(base+turn)*len),Math.round(o.y+Math.sin(base+turn)*len));if(!p||!p.length)continue;
  const e=p[p.length-1],d=Math.hypot(wp.x-e.x,wp.y-e.y);if(d<bestD-0.5){bestD=d;best=p;}
  if(best&&bestD<dist-len*0.6)break;
 }
 if(best&&bestD<dist){route=best;marker=best[best.length-1];return;}
 stopAuto('Kein Weg zum Ziel gefunden.');
}
function updateAutoBtn(){
 if(!autoBtn)return;
 const wp=MonsterUI.getState().waypoint,show=!!wp&&!indoor&&!camOn&&!MonsterUI.busy()&&!MW.isCave(hero.tx,hero.ty);
 if(!wp&&auto)auto=false;
 autoBtn.hidden=!show;if(!show)return;
 autoBtn.textContent=auto?'⏹ Anhalten':autoLabel();autoBtn.classList.toggle('on',auto);
}
autoBtn?.addEventListener('click',()=>{if(auto)stopAuto('Auto-Lauf angehalten.');else startAuto();});
function face(x,y){const dx=x-hero.tx,dy=y-hero.ty;if(dx||dy)hero.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}
function runAction(){
 const a=pendingAction;pendingAction=null;route=[];next=null;marker=null;
 if(!a)return;
 if(a.type==='wild'){MonsterUI.startEncounter(a.mon,region(a.mon.x,a.mon.y));}
 else if(a.type==='npc'){face(a.npc.x,a.npc.y);MonsterUI.talk(a.npc);}
 else if(a.type==='actor'){face(Math.round(a.actor.x),Math.round(a.actor.y));MonsterUI.challenge(a.actor);}
 else if(a.type==='rift')enterRift(a.serial);
 else if(a.type==='expedition')enterExpedition(a.kind);
 else if(a.type==='event')runEvent(a.ev);
 else if(a.type==='adventure'){const p=a.site,s=MonsterUI.getState().adventure;if(p.kind==='material'){if(MWAdventure.collect(s,p)){MonsterUI.save();say('+1 '+MWAdventure.MATERIALS[p.material]);}else say('Hier gibt es gerade nichts zu sammeln.');}else if(p.kind==='ghost'&&!MWAdventure.fullMoon(Date.now()))say('Das Dorf ist im Nebel verschwunden.');else Phone.openAdventure(p);}
 else if(a.type==='door'){hero.dir='up';enterInterior(a.house,0,null,a.quick);}
 else if(a.type==='obst')useField(a);
 else if(a.type==='ownhome'){enterOwnHome();}
 else if(a.type==='homeplot'){hero.dir='up';window.MWHome?.open();}
 else if(a.type==='chest'){face(a.x2,a.y2);MonsterUI.openChest(a.key,levelHere(a.x2,a.y2)+4,caveGuard());}
 else if(a.type==='cave'){const info=MW.caveInfo(a.cave);teleport(info.spawn.x,info.spawn.y);hero.dir='right';say('Du betrittst eine dunkle Höhle …');}
 else if(a.type==='exit'){const c=MW.caveFromPoint(hero.tx,hero.ty).entrance;if(c){teleport(c.x,c.y+1);hero.dir='down';say('Wieder an der frischen Luft!');}}
 else if(a.type==='down'){const c=MW.caveFromPoint(hero.tx,hero.ty);if(c.entrance&&c.L<c.levels-1){const n=MW.caveInfo(c.entrance,c.L+1);teleport(n.spawn.x,n.spawn.y);hero.dir='right';say(n.last?'Tiefste Ebene! Hier lauert der Höhlenwächter …':'Ebene '+(c.L+2)+' von '+c.levels);}}
 else if(a.type==='up'){const c=MW.caveFromPoint(hero.tx,hero.ty);if(c.entrance&&c.L>0){const p=MW.caveInfo(c.entrance,c.L-1);teleport(p.down.x-1,p.down.y);hero.dir='left';say('Ebene '+c.L+' von '+c.levels);}}
}
function levelHere(x,y){const r=MW.isCave(x,y)?MW.caveFromPoint(x,y).entrance||START:{x,y};return Math.max(2,Math.min(MWMonsters.MAX_LEVEL||250,MWMonsters.distLevel(Math.abs(r.x-START.x)+Math.abs(r.y-START.y))));}
function interactChest(x,y,key){const spot=adjacentTo(x,y);if(!spot)return;move(spot.x,spot.y,{type:'chest',key,x2:x,y2:y})}
function interactNpc(n){const spot=adjacentTo(n.x,n.y);if(!spot){say('Hier kommst du nicht hin.');return}move(spot.x,spot.y,{type:'npc',npc:n})}
function enterHouse(b,quick=false){move(b.door.x,b.door.y,{type:'door',house:b,quick})}
/* ---------- Feld-Fähigkeiten: Hindernisse um versteckte Truhen ---------- */
let clearedSig='',clearFx=[];
function syncCleared(){const c=MonsterUI.getState().cleared||[];const sig=c.length+':'+(c[c.length-1]||'');if(sig!==clearedSig){clearedSig=sig;MW.setClearedSecrets(c);invalidateTerrain();}}
function drawObstacle(kind,sx,sy,h,z=''){
 if(MWWorldArt.draw(ctx,MWWorldArt.obstacle(kind,z,h),sx,sy,23))return;
 if(MWWorldArt.draw(ctx,kind==='cut'?'obstacle-hedge':kind==='smash'?'obstacle-rock':'obstacle-barrier',sx,sy,19))return;
 if(kind==='cut'){rect(ctx,sx-8,sy-3,16,4,'#2f5a2e');for(let i=0;i<7;i++){const ox=-7+i*2.3,hh=10+((h*97+i*13)%7);rect(ctx,sx+ox,sy-hh,2,hh,i%2?'#3f7a36':'#2f6a2c');rect(ctx,sx+ox-1,sy-hh,4,2,'#5a9a48');}rect(ctx,sx-6,sy-9,12,6,'#3a7034');rect(ctx,sx-3,sy-12,6,3,'#5aa04a');rect(ctx,sx+3,sy-7,2,2,'#c9e07a');}
 else if(kind==='smash'){rect(ctx,sx-8,sy-2,16,3,'#00000033');rect(ctx,sx-7,sy-12,14,12,'#7d7a72');rect(ctx,sx-6,sy-14,12,3,'#9a968c');rect(ctx,sx-7,sy-12,3,10,'#6a675f');rect(ctx,sx-1,sy-13,1,5,'#3e3c38');rect(ctx,sx,sy-9,1,4,'#3e3c38');rect(ctx,sx+1,sy-6,1,3,'#3e3c38');rect(ctx,sx-3,sy-6,3,1,'#3e3c38');rect(ctx,sx+3,sy-11,2,1,'#c9c4b6');}
 else{rect(ctx,sx-8,sy-2,16,3,'#00000033');for(let i=0;i<4;i++){const ox=-6+i*4;rect(ctx,sx+ox,sy-12,2,12,'#5a3a2a');rect(ctx,sx+ox-2,sy-9+(i%2)*3,6,1,'#5a3a2a');rect(ctx,sx+ox+1,sy-11+(i%2)*2,1,1,'#d9d0c0');rect(ctx,sx+ox-1,sy-6,1,1,'#d9d0c0');}rect(ctx,sx-7,sy-13,14,2,'#6a2a4a');rect(ctx,sx-3,sy-15,2,2,'#c0306a');rect(ctx,sx+3,sy-14,2,2,'#c0306a');}
}
function obstacleTap(tx,ty){
 const c=cell(tx,ty);if(c.object!=='obst')return false;const spot=adjacentTo(tx,ty);
 if(!spot){say('Da kommst du nicht hin.');return true;}move(spot.x,spot.y,{type:'obst',x2:tx,y2:ty,secret:c.secret});return true;
}
function useField(a){
 face(a.x2,a.y2);const s=a.secret,F=MWMonsters.FIELD[s.kind],st=MonsterUI.getState(),mon=MWMonsters.fieldHelper(st,s.kind);
 if(!mon){say(F.icon+' '+F.obstacle[0].toUpperCase()+F.obstacle.slice(1)+' versperrt den Weg zu einer Truhe. Ein '+F.types.join('- oder ')+'-Weedmon ab Lv '+MWMonsters.FIELD_LEVEL+' im Team könnte helfen ('+F.name+').');return;}
 MWMonsters.fieldClear(st,s.id);MonsterUI.save();syncCleared();
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)clearFx.push({x:s.x+dx,y:s.y+dy,kind:s.kind,at:Date.now()});
 say(F.icon+' '+MWMonsters.monName(mon)+' '+F.verb+'! Dahinter wartet eine versteckte Truhe.');
}
function drawClearFx(){const now=Date.now();clearFx=clearFx.filter(f=>now-f.at<900);for(const f of clearFx){const t=(now-f.at)/900,sx=(f.x+.5)*TILE-camera.x,sy=(f.y+.6)*TILE-camera.y,col=f.kind==='burn'?['#ffb347','#ff6a2a','#ffe08a']:f.kind==='cut'?['#5aa84a','#8fd06a','#3f7a36']:['#9a968c','#c9c4b6','#6a675f'];
 for(let i=0;i<6;i++){const a=i*1.05+f.x,r=4+t*12;rect(ctx,sx+Math.cos(a)*r,sy-6+Math.sin(a)*r-t*8,2,2,col[i%3]);}}}
/* ---------- Eigenes Grundstück neben Sonnenruh ---------- */
let homeLayout=null,homeSig='',homeWalkers=[];
function homePlotLayout(){
 const st=MonsterUI.getState(),HP=MW.HOME_PLOT,L=MWMonsters.homeInfo(st);
 const sig=st.home.level+'|'+st.home.deco.map(d=>d.id+d.x+','+d.y).join(';')+'|'+st.home.residents.join(',');
 if(sig===homeSig&&homeLayout)return homeLayout;homeSig=sig;
 const blocked=new Set(),path=new Set(),k=(x,y)=>x+','+y;
 if(!L){const sign={x:HP.x+8,y:HP.y+HP.h-2};blocked.add(k(sign.x,sign.y));homeLayout={owned:false,sign,HP};homeWalkers=[];}
 else{
  const ox=HP.x+Math.floor((HP.w-L.w)/2),oy=HP.y+HP.h-L.h,door=ox+1+Math.floor(L.house[0]/2);
  for(let x=0;x<L.w;x++){blocked.add(k(ox+x,oy));if(ox+x!==door)blocked.add(k(ox+x,oy+L.h-1));}
  for(let y=1;y<L.h-1;y++){blocked.add(k(ox,oy+y));blocked.add(k(ox+L.w-1,oy+y));}
  for(let y=0;y<L.house[1];y++)for(let x=0;x<L.house[0];x++)blocked.add(k(ox+1+x,oy+1+y));
  for(let y=oy+1+L.house[1];y<oy+L.h;y++)path.add(k(door,y));
  const beds=MWMonsters.homeBedSpots(L).map(([x,y],i)=>({x:ox+x,y:oy+y,i}));for(const b of beds)blocked.add(k(b.x,b.y));
  const deco=st.home.deco.map(d=>({id:d.id,x:ox+d.x,y:oy+d.y}));for(const d of deco)blocked.add(k(d.x,d.y));
  // Keep the entrance reachable even if decorative items predate a house upgrade.
  for(const k of path)blocked.delete(k);
  homeLayout={owned:true,L,ox,oy,door,step:{x:door,y:oy+1+L.house[1]},beds,deco,HP,blocked};
  const res=st.home.residents.map(id=>st.reserve.find(m=>m.id===id)).filter(Boolean);
  homeWalkers=res.map(m=>{const old=homeWalkers.find(w=>w.mon.id===m.id);if(old){old.mon=m;return old;}const p=homeFreeSpot();return {mon:m,x:p.x,y:p.y,tx:p.x,ty:p.y,wait:Math.random()*2,face:1};});
 }
 MW.setHomePlot({blocked,path});invalidateTerrain();return homeLayout;
}
function homeFreeSpot(){const h=homeLayout;for(let i=0;i<60;i++){const x=h.ox+1+Math.floor(Math.random()*(h.L.w-2)),y=h.oy+1+Math.floor(Math.random()*(h.L.h-2));if(!h.blocked.has(x+','+y))return {x,y};}return h.step;}
function inHomePlot(x,y){const HP=MW.HOME_PLOT;return x>=HP.x&&y>=HP.y&&x<HP.x+HP.w&&y<HP.y+HP.h;}
function homePlotTap(tx,ty){
 const h=homePlotLayout();if(!inHomePlot(tx,ty))return false;
 if(!h.owned){if(Math.abs(tx-h.sign.x)<=1&&Math.abs(ty-h.sign.y)<=1){move(h.sign.x,h.sign.y+1,{type:'homeplot'});return true;}return false;}
 const inHouse=tx>h.ox&&tx<=h.ox+h.L.house[0]&&ty>=h.oy&&ty<=h.oy+h.L.house[1];
 const onBed=h.beds.some(b=>b.x===tx&&b.y===ty),onRes=homeWalkers.some(w=>Math.abs(w.x-tx)<.8&&Math.abs(w.y-ty)<.9);
 if(inHouse||(tx===h.step.x&&ty===h.step.y)){goToOwnHome();return true;}
 if(onBed||onRes){move(h.step.x,h.step.y,{type:'homeplot'});return true;}
 return false;
}
function goToOwnHome(){
 if(MonsterUI.busy())return;
 const h=homePlotLayout();
 if(!h.owned){say('Kaufe zuerst dein Grundstück.');return;}
 if(indoor){if(indoor.room.kind!=='ownhome')say('Verlasse zuerst das Gebäude.');return;}
 if(MW.isCave(hero.tx,hero.ty)){say('Verlasse zuerst die Höhle.');return;}
 stopAuto();refreshOwnHome();
 const {x,y}=h.step;
 // The home app also works far away: navigate via the normal map instead of teleporting.
 if(Math.hypot(x-hero.tx,y-hero.ty)>100){
  const st=MonsterUI.getState();st.waypoint={x,y,label:'Zuhause'};MonsterUI.save();updateLocation();updateAutoBtn();say('Dein Zuhause ist als Wegpunkt markiert. Nutze Auto-Lauf oder folge der Karte.');return;
 }
 move(x,y,{type:'ownhome'});
}
function updateHomeWalkers(dt){syncCleared();const h=homePlotLayout();if(!h||!h.owned)return;for(const w of homeWalkers){if(w.wait>0){w.wait-=dt;w.moving=false;continue;}const dx=w.tx-w.x,dy=w.ty-w.y,d=Math.hypot(dx,dy);if(d<.05){w.wait=1.5+Math.random()*3;const p=homeFreeSpot();w.tx=p.x;w.ty=p.y;continue;}const sp=1.2*dt;w.x+=dx/d*Math.min(sp,d);w.y+=dy/d*Math.min(sp,d);w.moving=true;if(Math.abs(dx)>.02)w.face=dx>0?-1:1;}}
function drawHomePlot(x0,y0,x1,y1,drawable){
 const HP=MW.HOME_PLOT;if(HP.x>x1+2||HP.x+HP.w<x0-2||HP.y>y1+4||HP.y+HP.h<y0-2)return;
 const h=homePlotLayout(),X=x=>x*TILE-camera.x,Y=y=>y*TILE-camera.y;
 if(!h.owned){const sx=X(h.sign.x)+8,sy=Y(h.sign.y)+14;drawable.push({y:sy,fn:()=>{if(!MWWorldArt.draw(ctx,'sign',sx,sy,41,{width:39,height:29})){rect(ctx,sx-1,sy-14,3,14,'#7a5530');rect(ctx,sx-19,sy-25,39,15,'#c89a5a');rect(ctx,sx-18,sy-24,37,13,'#e2c088');}ctx.fillStyle='#5a3a1a';ctx.font='bold 5px sans-serif';ctx.textAlign='center';ctx.fillText('ZU',sx+1,sy-18);ctx.fillText('VERKAUFEN',sx+1,sy-12);bubble(sx,sy-30,'!','#ffd36a');}});return;}
 const {L,ox,oy,door}=h,now=Date.now();
 // Beete: soil is flat, plants use the same depth sorting as garden props.
 for(const b of h.beds){
  const bx=X(b.x),by=Y(b.y),bd=MonsterUI.getState().home.beds[b.i],cx=bx+8,base=by+14;
  if(!MWWorldArt.enabled()||!MWHomeArt.bedBase(ctx,cx,base,TILE)){rect(ctx,bx+1,by+2,14,12,'#6b4a2e');rect(ctx,bx+2,by+3,12,10,'#7d5636');rect(ctx,bx+3,by+6,10,1,'#5c3d24');rect(ctx,bx+3,by+9,10,1,'#5c3d24');}
  if(bd&&bd.seed){const S=MWMonsters.SEEDS[bd.seed],p=Math.max(0,Math.min(1,(now-bd.t)/(S.min*60000)));
   drawable.push({y:base,fn:()=>{if(MWWorldArt.enabled()&&MWHomeArt.plant(ctx,bd.seed,cx,base,TILE,p))return;
    if(p<1){const hh=3+p*7;rect(ctx,bx+7,by+12-hh,2,hh,'#3f8a3a');rect(ctx,bx+4,by+12-hh*.7,3,2,'#5aa84a');}else{ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText(S.icon,cx,by+11);}}});
  }
 }
 // Zaun
 const fenceH=(x,y)=>drawable.push({y:Y(y)+12,fn:()=>{const fx=X(x),fy=Y(y);if(MWWorldArt.draw(ctx,'fence-h',fx+8,fy+13,17,{width:16,height:12}))return;rect(ctx,fx,fy+8,16,2,'#8a6238');rect(ctx,fx,fy+4,16,2,'#a5763f');rect(ctx,fx+2,fy+2,3,11,'#9a6c3a');rect(ctx,fx+10,fy+2,3,11,'#9a6c3a');}});
 const fenceV=(x,y)=>drawable.push({y:Y(y)+12,fn:()=>{const fx=X(x),fy=Y(y);if(MWWorldArt.draw(ctx,'fence-v',fx+8,fy+14,17,{width:7,height:16}))return;rect(ctx,fx+6,fy-2,3,16,'#9a6c3a');rect(ctx,fx+4,fy+4,7,2,'#a5763f');}});
 for(let x=0;x<L.w;x++){fenceH(ox+x,oy);if(ox+x!==door)fenceH(ox+x,oy+L.h-1);}for(let y=1;y<L.h-1;y++){fenceV(ox,oy+y);fenceV(ox+L.w-1,oy+y);}
 // Haus
 const hx=X(ox+1),hy=Y(oy+1),hw=L.house[0]*TILE,hh=L.house[1]*TILE,lv=MonsterUI.getState().home.level;
 drawable.push({y:hy+hh,fn:()=>{const hd=MWWorldArt.draw(ctx,'home-'+lv,X(door)+8,hy+hh,hw+8,{width:hw+6,height:hh+14});if(!hd){const roof=lv>=3?'#4a6aa8':lv>=2?'#b0503a':'#a86a3a',wall=lv>=4?'#f1e6d2':'#e8d7b6';
  rect(ctx,hx+2,hy+hh*.38,hw-4,hh*.62,wall);rect(ctx,hx+2,hy+hh-3,hw-4,3,'#b9a17a');
  ctx.fillStyle=roof;ctx.beginPath();ctx.moveTo(hx-3,hy+hh*.42);ctx.lineTo(hx+hw/2,hy-14);ctx.lineTo(hx+hw+3,hy+hh*.42);ctx.closePath();ctx.fill();rect(ctx,hx-3,hy+hh*.38,hw+6,2,'#00000033');
  const dx=X(door)+3;rect(ctx,dx,hy+hh-14,10,14,'#6b4426');rect(ctx,dx+7,hy+hh-8,2,2,'#e8c46a');
  for(const wx of [hx+6,hx+hw-16])rect(ctx,wx,hy+hh*.5,10,8,isNight()?'#ffd77a':'#8fc4e8');
  rect(ctx,hx+hw*.72,hy-10,5,9,'#7a5a4a');}if(!reducedMotion)MWLife.smoke(ctx,hx+hw*.72+2,hy-14,lifeTime(),77,isNight());
  ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffffffdd';ctx.fillText((MonsterUI.getState().hero?.name||'Mein')+'s Zuhause',hx+hw/2,hy-17);}});
 // Original sprite art for every existing decoration. Logical footprints stay unchanged.
 for(const d of h.deco){const dx=X(d.x)+8,dy=Y(d.y)+14;
  drawable.push({y:dy,fn:()=>{
   if(MWWorldArt.enabled()&&MWHomeArt.decoration(ctx,d.id,dx,dy,TILE,isNight()))return;
   if(d.id==='teich'){ctx.fillStyle='#4f9ccf';ctx.beginPath();ctx.ellipse(dx,dy-4,10,6,0,0,Math.PI*2);ctx.fill();}
   else{ctx.font=(d.id==='baum'?16:12)+'px sans-serif';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText(MWMonsters.DECOS[d.id].icon,dx,dy);}
  }});
 }
 // Bewohner
 for(const w of homeWalkers){const px=(w.x+.5)*TILE-camera.x,py=(w.y+.85)*TILE-camera.y;drawable.push({y:py,fn:()=>{const img=wildSprite(w.mon.species),s=18,bob=w.moving?Math.abs(Math.sin(now*.012))*1.5:0;rect(ctx,px-5,py-1,10,2,'#00000030');
  const im=(w.mon.shiny&&shinySprite(w.mon.species))||img;if(im&&(im.getContext||(im.complete&&im.naturalWidth))){ctx.save();ctx.translate(px,py-bob);ctx.scale(w.face,1);ctx.drawImage(im,-s/2,-s,s,s);ctx.restore();}}});}
}
function teleport(x,y){if(indoor?.room.kind==='dimension'){F.leave(MonsterUI.getState(),Date.now());MonsterUI.save();}hunter=null;footprints=[];indoor=null;if(mount==='fly')mount=null;trail=[];fishing=null;route=[];next=null;marker=null;pendingAction=null;hero.tx=x;hero.ty=y;hero.x=(x+.5)*TILE;hero.y=(y+.5)*TILE;hero.dir='up';save();updateLocation();checkVisit();follow()}
/* A short, one-shot transition only for the healer's travel menu. The
   position is committed while the world is fully covered, never mid-fade. */
function startHealerTravel(x,y,label){
 if(healerTravel)return;
 stopAuto();
 if(reducedMotion||window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
  teleport(x,y);hero.dir='down';say('Du bist in '+label+' angekommen.');return;
 }
 route=[];next=null;marker=null;pendingAction=null;fishing=null;
 if(indoor){indoor.route=[];indoor.next=null;indoor.action=null;}
 healerTravel={x,y,label,start:performance.now(),arrived:false};
 $('travelShield').hidden=false;
}
function arriveHealerTravel(){
 const a=healerTravel;if(!a||a.arrived)return;
 a.arrived=true;teleport(a.x,a.y);hero.dir='down';
}
function finishHealerTravel(){
 if(!healerTravel)return;
 arriveHealerTravel();const label=healerTravel.label;healerTravel=null;
 $('travelShield').hidden=true;say('Du bist in '+label+' angekommen.');
}
function advanceHealerTravel(now){
 if(!healerTravel)return;
 const elapsed=now-healerTravel.start;
 if(elapsed>=TRAVEL_SWITCH)arriveHealerTravel();
 if(elapsed>=TRAVEL_END)finishHealerTravel();
}
function drawHealerTravel(now){
 if(!healerTravel)return;
 const elapsed=Math.max(0,now-healerTravel.start),depart=elapsed<TRAVEL_SWITCH;
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
 const cover=depart?ease(elapsed/TRAVEL_SWITCH):1-ease((elapsed-TRAVEL_REVEAL)/(TRAVEL_END-TRAVEL_REVEAL));
 const q=depart?Math.min(1,elapsed/TRAVEL_SWITCH):Math.max(0,Math.min(1,(elapsed-TRAVEL_REVEAL)/(TRAVEL_END-TRAVEL_REVEAL)));
 const power=Math.sin(q*Math.PI);
 let x=hero.x-camera.x,y=hero.y-camera.y,k=1;
 if(indoor){const {z,ox,oy}=indoorLayout();x=Math.round(ox)+indoor.px*z;y=Math.round(oy)+indoor.py*z;k=z;}
 ctx.save();
 // Fade through deep teal rather than a bright full-screen flash.
 ctx.fillStyle='rgba(10,31,42,'+cover+')';ctx.fillRect(0,0,vw,vh);
 if(power>.001){
  const radius=(22+q*12)*k,g=ctx.createRadialGradient(x,y-8*k,0,x,y-8*k,radius);
  g.addColorStop(0,'rgba(169,255,225,'+(.55*power)+')');g.addColorStop(.4,'rgba(65,218,191,'+(.3*power)+')');g.addColorStop(1,'rgba(45,180,185,0)');
  ctx.fillStyle=g;ctx.fillRect(x-radius,y-8*k-radius,radius*2,radius*2);
  // A pair of softly expanding ground rings and rising pixel motes.
  for(let j=0;j<2;j++){
   const r=(8+q*17+j*4)*k;
   ctx.strokeStyle='rgba(153,255,222,'+(power*(j===0?.85:.32))+')';ctx.lineWidth=k;
   ctx.beginPath();ctx.ellipse(x,y-1*k,r,r*.34,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.globalAlpha=power;
  for(let j=0;j<14;j++){
   const phase=j*2.39996+q*2.7,r=(8+(j%4)*3+q*7)*k;
   const px=x+Math.cos(phase)*r,py=y-(3+(j%5)*3+q*25)*k+Math.sin(phase)*r*.24;
   const size=(j%4===0?2:1)*k;
   rect(ctx,px,py,size,size,j%3===0?'#ecfff7':'#86f3d9');
  }
 }
 ctx.restore();
}
function checkVisit(){const s=cell(hero.tx,hero.ty).settlement;const key=s?s.key:'';if(key===visitedKey)return;visitedKey=key;if(s){const first=MonsterUI.visit(s);say((first?'Neu entdeckt: ':'Willkommen in ')+s.label+'!'+(first&&!s.town?' · Im Handy unter Expedition kannst du das Dorf ausbauen.':''));}}
function update(dt){
 updateHomeWalkers(dt);
 if(indoor?.room.kind==='ownhome')refreshOwnHome();
 if(indoor){updateIndoor(dt);return;}
 if(MonsterUI.busy()){follow();return;}
 let remaining=dt*54*speedFactor();
 while(remaining>0){
 if(!next){next=route.shift()||null;if(!next){marker=null;break}}
 const dx=(next.x+.5)*TILE-hero.x,dy=(next.y+.5)*TILE-hero.y,d=Math.hypot(dx,dy);
 if(d>0.001){hero.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');hero.walkTime+=Math.min(remaining,d)/54}
 if(d<=remaining){const z=zone(hero.tx,hero.ty);if(!reducedMotion&&mount!=='fly'&&mount!=='ride'&&(snowy(z)||z==='Wüste')){footprints.push({x:hero.tx,y:hero.ty,dir:hero.dir,zone:z,at:last});if(footprints.length>35)footprints.shift();}hero.x=(next.x+.5)*TILE;hero.y=(next.y+.5)*TILE;hero.tx=next.x;hero.ty=next.y;next=null;remaining-=d;walkFriend();save();updateLocation();checkVisit();checkWaypoint();if(mount!=='fly'&&checkSight())break;if(pendingAction&&!route.length&&hero.tx===pendingAction.x&&hero.ty===pendingAction.y){runAction();break}}
 else{hero.x+=dx/d*remaining;hero.y+=dy/d*remaining;remaining=0}
 recordTrail();
 }
 if(auto&&!next&&!route.length&&!MonsterUI.busy())autoLeg();
 follow();
}
/* Energiesparen: weniger Bilder pro Sekunde im Stillstand oder hinter Menüs – das Handy bleibt kühler */
const PERF_KEY='mw-perf-v1';let perfMode=(()=>{try{const m=localStorage.getItem(PERF_KEY);return m==='60'?'60':'30';}catch{return '30';}})(),lastMoveAt=0,lastHX=0,lastHY=0,lastDraw=0,drawCount=0;
function targetFps(now){
 if(healerTravel)return perfMode==='30'?30:60;
 if(window.MonsterUI?.busy?.()||window.Phone?.isOpen?.()||window.MWHome?.isOpen?.())return 6; // hinter Menüs reicht ein ruhiges Bild
 if(hero.x!==lastHX||hero.y!==lastHY){lastHX=hero.x;lastHY=hero.y;lastMoveAt=now;}
 const moving=now-lastMoveAt<1500;
 return perfMode==='30'?(moving?30:20):(moving?60:30);
}
function frame(t){
 requestAnimationFrame(frame);
 if(t-lastDraw<1000/targetFps(t)-2)return;lastDraw=t;
 let dt=Math.min(.05,(t-last)/1000||0);last=t;advanceHealerTravel(t);if(!healerTravel)update(dt);draw();drawHealerTravel(t);drawCount++;
}
canvas.addEventListener('pointerdown',e=>{
 if(healerTravel||camOn||MonsterUI.busy()||window.MWHome?.isOpen?.()||(e.button!==0&&e.pointerType==='mouse'))return;
 // Unter der Aufgabenleiste (Home-Balken-Bereich) zählt ein Tippen nicht als Laufbefehl
 {const ft=document.querySelector?.('footer')?.getBoundingClientRect?.();if(ft&&ft.height&&e.clientY>ft.bottom)return;}
 const r=canvas.getBoundingClientRect(),px=(e.clientX-r.left)*vw/r.width,py=(e.clientY-r.top)*vh/r.height;
 if(indoor){indoorTap(px,py);return;}
 if(auto){stopAuto('Auto-Lauf angehalten.');route=[];marker=null;return;}
 let selected=null,dist=Infinity;
 for(const mon of visibleWilds()){const p=wildPosition(mon),size=wildSize(mon),d=Math.hypot(px-p.x,py-(p.y-size/2));if(d<size*.7&&d<dist){selected={...mon,renderPos:{x:p.x+camera.x,y:p.y+camera.y,face:p.face,tx:p.tx,ty:p.ty}};dist=d}}
 if(mount==='fly'){const tx=Math.floor((px+camera.x)/TILE),ty=Math.floor((py+camera.y)/TILE);move(tx,ty);return}
 {const p=expeditionSites().find(p=>Math.abs(px-((p.x+.5)*TILE-camera.x))<22&&py>(p.y+.8)*TILE-camera.y-45&&py<(p.y+.8)*TILE-camera.y+5);if(p){move(p.x,p.y,{type:'expedition',kind:p.kind});return;}}
 {const p=riftAt(px,py);if(p){move(p.x,p.y,{type:'rift',serial:p.serial});return;}}
 {const ev=eventAt(px,py);if(ev){if(ev.type==='rustle'){const spot=adjacentTo(ev.x,ev.y);if(spot)move(spot.x,spot.y,{type:'event',ev});}else runEvent(ev);return;}}
 {const tx=Math.floor((px+camera.x)/TILE),ty=Math.floor((py+camera.y)/TILE);const site=adventureSites(tx-1,ty-1,tx+1,ty+3).filter(p=>!(p.kind==='bridge'&&MonsterUI.getState().adventure.done[p.id])).find(p=>Math.abs(px-((p.x+.5)*TILE-camera.x))<(p.kind==='material'?8:13)&&py>(p.y+.8)*TILE-camera.y-(p.kind==='material'?18:34)&&py<(p.y+.8)*TILE-camera.y+5);if(site){move(site.x,site.y,{type:'adventure',site});return;}}
 if(selected){const p=selected.renderPos,ok=walk(p.tx,p.ty);move(ok?p.tx:selected.x,ok?p.ty:selected.y,{type:'wild',mon:selected});return}
 {const c=companionPos();if(c&&Math.hypot(px-(c.x-camera.x),py-(c.y-camera.y-8))<13){companionTap(c);return}}
 const tx=Math.floor((px+camera.x)/TILE),ty=Math.floor((py+camera.y)/TILE),c=cell(tx,ty);
 for(const a of actorsIn(tx-2,ty-2,tx+2,ty+3)){const ax=(a.x+.5)*TILE-camera.x,ay=(a.y+.8)*TILE-camera.y;if(Math.abs(px-ax)<(a.kind==='cart'?18:10)&&py>ay-26&&py<ay+3){const spot=adjacentTo(Math.round(a.x),Math.round(a.y));if(spot)move(spot.x,spot.y,{type:'actor',actor:a});return}}
 for(const n of MW.npcsIn(tx-2,ty-2,tx+2,ty+3)){if(n.role==='villager')continue;const {x:nx,y:ny}=npcPosition(n);if(Math.abs(px-nx)<10&&py>ny-29&&py<ny+3){interactNpc(n);return}}
 for(const a of agents.values()){if(a.inside||!villagesNear().includes(a.v))continue;const nx=(a.x+.5)*TILE-camera.x,ny=(a.y+.8)*TILE-camera.y;if(Math.abs(px-nx)<10&&py>ny-29&&py<ny+3){const rx=Math.round(a.x),ry=Math.round(a.y);a.path=[];a.stay=Date.now()+8000;interactNpc({...a.f,x:rx,y:ry,prof:a.f.prof,act:a.act,home:a.f.home||a.v.s||{label:a.v.label,name:a.v.label}});return}}
 if(homePlotTap(tx,ty))return;
 if(obstacleTap(tx,ty))return;
 if(c.object==='house'&&c.house){enterHouse(c.house);return}
 const door=MW.housesIn(tx-1,ty-1,tx+1,ty+1).find(b=>b.door.x===tx&&b.door.y===ty);if(door){enterHouse(door);return}
 const roof=MW.housesIn(tx-6,ty,tx+6,ty+2).find(b=>tx>=b.x&&tx<b.x+b.w&&ty>=b.y-1&&ty<b.y);if(roof){enterHouse(roof);return}
 const below=cell(tx,ty+1);
 if(c.object==='cave'||below.object==='cave'){const cv=c.cave||below.cave;move(cv.x,cv.y,{type:'cave',cave:cv});return}
 if(c.object==='exit'||c.object==='up'||c.object==='down'){move(tx,ty,{type:c.object});return}
 if(c.object==='chest'||below.object==='chest'){const cy=c.object==='chest'?ty:ty+1;interactChest(tx,cy,cell(tx,cy).chest);return}
 move(tx,ty);
});
$('home').addEventListener('click',()=>{if(healerTravel||MonsterUI.busy())return;if(indoor){const e=indoor.room.entities.find(e=>e.action==='exit');indoorMove(e.x,e.y,e);return}if(MW.isCave(hero.tx,hero.ty)){say('Verlasse zuerst die Höhle (Leiter am Eingang).');return}const h=MW.nearestHeal(hero.tx,hero.ty);enterHouse(h,true);if(hero.tx!==h.door.x||hero.ty!==h.door.y)say('Auf zum nächsten Heilhaus!')});
window.addEventListener('keydown',e=>{if(healerTravel){e.preventDefault();return;}if(MonsterUI.busy()||window.MWHome?.isOpen?.())return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();if(indoor){const p=indoor.next||indoor;const x=p.x+d[0],y=p.y+d[1],target=MWInteriors.hit(indoor.room,x,y,MonsterUI.getState().houseLoot||[]);indoorMove(x,y,target);return;}const p=next||{x:hero.tx,y:hero.ty};move(p.x+d[0],p.y+d[1])}});

function mapColor(c,x,y){
 if(c.object==='house')return '#b5523f';if(c.object==='cave')return '#ff5fd2';if(c.object==='chest')return '#ffd24a';
 if(c.t===T.WATER)return '#478c9d';if(c.t===T.ROCK)return c.biome==='Höhle'?'#1d1a22':snowy(c.biome||'')?'#b8c4cc':'#6e6a64';if(c.t===T.LAVA)return '#e0582a';
 if(c.t===T.PATH||c.t===T.BRIDGE)return '#d6b67a';if(c.t===T.SAND)return '#c5c38a';
 const z=ZONES[zone(x,y)]||ZONES[''];return c.object==='tree'||c.object==='pine'||c.object==='swamptree'?(snowy(zone(x,y))?'#8fb0a6':'#345e43'):z[2];
}
function renderMapTo(canvas,zoom){
 const W=canvas.width,step=zoom,ox=Math.round(hero.tx-W*step/2),oy=Math.round(hero.ty-W*step/2),c=canvas.getContext('2d'),img=c.createImageData(W,W),d=img.data;
 mapView={ox,oy,step,W};
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){const wx=ox+Math.floor(x*step),wy=oy+Math.floor(y*step),col=mapColor(cell(wx,wy),wx,wy),i=(y*W+x)*4,v=parseInt(col.slice(1),16);d[i]=v>>16;d[i+1]=v>>8&255;d[i+2]=v&255;d[i+3]=255;}
 c.putImageData(img,0,0);
 const dot=(wx,wy,col,r)=>{const px=(wx-ox)/step,py=(wy-oy)/step;if(px<-4||py<-4||px>W+4||py>W+4)return;rect(c,px-r-1,py-r-1,r*2+3,r*2+3,'#1a2b25');rect(c,px-r,py-r,r*2+1,r*2+1,col)};
 if(!MW.isCave(hero.tx,hero.ty)){
  dot(111,127,'#f1c47b',3);
  for(let cj=Math.floor(oy/MW.CELL);cj<=Math.floor((oy+W*step)/MW.CELL);cj++)for(let ci=Math.floor(ox/MW.CELL);ci<=Math.floor((ox+W*step)/MW.CELL);ci++){const s=MW.settlement(ci,cj);if(s)dot(s.x,s.y,s.town?'#ffd36a':'#f1c47b',s.town?3:2)}
  if(MonsterUI.bossActive()){const B=MWMonsters.BOSS;dot(B.x,B.y,'#b884ff',3)}
  const sig=frontierSignals();if(sig.portal)dot(sig.portal.x,sig.portal.y,'#9df4ff',4);if(sig.hunter)dot(sig.hunter.x,sig.hunter.y,'#ed5964',3);
  for(const p of expeditionSites())dot(p.x,p.y,'#b1ebd8',3);
  for(const b of MonsterUI.getState().bounties)dot(b.x,b.y,'#ff8a3d',3);
  for(const r of MonsterUI.getState().rumors||[])dot(r.x,r.y,'#ffd36a',3);
  if(MonsterUI.getState().home.level)dot(MW.HOME_PLOT.x+8,MW.HOME_PLOT.y+6,'#7fd36a',4);
 const wp=MonsterUI.getState().waypoint;if(wp)dot(wp.x,wp.y,'#ff5f5f',3);
 }
 {const px=(hero.tx+.5-ox)/step,py=(hero.ty+.5-oy)/step,a={right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2}[hero.dir]??-Math.PI/2;
  const pulse=4+Math.sin(performance.now()*0.006)*1.5;c.fillStyle='rgba(47,128,237,.28)';c.beginPath();c.arc(px,py,9+pulse,0,Math.PI*2);c.fill();
  c.save();c.translate(px,py);c.rotate(a);c.lineJoin='round';
  const arrow=()=>{c.beginPath();c.moveTo(9,0);c.lineTo(-6,-7);c.lineTo(-2.5,0);c.lineTo(-6,7);c.closePath();};
  arrow();c.lineWidth=4;c.strokeStyle='#ffffff';c.stroke();arrow();c.fillStyle='#2f80ed';c.fill();c.lineWidth=1;c.strokeStyle='#0b3d8c';c.stroke();
  c.restore();}
}
let mapView=null;
function mapPick(px,py){
 if(!mapView||MW.isCave(hero.tx,hero.ty))return null;
 const {ox,oy,step}=mapView,x=Math.round(ox+px*step),y=Math.round(oy+py*step);
 let best=null,dist=Infinity;
 const near=(sx,sy)=>Math.hypot((sx-x)/step,(sy-y)/step);
 const st=MonsterUI.getState();
 if(near(111,127)<9){best={x:111,y:127,label:'Sonnenruh'};dist=near(111,127);}
 for(let cj=Math.floor(y/MW.CELL)-1;cj<=Math.floor(y/MW.CELL)+1;cj++)for(let ci=Math.floor(x/MW.CELL)-1;ci<=Math.floor(x/MW.CELL)+1;ci++){
  const s=MW.settlement(ci,cj);if(!s)continue;const d=near(s.x,s.y);
  if(d<9&&d<dist){dist=d;best={x:s.x,y:s.y,label:st.visited.includes(s.key)?s.label:(s.town?'Unbekannte Stadt':'Unbekanntes Dorf')};}
 }
 return best||{x,y,label:'Markierung'};
}
function drawWaypoint(){
 const wp=MonsterUI.getState().waypoint;
 if(!wp||MW.isCave(hero.tx,hero.ty)||MonsterUI.busy())return;
 const dx=wp.x-hero.tx,dy=wp.y-hero.ty,dist=Math.hypot(dx,dy);
 if(dist<4)return;
 const tx=(wp.x+.5)*TILE-camera.x,ty=(wp.y+.5)*TILE-camera.y;
 if(tx>8&&ty>8&&tx<vw-8&&ty<vh-8){
  const b=Math.abs(Math.sin(last*0.005))*4;
  ctx.fillStyle='#00000040';ctx.beginPath();ctx.ellipse(tx,ty+5,6,2.5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#1a2b25';ctx.beginPath();ctx.moveTo(tx,ty+3-b);ctx.arc(tx,ty-11-b,7,Math.PI*0.8,Math.PI*0.2);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ff5f5f';ctx.beginPath();ctx.moveTo(tx,ty+1-b);ctx.arc(tx,ty-11-b,5.5,Math.PI*0.78,Math.PI*0.22);ctx.closePath();ctx.fill();
  rect(ctx,tx-2,ty-13-b,4,4,'#fff3d6');
 }
 const a=Math.atan2(dy,dx),hx=hero.x-camera.x,hy=hero.y-camera.y-10,pulse=Math.sin(last*0.006)*2,r=24+pulse;
 const cx=hx+Math.cos(a)*r,cy=hy+Math.sin(a)*r;
 ctx.save();ctx.translate(Math.round(cx),Math.round(cy));ctx.rotate(a);
 ctx.fillStyle='#1a2b25';ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-5,-7);ctx.lineTo(-2,0);ctx.lineTo(-5,7);ctx.closePath();ctx.fill();
 ctx.fillStyle='#ff5f5f';ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-3.5,-5);ctx.lineTo(-1,0);ctx.lineTo(-3.5,5);ctx.closePath();ctx.fill();
 ctx.restore();
 const label=String(Math.round(dist));ctx.font='bold 8px sans-serif';ctx.textAlign='center';
 const lx=hx+Math.cos(a)*(r+14),ly=hy+Math.sin(a)*(r+12)+3;
 ctx.fillStyle='#1a2b25';ctx.fillText(label,lx+1,ly+1);ctx.fillStyle='#fff3d6';ctx.fillText(label,lx,ly);
}
function checkWaypoint(){
 const st=MonsterUI.getState(),wp=st.waypoint;
 if(wp&&!MW.isCave(hero.tx,hero.ty)&&Math.hypot(wp.x-hero.tx,wp.y-hero.ty)<4){say('Ziel erreicht: '+wp.label+'!');st.waypoint=null;MonsterUI.save();}
}
function waypointText(){
 const wp=MonsterUI.getState().waypoint;if(!wp||MW.isCave(hero.tx,hero.ty))return '';
 const dx=wp.x-hero.tx,dy=wp.y-hero.ty,d=Math.round(Math.hypot(dx,dy));
 if(d<4)return ' · Ziel erreicht!';
 const a=Math.atan2(dy,dx),arrows=['→','↘','↓','↙','←','↖','↑','↗'],ar=arrows[(Math.round(a/(Math.PI/4))+8)%8];
 return ' · '+ar+' '+wp.label+' '+d+' m';
}
function clockText(){if(MW.isCave(hero.tx,hero.ty))return '';const h=gameHour(),hh=Math.floor(h),w=weatherAt(hero.tx,hero.ty);return (isNight()?'🌙':h>=18||h<7?'🌆':'☀️')+' '+String(hh).padStart(2,'0')+':'+String(Math.floor((h-hh)*60/15)*15).padStart(2,'0')+(w?' '+({Regen:'🌧',Gewitter:'⛈',Schnee:'❄'}[w]):'')+' · ';}
function updateLocation(){const home=$('home');home.textContent=indoor?(indoor.room.kind==='dimension'?'🌀 Rückkehr':indoor.room.level?'↑ Nach oben':'🚪 Verlassen'):'✚ Heilen';home.setAttribute('aria-label',indoor?'Raum verlassen':'Zum Heilhaus');$('region').textContent=indoor?indoor.room.label:region(hero.tx,hero.ty);$('coords').textContent=indoor?.room.kind==='dimension'?'· Wächter '+(frontierState().portal?.cleared.length||0)+'/2':indoor?'· '+region(hero.tx,hero.ty):clockText()+coordText(hero.tx,hero.ty)+waypointText();}
setInterval(()=>{if(!MonsterUI.busy())updateLocation()},5000);
/* ---------- Kamera ---------- */
let camOn=false;
const camUI=$('cameraUI');
function setCamera(on){
 if(on&&indoor){say('Die Kamera ist draußen verfügbar.');return;}
 camOn=!!on;camUI.hidden=!camOn;document.body.classList.toggle('camera-mode',camOn);
 if(camOn){route=[];next=null;marker=null;pendingAction=null;$('camHint').textContent='Richte die Kamera auf Weedmons und drück den Auslöser.';}
}
function snap(){
 const fx=Math.round(vw*0.08),fy=Math.round(vh*0.2),fw=vw-fx*2,fh=Math.round(vh*0.52);
 const inFrame=visibleWilds().filter(m=>{const p=wildPosition(m);return p.x>fx&&p.x<fx+fw&&p.y-8>fy&&p.y-8<fy+fh});
 const species=[...new Set(inFrame.map(m=>m.species))];
 const c=document.createElement('canvas');c.width=fw;c.height=fh;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 let img='';try{g.drawImage(canvas,fx*WORLD_DETAIL,fy*WORLD_DETAIL,fw*WORLD_DETAIL,fh*WORLD_DETAIL,0,0,fw,fh);img=c.toDataURL('image/jpeg',0.82);}catch{}
 camUI.classList.remove('flash');void camUI.offsetWidth;camUI.classList.add('flash');
 if(!img){say('Foto konnte nicht gespeichert werden.');return;}
 const meta={night:isNight(),weather:weatherAt(hero.tx,hero.ty)};
 const fresh=window.Phone?Phone.addPhoto(img,species,region(hero.tx,hero.ty),meta):[];
 const jobs=(MonsterUI.photoJobsToday?.()||[]).filter(j=>MWMonsters.photoFits(j,{species,...meta}));
 const names=species.map(id=>MWMonsters.SPECIES[id].name);
 $('camHint').textContent=(jobs.length?'📷 Passt zu Ellis Auftrag! ':'')+(fresh.length?'📸 Neu im Album: '+fresh.map(id=>MWMonsters.SPECIES[id].name).join(', ')+'!':species.length?'📸 Foto von '+names.join(', ')+' gespeichert.':'📸 Foto gespeichert. Kein Weedmon im Bild.');
}
$('camShutter').addEventListener('click',snap);
$('camClose').addEventListener('click',()=>setCamera(false));
$('camAlbum').addEventListener('click',()=>{setCamera(false);window.Phone?.open('cam');});
// Radar: seltene Signale im Umkreis (Legendäre, Elite, Holos, Nest-Alphas, Nester, Sternschnuppen, Gerüchte, Kopfgeld)
function radarScan(R=45){
 if(indoor||MW.isCave(hero.tx,hero.ty))return {cave:true,list:[]};
 const hx=hero.tx,hy=hero.ty,day=Math.floor(Date.now()/86400000),st=MonsterUI.getState(),out=[];
 const add=(kind,label,x,y,extra)=>{const d=Math.round(Math.hypot(x-hx,y-hy));if(d<=R)out.push({kind,label,x,y,d,dx:x-hx,dy:y-hy,dir:compass(x-hx,y-hy),...extra});};
 const list=MWMonsters.wilds(MW,hx-R,hy-R,hx+R,hy+R,{night:isNight(),weather:weatherAt(hx,hy),shinySeed:Math.floor(Date.now()/600000)%997,day});
 for(const m of list){if(cooldowns.has(m.key))continue;const sp=MWMonsters.SPECIES[m.species];
  if(m.shiny)add('shiny','Holo-Weedmon',m.x,m.y,{species:m.species});
  else if(sp.legendary)add('legend','Legendäres Signal',m.x,m.y,{species:m.species});
  else if(sp.elite)add('elite','Seltenes Weedmon',m.x,m.y,{species:m.species});}
 for(const n of MWMonsters.nestsIn(MW,hx-R,hy-R,hx+R,hy+R,day))add('nest','Weedmon-Nest',n.x,n.y,{species:n.species});
 for(const e of worldEvents)if(e.type==='meteor')add('meteor','Sternschnuppe',e.x,e.y);
 const sig=frontierSignals();if(sig.portal)add('rift','Dimensionstor',sig.portal.x,sig.portal.y);if(sig.hunter)add('hunter','Kopfgeldjäger',sig.hunter.x,sig.hunter.y);
 for(const r of st.rumors||[])add('rumor','Gerücht',r.x,r.y,{species:r.species});
 for(const b of st.bounties||[])add('bounty','Kopfgeld-Ziel',b.x,b.y,{species:b.species});
 for(const s of MW.secretsIn(hx-R,hy-R,hx+R,hy+R))if(!st.opened.includes('sec:'+s.id))add('secret','Versteckte Truhe',s.x,s.y,{field:s.kind});
 return {list:out.sort((a,b)=>a.d-b.d)};
}
// Wettervorhersage: Hier für die nächsten Zeitfenster (je 4 Min) + Gewitter/Schnee in den Nachbargebieten
function forecast(){
 const now=Date.now(),slot=Math.floor(now/240000),hx=hero.tx,hy=hero.ty,cave=MW.isCave(hx,hy),out={cave,here:[],near:[]};
 for(let i=0;i<7;i++){const t=(slot+i)*240000+(i?0:now-slot*240000);out.here.push({t,inMin:i?Math.round(((slot+i)*240000-now)/60000):0,hour:Math.floor((t/60000)%24),w:cave?'':weatherAt(hx,hy,t)});}
 if(!cave)for(const [dx,dy] of [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]){const x=hx+dx*160,y=hy+dy*160;
  for(let i=0;i<4;i++){const t=(slot+i)*240000,w=weatherAt(x,y,i?t:now);if(w==='Gewitter'||w==='Schnee'||w==='Regen'){out.near.push({dir:compass(dx,dy),w,inMin:i?Math.round((t-now)/60000):0,d:160});break;}}}
 return out;
}
window.Game={debugRoadEvent:t=>{const x=hero.tx+2,y=hero.ty;const w=MWMonsters.areaWild(MW,x,y,.5,false);const e={id:eventSeq++,type:t,road:true,x,y,species:w.species,level:w.level,seed:1,until:Date.now()+240000,lastStep:Date.now()};if(t==='herd')e.herd=[w.species,w.species,w.species];worldEvents.push(e);return e;},debugRunRoad:()=>{const e=worldEvents.find(x=>x.road);if(e)runRoadEvent(e);},enterShadowCity:()=>enterShadowCity(),inShadowCity:()=>indoor?.room.kind==='shadowcity',expeditionSurvey,enterShip:()=>enterExpedition('ship'),refreshShip:()=>{if(indoor?.room.expKind==='ship'){const r=L.room('ship',{epoch:L.tick()},MonsterUI.getState());if(!MWInteriors.walk(r,indoor.x,indoor.y)){indoor.x=r.spawn.x;indoor.y=r.spawn.y;indoor.px=(r.spawn.x+.5)*TILE;indoor.py=(r.spawn.y+.8)*TILE;}indoor.room=r;indoor.route=[];indoor.next=null;indoor.action=null;save();say('Luftschiff erweitert!');}},legendHint,expeditionSites,shipIsland,expeditionHere:()=>indoor?.room.kind==='expedition'?indoor.room.expKind:null,shipTravel,frontierSignals,localVillage,growVillage,photoMode:()=>photoMode,setPhotoMode,treeSway:()=>treeSway,setTreeSway,debugFrames:()=>drawCount,perfMode:()=>perfMode,setPerfMode:m=>{perfMode=m==='30'?'30':'60';try{localStorage.setItem(PERF_KEY,perfMode);}catch{}},debugObst:(x,y)=>obstacleTap(x,y),debugHomeTap:(x,y)=>homePlotTap(x,y),enterHome:goToOwnHome,inOwnHome:()=>indoor?.room.kind==='ownhome',refreshHome:()=>{homeSig='';refreshOwnHome();},sprite:(id,shiny)=>(shiny&&shinySprite(id))||wildSprite(id),radarScan,forecast,debugTeleport:(x,y)=>teleport(x,y),debugMeteor:()=>{nextMeteorAt=0;const r=Math.random;let i=0;Math.random=()=>i++===0?0.1:r();meteorTick(Date.now());Math.random=r;return worldEvents.filter(e=>e.type==='meteor').map(e=>({x:e.x,y:e.y}));},debugAgents:()=>[...agents.values()].map(a=>({n:a.f.name,x:+a.x.toFixed(1),y:+a.y.toFixed(1),act:a.act,inside:a.inside,moving:a.moving,talk:!!a.talk})),refreshTerrain:invalidateTerrain,canBait:()=>!indoor&&!MW.isCave(hero.tx,hero.ty),debugEvents:()=>worldEvents.map(e=>({type:e.type,x:e.x,y:e.y,species:e.species})),debugTravelers:(x0,y0,x1,y1)=>travelersIn(x0,y0,x1,y1).map(a=>({kind:a.kind,x:a.x,y:a.y})),autoTravel:()=>startAuto(),camera:setCamera,renderMap:renderMapTo,mapPick,shinySprite,isNight,gameHour,hero:()=>({x:hero.tx,y:hero.ty,cave:MW.isCave(hero.tx,hero.ty)}),region:()=>indoor?indoor.room.label:region(hero.tx,hero.ty),updateLocation};
window.addEventListener('resize',resize);window.addEventListener('pagehide',()=>{if(healerTravel)finishHealerTravel();save();});
MonsterUI.init({
 onStarter:name=>say(name+' begleitet dich! Sprich mit Ruben (!).'),
 onEncounterEnd:(mon,outcome)=>{if(mon.mythNight!==undefined&&S.finish(MonsterUI.getState(),mon,outcome,MWMonsters)){MonsterUI.save();say('✧ Der mythische Schrein ruht bis zur nächsten Nacht.');}if(mon.expKind){const st=MonsterUI.getState(),p=legendState().sites[mon.expKind];if(p&&L.clear(st,p,outcome,mon.expEpoch)){if(indoor?.room.kind==='expedition'){indoor.room=L.room(mon.expKind,p,st,Date.now(),mon.expEpoch);indoor.route=[];indoor.action=null;}MonsterUI.save();say('✨ '+L.LABEL[mon.expKind]+' – Entdeckung abgeschlossen!');}}if(mon.riftSerial&&F.guardResult(MonsterUI.getState(),mon.riftSerial,mon.riftSlot,outcome)){refreshRiftRoom();MonsterUI.save();say('✨ Ein Dimensionswächter ist überwunden.');}cooldowns.set(mon.key,Date.now()+(outcome==='flee'?12000:mon.boss?4000:60000));if(MWAdventure.win(MonsterUI.getState(),mon,outcome)){MonsterUI.save();say('Abenteuer abgeschlossen!');}},
 teleport:startHealerTravel,
 weather:()=>weatherAt(hero.tx,hero.ty),isNight,biomeHere:()=>cell(hero.tx,hero.ty).biome||region(hero.tx,hero.ty),regionHere:()=>indoor?.room.label||region(hero.tx,hero.ty),
 onDefeat:()=>{const h=MW.nearestHeal(hero.tx,hero.ty);teleport(h.door.x,h.door.y);say('Dein Team wurde im Heilhaus versorgt.');},
 say,
 levelAt:(x,y)=>levelHere(x,y),
 setWaypoint:(x,y,label)=>{const st=MonsterUI.getState();st.waypoint={x,y,label:String(label).slice(0,40)};MonsterUI.save();updateLocation();},
 onChange:()=>{window.Phone?.badge();updateLocation();}
});
homePlotLayout();restoreInterior();refreshOwnHome();updateLocation();
visitedKey=cell(hero.tx,hero.ty).settlement?.key||'';
resize();requestAnimationFrame(frame);
})();





