'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),M=require('../src/monsters');
const added=M.ORDER.slice(650,2476),roots=M.ORDER.slice(0,2476).filter(id=>!M.SPECIES[id].from);
assert.equal(roots.length,2000);assert.equal(M.ORDER.length,3444);assert.equal(M.CATCHABLE,3443);assert.equal(added.length,1826);
assert.equal(new Set(M.ORDER.map(id=>M.SPECIES[id].name)).size,M.ORDER.length);
const cells=new Set(),chains={2:0,3:0,4:0,5:0},sql=fs.readFileSync('supabase/monster-expansion-2000.sql','utf8');
for(const id of added){
 const s=M.SPECIES[id];assert.ok(M.TYPES.includes(s.type));assert.ok(M.learnset(id).length>=4);assert.ok(Object.values(M.POOLS).some(p=>p.includes(id)));
 const key=s.atlas+':'+s.tile;assert.ok(!cells.has(key));cells.add(key);assert.ok(s.tile>=0&&s.tile<100);
 const img=fs.readFileSync('assets/monster-atlases/exp-'+s.atlas+'.png');assert.equal(img.readUInt32BE(16),960);assert.equal(img.readUInt32BE(20),960);assert.ok(img[25]===6||(img[25]===3&&img.includes(Buffer.from("tRNS"))));
 assert.ok(sql.includes("'"+id+"'"));
 if(s.evolve){const next=M.SPECIES[s.evolve.into];assert.equal(next.from,id);assert.equal(next.type,s.type);assert.ok(next.minLevel>s.minLevel);const mon=M.creature(id,s.evolve.level,1);assert.ok(M.canEvolve(mon));M.evolve(M.fresh(),mon);assert.equal(mon.species,s.evolve.into)}
 if(!s.from&&s.evolve){let cur=s,n=1;while(cur.evolve){cur=M.SPECIES[cur.evolve.into];n++;assert.ok(n<=5)}chains[n]++}
 if(s.legendary){assert.ok(s.attack>=13&&s.power>=25&&!s.boss);assert.equal(s.minLevel,42)}
 if(s.elite)assert.equal(s.minLevel,24);
}
assert.deepEqual(chains,{2:54,3:128,4:8,5:2});assert.equal(added.filter(id=>M.SPECIES[id].legendary).length,50);assert.equal(added.filter(id=>M.SPECIES[id].elite).length,150);
const save=M.fresh();M.recruit(save,added.at(-1),65);assert.ok(M.normalize(JSON.parse(JSON.stringify(save))).team.some(mon=>mon.species===added.at(-1)));
console.log('2000 independent species, 2476 total, 192 evolution families, 50 new legendary, 150 new elite; atlas and save compatibility OK');

