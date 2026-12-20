'use strict';
const assert=require('node:assert/strict'),I=require('../src/interiors.js'),M=require('../src/monsters.js'),W=require('../src/world.js');
const counts={npc:0,gold:0,item:0,chest:0,rare:0,cellar:0};let total=0;
for(let x=-30;x<30;x++)for(let y=-30;y<30;y++){
 const b={x:x*173+11,y:y*131+3},r=I.roomFor(b);
 assert.deepEqual(r,I.roomFor(b),'room is deterministic');
 assert.ok(I.walk(r,r.spawn.x,r.spawn.y));
 for(const e of r.entities.filter(e=>e.action))assert.notEqual(I.pathTo(r,r.spawn,e),null,'every interactive target reachable');
 for(const e of r.entities){if(e.action==='talk')counts.npc++;if(e.action==='loot')counts[e.id.split(':').pop()]++;if(e.action==='down')counts.cellar++;}
 if(I.hasCellar(b)){assert.ok(r.entities.some(e=>e.action==='down'));const c=I.roomFor(b,1);assert.equal(c.kind,'cellar');for(const e of c.entities.filter(e=>e.action))assert.notEqual(I.pathTo(c,c.spawn,e),null);}
 total++;
}
for(const [k,p] of Object.entries({npc:.4,gold:.35,item:.3,chest:.15,rare:.05,cellar:.03}))assert.ok(Math.abs(counts[k]/total-p)<.035,k+' spawn rate '+counts[k]/total);
for(const kind of ['heal','shop','arena','collector']){const r=I.roomFor({x:1,y:2,kind});assert.equal(r.kind,kind);assert.ok(r.entities.some(e=>e.action==='service'));assert.ok(!r.entities.some(e=>e.action==='loot'));}
const s=M.fresh(),entry={id:'h:12,-14:0:chest',reward:{gold:20,items:{stone:2,potion:1}}},before=s.gold;
assert.deepEqual(M.claimHouseLoot(s,entry),entry.reward);assert.equal(s.gold,before+20);assert.equal(s.stones,12);assert.equal(s.opened.length,0);
assert.equal(M.claimHouseLoot(s,entry),null,'no repeated rewards');
const restored=M.normalize(JSON.parse(JSON.stringify(s)));assert.equal(M.claimHouseLoot(restored,entry),null);
assert.deepEqual(M.normalize({version:1}).houseLoot,[],'old saves migrate');
assert.deepEqual(M.normalize({version:1,houseLoot:[entry.id,entry.id,'junk']}).houseLoot,[entry.id]);
console.log('House generation, reachable routes, probabilities and persistent loot OK',counts);


// The four permanent player rooms get larger, keep their exits and never
// contain overlapping furniture or inaccessible interactive entities.
assert.equal(I.ownHome(0),null);assert.equal(I.ownHome(5),null);
let area=0,objects=0;
for(let tier=1;tier<=4;tier++){
 const r=I.ownHome(tier);
 assert.deepEqual(r,I.ownHome(tier));
 assert.equal(r.kind,'ownhome');assert.equal(r.tier,tier);
 assert.ok(r.w*r.h>area);area=r.w*r.h;
 assert.ok(r.entities.length>objects);objects=r.entities.length;
 assert.ok(I.walk(r,r.spawn.x,r.spawn.y));
 for(const e of r.entities){
  for(let y=e.y;y<e.y+e.h;y++)for(let x=e.x;x<e.x+e.w;x++){
   assert.ok(x>=1&&x<r.w-1&&y>=1&&y<r.h);
   assert.equal(r.entities.filter(f=>I.covers(f,x,y)).length,1,'no overlapping furniture');
   if(e.block)assert.equal(I.walk(r,x,y),false);
  }
  if(e.action)assert.notEqual(I.pathTo(r,r.spawn,e),null,e.action+' reachable');
 }
 assert.deepEqual(r.entities.filter(e=>e.action).map(e=>e.action).sort(),['exit','managehome','rest']);
 // Every usable floor tile is connected to the entry, not only actions.
 for(let y=1;y<r.h;y++)for(let x=1;x<r.w-1;x++)if(I.walk(r,x,y))assert.notEqual(I.path(r,r.spawn,{x,y}),null);
}
console.log('Own home: four distinct, fully walkable and furnished floor plans OK');
