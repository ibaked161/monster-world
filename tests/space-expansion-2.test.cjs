'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../src/monsters'),S=require('../src/expansion-space-2'),old=require('../src/expansion-space'),manifest=require('../assets/monster-hd/manifest.json');
const ids=Object.keys(S),roots=ids.filter(id=>!S[id].from),allSpace=new Set([...Object.keys(old),...ids]);
assert.equal(ids.length,50);assert.equal(roots.length,20);
assert.equal(ids.filter(id=>S[id].from).length,30);
assert.equal(ids.filter(id=>S[id].elite).length,4);
assert.equal(ids.filter(id=>S[id].legendary).length,2);
assert.equal(new Set(ids.map(id=>S[id].type)).size,8);
assert.equal(M.ORDER.length,3444);assert.equal(M.CATCHABLE,3443);
assert.deepEqual(M.ORDER.slice(3344,3394),ids);
assert.equal(M.ORDER.filter(id=>M.SPECIES[id].meteorOnly).length,100);
assert.equal(new Set(M.ORDER.map(id=>M.SPECIES[id].name)).size,M.ORDER.length);
assert.deepEqual(manifest.ids.slice(2932,2982),ids);
assert.deepEqual(manifest.batches.find(b=>b.startSheet===122),{startSheet:122,offset:2932,count:50});
assert.equal(manifest.newArtCount,378);
const chains={2:0,3:0},visited=new Set();
for(const root of roots){let id=root,length=0;while(id){assert.ok(S[id]&&!visited.has(id));visited.add(id);length++;id=S[id].evolve?.into;}chains[length]++;}
assert.deepEqual(chains,{2:10,3:10});assert.equal(visited.size,50);
const ordinary=new Set(Object.values(M.POOLS).flat()),reachable=new Set(),eggRoots=new Set();
for(const level of [8,17,23,31,41,42,75])for(let i=0;i<10000;i++){const id=M.spaceWild(level,()=>i/10000);assert.ok(allSpace.has(id));assert.ok(M.SPECIES[id].minLevel<=level);if(level===75)reachable.add(id);}
assert.equal(reachable.size,100);
for(let i=0;i<1000;i++){
 const st=M.fresh();st.items.sternsplitter=5;assert.ok(M.starEgg(st,()=>i/1000));const id=st.eggs[0].species;assert.ok(allSpace.has(id)&&!M.SPECIES[id].from&&!M.SPECIES[id].legendary);eggRoots.add(id);
 const normal=M.fresh();normal.gold=10000;assert.ok(M.buyEgg(normal,()=>i/1000));assert.ok(!allSpace.has(normal.eggs[0].species));
}
assert.ok(roots.every(id=>eggRoots.has(id)));
const images=[],ctx={MWMonsters:M,Image:function(){images.push(this)},document:{querySelectorAll:()=>[]}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/monster-art.js','utf8'),ctx);const art=ctx.MWMonsterArt;
for(const [i,id] of ids.entries()){
 const s=S[id];assert.equal(id,'mx'+(2467+i));assert.equal(s.atlas,37);assert.equal(s.tile,i);assert.equal(s.meteorOnly,true);assert.ok(M.TYPES.includes(s.type));
 assert.ok(!ordinary.has(id)&&!M.WILD.includes(id)&&!manifest.legacyPendingIds.includes(id)&&!s.boss);
 assert.ok(M.learnset(id).length>=4&&s.dex&&s.move&&M.captureChance(M.creature(id,50,0))>0);
 const slot=art.hdSlot(id);assert.equal(slot.sheet,122+Math.floor(i/25));assert.equal(slot.tile,i%25);
 if(s.elite||s.legendary)assert.ok(!s.evolve&&s.from&&s.minLevel>=(s.legendary?42:24));
 const st=M.fresh(),mon=M.creature(id,s.minLevel,15,true);mon.friend=117;mon.nick='Cosmo';mon.fav=true;st.team.push(mon);st.activeId=15;M.own(st,id);st.shinies.push(id);
 assert.equal(M.normalize(JSON.parse(JSON.stringify(st))).team[0].species,id);
 if(s.evolve){
  const next=S[s.evolve.into],level=s.evolve.level;assert.equal(next.from,id);assert.equal(next.type,s.type);assert.equal(next.minLevel,level);assert.ok(level>s.minLevel);
  for(const key of ['hp','attack','defense','power'])assert.ok(next[key]>s[key]);
  mon.level=level-1;assert.equal(M.canEvolve(mon),false);assert.equal(M.evolve(st,mon),null);
  mon.level=level;mon.hp=Math.round(M.maxHP(id,level)/2);mon.xp=12;const before={...mon};
  assert.ok(M.canEvolve(mon));assert.deepEqual(M.evolve(st,mon),{from:id,into:s.evolve.into});
  for(const key of ['id','level','xp','friend','nature','shiny','nick','fav'])assert.equal(mon[key],before[key]);
  assert.ok(st.caught.includes(id)&&st.caught.includes(s.evolve.into));assert.ok(st.shinies.includes(s.evolve.into));
  assert.equal(M.normalize(JSON.parse(JSON.stringify(st))).team[0].species,s.evolve.into);
 }
}
assert.equal(images.length,0);assert.equal(art.canvas(ids[0]),null);assert.equal(images[0].src,'assets/monster-atlases/exp-37.webp');
const world=fs.readFileSync('assets/monster-atlases/exp-37.webp');
assert.equal(world.toString('ascii',0,4),'RIFF');assert.equal(world.toString('ascii',8,12),'WEBP');assert.equal(world.toString('ascii',12,16),'VP8X');
assert.equal(world[20]&16,16);assert.equal(world.readUIntLE(24,3)+1,960);assert.equal(world.readUIntLE(27,3)+1,960);assert.ok(world.length<1e6);
for(let page=122;page<=123;page++){
 const buf=fs.readFileSync('assets/monster-hd/hd-'+page+'.webp');assert.equal(buf.toString('ascii',12,16),'VP8L');
 const bits=buf.readUInt32LE(21);assert.equal((bits&0x3fff)+1,960);assert.equal(((bits>>>14)&0x3fff)+1,960);assert.equal((bits>>>28)&1,1);assert.ok(buf.length<2e6);
}
assert.ok(fs.readFileSync('supabase/monster-expansion-space-2.sql','utf8').includes('generate_series(2467, 2516)'));
console.log('50 original meteor-only Weedmons: 20 families; 100 total meteor species, all obtainable; evolution, saves, Holos, level gates, HD, mobile art and SQL verified.');
