'use strict';
const assert=require('node:assert/strict'),M=require('../src/monsters');
const st=M.fresh(),a=M.recruit(st,'leafenn',9),b=M.recruit(st,'blubbi',5);
assert.equal(M.masteryInfo(a).wins,0);assert.equal(M.masteryInfo(b).wins,0);
assert.equal(M.equipAura(st,a.id,'flame'),false);assert.equal(M.equipAura(st,a.id,'toString'),false);
for(let i=1;i<=500;i++){
 const r=M.recordMastery(st,a.id);assert.equal(r.info.wins,i);
 assert.equal(r.rankUp,[10,25,50,100,250,500].includes(i));
 if(r.rankUp){assert.ok(r.aura);assert.ok(M.equipAura(st,a.id,r.aura));assert.equal(M.auraFor(st,a),M.AURAS[r.aura]);}
}
assert.equal(M.masteryInfo(a).title,'Unsterblicher Champion');assert.equal(M.masteryInfo(b).wins,0);
assert.equal(M.equipAura(st,b.id,'solar'),false);
assert.ok(M.evolve(st,a));assert.equal(a.species,'hainfenn');assert.equal(a.mastery,500);assert.equal(a.aura,'solar');
assert.ok(M.boxDeposit(st,a.id));assert.equal(M.findMon(st,a.id).mon.aura,'solar');assert.ok(M.equipAura(st,a.id,'none'));assert.equal(M.auraFor(st,a),null);assert.ok(M.equipAura(st,a.id,'galaxy'));
const old=M.normalize({version:1,team:[{species:'leafenn',id:1,level:3}]});assert.equal(old.team[0].mastery,0);assert.equal(old.team[0].aura,undefined);
let reloaded=M.normalize(JSON.parse(JSON.stringify(st)));assert.equal(reloaded.reserve[0].mastery,500);assert.equal(reloaded.reserve[0].aura,'galaxy');
assert.equal(M.recordMastery(st,123456),null);assert.equal(M.recordMastery(st,-1),null);
const before=JSON.stringify(st),night=21*60000,afterMidnight=25*60000,day=10*60000,next=45*60000;
assert.equal(M.marketNight(night),M.marketNight(afterMidnight));assert.equal(M.marketNight(day),null);assert.notEqual(M.marketNight(next),M.marketNight(night));
assert.equal(M.marketOffers(st,night).length,0);assert.equal(M.buyMarket(st,'shadow',night).ok,false);assert.equal(JSON.stringify(st),before);
for(let i=0;i<4;i++)st.badges.push({key:'test'+i,type:'Natur'});
assert.equal(M.marketOffers(st,day).length,0);assert.equal(M.marketOffers(st,night).length,4);
assert.equal(M.buyMarket(st,'shadow',night).ok,false);
st.gold=20000;let gold=st.gold;assert.ok(M.buyMarket(st,'shadow',night).ok);assert.equal(st.gold,gold-2800);assert.ok(st.market.shadow);assert.ok(M.equipAura(st,b.id,'shadow'));assert.equal(M.auraFor(st,b).kind,'shadow');
gold=st.gold;assert.equal(M.buyMarket(st,'shadow',next).ok,false);assert.equal(st.gold,gold);
assert.ok(M.buyMarket(st,'eliteegg',night,()=>.1).ok);assert.equal(st.eggs.length,1);const sp=M.SPECIES[st.eggs[0].species];assert.ok(sp.elite&&!sp.from&&!sp.meteorOnly&&!sp.fusionOnly&&!sp.legendary);assert.equal(st.eggs[0].shiny,true);
gold=st.gold;assert.equal(M.buyMarket(st,'eliteegg',afterMidnight).ok,false);assert.equal(st.gold,gold);
const pack=M.marketOffers(st,night).find(p=>p.items);const [item,count]=Object.entries(pack.items)[0];st.items[item]=M.ITEM_MAX;assert.equal(M.buyMarket(st,pack.id,night).ok,false);assert.equal(st.gold,gold);
st.items[item]=0;assert.ok(M.buyMarket(st,pack.id,night).ok);assert.equal(st.items[item],count);assert.equal(M.buyMarket(st,pack.id,night).ok,false);
const oldRotation=M.marketOffers(st,night).map(o=>o.id).join(',');assert.notEqual(M.marketOffers(st,next).map(o=>o.id).join(','),oldRotation);
reloaded=M.normalize(JSON.parse(JSON.stringify(st)));assert.equal(reloaded.market.shadow,true);assert.equal(M.auraFor(reloaded,reloaded.team[0]).kind,'shadow');assert.equal(M.marketOffers(reloaded,night).find(o=>o.id==='eliteegg').sold,true);
assert.ok(M.buyMarket(reloaded,'eliteegg',next,()=>.8).ok);assert.equal(M.marketOffers(reloaded,night).length,0);
reloaded.eggs.push({species:'leafenn',id:99,steps:3});const next2=69*60000;gold=reloaded.gold;assert.equal(M.buyMarket(reloaded,'eliteegg',next2).ok,false);assert.equal(reloaded.gold,gold);
const malformed=M.normalize({version:1,team:[{species:'leafenn',id:1,level:3,mastery:-10,aura:'solar'},{species:'blubbi',id:2,level:3,mastery:1,aura:'shadow'}],market:{night:-5,sold:['toString','eliteegg','eliteegg'],shadow:false}});
assert.equal(malformed.team[0].mastery,0);assert.ok(malformed.team.every(m=>!m.aura));assert.deepEqual(malformed.market.sold,['eliteegg']);
console.log('Individual mastery, six milestone auras, permanent market aura, save/evolution/box compatibility, night schedule, rotating rare stock, purchase limits and elite eggs verified.');
