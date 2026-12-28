'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const W=require('../src/world');
let mode='classic',loads=0,images=[];
const sandbox={MW:W,MWHouseArt:{mode:()=>mode},localStorage:{getItem:k=>k==='mw-world-photo-v1'?'off':null,setItem(){}},Image:function(){loads++;images.push(this);this.complete=false;this.naturalWidth=0}};
vm.runInNewContext(fs.readFileSync('src/world-art.js','utf8'),sandbox);
const A=sandbox.MWWorldArt,ids=Object.values(A.SHEETS).flat();
assert.equal(Object.keys(A.SHEETS).length,7);assert.equal(ids.length,112);assert.equal(new Set(ids).size,112);
for(const [sheet,sprites] of Object.entries(A.SHEETS)){
 assert.equal(sprites.length,16);const bytes=fs.readFileSync(A.url(sheet));
 assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L');assert.equal(bytes[20],0x2f);
 const bits=bytes.readUInt32LE(21);assert.equal((bits&0x3fff)+1,768);assert.equal(((bits>>>14)&0x3fff)+1,768);assert.equal((bits>>>28)&1,1);
 assert.ok(bytes.length<1000000,'lightweight individual atlas '+sheet);
}
let calls=[],ctx={imageSmoothingEnabled:false,imageSmoothingQuality:'low',drawImage:(...a)=>calls.push(a),save(){},restore(){},translate(){},scale(){}};
for(const id of ids)assert.equal(A.draw(ctx,id,50,80,30),false);
assert.equal(loads,0,'classic mode does not request any HD scenery atlas');
mode='hd';
assert.equal(A.draw(ctx,ids[0],50,80,30),false);assert.equal(loads,1);
assert.equal(A.draw(ctx,ids[1],50,80,30),false);assert.equal(loads,1);
images[0].complete=true;images[0].naturalWidth=768;
for(const [sheet,sprites] of Object.entries(A.SHEETS)){
 A.ready(sprites[0]);const a=images.at(-1);a.complete=true;a.naturalWidth=768;
 for(const [i,id] of sprites.entries()){
  assert.ok(A.draw(ctx,id,50,80,30),id);
  assert.deepEqual(calls.at(-1).slice(1),[i%4*192,(i>>2)*192,192,192,35,51,30,30]);
  assert.equal(calls.at(-1)[0].src,A.url(sheet));
  // Structural fit uses a valid crop within the individual cell, not a neighbor.
  assert.ok(A.draw(ctx,id,50,80,30,{width:20,height:30}));
  const [,sx,sy,sw,sh,dx,dy,dw,dh]=calls.at(-1);
  assert.ok(sx>=i%4*192&&sx+sw<=(i%4+1)*192&&sy>=(i>>2)*192&&sy+sh<=((i>>2)+1)*192,id);
  assert.deepEqual([dx,dy,dw,dh],[40,50,20,30]);
 }
}
assert.equal(loads,7);assert.equal(ctx.imageSmoothingEnabled,false);assert.equal(ctx.imageSmoothingQuality,'low');
assert.equal(A.choose('well','Wüste',.5),'well-desert');
assert.equal(A.choose('rock','snow',.5),'rock-snow');assert.equal(A.choose('rock','Vulkanland',.5),'rock-volcanic');
assert.equal(A.choose('cave','Schneefeld',.1),'cave-snow');assert.equal(A.choose('cave','Wüste',.1),'cave-sand');
for(const [kind,mix] of [['well',{'well-rustic':.55,'well-carved':.30,fountain:.15}],['lamp',{'lamp-iron':.5,'lamp-bronze':.3,'lamp-wood':.2}]]){
 const counts={};
 for(let x=0;x<100;x++)for(let y=0;y<100;y++){
  const id=A.variant(kind,'Wiese',x,y);assert.equal(id,A.variant(kind,'Wiese',x,y));counts[id]=(counts[id]||0)+1;
 }
 for(const [id,p] of Object.entries(mix))assert.ok(Math.abs(counts[id]/10000-p)<.025,id);
}
for(const kind of ['rabbit','fox','squirrel','snowhare','frog','lizard','bat','bird','hawk','riverbird','kingfisher']){
 assert.ok(A.animal(ctx,kind,30,40,-1,true,-.5));const first=calls.at(-1);
 assert.ok(A.animal(ctx,kind,30,40,1,true,.5));const second=calls.at(-1);
 assert.notDeepEqual(first.slice(1,3),second.slice(1,3),'two animation frames for '+kind);
}
const obstacles=new Set();
for(const kind of ['cut','smash','burn'])for(const z of ['Wiese','Wald','Tannenwald','Schneefeld','Wüste','Sumpf','Vulkanland','Höhle'])for(const r of [.1,.9]){
 const id=A.obstacle(kind,z,r);assert.ok(A.SHEETS.obstacles.includes(id));obstacles.add(id);
}
assert.equal(obstacles.size,16);
assert.equal(A.obstacle('cut','Wiese',.1),'hedge-green');
assert.equal(A.obstacle('smash','Schneefeld',.5),'boulder-frost');
assert.equal(A.obstacle('burn','Höhle',.5),'vines-cave');
mode='classic';for(const id of ids)assert.equal(A.draw(ctx,id,50,80,30),false);assert.equal(loads,7);
console.log('112 distinct transparent HD world sprites, lazy loading, stable weighted regional variants, animation frames, fit and classic mode validated.');
