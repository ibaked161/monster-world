const assert=require('node:assert/strict');
const MW=require('../src/world.js'),M=require('../src/monsters.js');
const s=M.fresh();
M.recruit(s,'leafenn',3);
assert.deepEqual(s.caught,['leafenn']);
// shop
s.gold=100;assert.ok(M.buy(s,'potion',2));assert.equal(s.gold,70);assert.equal(s.items.potion,4);
assert.ok(!M.buy(s,'superstone',3),'too expensive');
assert.ok(M.buy(s,'stone',1));assert.equal(s.stones,11);
// items
const mon=s.team[0];mon.hp=5;assert.ok(M.useItem(s,'potion',mon));assert.equal(mon.hp,30);
assert.ok(!M.useItem(s,'revive',mon),'revive needs fainted');
mon.hp=0;s.items.revive=1;assert.ok(M.useItem(s,'revive',mon));assert.ok(mon.hp>0);
// evolution
M.gainXP(mon,5000);assert.ok(M.canEvolve(mon));
const r=M.evolve(s,mon);assert.equal(r.into,'hainfenn');assert.equal(mon.species,'hainfenn');assert.equal(M.moves(mon).length,3);
assert.equal(s.stats.evolutions,1);assert.ok(s.caught.includes('hainfenn'));
// quests
let q=M.questInfo(s);assert.equal(q.index,0);assert.ok(!q.accepted);
M.acceptQuest(s);s.wins+=3;q=M.questInfo(s);assert.ok(q.complete);
const gold=s.gold;M.completeQuest(s);assert.equal(s.gold,gold+60);assert.equal(s.quest.index,1);
s.quest={index:3,accepted:true,base:0};assert.ok(M.bossActive(s));
// boss spawn and capture rule
const boss=M.wilds(MW,70,90,90,110,{boss:true}).find(m=>m.boss);assert.ok(boss&&MW.walk(boss.x,boss.y));
assert.equal(M.captureChance(M.creature('schattenflaum',12,0)),0);
assert.ok(!M.wilds(MW,70,90,90,110).some(m=>m.boss));
// save migration from 0.2 format keeps roster and adds new fields
const old={version:1,nextId:3,stones:4,team:[{id:1,species:'blubbi',level:5,hp:20,xp:3},{id:2,species:'honigwirr',level:2,hp:10,xp:0}],reserve:[],activeId:1,wins:7};
const n=M.normalize(JSON.parse(JSON.stringify(old)));
assert.equal(n.team.length,2);assert.equal(n.wins,7);assert.equal(n.gold,30);assert.deepEqual(n.caught.sort(),['blubbi','honigwirr']);
// every species has a sprite and NPCs are reachable
const fs=require('node:fs');for(const id of M.ORDER)assert.ok(fs.existsSync('assets/monsters/'+id+'.png'),id);
for(const npc of MW.npcs)assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>MW.path(MW.START.x,MW.START.y,npc.x+dx,npc.y+dy)),npc.id);
console.log('Monster tests passed: shop, items, evolution, quests, boss, save migration, sprites, NPC access.');
