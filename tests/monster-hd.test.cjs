'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('../src/monsters'),manifest=JSON.parse(fs.readFileSync('assets/monster-hd/manifest.json','utf8')),source=fs.readFileSync('src/monster-art.js','utf8');
assert.equal(manifest.cellSize,192);assert.equal(manifest.columns,5);assert.equal(manifest.rows,5);assert.equal(manifest.sheetSize,960);assert.equal(manifest.ids.length,manifest.originalArtCount+manifest.remasteredStarterCount+manifest.restoredCount+manifest.newArtCount);assert.equal(new Set(manifest.ids).size,manifest.ids.length);assert.ok(manifest.restoredCount>=20);
assert.equal(manifest.originalArtCount,625);assert.equal(manifest.remasteredStarterCount,8);assert.ok(Number.isInteger(manifest.newArtCount)&&manifest.newArtCount>=0);
// Newly created species must ship with HD art. Only explicitly grandfathered legacy species may use old art.
const pending=new Set(manifest.legacyPendingIds),hd=new Set(manifest.ids);
assert.equal(pending.size,manifest.legacyPendingIds.length);
for(const id of pending){assert.ok(M.SPECIES[id],'Unknown legacy species: '+id);assert.ok(!hd.has(id),'Remove restored HD species from legacy pending list: '+id);}
for(const id of Object.keys(M.SPECIES))assert.ok(hd.has(id)||pending.has(id),'New Weedmon must ship with a 192px detail sprite: '+id);
assert.equal(hd.size+pending.size,Object.keys(M.SPECIES).length);
// Every registered mount now has original or faithfully restored HD art.
for(const id of new Set(Object.values(M.MOUNTS).flat()))assert.ok(hd.has(id),'Mount missing HD art: '+id);
// Decode the dimensions and alpha bit directly from the lossless WebP header.
const pages=manifest.batches.flatMap(b=>Array.from({length:Math.ceil(b.count/25)},(_,i)=>b.startSheet+i));
assert.deepEqual(pages,Array.from({length:pages.length},(_,i)=>i));
assert.equal(manifest.batches.reduce((n,b)=>n+b.count,0),manifest.ids.length);
for(const page of pages){
 const p='assets/monster-hd/hd-'+String(page).padStart(2,'0')+'.webp',buf=fs.readFileSync(p);assert.equal(buf.toString('ascii',0,4),'RIFF');assert.equal(buf.toString('ascii',8,12),'WEBP');let lossless=false;
 for(let offset=12;offset+8<=buf.length;){const tag=buf.toString('ascii',offset,offset+4),n=buf.readUInt32LE(offset+4);assert.ok(offset+8+n<=buf.length);if(tag==='VP8L'){assert.equal(buf[offset+8],0x2f);const bits=buf.readUInt32LE(offset+9);assert.equal(1+(bits&0x3fff),960);assert.equal(1+((bits>>>14)&0x3fff),960);assert.equal((bits>>>28)&1,1,'alpha required '+p);lossless=true;}offset+=8+n+(n%2);}
 assert.ok(lossless,'lossless art '+p);assert.ok(buf.length<2e6,'mobile payload limit '+p);
}
const images=[],nodes=[],crops=[];let serial=0;
function Img(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;images.push(this);}
function makeNode(attrs){const map=new Map(Object.entries(attrs));return {src:map.get('src'),getAttribute:k=>map.get(k)||null,setAttribute:(k,v)=>map.set(k,v)};}
const context={MWMonsters:M,Image:Img,document:{querySelectorAll:s=>nodes.filter(n=>s.includes('hd="1"')?n.getAttribute('data-monster-art-hd')==='1':n.getAttribute('data-monster-art')),createElement:()=>{const c={width:0,height:0,getContext:()=>({drawImage:(...a)=>crops.push(a)}),toDataURL:()=>`data:image/png;base64,${c.width}-${++serial}`};return c;}}};vm.createContext(context);vm.runInContext(source,context);const Art=context.MWMonsterArt;
for(const [i,id] of manifest.ids.entries()){assert.ok(M.SPECIES[id],id);const s=Art.hdSlot(id);const b=manifest.batches.find(b=>i>=b.offset&&i<b.offset+b.count);assert.ok(b);assert.equal(s.sheet,b.startSheet+Math.floor((i-b.offset)/25));assert.equal(s.tile,(i-b.offset)%25);}
function finish(img){img.complete=true;img.naturalWidth=960;img.naturalHeight=960;img.onload?.();}
function parseAttrs(s){return Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));}
const id='mx1827';for(const legacyId of pending)assert.equal(Art.hdSlot(legacyId),null,'legacy HD mapping '+legacyId);
// Regular world/list art never requests a high resolution page.
assert.equal(Art.canvas(id),null);assert.equal(images.length,1);assert.ok(images[0].src.includes('monster-atlases'));finish(images[0]);const world=Art.canvas(id);assert.equal(world.width,96);assert.equal(world.height,96);assert.ok(!Art.attrs(id).includes('data-monster-art-hd='));
// Battle: standard art remains visible until HD has finished loading; only this detail is upgraded.
const normal=makeNode(parseAttrs(Art.attrs(id))),battle=makeNode(parseAttrs(Art.attrs(id,true)));nodes.push(normal,battle);const old=battle.src;assert.ok(old.includes('96-'));assert.equal(images.length,2);assert.ok(images[1].src.includes('monster-hd/hd-00.webp'));finish(images[1]);assert.ok(battle.src.includes('192-'));assert.equal(battle.getAttribute('data-monster-art-hd-ready'),'1');assert.equal(normal.src,old);assert.equal(Art.canvas(id).width,96);assert.deepEqual(crops.at(-1).slice(1),[0,0,192,192,0,0,192,192]);
// A late standard image load cannot replace an already loaded high-resolution detail.
images[0].onload();assert.ok(battle.src.includes('192-'));
// Individual starter artwork also has an HD variant, while a failed high-res download retains the original.
const starter=makeNode(parseAttrs(Art.attrs('glutdrak',true)));nodes.push(starter);const starterImg=images.at(-1);assert.ok(starterImg.src.includes('hd-25.webp'));assert.equal(starter.src,'assets/monsters/glutdrak.png');starterImg.onerror();assert.equal(parseAttrs(Art.attrs('glutdrak',true)).src,'assets/monsters/glutdrak.png');assert.equal(images.at(-1),starterImg,'failed HD should not retry each render');const legacyIndividual=[...pending].find(id=>M.SPECIES[id].atlas===undefined);if(legacyIndividual)assert.equal(parseAttrs(Art.attrs(legacyIndividual,true)).src,'assets/monsters/'+legacyIndividual+'.png');
const restored=makeNode(parseAttrs(Art.attrs('mooskrabb',true)));nodes.push(restored);const restoredImg=images.at(-1);assert.ok(restoredImg.src.includes('hd-26.webp'));assert.equal(restored.src,'assets/monsters/mooskrabb.png');finish(restoredImg);assert.ok(restored.src.includes('192-'));assert.equal(restored.getAttribute('data-monster-art-hd-ready'),'1');
// Mount art is lazy, lightweight, independently cached, and never requires
// the HD sheet to render non-ridden monsters or a legacy mount.
const mountId='sturmfalke',nImages=images.length,slot=Art.hdSlot(mountId);
assert.equal(Art.mountCanvas(mountId),null);
assert.equal(images.length,nImages+1);
const mountImg=images.at(-1);assert.ok(mountImg.src.includes('hd-27.webp'));
finish(mountImg);const mount=Art.mountCanvas(mountId);
assert.equal(mount.width,96);assert.equal(mount.height,96);
assert.deepEqual(crops.at(-1).slice(1),[slot.tile%5*192,Math.floor(slot.tile/5)*192,192,192,0,0,96,96]);
const cropCount=crops.length;assert.equal(Art.mountCanvas(mountId),mount);assert.equal(crops.length,cropCount);
assert.equal(Art.mountCanvas('glutdrak'),null,'failed HD mount still uses classic');
const beforeLegacy=images.length;assert.equal(Art.mountCanvas([...pending][0]),null);assert.equal(images.length,beforeLegacy);
assert.ok(fs.readFileSync('src/monster-ui.js','utf8').includes("art(enemy.species,spriteClass('enemy',enemy),true)"));assert.ok(fs.readFileSync('src/monster-ui.js','utf8').includes("art(ours.species,spriteClass('player',ours),true)"));assert.ok(fs.readFileSync('src/phone.js','utf8').includes('MWMonsterArt.attrs(id,true)'));
console.log(manifest.ids.length+' 192px detail sprites, '+pages.length+' lossless sheets, lazy battle/detail loading, 96px world sprites and safe fallback verified.');
