'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../src/monsters'),S=require('../src/world-shadow'),I=require('../src/interiors'),W=require('../src/world'),N=require('../src/expansion-mythical'),manifest=require('../assets/monster-hd/manifest.json');
const ids=Object.keys(N).slice(0,8),set=new Set(Object.keys(N));
assert.equal(M.ORDER.length,3594);assert.equal(M.CATCHABLE,3593);assert.equal(M.LEGENDARY.length,138);assert.equal(M.ELITE.length,280);assert.deepEqual(M.MYTHICAL.slice(0,8),ids);assert.equal(new Set(ids.map(id=>N[id].type)).size,8);
assert.deepEqual(M.ORDER.slice(3436,3444),ids);assert.equal(new Set(M.ORDER.map(id=>M.SPECIES[id].name)).size,M.ORDER.length);
assert.deepEqual(manifest.ids.slice(3024,3032),ids);assert.deepEqual(manifest.batches.find(b=>b.startSheet===126),{startSheet:126,offset:3024,count:8});assert.equal(manifest.ids.length,3594);assert.equal(manifest.newArtCount,528);
const images=[],ctx={MWMonsters:M,Image:function(){images.push(this)},document:{querySelectorAll:()=>[]}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/monster-art.js','utf8'),ctx);const art=ctx.MWMonsterArt;
const ordinary=new Set(Object.values(M.POOLS).flat());
for(const [i,id] of ids.entries()){
 const sp=N[id];assert.ok(sp.mythical&&!sp.legendary&&!sp.elite&&!sp.boss&&!sp.from&&!sp.evolve);assert.equal(sp.minLevel,100);assert.ok(sp.dex&&sp.move&&sp.attack>=35&&sp.power>40);
 assert.ok(!ordinary.has(id)&&!M.WILD.includes(id)&&!manifest.legacyPendingIds.includes(id)&&!M.LEGENDARY.includes(id));
 assert.equal(art.hdSlot(id).sheet,126);assert.equal(art.hdSlot(id).tile,i);assert.equal(sp.atlas,39);assert.equal(sp.tile,i);
 const mon=M.creature(id,100,1,true);mon.hp=1;mon.friend=255;assert.ok(M.moves(mon).some(m=>m.name===sp.move));assert.ok(M.captureChance(mon,0.3)<=.18&&M.captureChance(mon,0.3)>0);
 const save=M.fresh();save.team=[mon];save.activeId=1;save.nextId=2;assert.equal(M.normalize(JSON.parse(JSON.stringify(save))).team[0].species,id);
 for(let j=0;j<20;j++){const st=M.fresh();st.gold=10000;assert.ok(M.buyEgg(st,()=>j/20));assert.ok(!set.has(st.eggs[0].species));assert.ok(!set.has(M.spaceWild(125,()=>j/20)));}
}
assert.equal(art.canvas(ids[0]),null);assert.equal(images[0].src,'assets/monster-atlases/exp-39.webp');
const world=fs.readFileSync('assets/monster-atlases/exp-39.webp');assert.equal(world.toString('ascii',12,16),'VP8X');assert.equal(world[20]&16,16);assert.equal(world.readUIntLE(24,3)+1,960);assert.equal(world.readUIntLE(27,3)+1,960);assert.ok(world.length<1e6);
const hd=fs.readFileSync('assets/monster-hd/hd-126.webp');assert.equal(hd.toString('ascii',12,16),'VP8L');const bits=hd.readUInt32LE(21);assert.equal((bits&0x3fff)+1,960);assert.equal(((bits>>>14)&0x3fff)+1,960);assert.equal((bits>>>28)&1,1);assert.ok(hd.length<2e6);
assert.ok(fs.readFileSync('supabase/monster-expansion-mythical.sql','utf8').includes('generate_series(2559, 2566)'));
const st=M.fresh(),mon=M.recruit(st,'hainfenn',M.MAX_LEVEL),other=M.recruit(st,'blubbi',99);
const time=21*60000,day=10*60000;
assert.equal(S.canEnter(st,M,time),false);assert.equal(S.discover(st,M,time),false);
for(let i=0;i<4;i++)st.badges.push({key:'test'+i,type:M.TYPES[i]});
assert.equal(S.canEnter(st,M,day),false);assert.ok(S.discover(st,M,time));assert.ok(st.shadowCity.visited);
assert.ok(!S.shrine(st,M,time).species);assert.equal(S.offers(st,M,day).length,0);
st.gold=10000;const gold=st.gold;assert.ok(S.buy(st,'moon',M,time).ok);assert.equal(st.gold,gold-450);assert.equal(st.items.superstone,30);assert.ok(!S.buy(st,'moon',M,time).ok);
assert.ok(!S.buy(st,'moon',M,25*60000).ok);assert.equal(S.offers(st,M,45*60000).find(o=>o.id==='moon').sold,false);
const r=S.room();assert.ok(I.walk(r,r.spawn.x,r.spawn.y));for(const e of r.entities.filter(e=>e.action))assert.ok(I.pathTo(r,r.spawn,e),e.action+' reachable');
for(let i=4;i<8;i++)st.badges.push({key:'test'+i,type:M.TYPES[i]});assert.ok(!S.shrine(st,M,day).species);
const seen=new Set();for(let i=0;i<8;i++){
 const t=(21+i*24)*60000,p=S.shrine(st,M,t);assert.ok(set.has(p.species)&&p.level===(M.SPECIES[p.species].evolve?110:250));seen.add(p.species);
 const wild={species:p.species,mythNight:p.night};assert.equal(S.finish(st,wild,'flee',M),false);assert.equal(S.finish(st,wild,'capture',M),true);assert.equal(S.finish(st,wild,'capture',M),false);assert.equal(S.shrine(st,M,t).species,undefined);
}assert.equal(seen.size,8);assert.equal(st.shadowCity.captures,8);
assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(st))).shadowCity,st.shadowCity);
mon.nick='Prestige';mon.shiny=true;mon.friend=214;mon.fav=true;mon.xp=123;mon.hp=200;
assert.equal(M.claimPrestige(st,mon.id),false);assert.equal(M.equipAura(st,mon.id,'prestige'),false);
for(let i=0;i<25;i++){M.recordMastery(st,other.id,250);M.recordMastery(st,mon.id,199);}assert.equal(M.prestigeInfo(mon).progress,0);assert.equal(M.prestigeInfo(other).progress,0);
for(let i=0;i<5;i++){
 const need=M.PRESTIGE_LEVELS[i];for(let j=0;j<need-1;j++){assert.equal(M.recordMastery(st,mon.id,200).prestigeReady,false);}assert.equal(M.claimPrestige(st,mon.id),false);
 assert.equal(M.recordMastery(st,mon.id,250).prestigeReady,true);assert.ok(M.claimPrestige(st,mon.id));assert.equal(M.claimPrestige(st,mon.id),false);
 const p=M.prestigeInfo(mon);assert.equal(p.rank,i+1);assert.equal(p.bonus,(i+1)*2);assert.equal(p.progress,0);
 assert.ok(M.equipAura(st,mon.id,'prestige'));assert.equal(M.normalize(JSON.parse(JSON.stringify(st))).team[0].prestige,i+1);
}
assert.equal(mon.level,250);assert.equal(mon.nick,'Prestige');assert.equal(mon.friend,214);assert.ok(mon.fav&&mon.shiny);assert.equal(mon.xp,123);assert.equal(mon.hp,200);
assert.ok(M.normalize(JSON.parse(JSON.stringify(st))).team[0].aura==='prestige');
assert.equal(M.prestigeInfo(mon).rank,5);assert.equal(M.recordPrestige(mon,250),false);assert.ok(!M.claimPrestige(st,mon.id));
const a=M.creature(ids[0],250,0),b=M.creature(ids[3],250,0),move=M.moves(a).find(m=>m.name===N[ids[0]].move);a.nature='gelassen';b.nature='gelassen';
const base=M.strike(a,b,move,()=>.5).damage;a.prestige=5;const high=M.strike(a,b,move,()=>.5).damage;assert.ok(high>base&&Math.abs(high-base*1.1)<=1);
const old=M.normalize({version:1,team:[{species:'hainfenn',id:1,level:250}]});assert.equal(M.prestigeInfo(old.team[0]).rank,0);assert.equal(old.shadowCity.visited,false);
console.log('Eight original mythical Weedmons, exact HD slots, secret city paths, night stock, all eight shrine encounters, individual prestige gates and bonuses, save and old data compatibility verified.');
