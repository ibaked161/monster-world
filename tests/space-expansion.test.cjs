'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),M=require('../src/monsters'),S=require('../src/expansion-space');
const ids=Object.keys(S),set=new Set(ids),manifest=require('../assets/monster-hd/manifest.json');
assert.equal(ids.length,50);assert.deepEqual(M.ORDER.slice(3066,3116),ids);
assert.equal(ids.filter(id=>S[id].legendary).length,4);assert.equal(ids.filter(id=>S[id].elite).length,6);
assert.equal(ids.filter(id=>S[id].evolve&&!S[id].from).length,10);
assert.equal(ids.filter(id=>S[id].from).length,20);
assert.equal(new Set(M.ORDER.map(id=>M.SPECIES[id].name)).size,M.ORDER.length);
const reachable=new Set();
for(let i=0;i<20000;i++){const id=M.spaceWild(75,()=>i/20000);reachable.add(id);}
const low=new Set();for(let i=0;i<1000;i++)low.add(M.spaceWild(8,()=>i/1000));
assert.ok([...low].some(id=>set.has(id)));
const ordinary=new Set(Object.values(M.POOLS).flat());
const save=M.fresh();
for(let i=0;i<ids.length;i++){
 const id=ids[i],s=S[id];assert.equal(id,'mx'+(2417+i));assert.equal(s.atlas,35);assert.equal(s.tile,i);assert.equal(s.meteorOnly,true);assert.ok(M.TYPES.includes(s.type));assert.ok(reachable.has(id),id+' accessible at meteor');
 assert.ok(manifest.ids.includes(id)&&!manifest.legacyPendingIds.includes(id));assert.ok(!ordinary.has(id)&&!M.WILD.includes(id));
 assert.ok(M.learnset(id).length>=4);assert.ok(!s.boss);assert.ok(s.minLevel>=4);
 if(s.elite||s.legendary)assert.ok(!low.has(id));
 if(s.evolve){const next=M.SPECIES[s.evolve.into];assert.equal(next.from,id);assert.equal(next.type,s.type);assert.equal(next.minLevel,s.evolve.level);const mon=M.creature(id,s.evolve.level,0);assert.ok(M.canEvolve(mon));M.evolve(M.fresh(),mon);assert.equal(mon.species,s.evolve.into);}
 const st=M.fresh();M.recruit(st,id,s.minLevel);assert.ok(M.normalize(JSON.parse(JSON.stringify(st))).team.some(mon=>mon.species===id));assert.ok(M.captureChance(M.creature(id,50,0))>0);
}
for(let i=0;i<1000;i++){const id=M.spaceWild(23,()=>i/1000);if(set.has(id))assert.ok(!S[id].elite&&!S[id].legendary&&S[id].minLevel<=23);}
for(let i=0;i<1000;i++){const id=M.spaceWild(41,()=>i/1000);if(set.has(id))assert.ok(!S[id].legendary&&S[id].minLevel<=41);}
let eggNew=false;
for(let i=0;i<1000;i++){const st=M.fresh();st.items.sternsplitter=5;assert.ok(M.starEgg(st,()=>i/1000));const id=st.eggs[0].species;if(set.has(id)){eggNew=true;assert.ok(!S[id].from&&!S[id].legendary);}const ordinary=M.fresh();ordinary.gold=10000;assert.ok(M.buyEgg(ordinary,()=>i/1000));assert.ok(!set.has(ordinary.eggs[0].species));}
assert.ok(eggNew);
const img=fs.readFileSync('assets/monster-atlases/exp-35.png');assert.equal(img.readUInt32BE(16),960);assert.equal(img.readUInt32BE(20),960);assert.equal(img[25],6);
const sql=fs.readFileSync('supabase/monster-expansion-space.sql','utf8');assert.ok(sql.includes('generate_series(2417, 2466)'));
console.log('50 unique meteor-only species, 10 evolution families, all reachable from craters, star eggs, safe level gates, normal eggs/biomes excluded; HD and saves verified.');
// Meteore liefern ausschließlich die eigenen Weltraum-Weedmons (auch Sternen-Eier)
const allSpace=new Set([...ids,...Object.keys(require('../src/expansion-space-2'))]);
for(const lvl of [1,8,23,41,75])for(let i=0;i<500;i++)assert.ok(allSpace.has(M.spaceWild(lvl,()=>i/500)),'meteor gave non-space species');
for(let i=0;i<200;i++){const st=M.fresh();st.items.sternsplitter=5;M.starEgg(st,()=>i/200);assert.ok(allSpace.has(st.eggs[0].species));}
console.log('Meteor pool is exclusive.');

