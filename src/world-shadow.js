/* Nachtgrund: private city, night-bound merchant inventory and mythical encounters. */
(function(root){
'use strict';
const LABEL='Nachtgrund – verborgene Stadt',ENTRY_BADGES=4,MYTH_BADGES=8,MYTH_LEVEL=100;
const fresh=()=>({version:1,visited:false,shopNight:-1,sold:[],clearedNight:-1,captures:0});
const stock={
 moon:{name:'Mondstein-Vorrat',icon:'◈',price:450,items:{superstone:30},desc:'30× Superstein – für besonders seltene Begegnungen.'},
 remedy:{name:'Alchemistenbeutel',icon:'✚',price:480,items:{revive:8,hyperpotion:12,antidote:8},desc:'8× Beleber, 12× Hypertrank, 8× Gegenmittel.'},
 candy:{name:'Sternenpralinen',icon:'★',price:2600,items:{sternbonbon:7},desc:'7× Sternbonbon.'},
 bond:{name:'Mondblüten-Konfekt',icon:'♥',price:650,items:{freundkeks:15},desc:'15× Freundschaftskeks.'}
};
const int=(n,d=-1)=>Number.isSafeInteger(n)&&n>=0?n:d;
function normalize(raw){
 const s=fresh();if(raw?.version!==1)return s;
 s.visited=raw.visited===true;s.shopNight=int(raw.shopNight);s.clearedNight=int(raw.clearedNight);
 s.captures=Math.min(1000000,int(raw.captures,0));
 s.sold=Array.isArray(raw.sold)?[...new Set(raw.sold.filter(id=>Object.hasOwn(stock,id)))]:[];return s;
}
const state=s=>s.shadowCity||(s.shadowCity=fresh());
const night=(now,M)=>M.marketNight(now);
function canEnter(s,M,now=Date.now()){return M.badgeCount(s)>=ENTRY_BADGES&&night(now,M)!==null&&s.team.length>0;}
function discover(s,M,now=Date.now()){if(!canEnter(s,M,now))return false;state(s).visited=true;return true;}
function offers(s,M,now=Date.now()){
 const f=state(s),n=night(now,M);if(!f.visited||!canEnter(s,M,now)||n<f.shopNight)return [];
 return ['moon','remedy',n%2?'bond':'candy'].map(id=>({id,...stock[id],sold:f.shopNight===n&&f.sold.includes(id)}));
}
function buy(s,id,M,now=Date.now()){
 const o=offers(s,M,now).find(o=>o.id===id);if(!o||o.sold)return {ok:false,reason:'Dieses Angebot ist gerade nicht verfügbar.'};
 if(s.gold<o.price)return {ok:false,reason:'Du hast nicht genug Taler.'};
 if(Object.entries(o.items).some(([k,n])=>(s.items[k]||0)+n>M.ITEM_MAX))return {ok:false,reason:'Deine Tasche ist zu voll.'};
 const f=state(s),n=night(now,M);if(f.shopNight!==n){f.shopNight=n;f.sold=[];}f.sold.push(id);s.gold-=o.price;
 for(const [k,n] of Object.entries(o.items))s.items[k]=(s.items[k]||0)+n;
 return {ok:true,reason:o.name+' gehört dir!'};
}
const shrinePool=M=>M.MYTHICAL.filter(id=>!M.SPECIES[id].from);
function shrine(s,M,now=Date.now()){
 const f=state(s),n=night(now,M),pool=shrinePool(M);
 if(!f.visited||n===null||!pool?.length)return {reason:'Der Schrein erwacht nur in der Nacht.'};
 if(M.badgeCount(s)<MYTH_BADGES||Math.max(0,...s.team.map(m=>m.level))<MYTH_LEVEL)return {reason:'Der Schrein fordert acht Orden und ein Team-Weedmon auf mindestens Level 100.'};
 if(n<=f.clearedNight)return {reason:'Die Kraft des Schreins ist für diese Nacht erschöpft.'};
 const id=pool[n%pool.length],level=Math.max(M.SPECIES[id].minLevel,Math.min(M.MAX_LEVEL,Math.max(...s.team.map(m=>m.level))+5));
 // Leave training room for all five evolutions, even for max-level teams.
 return {species:id,level:M.SPECIES[id].evolve?Math.min(level,110):level,night:n};
}
function finish(s,wild,outcome,M){
 const f=state(s),n=wild?.mythNight,pool=shrinePool(M);
 if(!f.visited||!Number.isSafeInteger(n)||n<0||n<=f.clearedNight||!['win','capture'].includes(outcome)||wild.species!==pool[n%pool.length])return false;
 f.clearedNight=n;if(outcome==='capture')f.captures++;return true;
}
const entity=(type,x,y,w,h,action,extra={})=>({id:'ng:'+type+':'+x+','+y,type,x,y,w,h,block:type!=='exit',action,...extra});
function room(){
 const w=17,h=16,exit={x:8,y:15},spawn={x:8,y:14},entities=[
  entity('exit',8,15,1,1,'exit'),entity('house',2,2,4,3,null,{color:'#644572'}),entity('house',11,2,4,3,null,{color:'#3c727a'}),
  entity('house',2,9,4,3,null,{color:'#553e64'}),entity('house',11,9,4,3,null,{color:'#74523e'}),
  entity('shrine',7,2,3,3,'mythshrine',{name:'Mythischer Schrein'}),entity('stall',2,6,3,2,'cityshop',{name:'Mondhändlerin Lyss'}),
  entity('stall',12,6,3,2,'cityheal',{name:'Heiler Morun'}),entity('npc',6,11,1,1,'citylore',{name:'Chronist Silas'}),
  entity('npc',10,11,1,1,'cityprestige',{name:'Prestigewächter Ava'}),
  ...[[1,5],[15,5],[6,5],[10,5],[1,13],[15,13],[6,13],[10,13]].map(([x,y])=>entity('lamp',x,y,1,1,null)),
  entity('fountain',7,8,3,2,null)
 ];
 return {kind:'shadowcity',key:'nachtgrund',label:LABEL,w,h,exit,spawn,entities};
}
const api={LABEL,ENTRY_BADGES,MYTH_BADGES,MYTH_LEVEL,fresh,normalize,state,canEnter,discover,offers,buy,shrine,finish,room};
root.MWShadowCity=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
