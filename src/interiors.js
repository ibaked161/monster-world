/* Deterministic room plans. The exterior coordinates are the seed and remain the
   identity of a house in every local/cloud save. No world chunks are allocated. */
(function(root){
'use strict';
const TILE=16, DIRS=[[0,1],[1,0],[-1,0],[0,-1]];
const NAMES=['Mara','Janne','Lotte','Arno','Greta','Nils','Hanna','Theo','Ida','Ole','Mira','Sven'];
const COMMON=['potion','stone','antidote','burnheal','poisonheal','iceheal','paraheal'];
const RARE=['superstone','superpotion','revive','hyperpotion'];
const pick=(a,r)=>a[Math.floor(r*a.length)%a.length];
const point=(x,y)=>({x,y});
function rng(b,s){let n=Math.imul(b.x+12345,374761393)^Math.imul(b.y+6789,668265263)^Math.imul(s+9,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}
function key(b,level,slot){return 'h:'+b.x+','+b.y+':'+level+':'+slot;}
function hasCellar(b){return !b.kind&&rng(b,105)<.03;}
let fruitAtlas;
function roomFor(b,level=0){
 level=level===1&&hasCellar(b)?1:0;
 const kind=level?'cellar':b.kind||(rng(b,101)<.13?'abandoned':'home');
 const service=['heal','shop','arena','collector','fruitshop'].includes(kind);
 const w=kind==='fruitshop'||kind==='collector'||kind==='arena'?11:9+2*Math.floor(rng(b,110+level)*2),h=kind==='fruitshop'||kind==='collector'?8:7+Math.floor(rng(b,112+level)*2);
 const mid=Math.floor(w/2),spawn=point(mid,h-2),exit=point(mid,h-1);
 const palette=kind==='fruitshop'||kind==='collector'?'honey':level||kind==='abandoned'?'stone':pick(['oak','honey','walnut'],rng(b,114));
 const room={key:key(b,level,'room'),kind,level,w,h,spawn,exit,palette,entities:[],label:({home:'Wohnhaus',abandoned:'Verlassenes Haus',heal:'Heilhaus',shop:'Laden',fruitshop:'Fynns Fruchthaus',collector:'Weedmon-Ankauf',arena:'Arena',cellar:'Geheimer Keller'})[kind]};
 const add=(type,x,y,extra={})=>{const e={type,x,y,w:1,h:1,block:true,...extra};room.entities.push(e);return e;};
 const furniture=(type,x,y,w=1,h=1)=>add(type,x,y,{w,h});
 if(kind==='tavern'){
  room.w=11;room.h=9;room.spawn=point(5,7);room.exit=point(5,8);
  room.label='Goldene Pfote · Kartenschenke';room.palette='walnut';
  furniture('barrel',1,1);furniture('shelf',2,1,2);furniture('stove',9,1);furniture('shelf',7,1,2);
  furniture('plant',1,7);furniture('plant',9,7);
  ['Bauer Hannes','Fischerin Wiebke','Schmied Bernd'].forEach((name,player)=>{
   const x=2+3*player,y=player===1?2:4;
   add('npc',x,y,{name,action:'cards',player});
   add('table',x-1,y+1,{w:2,action:'cards',player});
  });
  add('exit',5,8,{block:false,action:'exit'});
  return room;
 }
 if(kind==='home'||kind==='abandoned'){
  furniture('bed',1,1,1,2);furniture('shelf',w-2,1);furniture('cabinet',2,1);furniture('plant',w-2,h-2);
  if(rng(b,120)<.7)furniture('table',1,3,2,1);
  if(rng(b,121)<.65)furniture('stove',w-2,3);
  if(rng(b,122)<.55)furniture('crate',1,h-2);
 }else if(kind==='cellar'){
  furniture('barrel',1,1);furniture('crate',2,1);furniture('shelf',w-2,1);furniture('barrel',1,h-2);furniture('crate',w-2,h-2);
 }else if(kind==='heal'){
  furniture('clinicbed',1,1,2,2);furniture('clinicbed',w-3,1,2,2);furniture('cabinet',1,4);furniture('plant',w-2,h-2);
 }else if(kind==='collector'){
  for(let n=0;n<3;n++)add('displaycase',1+n*3,1,{w:2,h:2,action:'exhibit',slot:n});
  add('collector-counter',mid-1,5,{w:3,h:1,action:'service'});
  furniture('collector-cabinet',1,5,2,2);furniture('collector-banner',w-2,1);furniture('plant',w-2,5);
 }else if(kind==='fruitshop'){
  furniture('plant',1,1);furniture('plant',w-2,1);
  furniture('shelf',2,1,2);furniture('shelf',w-4,1,2);
  add('fruit-counter',mid-1,3,{w:3,action:'service',row:0});
  for(const [x,row] of [[1,3],[w-3,6]]){
   add('fruit-counter',x,5,{w:2,action:'service',row});
   furniture('plant',x,3);
  }
 }else if(kind==='shop'){
  furniture('shelf',1,1,3,1);furniture('shelf',w-4,1,3,1);furniture('crate',1,4);furniture('cabinet',w-2,4);
 }else{
  furniture('banner',1,1);furniture('banner',w-2,1);furniture('pillar',1,3);furniture('pillar',w-2,3);
 }
 add('exit',exit.x,exit.y,{block:false,action:'exit'});
 if(service)add('npc',mid,kind==='collector'?4:2,{action:'service',name:kind==='fruitshop'?'Fruchthändler Fynn':kind==='collector'?'Sammler Bodo':room.label});
 // Open central aisles are reserved. Each added entity must be accessible
 // from the entrance and must not cut off the other interactive objects.
 const spots=[];
 for(let y=2;y<h-1;y++)for(let x=2;x<w-2;x++)if(x!==mid)spots.push({x,y});
 function place(type,s,extra){
  const valid=spots.filter(p=>walk(room,p.x,p.y)&&!room.entities.some(e=>covers(e,p.x,p.y))&&Math.abs(p.x-mid)+Math.abs(p.y-spawn.y)>1);
  valid.sort((a,c)=>rng(b,s+a.x*17+a.y*131+level*1000)-rng(b,s+c.x*17+c.y*131+level*1000));
  for(const p of valid){
   const e=add(type,p.x,p.y,extra);
   if(room.entities.filter(x=>x.action).every(x=>pathTo(room,spawn,x)!==null))return e;
   room.entities.pop();
  }
  return null;
 }
 const money=(s,base)=>base+Math.floor(rng(b,s)*base);
 const loot=(type,s,slot,reward,block=false)=>place(type,s,{action:'loot',id:key(b,level,slot),reward,block});
 if(!service&&!level){
  if(hasCellar(b))place('stairs',151,{action:'down',block:false});
  if(rng(b,100)<.40&&kind!=='abandoned')place('npc',150,{action:'talk',name:pick(NAMES,rng(b,140)),seed:Math.floor(rng(b,141)*1000),shirt:pick(['#387e98','#9e5e86','#749454','#bc7849'],rng(b,142))});
  // Abandoned houses can contain a visiting wanderer too, at the same rate.
  if(rng(b,100)<.40&&kind==='abandoned')place('npc',150,{action:'talk',name:'Wanderer '+pick(NAMES,rng(b,140)),seed:Math.floor(rng(b,141)*1000),shirt:'#84755d'});
  if(rng(b,102)<.35)loot('coin',152,'gold',{gold:money(160,8),items:{}});
  if(rng(b,103)<.30)loot('item',153,'item',{gold:0,items:{[pick(COMMON,rng(b,161))]:1+Math.floor(rng(b,162)*2)}});
  if(rng(b,104)<.15)loot('chest',154,'chest',{gold:money(163,18),items:{stone:2,[pick(COMMON.filter(x=>x!=='stone'),rng(b,164))]:1}},true);
  if(rng(b,106)<.05)loot('rare',155,'rare',{gold:0,items:{[pick(RARE,rng(b,165))]:1}});
 }else if(level){
  loot('chest',170,'chest',{gold:money(171,40),items:{stone:3,[pick(RARE,rng(b,172))]:1}},true);
  loot('rare',173,'rare',{gold:0,items:{[pick(RARE,rng(b,174))]:1}});
  if(rng(b,175)<.5)place('monster',176,{action:'monster',species:pick(['kristallgreif','nebelpilz','obsidianeule','laternfisch','mondkauz'],rng(b,177)),id:key(b,level,'monster')});
 }
 return room;
}
/* The player's house is independent of random NPC houses. Tier changes
   change its actual floor plan, not just its name or exterior. */
function ownHome(tier){
 const sizes=[[7,6,'oak','Kleines Haus'],[9,7,'honey','Gartenhaus'],[11,8,'walnut','Landhaus'],[13,9,'walnut','Anwesen']];
 if(!Number.isInteger(tier)||tier<1||tier>sizes.length)return null;
 const [w,h,palette,label]=sizes[tier-1],mid=Math.floor(w/2);
 const room={key:'own-home',kind:'ownhome',tier,level:0,w,h,palette,label:'Zuhause · '+label,spawn:point(mid,h-2),exit:point(mid,h-1),entities:[]};
 const add=(type,x,y,w=1,h=1,action=null)=>room.entities.push({type,x,y,w,h,block:type!=='exit',...(action?{action}:{})});
 add('bed',1,1,tier>=3?2:1,2,'rest');
 add('shelf',w-2,1);
 add('desk',w-2,h-2,1,1,'managehome');
 add('table',1,h-2,tier>=2?2:1,1);
 if(tier>=2){if(tier<4)add('stove',w-2,3);add('plant',1,3);}
 if(tier>=3){add('sofa',mid-1,1,3,1);add('cabinet',w-3,1);add('plant',w-2,h-3);}
 if(tier>=4){add('aquarium',1,4,2,1);add('fireplace',w-3,3,2,1);add('banner',mid+2,1);}
 add('exit',mid,h-1,1,1,'exit');
 return room;
}
function covers(e,x,y){return x>=e.x&&x<e.x+e.w&&y>=e.y&&y<e.y+e.h;}
function walk(room,x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<1||x>=room.w-1||y<1||y>=room.h)return false;
 if(y===room.h-1)return x===room.exit.x;
 return !room.entities.some(e=>e.block&&covers(e,x,y));
}
function path(room,from,to){
 if(!walk(room,to.x,to.y)||!walk(room,from.x,from.y))return null;
 const id=p=>p.x+','+p.y,q=[from],seen=new Map([[id(from),null]]);
 for(let i=0;i<q.length;i++){
  const p=q[i];
  if(p.x===to.x&&p.y===to.y){const out=[];let a=p;while(seen.get(id(a))){out.unshift(a);a=seen.get(id(a));}return out;}
  for(const [dx,dy] of DIRS){const n=point(p.x+dx,p.y+dy),k=id(n);if(walk(room,n.x,n.y)&&!seen.has(k)){seen.set(k,p);q.push(n);}}
 }
 return null;
}
function pathTo(room,from,e){
 const targets=[];
 if(e.block){for(let x=e.x;x<e.x+e.w;x++){targets.push(point(x,e.y-1),point(x,e.y+e.h));}for(let y=e.y;y<e.y+e.h;y++){targets.push(point(e.x-1,y),point(e.x+e.w,y));}}else targets.push(point(e.x,e.y));
 const paths=targets.map(p=>path(room,from,p)).filter(p=>p!==null).sort((a,b)=>a.length-b.length);
 return paths.length?paths[0]:null;
}
function hit(room,x,y,claimed=[]){
 return room.entities.find(e=>e.action&&covers(e,x,y)&&(!(e.action==='loot')||!claimed.includes(e.id)||e.type==='chest'))||null;
}
function draw(ctx,room,opts={}){
 const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const w=room.w*TILE,h=room.h*TILE,stone=room.palette==='stone',wood=room.palette==='walnut'?['#79543e','#896149','#9d7355']:room.palette==='honey'?['#bd9665','#cdaa76','#d6b883']:['#a77b51','#b88e61','#c59b6c'];
 const floor=stone?['#67626a','#77717a','#827c85']:wood;
 const art=root.MWInteriorArt,hdShell=art?.shell(ctx,room);
 if(!hdShell){
 R(0,0,w,h,'#332c34');R(2,2,w-4,h-4,'#533d36');R(TILE,TILE,w-2*TILE,h-TILE,floor[1]);
 for(let y=1;y<room.h-1;y++)for(let x=1;x<room.w-1;x++){if(root.MWTerrainArt?.drawNamed(ctx,root.MWTerrainArt.roomMaterial(room.palette),x,y,x*TILE,y*TILE,TILE))continue;const c=floor[(x*17+y*7+(x*y)%5)%floor.length];R(x*TILE,y*TILE,TILE,TILE,c);if(stone){R(x*TILE,y*TILE,TILE,1,'#595760');R(x*TILE+(y%2?7:0),y*TILE,1,TILE,'#595760');}else{R(x*TILE,y*TILE,TILE,1,'#795941');if((x+y)%3===0)R(x*TILE+3,y*TILE+5,9,1,'#a47c56');}}
 const wall=stone?'#77717e':room.kind==='heal'?'#dce4da':['shop','collector','fruitshop'].includes(room.kind)?'#d9b786':'#cfae88';
 R(3,3,w-6,13,'#5a443b');R(5,3,w-10,9,wall);R(4,12,w-8,3,'#765848');
 for(let y=16;y<h;y+=16){R(3,y,10,16,wall);R(13,y,3,16,'#6d5044');R(w-13,y,10,16,wall);R(w-16,y,3,16,'#6d5044');}
 }
 // Two windows, curtains, baseboard, a patterned rug and a clearly lit exit.
 if(!art?.windows(ctx,room)&&!stone){for(const x of [25,w-39]){R(x,3,14,9,'#503a33');R(x+2,4,10,6,'#93c4d2');R(x+6,4,1,6,'#e6d9aa');R(x,3,2,9,'#8e5853');R(x+12,3,2,9,'#8e5853');}}
 const rugX=(Math.floor(room.w/2)-1)*16,rugY=room.kind==='arena'?39:48,rugH=room.kind==='arena'?32:24;
 if(!art?.carpet(ctx,room,rugX,rugY,48,rugH)){
 R(rugX,rugY,48,rugH,'#5b3e50');R(rugX+2,rugY+2,44,rugH-4,stone?'#75658b':room.kind==='heal'?'#729e8f':room.kind==='ownhome'&&room.tier>=3?'#367a73':'#a65751');R(rugX+4,rugY+4,40,rugH-8,stone?'#9782ad':room.kind==='heal'?'#9bc7b5':room.kind==='ownhome'&&room.tier>=3?'#6da89c':'#c37c5f');
 for(let i=8;i<43;i+=8){R(rugX+i,rugY+5,2,2,'#e8c38b');R(rugX+i,rugY+rugH-7,2,2,'#e8c38b');}
 }
 if(!hdShell){const ex=room.exit.x*16;R(16,h-16,w-32,16,'#4e3634');R(ex-2,h-16,20,16,'#2c252b');R(ex,h-16,16,16,'#e9c78e');R(ex+2,h-14,12,10,'#b38857');R(ex+5,h-5,6,2,'#f8e6ab');}
 const drawn=[];
 for(const e of room.entities){
  if(e.type==='exit')continue;
  const x=e.x*16,y=e.y*16,ew=e.w*16,eh=e.h*16,claimed=opts.claimed?.includes(e.id);
  if(e.action==='loot'&&claimed&&e.type!=='chest')continue;
  if(e.type==='npc'||e.type==='monster'){drawn.push({y:y+13,draw:()=>opts.drawActor?.(e,x+8,y+13)});continue;}
  drawn.push({y:y+eh-2,draw:()=>{
   if(e.type==='fruit-counter'){
    if(!fruitAtlas&&typeof root.Image==='function'){
     fruitAtlas=new root.Image();fruitAtlas.src='assets/fruits.webp?v=1';root.MWRetryImg?.(fruitAtlas);
    }
    R(x,y,ew,16,'#563221');R(x+1,y+1,ew-2,13,'#b56332');
    R(x+1,y+1,ew-2,8,'#643629');R(x+1,y+11,ew-2,2,'#ffca73');
    for(let k=0;k<e.w;k++){
     const px=x+k*16;
     if(fruitAtlas?.complete&&fruitAtlas.naturalWidth===576)ctx.drawImage(fruitAtlas,k*96,(e.row+k)*96,96,96,px,y-5,16,16);
     else R(px+5,y+2,6,6,['#f45338','#85c834','#ffb830'][k]);
    }
    return;
   }
   if(e.type==='displaycase'){
    if(!root.MWCollectorArt?.fixture(ctx,'case',x+1,y+1,ew-2,eh-2)){R(x+1,y+1,ew-2,eh-1,'#62472f');R(x+3,y+3,ew-6,eh-10,'#295755');R(x+4,y+4,ew-8,eh-13,'#416f6c');R(x+4,y+eh-9,ew-8,3,'#c89e55');R(x+ew/2,y+3,1,eh-12,'#afccbe');}
    opts.drawExhibit?.(e,x,y,ew,eh);R(x+4,y+4,1,eh-14,'#dcfff44d');R(x+4,y+4,ew-9,1,'#dcfff44d');return;
   }
   const collectorFixture={'collector-counter':'counter','collector-cabinet':'cabinet','collector-banner':'banner'}[e.type];
   if(collectorFixture&&root.MWCollectorArt?.fixture(ctx,collectorFixture,x+1,y+(e.type==='collector-counter'?-5:1),ew-2,eh-2+(e.type==='collector-counter'?6:0)))return;
   if(!art?.entity(ctx,e,claimed))switch(e.type){
    case 'bed':case 'clinicbed':R(x+1,y+1,ew-2,eh-1,'#553c32');R(x+3,y+3,ew-6,eh-5,'#e6d9bd');R(x+4,y+4,ew-8,8,'#faf1de');R(x+3,y+13,ew-6,eh-16,e.type==='clinicbed'?'#76a99b':'#8c5160');R(x+3,y+eh-6,ew-6,2,'#edc589');break;
    case 'collector-cabinet':case 'shelf':case 'cabinet':R(x+1,y+1,ew-2,14,'#5d4031');R(x+3,y+2,ew-6,10,'#956a45');for(let i=4;i<ew-4;i+=5){R(x+i,y+4,3,5,pick(['#e4b46a','#63918b','#ac675a'],((i+e.x)%3)/3));R(x+i,y+4,1,3,'#efe0b3');}R(x+2,y+10,ew-4,2,'#d3a76f');break;
    case 'collector-counter':case 'table':R(x+2,y+3,ew-4,11,'#5a3b2c');R(x+1,y+1,ew-2,10,'#b68050');R(x+3,y+2,ew-6,1,'#e5b97d');R(x+ew/2-3,y+3,7,5,'#e8dbc4');R(x+ew/2-1,y+4,3,3,'#c87c52');break;
    case 'desk':R(x+1,y+2,14,13,'#52382c');R(x+2,y+2,12,9,'#b48455');R(x+3,y+3,10,1,'#e5bf84');R(x+4,y+4,8,6,'#e7d8b6');R(x+8,y+5,1,4,'#a89170');R(x+5,y+6,2,1,'#a89170');R(x+10,y+6,1,1,'#a89170');R(x+3,y+12,3,3,'#765139');R(x+10,y+12,3,3,'#765139');break;
    case 'sofa':R(x+1,y+2,ew-2,13,'#423238');R(x+2,y+2,ew-4,9,'#437e70');R(x+4,y+4,ew-8,6,'#75a995');R(x+2,y+9,ew-4,5,'#36655d');for(let i=8;i<ew-4;i+=16){R(x+i,y+4,1,8,'#315a52');R(x+i-5,y+5,5,4,'#d7b681');}R(x+1,y+6,4,7,'#599081');R(x+ew-5,y+6,4,7,'#599081');break;
    case 'aquarium':R(x+1,y+1,ew-2,14,'#483b3b');R(x+3,y+2,ew-6,9,'#325965');R(x+4,y+3,ew-8,7,'#65b4bb');R(x+5,y+9,ew-10,1,'#d6b67d');R(x+6,y+5,7,3,'#f1bb71');R(x+12,y+4,2,5,'#d58b54');R(x+ew-12,y+6,4,3,'#e0848e');R(x+ew-8,y+4,1,1,'#f1f3db');R(x+4,y+12,ew-8,2,'#9b7955');break;
    case 'fireplace':R(x+1,y+1,ew-2,14,'#59464a');R(x+2,y+2,ew-4,3,'#a99891');R(x+3,y+6,ew-6,8,'#2c2529');R(x+7,y+11,ew-14,2,'#865039');R(x+ew/2-4,y+8+Math.sin((opts.time||0)*.009),9,5,'#f28a36');R(x+ew/2-2,y+9,5,4,'#ffd77c');R(x+2,y+14,ew-4,1,'#c2a58c');break;
    case 'stove':R(x+1,y+1,14,14,'#514e51');R(x+3,y+3,10,5,'#767377');R(x+3,y+10,10,4,'#332b29');R(x+6,y+10,4,3,'#e4a44b');break;
    case 'plant':R(x+5,y+9,7,6,'#a96b4a');R(x+7,y+3,3,8,'#477d51');R(x+3,y+3,5,4,'#75a663');R(x+9,y+1,5,5,'#8ebc72');break;
    case 'crate':R(x+1,y+3,14,12,'#694631');R(x+3,y+4,10,9,'#aa7b50');R(x+4,y+5,2,7,'#d1a26d');R(x+10,y+5,2,7,'#785338');break;
    case 'barrel':R(x+3,y+2,10,13,'#513830');R(x+4,y+3,8,11,'#96683d');R(x+3,y+6,10,2,'#b8a47f');R(x+3,y+10,10,2,'#b8a47f');break;
    case 'collector-banner':case 'banner':R(x+5,y+1,6,14,'#675047');R(x+2,y+1,12,11,'#ab6852');R(x+6,y+4,4,4,'#e3bf72');break;
    case 'pillar':R(x+3,y+1,10,14,'#554652');R(x+5,y+2,6,11,'#b8a3a0');R(x+2,y+1,12,3,'#d5c1b1');break;
    case 'stairs':R(x+1,y+1,14,14,'#211d26');for(let i=0;i<4;i++)R(x+3,y+3+i*3,10,2,'#827081');R(x+7,y+1,2,2,'#ecd18d');break;
    case 'chest':R(x+1,y+5,14,10,'#583b29');R(x+2,y+4,12,5,claimed?'#6c5846':'#b77a3c');R(x+2,y+10,12,4,'#9b6036');R(x+6,y+8,4,4,claimed?'#6e5e54':'#f3c771');break;
    case 'coin':R(x+4,y+6,8,8,'#986125');R(x+5,y+5,7,7,'#f4c55e');R(x+6,y+6,2,4,'#fff0ad');break;
    case 'item':R(x+5,y+4,6,3,'#c9b291');R(x+4,y+7,8,7,'#3c5a67');R(x+5,y+8,6,5,'#75ced0');R(x+5,y+8,2,3,'#d3f0e2');break;
    case 'rare':R(x+7,y+3,3,3,'#e5d7ff');R(x+4,y+6,9,5,'#9b76d1');R(x+6,y+11,5,3,'#664990');R(x+6,y+6,3,3,'#f5e1ff');break;
   }
   if(e.type==='table'&&e.action==='cards'){
    R(x+2,y+2,ew-4,9,'#18483c');
    for(let j=0;j<3;j++){R(x+7+j*7,y+3,5,7,'#ffe7ac');R(x+8+j*7,y+4,3,5,['#498771','#5286aa','#af564c'][j]);}
   }
   if(room.kind==='ownhome'&&(e.action==='rest'||e.action==='managehome')){R(x+ew-5,y+2,3,3,'#433c35');R(x+ew-4,y+3,1,1,'#ffe7a0');}
   if(e.action==='loot'&&!claimed&&Math.sin((opts.time||0)*.007+e.x)>0){R(x+12,y+2,2,2,'#fff3b1');}
  }});
 }
 if(opts.player)drawn.push({y:opts.player.py,draw:opts.drawPlayer});
 drawn.sort((a,b)=>a.y-b.y).forEach(o=>o.draw?.());
}
const api={roomFor,ownHome,hasCellar,key,walk,path,pathTo,hit,draw,covers};
root.MWInteriors=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
