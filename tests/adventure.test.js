// Run with: node --test tests/adventure.test.js
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/mega-species.js');
require('../src/expansion-2000.js');
require('../src/monsters.js');
require('../src/world-adventure.js');
const W=globalThis.MW,M=globalThis.MWMonsters,A=globalThis.MWAdventure;
const now=Date.now(),moon=5*1440000+21*60000;
const sites=s=>A.sitesIn(90,95,165,165,s.adventure,now);
test('legacy save, crafting and regrowing materials',()=>{
 const s=M.normalize({version:1}),p=sites(s).find(q=>q.kind==='material');
 assert.ok(A.collect(s.adventure,p,now));assert.ok(!A.collect(s.adventure,p,now));assert.ok(A.collect(s.adventure,p,now+180001));
 s.adventure.materials={herb:10,wood:10,ore:10,shell:10};assert.ok(A.craft(s,'potion'));assert.equal(s.items.potion,3);assert.ok(A.craft(s,'stone'));assert.ok(A.craft(s,'bait'));assert.equal(s.adventure.bait,1);
});
test('bridge shortcut and save migration',()=>{
 const s=M.fresh(),b=sites(s).find(q=>q.kind==='bridge');
 s.adventure.materials={herb:10,wood:10,ore:10,shell:10};assert.ok(b);assert.ok(b.tiles.every(p=>!W.walk(p.x,p.y)));
 assert.ok(A.repair(s,b));assert.ok(!A.repair(s,b));assert.ok(b.tiles.every(p=>W.walk(p.x,p.y)));
 W.setAdventureBridges([]);A.syncBridges(M.normalize(JSON.parse(JSON.stringify(s))).adventure);assert.ok(b.tiles.every(p=>W.walk(p.x,p.y)));W.setAdventureBridges([]);
});
test('labs are connected, boss rewards only once',()=>{
 const s=M.fresh(),lab=sites(s).find(q=>q.kind==='lab'),layout=A.labLayout(lab);
 assert.equal(layout.length,9);assert.ok(layout.every((p,i)=>!i||Math.abs(p.x-layout[i-1].x)+Math.abs(p.y-layout[i-1].y)===1));
 const enemy=A.encounter(lab,'boss');assert.ok(M.isSpecies(enemy.species));assert.ok(A.win(s,enemy,'win'));assert.ok(!A.win(s,enemy,'win'));
});
test('ghost village appears only on a full moon night',()=>{
 const s=M.fresh();assert.ok(A.fullMoon(moon));assert.ok(!A.fullMoon(moon+1440000));assert.ok(!A.fullMoon(5*1440000+12*60000));
 const p=A.sitesIn(90,95,165,165,s.adventure,moon).find(q=>q.kind==='ghost');assert.ok(p);assert.ok(M.isSpecies(A.encounter(p,'ghost').species));
});
