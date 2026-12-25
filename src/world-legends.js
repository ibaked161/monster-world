/* Beyond the Horizon: bounded save state and deterministic expedition rules. */
(function(root){
'use strict';
const DAY=1440000, HOUR=60000, KINDS=['island','cave','kingdom','legend'];
const LABEL={island:'Wandelinsel',cave:'Wandelhöhle',kingdom:'Reich von Auralis',legend:'Lebende Legende',ship:'Himmelswind'};
const LEGENDS=['mw631','mw632','mw633','mw634','mw635','mw636','mw637','mw638','mx2517','mx2523','mx2529','mx2535','mx2541','mx2547','mx2553'];
const POOLS={island:['segelmaki','sturmfalke','nimbusgeist','mondkauz'],cave:['kristallis','dornfossil','obsidianeule','marmormaul'],kingdom:['prismagreif','birkengeist','quarzgeweih','glowfarn']};
const integer=(v,max=1000000)=>Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
const coord=v=>Number.isSafeInteger(v)&&Math.abs(v)<16000000;
const str=v=>typeof v==='string'?v.slice(0,80):'';
const tick=(now=Date.now())=>Math.floor(now/DAY);
const hash=(n,m)=>{let x=Math.imul(n^0x9e3779b9,0x85ebca6b)^Math.imul(m+12345,0xc2b2ae35);return (x^(x>>>16))>>>0;};
function fresh(){return {version:1,sites:{},cleared:{},ship:0,kingdom:false,legendCount:0,clues:0,completed:0,nemeses:[],champion:false,defenses:0,championNext:0};}
function normalize(raw,M){
 const s=fresh();if(!raw||raw.version!==1)return s;
 s.ship=integer(raw.ship,3);s.kingdom=raw.kingdom===true;s.champion=raw.champion===true;
 for(const k of ['legendCount','clues','completed','defenses'])s[k]=integer(raw[k]);
 s.championNext=integer(raw.championNext,Date.now()+DAY);
 for(const kind of KINDS){
  const t=raw.sites?.[kind];if(t&&coord(t.x)&&coord(t.y)&&Number.isSafeInteger(t.epoch)&&t.epoch>=0&&t.epoch<=tick()+1&&M.SPECIES[t.species]&&Number.isInteger(t.level)&&t.level>=1&&t.level<=M.MAX_LEVEL){
   s.sites[kind]={kind,x:t.x,y:t.y,epoch:t.epoch,species:t.species,level:t.level};
   if(kind==='legend'&&!M.SPECIES[t.species].legendary)delete s.sites[kind];
  }
  if(Number.isSafeInteger(raw.cleared?.[kind])&&raw.cleared[kind]>=0&&raw.cleared[kind]<=tick()+1)s.cleared[kind]=raw.cleared[kind];
 }
 for(const r of Array.isArray(raw.nemeses)?raw.nemeses.slice(-20):[]){
  if(!r||!/^[-\w,:@]{1,60}$/.test(r.key)||!coord(r.x)||!coord(r.y)||s.nemeses.some(n=>n.key===r.key)||!Array.isArray(r.team)||!r.team.length||r.team.length>6)continue;
  const team=r.team.filter(m=>m&&M.SPECIES[m.species]&&Number.isInteger(m.level)&&m.level>=1&&m.level<=M.MAX_LEVEL).map(m=>({species:m.species,level:m.level}));if(team.length!==r.team.length)continue;
  s.nemeses.push({key:r.key,x:r.x,y:r.y,leader:str(r.leader),team,rank:Math.max(1,integer(r.rank,99)),next:integer(r.next,Date.now()+DAY),wins:integer(r.wins,99)});
 }
 return s;
}
const state=s=>s.legends||(s.legends=fresh());
const top=s=>Math.max(1,...s.team.map(m=>m.level));
const unlocked=(s,k)=>k==='cave'?s.wins>=1:k==='kingdom'?state(s).clues>=2:k==='island'?state(s).ship>0:k==='legend'?s.wins>=3:false;
function site(s,kind,spot,now,M){
 const f=state(s);if(!KINDS.includes(kind)||!unlocked(s,kind)||!coord(spot?.x)||!coord(spot?.y))return null;
 const epoch=tick(now),old=f.sites[kind];
 if(old&&(kind==='kingdom'||kind==='cave'||(old.epoch===epoch)))return old;
 const pool=(kind==='legend'?LEGENDS:POOLS[kind]).filter(id=>M.SPECIES[id]&&(kind!=='legend'||M.SPECIES[id].legendary));if(!pool.length)return null;
 if(kind==='island'&&old&&old.x===spot.x&&old.y===spot.y)return null;
 const species=pool[hash(epoch,spot.x+spot.y)%pool.length],level=Math.min(M.MAX_LEVEL,Math.max(M.SPECIES[species].minLevel||1,top(s)+(kind==='legend'?5:kind==='kingdom'?3:1)));
 return f.sites[kind]={kind,x:spot.x,y:spot.y,epoch,species,level};
}
function active(s,k,now=Date.now()){
 const f=state(s),p=f.sites[k];if(!p)return null;
 if((k==='island'||k==='legend')&&p.epoch!==tick(now))return null;
 return p;
}
const FUSION_COST=500;
function fusionCandidates(s,id){return [...s.team,...s.reserve].filter(m=>m.species===id&&m.level>=15&&!m.fav&&!m.shiny&&!m.moveSlots?.length&&!(s.home?.residents||[]).includes(m.id));}
function fuse(s,a,b,M){
 if(s.gold<FUSION_COST||s.badges.length<2||a===b)return null;
 const x=fusionCandidates(s,'hainfenn').find(m=>m.id===a),y=fusionCandidates(s,'glutdrak').find(m=>m.id===b);
 if(!x||!y||!M.SPECIES.gluthain)return null;
 const level=Math.floor((x.level+y.level)/2),friend=Math.floor((x.friend+y.friend)/2);
 const mon=M.creature('gluthain',level,s.nextId++);mon.friend=friend;
 const wasTeam=s.team.some(m=>m.id===a||m.id===b);
 s.team=s.team.filter(m=>m.id!==a&&m.id!==b);s.reserve=s.reserve.filter(m=>m.id!==a&&m.id!==b);
 (wasTeam?s.team:s.reserve).push(mon);s.gold-=FUSION_COST;M.own(s,'gluthain');M.fixActive(s);return mon;
}
function clue(s){const f=state(s);if(f.clues>=2)return false;f.clues++;return true;}
function clear(s,p,outcome,roomEpoch=p?.epoch){
 if(!p||!KINDS.includes(p.kind)||!['win','capture'].includes(outcome)||(state(s).cleared[p.kind]??-1)>=roomEpoch||p.kind==='kingdom'&&state(s).kingdom)return false;
 const f=state(s);f.cleared[p.kind]=roomEpoch;f.completed++;
 if(p.kind==='legend')f.legendCount++;if(p.kind==='kingdom')f.kingdom=true;
 s.gold=Math.min(999999,s.gold+({island:180,cave:120,kingdom:250,legend:400}[p.kind]||0));return true;
}
const SHIP_COST=[0,1200,850,1800];
function upgrade(s){
 const f=state(s),n=f.ship+1;if(n>3||s.badges.length<4||s.gold<SHIP_COST[n])return false;
 s.gold-=SHIP_COST[n];f.ship=n;return true;
}
function evolved(M,id,lv){for(let i=0;i<6;i++){const e=M.SPECIES[id]?.evolve;if(!e||lv<e.level||!M.SPECIES[e.into])break;id=e.into;}return id;}
function remember(s,tr,now=Date.now()){
 const x=tr.bx??tr.x,y=tr.by??tr.y;if(tr.kind!=='road'||!coord(x)||!coord(y)||!tr.team?.length)return false;
 const f=state(s);if(f.nemeses.some(n=>n.key===tr.key))return false;
 f.nemeses.push({key:tr.key,x,y,leader:str(tr.leader),team:tr.team.slice(0,6).map(m=>({species:m.species,level:m.level})),rank:1,next:now+5*HOUR,wins:0});if(f.nemeses.length>20)f.nemeses.shift();return true;
}
function rematch(s,tr,M,now=Date.now()){
 const n=state(s).nemeses.find(n=>n.key===tr.key);if(!n||now<n.next)return null;
 const lv=Math.min(M.MAX_LEVEL,Math.max(top(s),...n.team.map(m=>m.level))+n.rank),team=n.team.map((m,i)=>({species:evolved(M,m.species,Math.min(M.MAX_LEVEL,lv+i)),level:Math.min(M.MAX_LEVEL,lv+i)}));
 if(team.length<6&&n.rank>=2)team.push({species:evolved(M,'glutling',lv),level:lv});
 return {...tr,kind:'nemesis',team,leader:n.leader,reward:Math.min(3500,100+n.rank*60+lv*5),intro:'Ich habe seit unserer letzten Begegnung hart trainiert. Meine Weedmons sind stärker geworden! Bereit für Runde '+(n.rank+1)+'?',nemesisKey:n.key};
}
function rematchResult(s,tr,outcome,now=Date.now()){
 const n=state(s).nemeses.find(n=>n.key===tr.nemesisKey);if(!n)return false;
 if(outcome==='win'){n.rank=Math.min(99,n.rank+1);n.wins++;n.team=tr.team.map(m=>({species:m.species,level:m.level}));}n.next=now+5*HOUR;return true;
}
function championTrainer(s,M,now=Date.now()){
 const f=state(s);if(s.badges.length<12||now<f.championNext)return null;
 const lv=Math.min(M.MAX_LEVEL,Math.max(18,top(s)+(!f.champion?2:Math.min(10,2+f.defenses)))),ids=['hainfenn','glutdrak','blubbon','donnerigel','felsbock','sturmfalke'];
 const names=['Arenameisterin Lyra','Herausforderer Kael','Herausforderin Neris','Herausforderer Varon'];
 const team=ids.map((id,i)=>({species:evolved(M,id,lv),level:Math.max(1,lv-(5-i))}));
 return {kind:'champion',key:'champion'+f.defenses,leader:names[f.champion?1+f.defenses%3:0],team,reward:800+lv*10,intro:f.champion?'Ich fordere deinen Champion-Titel heraus!':'Zwölf Orden beweisen dein Können. Bezwinge mein Liga-Team, um den Titel zu erringen.',town:'Liga von Auralis'};
}
function championResult(s,outcome,now=Date.now()){
 const f=state(s);if(outcome==='win'){if(f.champion)f.defenses++;else f.champion=true;}else f.champion=false;
 f.championNext=now+(outcome==='win'?10:3)*HOUR;return f.champion;
}
const entity=(type,x,y,action,extra={})=>({id:type+':'+x+','+y,type,x,y,w:1,h:1,block:true,action,...extra});
function room(kind,p,s,now=Date.now(),epochOverride){
 const f=state(s),epoch=epochOverride??(kind==='cave'?tick(now):p.epoch);
 const w=15,h=13,exit={x:7,y:h-1},spawn={x:7,y:h-2},entities=[entity('exit',exit.x,exit.y,'exit',{block:false})];
 const add=(...a)=>entities.push(entity(...a));
 if(kind==='ship'){
  add('helm',7,2,'shipnav');add('crate',10,8,'shipbox');add('npc',4,4,'shipupgrade',{name:'Mechanikerin Nova'});if(f.ship>=2)add('bed',10,4,'shipheal');add('crate',3,8,null);add('crate',11,8,null);
 }else{
  const cleared=f.cleared[kind]===epoch;
  if(!cleared)add('monster',7,3,'expguard',{species:p.species});
  else add('core',7,3,'expdone');
  if(kind==='cave'){
   // Only two horizontal partitions; each has a guaranteed gap. Entry remains reachable.
   for(const y of [5,8]){const gap=2+hash(epoch,y)%11;for(let x=1;x<w-1;x++)if(x!==gap&&x!==gap+1)add('rock',x,y,null);}
  }else if(kind==='island'){
   for(const [x,y] of [[2,2],[4,6],[10,5],[12,3],[2,9],[12,9]])add('tree',x,y,null);
   add('core',10,9,'expinfo');
  }else if(kind==='kingdom'){
   add('npc',4,6,'kingdomtalk',{name:'Königin Auralia'});add('npc',10,6,'kingdomshop',{name:'Händler Elion'});add('bed',4,9,'kingdomheal');for(const [x,y] of [[2,2],[12,2],[2,10],[12,10]])add('pillar',x,y,null);
  }
 }
 return {kind:'expedition',expKind:kind,epoch,key:'exp:'+kind,label:LABEL[kind],palette:'stone',w,h,exit,spawn,entities};
}
const api={KINDS,LABEL,SHIP_COST,FUSION_COST,fusionCandidates,fuse,DAY,tick,fresh,normalize,state,unlocked,site,active,clue,clear,upgrade,remember,rematch,rematchResult,championTrainer,championResult,room};
root.MWLegends=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
