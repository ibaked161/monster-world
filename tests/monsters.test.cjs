const assert=require('node:assert/strict');
const MW=require('../src/world.js'),M=require('../src/monsters.js');
const s=M.fresh();
M.recruit(s,'leafenn',3,()=>0); // deterministic nature for potion assertion
assert.deepEqual(s.caught,['leafenn']);
// shop
s.gold=100;assert.ok(M.buy(s,'potion',2));assert.equal(s.gold,70);assert.equal(s.items.potion,4);
assert.ok(!M.buy(s,'superstone',3),'too expensive');
assert.ok(M.buy(s,'stone',1));assert.equal(s.stones,11);
// items
const mon=s.team[0];mon.hp=5;assert.ok(M.useItem(s,'potion',mon));assert.equal(mon.hp,30);
assert.ok(!M.useItem(s,'revive',mon),'revive needs fainted');
mon.hp=0;s.items.revive=1;assert.ok(M.useItem(s,'revive',mon));assert.ok(mon.hp>0);
// evolution
M.gainXP(mon,5000);assert.ok(M.canEvolve(mon));
const r=M.evolve(s,mon);assert.equal(r.into,'hainfenn');assert.equal(mon.species,'hainfenn');assert.equal(M.moves(mon).length,4);assert.ok(M.moves(mon).some(m=>m.name==='Blütensturm'));
assert.equal(s.stats.evolutions,1);assert.ok(s.caught.includes('hainfenn'));
// quests
let q=M.questInfo(s);assert.equal(q.index,0);assert.ok(!q.accepted);
M.acceptQuest(s);s.wins+=3;q=M.questInfo(s);assert.ok(q.complete);
const gold=s.gold;M.completeQuest(s);assert.equal(s.gold,gold+60);assert.equal(s.quest.index,1);
s.quest={index:3,accepted:true,base:0};assert.ok(M.bossActive(s));
// boss spawn and capture rule
const boss=M.wilds(MW,70,90,90,110,{boss:true}).find(m=>m.boss);assert.ok(boss&&MW.walk(boss.x,boss.y));
assert.equal(M.captureChance(M.creature('schattenflaum',12,0)),0);
assert.ok(!M.wilds(MW,70,90,90,110).some(m=>m.boss));
// save migration from 0.2 format keeps roster and adds new fields
const old={version:1,nextId:3,stones:4,team:[{id:1,species:'blubbi',level:5,hp:20,xp:3},{id:2,species:'honigwirr',level:2,hp:10,xp:0}],reserve:[],activeId:1,wins:7};
const n=M.normalize(JSON.parse(JSON.stringify(old)));
assert.equal(n.team.length,2);assert.equal(n.wins,7);assert.equal(n.gold,30);assert.deepEqual(n.caught.sort(),['blubbi','honigwirr']);
// every species has a sprite and NPCs are reachable
const fs=require('node:fs');for(const id of M.ORDER)assert.ok(fs.existsSync(M.SPECIES[id].atlas===undefined?'assets/monsters/'+id+'.png':'assets/monster-atlases/exp-'+M.SPECIES[id].atlas+((M.SPECIES[id].atlas===36||M.SPECIES[id].atlas===37||M.SPECIES[id].atlas===38||M.SPECIES[id].atlas===39||M.SPECIES[id].atlas===40||M.SPECIES[id].atlas===41)?'.webp':'.png')),id);
for(const npc of MW.npcs)assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>MW.path(MW.START.x,MW.START.y,npc.x+dx,npc.y+dy)),npc.id);
// status effects
const a=M.creature('glutling',10,90),b=M.creature('leafenn',10,91);
M.strike(a,b,{name:'Glimmfunke',type:'Feuer',power:9,status:'burn',chance:1},()=>0.5);assert.equal(b.status,'burn');
const before=b.hp;M.statusAfterTurn(b);assert.ok(b.hp<before);
const ice=M.creature('flockenrobbe',10,92);ice.status='freeze';assert.ok(M.statusBeforeTurn(ice,()=>0.9).skip);assert.ok(!M.statusBeforeTurn(ice,()=>0.1).skip);assert.equal(ice.status,undefined);
s.items.antidote=1;b.hp=10;assert.ok(M.useItem(s,'antidote',b));assert.equal(b.status,undefined);
// arenas
const MWw=require('../src/world.js');let town=null;for(let j=-8;j<8&&!town;j++)for(let i=-8;i<8&&!town;i++){const t=MWw.settlement(i,j);if(t&&t.town)town=t}
const arena=M.arenaFor(town,MWw.hash);assert.equal(arena.team.length,3);assert.ok(arena.team.every(m=>M.SPECIES[m.species].type===arena.type));
assert.ok(M.addBadge(s,arena));assert.ok(!M.addBadge(s,arena));
// night and shiny spawns
const night=M.wilds(MWw,-400,-400,400,400,{night:true});assert.ok(night.some(m=>m.species==='schattling'||m.species==='mondflatter'));
assert.ok(night.some(m=>m.shiny));
assert.equal(M.normalize(JSON.parse(JSON.stringify({...s,team:[{id:5,species:'blubbi',level:3,hp:10,xp:0,shiny:true,status:'poison'}]}))).team[0].shiny,true);
// achievements unlock once and pay out
const st2=M.fresh();st2.stats.catches=12;const g0=st2.gold;const got=M.unlockAchievements(st2);
assert.ok(got.some(a=>a.key==='catch0')&&got.some(a=>a.key==='catch1'));assert.ok(st2.gold>g0);assert.equal(M.unlockAchievements(st2).length,0);
assert.equal(M.normalize(JSON.parse(JSON.stringify({...st2,trades:[{code:'ABC234',mon:{species:'blubbi',level:4},t:1}],cloudCode:'ABCD-EFGH-JKLM-NP23'}))).trades[0].code,'ABC234');
// hostile save data is cleaned
const evil=M.normalize({version:1,team:[{id:1,species:'constructor',level:5},{id:2,species:'__proto__',level:5},{id:3,species:'blubbi',level:5,hp:5,xp:0}],fought:JSON.parse('{"__proto__":5,"toString":3,"blubbi":2}'),caught:['hasOwnProperty','blubbi'],hero:{name:'<script>x',gender:'m'}});
assert.deepEqual(evil.team.map(m=>m.species),['blubbi']);assert.deepEqual(Object.keys(evil.fought),['blubbi']);assert.ok(!evil.caught.includes('hasOwnProperty'));assert.ok(!/[<>]/.test(evil.hero.name));
// specific status items
const st3=M.fresh(),pm=M.creature('blubbi',5,7);pm.status='burn';st3.items.poisonheal=1;st3.items.burnheal=1;
assert.ok(!M.canUse('poisonheal',pm));assert.ok(!M.useItem(st3,'poisonheal',pm));assert.ok(M.useItem(st3,'burnheal',pm));assert.equal(pm.status,undefined);
pm.hp=10;st3.items.hyperpotion=1;assert.ok(M.useItem(st3,'hyperpotion',pm));assert.equal(pm.hp,Math.min(70,M.maxHP('blubbi',5)));
st3.gold=100;assert.ok(M.buy(st3,'iceheal',5));assert.equal(st3.items.iceheal,5);
console.log('Monster tests passed: status items, hostile saves, achievements, trades/cloud state, learnsets, status effects, arenas, night/shiny spawns, shop, items, evolution, quests, boss, save migration, sprites, NPC access.');

// Reittiere
{
  const Mx=require('../src/monsters.js');
  const st={team:[{species:'hainfenn',hp:10},{species:'wellenhai',hp:0},{species:'sturmfalke',hp:5}],badges:[1,2,3]};
  const m=Mx.mountsOf(st);
  if(!m.land||m.swim||!m.fly||m.flyUnlocked)throw new Error('mountsOf falsch');
  st.badges.push(4);if(!Mx.mountsOf(st).flyUnlocked)throw new Error('Fliegen ab 4 Orden');
  const legacyMounts=new Set(['rindenbaer','felsbock','raureiffuchs','kieselkatz','sturmfalke','mondflatter','glutgeier','fackelfant','schaumrochen','obsidianeule','mondkauz','hagelhirsch','reifpanda','algenhund','sonnenphoenix','felswyvern','polarwyrm','donnerrabe','mw170','mw260','mw261','mw265','mw286','mw293','mw323','mw353','mw356','mw358','mw360','mw361','mw362','mw363']);
  for(const id of ["mw377","mw381","mw389","mw398","mw401","mw411","mw421","mw441","mw454","mw463","mw467","mx0803","mx0003","mx0013","mx0206","mx0207","mx0208","mx0211","mx0303","mx0312"])legacyMounts.add(id);
  for(const k in Mx.MOUNTS)for(const id of Mx.MOUNTS[k])if(!Mx.SPECIES[id]||(Mx.SPECIES[id].evolve&&!legacyMounts.has(id)))throw new Error('Reittier nicht final: '+id);
  console.log('Reittiere ok');
}

// Wesen, Freundschaft, Kopfgeld
{
  const Mx=require('../src/monsters.js');
  const st=Mx.normalize({version:1,team:[{id:1,species:'hainfenn',level:20,hp:50,xp:0}]});
  const m=st.team[0];
  if(!Mx.NATURES[m.nature]||m.friend!==30)throw new Error('Wesen/Freundschaft fehlen');
  const again=Mx.normalize(JSON.parse(JSON.stringify(st)));if(again.team[0].nature!==m.nature)throw new Error('Wesen nicht stabil');
  m.friend=195;const up=Mx.befriend(m,5);if(up!==4||!Mx.moves(m).some(x=>x.special))throw new Error('Freundschafts-Attacke fehlt');
  m.friend=999;if(Mx.normalize({version:1,team:[m]}).team[0].friend!==255)throw new Error('Freundschaft nicht begrenzt');
  const town={key:'t1',label:'Testdorf',x:500,y:500};
  const offers=Mx.bountyOffers(st,town,100,h=>({x:510+h%5,y:520,level:10}));
  if(offers.length!==3)throw new Error('3 Aushänge erwartet');
  for(const o of offers)Mx.acceptBounty(st,o);
  if(st.bounties.length!==3||Mx.acceptBounty(st,{...offers[0],key:'x'}))throw new Error('Limit');
  const g=st.gold,b=Mx.completeBounty(st,offers[0].key);
  if(!b||st.gold!==g+b.reward||st.bounties.length!==2||st.stats.bounties!==1)throw new Error('Belohnung');
  if(Mx.bountyOffers(st,town,100,h=>({x:1,y:1,level:5})).length!==2)throw new Error('erledigte Aushänge');
  const re=Mx.normalize(JSON.parse(JSON.stringify(st)));if(re.bounties.length!==2||re.bountyDone.length!==1)throw new Error('Speichern');
  console.log('Wesen/Kopfgeld ok');
}



// Händler, Eier, Fotoaufträge
{
  const Mx=require('../src/monsters.js');
  const st=Mx.normalize({version:1,gold:5000,team:[{id:1,species:'hainfenn',level:20,hp:50,xp:0}],seen:['hainfenn','blubbon']});
  if(!Mx.buyEgg(st)||st.gold!==5000-Mx.EGG_PRICE||st.eggs.length!==1)throw new Error('Ei kaufen');
  let h=[];for(let i=0;i<Mx.EGG_STEPS;i++)h=h.concat(Mx.eggStep(st));
  if(h.length!==1||st.eggs.length||h[0].level!==5||![...st.team,...st.reserve].includes(h[0]))throw new Error('Ei schlüpfen');
  const m=st.team[0];st.items.sternbonbon=1;if(!Mx.useItem(st,'sternbonbon',m)||m.level!==21||m.hp!==Mx.maxHP(m.species,21))throw new Error('Sternbonbon');
  const jobs=Mx.photoJobs(st,500);if(jobs.length!==3)throw new Error('3 Fotoaufträge');
  if(!Mx.photoFits(jobs[0],{species:[jobs[0].species]})||Mx.photoFits(jobs[0],{species:[]}))throw new Error('Foto prüfen');
  const g=st.gold;Mx.completePhotoJob(st,jobs[0]);if(st.gold!==g+jobs[0].reward||Mx.completePhotoJob(st,jobs[0]))throw new Error('Fotolohn');
  if(!Mx.photoJobs(st,500)[0].done)throw new Error('erledigt');
  if(Mx.ITEMS.sternbonbon.secret!==true)throw new Error('geheim');
  console.log('Händler/Eier/Fotos ok');
}

// Monster-Box
{
  const Mx=require('../src/monsters.js');
  const mk=(id,sp,hp=10)=>({id,species:sp,level:10,hp,xp:0});
  const st=Mx.normalize({version:1,team:[mk(1,'hainfenn'),mk(2,'blubbon')],reserve:[mk(3,'glutling'),mk(4,'pingeis')],activeId:1});
  if(!Mx.boxSwap(st,1,4)||st.team[0].id!==4||st.reserve[0].id!==1||st.activeId!==4)throw new Error('Tauschen');
  if(!Mx.boxWithdraw(st,3)||st.team.length!==3)throw new Error('Ins Team');
  if(!Mx.boxMove(st,3,-1)||st.team[1].id!==3)throw new Error('Reihenfolge');
  if(!Mx.boxDeposit(st,2)||st.reserve.length!==2)throw new Error('In die Box');
  if(!Mx.boxRelease(st,1)||Mx.findMon(st,1))throw new Error('Freilassen');
  const one=Mx.normalize({version:1,team:[mk(9,'hainfenn')]});if(Mx.boxRelease(one,9)||Mx.boxDeposit(one,9))throw new Error('letztes Monster');
  console.log('Monster-Box ok');
}

// Anführer = Platz 1, Favoriten
{
  const Mx=require('../src/monsters.js');
  const mk=(id,sp,hp=10)=>({id,species:sp,level:10,hp,xp:0});
  const st=Mx.normalize({version:1,team:[mk(1,'hainfenn'),mk(2,'blubbon'),mk(3,'glutling')],reserve:[mk(4,'pingeis')],activeId:1});
  Mx.makeLeader(st,3);if(st.team[0].id!==3||st.activeId!==3)throw new Error('Anführer');
  Mx.boxMove(st,3,1);if(st.activeId!==st.team[0].id)throw new Error('Anführer nach Verschieben');
  Mx.toggleFav(st,4);const re=Mx.normalize(JSON.parse(JSON.stringify(st)));if(re.reserve[0].fav!==true)throw new Error('Favorit speichern');
  Mx.toggleFav(st,4);if(st.reserve[0].fav)throw new Error('Favorit entfernen');
  console.log('Anführer/Favoriten ok');
}
{ // Nachrichten-Aufträge
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,team:[{id:1,species:'hainfenn',level:5,hp:20,xp:0}]});
 const q=M.mqEnsure(st);assert.ok(q&&st.messages.some(m=>m.id===q.id));assert.equal(M.mqClaim(st),null);
 st.stats.catches+=q.goal;const g=st.gold,r=M.mqClaim(st);assert.ok(r&&st.gold>g&&st.mquest.n===1);
 assert.ok(st.messages.find(m=>m.id===q.id).done);const re=M.normalize(JSON.parse(JSON.stringify(st)));assert.equal(re.mquest.n,1);assert.ok(re.messages.find(m=>m.id===q.id).done);
 console.log('Message quests OK');
}
{ // Neben-Aufträge von NPCs
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,wins:3,team:[{id:1,species:'hainfenn',level:15,hp:40,xp:0}]});
 let o=null,seed=0;for(;seed<500&&!o;seed++)o=M.sqOffer(st,seed,'Anna');assert.ok(o,'some NPC offers a quest');
 assert.ok(M.sqAccept(st,o));assert.equal(M.sqOffer(st,seed-1,'Anna'),null,'same NPC not twice a day');assert.ok(!M.sqAccept(st,o));
 const q=st.sideQuests[0];assert.ok(st.messages.some(m=>m.id===q.id));assert.equal(M.questClaim(st,q.id),null);
 const re=M.normalize(JSON.parse(JSON.stringify(st)));assert.equal(re.sideQuests.length,1);assert.equal(re.sqTaken.length,1);
 q.base-=q.goal;assert.ok(M.readyQuests(st).some(x=>x.id===q.id));
 const g=st.gold;assert.ok(M.questClaim(st,q.id)&&st.gold===g+q.gold&&!st.sideQuests.length);
 console.log('Side quests OK');
}
{ // Hauptaufgabe per Nachricht abgeben
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,wins:1,team:[{id:1,species:'hainfenn',level:15,hp:40,xp:0}]});
 assert.equal(M.storyEnsure(st),null,'nothing before accepting at Ruben');
 M.acceptQuest(st);const id=M.storyEnsure(st);assert.ok(st.messages.some(m=>m.id===id));
 assert.equal(M.questClaim(st,id),null);st.wins+=3;assert.ok(M.questProgress(st,id).done);
 const g=st.gold,r=M.questClaim(st,id);assert.ok(r&&st.gold>g&&st.quest.index===1&&st.quest.accepted);
 assert.ok(st.messages.find(m=>m.id===id).done&&st.messages.some(m=>m.id==='story1'));
 M.completeQuest(st);// angenommen: bei Ruben abgegeben, wenn erfüllt
 st.caught=['a','b','c','d'];M.completeQuest(st);M.acceptQuest(st);M.storyEnsure(st);assert.ok(st.messages.find(m=>m.id==='story1').done);
 console.log('Story via messages OK');
}
{ // Nachrichten löschen
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,wins:1,team:[{id:1,species:'hainfenn',level:15,hp:40,xp:0}]});
 M.message(st,'hi','Tom','Hallo','Text');const q=M.mqEnsure(st);
 assert.equal(M.deleteMessages(st,['hi',q.id]),1);assert.ok(!st.messages.some(m=>m.id==='hi')&&st.messages.some(m=>m.id===q.id));
 assert.equal(M.message(st,'hi','Tom','Hallo','Text'),false,'deleted message does not come back');
 assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(st))).msgDeleted,['hi']);
 console.log('Delete messages OK');
}
{ // Gerüchte
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,wins:3,team:[{id:1,species:'hainfenn',level:15,hp:40,xp:0}]});
 const place=h=>({x:600+(h%40),y:600,level:10});
 assert.equal(M.rumorOffer(st,1,{x:115,y:130,label:'Nah'},place),null,'no rumors near the start');
 let r=null;for(let i=0;i<300&&!r;i++)r=M.rumorOffer(st,i*7919,{x:600,y:600,label:'Fern'},place);
 assert.ok(r&&(M.SPECIES[r.species].legendary||M.SPECIES[r.species].elite)&&r.level>=(M.SPECIES[r.species].minLevel||1));
 assert.ok(M.rumorAccept(st,r));assert.equal(M.normalize(JSON.parse(JSON.stringify(st))).rumors.length,1);
 assert.ok(M.rumorDone(st,r.key));assert.equal(st.rumors.length,0);
 console.log('Rumors OK');
}
{ // Max-Level 250
 const assert=require('assert'),M=require('../src/monsters.js');
 assert.equal(M.MAX_LEVEL,250);
 const st=M.normalize({version:1,team:[{id:1,species:'hainfenn',level:180,hp:999,xp:0}]});assert.equal(st.team[0].level,180);
 const mon=st.team[0];mon.level=99;for(let i=0;i<400;i++)M.gainXP(mon,100000);assert.equal(mon.level,250);
 assert.ok(M.normalize({version:1,team:[{id:1,species:'hainfenn',level:999,hp:1,xp:0}]}).team[0].level===250);
 console.log('Level 250 OK');
}
{ // Nester
 const assert=require('assert'),MW=require('../src/world.js'),M=require('../src/monsters.js');
 const day=20000,ns=M.nestsIn(MW,-300,-300,700,700,day);assert.ok(ns.length>3);
 const n=ns.find(x=>M.wilds(MW,x.x-6,x.y-6,x.x+6,x.y+6,{day}).filter(m=>m.nest===x.key).length>=3);assert.ok(n,'a nest has a group');
 const g=M.wilds(MW,n.x-6,n.y-6,n.x+6,n.y+6,{day}).filter(m=>m.nest===n.key);assert.ok(g.some(m=>m.alpha));
 assert.notDeepEqual(M.nestsIn(MW,-300,-300,700,700,day+1).map(x=>x.key+x.x),ns.map(x=>x.key+x.x));
 console.log('Nests OK');
}
{ // Sternschnuppen
 const assert=require('assert'),M=require('../src/monsters.js');
 const sp=M.spaceWild(30);assert.ok(sp&&M.SPECIES[sp]);
 const st=M.normalize({version:1,team:[{id:1,species:'hainfenn',level:5,hp:20,xp:0}],items:{sternsplitter:4}});
 assert.ok(!M.starEgg(st));st.items.sternsplitter=6;assert.ok(M.starEgg(st));assert.equal(st.items.sternsplitter,1);assert.equal(st.eggs.length,1);
 assert.equal(M.normalize(JSON.parse(JSON.stringify(st))).items.sternsplitter,1);
 console.log('Meteors OK');
}
{ // Rivale
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,wins:1,team:[{id:1,species:'hainfenn',level:20,hp:40,xp:0}]});
 assert.equal(M.rivalDue(st),null);st.wins=5;const d=M.rivalDue(st);assert.equal(d.ch,0);
 const t=M.rivalTrainer(st,d);assert.equal(t.team.length,2);assert.ok(t.team.some(m=>m.level>=21));
 M.rivalBeaten(st,t);assert.equal(st.rival.ch,1);assert.equal(M.rivalDue(st),null,'cooldown');
 assert.equal(M.normalize(JSON.parse(JSON.stringify(st))).rival.ch,1);
 console.log('Rival OK');
}
{ // Zuhause
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,gold:30000,team:[{id:1,species:'hainfenn',level:20,hp:40,xp:0}],reserve:[{id:2,species:'blubbi',level:5,hp:10,xp:0}]});
 assert.ok(M.homeBuy(st)&&st.home.level===1&&st.home.beds.length===2);
 assert.ok(M.homePlant(st,0,'rotbeere'));assert.equal(M.homeHarvest(st,0),null);st.home.beds[0].t=0;assert.ok(M.homeHarvest(st,0));
 assert.ok(M.homeToggleResident(st,2));assert.ok(!M.homeToggleResident(st,1),'team mons cannot move in');
 const spot=[[5,1],[6,2],[7,1]].find(([x,y])=>M.homeFree(st,x,y));assert.ok(M.homeDecoBuy(st,'bank',...spot));
 const re=M.normalize(JSON.parse(JSON.stringify(st)));assert.equal(re.home.level,1);assert.equal(re.home.deco.length,1);assert.deepEqual(re.home.residents,[2]);
 console.log('Home OK');
}
{ // Tagesbonus
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,team:[{id:1,species:'hainfenn',level:5,hp:20,xp:0}]});
 for(let d=0;d<7;d++){const r=M.dailyClaim(st,500+d,()=>.5);assert.equal(r.index,d);assert.equal(M.dailyClaim(st,500+d),null);}
 assert.equal(st.daily.streak,7);assert.ok(st.eggs.length===1);
 assert.equal(M.dailyStatus(st,509).index,0,'missed day resets');
 assert.equal(M.normalize(JSON.parse(JSON.stringify(st))).daily.streak,7);
 console.log('Daily bonus OK');
}
{ // Feld-Fähigkeiten
 const assert=require('assert'),M=require('../src/monsters.js'),MW=require('../src/world.js');
 const s=MW.secretsIn(-200,-200,400,400)[0];assert.ok(s);assert.equal(MW.cell(s.x,s.y-1).object,'obst');assert.ok(!MW.walk(s.x,s.y-1));
 const st=M.normalize({version:1,team:[{id:1,species:'glutling',level:14,hp:20,xp:0}]});
 assert.ok(M.fieldHelper(st,'burn'));assert.equal(M.fieldHelper(st,'cut'),null);st.team[0].level=5;assert.equal(M.fieldHelper(st,'burn'),null,'level gate');
 assert.ok(M.fieldClear(st,s.id));MW.setClearedSecrets(st.cleared);assert.ok(MW.walk(s.x,s.y-1));MW.setClearedSecrets([]);
 assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(st))).cleared,[s.id]);
 assert.ok(M.chestLoot('sec:'+s.id,20).gold>=430);
 console.log('Field abilities OK');
}
{ // Ankauf
 const assert=require('assert'),M=require('../src/monsters.js');
 const st=M.normalize({version:1,team:[{id:1,species:'hainfenn',level:5,hp:20,xp:0}],reserve:[{id:2,species:'blubbi',level:10,hp:10,xp:0},{id:3,species:'blubbi',level:10,hp:10,xp:0,fav:true}]});
 const p=M.sellPrice(st.reserve[0]);assert.ok(p>0&&M.sellPrice({...st.reserve[0],level:50})>p&&M.sellPrice({...st.reserve[0],shiny:true})>p);
 assert.equal(M.sellMon(st,1),0,'team not sellable');assert.equal(M.sellMon(st,3),0,'favorite protected');
 const g=st.gold;assert.equal(M.sellMon(st,2),p);assert.equal(st.gold,g+p);assert.equal(st.reserve.length,1);
 console.log('Selling OK');
}
{ // Fangchance: auch hohe Level mit wenig KP gut fangbar
 const assert=require('assert'),M=require('../src/monsters.js');
 const low={species:'blubbi',level:45,hp:1};assert.ok(M.captureChance(low)>=.5,'low HP lv45 should be catchable');
 const full={species:'blubbi',level:45,hp:M.maxHP('blubbi',45)};assert.ok(M.captureChance(full)<=.15);
 console.log('Catch chance OK');
}
