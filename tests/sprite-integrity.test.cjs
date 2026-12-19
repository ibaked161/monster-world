'use strict';
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const M=require('../src/monsters');
function decode(file){
 const png=fs.readFileSync(file),w=png.readUInt32BE(16),h=png.readUInt32BE(20);
 assert.equal(png[24],8);assert.equal(png[25],3);assert.equal(png[28],0);
 let alpha=Buffer.alloc(256,255),data=[];
 for(let p=8;p<png.length;){const n=png.readUInt32BE(p),type=png.toString('ascii',p+4,p+8),chunk=png.subarray(p+8,p+8+n);if(type==='tRNS')chunk.copy(alpha);if(type==='IDAT')data.push(chunk);p+=n+12;}
 const raw=zlib.inflateSync(Buffer.concat(data)),out=Buffer.alloc(w*h);
 function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
 for(let y=0;y<h;y++){const f=raw[y*(w+1)];assert.ok(f<=4);for(let x=0;x<w;x++){const i=y*w+x,a=x?out[i-1]:0,b=y?out[i-w]:0,c=x&&y?out[i-w-1]:0;out[i]=raw[y*(w+1)+x+1]+(f===1?a:f===2?b:f===3?Math.floor((a+b)/2):f===4?paeth(a,b,c):0);}}
 return {w,h,opaque:(x,y)=>alpha[out[y*w+x]]>127};
}
const repaired=Object.entries(M.SPECIES).filter(([,s])=>s.atlas>=24&&s.atlas<=27);
assert.equal(repaired.length,368);
const sheets=new Map(),used=new Set();
for(const [id,s] of repaired){
 if(!sheets.has(s.atlas))sheets.set(s.atlas,decode('assets/monster-atlases/exp-'+s.atlas+'.png'));
 const img=sheets.get(s.atlas),ox=s.tile%10*96,oy=Math.floor(s.tile/10)*96;
 assert.equal(img.w,960);assert.equal(img.h,960);const k=s.atlas+':'+s.tile;assert.ok(!used.has(k));used.add(k);
 let minX=96,minY=96,maxX=-1,maxY=-1,n=0;
 for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(img.opaque(ox+x,oy+y)){n++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
 assert.ok(n>500&&n<8000,id+' must contain visible art with transparent surroundings');
 assert.ok(minX>=3&&minY>=3&&maxX<=92&&maxY<=92,id+' must fit inside the sprite cell');
 assert.ok(maxX-minX>=20&&maxY-minY>=20,id+' must not be a thin fragment');
 if(id==='mx1641'){assert.ok(maxY-minY>=60,'Blitzai must show the entire body, not a cropped upper strip');}
}
for(const id of ['mx1641','mx0506','mx0507','mx0903','mx0908','mx1577','mx1812'])assert.ok(repaired.some(([key])=>key===id));
console.log('368 repaired Weedmon sprites decoded and validated; Blitzai full body verified.');
