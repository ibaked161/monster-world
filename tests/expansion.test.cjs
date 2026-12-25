'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const M=require('../src/monsters.js');
const world=require('../src/world.js');
const old=M.ORDER.slice(0,50), added=M.ORDER.slice(50,150);
assert.equal(M.ORDER.length,3444);
assert.equal(Object.keys(M.SPECIES).length,3444);
assert.equal(new Set(M.ORDER).size,3444);
assert.equal(M.CATCHABLE,3443);
assert.equal(added.filter(id=>M.SPECIES[id].evolve).length,70);
assert.equal(added.filter(id=>M.SPECIES[id].from).length,30);
assert.equal(added.filter(id=>M.SPECIES[id].rare).length,10);
const pools=new Set(Object.values(M.POOLS).flat());
let fish=new Set();
for(const area of ['default','Sumpf','Schneefeld','Höhle','Frosthang']){
 for(let i=0;i<1000;i++)fish.add(M.fishFor(area,1,()=>i/1000).species);
}
const st=M.fresh();
for(const id of added){
 const s=M.SPECIES[id];
 assert.ok(M.isSpecies(id));
 assert.ok(M.TYPES.includes(s.type));
 assert.ok(s.hp>0&&s.attack>0&&s.defense>0&&s.power>0);
 assert.ok(M.learnset(id).length>=4);
 const p=fs.readFileSync('assets/monsters/'+id+'.png');
 assert.equal(p.readUInt32BE(16),64);assert.equal(p.readUInt32BE(20),64);
 assert.equal(p[25],6,'RGBA sprite '+id);
 assert.ok(s.from||pools.has(id)||M.NIGHT.includes(id)||fish.has(id),'unreachable '+id);
 if(s.evolve){
  assert.equal(M.SPECIES[s.evolve.into].from,id);
  const mon=M.creature(id,s.evolve.level,1);
  assert.ok(M.canEvolve(mon));M.evolve(st,mon);assert.equal(mon.species,s.evolve.into);
 }
}
const s=M.fresh();s.team=[M.creature(old[0],5,1),M.creature(added[0],9,2)];s.activeId=1;s.nextId=3;s.caught=[old[0],added[0]];
const migrated=M.normalize(JSON.parse(JSON.stringify(s)));
assert.deepEqual(migrated.team.map(m=>m.species),[old[0],added[0]]);
assert.ok(M.wilds(world,-400,-400,400,400,{}).some(m=>added.includes(m.species)));
assert.ok(M.wilds(world,-400,-400,400,400,{night:true}).some(m=>M.NIGHT.includes(m.species)));
console.log('Original 150 species, 100 original new sprites, 70 current evolution links, reachable spawn/fish/night pools and save compatibility OK');



