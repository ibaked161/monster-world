'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../src/monsters'),S=require('../src/expansion-ancients'),W=require('../src/world'),L=require('../src/world-legends'),manifest=require('../assets/monster-hd/manifest.json');
const ids=Object.keys(S),roots=ids.filter(id=>!S[id].from),set=new Set(ids),levels=[42,50,65,80,100,125];
assert.equal(ids.length,42);assert.equal(roots.length,7);assert.equal(new Set(roots.map(id=>S[id].type)).size,7);
assert.equal(M.ORDER.length,3594);assert.equal(M.CATCHABLE,3593);assert.equal(M.LEGENDARY.length,138);assert.equal(M.ORDER.filter(id=>M.SPECIES[id].from).length,1013);
assert.equal(new Set(M.ORDER.map(id=>M.SPECIES[id].name)).size,M.ORDER.length);assert.deepEqual(M.ORDER.slice(3394,3436),ids);
assert.deepEqual(manifest.ids.slice(2982,3024),ids);assert.deepEqual(manifest.batches.find(b=>b.startSheet===124),{startSheet:124,offset:2982,count:42});assert.equal(manifest.newArtCount,528);
const images=[],ctx={MWMonsters:M,Image:function(){images.push(this)},document:{querySelectorAll:()=>[]}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/monster-art.js','utf8'),ctx);const art=ctx.MWMonsterArt;
const ordinary=new Set(Object.values(M.POOLS).flat()),visited=new Set();
for(const root of roots){let id=root,st=M.fresh(),mon=M.creature(root,42,15,true);mon.friend=200;mon.nick='Urkraft';mon.fav=true;st.team.push(mon);st.activeId=15;M.own(st,id);st.shinies.push(id);
 for(let j=0;j<6;j++){
 const s=S[id],i=ids.indexOf(id);assert.ok(s&&!visited.has(id));visited.add(id);
 assert.equal(s.atlas,38);assert.equal(s.tile,i);assert.equal(s.legendary,true);assert.equal(s.legendLine,true);assert.equal(s.minLevel,levels[j]);assert.equal(s.type,S[root].type);assert.ok(!s.boss&&!s.elite&&!s.meteorOnly&&s.dex&&s.move);
 assert.equal(ordinary.has(id),j===0);assert.ok(!manifest.legacyPendingIds.includes(id));assert.ok(M.LEGENDARY.includes(id));
 assert.equal(art.hdSlot(id).sheet,124+Math.floor(i/25));assert.equal(art.hdSlot(id).tile,i%25);
 assert.ok(M.moves(mon).some(m=>m.name===s.move));assert.equal(M.normalize(JSON.parse(JSON.stringify(st))).team[0].species,id);
 assert.ok(M.captureChance(mon)>0&&M.captureChance(mon)<.3);
 if(j===5){assert.ok(!s.evolve&&!M.canEvolve(mon));break;}
 const next=S[s.evolve.into];assert.equal(next.from,id);assert.equal(s.evolve.level,levels[j+1]);for(const k of ['hp','attack','defense','power'])assert.ok(next[k]>s[k]);
 mon.level=levels[j+1]-1;assert.equal(M.canEvolve(mon),false);assert.equal(M.evolve(st,mon),null);mon.level++;mon.hp=Math.round(M.maxHP(id,mon.level)/2);mon.xp=12;const before={...mon};
 assert.deepEqual(M.evolve(st,mon),{from:id,into:s.evolve.into});for(const k of ['id','level','xp','friend','nature','shiny','nick','fav'])assert.equal(mon[k],before[k]);assert.ok(st.caught.includes(id)&&st.caught.includes(s.evolve.into));assert.ok(st.shinies.includes(s.evolve.into));id=s.evolve.into;
 }
}
assert.equal(visited.size,42);
const found=new Set(),sample={START:W.START,T:{GRASS:1},hash:W.hash,walk:()=>true,terrain:()=>1,cell:()=>({}),isCave:()=>false,isHome:()=>false};
for(const area of Object.keys(M.POOLS)){
 const world={...sample,biome:()=>area};
 for(const m of M.wilds(world,1800,1800,3400,3400,{night:true,weather:'Gewitter',day:20}))if(set.has(m.species)){assert.ok(roots.includes(m.species)&&m.level>=42);found.add(m.species);}
 for(const m of M.wilds(world,80,80,150,160,{}))assert.ok(!set.has(m.species));
}
assert.deepEqual([...found].sort(),roots.slice().sort());
const rumors=new Set(),legends=new Set();
for(let i=0;i<20000;i++){const st=M.fresh(),r=M.rumorOffer(st,i,{x:300,y:400,label:'Test'},()=>({x:300,y:400,level:42}));if(r&&set.has(r.species)){assert.ok(roots.includes(r.species)&&r.level>=42);rumors.add(r.species);}if(i<400){st.gold=10000;assert.ok(M.buyEgg(st,()=>i/400));assert.ok(!set.has(st.eggs[0].species));st.wins=4;const l=L.site(st,'legend',{x:20,y:9},i*1440000,M);if(set.has(l.species)){assert.ok(roots.includes(l.species)&&l.level>=42);legends.add(l.species);}}}
assert.deepEqual([...rumors].sort(),roots.slice().sort());assert.deepEqual([...legends].sort(),roots.slice().sort());
assert.equal(art.canvas(ids[0]),null);assert.equal(images[0].src,'assets/monster-atlases/exp-38.webp');
const world=fs.readFileSync('assets/monster-atlases/exp-38.webp');assert.equal(world.toString('ascii',12,16),'VP8X');assert.equal(world[20]&16,16);assert.equal(world.readUIntLE(24,3)+1,960);assert.equal(world.readUIntLE(27,3)+1,960);assert.ok(world.length<1e6);
for(let page=124;page<=125;page++){const buf=fs.readFileSync('assets/monster-hd/hd-'+page+'.webp');assert.equal(buf.toString('ascii',12,16),'VP8L');const bits=buf.readUInt32LE(21);assert.equal((bits&0x3fff)+1,960);assert.equal(((bits>>>14)&0x3fff)+1,960);assert.equal((bits>>>28)&1,1);assert.ok(buf.length<2e6);}
assert.ok(fs.readFileSync('supabase/monster-expansion-ancients.sql','utf8').includes('generate_series(2517, 2558)'));
console.log('Seven legendary families: 42 forms, all roots reachable, 35 sequential evolutions, signature moves, saves, rumors, rare encounters, HD art and SQL verified.');
