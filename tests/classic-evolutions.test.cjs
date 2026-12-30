'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const M=require('../src/monsters'),manifest=require('../assets/monster-hd/manifest.json');
const originals=M.ORDER.slice(0,50),ids=M.ORDER.slice(3116,3143),forms=new Set(ids);
assert.equal(ids.length,27);assert.equal(new Set(M.ORDER).size,3594);
assert.equal(new Set(M.ORDER.map(id=>M.SPECIES[id].name)).size,3594);
assert.equal(M.ORDER.filter(id=>!M.SPECIES[id].from).length,2581);
assert.equal(M.ORDER.filter(id=>M.SPECIES[id].from).length,1013);
const bases=originals.filter(id=>forms.has(M.SPECIES[id].evolve?.into));
assert.equal(bases.length,27);
const hashes=new Set();
for(const id of ids){
 const s=M.SPECIES[id],base=M.SPECIES[s.from],level=base.evolve.level;
 assert.ok(originals.includes(s.from)&&!base.from&&!base.boss&&!base.legendary);
 assert.equal(base.evolve.into,id);assert.equal(s.type,base.type);assert.equal(s.minLevel,level);
 assert.ok(level>=16&&level<=30);assert.ok(!s.evolve);
 for(const key of ['hp','attack','defense','power'])assert.ok(s[key]>base[key],id+' '+key);
 assert.equal(!!s.night,!!base.night);assert.equal(!!s.fishOnly,!!base.fishOnly);
 assert.ok(manifest.ids.includes(id)&&!manifest.legacyPendingIds.includes(id));
 const p=fs.readFileSync('assets/monsters/'+id+'.png');
 assert.equal(p.readUInt32BE(16),96);assert.equal(p.readUInt32BE(20),96);assert.equal(p[25],6);
 hashes.add(crypto.createHash('sha256').update(p).digest('hex'));
 assert.ok(M.learnset(id).length>=4);
 // The original, already-caught creature remains the same creature when evolving.
 const st=M.fresh();
 const original=M.creature(s.from,level-1,15,true);original.friend=117;original.nick='Kumpel';original.fav=true;
 st.team.push(original);st.activeId=15;M.own(st,s.from);st.shinies.push(s.from);
 assert.equal(M.canEvolve(original),false);assert.equal(M.evolve(st,original),null);
 original.level=level;original.hp=Math.round(M.maxHP(s.from,level)/2);original.xp=12;
 const migrated=M.normalize(JSON.parse(JSON.stringify(st)));const mon=migrated.team[0];
 assert.equal(mon.species,s.from);assert.ok(M.canEvolve(mon));
 const old={...mon};assert.deepEqual(M.evolve(migrated,mon),{from:s.from,into:id});
 for(const key of ['id','level','xp','friend','nature','shiny','nick','fav'])assert.equal(mon[key],old[key]);
 assert.ok(mon.hp>0&&mon.hp<=M.maxHP(id,level));
 assert.ok(migrated.caught.includes(s.from)&&migrated.caught.includes(id));
 assert.ok(migrated.shinies.includes(s.from)&&migrated.shinies.includes(id));
 assert.equal(migrated.stats.evolutions,1);assert.equal(M.canEvolve(mon),false);
 assert.equal(M.normalize(JSON.parse(JSON.stringify(migrated))).team[0].species,id);
}
assert.equal(hashes.size,27);
// Original mounts are not invalidated by the newly added evolution.
for(const [from,into,kind] of [['kieselkatz','granitpanther','land'],['sturmfalke','sturmkaiserfalke','fly'],['raureiffuchs','frostjaeger','land'],['mondflatter','eklipsenflatter','fly'],['rindenbaer','waldurbaer','land'],['felsbock','gipfelbock','land']]){
 assert.ok(M.mountTypes(from).includes(kind));assert.ok(M.mountTypes(into).includes(kind));
}
assert.deepEqual(M.mountTypes('lavadrakon'),['land']);
assert.deepEqual(M.mountTypes('abgrundlaterne'),[]);
assert.equal(M.SPECIES.abgrundlaterne.fishOnly,true);
assert.ok(M.ORDER.every(id=>!M.SPECIES[id].evolve||M.SPECIES[M.SPECIES[id].evolve.into].from===id));
console.log('27 unique HD evolution forms, balanced level gates, old saves/shinies/favorites/names, old mount abilities, appropriate new mounts and original IDs verified.');

