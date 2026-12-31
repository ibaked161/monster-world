const test=require('node:test');
const assert=require('node:assert/strict');
global.MWMonsters={SPECIES:{},ORDER:[]};
const {advance,cpu}=require('../src/cards.js');
const card=(num,type='Rot')=>({num,type,name:type+num});
const game=(hands,pile,top=card(4),turn=0)=>({hands,pile,top,suit:top.type,turn,announced:false,winner:null});
test('a normal draw reports the exact card and its destination for the flight',()=>{
 const drawn=card(4,'Blau'),g=game([[card(2,'Grün')],[card(3)]],[drawn]);
 const r=advance(g,-1);
 assert.deepEqual(r.draws,[{who:0,index:1,t:drawn}]);
 assert.equal(g.hands[0][1],drawn);
 assert.equal(g.turn,0);
 assert.equal(r.playable,true);
 assert.equal(advance(g,-1),null);
});
test('seven reports two separate opposing draws in order',()=>{
 const lay=card(7),first=card(3),second=card(6),g=game([[lay,card(2),card(3)],[card(5)]],[second,first]);
 const r=advance(g,0);
 assert.equal(r.t,lay);
 assert.deepEqual(r.draws,[{who:1,index:1,t:first},{who:1,index:2,t:second}]);
 assert.equal(g.top,lay);assert.equal(g.turn,0);
});
test('forgotten Mau reports a real penalty card, while a called Mau does not',()=>{
 const penalty=card(5),g=game([[card(6),card(2)],[card(3)]],[penalty]);
 const r=advance(g,0);assert.equal(r.forgot,true);
 assert.deepEqual(r.draws,[{who:0,index:1,t:penalty}]);
 const h=game([[card(6),card(2)],[card(3)]],[penalty]);h.announced=true;
 assert.deepEqual(advance(h,0).draws,[]);
 assert.equal(h.hands[0].length,1);
});
test('CPU draws and final lay provide the same animation metadata',()=>{
 const drawn=card(7),g=game([[card(2)],[card(3,'Grün')]],[drawn],card(4),1);
 assert.deepEqual(cpu(g,1).draws,[{who:1,index:1,t:drawn}]);
 const h=game([[card(2)],[card(6)]],[],card(4),1);
 const r=cpu(h,2);assert.equal(h.winner,1);assert.equal(r.t.num,6);assert.deepEqual(r.draws,[]);
});

test('table locks taps through all three flights of a seven, then unlocks',async()=>{
 const M=global.MWMonsters,random=Math.random;
 for(const type of ['Feuer','Stein','Wasser','Eis','Natur','Insekt','Elektro','Luft']){
  for(let i=0;i<36;i++){const id=type+i;M.SPECIES[id]={name:id,type};M.ORDER.push(id)}
 }
 M.STARTERS=M.ORDER.slice(0,4);global.MWMonsterArt={attrs:()=>''};
 let html='',renders=0,flights=0;
 function node(){
  const classes=new Set(),el={className:'',style:{setProperty(){}},classList:{add(x){classes.add(x)},remove(x){classes.delete(x)}},offsetWidth:300,offsetHeight:450,isConnected:true,
   getBoundingClientRect:()=>({left:10,top:10,width:100,height:140}),
   cloneNode:()=>node(),closest:()=>node(),appendChild(){},remove(){},setAttribute(){},removeAttribute(){},
   animate(){if(el.className==='pf-flight')flights++;return {finished:new Promise(r=>setTimeout(r,15))}}};
  return el;
 }
 const content={scrollTop:0,ownerDocument:{createElement:()=>node()},querySelector:()=>node(),querySelectorAll:()=>Array.from({length:8},node)};
 const state={cards:{deck:[],pending:[],wins:0,losses:0,draws:0,won:{},foil:{},holoCaught:{},normalCaught:{}},shinies:[],team:[],reserve:[],caught:[],caughtBy:{}};
 const table=require('../src/cards.js').table({state,content,show:s=>{html=s;renders++},save(){},close(){},esc:String});
 const click=(duel,value='')=>table.click({target:{closest:()=>({dataset:{duel,value},disabled:false})}});
 try{
  let seven;
  for(let seed=1;seed<1000&&seven===undefined;seed++){
   let x=seed;Math.random=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};
   table.open(1);click('start');
   for(const m of html.matchAll(/<button[^>]*data-duel="lay" data-value="(\d+)"[^>]*>[\s\S]*?<\/button>/g)){
    if(!m[0].split('>')[0].includes('disabled')&&m[0].includes('>7</b>')){seven=m[1];break}
   }
  }
  assert.notEqual(seven,undefined);
  click('lay',seven);
  const during=renders;click('quit');assert.equal(renders,during,'no quit or re-render mid-flight');
  await new Promise(r=>setTimeout(r,150));
  assert.equal(flights,3,'one lay and two penalty flights');
  click('quit');assert.ok(html.includes('Aufgeben?'),'input unlocked');
 }finally{Math.random=random}
});
