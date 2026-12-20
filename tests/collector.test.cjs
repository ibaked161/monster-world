'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const W=require('../src/world'),I=require('../src/interiors'),M=require('../src/monsters'),N=require('../src/npc-art');
const home=W.houses.find(b=>b.kind==='collector');assert.ok(home);assert.ok(W.path(W.START.x,W.START.y,home.door.x,home.door.y));
let towns=0;for(let x=-10;x<=10;x++)for(let y=-10;y<=10;y++){
 const s=W.settlement(x,y);if(!s)continue;const c=s.houses.filter(b=>b.kind==='collector');assert.equal(c.length,s.town?1:0);if(!s.town)continue;towns++;
 const b=c[0];assert.ok(W.walk(b.door.x,b.door.y));assert.ok(W.path(s.x+2,s.y,b.door.x,b.door.y));
 for(let yy=b.y;yy<b.y+b.h;yy++)for(let xx=b.x;xx<b.x+b.w;xx++){assert.equal(W.cell(xx,yy).house,b);assert.ok(!W.walk(xx,yy));}
 assert.ok(s.houses.filter(h=>h!==b).every(h=>b.x+b.w<=h.x||h.x+h.w<=b.x||b.y+b.h<=h.y||h.y+h.h<=b.y));
 assert.deepEqual(N.profile(W.collectorNpc(b,s)),N.profile(W.collectorNpc(home)));
}
assert.ok(towns>40);
const r=I.roomFor(home);assert.equal(r.label,'Weedmon-Ankauf');assert.equal(r.entities.filter(e=>e.action==='exhibit').length,3);assert.ok(!I.hasCellar(home));
for(const e of r.entities){if(e.action)assert.notEqual(I.pathTo(r,r.spawn,e),null);for(let y=e.y;y<e.y+e.h;y++)for(let x=e.x;x<e.x+e.w;x++)assert.equal(r.entities.filter(f=>I.covers(f,x,y)).length,1);}
const st=M.fresh();assert.deepEqual(M.normalize({version:1}).collectorStock,[]);const sp='blubbi';for(let i=1;i<=8;i++){const m=M.creature(sp,i,i);m.shiny=i%2===0;st.reserve.push(m);assert.equal(M.sellMon(st,i),M.sellPrice(m));assert.equal(M.sellMon(st,i),0);}
assert.equal(st.collectorStock.length,6);assert.deepEqual(st.collectorStock.map(m=>m.level),[8,7,6,5,4,3]);assert.equal(st.collectorStock[0].shiny,true);assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(st))).collectorStock,st.collectorStock);
assert.equal(M.normalize({version:1,collectorStock:[{species:'not-a-mon'},{species:sp,level:9999,shiny:'yes'}]}).collectorStock.length,1);
let mode='classic',loads=0,images=[],calls=[];
const env={MWHouseArt:{mode:()=>mode},Image:function(){loads++;images.push(this);this.complete=false;this.naturalWidth=0}};
vm.runInNewContext(fs.readFileSync('src/collector-art.js','utf8'),env);const A=env.MWCollectorArt;
const ctx={imageSmoothingEnabled:false,drawImage:(...a)=>calls.push(a),save(){},restore(){},fillRect(){},fillText(){}};
for(const [k,size] of [['house',256],['fixtures',512]]){const b=fs.readFileSync(A.URLS[k]);assert.equal(b.toString('ascii',12,16),'VP8L');const h=b.readUInt32LE(21);assert.equal((h&0x3fff)+1,size);assert.equal(((h>>>14)&0x3fff)+1,size);assert.ok((h>>>28)&1);assert.equal(A.ready(k),false);}
assert.equal(loads,0);mode='hd';for(const [k,size] of [['house',256],['fixtures',512]]){assert.equal(A.ready(k),false);images.at(-1).complete=true;images.at(-1).naturalWidth=size;assert.equal(A.ready(k),true);}
assert.ok(A.house(ctx,{x:1,y:2,w:72,h:64}));for(const id of A.FIXTURES)assert.ok(A.fixture(ctx,id,1,2,30,30));mode='classic';assert.equal(A.house(ctx,{}),false);assert.equal(A.fixture(ctx,'case',0,0,20,20),false);
console.log('Collector: '+towns+' cities, accessible building and rooms, exclusive bounded persistent display stock, two HD atlases and classic fallback verified.');
