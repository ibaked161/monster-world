const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const noop=()=>{};
const drawCalls=[], loadedImages=[];
const ctx={quadraticCurveTo:noop,scale:noop,toDataURL:()=>'',createRadialGradient:()=>({addColorStop:noop}),clearRect:noop,stroke:noop,getImageData:()=>({data:new Uint8ClampedArray(16)}),save:noop,restore:noop,translate:noop,rotate:noop,moveTo:noop,lineTo:noop,arc:noop,closePath:noop,fillRect:function(){drawCalls.push(this.fillStyle)},drawImage:function(){drawCalls.push('sprite')},strokeRect:noop,fillText:noop,beginPath:noop,ellipse:noop,fill:noop,putImageData:noop,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})};
const nodes={};
function element(){return {hidden:true,innerHTML:'',textContent:'',width:0,height:0,handlers:{},getContext:()=>ctx,getBoundingClientRect:()=>({width:390,height:844,left:0,top:0}),addEventListener(n,f){this.handlers[n]=f},setAttribute:noop,classList:{add:noop,remove:noop}}}
let raf,stored;
const MonsterUIref={};const sandbox={fetch:()=>Promise.reject(new Error('offline')),crypto:require('node:crypto').webcrypto,document:{getElementById:id=>nodes[id]??=element(),createElement:element},window:{addEventListener:noop},requestAnimationFrame:f=>raf=f,localStorage:{getItem:()=>null,setItem:(k,v)=>{if(k==='mw-v1')stored=v}},Image:function(){this.complete=true;this.naturalWidth=64;loadedImages.push(this)},setInterval:noop,performance:{now:()=>0},navigator:{},setTimeout:noop,clearTimeout:noop,console};
sandbox.window=sandbox;sandbox.addEventListener=noop;vm.createContext(sandbox);
for(const f of ['src/world.js','src/monsters.js','src/online.js','src/monster-ui.js','src/game.js','src/phone.js']){
 let source=fs.readFileSync(f,'utf8');
 // Expose the renderer only inside the VM test harness.
 if(f==='src/game.js')source=source.replace('function drawWild(mon){','globalThis.testDrawWild=drawWild;\nfunction drawWild(mon){');
 vm.runInContext(source,sandbox,{filename:f});
}
const wild={species:'minzhopp',x:117,y:124,level:2};
drawCalls.length=0;sandbox.testDrawWild(wild);
assert.ok(drawCalls.includes('sprite'),'loaded wild sprite rendered');
assert.ok(!drawCalls.includes('#e6b45e'),'loaded sprite must not have a yellow placeholder');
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
for(const a of ['map','dex','msg','rank','badge','cam','ach','trade','cloud','items']){nodes.phoneOverlay.handlers.click({target:{closest:()=>({dataset:{app:a}})}});assert.ok(nodes.phoneScreen.innerHTML.length>100,a);}
assert.ok(sandbox.MonsterUI.getState().messages.some(m=>m.id==='welcome'));
nodes.phoneToggle.handlers.click();assert.equal(nodes.phoneOverlay.hidden,true);
console.log('Game smoke test passed: hero creation with name rules, starter, touch, movement, saving and phone apps.');
})().catch(e=>{console.error(e);process.exit(1)});
