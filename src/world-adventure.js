/* Deterministic optional overworld adventures. No changes to existing settlements. */
(function(root){
'use strict';
const W=root.MW,M=root.MWMonsters,H=W.hash,T=W.T;
const MATERIALS={herb:'🌿 Kräuter',wood:'🪵 Holz',ore:'⛏ Erz',shell:'🐚 Muscheln'};
const RECIPES={potion:{label:'Heiltrank',cost:{herb:2,shell:1}},stone:{label:'Fangstein',cost:{ore:2}},superstone:{label:'Superstein',cost:{ore:3,shell:2}},bait:{label:'Köder',cost:{herb:2,shell:1}}};
const COSTS={bridge:{wood:4,ore:2},light:{wood:3,ore:3,shell:2}};
const LABEL={bridge:'Kaputte Brücke',light:'Leuchtturm',lab:'Verlassenes Labor',ghost:'Geisterdorf',duel:'Revierkampf'};
const fresh=()=>({materials:{herb:0,wood:0,ore:0,shell:0},bait:0,picked:{},done:{},bridges:{},lab:{},help:{}});
const n=(x,max=999)=>Number.isInteger(x)?Math.max(0,Math.min(max,x)):0;
function normalize(raw){
 const s=fresh();if(!raw||typeof raw!=='object')return s;
 for(const k of Object.keys(s.materials))s.materials[k]=n(raw.materials?.[k]);
 s.bait=n(raw.bait,99);
 const entries=(o)=>Object.entries(o&&typeof o==='object'?o:{}).filter(([k])=>/^[a-z]+:-?\d{1,8},-?\d{1,8}(?::[a-z0-9]+)?$/.test(k)).slice(-5000);
 for(const [k,v] of entries(raw.picked))if(Number.isFinite(v)&&v>=0)s.picked[k]=Math.min(v,Date.now());
 for(const [k,v] of entries(raw.done))if(v===true)s.done[k]=true;
 for(const [k,v] of entries(raw.lab))s.lab[k]=n(v,3);
 for(const [k,v] of entries(raw.help))if(v===1||v===2)s.help[k]=v;
 for(const [k,v] of entries(raw.bridges))if(k.startsWith('bridge:')&&Array.isArray(v)&&v.length>=1&&v.length<=10&&v.every(p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&!W.isCave(p.x,p.y)&&W.baseCell(p.x,p.y).t===T.WATER)){
  const a=v[0],b=v[v.length-1],dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y);
  if((dx===0||dy===0)&&v.every((p,i)=>p.x===a.x+i*dx&&p.y===a.y+i*dy))s.bridges[k]=v;
 }
 return s;
}
const state=()=>root.MonsterUI.getState().adventure;
const key=(kind,x,y,suffix='')=>kind+':'+x+','+y+(suffix?':'+suffix:'');
const day=now=>Math.floor(now/1440000);
const moon=now=>((day(now)%5)+5)%5===0;
const night=now=>{const h=(now/60000)%24;return h>=20||h<5;};
const fullMoon=now=>moon(now)&&night(now);
const raw=(x,y)=>W.baseCell(x,y);
const valid=(x,y)=>!W.isCave(x,y)&&!raw(x,y).blocked&&!raw(x,y).object&&[T.GRASS,T.SAND].includes(raw(x,y).t)&&!raw(x,y).settlement;
const nearWater=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>raw(x+dx,y+dy).t===T.WATER);
const cache=new Map(),STEP=16;
function block(bx,by){
 const k=bx+','+by;if(cache.has(k))return cache.get(k);
 const out=[],used=new Set();
 const pick=(slot,test)=>{for(let i=0;i<36;i++){const x=bx*STEP+2+Math.floor(H(bx,by,300+slot*80+i*2)*12),y=by*STEP+2+Math.floor(H(bx,by,301+slot*80+i*2)*12);if(!used.has(x+','+y)&&valid(x,y)&&test(x,y)){used.add(x+','+y);return {x,y};}}return null;};
 for(let i=0;i<3;i++){const p=pick(i,()=>true);if(p){const {x,y}=p,kind=nearWater(x,y)?'shell':H(x,y,920)<.35?'ore':H(x,y,921)<.55?'herb':'wood';out.push({...p,kind:'material',material:kind,id:key('mat',x,y,kind)});}}
 // Shore finds provide shells even when inland random sites are far away.
 const shore=pick(3,nearWater);
 if(shore){out.push({...shore,kind:'material',material:'shell',id:key('mat',shore.x,shore.y,'shell')});}
 const roll=H(bx,by,933);
 const kind=roll<.20?'lab':roll<.42?'duel':roll<.53?'ghost':roll<.68?'light':null;
 if(kind){const p=pick(4,kind==='light'?nearWater:()=>true);if(p)out.push({...p,kind,id:key(kind,p.x,p.y)});}
 // Real optional river crossings: find straight spans, with walkable tiles at both ends.
 if(H(bx,by,934)<.75){
  outer:for(let y=by*STEP+1;y<by*STEP+15;y++)for(let x=bx*STEP+1;x<bx*STEP+15;x++){
   if(!valid(x,y)||used.has(x+','+y))continue;
   for(const [dx,dy] of [[1,0],[0,1]]){
    const tiles=[];let i=1;
    while(i<=10&&raw(x+dx*i,y+dy*i).t===T.WATER&&!raw(x+dx*i,y+dy*i).object){tiles.push({x:x+dx*i,y:y+dy*i});i++;}
    if(tiles.length&&valid(x+dx*i,y+dy*i)){out.push({x,y,kind:'bridge',id:key('bridge',x,y),tiles});break outer;}
   }
  }
 }
 if(cache.size>512)cache.clear();cache.set(k,out);return out;
}
function sitesIn(x0,y0,x1,y1,s,now=Date.now()){
 if(x1-x0>256||y1-y0>256||W.isCave(x0,y0))return [];
 const out=[];
 for(let by=Math.floor(y0/STEP);by<=Math.floor(y1/STEP);by++)for(let bx=Math.floor(x0/STEP);bx<=Math.floor(x1/STEP);bx++)for(const p of block(bx,by)){
  if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;
  if(p.kind==='material'&&now-(s.picked[p.id]||0)<180000)continue;
  if(p.kind==='ghost'&&!fullMoon(now))continue;
  if(p.kind==='duel'&&s.done[p.id])continue;
  out.push(p);
 }
 return out;
}
const canPay=(s,c)=>Object.entries(c).every(([k,v])=>s.materials[k]>=v);
function pay(s,c){if(!canPay(s,c))return false;for(const [k,v] of Object.entries(c))s.materials[k]-=v;return true;}
function collect(s,p,now=Date.now()){if(p.kind!=='material'||now-(s.picked[p.id]||0)<180000||s.materials[p.material]>=999)return false;s.picked[p.id]=now;s.materials[p.material]++;return true;}
function craft(S,id){const s=S.adventure,r=RECIPES[id];if(!r)return false;const count=id==='stone'?S.stones:id==='bait'?s.bait:(S.items[id]||0);if(count>=(id==='bait'?99:420)||!pay(s,r.cost))return false;if(id==='stone')S.stones++;else if(id==='bait')s.bait++;else S.items[id]=count+1;return true;}
function repair(S,p){const s=S.adventure,c=COSTS[p.kind];if(!c||s.done[p.id]||!pay(s,c))return false;s.done[p.id]=true;if(p.kind==='bridge'){s.bridges[p.id]=p.tiles;syncBridges(s);}else S.gold=Math.min(999999,S.gold+75);return true;}
function syncBridges(s){W.setAdventureBridges(Object.values(s.bridges).flat());}
const encounterCache=new Map();
function encounter(p,role){
 const cacheKey=p.id+':'+role;if(encounterCache.has(cacheKey))return {...encounterCache.get(cacheKey)};
 const seed=H(p.x,p.y,role==='first'?951:role==='second'?952:953);
 let a=M.areaWild(W,p.x,p.y,seed,role==='boss'||role==='ghost');
 if(role==='ghost'){const pool=['irrlicht','nimbusgeist','nebelpilz','schattling','mondflatter'].filter(M.isSpecies);a={species:pool[Math.floor(seed*pool.length)],level:Math.max(6,a.level)};}
 if(role==='boss')a.level=Math.min(100,Math.max(12,a.level+8));
 const result={...a,x:p.x,y:p.y,key:p.id+':'+role,adventure:p.id,adventureRole:role,biome:role==='boss'?'Höhle':W.biome(p.x,p.y)};if(encounterCache.size>512)encounterCache.clear();encounterCache.set(cacheKey,result);return {...result};
}
function labLayout(p){
 const variants=[[[0,0],[1,0],[2,0],[2,1],[2,2],[3,2],[4,2],[4,3],[4,4]],[[0,0],[0,1],[0,2],[1,2],[2,2],[2,3],[2,4],[3,4],[4,4]],[[0,0],[1,0],[1,1],[1,2],[2,2],[3,2],[3,3],[3,4],[4,4]]];
 const v=variants[Math.floor(H(p.x,p.y,984)*variants.length)],flipX=H(p.x,p.y,985)<.5,flipY=H(p.x,p.y,986)<.5;
 return v.map(([x,y],i)=>({x:flipX?4-x:x,y:flipY?4-y:y,kind:i===0?'entry':i===2?'key':i===5?'trap':i===8?'boss':'floor'}));
}
function win(S,mon,outcome){if(!mon.adventure||!['win','capture'].includes(outcome))return false;const s=S.adventure;if(s.done[mon.adventure])return false;s.done[mon.adventure]=true;if(mon.adventureRole==='boss'){S.gold=Math.min(999999,S.gold+100);S.items.superstone=Math.min(420,S.items.superstone+2);}else if(mon.adventureRole==='duel'){S.gold=Math.min(999999,S.gold+25);}return true;}
root.MWAdventure={fresh,normalize,MATERIALS,RECIPES,COSTS,LABEL,labLayout,sitesIn,collect,craft,repair,canPay,syncBridges,encounter,win,moon,fullMoon,state};
})(globalThis);
