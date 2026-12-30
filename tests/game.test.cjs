const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const noop=()=>{};
const drawCalls=[], loadedImages=[],spriteDraws=[],scales=[],transforms=[];
const ctx={setTransform:(...a)=>transforms.push(a),quadraticCurveTo:noop,scale:(...a)=>scales.push(a),toDataURL:()=>'',createRadialGradient:()=>({addColorStop:noop}),clearRect:noop,rect:noop,clip:noop,stroke:noop,getImageData:()=>({data:new Uint8ClampedArray(16)}),save:noop,restore:noop,translate:noop,rotate:noop,moveTo:noop,lineTo:noop,arc:noop,closePath:noop,fillRect:function(){drawCalls.push(this.fillStyle)},drawImage:function(...a){drawCalls.push('sprite');spriteDraws.push(a)},strokeRect:noop,fillText:noop,beginPath:noop,ellipse:noop,fill:noop,putImageData:noop,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})};
const nodes={};
function element(){return {toDataURL:()=> 'data:image/png;base64,test',hidden:true,innerHTML:'',textContent:'',width:0,height:0,handlers:{},getContext:()=>ctx,getBoundingClientRect:()=>({width:390,height:844,left:0,top:0}),addEventListener(n,f){this.handlers[n]=f},setAttribute:noop,classList:{add:noop,remove:noop,toggle:noop}}}
let raf,stored,storedMonster,storedHouseArt;
const MonsterUIref={};const sandbox={fetch:()=>Promise.reject(new Error('offline')),crypto:require('node:crypto').webcrypto,document:{getElementById:id=>nodes[id]??=element(),createElement:element},window:{addEventListener:noop},requestAnimationFrame:f=>raf=f,localStorage:{getItem:k=>k==='mw-house-art-v1'?storedHouseArt||null:null,setItem:(k,v)=>{if(k==='mw-house-art-v1')storedHouseArt=v;if(k==='mw-v1')stored=v;if(k==='mw-monsters-v1')storedMonster=v}},Image:function(){this.complete=true;this.naturalWidth=64;Object.defineProperty(this,'src',{get:()=>this._src,set:v=>{this._src=v;if(v.includes('/terrain/terrain-v1.webp'))this.naturalWidth=1280;if(v.includes('/terrain-detail/'))this.naturalWidth=v.includes('materials-v1.webp')?1152:768;if(v.includes('/frontiers/'))this.naturalWidth=576;if(v.includes('/world-hd/'))this.naturalWidth=768;if(v.includes('/interior-hd/'))this.naturalWidth=v.includes('materials-v1.webp')?1024:v.includes('collector-v1.webp')?512:768;if(v.includes('/houses/collector-v1.webp'))this.naturalWidth=256;if(v.includes('/trees/trees-v1.webp'))this.naturalWidth=768;if(v.includes('/houses/houses-v1.webp'))this.naturalWidth=768;if(v.includes('/home/garden-v1.webp'))this.naturalWidth=512;if(v.includes('/monster-atlases/'))this.naturalWidth=960;if(v.includes('/monster-hd/')){this.complete=false;this.naturalWidth=this.naturalHeight=0;}if(v.includes('/heroes/'))this.naturalWidth=120;if(v.includes('/npcs/'))this.naturalWidth=40;}});loadedImages.push(this)},setInterval:noop,performance:{now:()=>0},navigator:{},setTimeout:noop,clearTimeout:noop,console};
sandbox.window=sandbox;sandbox.addEventListener=noop;vm.createContext(sandbox);
for(const f of ['src/world.js','src/interiors.js','src/mega-species.js','src/expansion-2000.js','src/expansion-frontier.js','src/expansion-reef.js','src/expansion-space.js','src/expansion-space-2.js','src/expansion-ancients.js','src/expansion-mythical.js','src/world-frontiers.js','src/world-legends.js','src/world-shadow.js','src/monsters.js','src/world-adventure.js','src/online.js','src/npc-art.js','src/monster-art.js','src/battle-fx.js','src/cards.js','src/monster-ui.js','src/world-life.js','src/home-art.js','src/house-art.js','src/terrain-art.js','src/tree-art.js','src/world-art.js','src/interior-art.js','src/terrain-detail.js','src/collector-art.js','src/game.js','src/phone.js']){
 let source=fs.readFileSync(f,'utf8');
 // Expose the renderer only inside the VM test harness.
 if(f==='src/game.js')source=source.replace('function house(b){','globalThis.testRenderHouse=house;globalThis.testTreeObject=drawTreeObject;globalThis.testWorldProp=drawWorldProp;globalThis.testWorldObjects={drawLamp,drawCart,drawStall,drawAdventure,drawObstacle,drawNest,drawWorldEvent,drawRustle};globalThis.testTerrain={chunk:getChunk,draw,ground,mode:()=>terrainHD,detail:()=>terrainDetailHD};\nfunction house(b){').replace('function drawHeroSprite(x,y,dir,moving,walkTime){','globalThis.testHeroSprite=drawHeroSprite;\nfunction drawHeroSprite(x,y,dir,moving,walkTime){').replace('function drawWild(mon){','globalThis.testDrawWild=drawWild;globalThis.testWildLife={position:wildPosition,wander:mon=>wanderRoute(mon,0),freeze:mon=>{pendingAction=mon?{type:"wild",mon}:null}};\nfunction drawWild(mon){').replace('function drawMounted(){','globalThis.testMount={draw:drawMounted,mode:m=>mount=m,seats:MOUNT_SEATS,position:(x,y)=>{hero.tx=x;hero.ty=y;},direction:d=>hero.dir=d};\nfunction drawMounted(){').replace('function indoorLayout(){','globalThis.testHouse={get:()=>indoor,layout:indoorLayout,teleport,enterHouse,enterInterior,leaveInterior,interiorNpc,restoreInterior,homePlotLayout,indoorMove,updateIndoor,drawHomePlot};globalThis.testExpedition={enterExpedition,expeditionAction,drawExpedition};globalThis.testBlackMarket={spots:blackMarkets,aura:drawMonAura};globalThis.testFrontiers={enterRift,refreshRiftRoom,realmAction,frontierTick,drawRift,frontierSpot,hunter:()=>hunter};globalThis.testHealerTravel={advance:advanceHealerTravel,draw:drawHealerTravel,active:()=>!!healerTravel};\nfunction indoorLayout(){');
 vm.runInContext(source,sandbox,{filename:f});
}
const wild={species:'minzhopp',x:117,y:124,level:2};
drawCalls.length=0;sandbox.testDrawWild(wild);
assert.ok(drawCalls.includes('sprite'),'loaded wild sprite rendered');
assert.ok(!drawCalls.includes('#e6b45e'),'loaded sprite must not have a yellow placeholder');
assert.deepEqual(transforms.at(-1),[2,0,0,2,0,0],'world canvas uses twice the logical resolution');
assert.equal(nodes.world.width,390);
assert.equal(nodes.world.height,844);
assert.deepEqual(spriteDraws.at(-1).slice(-2),[25,25],'ordinary Weedmon gets a larger clear silhouette');
assert.equal(ctx.imageSmoothingEnabled,false,'pixel terrain rendering stays crisp');
const photoCropStart=spriteDraws.length;nodes.camShutter.handlers.click();
const photoCrop=spriteDraws.slice(photoCropStart).find(a=>a[0]===nodes.world);
assert.deepEqual(photoCrop.slice(1),[32,168,326,438,0,0,163,219],'camera samples the correct high-resolution viewport');
drawCalls.length=0;sandbox.testDrawWild({...wild,shiny:true});
assert.ok(drawCalls.includes('sprite'),'shiny sprite rendered');
assert.ok(!drawCalls.includes('#e6b45e'),'shiny sprite must not have a yellow placeholder');
const wildImage=loadedImages.find(img=>img.src==='assets/monsters/minzhopp.png');
assert.ok(wildImage);wildImage.complete=false;wildImage.naturalWidth=0;
drawCalls.length=0;sandbox.testDrawWild(wild);
assert.ok(drawCalls.includes('#e6b45e'),'unloaded sprite uses its fallback');
assert.ok(!drawCalls.includes('sprite'),'unloaded sprite not drawn');
wildImage.complete=true;wildImage.naturalWidth=64;
console.log('Wild sprite regression: loaded, shiny and missing sprites OK');
const moving={...wild,key:'wildtest'};
const life=sandbox.testWildLife,step=life.wander(moving);
if(step){assert.ok(step.length>=2&&step.length<=7,'Weg 1–6 Felder');for(const q of step.slice(1)){const c=sandbox.MW.cell(q.x,q.y);assert.equal(c.t,sandbox.MW.T.GRASS);assert.ok(!c.object&&!c.settlement);assert.ok(sandbox.MW.walk(q.x,q.y));}}
const before=life.position(moving);
life.freeze({...moving,renderPos:{x:1234,y:2345,face:-1,tx:moving.x,ty:moving.y}});
const held=life.position(moving);assert.equal(held.mode,'watch');assert.equal(held.face,-1);
assert.equal(held.tx,moving.x);assert.equal(held.ty,moving.y);
life.freeze(null);assert.equal(life.position(moving).x,before.x);

assert.ok(nodes.coords.textContent.includes('111 / 130'));
assert.equal(nodes.monsterOverlay.hidden,false,'hero creation opens first');
const click=(action,id)=>nodes.monsterContent.handlers.click({target:{closest:()=>({disabled:false,dataset:{action,id}})}});
nodes.heroName=element();click('gender','w');nodes.heroName.value='Kira<b>';click('herodone');
assert.equal(sandbox.MonsterUI.hero(),null,'invalid characters are rejected');
nodes.heroName.value='Arschloch';click('herodone');assert.equal(sandbox.MonsterUI.hero(),null,'bad words are rejected');
nodes.heroName.value=' Kira ';click('herodone');
(async()=>{await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
assert.equal(sandbox.MonsterUI.hero().name,'Kira');assert.equal(sandbox.MonsterUI.hero().gender,'w');
nodes.monsterContent.handlers.click({target:{closest:()=>({disabled:false,dataset:{action:'starter',id:'blubbi'}})}});
assert.equal(nodes.monsterOverlay.hidden,true);
nodes.world.handlers.pointerdown({pointerType:'touch',clientX:195,clientY:280});
for(let i=1;i<200;i++)raf(i*16.67);
assert.ok(!nodes.coords.textContent.includes('111 / 130'));
assert.ok(stored);
nodes.phoneToggle.handlers.click();assert.equal(nodes.phoneOverlay.hidden,false);
for(const a of ['frontiers','map','dex','msg','rank','badge','cam','ach','trade','cloud','items','skins','settings']){nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{app:a}})}});assert.ok(nodes.phoneScreen.innerHTML.length>100,a);}
// The actual phone settings switches graphics immediately and keeps both
// modes intact. The art option is separate from the monster/world save.
const ha=sandbox.MWHouseArt,ta=sandbox.MWTerrainArt,build=sandbox.MW.houses[0];
assert.equal(ta.ready(),true);
assert.ok(ta.drawNamed(ctx,'grass',111,126,0,0,16));
assert.ok(nodes.phoneScreen.innerHTML.includes('data-p="houseart" data-id="hd"'));
assert.equal(ha.mode(),'hd');
spriteDraws.length=0;sandbox.testRenderHouse(build);
assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/houses/houses-v1.webp'));
assert.ok(nodes.phoneScreen.innerHTML.includes('Bäume'));
const vegetation=['tree','pine','deadtree','swamptree','cactus'];
function checkVegetation(hd){
 for(const kind of vegetation){
  spriteDraws.length=0;drawCalls.length=0;
  assert.equal(sandbox.testTreeObject(kind,111,126,60,90),hd);
  assert.equal(spriteDraws.some(a=>a[0]?.src==='assets/trees/trees-v1.webp'),hd);
  if(!hd)assert.ok(drawCalls.length>0,'classic '+kind+' still rendered');
 }
}
checkVegetation(true);
function checkWorldProps(hd){
 for(const kind of ['well','rock','flower','reed','bones','cave','exit','up','down','chest','crystal']){
  spriteDraws.length=0;drawCalls.length=0;
  assert.equal(sandbox.testWorldProp(kind,111,126,60,90),hd,kind);
  assert.equal(spriteDraws.some(a=>a[0]?.src?.includes('/world-hd/')),hd,kind);
  if(!hd)assert.ok(drawCalls.length>0,kind+' classic fallback');
 }
 const props=sandbox.testWorldObjects;
 for(const fn of [()=>props.drawLamp({x:111,y:126}),()=>props.drawCart({dir:'right'},60,90),()=>props.drawObstacle('cut',60,90,.5),()=>props.drawAdventure({x:111,y:126,kind:'material',material:'ore',id:'test'}),()=>props.drawNest({x:111,y:126}),()=>props.drawWorldEvent({x:111,y:126,type:'meteor',fallAt:Date.now()-4000}),()=>sandbox.MWLife.drawWildlife(ctx,{kind:'rabbit',face:1,moving:true,phase:2},60,90)]){
  spriteDraws.length=0;fn();assert.equal(spriteDraws.some(a=>a[0]?.src?.includes('/world-hd/')),hd,'HD setting affects scenery and wildlife');
 }
}
checkWorldProps(true);
const artSave=JSON.stringify(sandbox.MonsterUI.getState());
nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{p:'houseart',id:'classic'}})}});
assert.equal(ha.mode(),'classic');assert.equal(storedHouseArt,'classic');assert.equal(ta.ready(),false);assert.equal(ta.drawNamed(ctx,'grass',0,0,0,0,16),false);
assert.match(nodes.phoneScreen.innerHTML,/data-p="houseart" data-id="classic" aria-pressed="true"/);
spriteDraws.length=0;drawCalls.length=0;sandbox.testRenderHouse(build);
assert.ok(!spriteDraws.some(a=>a[0]?.src==='assets/houses/houses-v1.webp'));
assert.ok(drawCalls.includes('#e1c59a'),'original classic building drawing still works');
checkVegetation(false);checkWorldProps(false);
nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{p:'houseart',id:'hd'}})}});checkVegetation(true);checkWorldProps(true);
assert.equal(storedHouseArt,'hd');assert.equal(ta.ready(),true);assert.ok(ta.drawNamed(ctx,'grass',0,0,0,0,16));assert.equal(JSON.stringify(sandbox.MonsterUI.getState()),artSave);
spriteDraws.length=0;sandbox.testRenderHouse(build);assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/houses/houses-v1.webp'));
// Kai's actual world renderer and talk portrait always use the authored sheet.
const rival=sandbox.MWMonsters.rivalTrainer(sandbox.MonsterUI.getState(),{ch:0});
const rivalLater=sandbox.MWMonsters.rivalTrainer(sandbox.MonsterUI.getState(),{ch:8});
const NA=sandbox.MWNpcArt;
assert.equal(NA.portrait(rival),NA.portrait({kind:'rival',key:rivalLater.key,name:rivalLater.leader}));
for(const [dir,row] of [['down',0],['up',1],['left',2],['right',2]]){
 spriteDraws.length=0;assert.ok(NA.draw(ctx,rival,30,50,dir));
 const call=spriteDraws.find(a=>a[0]?.src==='assets/npcs/rival-kai.png');
 assert.ok(call,'Kai uses dedicated sprite');assert.equal(call[2],row*56);
}
for(const [kind,z] of [['cut','Wald'],['smash','Schneefeld'],['burn','Sumpf']]){
 spriteDraws.length=0;sandbox.testWorldObjects.drawObstacle(kind,60,90,.5,z);
 assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/world-hd/obstacles-v1.webp'));
}
const oa=loadedImages.find(im=>im.src==='assets/world-hd/obstacles-v1.webp');assert.ok(oa);
oa.complete=false;spriteDraws.length=0;sandbox.testWorldObjects.drawObstacle('burn',60,90,.5,'Sumpf');assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/world-hd/special-v1.webp'));oa.complete=true;
ha.setMode('classic');spriteDraws.length=0;sandbox.testWorldObjects.drawObstacle('burn',60,90,.5,'Sumpf');assert.ok(!spriteDraws.some(a=>a[0]?.src?.includes('/world-hd/')));
ha.setMode('hd');
const tt=sandbox.testTerrain;
tt.draw();assert.equal(tt.mode(),true);assert.equal(tt.detail(),true);assert.equal(tt.chunk(3,3).width,1024);
ha.setMode('classic');tt.draw();assert.equal(tt.mode(),false);assert.equal(tt.detail(),false);assert.equal(tt.chunk(3,3).width,512);
ha.setMode('hd');tt.draw();assert.equal(tt.chunk(3,3).width,1024);
// Ground vegetation is static and never redrawn per frame once visible chunks are cached.
const drawGroundOriginal=sandbox.MWLife.ground;
let grassCalls=0;
sandbox.MWLife.ground=(...args)=>{if(args[6]==='grass'){grassCalls++;assert.equal(args[5],0);}return drawGroundOriginal(...args);};
for(const mode of ['hd','classic','hd']){
 ha.setMode(mode);sandbox.Game.refreshTerrain();grassCalls=0;tt.draw();assert.ok(grassCalls>0);
 const baked=grassCalls;tt.draw();assert.equal(grassCalls,baked,'stationary grass reuses cached chunks');
}
// An asynchronously loaded grass atlas must regenerate chunks, not leave fallback art permanently cached.
const grassAtlas=loadedImages.find(im=>im.src==='assets/world-hd/air-v1.webp');
assert.ok(grassAtlas);grassAtlas.complete=false;tt.draw();const beforeGrassLoad=grassCalls;
grassAtlas.complete=true;tt.draw();assert.ok(grassCalls>beforeGrassLoad);
sandbox.MWLife.ground=drawGroundOriginal;
console.log('Unified texture setting, terrain chunk invalidation and original graphics validated; save unchanged');
assert.ok(sandbox.MonsterUI.getState().messages.some(m=>m.id==='welcome'));
nodes.phoneToggle.handlers.click();assert.equal(nodes.phoneOverlay.hidden,true);
// Opening any house, collecting by tapping, leaving and re-entering.
const W=sandbox.MW,I=sandbox.MWInteriors,H=sandbox.testHouse;
const st=sandbox.MonsterUI.getState(),M=sandbox.MWMonsters;
assert.equal(M.heroSkin(st),'neon');
spriteDraws.length=0;scales.length=0;sandbox.testHeroSprite(10,20,'right',true,.1);
const heroDraw=spriteDraws.find(a=>a[0]?.src==='assets/heroes/neon-w.png');
assert.ok(heroDraw,'new female hero sheet drawn');
assert.deepEqual(heroDraw.slice(1,5),[40,112,40,56],'walk frame and side view');
assert.ok(scales.some(a=>a[0]===-1&&a[1]===1),'right side mirrored');
// Buy successfully, reject duplicate, reject unaffordable, free reskin in phone.
st.gold=450;sandbox.MonsterUI.openBuilding('shop');click('shoptab','skins');
assert.ok(nodes.monsterContent.innerHTML.includes('Smaragd-Entdecker'));
click('buyskin','explorer');assert.equal(st.gold,100);assert.equal(M.heroSkin(st),'explorer');
assert.ok(nodes.monsterContent.innerHTML.includes('✓ Angelegt'));
click('buyskin','explorer');assert.equal(st.gold,100);
click('buyskin','ranger');assert.equal(st.gold,100);assert.equal(M.heroSkin(st),'explorer');
click('close');
nodes.phoneToggle.handlers.click();nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{app:'skins'}})}});
assert.ok(nodes.phoneScreen.innerHTML.includes('Freigeschaltet')||nodes.phoneScreen.innerHTML.includes('Angelegt'));
nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{p:'equipskin',id:'neon'}})}});
assert.equal(M.heroSkin(st),'neon');assert.equal(st.gold,100);
nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{p:'equipskin',id:'ranger'}})}});
assert.equal(M.heroSkin(st),'neon');
nodes.phoneToggle.handlers.click();assert.equal(nodes.phoneOverlay.hidden,true);
const restored=M.normalize(JSON.parse(storedMonster));assert.ok(restored.ownedSkins.includes('explorer'));assert.equal(M.heroSkin(restored),'neon');
console.log('Wardrobe purchase/duplicate/insufficient balance/equip/save and animated rendering OK');

// A seated pose uses the existing hero skin but never redraws the mount over it.
const riding=sandbox.testMount,oldTeam=st.team,oldActive=st.activeId,oldPos=sandbox.Game.hero();M.equipSkin(st,'explorer');
for(const species of new Set(Object.values(M.MOUNTS).flat())){
 const seat=riding.seats[species];assert.ok(seat&&seat.every(v=>v>0&&v<1),'saddle fitted for '+species);
}
for(const [mode,species] of [['ride','glutdrak'],['ride','gletscherluchs'],['fly','sturmfalke'],['ride','moospanzer'],['fly','eklipsenflatter']]){
 st.team=[M.creature(species,40,999)];st.activeId=999;riding.mode(mode);
 for(const dir of ['left','right','up','down']){
  riding.direction(dir);spriteDraws.length=0;assert.equal(riding.draw(),true);
  assert.equal(spriteDraws.filter(a=>a[0]?.src==='assets/monsters/'+species+'.png').length,1,'mount art rendered once');
  const rider=spriteDraws.find(a=>a[0]?.src==='assets/heroes/explorer-w.png');
  assert.ok(rider,'equipped female skin retained when riding');
  assert.deepEqual(rider.slice(1,5),[0,112,40,39],'seated torso crop instead of standing sprite');
 }
}
let water=null;
for(let y=0;y<256&&!water;y++)for(let x=0;x<256;x++){const c=W.cell(x,y);if(c.t===W.T.WATER&&c.blocked){water={x,y};break;}}
assert.ok(water);riding.position(water.x,water.y);riding.mode(null);st.team=[M.creature('wellenhai',40,999)];st.activeId=999;
spriteDraws.length=0;assert.equal(riding.draw(),true);
assert.equal(spriteDraws.filter(a=>a[0]?.src==='assets/monsters/wellenhai.png').length,1);
// HD world mode upgrades just the active mount, without changing its draw size,
// saddle or rider. A pending sheet continues drawing the original world art.
const mountArt=sandbox.MWMonsterArt;
for(const [mode,species] of [['ride','glutdrak'],['fly','sturmfalke'],[null,'wellenhai'],[null,'sumpftitan']]){
 riding.position(mode?oldPos.x:water.x,mode?oldPos.y:water.y);
 riding.mode(mode);st.team=[M.creature(species,40,999)];st.activeId=999;
 const slot=mountArt.hdSlot(species),sheet='assets/monster-hd/hd-'+String(slot.sheet).padStart(2,'0')+'.webp?v=1';
 assert.equal(mountArt.mountCanvas(species),null,'pending sheet falls back to original');
 spriteDraws.length=0;assert.equal(riding.draw(),true);
 const original=spriteDraws.find(a=>a[0]?.src==='assets/monsters/'+species+'.png');
 assert.ok(original);
 const img=loadedImages.find(i=>i.src===sheet);assert.ok(img);
 img.complete=true;img.naturalWidth=img.naturalHeight=960;img.onload?.();
 const high=mountArt.mountCanvas(species);assert.ok(high);assert.equal(high.width,96);
 assert.equal(mountArt.mountCanvas(species),high,'cached crop');
 spriteDraws.length=0;assert.equal(riding.draw(),true);
 const detail=spriteDraws.filter(a=>a[0]===high);assert.equal(detail.length,1);
 assert.deepEqual(detail[0].slice(1),original.slice(1),'unchanged mount placement');
 assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/heroes/explorer-w.png'));
 st.team[0].shiny=true;const classicShiny=sandbox.Game.shinySprite(species);
 spriteDraws.length=0;assert.equal(riding.draw(),true);
 const highShiny=spriteDraws.find(a=>a.length===5&&a[1]===original[1]&&a[2]===original[2]&&a[0]?.getContext)?.[0];
 assert.ok(highShiny&&highShiny!==high&&highShiny!==classicShiny,'shiny has its own HD tint');
 spriteDraws.length=0;assert.equal(riding.draw(),true);
 assert.ok(spriteDraws.some(a=>a[0]===highShiny),'HD shiny crop reused');
 ha.setMode('classic');spriteDraws.length=0;assert.equal(riding.draw(),true);
 assert.ok(spriteDraws.some(a=>a[0]===classicShiny),'classic mode restores world shiny');
 st.team[0].shiny=false;spriteDraws.length=0;assert.equal(riding.draw(),true);
 assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/monsters/'+species+'.png'));
 ha.setMode('hd');
}
riding.position(oldPos.x,oldPos.y);riding.mode(null);st.team=oldTeam;st.activeId=oldActive;M.equipSkin(st,'neon');
console.log('Mounted rider: species seats, skin, directions, land/fly/swim render tested');


const b=W.houses.find(b=>!b.kind);
H.teleport(b.door.x,b.door.y);H.enterHouse(b);
assert.ok(H.get(),'residential building opens an actual interior');
assert.equal(nodes.region.textContent,H.get().room.label);
assert.equal(JSON.parse(stored).interior.houseX,b.x);
H.leaveInterior();assert.equal(JSON.parse(stored).interior,undefined);
let lootHouse=null;
for(let cj=-5;cj<=5&&!lootHouse;cj++)for(let ci=-5;ci<=5&&!lootHouse;ci++){
 const s=W.settlement(ci,cj);if(s)lootHouse=s.houses.find(h=>!h.kind&&I.roomFor(h).entities.some(e=>e.action==='loot'));
}
assert.ok(lootHouse);
H.teleport(lootHouse.door.x,lootHouse.door.y);H.enterHouse(lootHouse);
const room=H.get().room,loot=room.entities.find(e=>e.action==='loot'),layout=H.layout();
nodes.world.handlers.pointerdown({pointerType:'touch',clientX:(layout.ox+(loot.x+.5)*16*layout.z)*2,clientY:(layout.oy+(loot.y+.5)*16*layout.z)*2});
for(let i=200;i<600;i++)raf(i*16.67);
assert.ok(sandbox.MonsterUI.getState().houseLoot.includes(loot.id),'tap walks to and collects house loot');
const gold=sandbox.MonsterUI.getState().gold,items=JSON.stringify(sandbox.MonsterUI.getState().items);
nodes.home.handlers.click();
for(let i=600;i<1000;i++)raf(i*16.67);
assert.equal(H.get(),null,'exit button walks to door and exits');
assert.equal(JSON.parse(stored).interior,undefined);
H.enterHouse(lootHouse);
assert.ok(sandbox.MonsterUI.getState().houseLoot.includes(loot.id),'loot stays collected after entering again');
assert.equal(sandbox.MonsterUI.getState().gold,gold);assert.equal(JSON.stringify(sandbox.MonsterUI.getState().items),items);
H.leaveInterior();
// A purchase creates a real, walkable room on the existing plot; further
// purchases change its floor plan without removing the garden or residents.
assert.equal(H.get(),null);
st.gold=200000;
let freed=0;
sandbox.MWHome={open:()=>freed++,isOpen:()=>false};
for(let tier=1;tier<=4;tier++){
 assert.ok(M.homeBuy(st));sandbox.Game.refreshHome();
 const hp=H.homePlotLayout();
 assert.ok(W.walk(hp.step.x,hp.step.y));
 H.teleport(hp.step.x,hp.step.y+1);
 assert.equal(sandbox.Game.debugHomeTap(hp.ox+1,hp.oy+1),true);
 for(let i=0;i<80;i++)raf((1200+tier*150+i)*16.67);
 const h=H.get();
 assert.ok(h,'walking to the player house enters the room');
 assert.equal(h.room.kind,'ownhome');
 assert.equal(h.room.tier,tier);
 spriteDraws.length=0;tt.draw();
 for(const atlas of ['materials','furniture','details'])assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/interior-hd/'+atlas+'-v1.webp'),tier+' room '+atlas);
 const indoorSave=JSON.stringify(sandbox.MonsterUI.getState());
 ha.setMode('classic');spriteDraws.length=0;tt.draw();
 assert.ok(!spriteDraws.some(a=>a[0]?.src?.includes('/interior-hd/')));
 assert.equal(JSON.stringify(sandbox.MonsterUI.getState()),indoorSave);
 ha.setMode('hd');spriteDraws.length=0;tt.draw();
 assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/interior-hd/materials-v1.webp'));
 assert.equal(H.get(),h);

 assert.equal(JSON.parse(stored).interior.ownHome,true);
 const rest=h.room.entities.find(e=>e.action==='rest');
 st.team[0].hp=1;
 const l=H.layout();
 nodes.world.handlers.pointerdown({pointerType:'touch',clientX:(l.ox+(rest.x+.5)*16*l.z)*2,clientY:(l.oy+(rest.y+.5)*16*l.z)*2});
 for(let i=0;i<300;i++)H.updateIndoor(.05);
 assert.equal(st.team[0].hp,M.maxHP(st.team[0].species,st.team[0].level));
 assert.ok(!I.covers(rest,H.get().x,H.get().y),'player stops beside the bed');
 const desk=h.room.entities.find(e=>e.action==='managehome');
 H.indoorMove(desk.x,desk.y,desk);for(let i=0;i<300;i++)H.updateIndoor(.05);
 assert.equal(freed,tier,'desk opens current home manager');
 // Same restore path used on page reload; exit is anchored to the garden.
 const savedHouse=JSON.parse(stored).interior;
 H.leaveInterior();H.restoreInterior(savedHouse);
 assert.equal(H.get().room.tier,tier);
 assert.equal(H.get().x,savedHouse.x);assert.equal(H.get().y,savedHouse.y);
 nodes.home.handlers.click();for(let i=0;i<300;i++)H.updateIndoor(.05);
 assert.equal(H.get(),null);assert.equal(sandbox.Game.hero().x,hp.step.x);assert.equal(sandbox.Game.hero().y,hp.step.y);
 assert.equal(JSON.parse(stored).interior,undefined);
}
// An upgrade purchased at the desk also corrects the outdoor spawn and
// invalid indoor positions immediately.
st.home.level=1;sandbox.Game.refreshHome();
let hp=H.homePlotLayout();H.teleport(hp.step.x,hp.step.y);sandbox.Game.enterHome();
assert.equal(H.get().room.tier,1);
st.home.level=4;sandbox.Game.refreshHome();hp=H.homePlotLayout();
assert.equal(H.get().room.tier,4);assert.ok(I.walk(H.get().room,H.get().x,H.get().y));
assert.equal(sandbox.Game.hero().x,hp.step.x);assert.equal(sandbox.Game.hero().y,hp.step.y);
H.leaveInterior();
// Verify existing purchasable decorations and planted beds use the exact
// atlas cells in the real overworld renderer, not their legacy emoji.
for(const id of Object.keys(M.DECOS)){
 let spot=null,L=M.homeInfo(st);
 for(let y=1;y<L.h-1&&!spot;y++)for(let x=1;x<L.w-1&&!spot;x++)if(M.homeFree(st,x,y))spot={x,y};
 assert.ok(spot);assert.ok(M.homeDecoBuy(st,id,spot.x,spot.y));
}
const seedIds=Object.keys(M.SEEDS);
for(let i=0;i<seedIds.length;i++){assert.ok(M.homePlant(st,i,seedIds[i]));st.home.beds[i].t=Date.now()-M.SEEDS[seedIds[i]].min*60000-1000;}
assert.ok(M.homePlant(st,4,'rotbeere'));
sandbox.Game.refreshHome();
const drawables=[];
spriteDraws.length=0;H.drawHomePlot(W.HOME_PLOT.x-3,W.HOME_PLOT.y-3,W.HOME_PLOT.x+W.HOME_PLOT.w+3,W.HOME_PLOT.y+W.HOME_PLOT.h+3,drawables);
drawables.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
const gardenSprites=spriteDraws.filter(a=>a[0]?.src==='assets/home/garden-v1.webp');
for(const [id,s] of Object.entries(sandbox.MWHomeArt.SPRITES))assert.ok(gardenSprites.some(a=>a[1]===s.x&&a[2]===s.y),'world draws '+id);
assert.equal(new Set(gardenSprites.map(a=>a[0])).size,1,'all objects use one loaded atlas');
console.log('Actual world draws all 16 garden art cells');
delete sandbox.MWHome;
console.log('Own home purchase, entry, walking, sleep, desk, upgrade, restore and garden exit OK');
const heal=W.houses.find(b=>b.kind==='heal');
H.teleport(heal.door.x,heal.door.y);H.enterHouse(heal,true);
assert.equal(H.get().room.kind,'heal');
const healerEntity=H.get().room.entities.find(e=>e.action==='service');
assert.equal(H.interiorNpc(H.get(),healerEntity).id,'lina','home healer same NPC inside and outside');
assert.deepEqual(sandbox.MWNpcArt.profile(H.interiorNpc(H.get(),healerEntity)),sandbox.MWNpcArt.profile(W.npcs.find(n=>n.id==='lina')));
assert.ok(nodes.monsterContent.innerHTML.includes('data-npc-art'),'dialog renders procedural portrait');

assert.equal(nodes.monsterOverlay.hidden,false,'healer dialog still opens');
click('close');H.leaveInterior();
const shopBodo=W.houses.find(b=>b.kind==='collector'),soldSpecies=Object.keys(M.SPECIES).find(k=>M.SPECIES[k].legendary);
const offered=M.creature(soldSpecies,12,st.nextId++);offered.shiny=true;st.reserve.push(offered);
const favorite=M.creature('blubbi',5,st.nextId++);favorite.fav=true;st.reserve.push(favorite);
const oldGold=st.gold,price=M.sellPrice(offered);
sandbox.MonsterUI.openBuilding('shop');assert.ok(!nodes.monsterContent.innerHTML.includes('🐾 Ankauf'));
click('shoptab','sell');click('sellmon',String(offered.id));click('sellmon',String(offered.id));
assert.ok(st.reserve.includes(offered));assert.equal(st.gold,oldGold);click('close');
spriteDraws.length=0;sandbox.testRenderHouse(shopBodo);assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/houses/collector-v1.webp'));
H.teleport(shopBodo.door.x,shopBodo.door.y);H.enterHouse(shopBodo,false);assert.equal(H.get().room.kind,'collector');
const counter=H.get().room.entities.find(e=>e.type==='collector-counter');
H.indoorMove(counter.x,counter.y,counter);for(let i=0;i<200;i++)H.updateIndoor(.05);
assert.ok(nodes.monsterContent.innerHTML.includes('Sammler Bodo'));assert.ok(nodes.monsterContent.innerHTML.includes('🐾 Weedmon-Ankauf'));
click('sellmon',String(favorite.id));assert.ok(st.reserve.includes(favorite));
click('sellmon',String(offered.id));assert.ok(nodes.monsterContent.innerHTML.includes('legendäres Holo-Weedmon'));assert.equal(st.gold,oldGold);
click('sellmon',String(offered.id));assert.ok(!st.reserve.includes(offered));assert.equal(st.gold,oldGold+price);
assert.equal(st.collectorStock[0].species,soldSpecies);assert.equal(st.collectorStock[0].shiny,true);
click('sellmon',String(offered.id));assert.equal(st.gold,oldGold+price);
click('close');spriteDraws.length=0;tt.draw();assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/interior-hd/collector-v1.webp'));assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/npcs/collector-bodo.png'));
const display=H.get().room.entities.find(e=>e.action==='exhibit');H.indoorMove(display.x,display.y,display);for(let i=0;i<200;i++)H.updateIndoor(.05);
assert.ok(nodes.monsterContent.innerHTML.includes('Vitrine'));assert.ok(nodes.monsterContent.innerHTML.includes('Holo'));
click('close');const savedBodo=JSON.parse(stored);H.leaveInterior();H.teleport(shopBodo.door.x,shopBodo.door.y);H.restoreInterior(savedBodo.interior);assert.equal(H.get().room.kind,'collector');
H.leaveInterior();console.log('Bodo shop, exclusive sale route, collectible displays and room restore passed.');
const fruitHouse=W.houses.find(b=>b.kind==='fruitshop'),fd=fruitHouse.door;
assert.ok(W.path(W.START.x,W.START.y,fd.x,fd.y)?.length);
assert.equal(W.cell(fd.x,fd.y-1).house,fruitHouse);
const oldPhoto=ha.photoMode();
for(const photo of [false,true,false]){
 ha.setPhotoMode(photo);spriteDraws.length=0;sandbox.testRenderHouse(fruitHouse);
 assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/houses/fynn-'+(photo?'photo':'pixel')+'.webp'));
}
ha.setPhotoMode(oldPhoto);
H.teleport(fd.x,fd.y);H.enterHouse(fruitHouse,false);
const fr=H.get().room;
assert.equal(fr.kind,'fruitshop');
assert.equal(fr.entities.filter(e=>e.action==='service').length,4);
for(const e of fr.entities.filter(e=>e.action)){
 assert.notEqual(I.pathTo(fr,fr.spawn,e),null);
}
tt.draw();
for(const e of fr.entities.filter(e=>e.action==='service')){
 H.indoorMove(e.x,e.y,e);for(let i=0;i<200;i++)H.updateIndoor(.05);
 assert.ok(nodes.monsterContent.innerHTML.includes('Fruchthändler Fynn'));
 assert.ok(nodes.monsterContent.innerHTML.includes('Kometenschleuder'));
 click('close');
}
const savedFruit=JSON.parse(stored);
H.leaveInterior();H.teleport(fd.x,fd.y);H.restoreInterior(savedFruit.interior);
assert.equal(H.get().room.kind,'fruitshop');H.leaveInterior();
console.log('Fruit house: route, both facades, four shop interactions and reload passed.');
// Integrated mobile journal, dimension portal, actual realm rendering/exit
// and real village building changes. All existing state stays in the same save.
const F=sandbox.MWFrontiers,TF=sandbox.testFrontiers;let riftSpot=null;
for(let y=128;y<150&&!riftSpot;y++)for(let x=112;x<140;x++)if(W.walk(x,y)&&!W.cell(x,y).object&&!W.cell(x,y).settlement){riftSpot={x,y};break;}
assert.ok(riftSpot);H.teleport(riftSpot.x,riftSpot.y);
const rp=F.makePortal(st,riftSpot.x,riftSpot.y,'echo',Date.now(),M,18,()=>.2);
assert.ok(rp);spriteDraws.length=0;TF.drawRift(rp);assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/frontiers/props-v1.webp'));
assert.ok(TF.enterRift(rp.serial));assert.equal(H.get().room.kind,'dimension');
assert.equal(JSON.parse(stored).interior.dimension,rp.serial);
tt.draw();assert.ok(spriteDraws.some(a=>a[0]?.src==='assets/frontiers/props-v1.webp'));
const sp=JSON.parse(stored);H.leaveInterior();assert.equal(st.frontiers.portal.inside,false);
st.frontiers.portal.inside=true;H.restoreInterior(sp.interior);assert.equal(H.get().room.kind,'dimension');
assert.ok(F.guardResult(st,rp.serial,0,'win'));assert.ok(F.guardResult(st,rp.serial,1,'capture'));TF.refreshRiftRoom();
const core=H.get().room.entities.find(e=>e.action==='riftcore'),rg=st.gold;TF.realmAction(core);assert.ok(st.gold>rg);
const rg2=st.gold;TF.realmAction(core);assert.equal(st.gold,rg2);
H.leaveInterior();assert.equal(st.frontiers.portal,null);assert.equal(sandbox.Game.hero().x,riftSpot.x);
let village=null;for(let j=-3;j<=3&&!village;j++)for(let i=-3;i<=3;i++){const v=W.settlement(i,j);if(v&&!v.town){village=v;break;}}
assert.ok(village);H.teleport(village.houses[0].door.x,village.houses[0].door.y);
st.gold+=2000;Object.assign(st.adventure.materials,{wood:20,ore:20,shell:20});
assert.ok(sandbox.Game.growVillage(village.key));assert.equal(W.settlement(village.ci,village.cj).houses.length,village.houses.length+2);
assert.ok(sandbox.Game.growVillage(village.key));const grown=W.settlement(village.ci,village.cj);assert.ok(grown.town&&grown.houses.some(b=>b.kind==='arena'));
const grownBodo=grown.houses.find(b=>b.kind==='collector');H.teleport(grownBodo.door.x,grownBodo.door.y);H.enterHouse(grownBodo,false);assert.equal(H.get().room.kind,'collector');H.leaveInterior();
assert.equal(JSON.parse(storedMonster).frontiers.villages[village.key],2);
console.log('Expedition journal, HD rift drawing, persistent dimension room/one-time reward and actual village-to-city building integration passed.');
// Travel from a real healer dialogue to a known distant healer. Test the
// departure frame, fully covered map switch, arrival and reduced-motion path.
const destHeal=grown.houses.find(b=>b.kind==='heal');
H.teleport(destHeal.door.x,destHeal.door.y);H.enterHouse(destHeal,true);
assert.ok(st.healers.some(h=>h.key===grown.key));click('close');H.leaveInterior();
H.teleport(heal.door.x,heal.door.y);H.enterHouse(heal,true);
click('travel');assert.ok(nodes.monsterContent.innerHTML.includes('data-action="goto"'));
click('goto',grown.key);
const tr=sandbox.testHealerTravel;
assert.ok(tr.active());assert.equal(nodes.travelShield.hidden,false);
assert.equal(H.get().room.kind,'heal');assert.equal(sandbox.Game.hero().x,heal.door.x);
const savedAtDeparture=stored;
drawCalls.length=0;tr.advance(180);tr.draw(180);
assert.ok(drawCalls.includes('rgba(10,31,42,0.5)'),'departure veil is drawn');
assert.ok(drawCalls.some(c=>c==='#86f3d9'),'teleport sparkles are drawn');
assert.equal(stored,savedAtDeparture,'departure has not moved the saved position');
tr.advance(360);tr.draw(360);
assert.equal(H.get(),null);assert.equal(sandbox.Game.hero().x,destHeal.door.x);assert.equal(sandbox.Game.hero().y,destHeal.door.y);
assert.equal(JSON.parse(stored).x,destHeal.door.x);assert.equal(JSON.parse(stored).y,destHeal.door.y);
assert.ok(drawCalls.includes('rgba(10,31,42,1)'),'map swap is completely covered');
tr.advance(600);assert.ok(tr.active());
tr.advance(800);assert.equal(tr.active(),false);assert.equal(nodes.travelShield.hidden,true);
assert.ok(nodes.toast.textContent.includes(grown.label));
// Reduced motion and ordinary scene transitions must remain immediate.
sandbox.matchMedia=()=>({matches:true});
H.enterHouse(destHeal,true);click('travel');click('goto','home');
assert.equal(tr.active(),false);assert.equal(H.get(),null);assert.equal(sandbox.Game.hero().x,heal.door.x);
delete sandbox.matchMedia;
H.teleport(destHeal.door.x,destHeal.door.y);assert.equal(tr.active(),false);
console.log('Healer travel: dialogue, 800ms transition, covered map switch, save, input shield, arrival and reduced motion passed.');
// Horizont: actual app, room entry and persisted cabin restoration.
const XL=sandbox.MWLegends;st.gold=10000;
while(st.badges.length<12)st.badges.push({key:'legtest'+st.badges.length,type:'Natur'});
nodes.phoneToggle.handlers.click();nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{app:'legends'}})}});
assert.ok(nodes.phoneScreen.innerHTML.includes('Horizont')&&nodes.phoneScreen.innerHTML.includes('Gluthain'));
sandbox.Phone.close();
assert.ok(XL.upgrade(st));assert.ok(sandbox.Game.enterShip());assert.equal(H.get().room.expKind,'ship');
assert.ok(H.get().room.entities.some(e=>e.action==='shipbox'));
assert.equal(JSON.parse(stored).interior.expedition,'ship');
const shipSaved=JSON.parse(stored).interior;H.leaveInterior();H.restoreInterior(shipSaved);assert.equal(H.get().room.expKind,'ship');
assert.ok(XL.upgrade(st));sandbox.Game.refreshShip();assert.ok(H.get().room.entities.some(e=>e.action==='shipheal'));
H.leaveInterior();
st.wins=Math.max(st.wins,3);const here=sandbox.Game.hero(),cv=XL.site(st,'cave',here,Date.now(),M);
assert.ok(cv);assert.ok(sandbox.testExpedition.enterExpedition('cave'));assert.equal(H.get().room.expKind,'cave');
assert.ok(sandbox.MWInteriors.pathTo(H.get().room,H.get().room.spawn,H.get().room.entities.find(e=>e.action==='expguard')));
H.leaveInterior();
console.log('Horizont app, walkable ship, upgrades, save restoration and cave entry passed.');
// Actual mastery panel, aura equip/removal, rendered companion ring, market NPC and UI purchases.
const master=st.team[0];master.mastery=10;st.activeId=master.id;master.hp=M.maxHP(master.species,master.level);
nodes.teamToggle.handlers.click();assert.ok(nodes.monsterContent.innerHTML.includes('masteryopen'));
click('masteryopen',String(master.id));assert.ok(nodes.monsterContent.innerHTML.includes('Kampferprobt'));
click('auraequip','flame');assert.equal(master.aura,'flame');assert.ok(nodes.monsterContent.innerHTML.includes('aura-flame'));
click('masteryback');click('close');
const fillBefore=ctx.fill;ctx.fill=function(){drawCalls.push(this.fillStyle)};drawCalls.length=0;sandbox.testBlackMarket.aura(master,40,40,30);ctx.fill=fillBefore;assert.ok(drawCalls.includes(M.AURAS.flame.accent)&&drawCalls.includes(M.AURAS.flame.color));
const realNow=Date.now(),fakeNight=21*60000;
sandbox.Date=class extends Date{static now(){return fakeNight;}};
H.teleport(121,126);
let spots=sandbox.testBlackMarket.spots(116,120,125,133,fakeNight);assert.ok(spots.some(n=>n.name==='Vesper'&&n.x===121&&n.y===126));
assert.equal(sandbox.testBlackMarket.spots(116,120,125,133,10*60000).length,0);
st.gold=20000;st.market={night:-1,sold:[],shadow:false};
sandbox.MonsterUI.challenge(spots[0]);assert.ok(nodes.monsterContent.innerHTML.includes('Schwarzmarkt'));click('marketbuy','shadow');
assert.ok(st.market.shadow);assert.equal(st.gold,17200);assert.ok(nodes.monsterContent.innerHTML.includes('Ausverkauft'));click('marketbuy','shadow');assert.equal(st.gold,17200);click('shadowenter');
assert.ok(sandbox.Game.inShadowCity());assert.equal(H.get().room.kind,'shadowcity');
assert.ok(st.shadowCity.visited);assert.equal(JSON.parse(stored).interior.shadowCity,true);
const shadowSave=JSON.parse(stored).interior;drawCalls.length=0;sandbox.testTerrain.draw();assert.ok(drawCalls.includes('#141521'),'Nachtgrund render');
const SC=sandbox.MWShadowCity,city=H.get().room;
const cityShop=city.entities.find(e=>e.action==='cityshop');H.indoorMove(cityShop.x,cityShop.y,cityShop);for(let z=0;z<80;z++)H.updateIndoor(.2);
assert.ok(nodes.monsterContent.innerHTML.includes('Mondhändlerin Lyss'));let cityGold=st.gold;st.items.superstone=0;
click('citybuy','moon');assert.equal(st.gold,cityGold-450);assert.equal(st.items.superstone,30);click('citybuy','moon');assert.equal(st.gold,cityGold-450);click('close');
H.leaveInterior();H.restoreInterior(shadowSave);assert.ok(sandbox.Game.inShadowCity());
const origBadges=st.badges.slice();for(let z=0;z<8;z++)st.badges.push({key:'myth-integration'+z,type:'Natur'});
master.level=M.MAX_LEVEL;master.hp=M.maxHP(master.species,master.level);
const shrine=H.get().room.entities.find(e=>e.action==='mythshrine');H.indoorMove(shrine.x,shrine.y,shrine);for(let z=0;z<110;z++)H.updateIndoor(.2);
assert.ok(nodes.monsterContent.innerHTML.includes('Mythische Begegnung'));assert.ok(nodes.monsterContent.innerHTML.includes('mythical-arena'));assert.ok(st.seen.includes(M.MYTHICAL[M.marketNight(fakeNight)%8]));
click('flee');assert.equal(st.shadowCity.clearedNight,-1);click('end');st.badges=origBadges;H.leaveInterior();
assert.ok(!sandbox.Game.inShadowCity());assert.equal(sandbox.Game.hero().x,121);assert.equal(sandbox.Game.hero().y,126);
master.level=M.MAX_LEVEL;master.hp=M.maxHP(master.species,master.level);master.prestigeWins=25;
nodes.teamToggle.handlers.click();click('masteryopen',String(master.id));assert.ok(nodes.monsterContent.innerHTML.includes('Prestige 1 aktivieren'));click('prestigeclaim');assert.equal(master.prestige,1);assert.ok(nodes.monsterContent.innerHTML.includes('Bronze'));click('auraequip','prestige');assert.equal(master.aura,'prestige');click('masteryback');click('close');
delete master.prestige;delete master.prestigeWins;delete sandbox.Date;
console.log('Nachtgrund via Vesper, actual path, shop, save/restore, render and Prestige UI verified.');
// Buy and teach via actual game menu; cancellation never consumes an item.
const learner=M.recruit(st,'leafenn',3,()=>.5);
st.gold+=1000;
const fynn=sandbox.MW.npcAt(119,124);
assert.equal(fynn.id,'fynn');
assert.ok(sandbox.MW.walk(119,125));
sandbox.MonsterUI.talk(fynn);
const fruitIcons=()=>nodes.monsterContent.innerHTML.match(/assets\/fruits\.webp/g)||[];
assert.equal(fruitIcons().length,50);
assert.equal(new Set(M.COMBAT_STONE_IDS.map(M.itemIcon)).size,50);
assert.ok(!nodes.monsterContent.innerHTML.includes('data-id="potion"'));
for(const type of [...M.TYPES,'Neutral']){
 click('fruitfilter',type);
 assert.equal(fruitIcons().length,type==='Neutral'?2:6);
 for(const id of M.COMBAT_STONE_IDS)assert.equal(nodes.monsterContent.innerHTML.includes('data-id="'+id+'"'),M.stoneMove(id).type===type);
}
const fruitGold=st.gold,fruitStock=st.items.fruchtkometenfaust;
click('buy','fruchtkometenfaust');
assert.equal(st.gold,fruitGold-M.ITEMS.fruchtkometenfaust.price);
assert.equal(st.items.fruchtkometenfaust,fruitStock+1);
assert.equal(fruitIcons().length,2);
click('close');
sandbox.MonsterUI.talk(sandbox.MW.npcs.find(n=>n.id==='mira'));
assert.ok(nodes.monsterContent.innerHTML.includes('Früchte'));
click('shoptab','stones');assert.ok(nodes.monsterContent.innerHTML.includes('Glutfächer'));
const stockBefore=st.items.kampfglut;click('buy','kampfglut');assert.equal(st.items.kampfglut,stockBefore+1);click('close');
nodes.teamToggle.handlers.click();click('tab','bag');click('pickitem','kampfglut');click('useitem',String(learner.id));assert.ok(nodes.monsterContent.innerHTML.includes('Neue Attacke lernen'));assert.equal(st.items.kampfglut,stockBefore+1);
click('attackconfirm');assert.equal(st.items.kampfglut,stockBefore);assert.ok(M.moves(learner).some(m=>m.name==='Glutfächer'));click('attackback');
st.items.kampfwelle=1;click('bagback');click('pickitem','kampfwelle');click('useitem',String(learner.id));click('attackconfirm');click('attackback');
assert.equal(M.moves(learner).length,4);
st.items.kampfblitz=1;click('bagback');click('pickitem','kampfblitz');click('useitem',String(learner.id));assert.ok(nodes.monsterContent.innerHTML.includes('vergessen soll'));
click('attackconfirm');assert.equal(st.items.kampfblitz,1);const previous=M.moves(learner).map(m=>m.key);click('attackback');assert.deepEqual(M.moves(learner).map(m=>m.key),previous);click('close');
// Phone uses the same confirmation screen.
sandbox.Phone.open('items');const pc=(p,id)=>nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{p,id}})}});
pc('pickitem','kampfblitz');pc('useon',String(learner.id));assert.equal(nodes.phoneOverlay.hidden,true);
click('attackreplace',previous[0]);assert.equal(st.items.kampfblitz,1);click('attackconfirm');assert.equal(st.items.kampfblitz,0);assert.equal(M.moves(learner)[0].key,'stone:kampfblitz');click('attackback');assert.equal(nodes.phoneOverlay.hidden,false);sandbox.Phone.close();
nodes.teamToggle.handlers.click();click('attackmanager',String(learner.id));assert.ok(nodes.monsterContent.innerHTML.includes('Attacken verwalten'));click('attacknatural',previous[0]);click('attackreplace','stone:kampfglut');click('attackconfirm');assert.ok(M.moves(learner).some(m=>m.key===previous[0]));click('attackback');click('close');
assert.equal(sandbox.MonsterUI.giveAway(learner.id),null);
console.log('Frucht shop, bag, cancellation, phone, custom replacement, natural training and transfer guard passed.');
master.mastery=9;delete master.aura;master.level=123;master.hp=M.maxHP(master.species,master.level);M.makeLeader(st,master.id);
const other=st.team.find(m=>m.id!==master.id);const oldOther=other?.mastery||0;
assert.ok(sandbox.MonsterUI.startEncounter({key:'masterytest',species:'minzhopp',level:1,x:121,y:126},'Sonnenruh'));
click('attack','0');assert.equal(master.mastery,10);assert.ok(nodes.monsterContent.innerHTML.includes('Aura')||nodes.monsterContent.innerHTML.includes('Kampf'));
if(other)assert.equal(other.mastery||0,oldOther);click('attack','0');assert.equal(master.mastery,10);
console.log('Mastery UI, aura controls/world rendering, Vesper NPC, market purchase and real battle attribution passed.');
console.log('House integration smoke test passed');
console.log('Game smoke test passed: hero creation with name rules, starter, touch, movement, saving and phone apps.');
})().catch(e=>{console.error(e);process.exit(1)});





