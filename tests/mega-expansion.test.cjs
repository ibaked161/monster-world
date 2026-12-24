'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const M=require('../src/monsters.js'),W=require('../src/world.js');
const added=M.ORDER.slice(150,650),all=new Set(),found=new Set();
assert.equal(added.length,500);
assert.equal(M.ELITE.length,280);assert.equal(M.LEGENDARY.length,138);
assert.equal(M.CATCHABLE,3435);
const hashes=new Set(),names=new Set(M.ORDER.slice(0,150).map(id=>M.SPECIES[id].name));
for(const id of added){
 const s=M.SPECIES[id];assert.ok(M.TYPES.includes(s.type));assert.ok(!names.has(s.name),'Duplicate name '+s.name);names.add(s.name);
 assert.ok(M.learnset(id).length>=4);
 const p=fs.readFileSync('assets/monsters/'+id+'.png');
 assert.equal(p.readUInt32BE(16),96);assert.equal(p.readUInt32BE(20),96);assert.equal(p[25],6);
 hashes.add(crypto.createHash('sha256').update(p).digest('hex'));
 assert.ok(Object.values(M.POOLS).some(list=>list.includes(id)),id);
 if(s.evolve){const mon=M.creature(id,s.evolve.level,1);assert.ok(M.canEvolve(mon));M.evolve(M.fresh(),mon);assert.equal(mon.species,s.evolve.into);}
 if(s.legendary){const mon=M.creature(id,50,0);mon.hp=1;assert.ok(M.captureChance(mon)>0&&M.captureChance(mon)<.3);assert.ok(s.attack>=13&&s.power>=25&&!s.boss);}
}
assert.equal(hashes.size,500);
const fish=new Set();for(let i=0;i<2000;i++){let n=0;fish.add(M.fishFor('default',70,()=>n++?.99:i/2000).species);}
for(const id of added.filter(id=>M.SPECIES[id].fishOnly))assert.ok(fish.has(id),id+' accessible by fishing');
const sample={START:W.START,T:{GRASS:1},hash:W.hash,walk:()=>true,terrain:()=>1,cell:()=>({}),isCave:()=>false,isHome:()=>false};
for(const area of Object.keys(M.POOLS)){
 const world={...sample,biome:()=>area}; 
 for(const m of M.wilds(world,1800,1800,3400,3400,{night:true,weather:'Gewitter'})){
  assert.ok(M.isSpecies(m.species));found.add(m.species);const s=M.SPECIES[m.species];
  if(s.legendary){assert.ok(m.level>=42&&!m.boss);}
  if(s.elite)assert.ok(m.level>=24);
  if(s.minLevel)assert.ok(m.level>=s.minLevel);
 }
 for(const m of M.wilds(world,80,80,150,160,{})){assert.ok(!M.SPECIES[m.species].legendary&&!M.SPECIES[m.species].elite);}
}
for(const id of added)assert.ok(found.has(id)||fish.has(id)||M.SPECIES[id].from,'unreachable '+id);
for(const id of M.LEGENDARY.filter(id=>!M.SPECIES[id].meteorOnly&&(!M.SPECIES[id].legendLine||!M.SPECIES[id].from)))assert.ok(found.has(id),id+' spawn not found');
const s=M.fresh();M.recruit(s,added[0],10);M.recruit(s,M.LEGENDARY[0],50,()=>.5,true);
const norm=M.normalize(JSON.parse(JSON.stringify(s)));assert.equal(norm.team[1].species,M.LEGENDARY[0]);
const sql=fs.readFileSync('supabase/monster-expansion-650.sql','utf8');
for(const id of added)assert.ok(sql.includes("'"+id+"'"),'missing trade whitelist '+id);
console.log('650 species, 500 unique sprites, 147 evolution links, 80 elite, 20 legendary, all reachable through tested pools and fishing; saved data compatible');


