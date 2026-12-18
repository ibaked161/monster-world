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
assert.equal(walk(-1,5),false);
assert.equal(walk(SIZE,5),false);
console.log('World tests passed: spawn, collision, bridge, 5 routes, bounds.');
