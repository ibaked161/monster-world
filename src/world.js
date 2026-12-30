/* Deterministic chunked world and platform-independent pathfinding.
   The hand-made home map (0..255) is surrounded by an endless procedural world:
   biomes from noise, settlements with roads, mountains with caves. */
(function(root){
'use strict';
const SIZE=256, CHUNK=32, TILE=16, START={x:111,y:130};
const T={GRASS:0,PATH:1,WATER:2,SAND:3,BRIDGE:4,ROCK:5,LAVA:6};
const LIMIT=12000000;
const houses=[{x:105,y:118,w:5,h:4,roof:'#bb674d',kind:'heal',name:'Heilhaus'},{x:114,y:117,w:5,h:4,roof:'#748eaa',kind:'shop',name:'Laden'},{x:101,y:128,w:5,h:4,roof:'#d59d57'},{x:116,y:133,w:5,h:4,roof:'#b76b55'},{x:109,y:138,w:4,h:3,roof:'#9b8361'},{x:120,y:118,w:4,h:3,roof:'#39755b',kind:'collector',name:'Weedmon-Ankauf'},{x:125,y:118,w:5,h:4,roof:'#277751',kind:'fruitshop',name:'Fynns Fruchthaus'},{x:105,y:133,w:5,h:4,roof:'#84405b',kind:'tavern',name:'Goldene Pfote'}];
for(const b of houses){b.door={x:b.x+Math.floor(b.w/2),y:b.y+b.h};}
const npcs=[
 {id:'ruben',name:'Ältester Ruben',x:112,y:124,dir:'down',pal:{shirt:'#7a5b9a',trim:'#c9a6e8',hair:'#e8e4dc',skin:'#e2b893',pants:'#3d3550',beard:true}},
 {id:'lina',name:'Heilerin Lina',x:108,y:123,dir:'down',role:'healer',pal:{shirt:'#e8e1d4',trim:'#d9574f',hair:'#c0643f',skin:'#efc6a0',pants:'#6b5a52'}},
 {id:'mira',name:'Händlerin Mira',x:117,y:122,dir:'down',role:'merchant',pal:{shirt:'#3f6f9e',trim:'#f0c45c',hair:'#3a2b26',skin:'#c99673',pants:'#2f3a4a'}},
 {id:'fynn',name:'Fruchthändler Fynn',x:119,y:124,dir:'down',role:'fruitSeller',pal:{shirt:'#208a68',trim:'#ffb53d',hair:'#783726',skin:'#bd7853',pants:'#423349'}},
 {id:'tom',name:'Tom',x:114,y:131,dir:'left',small:true,pal:{shirt:'#d9763f',trim:'#f6d27a',hair:'#e1b65a',skin:'#f0c9a3',pants:'#3f5f8a'}},
 {id:'elli',name:'Fotografin Elli',x:119,y:127,dir:'down',role:'photographer',pal:{shirt:'#c95b7a',trim:'#2b2b33',hair:'#2f2a3a',skin:'#e9c09a',pants:'#3a4660',hat:'#2b2b33'}},
 {id:'jost',name:'Fischer Jost',x:136,y:125,dir:'right',pal:{shirt:'#4f7d5c',trim:'#e9e0b8',hair:'#7a7a72',skin:'#d7a77f',pants:'#4a4136',hat:'#c8a05a'}}
];
const hash=(x,y,s=0)=>{let n=Math.imul(x+12345,374761393)^Math.imul(y+6789,668265263)^Math.imul(s+9,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const isHome=(x,y)=>x>=0&&y>=0&&x<SIZE&&y<SIZE;
const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&Math.abs(x)<LIMIT&&Math.abs(y)<LIMIT;
function river(y){return 144+Math.round(9*Math.sin(y*.045)+4*Math.sin(y*.11))}
/* Feste Brücken über den Silberfluss: ungefähr alle 90 Felder eine, an zufälliger Stelle im Abschnitt */
const bridgeRows=new Map();
function riverBridge(y){
 const k=Math.floor(y/90);let c=bridgeRows.get(k);
 if(c===undefined){
  c=null;const base=k*90+20+Math.floor(hash(k,0,881)*50);
  for(const o of [0,14,-14,28]){const cy=base+o,rx=river(cy);if(isHome(rx,cy)){if(Math.abs(cy+1-127)>=38){c=cy;break;}continue;}
   if([-13,13].every(d=>climate(rx+d,cy).e<=0.4)){c=cy;break;}}
  bridgeRows.set(k,c);
 }
 return c!==null&&y>=c&&y<=c+2;
}
/* ---------- Home map (unchanged layout, main roads now reach the map edges) ---------- */
/* Rand der Startkarte geht weich in die prozedurale Welt über (keine geraden Kanten mehr) */
const blendCache=new Map();
function blendOut(x,y){
 if(!isHome(x,y))return false;
 const key=x*512+y;let v=blendCache.get(key);if(v!==undefined)return v;
 const e=Math.min(x,y,SIZE-1-x,SIZE-1-y),n=fbm(x/18,y/18,951,3);
 v=e<10+n*44&&!(x>90&&x<130&&y>106&&y<150)&&homeTerrainRaw(x,y)===T.GRASS;
 if(blendCache.size>70000)blendCache.clear();blendCache.set(key,v);return v;
}
const isHomeLook=(x,y)=>isHome(x,y)&&!blendOut(x,y);
function homeTerrain(x,y){return homeTerrainRaw(x,y);}
function homeTerrainRaw(x,y){
 const d=Math.abs(x-river(y));
 if(d<=3)return (y>=125&&y<=129)||riverBridge(y)?T.BRIDGE:T.WATER;
 if(d===4)return (y>=125&&y<=129)||riverBridge(y)?T.PATH:T.SAND;
 if(d<=10&&riverBridge(y))return T.PATH;
 const horizontal=Math.abs(y-127)<=1;
 const fruitPath=x===127&&y>=122&&y<=127;
 const collectorPath=x===122&&y>=121&&y<=127;
 const vertical=Math.abs(x-111)<=1;
 const village=x>=106&&x<=115&&y>=122&&y<=136;
 const trail=Math.abs(y-(Math.round(89+7*Math.sin(x*.09))))<=1&&x>=52&&x<=111;
 const tavernPath=y===137&&x>=107&&x<=110;
 return tavernPath||horizontal||vertical||village||trail||fruitPath||collectorPath?T.PATH:T.GRASS;
}
function homeObject(x,y){
 if(x>=124&&x<=130&&y>=117&&y<=123)return '';
 const village=x>94&&x<125&&y>111&&y<145;
 const forest=(Math.sin(x*.051)+Math.cos(y*.075)+Math.sin((x+y)*.031))*.075+.22;
 const n=hash(x,y,1);
 if(!village&&n<forest)return hash(x,y,2)<.18?'pine':'tree';
 if(!village&&n>.975)return 'rock';
 if(hash(x,y,3)>.94)return 'flower';
 return '';
}
/* ---------- Noise ---------- */
function vnoise(x,y,seed){
 const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const a=hash(xi,yi,seed),b=hash(xi+1,yi,seed),c=hash(xi,yi+1,seed),d=hash(xi+1,yi+1,seed);
 return (a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1;
}
function fbm(x,y,seed,oct){let s=0,amp=1,norm=0;for(let i=0;i<oct;i++){s+=vnoise(x,y,seed+i*31)*amp;norm+=amp;amp*=.5;x*=2.03;y*=2.03;}return s/norm;}
/* ---------- Caves live in their own far-away coordinate space ---------- */
const CAVE0=2000000, CAVE_CELL=32, CAVE_ROOM=96, CAVE_OFF=10000;
const isCave=(x,y)=>x>=CAVE0-CAVE_ROOM;
/* ---------- Biomes ---------- */
const BIOMES=['Wiese','Wald','Tannenwald','Schneefeld','Wüste','Vulkanland','Sumpf','Blütenwiese','Bergland','See','Höhle'];
function homeDistance(x,y){const dx=x<0?-x:x>=SIZE?x-SIZE+1:0,dy=y<0?-y:y>=SIZE?y-SIZE+1:0;return Math.max(dx,dy);}
function climate(x,y){
 const f=Math.min(1,homeDistance(x,y)/48);
 const e=fbm(x/85,y/85,101,4)*1.35*f;
 const m=fbm(x/110,y/110,202,3)*1.4;
 const t=fbm(x/170,y/170,303,3)*0.95-(128-y)/900;
 return {e,m,t};
}
function biomeOf(c){
 if(c.e<-0.42)return 'See';
 if(c.e>0.3)return c.t<-0.26?'Schneefeld':c.t>0.3?'Vulkanland':'Bergland';
 if(c.t<-0.3)return 'Schneefeld';
 if(c.t<-0.14)return 'Tannenwald';
 if(c.t>0.32)return c.m<0.05?'Wüste':'Sumpf';
 if(c.e<-0.16&&c.m>0.1)return 'Sumpf';
 if(c.m>0.2)return 'Wald';
 if(c.m<-0.22)return 'Blütenwiese';
 return 'Wiese';
}
/* ---------- Settlements and roads ---------- */
const CELL=64;
const P1=['Birken','Eichen','Stein','Fels','Wind','Sonnen','Mond','Nebel','Gold','Silber','Kalt','Hoch','Tann','Rot','Weiß','Grün','Lind','Mühl','Kiesel','Moor','Falken','Rosen','Eis','Glut','Sturm','Bären','Wolfs','Sternen'];
const P2=['dorf','hausen','feld','bach','brück','heim','tal','hain','burg','au','furt','berg','see','wald','stedt','grund','hof','eck'];
const ROOFS=['#bb674d','#d59d57','#748eaa','#b76b55','#9b8361','#6e8f5a','#8a5f8f','#c4824a','#5f7f9e'];
const SHIRTS=['#4f7d5c','#7a5b9a','#3f6f9e','#d9763f','#b5484a','#5d8a8a','#8a6a3a','#c9a03f','#6b5aa8'];
const HAIRS=['#3a2b26','#c0643f','#e1b65a','#7a7a72','#5d4035','#e8e4dc','#1f1a24','#9a5a2a'];
const SKINS=['#efc6a0','#e2b893','#c99673','#a8754f','#f0c9a3','#8a5a3a'];
const homeCell=(ci,cj)=>ci>=0&&ci<=3&&cj>=0&&cj<=3;
const FORCED={'-1,1':1,'1,-1':1,'4,1':1,'1,4':1};
const EXITS={'-1,1':{x:-2,y:127},'1,-1':{x:111,y:-2},'4,1':{x:257,y:127},'1,4':{x:111,y:257}};
const settlementCache=new Map();
// Only supported villages have an overlay. Original settlement coordinates,
// buildings, loot identities and roads stay untouched at every tier.
let villageStages={};
function setVillageStages(stages){
 const next={};for(const [key,n] of Object.entries(stages||{}))if(/^s-?\d{1,7},-?\d{1,7}$/.test(key)&&[1,2].includes(n))next[key]=n;
 const keys=Object.keys(next);if(keys.length===Object.keys(villageStages).length&&keys.every(k=>next[k]===villageStages[k]))return false;
 villageStages=next;settlementCache.clear();cache.clear();return true;
}

const pick=(list,h)=>list[Math.floor(h*list.length)%list.length];
function palette(h1,h2,h3,h4){return {shirt:pick(SHIRTS,h1),trim:'#e9e0b8',hair:pick(HAIRS,h2),skin:pick(SKINS,h3),pants:pick(['#3d3550','#2f3a4a','#4a4136','#3f5f8a','#5a4a3a'],h4)};}
const SLOTS=[[-8,-6],[3,-6],[-8,3],[3,3],[-14,-5],[9,-5],[-14,4],[9,4],[-3,-12],[-3,8]];
function settlement(ci,cj){
 const key=ci+','+cj;
 if(settlementCache.has(key))return settlementCache.get(key);
 let s=null;
 if(ci*CELL>=CAVE0-CAVE_ROOM*2){settlementCache.set(key,null);return null;}
 const cx0=ci*CELL+18+Math.floor(hash(ci,cj,403)*28),cy0=cj*CELL+18+Math.floor(hash(ci,cj,404)*28);
 if(!homeCell(ci,cj)&&(FORCED[key]||(hash(ci,cj,401)<0.45&&Math.abs(cx0-river(cy0))>22))){
  const town=key==='4,1'||key==='1,-1'||hash(ci,cj,402)<0.3;
  const x=ci*CELL+18+Math.floor(hash(ci,cj,403)*28),y=cj*CELL+18+Math.floor(hash(ci,cj,404)*28);
  const name=pick(P1,hash(ci,cj,405))+pick(P2,hash(ci,cj,406));
  const r=town?15:13,count=town?8+Math.floor(hash(ci,cj,407)*3):4+Math.floor(hash(ci,cj,408)*2);
  const slots=town?SLOTS.slice(0,count):[...SLOTS.slice(0,4),SLOTS[8]].slice(0,count);
  const hs=slots.map(([dx,dy],i)=>{const b={x:x+dx,y:y+dy,w:5,h:4,roof:pick(ROOFS,hash(ci*7+i,cj,409))};
   if(i===0){b.kind='heal';b.name='Heilhaus';b.roof='#bb674d';}else if(i===1){b.kind='shop';b.name='Laden';b.roof='#748eaa';}else if(i===2&&town){b.kind='arena';b.name='Arena';b.roof='#c9952f';b.w=7;b.x-=1;}
   b.door={x:b.x+Math.floor(b.w/2),y:b.y+b.h};return b;});
  // A separate reserved plot, never repurpose an existing house or its loot key.
  if(town){const b={x:x+5,y:y-11,w:4,h:3,roof:'#39755b',kind:'collector',name:'Weedmon-Ankauf'};b.door={x:b.x+2,y:b.y+b.h};hs.push(b);}
  s={key:'s'+key,ci,cj,x,y,r,town,name,label:(town?'Stadt ':'Dorf ')+name,houses:hs,npcs:[],roads:[]};
  const heal=hs[0],shop=hs[1];
  s.npcs.push({id:'heal@'+key,role:'healer',name:'Heiler'+(hash(ci,cj,410)<.5?'in ':' ')+pick(['Ida','Ole','Mara','Fenja','Jon','Lotte','Bruno','Wila'],hash(ci,cj,411)),x:heal.door.x+1,y:heal.door.y,dir:'down',pal:{...palette(.1,hash(ci,cj,412),hash(ci,cj,413),.3),shirt:'#e8e1d4',trim:'#d9574f'},home:s});
  s.npcs.push({id:'shop@'+key,role:'merchant',name:'Händler'+(hash(ci,cj,414)<.5?'in ':' ')+pick(['Edda','Kurt','Senta','Paul','Rike','Hagen','Nele','Theo'],hash(ci,cj,415)),x:shop.door.x+1,y:shop.door.y,dir:'down',pal:{...palette(.5,hash(ci,cj,416),hash(ci,cj,417),.6),shirt:'#3f6f9e',trim:'#f0c45c'},home:s});
  const spots=[[2,2],[-3,-3],[6,2],[-11,1],[2,-6]].slice(0,town?4:2);
  spots.forEach(([dx,dy],i)=>s.npcs.push({id:'v'+i+'@'+key,role:'villager',name:pick(['Bauer','Wanderin','Jägerin','Schmied','Gelehrte','Kind','Fischerin','Hirte'],hash(ci+i,cj,418)),x:x+dx,y:y+dy,dir:pick(['down','left','right'],hash(ci,cj+i,419)),small:hash(ci+i,cj,420)<.2,pal:palette(hash(ci+i,cj,421),hash(ci+i,cj,422),hash(ci+i,cj,423),hash(ci+i,cj,424)),seed:Math.floor(hash(ci+i,cj,425)*1000),home:s}));
  if(town)s.npcs.push({id:'elder@'+key,role:'elder',name:(hash(ci,cj,426)<.5?'Bürgermeisterin ':'Bürgermeister ')+pick(['Hilde','Gustav','Frieda','Konrad','Ottilie','Arno','Greta','Walter'],hash(ci,cj,430)),x:x-2,y:y-2,dir:'down',pal:{...palette(hash(ci,cj,427),.9,hash(ci,cj,428),.1),shirt:'#8a3a4a',trim:'#f0c45c',beard:hash(ci,cj,429)<.5},home:s});
  const growth=!town?(villageStages[s.key]||0):0;
  if(growth){
   const addGrowth=(dx,dy,w,h,kind,name,roof)=>{const b={x:x+dx,y:y+dy,w,h,roof,...(kind?{kind,name}:{})};b.door={x:b.x+Math.floor(w/2),y:b.y+h};hs.push(b);};
   addGrowth(-3,8,5,3,null,null,'#8e7358');addGrowth(3,8,5,3,null,null,'#698b7b');
   const newResident=(id,dx,dy,name)=>s.npcs.push({id:'grow'+id+'@'+key,role:'villager',name,x:x+dx,y:y+dy,dir:'down',pal:palette(.25,.55,.3,.85),seed:Math.floor(hash(ci+id,cj,444)*1000),home:s});
   newResident(0,0,6,'Handwerkerin');newResident(1,5,6,'Siedler');
   s.grown=growth;s.label=(growth===2?'Stadt ':'Aufblühendes Dorf ')+name;
   if(growth===2){
    addGrowth(8,3,4,4,'arena','Arena','#c9952f');addGrowth(8,-6,4,3,'collector','Weedmon-Ankauf','#39755b');
    s.town=true;newResident(2,7,1,'Stadtwache');newResident(3,-2,5,'Gärtnerin');
   }
  }

 }
 settlementCache.set(key,s);
 if(s){
  const link=(b,horizontalFirst)=>{
   const a=s,pts=horizontalFirst?[{x:a.x,y:a.y},{x:b.x,y:a.y},{x:b.x,y:b.y}]:[{x:a.x,y:a.y},{x:a.x,y:b.y},{x:b.x,y:b.y}];
   for(let i=0;i<2;i++){const p=pts[i],q=pts[i+1];s.roads.push({x0:Math.min(p.x,q.x)-1,x1:Math.max(p.x,q.x)+1,y0:Math.min(p.y,q.y)-1,y1:Math.max(p.y,q.y)+1});}
  };
  const east=homeCell(ci+1,cj)?null:settlement(ci+1,cj),south=homeCell(ci,cj+1)?null:settlement(ci,cj+1);
  if(east)link(east,true);
  if(south)link(south,false);
  if(key==='-1,1')link(EXITS[key],true);
  if(key==='4,1')link(EXITS[key],true);
  if(key==='1,-1')link(EXITS[key],false);
  if(key==='1,4')link(EXITS[key],false);
 }
 return s;
}
function settlementsNear(x,y){
 const ci=Math.floor(x/CELL),cj=Math.floor(y/CELL),out=[];
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const s=settlement(ci+i,cj+j);if(s)out.push(s);}
 return out;
}
function settlementAt(x,y){
 if(isHome(x,y)||isCave(x,y))return null;
 const s=settlement(Math.floor(x/CELL),Math.floor(y/CELL));
 return s&&(x-s.x)**2+(y-s.y)**2<=s.r*s.r?s:null;
}
/* ---------- Caves ---------- */
const caveCache=new Map();
function caveEntrance(ci,cj){
 const key=ci+','+cj;
 if(caveCache.has(key))return caveCache.get(key);
 let found=null;
 if(hash(ci,cj,501)<0.6){
  const x0=ci*CAVE_CELL,y0=cj*CAVE_CELL,start=Math.floor(hash(ci,cj,502)*CAVE_CELL*CAVE_CELL);
  for(let k=0;k<CAVE_CELL*CAVE_CELL&&!found;k+=3){
   const idx=(start+k)%(CAVE_CELL*CAVE_CELL),x=x0+idx%CAVE_CELL,y=y0+Math.floor(idx/CAVE_CELL);
   if(isHome(x,y)||homeDistance(x,y)<4)continue;
   const b=rawBiome(x,y);if(b!=='Bergland'&&b!=='Schneefeld'&&b!=='Vulkanland')continue;
   if(baseTerrain(x,y)===T.GRASS&&baseTerrain(x,y-1)===T.ROCK&&baseTerrain(x,y+1)===T.GRASS&&baseTerrain(x-1,y-1)===T.ROCK&&baseTerrain(x+1,y-1)===T.ROCK)found={x,y,ci,cj,key:'c'+key};
  }
 }
 caveCache.set(key,found);return found;
}
const caveLevels=(ci,cj)=>2+(hash(ci,cj,504)<0.5?1:0);
function caveOrigin(ci,cj,L=0){return {x:CAVE0+(ci+CAVE_OFF)*CAVE_ROOM,y:CAVE0+((cj+CAVE_OFF)*4+L)*CAVE_ROOM};}
function caveFromPoint(x,y){
 const ci=Math.floor((x-CAVE0)/CAVE_ROOM)-CAVE_OFF,ry=Math.floor((y-CAVE0)/CAVE_ROOM),cj=Math.floor(ry/4)-CAVE_OFF,L=((ry%4)+4)%4;
 const o=caveOrigin(ci,cj,L),entrance=caveEntrance(ci,cj);
 return {ci,cj,L,levels:entrance?caveLevels(ci,cj):0,lx:x-o.x,ly:y-o.y,entrance,origin:o};
}
const caveWave=(lx,ci,cj,L=0)=>24+Math.round(8*Math.sin(lx*0.14+hash(ci,cj+L*7919,503)*6));
function caveInfo(entrance,L=0){
 const {ci,cj}=entrance,o=caveOrigin(ci,cj,L),levels=caveLevels(ci,cj),last=L===levels-1;
 const at=lx=>({x:o.x+lx,y:o.y+caveWave(lx,ci,cj,L)});
 return {L,levels,last,spawn:at(6),exit:at(4),down:last?null:at(58),chest:last?{...at(58),key:entrance.key}:null,boss:last?{...at(55),key:'b'+entrance.key}:null};
}
function caveCell(x,y){
 const c=caveFromPoint(x,y);
 if(!c.entrance||c.L>=c.levels)return {t:T.ROCK,object:'',blocked:true,biome:'Höhle'};
 const {lx,ly,ci,cj,L}=c,last=L===c.levels-1;
 if(lx<3||lx>61||ly<2||ly>46)return {t:T.ROCK,object:'',blocked:true,biome:'Höhle'};
 const wave=caveWave(lx,ci,cj,L),corridor=lx>=4&&lx<=59&&Math.abs(ly-wave)<=1;
 const ell=((lx-32)/29)**2+((ly-24)/21)**2<1&&fbm(x/7,y/7,601,2)>-0.05;
 if(!corridor&&!ell)return {t:T.ROCK,object:'',blocked:true,biome:'Höhle'};
 if(lx===4&&ly===wave)return {t:T.PATH,object:L===0?'exit':'up',blocked:false,biome:'Höhle'};
 if(lx===58&&ly===wave)return last?{t:T.GRASS,object:'chest',blocked:true,biome:'Höhle',chest:c.entrance.key}:{t:T.PATH,object:'down',blocked:false,biome:'Höhle'};
 if(!corridor&&hash(x,y,602)<0.035)return {t:T.GRASS,object:'crystal',blocked:true,biome:'Höhle'};
 if(!corridor&&fbm(x/4,y/4,603,1)>0.55)return {t:T.WATER,object:'',blocked:true,biome:'Höhle'};
 return {t:T.GRASS,object:'',blocked:false,biome:'Höhle'};
}
/* ---------- Procedural overworld ---------- */
function rawBiome(x,y){return biomeOf(climate(x,y));}
function baseTerrain(x,y){
 const d=Math.abs(x-river(y));
 if(d<=3)return riverBridge(y)?T.BRIDGE:T.WATER;
 if(d===4)return riverBridge(y)?T.PATH:T.SAND;
 if(d<=10&&riverBridge(y))return T.PATH;
 const c=climate(x,y),b=biomeOf(c);
 if(b==='See')return c.e<-0.47?T.WATER:T.SAND;
 if(c.e>0.42)return b==='Vulkanland'&&fbm(x/9,y/9,701,2)>0.25?T.LAVA:T.ROCK;
 if(b==='Sumpf'&&fbm(x/6,y/6,702,2)>0.32)return T.WATER;
 if(b==='Vulkanland'&&fbm(x/7,y/7,703,2)>0.5)return T.LAVA;
 return T.GRASS;
}
function onRoad(x,y,list){for(const s of list)for(const r of s.roads)if(x>=r.x0&&x<=r.x1&&y>=r.y0&&y<=r.y1)return true;return false;}
const OBJ={
 'Wiese':[['tree',.04],['flower',.1],['rock',.012]],
 'Wald':[['tree',.42],['pine',.08],['flower',.05]],
 'Tannenwald':[['pine',.38],['rock',.02]],
 'Schneefeld':[['pine',.1],['rock',.02]],
 'Wüste':[['cactus',.035],['rock',.02],['bones',.006]],
 'Vulkanland':[['rock',.06],['deadtree',.03]],
 'Sumpf':[['swamptree',.12],['reed',.14]],
 'Blütenwiese':[['flower',.3],['tree',.025]],
 'Bergland':[['rock',.08],['pine',.06]],
 'See':[]
};
function proceduralCell(x,y){
 const near=settlementsNear(x,y);
 const ci=Math.floor(x/CELL),cj=Math.floor(y/CELL),own=settlement(ci,cj);
 const c=climate(x,y),biome=biomeOf(c);
 if(own&&(x-own.x)**2+(y-own.y)**2<=own.r*own.r){
  const house=own.houses.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
  if(house)return {t:T.GRASS,object:'house',blocked:true,house,biome,settlement:own};
  const npc=own.npcs.find(n=>n.x===x&&n.y===y&&n.role!=='villager');
  if(npc)return {t:T.PATH,object:'npc',blocked:true,npc,biome,settlement:own};
  const dx=x-own.x,dy=y-own.y,plaza=Math.abs(dy)<=1||Math.abs(dx)<=1||(own.town&&!own.grown&&dy===-8&&dx>=1&&dx<=7)||own.houses.some(b=>x===b.door.x&&y>=b.door.y&&y<=b.door.y+1);
  if(own.town&&!own.grown&&dx===0&&dy===0)return {t:T.PATH,object:'well',blocked:true,biome,settlement:own};
  if(plaza||onRoad(x,y,near))return {t:T.PATH,object:'',blocked:false,biome,settlement:own};
  return {t:T.GRASS,object:hash(x,y,3)>.9?'flower':'',blocked:false,biome,settlement:own};
 }
 let t=baseTerrain(x,y);
 if(onRoad(x,y,near))return {t:t===T.WATER||t===T.LAVA?T.BRIDGE:T.PATH,object:'',blocked:false,biome};
 if(t!==T.GRASS)return {t,object:'',blocked:t===T.WATER||t===T.ROCK||t===T.LAVA,biome};
 const cave=caveEntrance(Math.floor(x/CAVE_CELL),Math.floor(y/CAVE_CELL));
 if(cave&&cave.x===x&&cave.y===y)return {t,object:'cave',blocked:false,biome,cave};
 const n=hash(x,y,1);let acc=0,object='';
 for(const [o,p] of OBJ[biome]||[]){acc+=p;if(n<acc){object=o;break;}}
 if(object&&baseTerrain(x,y+1)===T.ROCK&&cave)object='';
 return {t,object,blocked:['tree','pine','rock','cactus','deadtree','swamptree'].includes(object),biome};
}
/* ---------- Cell lookup with cache ---------- */
const npcAt=(x,y)=>{const c=cell(x,y);return c.object==='npc'?c.npc:null};
const cache=new Map();
function computeCell(x,y){
 if(!inside(x,y))return {t:T.WATER,object:'',blocked:true};
 if(isCave(x,y))return caveCell(x,y);
 if(isHome(x,y)&&!blendOut(x,y)){
  const t=homeTerrain(x,y);
  const house=houses.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
  if(house)return {t,object:'house',blocked:true,house};
  const npc=npcs.find(n=>n.x===x&&n.y===y);
  if(npc)return {t,object:'npc',blocked:true,npc};
  if(t!==T.GRASS)return {t,object:'',blocked:t===T.WATER};
  const object=homeObject(x,y);
  return {t,object,blocked:object==='tree'||object==='pine'||object==='rock'};
 }
 return proceduralCell(x,y);
}
function baseCell(x,y){
 const key=x*33554432+y;let c=cache.get(key);
 if(c)return c;
 c=computeCell(x,y);
 if(cache.size>250000)cache.clear();
 cache.set(key,c);return c;
}
const adventureBridges=new Set();
function setAdventureBridges(tiles){adventureBridges.clear();for(const p of tiles)if(inside(p.x,p.y)&&baseCell(p.x,p.y).t===T.WATER)adventureBridges.add(p.x+','+p.y);}
/* Eigenes Grundstück neben Sonnenruh (17×12 Felder). Das Spiel meldet Zaun/Haus/Deko als blockiert und den Weg. */
const HOME_PLOT={x:87,y:114,w:17,h:12};let homePlot={blocked:new Set(),path:new Set()};
function setHomePlot(p){homePlot=p||{blocked:new Set(),path:new Set()};}
function homePlotCell(x,y){
 if(x<HOME_PLOT.x||y<HOME_PLOT.y||x>=HOME_PLOT.x+HOME_PLOT.w||y>=HOME_PLOT.y+HOME_PLOT.h)return null;
 const k=x+','+y,b=homePlot.blocked.has(k);return {t:homePlot.path.has(k)?T.PATH:T.GRASS,object:b?'homeplot':'',blocked:b,biome:null,home:true};
}
/* Versteckte Truhen: ringsum Dickicht, rissiger Fels oder Dornenranken – nur mit Feld-Fähigkeiten freizulegen */
const SECRET_R=40,secretCache=new Map();let clearedSecrets=new Set();
function setClearedSecrets(list){clearedSecrets=new Set(list||[]);}
function secretFor(rx,ry){
 const key=rx+','+ry;if(secretCache.has(key))return secretCache.get(key);let res=null;
 if(hash(rx,ry,1201)<.32){
  const x=rx*SECRET_R+5+Math.floor(hash(rx,ry,1202)*(SECRET_R-10)),y=ry*SECRET_R+5+Math.floor(hash(rx,ry,1203)*(SECRET_R-10));
  let ok=!isCave(x,y)&&Math.abs(x-START.x)+Math.abs(y-START.y)>28&&!(x>=HOME_PLOT.x-2&&x<HOME_PLOT.x+HOME_PLOT.w+2&&y>=HOME_PLOT.y-2&&y<HOME_PLOT.y+HOME_PLOT.h+2);
  for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-2;dx<=2&&ok;dx++){const c=baseCell(x+dx,y+dy);if(c.settlement||c.t===T.WATER||c.t===T.LAVA||c.t===T.PATH||c.t===T.BRIDGE||c.object==='house'||c.object==='npc'||c.object==='cave'||c.object==='chest'||c.object==='sign')ok=false;}
  if(ok){const b=baseCell(x,y).biome||'',kind=/Wald|Tannen|Hain|Blüten|Wiese|Dschungel/.test(b)?'cut':/Berg|Fels|Wüste|Frost|Schnee|Höhle|Stein/.test(b)?'smash':/Sumpf|Glut|Moor|Vulkan|Asche/.test(b)?'burn':['cut','smash','burn'][Math.floor(hash(rx,ry,1204)*3)];
   res={id:'s'+rx+','+ry,x,y,kind,biome:baseCell(x,y).biome||null};}
 }
 if(secretCache.size>4000)secretCache.clear();secretCache.set(key,res);return res;
}
function secretCell(x,y){
 const s=secretFor(Math.floor(x/SECRET_R),Math.floor(y/SECRET_R));if(!s||Math.abs(x-s.x)>1||Math.abs(y-s.y)>1)return null;
 const t=baseCell(x,y).t===T.SAND?T.SAND:T.GRASS;
 if(x===s.x&&y===s.y)return {t,object:'chest',blocked:true,biome:s.biome,chest:'sec:'+s.id,secret:s};
 if(clearedSecrets.has(s.id))return {t,object:'',blocked:false,biome:s.biome};
 return {t,object:'obst',obst:s.kind,blocked:true,biome:s.biome,secret:s};
}
function secretsIn(x0,y0,x1,y1){const out=[];for(let ry=Math.floor(y0/SECRET_R);ry<=Math.floor(y1/SECRET_R);ry++)for(let rx=Math.floor(x0/SECRET_R);rx<=Math.floor(x1/SECRET_R);rx++){const s=secretFor(rx,ry);if(s&&s.x>=x0&&s.x<=x1&&s.y>=y0&&s.y<=y1)out.push(s);}return out;}
function cell(x,y){const hp=homePlotCell(x,y);if(hp)return hp;if(!isCave(x,y)){const sc=secretCell(x,y);if(sc)return sc;}const c=baseCell(x,y);return adventureBridges.has(x+','+y)?{...c,t:T.BRIDGE,blocked:false,object:''}:c;}
const terrain=(x,y)=>cell(x,y).t;
const walk=(x,y)=>inside(x,y)&&!cell(x,y).blocked;
/* Bewegungsarten: walk (zu Fuß/Reiten), swim (auch Wasser), fly (über alles außer Häuser, nicht in Höhlen) */
function passable(x,y,mode='walk'){
 if(!inside(x,y))return false;
 const c=cell(x,y);
 if(!c.blocked)return true;
 if(mode==='swim')return c.t===T.WATER&&!c.object;
 if(mode==='fly')return !isCave(x,y)&&c.object!=='house'&&c.object!=='npc'&&c.object!=='chest';
 return false;
}
function biome(x,y){return isHomeLook(x,y)?null:cell(x,y).biome||null;}
function collectorNpc(b,home=null){return {id:'bodo',role:'collector',name:'Sammler Bodo',dir:'down',x:b?.door?.x??122,y:b?.door?.y??121,home,pal:{shirt:'#b68138',trim:'#336950',hair:'#796352',skin:'#e3bc95',pants:'#483d35'}};}
function housesIn(x0,y0,x1,y1){
 const out=houses.filter(b=>b.x<=x1&&b.x+b.w>=x0&&b.y<=y1&&b.y+b.h>=y0),seen=new Set();
 for(let cj=Math.floor(y0/CELL)-1;cj<=Math.floor(y1/CELL)+1;cj++)for(let ci=Math.floor(x0/CELL)-1;ci<=Math.floor(x1/CELL)+1;ci++){
  const s=settlement(ci,cj);if(!s||seen.has(s))continue;seen.add(s);
  for(const b of s.houses)if(b.x<=x1&&b.x+b.w>=x0&&b.y<=y1&&b.y+b.h>=y0)out.push(b);
 }
 return out;
}
function npcsIn(x0,y0,x1,y1){
 const out=npcs.filter(n=>n.x>=x0&&n.x<=x1&&n.y>=y0&&n.y<=y1);
 if(x1-x0>400||y1-y0>400)return out;
 for(let cj=Math.floor(y0/CELL);cj<=Math.floor(y1/CELL);cj++)for(let ci=Math.floor(x0/CELL);ci<=Math.floor(x1/CELL);ci++){
  const s=settlement(ci,cj);if(s)for(const n of s.npcs)if(n.x>=x0&&n.x<=x1&&n.y>=y0&&n.y<=y1)out.push(n);
 }
 return out;
}
function nearestHeal(x,y){
 if(isCave(x,y)){const c=caveFromPoint(x,y);if(c.entrance){x=c.entrance.x;y=c.entrance.y;}}
 let best=houses[0],dist=(x-best.door.x)**2+(y-best.door.y)**2;
 const ci=Math.floor(x/CELL),cj=Math.floor(y/CELL);
 for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const s=settlement(ci+i,cj+j);if(!s)continue;const b=s.houses[0],d=(x-b.door.x)**2+(y-b.door.y)**2;if(d<dist){dist=d;best=b;}}
 return best;
}
/* ---------- Trainer an den Wegen ---------- */
const HOME_TRAINERS=[{x:112,y:99},{x:85,y:126},{x:112,y:168},{x:180,y:126}];
const TBLOCK=22,trainerCache=new Map();
function trainerBlock(bx,by){
 const key=bx+','+by;if(trainerCache.has(key))return trainerCache.get(key);
 let t=null;
 const x0=bx*TBLOCK,y0=by*TBLOCK;
 if(isHome(x0,y0)&&isHome(x0+TBLOCK-1,y0+TBLOCK-1)){t=null;}
 else if(!isCave(x0,y0)&&hash(bx,by,901)<0.5){
  const start=Math.floor(hash(bx,by,902)*TBLOCK*TBLOCK);
  for(let k=0;k<TBLOCK*TBLOCK;k+=7){
   const i=(start+k)%(TBLOCK*TBLOCK),x=x0+i%TBLOCK,y=y0+Math.floor(i/TBLOCK);
   if(isHome(x,y))continue;
   const c=cell(x,y);
   if(c.t===T.PATH&&!c.settlement&&!c.blocked&&homeDistance(x,y)>2){t={key:'t'+x+','+y,x,y,seed:Math.floor(hash(bx,by,903)*100000)};break;}
  }
 }
 trainerCache.set(key,t);return t;
}
function trainersIn(x0,y0,x1,y1){
 const out=HOME_TRAINERS.filter(t=>t.x>=x0&&t.x<=x1&&t.y>=y0&&t.y<=y1).map(t=>({key:'t'+t.x+','+t.y,x:t.x,y:t.y,seed:t.x*31+t.y,home:true}));
 if(isCave(x0,y0))return out;
 for(let by=Math.floor(y0/TBLOCK);by<=Math.floor(y1/TBLOCK);by++)for(let bx=Math.floor(x0/TBLOCK);bx<=Math.floor(x1/TBLOCK);bx++){const t=trainerBlock(bx,by);if(t&&t.x>=x0&&t.x<=x1&&t.y>=y0&&t.y<=y1)out.push(t);}
 return out;
}
const nearWater=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>cell(x+dx,y+dy).t===T.WATER)||null;
/* ---------- Pathfinding ---------- */
function nearest(x,y,mode='walk'){const walk=(a,b)=>passable(a,b,mode);if(walk(x,y))return{x,y};for(let r=1;r<=5;r++){let best=null,dist=Infinity;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r||!walk(x+i,y+j))continue;let d=i*i+j*j;if(d<dist){dist=d;best={x:x+i,y:y+j}}}if(best)return best}return null}
class Heap{
 constructor(){this.a=[]}
 push(v){const a=this.a;a.push(v);let i=a.length-1;while(i>0){let p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p}a[i]=v}
 pop(){const a=this.a,r=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=v.f)break;a[i]=a[c];i=c}a[i]=v}return r}
 get size(){return this.a.length}
}
const OFF=4194304,SPAN=33554432;
function path(sx,sy,tx,ty,mode='walk',limit=18000,weight=1){
 const walk=(a,b)=>passable(a,b,mode);
 const goal=nearest(tx,ty,mode);if(!goal||!walk(sx,sy))return null;
 const id=(x,y)=>(x+OFF)*SPAN+(y+OFF), start=id(sx,sy),end=id(goal.x,goal.y);
 if(start===end)return [];
 const open=new Heap(),g=new Map([[start,0]]),parent=new Map(),closed=new Set(),pos=new Map([[start,[sx,sy]]]);
 const h=(x,y)=>(Math.abs(x-goal.x)+Math.abs(y-goal.y))*weight;
 open.push({id:start,f:h(sx,sy)});let found=false;
 while(open.size&&closed.size<limit){let cur=open.pop().id;if(closed.has(cur))continue;if(cur===end){found=true;break}closed.add(cur);
 const [x,y]=pos.get(cur);
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(!walk(nx,ny))continue;const n=id(nx,ny),cost=g.get(cur)+1;if(cost<(g.get(n)??Infinity)){g.set(n,cost);parent.set(n,cur);pos.set(n,[nx,ny]);open.push({id:n,f:cost+h(nx,ny)})}}
 }
 if(!found)return null;const p=[];for(let cur=end;cur!==start;cur=parent.get(cur)){const [x,y]=pos.get(cur);p.push({x,y})}return p.reverse();
}
function region(x,y){
 if(isCave(x,y)){const c=caveFromPoint(x,y);return c.levels>1?'Höhle · Ebene '+(c.L+1)+'/'+c.levels:'Höhle';}
 if(!isHomeLook(x,y)){const s=settlementAt(x,y);if(s)return s.label;return cell(x,y).biome||'Wildnis';}
 if(x>94&&x<125&&y>111&&y<145)return'Sonnenruh';if(Math.abs(x-river(y))<10)return'Silberfluss';{const w=Math.round((fbm(x/22,7,952,2)-.5)*30),w2=Math.round((fbm(x/22,9,953,2)-.5)*30);if(y<62+w)return'Frosthang';if(y>200+w2)return'Glutsenke';}if(x>river(y))return'Ostweiden';return y<110?'Mooswald':y>145?'Südwald':'Grüne Weiten'}
/* Straßenverbindungen zwischen Siedlungen (für Reisende und Händlerkarren) */
function routesIn(x0,y0,x1,y1){
 const out=[];
 for(let cj=Math.floor(y0/CELL)-1;cj<=Math.floor(y1/CELL);cj++)for(let ci=Math.floor(x0/CELL)-1;ci<=Math.floor(x1/CELL);ci++){
  if(homeCell(ci,cj))continue;const a=settlement(ci,cj);if(!a)continue;
  for(const [dx,dy,hf] of [[1,0,true],[0,1,false]]){
   if(homeCell(ci+dx,cj+dy))continue;const b=settlement(ci+dx,cj+dy);if(!b)continue;
   const pts=hf?[{x:a.x,y:a.y},{x:b.x,y:a.y},{x:b.x,y:b.y}]:[{x:a.x,y:a.y},{x:a.x,y:b.y},{x:b.x,y:b.y}];
   const bx0=Math.min(a.x,b.x),bx1=Math.max(a.x,b.x),by0=Math.min(a.y,b.y),by1=Math.max(a.y,b.y);
   if(bx1<x0||bx0>x1||by1<y0||by0>y1)continue;
   out.push({key:a.key+'>'+b.key,pts,from:a.label,to:b.label,ra:a.r||6,rb:b.r||6});
  }
 }
 return out;
}
root.MW={setVillageStages,HOME_PLOT,setHomePlot,setClearedSecrets,secretsIn,isHomeLook,baseCell,setAdventureBridges,routesIn,passable,trainersIn,nearWater,SIZE,CHUNK,TILE,START,T,BIOMES,houses,npcs,npcAt,hash,river,terrain,cell,walk,path,region,biome,isHome,isCave,collectorNpc,housesIn,npcsIn,nearestHeal,settlement,settlementAt,caveEntrance,caveInfo,caveFromPoint,homeDistance,CELL};
if(typeof module!=='undefined')module.exports=root.MW;
})(typeof globalThis!=='undefined'?globalThis:window);
