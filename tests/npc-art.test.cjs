'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const N=require('../src/npc-art.js'),world=require('../src/world.js'),M=require('../src/monsters.js');
const found=new Map(),styles=new Set(),hairs=new Set(),shirts=new Set(),skins=new Set(),templates=new Set();
for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++){
 const s=world.settlement(x,y);if(!s)continue;
 for(const n of s.npcs){
  const p=N.profile(n);assert.equal(p.id,n.id);found.set(n.id,p);styles.add(N.signature(p));hairs.add(p.hair);shirts.add(p.shirt);skins.add(p.skin);templates.add(p.template);
  assert.deepEqual(N.profile({...n}),p);assert.deepEqual(N.profile({...n,dir:'right'}),p);
 }
}
assert.ok(found.size>=500);assert.ok(styles.size>=300);assert.ok(hairs.size>=7&&shirts.size>=10&&skins.size>=6&&templates.size>=10);
delete require.cache[require.resolve('../src/world.js')];const reloaded=require('../src/world.js');
for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++){
 const s=reloaded.settlement(x,y);if(s)for(const n of s.npcs)assert.deepEqual(N.profile(n),found.get(n.id));
}
for(const t of N.TEMPLATES){const p=fs.readFileSync('assets/npcs/'+t+'.png');assert.equal(p.readUInt32BE(16),40);assert.equal(p.readUInt32BE(20),168);assert.equal(p[25],6);}
assert.equal(N.profile(world.npcs.find(n=>n.id==='lina')).template,'healer-w');
assert.equal(N.profile(world.npcs.find(n=>n.id==='tom')).template,'child-m');
const trainer=M.roadTrainer({key:'t1,2',seed:12345},12);
assert.deepEqual(N.profile(trainer),N.profile({key:trainer.key,id:'trainer',kind:trainer.kind,name:trainer.leader,pal:trainer.pal}));
assert.notEqual(N.profile({id:'h:12,22:0:room:npc',name:'Mara'}).id,N.profile({id:'h:13,22:0:room:npc',name:'Mara'}).id);
assert.ok(N.TEMPLATES.includes(N.profile({id:'constructor',name:'Mara'}).template));
const state=M.fresh(),kai=N.profile(M.rivalTrainer(state,{ch:0}));
assert.equal(kai.id,'kai');assert.equal(kai.template,'rival-kai');assert.equal(kai.native,true);
for(let ch=0;ch<16;ch++){
 const tr=M.rivalTrainer(state,{ch});
 assert.deepEqual(N.profile(tr),kai);
 assert.deepEqual(N.profile({id:'trainer',key:tr.key,kind:tr.kind,name:tr.leader,pal:tr.pal}),kai);
}
assert.notEqual(N.profile({id:'not-rival',name:'Kai',kind:'road'}).template,'rival-kai');
console.log('NPC appearance stable after world regeneration:',found.size,'NPCs,',styles.size,'distinct visual combinations; 16 sprite templates, unique Kai for every chapter verified.');
