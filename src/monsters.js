/* Original creatures, battle rules, persistent roster and deterministic wild encounters. */
(function(root){
'use strict';
const SPECIES = {
 leafenn:{name:'Laubfenn',type:'Natur',hp:6,attack:5,defense:3,starter:true,move:'Blatthieb',power:13},
 glutling:{name:'Glutling',type:'Feuer',hp:3,attack:7,defense:2,starter:true,move:'Funkenstoß',power:14},
 blubbi:{name:'Blubbi',type:'Wasser',hp:8,attack:4,defense:4,starter:true,move:'Wasserschlag',power:12},
 honigwirr:{name:'Honigwirr',type:'Insekt',hp:2,attack:5,defense:2,move:'Nadelblitz',power:11},
 pilzknirps:{name:'Pilzknirps',type:'Natur',hp:7,attack:3,defense:4,move:'Sporenstoß',power:11},
 mooskrabb:{name:'Mooskrabb',type:'Stein',hp:8,attack:4,defense:6,move:'Steinwurf',power:12},
 daemmerflaum:{name:'Dämmerflaum',type:'Luft',hp:4,attack:6,defense:2,move:'Windstoß',power:13},
 minzhopp:{name:'Minzhopp',type:'Natur',hp:4,attack:5,defense:3,move:'Rankensprung',power:12}
};
const STARTERS=Object.keys(SPECIES).filter(id=>SPECIES[id].starter);
const WILD=Object.keys(SPECIES).filter(id=>!SPECIES[id].starter);
const KEY='mw-monsters-v1';
const MAX_TEAM=6, REFILL=10;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const maxHP=(id,level)=>20+level*5+SPECIES[id].hp;
const threshold=level=>12+level*10;
function creature(species,level,id){
 return {id,species,level,hp:maxHP(species,level),xp:0};
}
function fresh(){return {version:1,nextId:1,stones:REFILL,team:[],reserve:[],activeId:null,wins:0};}
function normalize(raw){
 if(!raw||raw.version!==1)return fresh();
 const result=fresh(), seen=new Set();
 const read=list=>Array.isArray(list)?list.filter(m=>m&&SPECIES[m.species]&&Number.isSafeInteger(m.id)&&m.id>0&&!seen.has(m.id)&&seen.add(m.id)).map(m=>{
  const level=clamp(Number.isInteger(m.level)?m.level:1,1,100);
  return {id:m.id,species:m.species,level,hp:clamp(Number.isFinite(m.hp)?Math.round(m.hp):maxHP(m.species,level),0,maxHP(m.species,level)),xp:clamp(Number.isFinite(m.xp)?Math.floor(m.xp):0,0,threshold(level)-1)};
 }):[];
 const team=read(raw.team);
 result.team=team.slice(0,MAX_TEAM);
 result.reserve=[...team.slice(MAX_TEAM),...read(raw.reserve)];
 result.activeId=result.team.some(m=>m.id===raw.activeId)?raw.activeId:result.team[0]?.id??null;
 result.nextId=Math.max(Number.isSafeInteger(raw.nextId)?raw.nextId:1,1,...[...seen].map(id=>id+1));
 result.stones=clamp(Number.isInteger(raw.stones)?raw.stones:REFILL,0,99);
 result.wins=Math.max(0,Number.isInteger(raw.wins)?raw.wins:0);
 return result;
}
function load(storage){
 try{return normalize(JSON.parse(storage.getItem(KEY)));}catch{return fresh();}
}
function save(state,storage){try{storage.setItem(KEY,JSON.stringify(state));}catch{}}
function recruit(state,species,level){
 const mon=creature(species,level,state.nextId++);
 (state.team.length<MAX_TEAM?state.team:state.reserve).push(mon);
 if(state.activeId===null)state.activeId=mon.id;
 return mon;
}
function active(state){return state.team.find(m=>m.id===state.activeId&&m.hp>0)||state.team.find(m=>m.hp>0);}
function heal(state){for(const mon of [...state.team,...state.reserve])mon.hp=maxHP(mon.species,mon.level);state.stones=Math.max(state.stones,REFILL);}
function moves(mon){const s=SPECIES[mon.species];return [{name:'Ansturm',type:'Neutral',power:9},{name:s.move,type:s.type,power:s.power}];}
const STRONG={Feuer:['Natur','Insekt'],Wasser:['Feuer','Stein'],Natur:['Wasser','Stein'],Stein:['Luft','Feuer'],Luft:['Insekt','Natur'],Insekt:['Natur']};
const WEAK={Feuer:['Wasser','Stein'],Wasser:['Natur'],Natur:['Feuer','Luft','Insekt'],Stein:['Wasser','Natur'],Luft:['Stein'],Insekt:['Feuer','Luft']};
function effectiveness(type,target){return STRONG[type]?.includes(target)?1.5:WEAK[type]?.includes(target)?0.65:1;}
function strike(attacker,defender,move,random=Math.random){
 const a=SPECIES[attacker.species],d=SPECIES[defender.species],factor=effectiveness(move.type,d.type);
 const damage=Math.max(2,Math.round((move.power*0.65+a.attack*0.55+(attacker.level-defender.level)*1.5-d.defense*0.45)*factor*(0.9+random()*0.2)));
 defender.hp=Math.max(0,defender.hp-damage);
 return {damage,factor};
}
function captureChance(mon){
 const remaining=mon.hp/maxHP(mon.species,mon.level);
 return clamp(0.18+(1-remaining)*0.75-(mon.level-2)*0.025,0.12,0.9);
}
function gainXP(mon,amount){
 const old=mon.level;
 mon.xp+=amount;
 while(mon.level<100&&mon.xp>=threshold(mon.level)){
  mon.xp-=threshold(mon.level);const previous=maxHP(mon.species,mon.level);
  mon.level++;mon.hp+=maxHP(mon.species,mon.level)-previous;
 }
 if(mon.level===100)mon.xp=Math.min(mon.xp,threshold(100)-1);
 return mon.level-old;
}
const fixed=[
 {x:117,y:124,species:'minzhopp',level:2},
 {x:103,y:124,species:'honigwirr',level:2},
 {x:122,y:134,species:'pilzknirps',level:3},
 {x:107,y:137,species:'mooskrabb',level:3},
 {x:111,y:110,species:'daemmerflaum',level:4}
];
function wilds(world,x0,y0,x1,y1){
 const result=[], used=new Set();
 const push=(x,y,species,level)=>{
  const key=x+','+y;
  if(x<x0||x>x1||y<y0||y>y1||used.has(key)||!world.walk(x,y)||world.terrain(x,y)!==world.T.GRASS)return;
  used.add(key);result.push({key,x,y,species,level});
 };
 for(const mon of fixed)push(mon.x,mon.y,mon.species,mon.level);
 const gap=8;
 for(let by=Math.max(0,Math.floor(y0/gap));by<=Math.floor(y1/gap);by++)for(let bx=Math.max(0,Math.floor(x0/gap));bx<=Math.floor(x1/gap);bx++){
  if(world.hash(bx,by,71)<0.20)continue;
  const x=bx*gap+1+Math.floor(world.hash(bx,by,72)*6),y=by*gap+1+Math.floor(world.hash(bx,by,73)*6);
  if(x>=world.SIZE||y>=world.SIZE)continue;
  const area=world.region(x,y);
  const pool=area==='Silberfluss'?['honigwirr','minzhopp','mooskrabb']:area==='Mooswald'?['pilzknirps','mooskrabb','daemmerflaum']:area==='Südwald'?['pilzknirps','daemmerflaum','minzhopp']:['honigwirr','minzhopp','mooskrabb','pilzknirps'];
  const species=pool[Math.floor(world.hash(bx,by,74)*pool.length)];
  const distance=Math.abs(x-world.START.x)+Math.abs(y-world.START.y);
  const level=clamp(2+Math.floor(distance/27)+Math.floor(world.hash(bx,by,75)*2),2,8);
  push(x,y,species,level);
 }
 return result;
}
const api={SPECIES,STARTERS,WILD,MAX_TEAM,REFILL,KEY,maxHP,threshold,creature,fresh,normalize,load,save,recruit,active,heal,moves,effectiveness,strike,captureChance,gainXP,wilds};
root.MWMonsters=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
