'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const W=require('../src/world'),F=require('../src/world-frontiers'),M=require('../src/monsters'),I=require('../src/interiors');
require('../src/world-adventure');
const now=Date.now();
const s=M.fresh();assert.deepEqual(s.frontiers,F.fresh());
const old=JSON.parse(JSON.stringify(s));delete old.frontiers;
assert.deepEqual(M.normalize(old).frontiers,F.fresh());
// Portals use only registered catchable Weedmons and real, pathable room layouts.
for(const kind of F.KINDS){
 const st=M.fresh();st.team=[M.creature('leafenn',20,1),M.creature('blubbi',18,2)];st.team[0].hp=1;
 const p=F.makePortal(st,140,130,kind,now,M,20,()=>.2);
 assert.ok(p&&F.validPortal(p,M));assert.equal(F.makePortal(st,141,130,kind,now,M,20),null);
 assert.ok(F.enter(st,now));
 let room=F.room(p);
 const guards=room.entities.filter(e=>e.action==='riftguard');
 assert.equal(guards.length,2);
 for(const e of [...guards,room.entities.find(e=>e.action==='exit')])assert.ok(I.pathTo(room,room.spawn,e)!==null,kind+' required reachable');
 assert.equal(F.claim(st,p.serial,M),null,'cannot claim before guards');
 assert.equal(F.guardResult(st,p.serial+1,0,'win'),false);
 assert.equal(F.guardResult(st,p.serial,0,'flee'),false);
 assert.ok(F.guardResult(st,p.serial,0,'capture'));assert.equal(F.guardResult(st,p.serial,0,'win'),false);
 room=F.room(p);
 assert.ok(!room.entities.some(e=>e.action==='riftguard'&&e.slot===0));
 if(kind==='echo')assert.ok(I.walk(room,4,4)&&!I.walk(room,10,4));
 if(kind==='chrono'){
  const before=st.team[0].hp;assert.ok(F.healCrystal(st,p.serial,0,M));assert.ok(st.team[0].hp>before);
  assert.equal(F.healCrystal(st,p.serial,0,M),false);
 }
 const restored=M.normalize(JSON.parse(JSON.stringify(st)));assert.deepEqual(restored.frontiers,st.frontiers);
 assert.ok(F.guardResult(restored,p.serial,1,'win'));
 assert.equal(F.room(restored.frontiers.portal).entities.filter(e=>e.action==='riftguard').length,0);
 const core=F.room(restored.frontiers.portal).entities.find(e=>e.action==='riftcore');
 assert.ok(I.pathTo(F.room(restored.frontiers.portal),room.spawn,core)!==null);
 const gold=restored.gold,prize=F.claim(restored,p.serial,M);
 assert.ok(prize&&restored.gold===gold+prize.gold&&restored.items.superstone===2&&restored.items.sternsplitter===2);
 assert.equal(F.claim(restored,p.serial,M),null);assert.equal(restored.frontiers.rifts,1);
 assert.ok(!F.expirePortal(restored,now+99999999),'no expiry trapping a player inside');
 F.leave(restored,now+1000);assert.equal(restored.frontiers.portal,null);
 assert.ok(restored.frontiers.riftNext>now);
}
const expired=M.fresh();F.makePortal(expired,140,130,'echo',now,M,15);
assert.ok(F.expirePortal(expired,now+480001));assert.equal(expired.frontiers.portal,null);
const bad=M.normalize({...s,frontiers:{version:1,villages:{bad:2,'s1,2':1,'s4,5':5},portal:{kind:'fake'},huntersWon:-5}});
assert.deepEqual(bad.frontiers.villages,{'s1,2':1});assert.equal(bad.frontiers.portal,null);
assert.equal(bad.frontiers.huntersWon,0);
// A new player is never pursued. The same reputation produces harder but
// bounded teams, with cooldowns surviving a save and a hunter result.
assert.equal(F.fame(s).rank,0);assert.equal(F.newHunter(s,now,M),null);
for(const [level,wins,rank] of [[12,25,1],[25,70,2],[250,200,3]]){
 const st=M.fresh();st.wins=wins;st.team=[M.creature('hainfenn',level,1),M.creature('glutdrak',level,2),M.creature('blubbon',level,3)];
 assert.equal(F.fame(st).rank,rank);
 assert.ok(F.hunterDue(st,now,()=>0));const tr=F.newHunter(st,now,M,()=>.1);
 assert.ok(tr&&tr.kind==='hunter');assert.ok(tr.team.length<=4&&tr.team.length>=2);
 assert.ok(tr.team.every(m=>M.SPECIES[m.species]&&m.level<=M.MAX_LEVEL&&m.level>=level-1));
 assert.equal(F.newHunter(st,now,M),null);assert.equal(F.hunterDue(st,now,()=>0),false);
 F.hunterResult(st,'win',now);assert.equal(st.frontiers.huntersWon,1);
 const r=M.normalize(JSON.parse(JSON.stringify(st)));assert.deepEqual(r.frontiers,st.frontiers);
}
// Upgrade ten independent villages, preserving every historical building,
// healer entrance and road. Every physical addition is a real solid house
// with an accessible entrance and a matching settlement cell.
const villages=[],cities=[];
for(let cj=-5;cj<=5&&villages.length<10;cj++)for(let ci=-5;ci<=5&&villages.length<10;ci++){
 const v=W.settlement(ci,cj);if(v&&!v.town)villages.push(v);else if(v)cities.push(v);
}
assert.equal(villages.length,10);const first=villages[0],poor=M.fresh();assert.equal(F.contribute(poor,first),null);
const st=M.fresh();st.gold=30000;Object.assign(st.adventure.materials,{wood:200,ore:200,shell:200});
for(const v of villages){const gold=st.gold;assert.equal(F.contribute(st,v),1);assert.equal(st.gold,gold-250);}
assert.ok(W.setVillageStages(st.frontiers.villages));
for(const old of villages){
 const g=W.settlement(old.ci,old.cj);assert.equal(g.grown,1);assert.equal(g.town,false);assert.equal(g.houses.length,old.houses.length+2);assert.equal(g.npcs.length,old.npcs.length+2);
 assert.deepEqual(g.houses.slice(0,old.houses.length),old.houses);
 assert.deepEqual(g.roads,old.roads);assert.ok(F.contribute(st,g)===2);
}
assert.equal(F.villageCount(st),10);assert.ok(W.setVillageStages(st.frontiers.villages));
for(const old of villages){
 const g=W.settlement(old.ci,old.cj);assert.equal(g.grown,2);assert.ok(g.town);assert.equal(g.houses.length,old.houses.length+4);
 assert.deepEqual(g.houses.slice(0,old.houses.length),old.houses);
 assert.ok(g.houses.some(h=>h.kind==='arena')&&g.houses.some(h=>h.kind==='collector'));
 assert.equal(F.contribute(st,g),null);
 for(const b of g.houses.slice(old.houses.length)){
  for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){assert.equal(W.cell(x,y).house,b);assert.equal(W.walk(x,y),false);}
  assert.ok(W.walk(b.door.x,b.door.y),'door '+g.key+' '+b.kind);
  assert.ok(W.path(g.houses[0].door.x,g.houses[0].door.y,b.door.x,b.door.y)!==null,'reachable new building '+g.key+' '+b.kind);
 }
}
for(const c of cities){const same=W.settlement(c.ci,c.cj);assert.deepEqual(same.houses,c.houses);assert.equal(F.villageInfo(st,same),null);}
assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(st))).frontiers,st.frontiers);
assert.equal(W.setVillageStages(st.frontiers.villages),false);W.setVillageStages({});
for(const v of villages)assert.deepEqual(W.settlement(v.ci,v.cj).houses,v.houses);
// Verify the packed source art is a six-cell lossless transparent WebP atlas.
const buf=fs.readFileSync('assets/frontiers/props-v1.webp');assert.equal(buf.toString('ascii',0,4),'RIFF');assert.equal(buf.toString('ascii',8,12),'WEBP');let found=false;
for(let off=12;off+8<=buf.length;){const n=buf.readUInt32LE(off+4);if(buf.toString('ascii',off,off+4)==='VP8L'){const bits=buf.readUInt32LE(off+9);assert.equal(1+(bits&0x3fff),576);assert.equal(1+((bits>>>14)&0x3fff),384);assert.equal((bits>>>28)&1,1);found=true;}off+=8+n+(n%2);}
assert.ok(found);
console.log('Three persistent, walkable parallel worlds, one-time rewards, scalable hunters and 10 physically expandable villages verified.');
