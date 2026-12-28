'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const W=require('../src/world.js');
const bytes=fs.readFileSync('assets/houses/houses-v1.webp');
assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.equal(bytes.toString('ascii',12,16),'VP8L');
assert.equal(bytes[20],0x2f);const h=bytes.readUInt32LE(21);
assert.ok(h&(1<<28),'transparent building atlas');assert.equal((h&0x3fff)+1,768);assert.equal(((h>>>14)&0x3fff)+1,768);assert.ok(bytes.length<1000000);
const src=fs.readFileSync('src/house-art.js','utf8');
const storage=new Map([['mw-house-photo-v1','off']]);let img,images=0;
function fresh(){const env={MW:W,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Image:function(){img=this;images++;this.complete=false;this.naturalWidth=0}};vm.createContext(env);vm.runInContext(src,env);return env.MWHouseArt;}
const A=fresh();assert.equal(A.mode(),'hd');assert.equal(A.IDS.length,11);assert.equal(new Set(A.IDS).size,11);
assert.equal(A.setMode('invalid'),false);
assert.ok(A.setMode('classic'));assert.equal(storage.get(A.KEY),'classic');assert.equal(fresh().mode(),'classic');
const h0=W.houses[0],calls=[],ctx={imageSmoothingEnabled:false,imageSmoothingQuality:'low',drawImage:(...a)=>calls.push(a)};
assert.equal(A.draw(ctx,h0,{x:10,y:15},16),null);assert.equal(images,0,'classic mode does not request the atlas');
A.setMode('hd');assert.equal(fresh().mode(),'hd');assert.equal(A.draw(ctx,h0,{x:10,y:15},16),null,'loading fallback');
assert.equal(images,1);img.complete=true;img.naturalWidth=768;
const ids=new Set();
for(const kind of ['heal','shop','arena','collector','fruitshop']){const b={...h0,kind};const n=A.variant(b);ids.add(n);assert.equal(n,{heal:6,shop:7,arena:8,collector:9,fruitshop:10}[kind]);}
for(const [biome,r,id] of [['Wiese',0,0],['Wiese',.5,1],['Wiese',.8,2],['Wald',.74,1],['Wald',.8,0],['Wald',.91,2],['Schneefeld',.5,3],['Wüste',.5,4],['Vulkanland',.5,5]]){const b={...h0,kind:undefined};const n=A.variant(b,{cell:()=>({biome}),region:()=>biome,hash:()=>r});assert.equal(n,id);ids.add(n);}
assert.equal(ids.size,11,'every sprite selectable');
for(const [x,y,w] of [[105,118,5],[109,138,4],[100,100,7]]){
 const b={x,y,w,h:4,door:{x:x+Math.floor(w/2),y:y+4},kind:'arena'};
 const camera={x:22,y:90},res=A.draw(ctx,b,camera,16),d=calls.at(-1),g=A.geometry(b,camera,16);
 assert.equal(res.index,8);assert.equal(res.chimney,null);assert.deepEqual(d.slice(1,5),[512,512,256,256]);
 assert.deepEqual(d.slice(5),[g.x,g.y,g.w,g.h]);assert.ok(Math.abs(g.x+g.w/2-((b.door.x+.5)*16-camera.x))<=.5);
 assert.ok(Math.abs(g.y+g.h*252/256-((b.y+b.h)*16-camera.y))<=.5);
 assert.equal(ctx.imageSmoothingEnabled,false);assert.equal(ctx.imageSmoothingQuality,'low');
}
const counts=[0,0,0];
for(let x=0;x<100;x++)for(let y=0;y<100;y++)counts[A.residential('Wiese',W.hash(x,y,849))]++;
assert.ok(Math.abs(counts[0]/10000-.5)<.02);assert.ok(Math.abs(counts[1]/10000-.3)<.02);assert.ok(Math.abs(counts[2]/10000-.2)<.02);
let count=0;
for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++){const s=W.settlement(x,y);if(!s)continue;for(const b of s.houses){assert.equal(A.variant(b),A.variant({...b}));assert.ok(W.walk(b.door.x,b.door.y));count++;}}
assert.ok(count>100);A.setMode('classic');assert.equal(A.draw(ctx,h0,{x:0,y:0},16),null);A.setMode('hd');assert.ok(A.draw(ctx,h0,{x:0,y:0},16));assert.equal(images,1,'one loaded atlas, no reload after switching');
console.log('HD house selection deterministic across',count,'actual houses; weighted sample',counts,'and classic switch persisted');
