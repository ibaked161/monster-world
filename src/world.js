/* Deterministic chunked world and platform-independent pathfinding. */
(function(root){
'use strict';
const SIZE=256, CHUNK=32, TILE=16, START={x:111,y:130};
const T={GRASS:0,PATH:1,WATER:2,SAND:3,BRIDGE:4};
const houses=[{x:105,y:118,w:5,h:4,roof:'#bb674d',kind:'heal',name:'Heilhaus'},{x:114,y:117,w:5,h:4,roof:'#748eaa',kind:'shop',name:'Laden'},{x:101,y:128,w:5,h:4,roof:'#d59d57'},{x:116,y:133,w:5,h:4,roof:'#b76b55'},{x:109,y:138,w:4,h:3,roof:'#9b8361'}];
for(const b of houses){b.door={x:b.x+Math.floor(b.w/2),y:b.y+b.h};}
const npcs=[
 {id:'ruben',name:'Ältester Ruben',x:112,y:124,dir:'down',pal:{shirt:'#7a5b9a',trim:'#c9a6e8',hair:'#e8e4dc',skin:'#e2b893',pants:'#3d3550',beard:true}},
 {id:'lina',name:'Heilerin Lina',x:108,y:123,dir:'down',pal:{shirt:'#e8e1d4',trim:'#d9574f',hair:'#c0643f',skin:'#efc6a0',pants:'#6b5a52'}},
 {id:'mira',name:'Händlerin Mira',x:117,y:122,dir:'down',pal:{shirt:'#3f6f9e',trim:'#f0c45c',hair:'#3a2b26',skin:'#c99673',pants:'#2f3a4a'}},
 {id:'tom',name:'Tom',x:114,y:131,dir:'left',small:true,pal:{shirt:'#d9763f',trim:'#f6d27a',hair:'#e1b65a',skin:'#f0c9a3',pants:'#3f5f8a'}},
 {id:'jost',name:'Fischer Jost',x:136,y:125,dir:'right',pal:{shirt:'#4f7d5c',trim:'#e9e0b8',hair:'#7a7a72',skin:'#d7a77f',pants:'#4a4136',hat:'#c8a05a'}}
];
const npcAt=(x,y)=>npcs.find(n=>n.x===x&&n.y===y);
const hash=(x,y,s=0)=>{let n=Math.imul(x+12345,374761393)^Math.imul(y+6789,668265263)^Math.imul(s+9,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<SIZE&&y<SIZE;
function river(y){return 144+Math.round(9*Math.sin(y*.045)+4*Math.sin(y*.11))}
function terrain(x,y){
 if(!inside(x,y))return T.WATER;
 const d=Math.abs(x-river(y));
 if(d<=3)return y>=125&&y<=129?T.BRIDGE:T.WATER;
 if(d===4)return y>=125&&y<=129?T.PATH:T.SAND;
 const horizontal=Math.abs(y-127)<=1&&x>=70&&x<=203;
 const vertical=Math.abs(x-111)<=1&&y>=75&&y<=186;
 const village=x>=106&&x<=115&&y>=122&&y<=136;
 const trail=Math.abs(y-(Math.round(89+7*Math.sin(x*.09))))<=1&&x>=52&&x<=111;
 return horizontal||vertical||village||trail?T.PATH:T.GRASS;
}
function cell(x,y){
 const t=terrain(x,y);
 if(!inside(x,y))return {t,object:'',blocked:true};
 let house=houses.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
 if(house)return {t,object:'house',blocked:true,house};
 const npc=npcAt(x,y);
 if(npc)return {t,object:'npc',blocked:true,npc};
 if(t!==T.GRASS)return {t,object:'',blocked:t===T.WATER};
 const village=x>94&&x<125&&y>111&&y<145;
 const forest=(Math.sin(x*.051)+Math.cos(y*.075)+Math.sin((x+y)*.031))*.075+.22;
 const n=hash(x,y,1);
 let object='';
 if(!village&&n<forest)object=hash(x,y,2)<.18?'pine':'tree';
 else if(!village&&n>.975)object='rock';
 else if(hash(x,y,3)>.94)object='flower';
 return {t,object,blocked:object==='tree'||object==='pine'||object==='rock'};
}
const walk=(x,y)=>inside(x,y)&&!cell(x,y).blocked;
function nearest(x,y){if(walk(x,y))return{x,y};for(let r=1;r<=5;r++){let best=null,dist=Infinity;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r||!walk(x+i,y+j))continue;let d=i*i+j*j;if(d<dist){dist=d;best={x:x+i,y:y+j}}}if(best)return best}return null}
class Heap{
 constructor(){this.a=[]}
 push(v){const a=this.a;a.push(v);let i=a.length-1;while(i>0){let p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p}a[i]=v}
 pop(){const a=this.a,r=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=v.f)break;a[i]=a[c];i=c}a[i]=v}return r}
 get size(){return this.a.length}
}
function path(sx,sy,tx,ty){
 const goal=nearest(tx,ty);if(!goal||!walk(sx,sy))return null;
 const id=(x,y)=>y*SIZE+x, start=id(sx,sy),end=id(goal.x,goal.y);
 if(start===end)return [];
 const open=new Heap(),g=new Map([[start,0]]),parent=new Map(),closed=new Set();
 const h=(x,y)=>Math.abs(x-goal.x)+Math.abs(y-goal.y);
 open.push({id:start,f:h(sx,sy)});let found=false;
 while(open.size&&closed.size<18000){let cur=open.pop().id;if(closed.has(cur))continue;if(cur===end){found=true;break}closed.add(cur);
 const x=cur%SIZE,y=Math.floor(cur/SIZE);
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(!walk(nx,ny))continue;const n=id(nx,ny),cost=g.get(cur)+1;if(cost<(g.get(n)??Infinity)){g.set(n,cost);parent.set(n,cur);open.push({id:n,f:cost+h(nx,ny)})}}
 }
 if(!found)return null;const p=[];for(let cur=end;cur!==start;cur=parent.get(cur))p.push({x:cur%SIZE,y:Math.floor(cur/SIZE)});return p.reverse();
}
function region(x,y){if(x>94&&x<125&&y>111&&y<145)return'Sonnenruh';if(Math.abs(x-river(y))<10)return'Silberfluss';if(x>river(y))return'Ostweiden';return y<110?'Mooswald':y>145?'Südwald':'Grüne Weiten'}
root.MW={SIZE,CHUNK,TILE,START,T,houses,npcs,npcAt,hash,river,terrain,cell,walk,path,region};
if(typeof module!=='undefined')module.exports=root.MW;
})(typeof globalThis!=='undefined'?globalThis:window);
