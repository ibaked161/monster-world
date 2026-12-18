const assert = require('node:assert/strict');
const w = require('../src/world.js');
const {START,T,terrain,river,walk,path,SIZE}=w;
assert.equal(walk(START.x,START.y),true);
assert.equal(terrain(river(100),100),T.WATER);
assert.equal(terrain(river(127),127),T.BRIDGE);
assert.equal(walk(105,118),false);
for (const [x,y] of [[111,80],[160,127],[111,180],[80,127],[190,127]]) {
 const p=path(START.x,START.y,x,y);assert.ok(p?.length,'reachable '+x+','+y);
 let prev=START;
 for(const tile of p){assert.ok(walk(tile.x,tile.y));assert.equal(Math.abs(prev.x-tile.x)+Math.abs(prev.y-tile.y),1);prev=tile}
 assert.deepEqual(prev,{x,y});
}
assert.equal(path(START.x,START.y,START.x,START.y).length,0);
// endless world: outside the home map is generated, deterministic, and connected by roads
const a=w.cell(-300,-500),b=w.cell(-300,-500);assert.equal(a,b);assert.ok(w.BIOMES.includes(a.biome));
for(const k of [[-1,1],[1,-1],[4,1],[1,4]]){const s=w.settlement(...k);assert.ok(s&&s.houses[0].kind==='heal');const p=path(START.x,START.y,s.houses[0].door.x,s.houses[0].door.y);assert.ok(p&&p.length,'road to '+s.label);}
let cave=null;for(let j=-20;j<20&&!cave;j++)for(let i=-20;i<20&&!cave;i++)cave=w.caveEntrance(i,j);
assert.ok(cave);const info=w.caveInfo(cave);assert.ok(walk(info.spawn.x,info.spawn.y));assert.ok(path(info.spawn.x,info.spawn.y,info.chest.x-1,info.chest.y));
assert.equal(w.caveFromPoint(info.spawn.x,info.spawn.y).entrance.key,cave.key);
assert.equal(walk(5000000,5),false);
console.log('World tests passed: spawn, collision, bridge, 5 routes, bounds, endless world, settlements, caves.');
