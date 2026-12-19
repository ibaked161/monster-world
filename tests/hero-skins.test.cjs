'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const M=require('../src/monsters.js');
const old=M.normalize({version:1,hero:{name:'Kai',gender:'m'},gold:900});
assert.deepEqual(old.ownedSkins,['neon']);assert.equal(M.heroSkin(old),'neon');assert.equal(old.gold,900);
assert.ok(M.buySkin(old,'explorer'));assert.equal(old.gold,550);assert.equal(M.heroSkin(old),'explorer');
assert.ok(!M.buySkin(old,'explorer'));assert.equal(old.gold,550);
assert.ok(!M.buySkin(old,'ranger'));assert.ok(!M.equipSkin(old,'ranger'));
assert.ok(!M.buySkin(old,'__proto__'));assert.ok(!M.buySkin(old,'constructor'));
assert.ok(M.equipSkin(old,'neon'));assert.equal(old.gold,550);
const newState=M.normalize(JSON.parse(JSON.stringify(old)));assert.deepEqual(newState.ownedSkins,['neon','explorer']);
assert.equal(M.heroSkin(newState),'neon');
const bad=M.normalize({version:1,ownedSkins:['neon','explorer','explorer','__proto__'],heroSkin:'ranger'});
assert.deepEqual(bad.ownedSkins,['neon','explorer']);assert.equal(M.heroSkin(bad),'neon');
for(const id of Object.keys(M.HERO_SKINS))for(const gender of ['m','w']){
 for(const preview of [false,true]){
  const p=fs.readFileSync(M.skinAsset(id,gender,preview));assert.equal(p.readUInt32BE(16),preview?40:120);assert.equal(p.readUInt32BE(20),preview?56:168);assert.equal(p[25],6);
 }
}
console.log('All 3 outfits, both genders, animated transparent atlases, purchase and save rules OK');
