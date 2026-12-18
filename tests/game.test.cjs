const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const noop=()=>{};
const ctx={fillRect:noop,drawImage:noop,strokeRect:noop};
const nodes={};
function element(){return {hidden:true,textContent:'',width:0,height:0,handlers:{},getContext:()=>ctx,getBoundingClientRect:()=>({width:390,height:844,left:0,top:0}),addEventListener(n,f){this.handlers[n]=f},setAttribute:noop,classList:{add:noop,remove:noop}}}
let raf,stored;
const sandbox={document:{getElementById:id=>nodes[id]??=element(),createElement:element},window:{addEventListener:noop},requestAnimationFrame:f=>raf=f,localStorage:{getItem:()=>null,setItem:(k,v)=>stored=v},setTimeout:noop,clearTimeout:noop,console};
vm.createContext(sandbox);
for(const f of ['src/world.js','src/game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox,{filename:f});
assert.equal(nodes.coords.textContent,'111 / 130');
nodes.world.handlers.pointerdown({pointerType:'touch',clientX:195,clientY:280});
for(let i=1;i<200;i++)raf(i*16.67);
assert.notEqual(nodes.coords.textContent,'111 / 130');
assert.ok(stored);
nodes.mapToggle.handlers.click();assert.equal(nodes.mapPanel.hidden,false);
nodes.mapClose.handlers.click();assert.equal(nodes.mapPanel.hidden,true);
console.log('Game smoke test passed: simulated touch, movement, saving and map controls.');
