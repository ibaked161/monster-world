'use strict';
const assert=require('node:assert/strict'),life=require('../src/world-life'),W=require('../src/world');
const mon={x:57,y:-43,key:'test',species:'glutdrak'},states=new Set();
for(let t=0;t<22000;t+=90){const m=life.wildMotion(mon,t,true);states.add(m.mode);assert.ok(Math.abs(m.dx)<=4.01&&Math.abs(m.dy)<=3.01);assert.ok((m.travel||0)>=0&&(m.travel||0)<=1);assert.deepEqual(m,life.wildMotion(mon,t,true));}
assert.ok(['sleep','feed','roam'].every(k=>states.has(k)));
for(const m of [{...mon,boss:true},{...mon,bounty:true}]){const p=life.wildMotion(m,5600);assert.equal(p.dx,0);assert.equal(p.dy,0);}
assert.equal(life.wildMotion(mon,6200,false,true).mode,'watch');
const n={x:112,y:130,role:'villager',dir:'down'};let moved=false;for(let t=0;t<20000;t+=100){const p=life.npcMotion(n,t);assert.ok(Math.abs(p.dx)<=6&&Math.abs(p.dy)<=1.5);if(p.dx)moved=true;}assert.ok(moved);
assert.equal(life.npcMotion({...n,role:'healer'},5600).dx,0);
assert.equal(life.npcMotion(n,5600,false,true).dx,0);
let paints=0;const ctx={fillRect:()=>paints++,beginPath(){},ellipse(){},stroke(){},globalAlpha:1};
for(const z of ['Schneefeld','Wüste','Sumpf','Wald','Blütenwiese','Vulkanland','Höhle']){life.air(ctx,z,1400,195,422,false);assert.equal(ctx.globalAlpha,1);}
life.smoke(ctx,25,25,1800,.5,false);assert.equal(ctx.globalAlpha,1);
life.footprint(ctx,10,10,'left','Schneefeld',100);assert.equal(ctx.globalAlpha,1);
assert.ok(paints>30);
console.log('World life deterministic, bounded, and ambient paint restores alpha; protected NPCs and bosses stay fixed.');
