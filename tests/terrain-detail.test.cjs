const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const W=require('../src/world.js'),A=require('../src/terrain-detail.js'),{T}=W;
test('HD detail atlases, shore/rail geometry, seamless moving samples and classic fallback',()=>{
 let mode='classic',loads=0,images=[];
 global.MWHouseArt={mode:()=>mode};global.Image=class{set src(s){this.path=s;this.complete=false;this.naturalWidth=0;loads++;images.push(this)}};
 assert.equal(A.ready(),false);assert.equal(loads,0);mode='hd';
 for(const [sheet,size] of [['materials',1152],['props',768]]){
  assert.equal(A.ready(sheet),false);
  const bytes=fs.readFileSync(path.join(__dirname,'..',A.url(sheet)));
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',12,16),'VP8L');
  const h=bytes.readUInt32LE(21);assert.equal((h&0x3fff)+1,size);assert.equal(((h>>>14)&0x3fff)+1,size);
  if(sheet==='props')assert.ok((h>>>28)&1);
  images.at(-1).naturalWidth=size;images.at(-1).complete=true;assert.equal(A.ready(sheet),true);
 }
 assert.equal(loads,2);assert.equal(A.material(T.WATER,'Sumpf'),'swamp');assert.equal(A.material(T.WATER,'See'),'lake');assert.equal(A.material(T.LAVA,'Vulkanland'),'lava-crust');
 assert.deepEqual(A.sample('river',-1,-1,31,31),[255,255,32,32]);
 assert.deepEqual(A.sample('river',7,7,32,32),[0,0,32,32]);
 const calls=[],no=()=>{},c={drawImage:(...a)=>calls.push(a),save:no,restore:no,beginPath:no,rect:no,clip:no,translate:no,rotate:no,fillRect:no,globalAlpha:1,imageSmoothingEnabled:false};
 for(const id of A.SHEETS.props)assert.equal(A.prop(c,id,0,0,16,16),true,id);
 const lake=(x,y)=>x===0&&y===0?T.WATER:T.GRASS;A.reset();calls.length=0;
 assert.equal(A.bankMask(T.WATER,0,0,lake),15);
 assert.ok(A.base(c,T.WATER,'See',0,0,0,0,16,lake));assert.equal(calls.filter(a=>a[0].path.includes('props')).length,4);
 calls.length=0;assert.ok(A.flow(c,T.WATER,'See',0,0,0,0,16,0,lake));assert.equal(calls.length,0);
 A.flow(c,T.WATER,'See',0,0,0,0,16,1000,lake);const sample=calls[0].slice(1,5);assert.deepEqual(calls[0].slice(-4),[4,4,8,8]);
 A.flow(c,T.WATER,'See',0,0,0,0,16,3000,lake);assert.notDeepEqual(calls[1].slice(1,5),sample);assert.equal(c.globalAlpha,1);
 const h=(x,y)=>y===0&&Math.abs(x)<=3?T.BRIDGE:T.WATER,v=(x,y)=>x===0&&Math.abs(y)<=3?T.BRIDGE:T.WATER;
 assert.equal(A.bridgeAxis(0,0,h),'h');assert.equal(A.bridgeAxis(0,0,v),'v');
 calls.length=0;A.bridge(c,'Wiese',0,0,0,0,16,h);assert.equal(calls.length,3);
 calls.length=0;A.bridge(c,'snow',0,0,0,0,16,v);assert.equal(calls.length,3);
 calls.length=0;A.bridge(c,'Wiese',0,0,0,0,16,(x,y)=>x===0&&y===0?T.BRIDGE:T.GRASS);assert.equal(calls.length,1);
 A.reset();assert.equal(A.bankMask(T.WATER,0,0,()=>T.WATER),0);
 calls.length=0;assert.ok(A.cliff(c,'Höhle',0,0,0,0,16,()=>T.GRASS));assert.equal(calls.length,1);
 mode='classic';calls.length=0;assert.equal(A.base(c,T.WATER,'',0,0,0,0,16,lake),false);assert.equal(A.prop(c,'bobber',0,0,5,7),false);assert.equal(calls.length,0);
});
