'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),M=require('../src/monsters'),reef=require('../src/expansion-reef'),W=require('../src/world');
const ids=Object.keys(reef),set=new Set(ids),atlasMap=JSON.parse(fs.readFileSync('assets/monster-atlases/reef-art.json','utf8')),moved=JSON.parse(fs.readFileSync('assets/monster-atlases/older-art-polish.json','utf8'));
assert.equal(ids.length,90);assert.equal(atlasMap.count,90);assert.deepEqual(M.ORDER.slice(2976,3066),ids);assert.equal(M.ORDER.length,3444);assert.equal(M.CATCHABLE,3443);assert.equal(new Set(M.ORDER.map(id=>M.SPECIES[id].name)).size,M.ORDER.length);
const coords=new Set(),movedFrom=new Map(moved.moves.map(m=>[m.id,m]));
for(const [id,s] of Object.entries(M.SPECIES)){if(s.atlas===undefined)continue;const key=s.atlas+':'+s.tile;assert.ok(!coords.has(key),'Duplicate active sprite '+id+' '+key);coords.add(key);}
const sql=fs.readFileSync('supabase/monster-expansion-reef.sql','utf8');assert.ok(sql.includes('generate_series(1, 2416)'));
for(const [i,id] of ids.entries()){
 const s=reef[id],source=atlasMap.species[id],old=movedFrom.get(source.source);assert.equal(id,'mx'+String(2327+i).padStart(4,'0'));assert.equal(s.type,'Wasser');assert.equal(s.fishOnly,true);assert.ok(s.minLevel>=2&&s.minLevel<=42);assert.equal(s.atlas,old.from.atlas);assert.equal(s.tile,old.from.tile);assert.equal(M.SPECIES[source.source].type,'Luft');assert.equal(M.SPECIES[source.source].atlas,33);assert.ok(M.learnset(id).length>=4);
 const img=fs.readFileSync('assets/monster-atlases/exp-'+s.atlas+'.png');assert.equal(img.readUInt32BE(16),960);assert.equal(img.readUInt32BE(20),960);assert.ok(img[25]===6||(img[25]===3&&img.includes(Buffer.from('tRNS'))));
 const state=M.fresh();M.recruit(state,id,s.minLevel);assert.ok(M.normalize(JSON.parse(JSON.stringify(state))).team.some(mon=>mon.species===id));
}
const found=new Set();for(let i=0;i<5000;i++){let n=0;const m=M.fishFor('default',70,()=>n++?0.99:i/5000);if(set.has(m.species)){assert.ok(m.level>=reef[m.species].minLevel);found.add(m.species);}}
assert.equal(found.size,90,'Every rescued species must be fishable');
for(const area of ['Sumpf','Höhle','Schneefeld','Frosthang'])for(let i=0;i<1000;i++){let n=0;const m=M.fishFor(area,70,()=>n++?0.99:i/1000);if(set.has(m.species)){assert.equal(reef[m.species].reefZone,area==='Sumpf'?'marsh':area==='Höhle'?'deep':'none');}}
const sample={START:W.START,T:{GRASS:1},hash:W.hash,walk:()=>true,terrain:()=>1,cell:()=>({}),isCave:()=>false,isHome:()=>false};
for(const area of ['See','Sumpf','Silberfluss','Wiese'])for(const m of M.wilds({...sample,biome:()=>area},2000,2000,2600,2600,{}))assert.ok(!set.has(m.species),'Fish-only creatures must not wander on land');
console.log('90 rescued aquatic species all fishable, unique art coordinates, valid saves and trade allowlist; old air identities retained.');

