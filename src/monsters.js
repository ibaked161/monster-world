/* Original creatures, battle rules, economy, quests, persistent roster and deterministic wild encounters. */
(function(root){
'use strict';
const SPECIES = {
 leafenn:{name:'Laubfenn',type:'Natur',hp:6,attack:5,defense:3,starter:true,move:'Blatthieb',power:13,evolve:{into:'hainfenn',level:9},dex:'Versteckt sich gern in hohem Laub und wedelt mit seinem Blätterschweif.'},
 glutling:{name:'Glutling',type:'Feuer',hp:3,attack:7,defense:2,starter:true,move:'Funkenstoß',power:14,evolve:{into:'glutdrak',level:9},dex:'Die Flamme an seiner Schwanzspitze verrät, wie es sich gerade fühlt.'},
 blubbi:{name:'Blubbi',type:'Wasser',hp:8,attack:4,defense:4,starter:true,move:'Wasserschlag',power:12,evolve:{into:'blubbon',level:9},dex:'Pustet zur Begrüßung schimmernde Blasen in die Luft.'},
 honigwirr:{name:'Honigwirr',type:'Insekt',hp:2,attack:5,defense:2,move:'Nadelblitz',power:11,evolve:{into:'honigfuerstin',level:11},dex:'Summt fröhlich zwischen den Blumen rund um Sonnenruh.'},
 pilzknirps:{name:'Pilzknirps',type:'Natur',hp:7,attack:3,defense:4,move:'Sporenstoß',power:11,evolve:{into:'pilzmeister',level:11},dex:'Tut gern so, als wäre es ein ganz gewöhnlicher Pilz.'},
 mooskrabb:{name:'Mooskrabb',type:'Stein',hp:8,attack:4,defense:6,move:'Steinwurf',power:12,dex:'Auf seinem Panzer wächst Moos, das es sorgfältig pflegt.'},
 daemmerflaum:{name:'Dämmerflaum',type:'Luft',hp:4,attack:6,defense:2,move:'Windstoß',power:13,dex:'Wird erst in der Abenddämmerung so richtig munter.'},
 minzhopp:{name:'Minzhopp',type:'Natur',hp:4,attack:5,defense:3,move:'Rankensprung',power:12,dex:'Riecht nach frischer Minze und springt höher als ein Zaun.'},
 hainfenn:{name:'Hainfenn',type:'Natur',hp:8,attack:7,defense:5,move:'Hainsturm',power:17,from:'leafenn',dex:'Trägt eine Krone aus Gold, die ihm der alte Wald geschenkt haben soll.'},
 glutdrak:{name:'Glutdrak',type:'Feuer',hp:5,attack:9,defense:4,move:'Glutwelle',power:18,from:'glutling',dex:'Sein Rückenkamm lodert so hell, dass er nachts den Weg leuchtet.'},
 blubbon:{name:'Blubbon',type:'Wasser',hp:10,attack:6,defense:6,move:'Flutwelle',power:16,from:'blubbi',dex:'Herrscht über die Blasen des Silberflusses mit ruhiger Würde.'},
 pilzmeister:{name:'Pilzmeister',type:'Natur',hp:9,attack:5,defense:6,move:'Sporenwolke',power:15,from:'pilzknirps',dex:'Kennt jeden Pilz im Südwald beim Namen.'},
 honigfuerstin:{name:'Honigfürstin',type:'Insekt',hp:5,attack:7,defense:4,move:'Goldstich',power:15,from:'honigwirr',dex:'Ihr Honig gilt in Sonnenruh als das Beste, was es gibt.'},
 schattenflaum:{name:'Schattenflaum',type:'Luft',hp:9,attack:8,defense:5,move:'Schattenböe',power:16,boss:true,dex:'Ein uraltes Wesen, das den Mooswald in Dunkelheit hüllte.'}
};
const ORDER=['leafenn','hainfenn','glutling','glutdrak','blubbi','blubbon','honigwirr','honigfuerstin','pilzknirps','pilzmeister','mooskrabb','daemmerflaum','minzhopp','schattenflaum'];
const STARTERS=Object.keys(SPECIES).filter(id=>SPECIES[id].starter);
const WILD=Object.keys(SPECIES).filter(id=>!SPECIES[id].starter&&!SPECIES[id].from&&!SPECIES[id].boss);
const ITEMS={
 potion:{name:'Heiltrank',price:15,text:'Heilt 25 KP.',icon:'✚'},
 superpotion:{name:'Supertrank',price:40,text:'Heilt alle KP.',icon:'✚'},
 revive:{name:'Beleber',price:50,text:'Weckt ein erschöpftes Monster mit halben KP auf.',icon:'✦'},
 stone:{name:'Fangstein',price:12,text:'Fängt geschwächte wilde Monster.',icon:'◆'},
 superstone:{name:'Superstein',price:35,text:'Deutlich höhere Fangchance.',icon:'◈'}
};
const KEY='mw-monsters-v1';
const MAX_TEAM=6, REFILL=10, GIFT=3;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const maxHP=(id,level)=>20+level*5+SPECIES[id].hp;
const threshold=level=>12+level*10;
function creature(species,level,id){
 return {id,species,level,hp:maxHP(species,level),xp:0};
}
function fresh(){return {version:1,nextId:1,stones:REFILL,team:[],reserve:[],activeId:null,wins:0,gold:30,items:{potion:2,superpotion:0,revive:0,superstone:0},seen:[],caught:[],stats:{catches:0,evolutions:0,boss:0},quest:{index:0,accepted:false,base:0}};}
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
 result.gold=clamp(Number.isInteger(raw.gold)?raw.gold:result.gold,0,999999);
 if(raw.items&&typeof raw.items==='object')for(const key of Object.keys(result.items))result.items[key]=clamp(Number.isInteger(raw.items[key])?raw.items[key]:result.items[key],0,99);
 const owned=[...result.team,...result.reserve].map(m=>m.species);
 const list=(value,extra)=>[...new Set([...(Array.isArray(value)?value:[]),...extra])].filter(id=>SPECIES[id]);
 result.caught=list(raw.caught,owned);
 result.seen=list(raw.seen,result.caught);
 if(raw.stats&&typeof raw.stats==='object')for(const key of Object.keys(result.stats))result.stats[key]=Math.max(0,Number.isInteger(raw.stats[key])?raw.stats[key]:0);
 if(raw.quest&&typeof raw.quest==='object')result.quest={index:clamp(Number.isInteger(raw.quest.index)?raw.quest.index:0,0,QUESTS.length),accepted:!!raw.quest.accepted,base:Math.max(0,Number.isInteger(raw.quest.base)?raw.quest.base:0)};
 return result;
}
function load(storage){
 try{return normalize(JSON.parse(storage.getItem(KEY)));}catch{return fresh();}
}
function save(state,storage){try{storage.setItem(KEY,JSON.stringify(state));}catch{}}
function see(state,species){if(!state.seen.includes(species))state.seen.push(species);}
function own(state,species){see(state,species);if(!state.caught.includes(species))state.caught.push(species);}
function recruit(state,species,level){
 const mon=creature(species,level,state.nextId++);
 (state.team.length<MAX_TEAM?state.team:state.reserve).push(mon);
 if(state.activeId===null)state.activeId=mon.id;
 own(state,species);
 return mon;
}
function active(state){return state.team.find(m=>m.id===state.activeId&&m.hp>0)||state.team.find(m=>m.hp>0);}
function heal(state){for(const mon of [...state.team,...state.reserve])mon.hp=maxHP(mon.species,mon.level);}
function gift(state){
 const total=state.stones+state.items.superstone;
 if(total>0||state.gold>=ITEMS.stone.price)return 0;
 state.stones+=GIFT;return GIFT;
}
function moves(mon){
 const s=SPECIES[mon.species],list=[{name:'Ansturm',type:'Neutral',power:9}];
 if(s.from){const p=SPECIES[s.from];list.push({name:p.move,type:p.type,power:p.power});}
 list.push({name:s.move,type:s.type,power:s.power});
 return list;
}
const STRONG={Feuer:['Natur','Insekt'],Wasser:['Feuer','Stein'],Natur:['Wasser','Stein'],Stein:['Luft','Feuer'],Luft:['Insekt','Natur'],Insekt:['Natur']};
const WEAK={Feuer:['Wasser','Stein'],Wasser:['Natur'],Natur:['Feuer','Luft','Insekt'],Stein:['Wasser','Natur'],Luft:['Stein'],Insekt:['Feuer','Luft']};
function effectiveness(type,target){return STRONG[type]?.includes(target)?1.5:WEAK[type]?.includes(target)?0.65:1;}
function strike(attacker,defender,move,random=Math.random){
 const a=SPECIES[attacker.species],d=SPECIES[defender.species],factor=effectiveness(move.type,d.type);
 const damage=Math.max(2,Math.round((move.power*0.65+a.attack*0.55+(attacker.level-defender.level)*1.5-d.defense*0.45)*factor*(0.9+random()*0.2)));
 defender.hp=Math.max(0,defender.hp-damage);
 return {damage,factor};
}
function captureChance(mon,bonus=0){
 if(SPECIES[mon.species].boss)return 0;
 const remaining=mon.hp/maxHP(mon.species,mon.level);
 return clamp(0.18+bonus+(1-remaining)*0.75-(mon.level-2)*0.025,0.12,0.95);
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
function canEvolve(mon){const e=SPECIES[mon.species].evolve;return !!e&&mon.level>=e.level;}
function evolve(state,mon){
 if(!canEvolve(mon))return null;
 const from=mon.species,into=SPECIES[from].evolve.into,ratio=mon.hp/maxHP(from,mon.level);
 mon.species=into;mon.hp=Math.max(1,Math.round(ratio*maxHP(into,mon.level)));
 own(state,into);state.stats.evolutions++;
 return {from,into};
}
function reward(level){return 6+level*3;}
function buy(state,item,count=1){
 const data=ITEMS[item];
 if(!data||!Number.isInteger(count)||count<1)return false;
 const cost=data.price*count;
 if(state.gold<cost)return false;
 if(item==='stone'){if(state.stones+count>99)return false;state.stones+=count;}
 else{if(state.items[item]+count>99)return false;state.items[item]+=count;}
 state.gold-=cost;return true;
}
function useItem(state,item,mon){
 if(!mon||!(state.items[item]>0))return false;
 const max=maxHP(mon.species,mon.level);
 if(item==='potion'||item==='superpotion'){
  if(mon.hp<=0||mon.hp>=max)return false;
  mon.hp=item==='potion'?Math.min(max,mon.hp+25):max;
 }else if(item==='revive'){
  if(mon.hp>0)return false;
  mon.hp=Math.ceil(max/2);
 }else return false;
 state.items[item]--;return true;
}
/* Quests: each has a progress counter. Counters marked relative count from the moment the quest is accepted. */
const QUESTS=[
 {title:'Erste Kämpfe',giver:'ruben',need:3,relative:true,count:s=>s.wins,goal:'Gewinne Kämpfe gegen wilde Monster',offer:'Die wilden Monster rund um Sonnenruh sind munterer als sonst. Zeig mir, dass du und dein Partner zusammenhaltet: Gewinne drei Kämpfe!',done:'Ausgezeichnet! Ihr seid ein richtiges Team. Nimm das als Belohnung.',reward:{gold:60,items:{potion:2}}},
 {title:'Sammelfieber',giver:'ruben',need:4,count:s=>s.caught.length,goal:'Besitze verschiedene Monsterarten',offer:'Ein guter Abenteurer kennt viele Arten. Fange so viele verschiedene Monster, dass du vier Arten besitzt. Der Monsterdex im Team-Menü hilft dir dabei.',done:'Vier Arten! Dein Monsterdex füllt sich. Diese Supersteine werden dir helfen.',reward:{gold:40,items:{superstone:3}}},
 {title:'Verwandlung',giver:'ruben',need:1,relative:true,count:s=>s.stats.evolutions,goal:'Lass ein Monster sich entwickeln',offer:'Manche Monster verwandeln sich, wenn sie stark genug werden. Trainiere ein Monster, bis es sich entwickelt. Starter schaffen das ab Level 9.',done:'Was für eine prächtige Verwandlung! Jetzt seid ihr bereit für etwas Großes.',reward:{gold:100,items:{superpotion:2}}},
 {title:'Schatten im Mooswald',giver:'ruben',need:1,relative:true,count:s=>s.stats.boss,goal:'Besiege den Schattenflaum im Mooswald',offer:'Seit Tagen liegt ein Schatten über dem Mooswald im Nordwesten. Folge dem Pfad nach Westen. Dort wartet der Schattenflaum. Heile dein Team vorher bei Lina!',done:'Der Mooswald ist wieder hell! Ganz Sonnenruh ist dir dankbar, Held.',reward:{gold:250,items:{revive:2}}}
];
function questInfo(state){
 const q=QUESTS[state.quest.index];
 if(!q)return {finished:true};
 const raw=q.count(state)-(q.relative?state.quest.base:0);
 const progress=clamp(raw,0,q.need);
 return {quest:q,index:state.quest.index,accepted:state.quest.accepted,progress,complete:state.quest.accepted&&progress>=q.need};
}
function acceptQuest(state){
 const q=QUESTS[state.quest.index];if(!q||state.quest.accepted)return false;
 state.quest.accepted=true;state.quest.base=q.count(state);return true;
}
function completeQuest(state){
 const info=questInfo(state);if(!info.complete)return null;
 const r=info.quest.reward;state.gold+=r.gold||0;
 for(const [item,count] of Object.entries(r.items||{}))state.items[item]=Math.min(99,state.items[item]+count);
 state.quest={index:state.quest.index+1,accepted:false,base:0};
 return r;
}
const BOSS={x:78,y:100,species:'schattenflaum',level:12,key:'boss'};
function bossActive(state){const q=questInfo(state);return !q.finished&&q.index===3&&q.accepted&&!q.complete;}
const fixed=[
 {x:117,y:124,species:'minzhopp',level:2},
 {x:103,y:124,species:'honigwirr',level:2},
 {x:122,y:134,species:'pilzknirps',level:3},
 {x:107,y:137,species:'mooskrabb',level:3},
 {x:111,y:110,species:'daemmerflaum',level:4}
];
const POOLS={
 Silberfluss:['honigwirr','minzhopp','mooskrabb'],
 Mooswald:['pilzknirps','mooskrabb','daemmerflaum'],
 'Südwald':['pilzknirps','daemmerflaum','minzhopp'],
 Ostweiden:['honigwirr','mooskrabb','daemmerflaum','minzhopp'],
 default:['honigwirr','minzhopp','mooskrabb','pilzknirps']
};
function wilds(world,x0,y0,x1,y1,options={}){
 const result=[], used=new Set();
 const push=(x,y,species,level,extra)=>{
  const key=extra?.key||x+','+y;
  if(x<x0||x>x1||y<y0||y>y1||used.has(x+','+y)||!world.walk(x,y)||world.terrain(x,y)!==world.T.GRASS)return;
  used.add(x+','+y);result.push({key,x,y,species,level,...extra});
 };
 if(options.boss)push(BOSS.x,BOSS.y,BOSS.species,BOSS.level,{key:BOSS.key,boss:true});
 for(const mon of fixed)push(mon.x,mon.y,mon.species,mon.level);
 const gap=8;
 for(let by=Math.max(0,Math.floor(y0/gap));by<=Math.floor(y1/gap);by++)for(let bx=Math.max(0,Math.floor(x0/gap));bx<=Math.floor(x1/gap);bx++){
  if(world.hash(bx,by,71)<0.20)continue;
  const x=bx*gap+1+Math.floor(world.hash(bx,by,72)*6),y=by*gap+1+Math.floor(world.hash(bx,by,73)*6);
  if(x>=world.SIZE||y>=world.SIZE)continue;
  const area=world.region(x,y),pool=POOLS[area]||POOLS.default;
  let species=pool[Math.floor(world.hash(bx,by,74)*pool.length)];
  const distance=Math.abs(x-world.START.x)+Math.abs(y-world.START.y);
  const level=clamp(2+Math.floor(distance/22)+Math.floor(world.hash(bx,by,75)*2),2,14);
  const evo=SPECIES[species].evolve;
  if(evo&&level>=evo.level&&world.hash(bx,by,76)<0.35)species=evo.into;
  push(x,y,species,level);
 }
 return result;
}
const api={SPECIES,ORDER,STARTERS,WILD,ITEMS,QUESTS,BOSS,MAX_TEAM,REFILL,KEY,maxHP,threshold,creature,fresh,normalize,load,save,see,own,recruit,active,heal,gift,moves,effectiveness,strike,captureChance,gainXP,canEvolve,evolve,reward,buy,useItem,questInfo,acceptQuest,completeQuest,bossActive,wilds};
root.MWMonsters=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
