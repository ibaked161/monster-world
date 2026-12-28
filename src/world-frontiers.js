/* Rifts, bounty hunters and settlement funding share one bounded, versioned
   extension to the existing save. No new creature IDs or world coordinates
   are substituted when migrating a save. */
(function(root){
'use strict';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const int=(v,max=1000000)=>Number.isSafeInteger(v)?clamp(v,0,max):0;
const coord=v=>Number.isSafeInteger(v)&&Math.abs(v)<16000000;
const stamp=v=>Number.isFinite(v)&&v>=0?Math.min(v,Date.now()+86400000):0;
const VILLAGE_KEY=/^s-?\d{1,7},-?\d{1,7}$/;
const REALMS={
 aether:{name:'Ätherinseln',law:'Geringe Schwerkraft: Du bewegst dich 60 % schneller. Schwebewege verbinden die Inseln.',speed:1.6,colors:['#102c42','#284e67','#416f89','#a3e6ee'],prop:1,types:['Luft','Elektro'],species:['nimbusgeist','mondkauz','segelmaki','glanzlibelle','polarwyrm','reaktorkaefer'],reward:180},
 echo:{name:'Spiegelbruch',law:'Kristallbarrieren lösen sich erst, wenn du den Wächter auf deiner Seite besiegst oder fängst.',speed:1,colors:['#231936','#42345e','#655083','#d3a6ff'],prop:2,types:['Stein','Natur'],species:['obsidianeule','nebelpilz','dornfossil','marmormaul','rubinbollwerk','birkengeist'],reward:220},
 chrono:{name:'Zeitgarten',law:'Die Zeit fließt langsam: 25 % langsameres Gehen. Zwei Zeitkristalle stellen je einmal die KP deines Teams wieder her.',speed:.75,colors:['#20352d','#3e6050','#688467','#f1cd77'],prop:3,types:['Natur','Feuer'],species:['orchidechse','birkengeist','sonnenskink','farnwiesel','glutgeier','fackelfant'],reward:200}
};
const KINDS=Object.keys(REALMS);
const VILLAGE_STAGES=[
 {name:'Dorf',gold:0,materials:{}},
 {name:'Aufblühendes Dorf',gold:250,materials:{wood:4,ore:3},desc:'Zwei neue Wohnhäuser und zusätzliche Einwohner.'},
 {name:'Stadt',gold:900,materials:{wood:8,ore:6,shell:4},desc:'Eigene Arena und Weedmon-Ankauf; Stadtsortiment im Heilhaus.'}
];
const fresh=()=>({version:1,villages:{},portal:null,riftSerial:0,rifts:0,riftNext:0,hunterSerial:0,hunterNext:0,huntersWon:0,huntersLost:0,huntersEscaped:0});
function normalize(raw){
 const s=fresh();if(!raw||raw.version!==1)return s;
 for(const [k,v] of Object.entries(raw.villages&&typeof raw.villages==='object'?raw.villages:{}).slice(-1000))if(VILLAGE_KEY.test(k)&&[1,2].includes(v))s.villages[k]=v;
 for(const k of ['riftSerial','rifts','hunterSerial','huntersWon','huntersLost','huntersEscaped'])s[k]=int(raw[k]);
 for(const k of ['riftNext','hunterNext'])s[k]=stamp(raw[k]);
 const p=raw.portal;
 if(p&&KINDS.includes(p.kind)&&coord(p.x)&&coord(p.y)&&Number.isSafeInteger(p.serial)&&p.serial>0&&Number.isInteger(p.level)&&p.level>=1&&p.level<=250&&Array.isArray(p.species)&&p.species.length===2&&p.species.every(id=>typeof id==='string'&&/^[a-z0-9]+$/.test(id)&&id.length<=40)){
  const slots=v=>[...new Set(Array.isArray(v)?v.filter(x=>x===0||x===1):[])];
  s.portal={kind:p.kind,x:p.x,y:p.y,serial:p.serial,level:p.level,species:p.species.slice(),expires:stamp(p.expires),inside:p.inside===true,cleared:slots(p.cleared),healed:slots(p.healed),claimed:p.claimed===true&&slots(p.cleared).length===2};
  s.riftSerial=Math.max(s.riftSerial,s.portal.serial);
 }
 return s;
}
function state(s){return s.frontiers||(s.frontiers=fresh());}
const stage=(s,key)=>state(s).villages[key]||0;
function villageInfo(s,town){
 if(!town||!VILLAGE_KEY.test(town.key)||town.town&&!town.grown)return null;
 const level=stage(s,town.key),next=VILLAGE_STAGES[level+1]||null;
 return {level,current:VILLAGE_STAGES[level],next,can:!!next&&s.gold>=next.gold&&Object.entries(next.materials).every(([k,n])=>(s.adventure?.materials?.[k]||0)>=n)};
}
function contribute(s,town){
 const info=villageInfo(s,town),f=state(s);if(!info?.can||(!f.villages[town.key]&&Object.keys(f.villages).length>=1000))return null;
 const c=info.next;s.gold-=c.gold;
 for(const [k,n] of Object.entries(c.materials))s.adventure.materials[k]-=n;
 f.villages[town.key]=info.level+1;return f.villages[town.key];
}
const villageCount=s=>Object.values(state(s).villages).filter(v=>v===2).length;
function fame(s){
 const f=state(s),score=Math.min(10000,(s.wins||0)+8*(s.badges?.length||0)+3*(s.stats?.trainers||0)+4*(s.stats?.bounties||0)+10*f.rifts+6*f.huntersWon+5*Object.values(f.villages).reduce((a,b)=>a+b,0));
 const top=Math.max(0,...(s.team||[]).map(m=>m.level||0));
 const rank=top>=12&&score>=20?(score>=160&&top>=35?3:score>=65&&top>=22?2:1):0;
 return {score,top,rank,label:['Unbekannt','Aufstrebend','Berüchtigt stark','Legende'][rank],chance:[0,.20,.30,.40][rank]};
}
function hunterDue(s,now,rng=Math.random){const f=state(s),r=fame(s);return r.rank>0&&now>=f.hunterNext&&rng()<r.chance;}
function newHunter(s,now,M,rng=Math.random){
 const f=state(s),r=fame(s);if(!r.rank||now<f.hunterNext)return null;
 const alive=s.team.filter(m=>m.hp>0);if(!alive.length)return null;
 const serial=++f.hunterSerial;f.hunterNext=now+(20-3*r.rank)*60000; // Pause bis zum nächsten Spurenleser: 17/14/11 Minuten
 // Scale against the current party, not the strongest creature in the box.
 const top=Math.max(...alive.map(m=>m.level)),size=Math.min(alive.length+1,rng()<0.5?2:3); // Spurenleser kommen mit 2 oder 3 Mons
 const names=['Jägerin Vexa','Spurenleser Rauk','Jäger Kestrel','Jägerin Nyra','Kopfgeldjäger Silex','Spurenleserin Asha'];
 const pool=['glutdrak','hainfenn','blubbon','kieselkatz','sturmfalke','raureiffuchs','voltmaus','mondflatter','mooskrabb','obsidianeule','hagelhirsch','fackelfant'];
 const team=Array.from({length:size},(_,i)=>{const level=clamp(top+r.rank-2+i,2,M.MAX_LEVEL);return {species:evolve(M,pool[(serial*3+i*5+Math.floor(rng()*pool.length))%pool.length],level),level};});
 return {kind:'hunter',key:'hunter'+serial,serial,leader:names[(serial-1)%names.length],title:'Kopfgeldjäger',team,level:top,reward:Math.min(2500,100+top*6*r.rank),intro:'Dein Ruf eilt dir voraus. Die Jägergilde hat eine Prämie auf einen Sieg gegen dich ausgesetzt! Stellst du dich mir?',pal:{shirt:'#653c49',trim:'#f9a35f',hair:'#33243c',skin:'#e3bc95',pants:'#252b40',hat:'#4b283f'}};
}
function hunterResult(s,outcome,now=Date.now()){
 const f=state(s);if(outcome==='win')f.huntersWon++;else if(outcome==='loss')f.huntersLost++;else f.huntersEscaped++;
 f.hunterNext=Math.max(f.hunterNext,now+600000); // nach Kampf oder Flucht mindestens 10 Minuten Ruhe
}
function evolve(M,id,level){
 if(!M.SPECIES[id])return M.STARTERS[0]||'leafenn';
 let sp=id;for(let i=0;i<6&&M.SPECIES[sp].evolve&&level>=M.SPECIES[sp].evolve.level;i++)sp=M.SPECIES[sp].evolve.into;return sp;
}
function makePortal(s,x,y,kind,now,M,level,rng=Math.random){
 const f=state(s);if(f.portal||!coord(x)||!coord(y)||!REALMS[kind])return null;
 level=clamp(Math.round(level),5,M.MAX_LEVEL);
 const pool=REALMS[kind].species.filter(id=>M.SPECIES[id]&&(M.SPECIES[id].minLevel||1)<=level),choices=pool.length?pool:REALMS[kind].species.filter(id=>M.SPECIES[id]);
 const i=Math.floor(rng()*choices.length),j=(i+1+Math.floor(rng()*Math.max(1,choices.length-1)))%choices.length;
 f.portal={kind,x,y,serial:++f.riftSerial,level,species:[evolve(M,choices[i],level),evolve(M,choices[j],Math.min(level+2,M.MAX_LEVEL))],expires:now+8*60000,inside:false,cleared:[],healed:[],claimed:false};return f.portal;
}
function validPortal(p,M){return !!p&&REALMS[p.kind]&&p.species.length===2&&p.species.every(id=>M.SPECIES[id]&&!M.SPECIES[id].boss);}
function expirePortal(s,now){
 const f=state(s);if(!f.portal||f.portal.inside||now<=f.portal.expires)return false;
 f.portal=null;f.riftNext=Math.max(f.riftNext,now+90000);return true;
}
function enter(s,now){const p=state(s).portal;if(!p||p.claimed||(!p.inside&&now>p.expires))return false;p.inside=true;return true;}
function leave(s,now){const f=state(s),p=f.portal;if(!p)return;if(p.claimed||now>p.expires){f.portal=null;f.riftNext=now+120000;}else p.inside=false;}
function guardResult(s,serial,slot,outcome){
 const p=state(s).portal;if(!p||!p.inside||p.serial!==serial||![0,1].includes(slot)||!['win','capture'].includes(outcome)||p.cleared.includes(slot))return false;
 p.cleared.push(slot);return true;
}
function healCrystal(s,serial,slot,M){
 const p=state(s).portal;if(!p?.inside||p.serial!==serial||p.kind!=='chrono'||![0,1].includes(slot)||p.healed.includes(slot))return false;
 if(!s.team.some(m=>m.hp>0&&m.hp<M.maxHP(m.species,m.level)))return false;
 for(const m of s.team)if(m.hp>0)m.hp=Math.min(M.maxHP(m.species,m.level),m.hp+Math.ceil(M.maxHP(m.species,m.level)*.50));
 p.healed.push(slot);return true;
}
function claim(s,serial,M){
 const f=state(s),p=f.portal;if(!p?.inside||p.serial!==serial||p.cleared.length!==2||p.claimed)return null;
 p.claimed=true;f.rifts++;
 const gold=Math.min(2500,REALMS[p.kind].reward+p.level*5);s.gold+=gold;
 s.items.superstone=Math.min(M.ITEM_MAX,(s.items.superstone||0)+2);
 s.items.sternsplitter=Math.min(M.ITEM_MAX,(s.items.sternsplitter||0)+2);
 return {gold};
}
// Bounded real navigable rooms, using the game's normal grid/path system.
// Echo gates are the only way through a wall until its corresponding guardian
// is cleared; portals, all required guardians and the exit remain reachable.
function room(p){
 const w=15,h=13,mid=7,entities=[],spawn={x:mid,y:h-2},exit={x:mid,y:h-1};
 const add=(type,x,y,extra={})=>entities.push({type,x,y,w:1,h:1,block:true,...extra});
 const wall=(x,y)=>add('rift-rock',x,y);
 const guard=(i,x,y)=>{if(!p.cleared.includes(i))add('monster',x,y,{action:'riftguard',slot:i,species:p.species[i],id:'rift'+p.serial+'g'+i});};
 add('rift-exit',exit.x,exit.y,{block:false,action:'exit'});
 if(p.kind==='aether'){
  for(const [x,y] of [[2,4],[3,4],[4,4],[10,4],[11,4],[12,4],[5,7],[9,7],[2,9],[12,9],[3,2],[11,2]])wall(x,y);
  guard(0,3,6);guard(1,11,6);
 }else if(p.kind==='echo'){
  for(let x=1;x<w-1;x++){if(x!==4&&x!==10)wall(x,4);else if(!p.cleared.includes(x===4?0:1))add('rift-gate',x,4);}
  for(const [x,y] of [[2,8],[6,8],[8,8],[12,8],[7,6],[3,2],[11,2]])wall(x,y);
  guard(0,4,6);guard(1,10,6);
 }else{
  for(const [x,y] of [[2,3],[3,3],[11,3],[12,3],[7,5],[5,6],[9,6],[4,9],[10,9]])wall(x,y);
  guard(0,3,5);guard(1,11,5);
  for(const [slot,x,y] of [[0,3,10],[1,11,10]])if(!p.healed.includes(slot))add('rift-heal',x,y,{action:'riftheal',slot});
 }
 add('rift-core',7,2,{action:'riftcore'});
 return {key:'rift'+p.serial,kind:'dimension',realm:p.kind,level:0,w,h,spawn,exit,palette:'stone',label:REALMS[p.kind].name,entities};
}
let props=null;
function prop(ctx,slot,x,y,size,hd=true){
 if(!hd)return false;
 if(!props&&typeof Image!=='undefined'){props=new Image();props.src='assets/frontiers/props-v1.webp';root.MWRetryImg?.(props);}
 if(!props?.complete||props.naturalWidth!==576)return false;
 ctx.drawImage(props,slot%3*192,Math.floor(slot/3)*192,192,192,x-size/2,y-size,size,size);return true;
}
root.MWFrontiers={REALMS,KINDS,VILLAGE_STAGES,fresh,normalize,state,stage,villageInfo,contribute,villageCount,fame,hunterDue,newHunter,hunterResult,makePortal,validPortal,expirePortal,enter,leave,guardResult,healCrystal,claim,room,prop};
if(typeof module!=='undefined')module.exports=root.MWFrontiers;
})(typeof globalThis!=='undefined'?globalThis:window);
