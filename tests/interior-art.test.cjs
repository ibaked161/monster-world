'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let mode='classic',loads=0,images=[];
const sandbox={MWHouseArt:{mode:()=>mode},Image:function(){loads++;images.push(this);this.complete=false;this.naturalWidth=0}};
vm.runInNewContext(fs.readFileSync('src/interior-art.js','utf8'),sandbox);
vm.runInNewContext(fs.readFileSync('src/interiors.js','utf8'),sandbox);
const A=sandbox.MWInteriorArt,I=sandbox.MWInteriors,ids=Object.values(A.SHEETS).flat();
assert.equal(ids.length,48);assert.equal(new Set(ids).size,48);
for(const [sheet,sprites] of Object.entries(A.SHEETS)){
 assert.equal(sprites.length,16);const bytes=fs.readFileSync(A.url(sheet));
 assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L');assert.equal(bytes[20],0x2f);
 const bits=bytes.readUInt32LE(21),size=sheet==='materials'?1024:768;
 assert.equal((bits&0x3fff)+1,size);assert.equal(((bits>>>14)&0x3fff)+1,size);
 if(sheet!=='materials')assert.equal((bits>>>28)&1,1);
 assert.ok(bytes.length<1800000,'lightweight atlas '+sheet);
}
let calls=[],ctx={fillRect(){},drawImage:(...a)=>calls.push(a),imageSmoothingEnabled:false,imageSmoothingQuality:'low'};
const home=I.ownHome(4);
I.draw(ctx,home);assert.equal(loads,0,'classic avoids loading HD atlases');assert.equal(calls.length,0);
mode='hd';I.draw(ctx,home);assert.equal(loads,3);assert.equal(calls.length,0,'pending art falls back safely');
for(const a of images){a.complete=true;a.naturalWidth=a.src.includes('materials')?1024:768;}
for(const [sheet,sprites] of Object.entries(A.SHEETS)){
 for(const [i,id] of sprites.entries()){
  if(sheet==='materials'){
   assert.ok(A.tile(ctx,id,9,10,20,30));
   assert.deepEqual(calls.at(-1).slice(1),[i%4*256+32,(i>>2)*256+64,32,32,20,30,16,16]);
   assert.deepEqual(A.sample(id,0,0),A.sample(id,8,8),'seamless coordinate repeat');
  }else{
   assert.ok(A.sprite(ctx,id,30,40,16,20));
   const [,sx,sy,sw,sh,dx,dy,dw,dh]=calls.at(-1);
   assert.ok(sx>=i%4*192&&sx+sw<=(i%4+1)*192&&sy>=(i>>2)*192&&sy+sh<=((i>>2)+1)*192,id);
   assert.deepEqual([dx,dy,dw,dh],[22,20,16,20]);
  }
 }
}
const rooms=[1,2,3,4].map(t=>I.ownHome(t));
for(const kind of ['heal','shop','arena'])rooms.push(I.roomFor({x:1,y:2,kind}));
let h=false,c=false,ab=false;
for(let x=0;x<10000&&(!h||!c||!ab);x++){
 const b={x:x*173+11,y:x*131+3},r=I.roomFor(b);
 if(!h&&r.kind==='home'){h=true;rooms.push(r);}
 if(!ab&&r.kind==='abandoned'){ab=true;rooms.push(r);}
 if(!c&&I.hasCellar(b)){c=true;rooms.push(I.roomFor(b,1));}
}
assert.equal(rooms.length,10);
for(const [kind,f,w] of [['heal','floor-heal','wall-heal'],['shop','floor-shop','wall-shop'],['arena','floor-arena','wall-arena'],['cellar','floor-cellar','wall-cellar'],['abandoned','floor-stone','wall-old']]){
 const r=rooms.find(r=>r.kind===kind);assert.equal(A.floor(r),f);assert.equal(A.wall(r),w);
}
for(const r of rooms){
 const before=JSON.stringify(r);calls.length=0;let actor=0,player=0;
 I.draw(ctx,r,{claimed:r.entities.filter(e=>e.type==='chest').map(e=>e.id),player:{py:60},drawPlayer:()=>player++,drawActor:()=>actor++});
 assert.ok(calls.some(a=>a[0].src===A.url('materials')));
 if(r.entities.some(e=>A.lookup[A.entityId(e)]?.sheet==='furniture'))assert.ok(calls.some(a=>a[0].src===A.url('furniture')));
 assert.ok(calls.some(a=>a[0].src===A.url('details')));
 for(const e of r.entities.filter(e=>!['exit','npc','monster'].includes(e.type)))assert.ok(A.entityId(e),'mapped '+e.type);
 assert.equal(JSON.stringify(r),before,'visual-only; room geometry and entity data are untouched');
 assert.equal(player,1);
 assert.equal(actor,r.entities.filter(e=>['npc','monster'].includes(e.type)).length);
}
const chest={type:'chest',x:3,y:3,w:1,h:1};assert.equal(A.entityId(chest,false),'chest-closed');assert.equal(A.entityId(chest,true),'chest-open');
assert.equal(ctx.imageSmoothingEnabled,false);assert.equal(ctx.imageSmoothingQuality,'low');assert.equal(loads,3);
mode='classic';calls.length=0;for(const r of rooms)I.draw(ctx,r);assert.equal(calls.length,0);
mode='hd';I.draw(ctx,home);assert.ok(calls.length>0);assert.equal(loads,3);
const html=fs.readFileSync('index.html','utf8');assert.ok(html.indexOf('src/interior-art.js')<html.indexOf('src/game.js'));
console.log('48 original HD interior assets, all 10 room types/tiers, load fallback, chest states, unchanged floor plans and shared toggle verified.');
