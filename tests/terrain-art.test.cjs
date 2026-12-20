'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const W=require('../src/world.js'),T=W.T;
const bytes=fs.readFileSync('assets/terrain/terrain-v1.webp');
assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.equal(bytes.toString('ascii',12,16),'VP8L');
assert.equal(bytes[20],0x2f);const bits=bytes.readUInt32LE(21);assert.equal((bits&0x3fff)+1,1280);assert.equal(((bits>>>14)&0x3fff)+1,1280);
assert.ok(bytes.length<1800000,'lightweight atlas for mobile');
let img,count=0,mode='hd';
const sandbox={MW:W,MWHouseArt:{mode:()=>mode},Image:function(){img=this;count++;this.complete=false;this.naturalWidth=0}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync('src/terrain-art.js','utf8'),sandbox);
const A=sandbox.MWTerrainArt;assert.equal(A.IDS.length,25);assert.equal(new Set(A.IDS).size,25);
assert.equal(A.sample('toString',0,0),null);assert.equal(A.material(-1,''),null);
const used=new Set();
for(const t of Object.values(T))for(const z of ['',...W.BIOMES,'snow','ash']){
 const id=A.material(t,z);assert.ok(A.IDS.includes(id),t+' '+z+' mapped');used.add(id);
}
for(const p of ['stone','oak','honey','walnut'])used.add(A.roomMaterial(p));
assert.equal(used.size,25,'all atlas slots used');
assert.equal(A.material(T.ROCK,'Höhle'),'caverock');assert.equal(A.material(T.ROCK,'Schneefeld'),'snowrock');assert.equal(A.material(T.GRASS,'Wüste'),'desert');assert.equal(A.material(T.WATER,'Höhle'),'cavewater');
assert.equal(A.material(T.PATH,''),'path');assert.equal(A.material(T.LAVA,''),'lava');
let calls=[];const ctx={drawImage:(...v)=>calls.push(v)};
mode='classic';assert.equal(A.drawNamed(ctx,'grass',0,0,0,0,16),false);assert.equal(count,0);
mode='hd';assert.equal(A.drawNamed(ctx,'grass',0,0,0,0,16),false);assert.equal(count,1);
img.complete=true;img.naturalWidth=1280;
for(const id of A.IDS){
 for(const [x,y] of [[0,0],[7,7],[8,8],[-1,-1],[-32,127]]){
  assert.ok(A.drawNamed(ctx,id,x,y,12,16,16));const s=A.sample(id,x,y),d=calls.at(-1),i=A.IDS.indexOf(id);
  assert.deepEqual(d.slice(1),[s.x,s.y,32,32,12,16,16,16]);
  assert.ok(s.x>=i%5*256&&s.x+32<=(i%5+1)*256);
  assert.ok(s.y>=Math.floor(i/5)*256&&s.y+32<=(Math.floor(i/5)+1)*256);
  assert.deepEqual(A.sample(id,x+8,y+8),s,'coordinate-wrapped texture repeats across chunk seams');
 }
}
mode='classic';assert.equal(A.drawNamed(ctx,'grass',0,0,0,0,16),false);mode='hd';assert.ok(A.drawNamed(ctx,'grass',0,0,0,0,16));assert.equal(count,1);

const edges=[],edgeCtx={drawImage:(...a)=>edges.push(a),save(){},restore(){},beginPath(){},rect(){},clip(){}};
const terrainAt=(x,y)=>x===1&&y===0?T.GRASS:T.PATH,zoneAt=()=>'';
assert.equal(A.drawTransitions(edgeCtx,T.PATH,'',0,0,0,0,16,terrainAt,zoneAt),1);
assert.equal(edges.length,1);assert.deepEqual(edges[0].slice(1,3),[A.sample('grass',0,0).x,A.sample('grass',0,0).y]);
assert.equal(A.drawTransitions(edgeCtx,T.GRASS,'',0,0,0,0,16,()=>T.PATH,zoneAt),0);
mode='classic';assert.equal(A.drawTransitions(edgeCtx,T.PATH,'',0,0,0,0,16,terrainAt,zoneAt),0);
assert.equal(edges.length,1);mode='hd';
console.log('25 seamless terrain materials, every terrain/biome and floor palette, repeat coordinates, shared texture mode and load fallback OK');
