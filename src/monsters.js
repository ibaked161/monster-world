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
 zitterigel:{name:'Zitterigel',type:'Elektro',hp:4,attack:6,defense:3,move:'Funkenstachel',power:13,evolve:{into:'donnerigel',level:12},dex:'Seine Stacheln knistern, wenn man es streichelt. Es mag das trotzdem.'},
 donnerigel:{name:'Donnerigel',type:'Elektro',hp:6,attack:9,defense:5,move:'Donnerrolle',power:18,from:'zitterigel',dex:'Rollt sich bei Gewitter zusammen und lädt seine Stacheln mit Blitzen auf.'},
 flockenrobbe:{name:'Flockenrobbe',type:'Eis',hp:8,attack:4,defense:4,move:'Schneeball',power:12,evolve:{into:'gletscherrobbe',level:13},dex:'Rutscht auf dem Bauch über verschneite Hänge und quiekt dabei vor Freude.'},
 gletscherrobbe:{name:'Gletscherrobbe',type:'Eis',hp:11,attack:7,defense:6,move:'Eiszahn',power:17,from:'flockenrobbe',dex:'Seine Eiszacken schmelzen nie, nicht einmal im Hochsommer.'},
 kieselkatz:{name:'Kieselkatz',type:'Stein',hp:5,attack:6,defense:5,move:'Kieselkralle',power:13,dex:'Sammelt glatte Steine und legt sie sich als Panzer auf den Rücken.'},
 wolkenschaf:{name:'Wolkenschaf',type:'Luft',hp:7,attack:3,defense:5,move:'Wattewirbel',power:12,dex:'Seine Wolle ist so leicht, dass es an windigen Tagen davonschwebt.'},
 teichkroet:{name:'Teichkröt',type:'Wasser',hp:7,attack:5,defense:4,move:'Zungenpeitsche',power:13,dex:'Trägt ein Seerosenblatt als Hut und quakt bei Regen besonders laut.'},
 rankennatter:{name:'Rankennatter',type:'Natur',hp:5,attack:7,defense:3,move:'Rankenbiss',power:14,dex:'Tarnt sich als Ranke und wartet geduldig zwischen den Büschen.'},
 glutferkel:{name:'Glutferkel',type:'Feuer',hp:6,attack:5,defense:3,move:'Glutschnaube',power:13,evolve:{into:'glutkeiler',level:12},dex:'Wühlt in heißer Asche nach Leckereien. Riecht immer nach Lagerfeuer.'},
 glutkeiler:{name:'Glutkeiler',type:'Feuer',hp:9,attack:9,defense:5,move:'Flammenstoß',power:18,from:'glutferkel',dex:'Seine flammende Mähne lodert umso heller, je wütender er ist.'},
 raureiffuchs:{name:'Raureiffuchs',type:'Eis',hp:4,attack:7,defense:3,move:'Frostbiss',power:15,dex:'Wo er durch den Schnee läuft, bleiben glitzernde Raureif-Spuren zurück.'},
 sturmfalke:{name:'Sturmfalke',type:'Luft',hp:4,attack:8,defense:3,move:'Sturzflug',power:15,dex:'Jagt im Sturm und lässt sich von starken Böen weit nach oben tragen.'},
 hornkaefer:{name:'Hornkäfer',type:'Insekt',hp:6,attack:6,defense:6,move:'Hornstoß',power:14,dex:'Sein goldenes Horn ist härter als Stein. Er trägt es mit Stolz.'},
 felsbrock:{name:'Felsbrock',type:'Stein',hp:10,attack:5,defense:8,move:'Felsklotz',power:14,dex:'Schläft oft tagelang. Auf seinem Kopf sprießt dann ein kleiner Keimling.'},
 schleimschneck:{name:'Schleimschneck',type:'Wasser',hp:9,attack:3,defense:6,move:'Schleimspritzer',power:11,dex:'Hinterlässt eine glänzende Spur, die im Mondlicht schimmert.'},
 glimmraupe:{name:'Glimmraupe',type:'Insekt',hp:5,attack:4,defense:3,move:'Glimmfaden',power:11,evolve:{into:'funkenfalter',level:10},dex:'Ihre Fühler leuchten nachts wie zwei kleine Laternen.'},
 funkenfalter:{name:'Funkenfalter',type:'Elektro',hp:6,attack:8,defense:4,move:'Funkenstaub',power:17,from:'glimmraupe',dex:'Verstreut beim Flattern knisternde Funken. Ein seltener Anblick!'},
 schattling:{name:'Schattling',type:'Luft',hp:6,attack:6,defense:4,move:'Schattenhusch',power:14,night:true,dex:'Taucht nur nachts auf und kichert leise, wenn es Wanderer erschreckt.'},
 mondflatter:{name:'Mondflatter',type:'Luft',hp:4,attack:7,defense:3,move:'Mondsturz',power:15,night:true,dex:'Schläft tagsüber kopfüber in Höhlen und jagt im Mondlicht nach Motten.'},
 flossling:{name:'Flossling',type:'Wasser',hp:5,attack:5,defense:3,move:'Flossenschlag',power:12,evolve:{into:'wellenhai',level:14},dex:'Springt bei Sonnenschein aus dem Wasser, um Luftblasen zu fangen.'},
 wellenhai:{name:'Wellenhai',type:'Wasser',hp:9,attack:9,defense:5,move:'Haizahn',power:19,from:'flossling',dex:'Zieht pfeilschnell durch Seen und Flüsse. Sein Grinsen sieht gefährlicher aus, als er ist.'},
 pingeis:{name:'Pingeis',type:'Eis',hp:7,attack:4,defense:5,move:'Eisrutscher',power:12,evolve:{into:'kaiserpingeis',level:15},dex:'Watschelt tapsig über das Eis und rutscht am liebsten auf dem Bauch.'},
 kaiserpingeis:{name:'Kaiserpingeis',type:'Eis',hp:11,attack:7,defense:7,move:'Kaiserfrost',power:18,from:'pingeis',dex:'Trägt eine Krone aus ewigem Eis und führt ganze Kolonien an.'},
 kaktling:{name:'Kaktling',type:'Natur',hp:7,attack:5,defense:6,move:'Stachelregen',power:13,dex:'Speichert Wasser für Wochen. Seine Blüte öffnet sich nur bei Vollmond.'},
 sandskorp:{name:'Sandskorp',type:'Insekt',hp:5,attack:7,defense:5,move:'Stachelhieb',power:14,dex:'Gräbt sich tagsüber in heißen Sand ein und lauert auf Beute.'},
 sumpflurch:{name:'Sumpflurch',type:'Wasser',hp:8,attack:4,defense:4,move:'Schlammspritzer',power:12,dex:'Lächelt immer. Niemand weiß genau, warum.'},
 eichhorni:{name:'Eichhorni',type:'Natur',hp:4,attack:6,defense:3,move:'Eichelwurf',power:12,dex:'Versteckt Eicheln im ganzen Wald und vergisst die Hälfte davon.'},
 rindenbaer:{name:'Rindenbär',type:'Natur',hp:11,attack:8,defense:6,move:'Rindenprankenschlag',power:17,dex:'Auf seinem Kopf wächst ein kleiner Baum. Er schläft im Winter unter dem Laub.'},
 felsbock:{name:'Felsbock',type:'Stein',hp:7,attack:7,defense:6,move:'Hornramme',power:15,dex:'Klettert sicher über die steilsten Felsen und stößt gern mit dem Kopf.'},
 maulwurz:{name:'Maulwurz',type:'Stein',hp:7,attack:6,defense:5,move:'Grabkralle',power:13,dex:'Trägt eine kleine Grubenlampe auf dem Kopf und kennt jeden Tunnel.'},
 irrlicht:{name:'Irrlicht',type:'Feuer',hp:4,attack:7,defense:3,move:'Geisterflamme',power:15,night:true,dex:'Ein kühles, blaues Licht, das Wanderer nachts in die Irre führt.'},
 magmolch:{name:'Magmolch',type:'Feuer',hp:6,attack:6,defense:5,move:'Magmaspritzer',power:14,dex:'Badet in Lava und glüht danach stundenlang nach.'},
 sturmling:{name:'Sturmling',type:'Elektro',hp:5,attack:7,defense:4,move:'Wolkenblitz',power:15,dex:'Eine kleine Gewitterwolke mit schlechter Laune. Bei Sturm ist es am glücklichsten.'},
 kristallis:{name:'Kristallis',type:'Eis',hp:8,attack:5,defense:8,move:'Kristallsplitter',power:14,dex:'Wächst langsam in tiefen Höhlen. Sein Inneres glitzert wie ein Sternenhimmel.'},
 florelle:{name:'Florelle',type:'Natur',hp:5,attack:5,defense:4,move:'Blütenstaub',power:13,dex:'Schwebt über Blumenwiesen und bestäubt jede Blüte, die sie findet.'},
 laternfisch:{name:'Laternfisch',type:'Wasser',hp:8,attack:7,defense:5,move:'Tiefenlicht',power:16,fishOnly:true,dex:'Lebt tief unten in Seen. Nur wer geduldig angelt, bekommt ihn je zu Gesicht.'},
 schattenflaum:{name:'Schattenflaum',type:'Luft',hp:9,attack:8,defense:5,move:'Schattenböe',power:16,boss:true,dex:'Ein uraltes Wesen, das den Mooswald in Dunkelheit hüllte.'}
};
const ORDER=['leafenn','hainfenn','glutling','glutdrak','blubbi','blubbon','honigwirr','honigfuerstin','pilzknirps','pilzmeister','mooskrabb','daemmerflaum','minzhopp','glimmraupe','funkenfalter','zitterigel','donnerigel','wolkenschaf','teichkroet','schleimschneck','rankennatter','hornkaefer','kieselkatz','felsbrock','sturmfalke','glutferkel','glutkeiler','flockenrobbe','gletscherrobbe','raureiffuchs','schattling','mondflatter','flossling','wellenhai','sumpflurch','pingeis','kaiserpingeis','kristallis','kaktling','eichhorni','rindenbaer','florelle','sandskorp','felsbock','maulwurz','magmolch','irrlicht','sturmling','laternfisch','schattenflaum'];
const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const isSpecies=k=>has(SPECIES,k);
const STARTERS=Object.keys(SPECIES).filter(id=>SPECIES[id].starter);
const WILD=Object.keys(SPECIES).filter(id=>!SPECIES[id].starter&&!SPECIES[id].from&&!SPECIES[id].boss);
const NIGHT=['schattling','mondflatter','daemmerflaum','glimmraupe','schattling','mondflatter','irrlicht','irrlicht'];
const ITEMS={
 potion:{name:'Heiltrank',price:15,text:'Heilt 25 KP.',icon:'✚',kind:'heal',heal:25},
 hyperpotion:{name:'Hypertrank',price:28,text:'Heilt 60 KP.',icon:'✚',kind:'heal',heal:60},
 superpotion:{name:'Supertrank',price:40,text:'Heilt alle KP.',icon:'✚',kind:'heal',heal:9999},
 revive:{name:'Beleber',price:50,text:'Weckt ein erschöpftes Monster mit halben KP auf.',icon:'✦',kind:'revive'},
 burnheal:{name:'Brandsalbe',price:6,text:'Heilt Verbrennungen.',icon:'❖',kind:'status',cures:'burn'},
 poisonheal:{name:'Gegengift',price:6,text:'Heilt Vergiftungen.',icon:'❖',kind:'status',cures:'poison'},
 iceheal:{name:'Auftauer',price:6,text:'Taut eingefrorene Monster auf.',icon:'❖',kind:'status',cures:'freeze'},
 paraheal:{name:'Lähmungsspray',price:6,text:'Heilt Lähmungen.',icon:'❖',kind:'status',cures:'paralyze'},
 stone:{name:'Fangstein',price:12,text:'Fängt geschwächte wilde Monster.',icon:'◆'},
 superstone:{name:'Superstein',price:35,text:'Deutlich höhere Fangchance.',icon:'◈'},
 antidote:{name:'Gegenmittel',price:10,text:'Heilt jeden Statuseffekt.',icon:'❖',kind:'status',cures:'all'}
};
const KEY='mw-monsters-v1';
const MAX_TEAM=6, REFILL=10, GIFT=3;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const maxHP=(id,level)=>20+level*5+SPECIES[id].hp;
const threshold=level=>12+level*10;
function creature(species,level,id,shiny=false){
 const m={id,species,level,hp:maxHP(species,level),xp:0};if(shiny)m.shiny=true;return m;
}
function fresh(){return {version:1,nextId:1,stones:REFILL,team:[],reserve:[],activeId:null,wins:0,gold:30,items:{potion:2,hyperpotion:0,superpotion:0,revive:0,superstone:0,antidote:1,burnheal:0,poisonheal:0,iceheal:0,paraheal:0},badges:[],shinies:[],caveBosses:[],beaten:[],keyItems:[],photos:[],achievements:[],trades:[],cloudCode:null,hero:null,healers:[],online:null,onlineJoined:false,fought:{},defeated:{},caughtBy:{},messages:[],flags:[],waypoint:null,seen:[],caught:[],visited:[],opened:[],stats:{catches:0,evolutions:0,boss:0,trades:0,trainers:0,grunts:0,commander:0,morgrim:0,fished:0},quest:{index:0,accepted:false,base:0}};}
function normalize(raw){
 if(!raw||raw.version!==1)return fresh();
 const result=fresh(), seen=new Set();
 const read=list=>Array.isArray(list)?list.filter(m=>m&&isSpecies(m.species)&&Number.isSafeInteger(m.id)&&m.id>0&&!seen.has(m.id)&&seen.add(m.id)).map(m=>{
  const level=clamp(Number.isInteger(m.level)?m.level:1,1,100);
  const extra={};if(m.shiny===true)extra.shiny=true;if(STATUS[m.status])extra.status=m.status;
  return {...extra,id:m.id,species:m.species,level,hp:clamp(Number.isFinite(m.hp)?Math.round(m.hp):maxHP(m.species,level),0,maxHP(m.species,level)),xp:clamp(Number.isFinite(m.xp)?Math.floor(m.xp):0,0,threshold(level)-1)};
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
 const list=(value,extra)=>[...new Set([...(Array.isArray(value)?value:[]),...extra])].filter(isSpecies);
 result.caught=list(raw.caught,owned);
 result.seen=list(raw.seen,result.caught);
 const keys=v=>Array.isArray(v)?[...new Set(v.filter(k=>typeof k==='string'&&k.length<40))].slice(0,5000):[];
 result.badges=Array.isArray(raw.badges)?raw.badges.filter(b=>b&&typeof b.key==='string'&&TYPES.includes(b.type)).slice(0,200).map(b=>({key:b.key.slice(0,40),type:b.type,town:String(b.town||'').slice(0,40),leader:String(b.leader||'').slice(0,40),t:Number.isFinite(b.t)?b.t:0})):[];
 result.beaten=keys(raw.beaten).slice(-3000);result.keyItems=keys(raw.keyItems).filter(k=>k==='rod');
 result.shinies=keys(raw.shinies).filter(isSpecies);result.photos=keys(raw.photos).filter(isSpecies);result.achievements=keys(raw.achievements);
 result.cloudSavedAt=Number.isFinite(raw.cloudSavedAt)?raw.cloudSavedAt:0;
 if(typeof raw.cloudCode==='string'&&/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(raw.cloudCode))result.cloudCode=raw.cloudCode;
 if(Array.isArray(raw.trades))result.trades=raw.trades.filter(t=>t&&typeof t.code==='string'&&/^[A-Z2-9]{6,8}$/.test(t.code)&&t.mon&&isSpecies(t.mon.species)).slice(0,10).map(t=>({code:t.code,mon:{species:t.mon.species,level:clamp(Number.isInteger(t.mon.level)?t.mon.level:1,1,100),shiny:!!t.mon.shiny},t:Number.isFinite(t.t)?t.t:0}));result.caveBosses=keys(raw.caveBosses);
 result.visited=keys(raw.visited);result.opened=keys(raw.opened);result.flags=keys(raw.flags);
 if(raw.hero&&typeof raw.hero.name==='string'){const n=cleanName(raw.hero.name);if(n)result.hero={name:n,gender:raw.hero.gender==='w'?'w':'m'};}
 const counts=v=>{const o={};if(v&&typeof v==='object')for(const [k,n] of Object.entries(v))if(isSpecies(k)&&Number.isInteger(n)&&n>0)o[k]=Math.min(n,1e6);return o;};
 result.fought=counts(raw.fought);result.defeated=counts(raw.defeated);result.caughtBy=counts(raw.caughtBy);
 if(Array.isArray(raw.messages))result.messages=raw.messages.filter(m=>m&&typeof m.id==='string'&&typeof m.text==='string').slice(-80).map(m=>({id:m.id.slice(0,40),from:String(m.from||'').slice(0,40),title:String(m.title||'').slice(0,80),text:m.text.slice(0,600),t:Number.isFinite(m.t)?m.t:0,read:!!m.read}));
 if(raw.online&&typeof raw.online.id==='string'&&/^[0-9a-f-]{36}$/i.test(raw.online.id)&&typeof raw.online.secret==='string'&&/^[0-9a-f]{48}$/.test(raw.online.secret))result.online={id:raw.online.id,secret:raw.online.secret};
 result.onlineJoined=!!raw.onlineJoined&&!!result.online;
 if(Array.isArray(raw.healers))result.healers=raw.healers.filter(h=>h&&typeof h.key==='string'&&Number.isInteger(h.x)&&Number.isInteger(h.y)).slice(0,500).map(h=>({key:h.key.slice(0,40),label:String(h.label||'Heilhaus').slice(0,40),x:h.x,y:h.y}));
 if(raw.waypoint&&Number.isInteger(raw.waypoint.x)&&Number.isInteger(raw.waypoint.y))result.waypoint={x:raw.waypoint.x,y:raw.waypoint.y,label:String(raw.waypoint.label||'Ziel').slice(0,40)};
 if(raw.stats&&typeof raw.stats==='object')for(const key of Object.keys(result.stats))result.stats[key]=Math.max(0,Number.isInteger(raw.stats[key])?raw.stats[key]:0);
 if(raw.quest&&typeof raw.quest==='object')result.quest={index:clamp(Number.isInteger(raw.quest.index)?raw.quest.index:0,0,QUESTS.length),accepted:!!raw.quest.accepted,base:Math.max(0,Number.isInteger(raw.quest.base)?raw.quest.base:0)};
 return result;
}
function cleanName(v){return String(v).replace(/[<>&"'`\u0000-\u001f]/g,'').trim().slice(0,14);}
function message(state,id,from,title,text){
 if(state.messages.some(m=>m.id===id))return false;
 state.messages.push({id,from,title,text,t:Date.now(),read:false});if(state.messages.length>80)state.messages.shift();return true;
}
function learnHealer(state,key,label,x,y){if(state.healers.some(h=>h.key===key))return false;state.healers.push({key,label,x,y});return true;}
function flag(state,id){if(state.flags.includes(id))return false;state.flags.push(id);return true;}
function count(map,id){map[id]=(map[id]||0)+1;}
const sum=map=>Object.values(map).reduce((a,b)=>a+b,0);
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
function heal(state){for(const mon of [...state.team,...state.reserve]){mon.hp=maxHP(mon.species,mon.level);delete mon.status;}}
function gift(state){
 const total=state.stones+state.items.superstone;
 if(total>0||state.gold>=ITEMS.stone.price)return 0;
 state.stones+=GIFT;return GIFT;
}
const TYPES=['Natur','Feuer','Wasser','Insekt','Stein','Luft','Elektro','Eis'];
const STATUS={
 burn:{name:'Verbrannt',short:'BRN',color:'#f5a078'},
 poison:{name:'Vergiftet',short:'GIF',color:'#c99be8'},
 freeze:{name:'Eingefroren',short:'EIS',color:'#bfe8f7'},
 paralyze:{name:'Gelähmt',short:'PAR',color:'#ffe066'}
};
const TYPE_MOVES={
 Feuer:[{name:'Glimmfunke',power:9,status:'burn',chance:.35,level:6},{name:'Feuersturm',power:21,level:16}],
 Wasser:[{name:'Schwallwelle',power:12,level:6},{name:'Tsunami',power:21,level:16}],
 Natur:[{name:'Giftranke',power:9,status:'poison',chance:.4,level:6},{name:'Blütensturm',power:21,level:16}],
 Insekt:[{name:'Giftstachel',power:9,status:'poison',chance:.45,level:6},{name:'Schwarmangriff',power:20,level:16}],
 Stein:[{name:'Kieselhagel',power:12,level:6},{name:'Bergsturz',power:21,level:16}],
 Luft:[{name:'Böenschnitt',power:12,level:6},{name:'Orkan',power:21,level:16}],
 Elektro:[{name:'Funkenschlag',power:9,status:'paralyze',chance:.35,level:6},{name:'Donnerkeil',power:21,level:16}],
 Eis:[{name:'Frosthauch',power:9,status:'freeze',chance:.25,level:6},{name:'Blizzard',power:21,level:16}]
};
const LATE_MOVE={name:'Hyperstoß',type:'Neutral',power:24,level:28};
function learnset(id){
 const s=SPECIES[id],list=[{name:'Ansturm',type:'Neutral',power:9,level:1}];
 if(s.from){const p=SPECIES[s.from];list.push({name:p.move,type:p.type,power:p.power,level:1});}
 list.push({name:s.move,type:s.type,power:s.power,level:1});
 for(const m of TYPE_MOVES[s.type]||[])list.push({...m,type:s.type});
 list.push(LATE_MOVE);
 return list;
}
function moves(mon){return learnset(mon.species).filter(m=>m.level<=mon.level).slice(-4);}
function newMoves(mon,fromLevel){return learnset(mon.species).filter(m=>m.level>fromLevel&&m.level<=mon.level).map(m=>m.name);}
/* Status: returns text for the start of a turn; may block the action */
function statusBeforeTurn(mon,random=Math.random){
 if(mon.status==='freeze'){if(random()<0.35){delete mon.status;return {text:'taut wieder auf!'};}return {text:'ist eingefroren und kann nichts tun.',skip:true};}
 if(mon.status==='paralyze'&&random()<0.3)return {text:'ist gelähmt und kann sich nicht bewegen!',skip:true};
 return null;
}
function statusAfterTurn(mon){
 if(mon.hp<=0||(mon.status!=='burn'&&mon.status!=='poison'))return null;
 const dmg=Math.max(1,Math.round(maxHP(mon.species,mon.level)*(mon.status==='burn'?0.07:0.09)));
 mon.hp=Math.max(0,mon.hp-dmg);
 return {damage:dmg,text:mon.status==='burn'?'leidet unter der Verbrennung':'leidet unter dem Gift'};
}
const STRONG={Feuer:['Natur','Insekt','Eis'],Wasser:['Feuer','Stein'],Natur:['Wasser','Stein'],Stein:['Luft','Feuer','Eis'],Luft:['Insekt','Natur'],Insekt:['Natur'],Elektro:['Wasser','Luft'],Eis:['Natur','Luft']};
const WEAK={Feuer:['Wasser','Stein'],Wasser:['Natur'],Natur:['Feuer','Luft','Insekt'],Stein:['Wasser','Natur'],Luft:['Stein','Elektro'],Insekt:['Feuer','Luft'],Elektro:['Natur','Stein'],Eis:['Feuer','Wasser','Eis']};
function effectiveness(type,target){return STRONG[type]?.includes(target)?1.5:WEAK[type]?.includes(target)?0.65:1;}
function strike(attacker,defender,move,random=Math.random,weather=''){
 const a=SPECIES[attacker.species],d=SPECIES[defender.species],factor=effectiveness(move.type,d.type);
 const boost=(weather==='Regen'&&move.type==='Wasser')||(weather==='Gewitter'&&move.type==='Elektro')||(weather==='Schnee'&&move.type==='Eis')?1.2:1;
 const burn=attacker.status==='burn'?0.8:1;
 const damage=Math.max(2,Math.round((move.power*0.65+a.attack*0.55+(attacker.level-defender.level)*1.5-d.defense*0.45)*factor*boost*burn*(0.9+random()*0.2)));
 defender.hp=Math.max(0,defender.hp-damage);
 let status=null;
 if(move.status&&defender.hp>0&&!defender.status&&!(move.status==='freeze'&&d.type==='Eis')&&!(move.status==='burn'&&d.type==='Feuer')&&random()<move.chance){defender.status=move.status;status=move.status;}
 return {damage,factor,boost,status};
}
function captureChance(mon,bonus=0,boss=false){
 if(boss||SPECIES[mon.species].boss)return 0;
 if(mon.status)bonus+=0.1;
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
function canUse(item,mon){const it=ITEMS[item];if(!it||!mon)return false;const max=maxHP(mon.species,mon.level);if(it.kind==='heal')return mon.hp>0&&mon.hp<max;if(it.kind==='revive')return mon.hp===0;if(it.kind==='status')return mon.hp>0&&!!mon.status&&(it.cures==='all'||it.cures===mon.status);return false;}
const USABLE=Object.keys(ITEMS).filter(k=>ITEMS[k].kind);
const HEALER_STOCK=['potion','hyperpotion','superpotion','revive','antidote','burnheal','poisonheal','iceheal','paraheal'];
function canEvolve(mon){const e=SPECIES[mon.species].evolve;return !!e&&mon.level>=e.level;}
function evolve(state,mon){
 if(!canEvolve(mon))return null;
 const from=mon.species,into=SPECIES[from].evolve.into,ratio=mon.hp/maxHP(from,mon.level);
 mon.species=into;mon.hp=Math.max(1,Math.round(ratio*maxHP(into,mon.level)));
 own(state,into);state.stats.evolutions++;
 return {from,into};
}
function reward(level){return 6+level*3;}
/* Erfolge: jede Stufe ein eigenes Abzeichen */
const CATCHABLE=ORDER.filter(id=>!SPECIES[id].boss).length;
const ACH=[
 ['catch','🎯','Fänger','Monster gefangen',s=>s.stats.catches,[1,10,50,100,250]],
 ['fight','⚔️','Kämpfer','Kämpfe bestritten',s=>Object.values(s.fought).reduce((a,b)=>a+b,0),[10,100,500,1000]],
 ['species','📖','Sammler','verschiedene Arten gefangen',s=>s.caught.length,[10,20,CATCHABLE]],
 ['shiny','✦','Glitzerjäger','schillernde Arten gefangen',s=>s.shinies.length,[1,5]],
 ['badge','🏅','Ordenträger','verschiedene Typ-Orden',s=>new Set(s.badges.map(b=>b.type)).size,[1,4,8]],
 ['chest','🕳️','Höhlenforscher','Höhlen erkundet (Truhen geöffnet)',s=>s.opened.length,[1,5,10,25]],
 ['guard','🗿','Wächterbezwinger','Höhlenwächter besiegt',s=>s.caveBosses.length,[1,5]],
 ['travel','🧭','Weltenbummler','Orte besucht',s=>s.visited.length,[3,10,25]],
 ['evo','🌟','Verwandlungskünstler','Entwicklungen',s=>s.stats.evolutions,[1,5]],
 ['photo','📷','Fotograf','Arten fotografiert',s=>s.photos.length,[5,15,30]],
 ['trade','🔁','Tauschpartner','Monster getauscht',s=>s.stats.trades,[1,5]],
 ['gold','🪙','Schatzmeister','Taler auf einmal besessen',s=>s.gold,[1000,10000]],
 ['night','🌙','Nachtschwärmer','Nachtmonster gefangen',s=>['schattling','mondflatter'].filter(id=>s.caught.includes(id)).length,[1,2]],
 ['hero','🛡️','Held von Sonnenruh','Schattenflaum besiegt',s=>s.stats.boss,[1]],
 ['trainer','🤝','Trainerprofi','Trainer besiegt',s=>s.stats.trainers,[1,10,50]],
 ['fish','🎣','Angler','Monster beim Angeln gefangen',s=>s.stats.fished,[1,10,30]],
 ['nebel','🌫️','Nebelbrecher','Team Nebelkralle besiegt',s=>s.stats.morgrim,[1]]
];
const ROMAN=['I','II','III','IV','V'];
function achievements(state){
 const out=[];
 for(const [id,icon,name,desc,value,goals] of ACH){const v=value(state);goals.forEach((goal,i)=>out.push({key:id+i,icon,name:goals.length>1?name+' '+ROMAN[i]:name,desc:goal+' '+desc,goal,value:Math.min(v,goal),done:v>=goal,reward:25*(i+1)*(goal>=100?2:1)}));}
 return out;
}
function unlockAchievements(state){
 const fresh=[];
 for(const a of achievements(state))if(a.done&&!state.achievements.includes(a.key)){state.achievements.push(a.key);state.gold+=a.reward;fresh.push(a);}
 return fresh;
}
/* Trainer an den Wegen */
const TRAINER_CLASSES=[
 {title:'Käfersammler',types:['Insekt'],names:['Paul','Linus','Mats','Jonte']},
 {title:'Anglerin',types:['Wasser'],names:['Marie','Tilda','Ronja','Ella']},
 {title:'Wanderer',types:null,names:['Erik','Jannis','Theo','Bastian']},
 {title:'Bergsteigerin',types:['Stein','Luft'],names:['Frida','Hanna','Kira','Luise']},
 {title:'Gärtner',types:['Natur'],names:['Oskar','Henri','Malte','Fiete']},
 {title:'Feuerspuckerin',types:['Feuer'],names:['Zoe','Nina','Leni','Mia']},
 {title:'Forscherin',types:null,names:['Ida','Clara','Wiebke','Romy']},
 {title:'Eisläufer',types:['Eis'],names:['Sven','Nils','Lasse','Ole']},
 {title:'Elektrikerin',types:['Elektro'],names:['Jule','Pia','Carla','Ina']},
 {title:'Vogelfreund',types:['Luft'],names:['Anton','Emil','Kalle','Moritz']}
];
const TRAINER_LINES=['Hey, du da! Unsere Blicke haben sich getroffen. Das heißt: Kampf!','Ich trainiere schon den ganzen Tag. Zeig mal, was du drauf hast!','Halt! Niemand kommt hier vorbei, ohne gegen mich zu kämpfen.','Endlich ein Gegner! Ich hab mich schon gelangweilt.','Meine Monster sind bereit. Sind deine es auch?'];
const POOL_BY_TYPE=t=>Object.keys(SPECIES).filter(id=>SPECIES[id].type===t&&!SPECIES[id].boss&&!SPECIES[id].fishOnly&&!SPECIES[id].starter);
function roadTrainer(t,level){
 const r=n=>((Math.imul(t.seed+n*7919,2654435761)>>>0)%100000)/100000;
 const cls=TRAINER_CLASSES[Math.floor(r(1)*TRAINER_CLASSES.length)];
 const size=1+Math.floor(r(2)*3),team=[];
 for(let i=0;i<size;i++){
  const type=cls.types?cls.types[Math.floor(r(10+i)*cls.types.length)]:TYPES[Math.floor(r(10+i)*TYPES.length)];
  const pool=POOL_BY_TYPE(type).filter(id=>!SPECIES[id].from||level>=14);
  team.push({species:pool[Math.floor(r(20+i)*pool.length)],level:Math.max(2,level+i-1)});
 }
 return {kind:'road',key:t.key,leader:cls.title+' '+cls.names[Math.floor(r(3)*cls.names.length)],title:cls.title,team,level,intro:TRAINER_LINES[Math.floor(r(4)*TRAINER_LINES.length)],reward:40+level*8,pal:{shirt:['#c9573f','#3f8fc9','#6fae4e','#d9a53f','#8a6ab8'][Math.floor(r(5)*5)],hair:['#3a2b26','#c0643f','#e1b65a','#5d4035'][Math.floor(r(6)*4)],skin:['#efc6a0','#c99673','#e2b893','#a8754f'][Math.floor(r(7)*4)],pants:'#3d3550',trim:'#e9e0b8',hat:r(8)<0.3?'#c8a05a':null}};
}
/* Team Nebelkralle */
const NEBEL_PAL={shirt:'#4a3a6a',trim:'#c9c9d8',hair:'#2a2230',skin:'#e2b893',pants:'#2a2230',hat:'#6a6a7a'};
function villain(kind,key,level){
 const T={
  grunt:{leader:'Nebelkralle-Rüpel',team:[['schattling',0],['kieselkatz',1]],intro:'Hehehe! Team Nebelkralle übernimmt diese Stadt. Verschwinde, oder ich mach dich nebelig!',reward:120},
  commander:{leader:'Kommandantin Vesna',team:[['mondflatter',1],['glutkeiler',2],['donnerigel',3]],intro:'Du bist also das Kind, das meine Rüpel verprügelt. Jetzt lernst du Team Nebelkralle richtig kennen!',reward:400},
  morgrim:{leader:'Nebelfürst Morgrim',team:[['schattling',2],['gletscherrobbe',3],['wellenhai',4],['glutdrak',5]],intro:'Ich wollte nur, dass das ganze Land im Nebel versinkt. Du kommst zu spät, '+'Held. Oder vielleicht … gerade richtig?',reward:1200}
 }[kind];
 return {kind,key,leader:T.leader,team:T.team.map(([species,plus])=>({species,level:level+plus})),level,intro:T.intro,reward:T.reward,pal:kind==='morgrim'?{...NEBEL_PAL,shirt:'#2a1a3a',hat:'#1a1a1a',trim:'#c9a6e8',beard:true}:kind==='commander'?{...NEBEL_PAL,hair:'#c9c9d8',shirt:'#5a2a4a',hat:null}:NEBEL_PAL};
}
/* Angeln */
const FISH={
 default:['flossling','flossling','teichkroet','sumpflurch','schleimschneck','blubbi','laternfisch'],
 Sumpf:['sumpflurch','sumpflurch','teichkroet','schleimschneck','flossling','laternfisch'],
 Schneefeld:['pingeis','flossling','flockenrobbe','pingeis','laternfisch'],
 'Höhle':['laternfisch','laternfisch','schleimschneck','flossling'],
 Frosthang:['pingeis','flossling','flockenrobbe','laternfisch']
};
function fishFor(area,level,random=Math.random){
 const pool=FISH[area]||FISH.default;let species=pool[Math.floor(random()*pool.length)];
 if(species==='laternfisch'&&random()<0.6)species='flossling';
 const evo=SPECIES[species].evolve;if(evo&&level>=evo.level&&random()<0.4)species=evo.into;
 return {species,level,shiny:random()<0.015};
}
/* Arenas: every town has a leader of one type with three monsters of that type */
const LEADERS=['Arenaleiterin Wilma','Arenaleiter Bosse','Arenaleiterin Juna','Arenaleiter Ferro','Arenaleiterin Kaja','Arenaleiter Lasse','Arenaleiterin Smilla','Arenaleiter Rune'];
function arenaFor(town,hash){
 const type=TYPES[Math.floor(hash(town.ci,town.cj,801)*TYPES.length)];
 const pool=Object.keys(SPECIES).filter(id=>SPECIES[id].type===type&&!SPECIES[id].boss);
 const base=pool.filter(id=>!SPECIES[id].from),evo=pool.filter(id=>SPECIES[id].from);
 const dist=Math.abs(town.x-111)+Math.abs(town.y-127),lvl=clamp(6+Math.floor(dist/20),6,75);
 const pickFrom=(list,i)=>list[Math.floor(hash(town.ci+i,town.cj,802)*list.length)%list.length];
 const team=[pickFrom(base,0),pickFrom(base,1),evo.length?pickFrom(evo,2):pickFrom(base,2)].map((id,i)=>({species:id,level:lvl+i*2}));
 return {key:'a'+town.ci+','+town.cj,type,leader:LEADERS[Math.floor(hash(town.ci,town.cj,803)*LEADERS.length)],town:town.label,team,level:lvl};
}
function addBadge(state,arena){if(state.badges.some(b=>b.key===arena.key))return false;state.badges.push({key:arena.key,type:arena.type,town:arena.town,leader:arena.leader,t:Date.now()});return true;}
function chestLoot(key,level){
 const h=[...key].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261);
 const items=['superpotion','superstone','revive','potion'];
 return {gold:40+level*6,items:{[items[h%items.length]]:1+(h>>3)%2,stone:2}};
}
function openChest(state,key,level){
 if(state.opened.includes(key))return null;
 const loot=chestLoot(key,level);state.opened.push(key);state.gold+=loot.gold;
 for(const [k,v] of Object.entries(loot.items)){if(k==='stone')state.stones=Math.min(99,state.stones+v);else state.items[k]=Math.min(99,state.items[k]+v);}
 return loot;
}
function visit(state,key){if(state.visited.includes(key))return false;state.visited.push(key);return true;}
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
 const it=ITEMS[item];if(!it)return false;
 if(it.kind==='status'){if(!mon.status||mon.hp<=0||(it.cures!=='all'&&it.cures!==mon.status))return false;delete mon.status;state.items[item]--;return true;}
 const max=maxHP(mon.species,mon.level);
 if(it.kind==='heal'){
  if(mon.hp<=0||mon.hp>=max)return false;
  mon.hp=Math.min(max,mon.hp+it.heal);
 }else if(item==='revive'){
  if(mon.hp>0)return false;
  mon.hp=Math.ceil(max/2);
 }else return false;
 state.items[item]--;return true;
}
/* Quests: each has a progress counter. Counters marked relative count from the moment the quest is accepted. */
const QUESTS=[
 {title:'Erste Kämpfe',giver:'ruben',need:3,relative:true,count:s=>s.wins,goal:'Gewinne Kämpfe gegen wilde Monster',offer:'Die wilden Monster rund um Sonnenruh sind munterer als sonst. Zeig mir, dass du und dein Partner zusammenhaltet: Gewinne drei Kämpfe!',done:'Ausgezeichnet! Ihr seid ein richtiges Team. Nimm das als Belohnung.',reward:{gold:60,items:{potion:2}}},
 {title:'Sammelfieber',giver:'ruben',need:4,count:s=>s.caught.length,goal:'Besitze verschiedene Monsterarten',offer:'Ein guter Abenteurer kennt viele Arten. Fange so viele verschiedene Monster, dass du vier Arten besitzt. Die Bestiarium-App auf deinem Handy hilft dir dabei.',done:'Vier Arten! Dein Monsterdex füllt sich. Diese Supersteine werden dir helfen.',reward:{gold:40,items:{superstone:3}}},
 {title:'Verwandlung',giver:'ruben',need:1,relative:true,count:s=>s.stats.evolutions,goal:'Lass ein Monster sich entwickeln',offer:'Manche Monster verwandeln sich, wenn sie stark genug werden. Trainiere ein Monster, bis es sich entwickelt. Starter schaffen das ab Level 9.',done:'Was für eine prächtige Verwandlung! Jetzt seid ihr bereit für etwas Großes.',reward:{gold:100,items:{superpotion:2}}},
 {title:'Schatten im Mooswald',giver:'ruben',need:1,relative:true,count:s=>s.stats.boss,goal:'Besiege den Schattenflaum im Mooswald',offer:'Seit Tagen liegt ein Schatten über dem Mooswald im Nordwesten. Folge dem Pfad nach Westen. Dort wartet der Schattenflaum. Heile dein Team vorher bei Lina!',done:'Der Mooswald ist wieder hell! Ganz Sonnenruh ist dir dankbar, Held.',reward:{gold:250,items:{revive:2}}},
 {title:'Monsterforscher',giver:'ruben',need:15,count:s=>s.caught.length,goal:'Besitze verschiedene Monsterarten',offer:'Weißt du, wie viele Monsterarten es inzwischen gibt? Ich habe gehört, im verschneiten Frosthang im Norden und in der heißen Glutsenke im Süden leben ganz neue Arten. Bring deinen Monsterdex auf 15 gefangene Arten!',done:'Fünfzehn Arten! Du bist ein echter Monsterforscher. Hier, die hast du dir verdient.',reward:{gold:300,items:{superstone:5,superpotion:2}}},
 {title:'Weltenbummler',giver:'ruben',need:3,count:s=>s.visited.length,goal:'Besuche fremde Dörfer oder Städte',offer:'Hinter den Grenzen unseres Tals geht die Welt immer weiter! Folge den Straßen und besuche drei andere Dörfer oder Städte.',done:'Drei neue Orte! Erzähl mir später mehr davon. Hier, für die nächste Reise.',reward:{gold:200,items:{potion:5,revive:2}}},
 {title:'Höhlenforscher',giver:'ruben',need:2,count:s=>s.opened.length,goal:'Öffne Schatztruhen in Höhlen',offer:'In den Bergen gibt es dunkle Höhlen. Man sagt, ganz hinten in jeder Höhle steht eine Schatztruhe. Öffne zwei davon!',done:'Du hast wirklich Mut! Mit dieser Ausrüstung kommst du überall hin.',reward:{gold:400,items:{superstone:5,superpotion:3}}},
 {title:'Ärger in der Stadt',giver:'ruben',need:3,relative:true,count:s=>s.stats.grunts,goal:'Besiege Rüpel von Team Nebelkralle in den Städten',offer:'Ich habe beunruhigende Nachrichten. Eine Bande namens <strong>Team Nebelkralle</strong> taucht in den Städten auf und bedroht die Leute. Ihre Rüpel stehen mitten auf den Plätzen. Jag drei von ihnen davon!',done:'Drei Rüpel weniger! Aber die Bande hat eine Anführerin. Sie soll sich in Bärenburg im Osten herumtreiben …',reward:{gold:300,items:{hyperpotion:3}}},
 {title:'Die Kommandantin',giver:'ruben',need:1,relative:true,count:s=>s.stats.commander,goal:'Besiege Kommandantin Vesna in Bärenburg',offer:'Kommandantin Vesna führt die Rüpel an. Man hat sie auf dem Marktplatz von <strong>Stadt Bärenburg</strong> östlich von hier gesehen. Sei vorsichtig, ihre Monster sind stark!',done:'Du hast Vesna besiegt! Sie hat verraten, wer hinter allem steckt: der Nebelfürst Morgrim. Er versteckt sich am Ende des alten Pfads im Mooswald …',reward:{gold:500,items:{revive:3}}},
 {title:'Der Nebelfürst',giver:'ruben',need:1,relative:true,count:s=>s.stats.morgrim,goal:'Besiege Nebelfürst Morgrim im Mooswald',offer:'Jetzt gilt es. Folge dem alten Pfad im Mooswald ganz nach Westen bis zu seinem Ende. Dort wartet der Nebelfürst Morgrim mit vier starken Monstern. Heile dein Team und nimm genug Tränke mit!',done:'Der Nebel lichtet sich! Team Nebelkralle ist geschlagen, und die Menschen in allen Städten feiern dich. Du bist ein wahrer Held, '+'aber die Welt ist groß. Es gibt noch viel zu entdecken!',reward:{gold:2000,items:{superpotion:5,superstone:5}}}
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
function storyStep(state){const q=questInfo(state);return !q.finished&&q.accepted&&!q.complete?q.index:-1;}
function bossActive(state){const q=questInfo(state);return !q.finished&&q.index===3&&q.accepted&&!q.complete;}
const fixed=[
 {x:117,y:124,species:'minzhopp',level:2},
 {x:103,y:124,species:'honigwirr',level:2},
 {x:122,y:134,species:'pilzknirps',level:3},
 {x:107,y:137,species:'mooskrabb',level:3},
 {x:111,y:110,species:'daemmerflaum',level:4}
];
const POOLS={
 Silberfluss:['teichkroet','teichkroet','schleimschneck','schleimschneck','honigwirr','minzhopp','mooskrabb','flockenrobbe','flossling','flossling','sumpflurch'],
 Mooswald:['pilzknirps','pilzknirps','mooskrabb','daemmerflaum','rankennatter','rankennatter','hornkaefer','glimmraupe','eichhorni','rindenbaer'],
 'Südwald':['pilzknirps','daemmerflaum','minzhopp','rankennatter','hornkaefer','hornkaefer','glimmraupe','glutferkel','eichhorni','florelle'],
 Ostweiden:['wolkenschaf','wolkenschaf','zitterigel','zitterigel','sturmfalke','kieselkatz','honigwirr','felsbrock','felsbock','sturmling'],
 Frosthang:['flockenrobbe','flockenrobbe','raureiffuchs','raureiffuchs','wolkenschaf','sturmfalke','kieselkatz','felsbrock','pingeis','pingeis','kristallis'],
 Glutsenke:['glutferkel','glutferkel','felsbrock','felsbrock','kieselkatz','hornkaefer','glimmraupe','zitterigel','magmolch','magmolch','sandskorp'],
 default:['honigwirr','minzhopp','mooskrabb','pilzknirps','glimmraupe','wolkenschaf','zitterigel','teichkroet','eichhorni','florelle','maulwurz'],
 Wiese:['honigwirr','minzhopp','wolkenschaf','glimmraupe','zitterigel','pilzknirps','teichkroet','kieselkatz','maulwurz','florelle'],
 Wald:['pilzknirps','rankennatter','hornkaefer','glimmraupe','minzhopp','daemmerflaum','pilzknirps','leafenn','eichhorni','eichhorni','rindenbaer'],
 Tannenwald:['daemmerflaum','sturmfalke','kieselkatz','pilzknirps','hornkaefer','raureiffuchs','rankennatter','eichhorni','rindenbaer','felsbock'],
 Schneefeld:['flockenrobbe','flockenrobbe','raureiffuchs','raureiffuchs','wolkenschaf','sturmfalke','felsbrock','pingeis','pingeis','kristallis'],
 'Wüste':['glutferkel','felsbrock','kieselkatz','hornkaefer','zitterigel','honigwirr','glutferkel','kaktling','kaktling','sandskorp','sandskorp'],
 Vulkanland:['glutferkel','glutferkel','glutferkel','felsbrock','kieselkatz','glutling','zitterigel','magmolch','magmolch','maulwurz'],
 Sumpf:['teichkroet','teichkroet','schleimschneck','schleimschneck','rankennatter','glimmraupe','pilzknirps','blubbi','sumpflurch','sumpflurch','flossling'],
 'Blütenwiese':['honigwirr','honigwirr','minzhopp','wolkenschaf','glimmraupe','leafenn','zitterigel','florelle','florelle','eichhorni'],
 Bergland:['felsbrock','kieselkatz','mooskrabb','sturmfalke','wolkenschaf','zitterigel','felsbrock','felsbock','felsbock','maulwurz','sturmling'],
 See:['teichkroet','schleimschneck','blubbi','flockenrobbe','flossling','flossling','sumpflurch','pingeis'],
 'Höhle':['felsbrock','kieselkatz','mooskrabb','daemmerflaum','zitterigel','schleimschneck','daemmerflaum','maulwurz','kristallis','kristallis']
};
function wilds(world,x0,y0,x1,y1,options={}){
 const RAIN=['teichkroet','schleimschneck','blubbi','teichkroet','sumpflurch','flossling'],STORM=['zitterigel','funkenfalter','zitterigel','donnerigel','sturmling','sturmling'];
 const result=[], used=new Set();
 const push=(x,y,species,level,extra)=>{
  const key=extra?.key||x+','+y;
  if(x<x0||x>x1||y<y0||y>y1||used.has(x+','+y)||!world.walk(x,y)||world.terrain(x,y)!==world.T.GRASS)return;
  const c=world.cell(x,y);if(c.settlement)return;
  used.add(x+','+y);result.push({key,x,y,species,level,biome:c.biome||null,...extra});
 };
 if(options.boss)push(BOSS.x,BOSS.y,BOSS.species,BOSS.level,{key:BOSS.key,boss:true});
 for(const mon of fixed)push(mon.x,mon.y,mon.species,mon.level);
 const gap=8;
 for(let by=Math.floor(y0/gap);by<=Math.floor(y1/gap);by++)for(let bx=Math.floor(x0/gap);bx<=Math.floor(x1/gap);bx++){
  if(world.hash(bx,by,71)<0.20)continue;
  const x=bx*gap+1+Math.floor(world.hash(bx,by,72)*6),y=by*gap+1+Math.floor(world.hash(bx,by,73)*6);
  const cave=world.isCave(x,y);
  const area=cave?'Höhle':world.isHome(x,y)?world.region(x,y):world.biome(x,y),pool=POOLS[area]||POOLS.default;
  let species=pool[Math.floor(world.hash(bx,by,74)*pool.length)];
  let ref={x,y};if(cave){const c=world.caveFromPoint(x,y);if(!c.entrance)continue;ref=c.entrance;}
  const distance=Math.abs(ref.x-world.START.x)+Math.abs(ref.y-world.START.y);
  const level=clamp(2+Math.floor(distance/24)+Math.floor(world.hash(bx,by,75)*3)+(cave?3:0),2,70);
  if(options.night&&!cave&&world.hash(bx,by,78)<0.4)species=NIGHT[Math.floor(world.hash(bx,by,79)*NIGHT.length)];
  else if(options.weather==='Regen'&&!cave&&world.hash(bx,by,80)<0.35)species=RAIN[Math.floor(world.hash(bx,by,81)*RAIN.length)];
  else if(options.weather==='Gewitter'&&!cave&&world.hash(bx,by,80)<0.4)species=STORM[Math.floor(world.hash(bx,by,81)*STORM.length)];
  if(species==='donnerigel'&&level<12)species='zitterigel';
  const evo=SPECIES[species].evolve;
  if(evo&&level>=evo.level&&world.hash(bx,by,76)<0.45)species=evo.into;
  const shiny=world.hash(bx,by,77+(options.shinySeed||0))<0.01;
  push(x,y,species,level,shiny?{shiny:true}:undefined);
 }
 return result;
}
const api={storyStep,roadTrainer,villain,fishFor,TRAINER_CLASSES,canUse,USABLE,HEALER_STOCK,isSpecies,achievements,unlockAchievements,CATCHABLE,TYPES,STATUS,NIGHT,learnset,newMoves,statusBeforeTurn,statusAfterTurn,arenaFor,addBadge,cleanName,message,flag,learnHealer,count,sum,STRONG,WEAK,POOLS,SPECIES,ORDER,STARTERS,WILD,ITEMS,QUESTS,BOSS,MAX_TEAM,REFILL,KEY,maxHP,threshold,creature,fresh,normalize,load,save,see,own,recruit,active,heal,gift,moves,effectiveness,strike,captureChance,gainXP,canEvolve,evolve,reward,buy,useItem,openChest,visit,chestLoot,questInfo,acceptQuest,completeQuest,bossActive,wilds};
root.MWMonsters=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
