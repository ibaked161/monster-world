'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const M=require('../src/monsters');
function decode(file){
 const png=fs.readFileSync(file),w=png.readUInt32BE(16),h=png.readUInt32BE(20),type=png[25];
 assert.equal(png[24],8);assert.ok(type===3||type===6);assert.equal(png[28],0);
 const channels=type===6?4:1,stride=w*channels;
 let alpha=Buffer.alloc(256,255),data=[];
 for(let p=8;p<png.length;){const n=png.readUInt32BE(p),tag=png.toString('ascii',p+4,p+8),chunk=png.subarray(p+8,p+8+n);if(tag==='tRNS')chunk.copy(alpha);if(tag==='IDAT')data.push(chunk);p+=n+12;}
 const raw=zlib.inflateSync(Buffer.concat(data)),out=Buffer.alloc(stride*h);
 function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)];assert.ok(f<=4);for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?out[i-channels]:0,b=y?out[i-stride]:0,c=x>=channels&&y?out[i-stride-channels]:0;out[i]=raw[y*(stride+1)+x+1]+(f===1?a:f===2?b:f===3?Math.floor((a+b)/2):f===4?paeth(a,b,c):0);}}
 return {w,h,type,channels,out,opaque:(x,y)=>type===6?out[(y*w+x)*4+3]>127:alpha[out[y*w+x]]>127};
}
const manifest=JSON.parse(fs.readFileSync('assets/monster-atlases/older-art-polish.json','utf8'));
assert.equal(manifest.revision,1);assert.equal(manifest.count,125);assert.equal(manifest.airCount,100);assert.deepEqual(manifest.atlases,[33,34]);
const revised=manifest.moves,byId=new Map(revised.map(m=>[m.id,m]));
assert.equal(revised.length,125);assert.equal(byId.size,125);
assert.deepEqual(revised.slice(0,100).map(m=>m.id),Array.from({length:100},(_,i)=>'mx'+String(701+i).padStart(4,'0')));
assert.equal(revised.filter(m=>M.SPECIES[m.id]?.type==='Luft').length,100);
for(const [i,m] of revised.entries()){
 const s=M.SPECIES[m.id];assert.ok(s);assert.equal(s.atlas,m.to.atlas);assert.equal(s.tile,m.to.tile);
 assert.equal(m.to.atlas,i<100?33:34);assert.equal(m.to.tile,i%100);
 assert.notEqual(m.from.atlas,m.to.atlas);
}
for(const family of manifest.evolutionFamilies){assert.equal(family.length,3);for(let i=0;i<2;i++){assert.equal(M.SPECIES[family[i]].evolve.into,family[i+1]);assert.equal(M.SPECIES[family[i+1]].from,family[i]);}}
const wasRepaired=s=>s?.atlas>=24&&s.atlas<=27;
const reef=require('../src/expansion-reef');
const repaired=Object.entries(M.SPECIES).filter(([id,s])=>!reef[id]&&(wasRepaired(s)||wasRepaired(byId.get(id)?.from)));
assert.equal(repaired.length,368);
const checked=Object.entries(M.SPECIES).filter(([id,s])=>!reef[id]&&(wasRepaired(s)||byId.has(id)));
const sheets=new Map(),used=new Set(),newHashes=new Set();
for(const [id,s] of checked){
 if(!sheets.has(s.atlas))sheets.set(s.atlas,decode('assets/monster-atlases/exp-'+s.atlas+'.png'));
 const img=sheets.get(s.atlas),ox=s.tile%10*96,oy=Math.floor(s.tile/10)*96;
 assert.equal(img.w,960);assert.equal(img.h,960);const k=s.atlas+':'+s.tile;assert.ok(!used.has(k));used.add(k);
 let minX=96,minY=96,maxX=-1,maxY=-1,n=0;
 for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(img.opaque(ox+x,oy+y)){n++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
 assert.ok(n>500&&n<8000,id+' must contain visible art with transparent surroundings');
 assert.ok(minX>=3&&minY>=3&&maxX<=92&&maxY<=92,id+' must fit inside the sprite cell');
 assert.ok(maxX-minX>=20&&maxY-minY>=20,id+' must not be a thin fragment');
 if(id==='mx1641'){assert.ok(maxY-minY>=60,'Blitzai must show the entire body, not a cropped upper strip');}
 if(byId.has(id)){assert.equal(img.type,6);const pixels=Buffer.alloc(96*96*4);for(let y=0;y<96;y++)img.out.copy(pixels,y*96*4,((oy+y)*960+ox)*4,((oy+y)*960+ox+96)*4);newHashes.add(crypto.createHash('sha256').update(pixels).digest('hex'));}
}
for(const id of ['mx1641','mx0506','mx0507','mx0903','mx0908','mx1577','mx1812'])assert.ok(repaired.some(([key])=>key===id));
assert.equal(newHashes.size,125);
console.log('368 historical sprite repairs remain intact; all 125 targeted replacement sprites, 100 air species and 3 evolution chains validated.');
