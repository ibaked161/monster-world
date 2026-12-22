'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib');
const M=require('../src/monsters'),W=require('../src/world'),frontier=require('../src/expansion-frontier');
const ids=Object.keys(frontier), newIds=new Set(ids);
assert.equal(ids.length,500);
const artRevision=JSON.parse(fs.readFileSync('assets/monster-atlases/frontier-art.json','utf8'));
assert.equal(artRevision.count,ids.length);assert.equal(artRevision.revision,2);assert.deepEqual(artRevision.atlases,[28,29,30,31,32]);
assert.deepEqual(M.ORDER.slice(2476,2976),ids);
assert.equal(M.ORDER.length,3244);assert.equal(M.CATCHABLE,3243);
assert.equal(new Set(M.ORDER.map(id=>M.SPECIES[id].name)).size,3244);
assert.equal(ids.filter(id=>frontier[id].from).length,100);
assert.equal(ids.filter(id=>frontier[id].legendary).length,20);
assert.equal(ids.filter(id=>frontier[id].elite).length,40);
const sql=fs.readFileSync('supabase/monster-expansion-frontier.sql','utf8');
assert.ok(sql.includes('generate_series(1, 2326)'));
const sheets=new Map(),hashes=new Set(),tiles=new Set();
function decode(path,size=960){
 const src=fs.readFileSync(path),w=src.readUInt32BE(16),h=src.readUInt32BE(20);
 assert.equal(w,size);assert.equal(h,size);assert.equal(src[24],8);assert.equal(src[25],6);
 const data=[];for(let p=8;p<src.length;){const n=src.readUInt32BE(p),t=src.toString('ascii',p+4,p+8);if(t==='IDAT')data.push(src.subarray(p+8,p+8+n));p+=n+12;}
 const raw=zlib.inflateSync(Buffer.concat(data)),stride=w*4,out=Buffer.alloc(stride*h);
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c};
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)];for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=4?out[i-4]:0,b=y?out[i-stride]:0,c=x>=4&&y?out[i-stride-4]:0;out[i]=raw[y*(stride+1)+x+1]+(f===1?a:f===2?b:f===3?Math.floor((a+b)/2):f===4?paeth(a,b,c):0);}}
 return out;
}
for(const id of ids){
 const s=frontier[id];assert.ok(M.TYPES.includes(s.type));assert.ok(s.minLevel>=2);assert.ok(M.learnset(id).length>=4);
 assert.ok(Object.values(M.POOLS).some(p=>p.includes(id)));
 const key=s.atlas+':'+s.tile;assert.ok(!tiles.has(key));tiles.add(key);
 if(!sheets.has(s.atlas))sheets.set(s.atlas,decode('assets/monster-atlases/exp-'+s.atlas+'.png'));
 const pixels=sheets.get(s.atlas),ox=s.tile%10*96,oy=Math.floor(s.tile/10)*96,buf=Buffer.alloc(96*96*4);let n=0;
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){const p=((oy+y)*960+ox+x)*4,i=(y*96+x)*4;pixels.copy(buf,i,p,p+4);if(buf[i+3]){n++;assert.ok(x>=3&&x<=92&&y>=3&&y<=92,id+' transparent margin');}}
 assert.ok(n>500&&n<8000,id+' visible alpha');hashes.add(crypto.createHash('sha256').update(buf).digest('hex'));
 if(['mx2203','mx2204','mx2205'].includes(id)){const override=decode('assets/monster-overrides/'+id+'.png',96);assert.deepEqual(buf,override,id+' custom sprite must match atlas tile');}
 if(s.evolve){const next=frontier[s.evolve.into];assert.equal(next.from,id);assert.equal(next.type,s.type);assert.ok(next.minLevel>s.minLevel);const m=M.creature(id,s.evolve.level,1);assert.ok(M.canEvolve(m));M.evolve(M.fresh(),m);assert.equal(m.species,s.evolve.into);}
 const save=M.fresh();M.recruit(save,id,Math.max(s.minLevel,5));assert.ok(M.normalize(JSON.parse(JSON.stringify(save))).team.some(m=>m.species===id));
}
assert.equal(hashes.size,500);
const sample={START:W.START,T:{GRASS:1},hash:W.hash,walk:()=>true,terrain:()=>1,cell:()=>({}),isCave:()=>false,isHome:()=>false};
const found=new Set();
for(const area of Object.keys(M.POOLS)){
 const world={...sample,biome:()=>area};
 for(const m of M.wilds(world,1800,1800,4200,4200,{})){
  assert.ok(M.isSpecies(m.species));const s=M.SPECIES[m.species];if(newIds.has(m.species)){assert.ok(m.level>=s.minLevel);found.add(m.species);}
 }
}
assert.equal(found.size,500,'Every new species must occur in the sampled biomes');
console.log('500 new unique transparent sprites; 50 evolution families; all new species spawn, battle and save compatibility OK');

