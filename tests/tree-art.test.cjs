const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const W=require('../src/world.js');
const bytes=fs.readFileSync('assets/trees/trees-v1.webp');
assert.equal(bytes.toString('ascii',0,4),'RIFF');
assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L');
assert.equal(bytes[20],0x2f);
const info=bytes.readUInt32LE(21);
assert.equal((info&0x3fff)+1,768);
assert.equal(((info>>>14)&0x3fff)+1,768);
assert.equal((info>>>28)&1,1,'atlas has alpha');
assert.ok(bytes.length<1000000,'mobile-friendly single atlas');
let mode='classic',loads=0,loaded;
const sandbox={MW:W,MWHouseArt:{mode:()=>mode},Image:function(){loads++;loaded=this;this.complete=false;this.naturalWidth=0}};
vm.runInNewContext(fs.readFileSync('src/tree-art.js','utf8'),sandbox);
const art=sandbox.MWTreeArt;
assert.equal(art.IDS.length,16);
assert.equal(art.ready(),false);assert.equal(loads,0);
mode='hd';assert.equal(art.ready(),false);assert.equal(loads,1);
assert.equal(loaded.src,art.URL);
const calls=[],ctx={imageSmoothingEnabled:false,imageSmoothingQuality:'low',drawImage:(...a)=>calls.push(a)};
assert.equal(art.draw(ctx,'tree','',10,20,50,80),false);assert.equal(calls.length,0);
loaded.complete=true;loaded.naturalWidth=768;
assert.ok(art.ready());
const regions=[
 ['tree','Wiese',[[0,.45],[1,.30],[2,.20],[3,.05]]],
 ['tree','Wald',[[0,.5],[1,.3],[2,.18],[3,.02]]],
 ['tree','Blütenwiese',[[3,.6],[0,.2],[1,.2]]],
 ['pine','Tannenwald',[[4,.45],[5,.45],[6,.1]]],
 ['pine','Bergland',[[6,.55],[5,.25],[4,.20]]],
 ['pine','Schneefeld',[[7,.6],[8,.4]]],
 ['tree','snow',[[9,1]]],
 ['swamptree','Sumpf',[[10,.55],[11,.45]]],
 ['deadtree','Vulkanland',[[12,.65],[13,.35]]],
 ['cactus','Wüste',[[14,.65],[15,.35]]]
];
const seen=new Set();
for(const [kind,z,mix] of regions){
 const counts=new Map();
 for(let x=0;x<100;x++)for(let y=0;y<100;y++){
  const i=art.variant(kind,z,x,y);
  assert.equal(i,art.variant(kind,z,x,y));seen.add(i);
  counts.set(i,(counts.get(i)||0)+1);
 }
 assert.equal(counts.size,mix.length);
 for(const [i,p] of mix)assert.ok(Math.abs(counts.get(i)/10000-p)<.025,kind+' '+z+' '+i);
}
assert.equal(seen.size,16);
const i=art.variant('tree','Wiese',10,20),{size,offset}=art.geometry(i,10,20);
assert.equal(art.draw(ctx,'tree','Wiese',10,20,50,80),true);
assert.deepEqual(calls.at(-1),[loaded,i%4*192,Math.floor(i/4)*192,192,192,Math.round(50-size/2),80-offset,size,size]);
assert.equal(ctx.imageSmoothingEnabled,false);assert.equal(ctx.imageSmoothingQuality,'low');
assert.equal(loads,1);
mode='classic';assert.equal(art.ready(),false);assert.equal(art.draw(ctx,'tree','',10,20,50,80),false);assert.equal(calls.length,1);
mode='hd';assert.equal(art.ready(),true);assert.equal(loads,1);
console.log('16 transparent vegetation sprites, weighted distributions, stable root and shared HD toggle validated');
