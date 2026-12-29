/* Battle presentation only: no game state or damage calculations. */
(function(root){
'use strict';
const colors={
 Feuer:['#fff1a4','#ffcb54','#f77637','#e53b35'],Wasser:['#d9ffff','#78deed','#479fef','#326bcc'],Eis:['#e8ffff','#a8f4fa','#62b9ff','#4383d2'],Elektro:['#fffce8','#fbe66c','#c8bcff','#7171ee'],Natur:['#eafeb3','#b7ed71','#6ecb77','#3a8659'],Insekt:['#ffffb3','#e6ce78','#a7d588','#669f66'],Stein:['#fff2bb','#e0ab78','#bfa082','#75616c'],Luft:['#ffffff','#d8eaff','#a3ccdd','#819acb'],Neutral:['#ffffff','#e6f4ce','#b7d4be','#6ba07c']
};
const schemes={
 snow:['#1b3045','#577e85','#456776','#35565e','#28464b','#183a3e','#537c7d','#5e8988','#2c5a59','#91b5a5','#9fc2ad'],
 meadow:['#345267','#9ab59d','#5d796c','#496e61','#3c6b4c','#28523d','#71966b','#698d58','#355640','#89ab6a','#a4bc79'],
 forest:['#1e3a3b','#688b74','#4b7061','#315c4d','#28563e','#1c432e','#638458','#49694b','#244932','#648e53','#80a060'],
 river:['#254b68','#7dbac4','#537f94','#346977','#315e58','#224c44','#699b86','#4e8492','#28576c','#76aaa9','#9bc4bc'],
 village:['#4b6269','#bcc9a0','#809174','#62876a','#537b50','#365d42','#8ea56f','#7b965b','#495b3f','#bfab76','#d1bd86'],
 ash:['#332f42','#a86148','#74504f','#563b43','#583b3e','#422b33','#a2604a','#815b43','#482c2b','#a6764e','#bb885a'],
 sand:['#536378','#d9b685','#9b7e67','#826653','#85694c','#634c40','#c3a276','#c19664','#886742','#d9b87b','#e6c88e'],
 swamp:['#263e3a','#789366','#5b7954','#365b49','#365b37','#26482f','#79966b','#697f4b','#344c39','#819858','#98ab66'],
 mountain:['#3b4e60','#91a3a6','#758792','#4d6470','#425d59','#283e42','#8b9b97','#788c83','#455c58','#899f8e','#acb9a2'],
 cave:['#1b182b','#53425c','#413a53','#30293c','#44334b','#281f34','#876f94','#544962','#30283f','#685b78','#82728e'],
 arena:['#30464b','#7a9a91','#58746d','#3e615b','#31544c','#203e37','#72958b','#657f6e','#384e44','#b0ae7c','#cabe88']
};
function rnd(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
function poly(q,points,color){q.fillStyle=color;q.beginPath();points.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();q.fill()}
const cache=new Map();
function landscape(area,night){
 const key=area+'-'+night;if(cache.has(key))return cache.get(key);
 const c=document.createElement('canvas');c.width=360;c.height=250;const q=c.getContext('2d');if(!q)return c;
 const p=schemes[area]||schemes.meadow,r=rnd(937),w=360,h=250;
 const gr=q.createLinearGradient(0,0,0,150);gr.addColorStop(0,p[0]);gr.addColorStop(1,p[1]);q.fillStyle=gr;q.fillRect(0,0,w,h);
 if(night||area==='snow'){for(let i=0;i<60;i++){q.fillStyle=i%4?'#a7c7d52c':'#d7f0e78c';q.fillRect(Math.floor(r()*w),Math.floor(r()*105),i%9?1:2,1)}q.fillStyle='#cee6d8';q.beginPath();q.arc(265,34,13,0,2*Math.PI);q.fill()}
 const peaks=[[0,116],[25,71],[40,87],[67,48],[94,93],[121,61],[151,111],[185,62],[212,82],[244,43],[270,76],[302,55],[328,99],[360,75],[360,155],[0,155]];
 poly(q,peaks,p[2]);if(area==='snow'||area==='mountain')for(let i=1;i<peaks.length-3;i++){let [x,y]=peaks[i];if(y<80)poly(q,[[x-9,y+13],[x,y],[x+10,y+15],[x+3,y+11],[x-3,y+15]],'#adc9c6')}
 poly(q,[[0,122],[35,103],[62,131],[98,90],[131,127],[163,98],[205,132],[247,92],[283,124],[324,97],[360,118],[360,168],[0,168]],p[3]);
 function tree(x,y,height,col,snow){q.fillStyle=p[5];q.fillRect(x-1,y-height/6,3,height/5);for(let t=0;t<3;t++){let a=height*(.26+t*.13),top=y-height+t*height*.22;poly(q,[[x,top],[x+a,top+height*.48],[x+3,top+height*.42],[x-a,top+height*.48]],col);if(snow)poly(q,[[x,top],[x+a*.78,top+height*.37],[x+3,top+height*.27],[x-a*.55,top+height*.31]],snow)}}
 if(!['sand','ash','cave','arena'].includes(area)){for(let i=0;i<50;i++)tree(i*8-5+(r()-.5)*8,135+r()*9,30+r()*20,p[4],i%3===0?p[6]:null);for(let i=0;i<32;i++)tree(i*13-5+(r()-.5)*7,145+r()*12,30+r()*38,p[5],i%2===0?p[6]:null)}
 else for(let i=0;i<13;i++){let x=i*31,y=142+r()*10,z=12+r()*37;poly(q,[[x-z/2,y],[x-8,y-z],[x+7,y-z/1.5],[x+z/2,y]],p[5]);poly(q,[[x-8,y-z],[x+7,y-z/1.5],[x+3,y-4]],p[4])}
 const gr2=q.createLinearGradient(0,145,0,h);gr2.addColorStop(0,p[7]);gr2.addColorStop(1,p[8]);q.fillStyle=gr2;q.fillRect(0,147,w,h-147);
 poly(q,[[0,183],[55,169],[143,168],[172,146],[263,139],[360,152],[360,210],[282,200],[156,219],[0,249]],p[9]);poly(q,[[0,190],[64,175],[143,176],[183,154],[269,147],[360,161],[360,185],[274,177],[166,202],[0,234]],p[10]);
 for(let i=0;i<260;i++){let x=Math.floor(r()*w),y=Math.floor(149+r()*100);q.fillStyle=['#bddacc58','#193d3b38','#385e5c4d','#dce6c833'][i%4];q.fillRect(x,y,1+Math.floor(r()*6),1+Math.floor(r()*2))}
 for(let i=0;i<20;i++){let x=r()*w,y=173+r()*76;if(x>80&&x<295&&y<220)continue;let a=3+r()*7;poly(q,[[x-a,y],[x-a*.6,y-a*.6],[x+a*.5,y-a],[x+a,y],[x+a*.2,y+2]],p[8]);poly(q,[[x-a*.6,y-a*.6],[x+a*.5,y-a],[x+a*.65,y-a*.25],[x,y-a*.2]],p[6])}
 if(night){q.fillStyle='#0c14264a';q.fillRect(0,0,w,h)}
 cache.set(key,c);return c;
}
function effectKind(type,move){if(/klaue|biss|hieb|schlag|schnitt|ramm|stoß|stich/i.test(move||'')&&!['Elektro','Eis','Wasser'].includes(type))return 'slash';return ({Feuer:'fire',Eis:'ice',Elektro:'lightning',Wasser:'water',Natur:'leaf',Insekt:'swarm',Stein:'rock',Luft:'wind',Neutral:'slash'})[type]||'slash'}
let sound=false,audio;
function tone(type){if(!sound)return;try{audio=audio||new (root.AudioContext||root.webkitAudioContext)();audio.resume();const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.type=type==='lightning'?'square':type==='heal'?'sine':'triangle';osc.frequency.setValueAtTime(type==='ice'?750:type==='heal'?400:type==='lightning'?160:220,t);osc.frequency.exponentialRampToValueAtTime(type==='heal'?930:55,t+.18);gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.22);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.24)}catch{}}
function toggle(){sound=!sound;if(sound)tone('heal');return sound}
// Classify once per action. The same move keeps its choreography across battles.
const fruitNames=new Set(Object.values(root.MWMonsters?.COMBAT_STONES||{}).map(item=>item.move.name));
const moveShapes=[
 ['hammer',/hammer|infernoschlag/i],['chain',/kettenblitz|dreifachblitz/i],
 ['surge',/tsunami|tiefseedruck/i],['fracture',/panzerknacker|urwaldwut|gletscherbruch/i],
 ['pulse',/hyperstoß|gigavolt/i],['snow',/blizzard|frosthauch/i],
 ['spark',/funke$|glimm|funkenstaub/i],['spear',/lanze|speer|bohrer|stich|stachel$|dorn$/i],
 ['jaw',/biss|zahn|beiß|zange|schere|klapp/i],['claw',/klaue|krall|pranke/i],
 ['blade',/schnitt|hieb|klinge|sichel|spalter/i],['drain',/sauger|sog/i],
 ['shield',/wall|schild|panzer|rüstung|bollwerk|spiegel/i],['rise',/heilung|rückenwind|ladestrom/i],
 ['swarm',/schwarm|motten|käfer|hornissen/i],['petal',/blüte|orchidee|lotus|rosen|knospe/i],
 ['vine',/ranke|wurzel|peitsche|tentakel|zunge|faden|netz/i],
 ['rain',/regen|hagel|salve|kaskade|schauer|splitter|blizzard/i],
 ['storm',/sturm|orkan|wirbel|strudel|spirale|tornado|böe/i],
 ['bolt',/blitz|volt|donner|gewitter|strom|spannung/i],
 ['wave',/welle|flut|woge|brandung|tsunami|schwall|monsun/i],
 ['mist',/hauch|staub|wolke|spore|atem|nebel|spritzer/i],
 ['breaker',/bruch|brecher|knacker|riss|beben|sturz/i],
 ['dash',/stoß|stoss|ramm|schlag|tritt|faust|wucht|hammer|ansturm|sprung|sprint/i],
 ['wing',/flügel|flosse|flug|feder|schwinge|segel/i],
 ['orbit',/orbit|kosmos|mond|galaxie|krone|kranz|rolle|kugel|ball|wurf/i],
 ['nova',/nova|explosion|sonne|stern|licht|gravitation|plasma/i]
];
function choreography(fx){
 if(!fx?.damage||!fx.move)return null;
 const name=fx.move;
 let seed=17;
 for(const c of name)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
 const rand=rnd(seed),shape=moveShapes.find(([,re])=>re.test(name))?.[0]||
  ['nova','orbit','wave','blade','rain','dash'][seed%6];
 const pair=Object.entries(root.MWMonsters?.COMBO_NAMES||{}).find(([,n])=>n===name)?.[0];
 const other=pair?.split('+').find(t=>t!==fx.type);
 const tier=/^(Runen|Titanen|Meister|Astral)/.exec(name)?.[1];
 return {name,shape,other,tier,size:.67+Math.min(36,fx.power||12)*.017,
  n:3+Math.floor(rand()*5),phase:rand()*Math.PI*2,spin:(rand()<.5?-1:1)*(3+rand()*5),
  lift:rand()*43-14,spread:14+rand()*20,pace:.72+rand()*.65};
}
function mount(arena,options={}){
 if(!arena?.querySelector)return;
 const back=arena.querySelector('.battle-landscape'),c=arena.querySelector('.battle-effects');if(!back||!c)return;
 const b=back.getContext('2d');if(!b)return;back.width=360;back.height=250;const bg=landscape(options.area,options.night);b.drawImage(bg,0,0);
 const ctx=c.getContext('2d');if(!ctx)return;let W=0,H=0,dpr=1;
 const resize=()=>{const r=arena.getBoundingClientRect();const d=Math.min(root.devicePixelRatio||1,2);if(r.width===W&&r.height===H&&d===dpr)return;W=r.width;H=r.height;dpr=d;c.width=Math.round(W*d);c.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0)};
 resize();if(!W||!H)return;
 const reduce=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches,fx=options.fx,cl=colors[fx?.type]||colors.Neutral;
 const p=side=>{const el=arena.querySelector('.arena-'+side+' .sprite-wrap'),r=el?.getBoundingClientRect(),ar=arena.getBoundingClientRect();return r?{x:r.left-ar.left+r.width*.5,y:r.top-ar.top+r.height*.46}:{x:W*(side==='player'?.26:.74),y:H*(side==='player'?.67:.29)}};
 const style=choreography(fx);
 const kind=fx?.throw?'capture':fx?.heal?'heal':fx?.breakout?'breakout':effectKind(fx?.type,fx?.move);
 const active=!!(fx?.damage||fx?.heal||fx?.throw||fx?.breakout);
 const impact=kind==='heal'||kind==='breakout'?90:kind==='capture'?440:375;
 const start=performance.now(),duration=fx?.throw?1100:900;
 const ambient=!reduce&&(options.weather||options.area==='snow'||options.night);
 const cols=kind==='heal'?['#edffcf','#baff81','#4be694','#188979']:
  kind==='capture'||kind==='breakout'?fx.kind==='superstone'?['#fffaff','#e9c2ff','#bb7aff','#7230cb']:['#fffbea','#ffe899','#ffb332','#bd5429']:cl;
 const [light,mid,bright,dark]=cols,TAU=2*Math.PI;
 const clamp=x=>Math.max(0,Math.min(x,1)),ease=x=>1-(1-x)**3;
 const strength=fx?.factor>1 ? 1.19 : fx?.factor<1 ? .8 : 1;
 const rng=rnd(Math.round(start)+743);
 const rays=Array.from({length:active&&!reduce?32:0},(_,i)=>({
  a:(i+rng())*TAU/32,r:30+rng()*55,size:2+rng()*4,life:.55+rng()*.45
 }));
 let impacted=false,src,dst,lastAmbient=-100;
 function anchors(){src=p(fx?.attacker||'player');dst=p(fx?.on||'enemy')}
 anchors();
 // Keep the health panels above the effect layer and the attack name off the flight path.
 c.style.zIndex='4';
 const title=arena.querySelector('.battle-move-title');
 if(title){title.style.top='91%';title.style.left='25%';title.style.maxWidth='47%';title.style.fontSize='clamp(11px,3.3vw,16px)';title.style.whiteSpace='normal';title.style.textAlign='center';title.style.lineHeight='1.05'}
 function at(x,y,angle,scale,draw){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);draw();ctx.restore();
 }
 function glow(x,y,r,color,alpha){
  if(r<=0||alpha<=0)return;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
  ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
 }
 function oval(x,y,r,h,color,w=0,a=0,b=TAU){
  ctx.beginPath();ctx.ellipse(x,y,r,h,0,a,b);
  if(w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
 }
 function star(x,y,r,color){
  poly(ctx,[[x-r,y],[x-r*.17,y-r*.2],[x,y-r*1.35],[x+r*.17,y-r*.2],[x+r,y],[x+r*.17,y+r*.2],[x,y+r*1.35],[x-r*.17,y+r*.2]],color);
 }
 function shard(rock=false){
  const tip=rock?10:17;
  poly(ctx,[[-10,-4],[2,-8],[tip,0],[4,8],[-9,5]],dark);
  poly(ctx,[[-10,-4],[2,-8],[tip,0],[-4,2]],mid);
  poly(ctx,[[-4,2],[tip,0],[4,8]],bright);
  poly(ctx,[[-10,-4],[2,-8],[tip,0]],light);
 }
 function leaf(){
  ctx.fillStyle=bright;ctx.beginPath();ctx.moveTo(-12,0);ctx.quadraticCurveTo(-3,-13,14,0);ctx.quadraticCurveTo(-2,13,-12,0);ctx.fill();
  ctx.fillStyle=mid;ctx.beginPath();ctx.moveTo(-12,0);ctx.quadraticCurveTo(-3,-13,14,0);ctx.fill();
  poly(ctx,[[-12,0],[4,-1],[12,0]],light);
 }
 function crescent(r,w,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-r);ctx.quadraticCurveTo(r,0,0,r);ctx.quadraticCurveTo(r-2*w,0,0,-r);ctx.fill();
 }
 function bolt(x,y,X,Y,seed,width){
  const noise=rnd(seed),n=10,dx=X-x,dy=Y-y;
  ctx.beginPath();ctx.moveTo(x,y);
  for(let i=1;i<n;i++){const f=i/n,k=(noise()-.5)*.19;ctx.lineTo(x+dx*f-dy*k,y+dy*f+dx*k)}
  ctx.lineTo(X,Y);
  for(const [w,col] of [[5,'#996bff66'],[2,mid],[.85,'#ffffff']]){ctx.lineWidth=w*width;ctx.strokeStyle=col;ctx.stroke()}
 }
 // Local coordinates point from the attacker to the target, except vertical weather.
 function moveArt(u,hit,scale){
  const {name,shape,n,phase,spin,lift,spread,pace,size,tier,other}=style;
  const {sin,cos,PI}=Math,angle=Math.atan2(dst.y-src.y,dst.x-src.x);
  const a=phase+spin*u,k=ease(u),wave=sin(PI*u),radius=12+48*k;
  const alt=colors[other]?.[2]||({Runen:'#78fff4',Titanen:'#ff984d',Meister:'#ffe581',Astral:'#cd9cff'})[tier]||mid;
  const X=src.x+(dst.x-src.x)*u,Y=src.y+(dst.y-src.y)*u;
  const liftY=shape==='spear'||shape==='dash'?0:wave*lift;
  const group=(count,draw)=>{for(let i=0;i<count;i++)draw(i,i*TAU/count)};
  function line(points,w,col){
   ctx.beginPath();for(let i=0;i<points.length;i++)ctx[i?'lineTo':'moveTo'](...points[i]);
   ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
  }
  function streak(points,w,col=bright){
   line(points,w,col);line(points,w*.3,light);
  }
  function needle(length,w,col){
   poly(ctx,[[-length,0],[-10,-w],[10,0],[-10,w]],col);
   poly(ctx,[[-length,0],[-9,-w*.45],[10,0],[-7,1]],light);
  }
  function motif(i){
   if(kind==='leaf')leaf();
   else if(kind==='rock'||kind==='ice')shard(kind==='rock');
   else if(kind==='water'){oval(0,0,7,7,bright);oval(-2,-2,3,2,light)}
   else if(kind==='wind')crescent(13,5,light);
   else if(kind==='lightning')bolt(-10,6,9,-7,i,1.3);
   else if(kind==='swarm'){oval(0,0,8,4,dark);oval(0,0,3,4,mid);oval(-2,-5,4,5,light)}
   else if(kind==='fire')needle(21,7,i%2?alt:bright);
   else star(0,0,9,light);
  }
  function ring(r,h,col,w=2){oval(0,0,r,h,col,w)}
  function tornado(v){
   const heat=name==='Feuersturm',height=(heat?124:98)*v;
   for(let j=0;j<9;j++){
    const p=j/8,d=(10+p*(heat?51:spread+9))*v,y=height*(.35-p);
    const b=a*2.7+j*.68,x=sin(a+j*.35)*p*10;
    oval(x,y,d,d*.31,j%2?alt:bright,heat?8:5,b,b+4.9);
    oval(x,y-2,d,d*.31,light,1.7,b,b+3);
    at(x+d*cos(b),y+d*.31*sin(b),b,.64,()=>motif(j));
   }
  }
  function rank(){
   if(tier==='Meister')for(const d of [-1,1])at(-20,d*11,d*.38,.7,()=>needle(51,5,alt));
   if(tier==='Runen')group(4,(i,b)=>at(0,0,b+a,1,()=>strokeRune()));
   if(tier==='Titanen')ring(23,30,alt,6);
   if(tier==='Astral'||other)group(5,(i,b)=>at(-i*9,cos(b+a)*19,b,.7,()=>star(0,0,8,alt)));
  }
  function strokeRune(){line([[17,-6],[24,0],[17,6],[12,0],[17,-6]],2,alt)}
  if(hit){
   ctx.globalAlpha=clamp((1-u)*2);
   if(shape!=='spark'){
    glow(0,0,58*size,bright,.65*(1-u));
    if(u<.23)star(0,0,28*(1-u/.23),light);
    if(other||tier)group(n+3,(i,b)=>at(radius*cos(b+a),radius*sin(b+a),b,1,()=>star(0,0,7*(1-u),alt)));
   }
  }
  const impactSize=size*(hit?1:.72);
  at(hit?0:X,hit?0:Y-liftY,0,hit?impactSize:scale*impactSize,()=>{
   const r=hit?radius:spread*.76;
   if(!hit){
    if(shape!=='spark')glow(0,0,30,bright,.7);
    if(tier||other)at(0,0,angle,1,rank);
   }
   switch(shape){
    case 'hammer':
     at(0,0,hit?angle+.8*k:angle+u*5,1,()=>{
      streak([[-43,0],[0,0]],8,dark);
      oval(0,0,21,24,bright);at(0,0,0,1.55,()=>shard(true));
      if(hit)group(7,(i,b)=>at(r*cos(b),r*sin(b),a,.67,()=>motif(i)));
     });break;
    case 'chain':
     group(3,(i,b)=>{
      const t=b+phase+u*2,x=r*cos(t),y=r*sin(t);
      bolt(x,y,r*cos(t+TAU/3),r*sin(t+TAU/3),i+Math.floor(u*10),1.6);
      star(x,y,5+7*Math.abs(sin(u*9+i)),light);
     });break;
    case 'surge':
     if(name==='Tiefseedruck'){
      group(4,(i,b)=>at(0,0,b,1,()=>at(hit?80-65*k:24,0,PI,1,()=>needle(28,11,alt))));
      ring(hit?75-60*k:22,hit?75-60*k:22,mid,5);
     }else{
      const d=hit?1:.52;
      for(let j=0;j<5;j++)at((j-2)*19*d,23*d,0,d,()=>{
       const h=32+49*Math.abs(sin(phase+u*3+j*.26));
       streak([[0,16],[-8,-h*.5],[0,-h],[16,-h+6]],19,j%2?bright:dark);
       oval(14,5-h,13,9,light);oval(26,15-h,5,5,mid);
      });
     }break;
    case 'fracture':
     group(6,(i,b)=>at(0,0,b+phase,1,()=>{
      const v=hit?10+45*k:18;
      at(v,0,spin*u,.9,()=>name==='Urwaldwut'?leaf():shard(name==='Panzerknacker'));
      if(hit)streak([[0,0],[v*.5,9],[v,0]],5);
     }));break;
    case 'pulse':
     at(0,0,angle,1,()=>{
      group(4,i=>{
       const v=(u*1.6+i*.25)%1,R=(hit?66:23)*v+5;
       oval((v-.5)*(hit?100:64),0,R*.4,R,i%2?alt:light,4*(1-v)+1);
       if(name==='Gigavolt')bolt(-r,0,r,cos(i*2)*r,i+Math.floor(10*u),2);
      });
      needle(hit?76:49,10,bright);
     });break;
    case 'snow':
     group(name==='Blizzard'?14:7,(i,b)=>{
      const v=(i*.39+u*1.5)%1,d=hit?68:22;
      at((v*2-1)*d,d*sin(b+a)*.8,a+i,.5+v*.5,()=>{
       group(3,(j,t)=>line([[cos(t)*8,sin(t)*8],[-cos(t)*8,-sin(t)*8]],2,light));
      });
     });break;
    case 'spark':
     if(!hit)glow(0,0,28,bright,.88);
     group(name==='Glimmfunke'?6:n+3,(i,b)=>{
      const d=hit?(13+spread)*k:wave*(spread+8);
      const x=d*cos(b+phase),y=d*sin(b+phase)-(hit?u*23:0);
      at(x,y,hit?b+phase:angle,hit?1.32*(1-u):1.23,()=>{
       needle(9+i%3*3,2.5,i%2?alt:bright);star(4,0,5+i%3,light);
      });
     });break;
    case 'storm':tornado(hit?.55+.55*wave:.22+.32*u);break;
    case 'spear':
     at(0,0,angle,1,()=>{
      if(!hit){
       const length=name==='MeisterGlutlanze'?106:55+spread;
       group(3,(i,b)=>streak([[-length,0],[-length*.57,sin(b+a*2)*10],[0,0]],5,i?bright:alt));
       needle(length*.8,11,alt);
       poly(ctx,[[17,0],[-16,-12],[-9,0],[-16,12]],light);
      }else{
       group(n,(i,b)=>at(k*55,spread*k*cos(b+phase),cos(b+phase)*.7,.9,()=>needle(35,5,i%2?alt:bright)));
       ring(9+u*13,r,alt,4);
       if(name==='MeisterGlutlanze'){
        at(-24+94*k,0,0,1,()=>needle(123,12*(1-u),alt));
        for(const d of [-1,1])streak([[-48,0],[0,d*r*.34],[60,d*r*.56]],4,bright);
       }
      }
     });break;
    case 'jaw':
     for(const sign of [-1,1])at(0,sign*(hit?5+40*(1-clamp(u*4)):(9+wave*14)),sign*PI/2,1,()=>{
      crescent(r*.8+12,9,bright);
      for(let j=-2;j<=2;j++)poly(ctx,[[0,j*10-5],[-14,j*10],[0,j*10+5]],j%2?alt:light);
     });break;
    case 'claw':case 'blade':
     group(shape==='claw'?3:1+(n%2),i=>at(i*10-8,0,angle+(hit?spin*.17:0)+i*.12,1,()=>{
      crescent(r+8,12,bright);crescent(r+8,4,light);
     }));break;
    case 'drain':
     group(n,(i,b)=>at(r*cos(a+b),r*sin(a+b),a+b,.9,()=>motif(i)));
     if(hit)group(6,(i,b)=>{
      const v=clamp(u*1.35-i*.065);
      star((src.x-dst.x)*v/(scale*size*strength),(src.y-dst.y)*v/(scale*size*strength)+sin(v*PI)*24*cos(b),6,'#a8ff97');
     });break;
    case 'rise':case 'shield':
     group(6,(i,b)=>at(0,0,b+phase,1,()=>{streak([[r*.866,-r*.5],[r*.866,r*.5]],6);if(shape==='shield')at(r*.866,0,0,.65,()=>motif(i))}));
     if(shape==='rise')for(let j=0;j<3;j++)line([[-16,30-50*u+j*11],[0,20-50*u+j*11],[16,30-50*u+j*11]],4,light);
     break;
    case 'swarm':case 'petal':
     group(n+5,(i,b)=>at(cos(b+a)*r,sin(b+a)*r*.77+sin(3*a+i)*8,b+a,.9,()=>{
      if(shape==='petal'){oval(0,0,8,15,i%2?'#ff88bf':alt);oval(0,-3,4,9,light)}
      else{oval(0,0,9,4,dark);oval(1,0,4,4,alt);for(const d of [-1,1])oval(0,d*(5+sin(a*5)*3),4,6,light)}
     }));break;
    case 'vine':
     group(3,(i,b)=>at(0,0,hit?b+phase:angle,1,()=>{
      const p=[];for(let j=0;j<16;j++)p.push([j*(hit?6:3)-45,spread*.6*sin(j*.44+b+a)]);
      streak(p,7,i===1?alt:bright);at(...p[13],a,.8,leaf);
     }));break;
    case 'rain':case 'mist':
     group(n+6,(i,b)=>{
      const v=(i*.618+u*pace)%1;
      const x=cos(b+phase)*r,y=hit?(v-.5)*136:sin(b+a)*r;
      at(x,y,shape==='rain'?1.7:angle,.3+sin(v*PI)*.72,()=>{
       if(shape==='mist'){oval(0,0,11,11,i%2?bright+'99':alt+'aa');star(0,0,4,light)}
       else motif(i);
      });
     });break;
    case 'bolt':
     group(hit?n:3,(i,b)=>bolt(hit?r*cos(b+phase):-32,hit?-80:sin(b+a)*29,hit?r*.72*cos(b+a):12,hit?32:0,i+Math.floor(u*12),hit?2:1.3));break;
    case 'wave':
     for(let i=0;i<4;i++)at(0,i*9-14,angle+sin(a)*.35,1,()=>{
      const p=[];for(let j=0;j<=20;j++)p.push([(j-10)*r/9,sin(j*.4+a+i*.7)*spread*.45]);
      streak(p,7,i%2?bright:alt);
     });break;
    case 'breaker':
     if(hit)group(n+1,(i,b)=>at(0,0,b+phase,1,()=>{streak([[0,0],[r*.4,9],[r*.6,-6],[r,0]],7,dark);at(r,0,a,.8,()=>shard(true))}));
     else at(0,0,a,1.7,()=>shard(true));break;
    case 'dash':
     at(0,0,angle,1,()=>{
      if(hit){ring(r*.45,r,alt,6);ring(r*.65,r*1.2,light);star(0,0,31*(1-u),light)}
      else for(let j=-2;j<=2;j++)at(-j*j*5,j*9,0,.9,()=>needle(42+spread*sin(a+j),5,j%2?bright:alt));
     });break;
    case 'wing':
     for(const d of [-1,1])group(5,i=>at(d*i*r/5,0,d*(.7+sin(a)*.4),1,()=>crescent(r*.7+10-i,7,i%2?alt:light)));break;
    case 'orbit':
     group(3,(i,b)=>at(0,0,b+a,1,()=>{ring(r,12,alt);at(r,0,a,.85,()=>motif(i))}));break;
    case 'nova':
     group(n+3,(i,b)=>at(0,0,b+a,1,()=>{at(r,0,0,1,()=>needle(r,6,i%2?bright:alt))}));
     star(0,0,r*.65,light);break;
   }
   
  });
 }
 function cast(u,t){
  const dx=dst.x-src.x,dy=dst.y-src.y,arc=kind==='capture'?48:kind==='rock'?36:14;
  const point=f=>[src.x+dx*f,src.y+dy*f-4*arc*f*(1-f)];
  const [x,y]=point(u),angle=Math.atan2(dy-4*arc*(1-2*u),dx);
  if(kind==='lightning'){
   const seed=17+Math.floor(t/48);
   bolt(src.x,src.y,x,y,seed,2.4);
   if(u>.55){bolt(dst.x+25,0,x,y,seed+7,2);bolt(x,y,x-30,y-25,seed,1)}
  }else{
   // Layered tapered ribbons follow the same curved path as the projectile.
   for(let j=0;j<3;j++){
    const points=[];
    for(let i=0;i<=16;i++){
     const v=i/16,[a,b]=point(Math.max(0,u-v*.48));
     const offset=Math.sin(v*8-t*.018+j*2.1)*v*(kind==='water'?23:12);
     points.push([a,b+offset,(1-v)*(j===0?10:3)]);
    }
    const edge=k=>points.map(([a,b,w])=>[a,b+w*k]);
    poly(ctx,edge(1).concat(edge(-1).reverse()),[bright+'ac',mid,light][j]);
   }
  }
  glow(x,y,36,bright,.85);
  at(x,y,angle,1,()=>{
   switch(kind){
    case 'fire':
     for(let i=0;i<6;i++)at(0,0,Math.sin(t*.04+i)*.52,1-i*.09,()=>{
      poly(ctx,[[-34-i*2,0],[0,-11],[10,0],[0,11]],[dark,bright,mid][i%3]);
     });
     oval(2,0,12,11,mid);oval(5,0,8,7,light);break;
    case 'ice':case 'rock':case 'capture':
     for(let j=-1;j<=1;j++){
      if(j&&kind==='capture')continue;
      at(-Math.abs(j)*18,j*13,kind==='ice'?0:u*6,j?.6:1.2,()=>shard(kind!=='ice'));
     }break;
    case 'swarm':
     for(let j=0;j<7;j++)at(-j*6,Math.sin(j*2+t*.034)*17,0,.75,()=>{
      oval(0,0,7,3,dark);oval(2,0,3,3,mid);
      for(const sign of [-1,1])oval(-2,sign*5,3,3+Math.abs(Math.sin(t*.06))*4,light);
     });break;
    case 'leaf':
     for(let j=0;j<5;j++)at(-j*6,Math.sin(j*2+t*.025)*13,u*5+j,1-j*.1,leaf);break;
    case 'water':
     oval(0,0,16,12,bright);oval(3,-2,12,9,mid);oval(5,-5,6,3,light);
     for(let j=1;j<=5;j++)oval(-j*8,Math.sin(j+t*.04)*16,3,3,light,1.3);break;
    case 'wind':
     for(let j=0;j<4;j++)at(-j*10,0,0,1-j*.13,()=>crescent(30,5,cols[j]));break;
    case 'slash':
     for(let j=-1;j<=1;j++)at(j*7,0,.5,1,()=>crescent(25,4,light));break;
    default:star(0,0,13,light);
   }
  });
 }
 function burst(f){
  const k=ease(f),fade=1-f,r=12+50*k;
  ctx.globalAlpha=fade;
  glow(0,0,r*1.55,bright,.8);
  if(kind==='heal'){
   for(let j=0;j<3;j++)oval(0,32-k*54+j*8,40-k*10,8,mid,2);
   for(let j=0;j<12;j++){
    const a=j*2.4,x=33*Math.sin(a+f),y=40-84*((j/12+f)%1);
    ctx.fillStyle=light;ctx.fillRect(x-4,y-1,8,2);ctx.fillRect(x-1,y-4,2,8);
   }
   return;
  }
  if(kind==='capture'){
   for(let j=0;j<3;j++)at(0,0,j*TAU/3+f*3,1,()=>oval(0,0,9+12*fade,5+50*fade,mid,2));
   star(0,0,8+14*Math.sin(Math.PI*f),light);
  }else{
   oval(0,0,r,r*.79,mid,4*fade);oval(0,0,r*1.19,r*.94,light,1.3*fade);
   if(kind==='slash'){
    for(let j=-1;j<=1;j++)at(j*13,0,(src.x<dst.x?1:-1)*.84,1,()=>{
     crescent(35+21*k,12*fade,bright);crescent(35+21*k,6*fade,light);
    });
   }else if(kind==='lightning'&&f<.62){
    for(let j=0;j<5;j++)bolt(0,0,Math.sin(j*2.5)*r,Math.cos(j*2.5)*r,31+j+Math.floor(f*8),1.7*fade);
   }else if(kind==='water'){
    oval(0,22,r*1.15,r*.35,light,4*fade);
    for(let j=-4;j<=4;j++){
     const x=j*13*k,y=18-(j%2?70:40)*Math.sin(f*Math.PI);
     ctx.beginPath();ctx.moveTo(j*5,24);
     ctx.quadraticCurveTo(x*.7,6,x,y);ctx.quadraticCurveTo(x*.65,16,j*5+10,24);
     ctx.fillStyle=j%2?mid:bright;ctx.fill();
     oval(x,y-7,3,5,light);
    }
   }else if(kind==='wind'){
    for(let j=0;j<5;j++)oval(0,25-j*12,r*(.5+j*.15),10,cols[j%3],4*fade,j+f*10,j+f*10+4.4);
   }else if(kind==='swarm'){
    for(let j=0;j<10;j++)at(Math.cos(j*2.4+f*7)*r,Math.sin(j*2.4+f*7)*r*.7,j,fade,()=>{oval(0,0,7,4,dark);oval(0,0,3,4,mid);oval(-3,-5,4,3,light);oval(-3,5,4,3,light)});
   }else if(kind==='fire'){
    for(let j=0;j<9;j++)at(Math.sin(j*4)*r*.65,Math.cos(j*4)*r*.38-(24+j*6)*f,0,fade,()=>{
     oval(0,0,17,18,dark);oval(0,-4,15,16,bright);oval(0,-10,10,12,mid);
    });
   }else if(kind==='ice'||kind==='rock'){
    for(let j=-2;j<=2;j++)at(j*16*k,25-k*(j%2?25:14),-Math.PI/2+j*.4,1.2*fade+.5,()=>shard(kind==='rock'));
   }
  }
  for(const [i,a] of rays.entries()){
   const life=f/a.life;if(life>=1)continue;
   const d=a.r*ease(life)*(kind==='capture'?1-life:1);
   const x=d*Math.cos(a.a),y=d*Math.sin(a.a)*.82+(kind==='fire'?-42:22)*life*life;
   ctx.globalAlpha=1-life;
   at(x,y,a.a,a.size*(1-life),()=>{
    if(kind==='leaf'&&i%3===0)at(0,0,f*5,.22,leaf);
    else if(['ice','rock','breakout'].includes(kind)&&i%3===0)at(0,0,f*4,.2,()=>shard(kind!=='ice'));
    else if(kind==='water'&&i%2===0)oval(0,0,1,1,light,.4);
    else if(i%4===0)star(0,0,1.8,light);
    else poly(ctx,[[-4,0],[0,-.55],[1,0],[0,.55]],cols[i%3]);
   });
  }
  if(f<.36){
   ctx.globalAlpha=1-f/.36;
   at(0,0,.35,1,()=>star(0,0,37+f*38,light));
   glow(0,0,32,'#ffffff',1);
  }
 }
 // Animate the scenery independently of the sprites and HUD.
 const entrance=!active&&!reduce&&(options.intro||options.swapIn);
 const heavy=!!(fx?.special||fx?.factor>1||fx?.power>=20||fx?.ko);
 const pink='#ff84bf',accent=fx?.special?pink:mid;
 let dirty=false;
 function scenery(t){
  if(dirty){b.drawImage(bg,0,0);dirty=false}
  if(reduce||t>=duration||(!active&&!entrance))return;
  dirty=true;
  b.save();b.scale(360/W,250/H);
  const unit=Math.max(.65,Math.min(1.25,W/360,H/300));
  const pulse=(x,y,r,color,alpha)=>{
   const g=b.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,color);g.addColorStop(1,color+'00');
   b.save();b.globalAlpha*=clamp(alpha);b.fillStyle=g;b.fillRect(x-r,y-r,2*r,2*r);b.restore();
  };
  function seal(pos,color,r,angle,alpha){
   b.save();b.translate(pos.x,pos.y+H*.155);b.scale(unit,unit*.31);b.rotate(angle);
   b.globalAlpha=clamp(alpha);pulse(0,0,r,color,.75);
   for(let j=0;j<3;j++){
    b.strokeStyle=j===1?'#ffffff':color;b.lineWidth=j===1?1.6:3;
    b.beginPath();b.arc(0,0,r*(1-j*.11),0,TAU);b.stroke();
   }
   for(let j=0;j<12;j++){
    b.rotate(TAU/12);
    poly(b,[[r*.73,0],[r*.89,-4],[r*1.12,0],[r*.89,4]],j%3?color:'#ffffff');
   }
   b.restore();
  }
  if(entrance){
   const f=t/duration;
   for(const pos of options.swapIn?[dst]:[dst,src]){
    const color=pos===src?'#7bfff1':options.boss?'#ff643e':options.rare?'#f4baff':'#ffe386';
    const a=Math.sin(Math.PI*f);
    seal(pos,color,16+ease(f)*62,t*.003,a);
    pulse(pos.x,pos.y,104*unit,color,a*.8);
    b.globalAlpha=a*.48;
    for(let i=-4;i<=4;i++){
     const x=pos.x+i*13*unit,y=pos.y+H*.15;
     poly(b,[[x-5,y],[x+i*4,y-(70+Math.cos(i*4)*35)*unit*ease(f)],[x+5,y]],color);
    }
    b.globalAlpha=1;
   }
  }else if(fx.damage){
   const u=clamp(t/impact),f=clamp((t-impact)/(duration-impact));
   const a=clamp(t/110)*(1-f)**2;
   const x=src.x+(dst.x-src.x)*u,y=src.y+(dst.y-src.y)*u;
   b.fillStyle='rgba(12,9,38,'+a*(heavy?.52:.29)+')';b.fillRect(0,0,W,H);
   pulse(x,y,unit*(heavy?152:105),bright,a*.8);
   if(u<1)seal(src,accent,44+u*30,t*.006,Math.sin(u*Math.PI));
   if(t>120&&f<.64){
    b.save();b.translate(dst.x,dst.y);
    b.globalAlpha=a*(heavy?.76:.43)*clamp((t-120)/110);
    for(let j=0;j<(heavy?34:19);j++){
     b.rotate(2.4);
     const phase=(j*.618+t*.003)%1,r=(65+phase*280)*unit;
     const w=2+(j%5);
     poly(b,[[r,0],[r+95,-w],[r+158,0],[r+95,w*.45]],j%4?bright:light);
    }
    b.restore();
   }
   if(t>=impact){
    const k=ease(f),radius=heavy?128:92;
    seal(dst,mid,22+radius*k,-f*2,1-f);
    pulse(dst.x,dst.y,unit*radius,light,(1-f)**3);
    b.save();b.translate(dst.x,dst.y);b.scale(unit,unit);
    for(let j=0;j<(heavy?22:12);j++){
     b.rotate(2.4);
     const reach=(radius+Math.sin(j*23)*38)*(.55+.55*k);
     b.globalAlpha=(1-f)**2*.9;
     poly(b,[[8,0],[reach*.52,-7],[reach,0],[reach*.52,5]],j%2?light:bright);
    }
    b.restore();
   }
  }else{
   const a=Math.sin(Math.PI*t/duration);
   pulse(dst.x,dst.y,105*unit,mid,a*.7);seal(dst,bright,42+a*29,t*.004,a);
  }
  b.restore();
 }
 function heart(x,y,size){
  at(x,y,0,size,()=>{
   ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(-2,-.4,-.65,-1.5,0,-.58);
   ctx.bezierCurveTo(.65,-1.5,2,-.4,0,1);ctx.fillStyle=pink;ctx.fill();
   oval(-.45,-.49,.18,.12,'#fff4fc');
  });
 }
 function finale(f){
  const k=ease(f),fade=1-f;
  ctx.save();
  if(heavy){
   ctx.globalAlpha=fade*.88;
   for(let j=0;j<3;j++){
    const r=32+85*k+j*9;
    oval(0,0,r,r,j===1?accent:light,2*fade+.5,j*2+f*4,j*2+f*4+1.5);
   }
  }
  if(fx.special){
   for(let j=0;j<9;j++){
    const a=j*TAU/9+k,r=30+52*k;
    heart(Math.cos(a)*r,Math.sin(a)*r-22*f,6*fade+2);
   }
  }
  if(fx.ko&&f>.26){
   const v=(f-.26)/.74;
   ctx.globalAlpha=Math.sin(v*Math.PI);
   glow(0,0,55,'#fff2bb',.75);
   for(let i=0;i<24;i++){
    const x=Math.sin(9*i)*(12+v*58),y=Math.cos(i*5)*32-v*(40+i*3);
    star(x,y,2+(i%5)*(1-v),i%2?'#fff9d8':'#ffc460');
   }
   oval(0,22-56*v,54*(1-v)+2,10,'#ffe193',2);
  }
  ctx.restore();
 }
 // Fruit signatures use the existing impact clock and target-local coordinates.
 function signature(f){
  const {sin,cos,PI}=Math, k=ease(f), rise=sin(PI*f), r=15+48*k;
  const aim=Math.atan2(dst.y-src.y,dst.x-src.x);
  const frost='#a3faff', ember='#ff682a', gold='#ffdc63', venom='#cd74ff';
  function stroke(points,color,w){
   ctx.beginPath();for(const [i,[x,y]] of points.entries())i?ctx.lineTo(x,y):ctx.moveTo(x,y);
   ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  function trail(points,w,col=bright,core=light){
   stroke(points,col,w);stroke(points,core,w*.32);
  }
  function wheel(n,phase,draw){
   for(let j=0;j<n;j++)at(0,0,phase+j*TAU/n,1,()=>draw(j));
  }
  function spiral(n,spin,col,width){
   wheel(n,spin*f,()=>{
    const p=[];
    for(let i=0;i<=24;i++){
     const a=i*.16,d=6+r*i/24;
     p.push([d*cos(a),d*sin(a)]);
    }
    trail(p,width,col);
   });
  }
  function lance(x,y,a,len,w,col=bright){
   at(x,y,a,1,()=>{
    poly(ctx,[[-len,-w*.22],[-w,-w],[6,0],[-w,w],[-len,w*.22]],col);
    poly(ctx,[[-len,0],[-w,-w*.58],[6,0],[-w,1]],light);
   });
  }
  function rings(n,col,flat=1){
   for(let j=0;j<n;j++){
    const v=f*1.35-j*.17;
    if(v>0&&v<1)oval(0,0,85*v,85*v*flat,col,1+5*(1-v));
   }
  }
  function spray(n,draw){
   for(let j=0;j<n;j++){
    const u=j/(n-1)*2-1;
    at(u*r,25-(85-35*u*u)*rise+15*f,u*.7+f*4,.7+rise*.45,()=>draw(j));
   }
  }
  function net(n,col,electric){
   const radius=68-41*k;
   wheel(n,f, j=>{
    if(electric)bolt(0,0,radius,0,j+Math.floor(f*10),1);
    else stroke([[0,0],[radius,0]],light,1.5);
    star(radius,0,5,col);
   });
   for(let j=1;j<=3;j++){
    const p=[],d=radius*j/3;
    for(let i=0;i<=n;i++)p.push([cos(f+TAU*i/n)*d,sin(f+TAU*i/n)*d]);
    trail(p,3,col);
   }
  }
  function vine(x,y,dx,dy,col,thorns){
   const p=[];
   for(let j=0;j<=16;j++){
    const u=j/16*k,X=x+dx*u+sin(u*8+x)*9,Y=y+dy*u;
    p.push([X,Y]);
    if(j%4===2&&thorns)lance(X+(j%8===2?12:-12),Y-8,j%8===2?-.6:PI+.6,16,4,mid);
   }
   stroke(p,dark,10);stroke(p,col,6);stroke(p,mid,1.5);
  }
  function fist(angle,stone){
   at((stone?1:-1)*36*(1-k),0,angle,.55+rise*.75,()=>{
    const shell=stone?'#5c4850':'#323d65';
    poly(ctx,[[-40,-14],[-9,-18],[9,-11],[13,13],[-38,16]],shell);
    for(let i=-1;i<=1;i++)stroke([[-38,i*10],[-15,i*8]],stone?ember:gold,2);
    oval(-9,0,14,17,bright);
    for(let j=-1.5;j<=1.5;j++)at(9-2*j*j,j*11,0,.79,()=>shard(stone));
    at(-5,15,-.5,.9,()=>shard(stone));
   });
  }
  function snow(size){
   wheel(6,f,()=>{
    trail([[0,0],[size,0]],4,frost);
    stroke([[size*.8,-size*.18],[size*.62,0],[size*.8,size*.18]],light,2);
   });
  }
  function meteor(x,y,a,s,col){
   at(x,y,a,s,()=>{
    lance(0,0,0,66,13,col);oval(0,0,15,15,col);oval(0,0,12,12,light);
    shard(true);
   });
  }
  ctx.save();
  ctx.globalAlpha=clamp(f*9)*clamp((1-f)*3);
  switch(fx.move){
   case 'Glutfächer':
    for(let j=-3;j<=3;j++)at(0,0,aim+j*.38,1,()=>lance(r,0,0,r,7,ember));
    break;
   case 'Sonnenlanze':
    wheel(12,f,()=>lance(r,0,0,16,4,gold));
    at(0,0,aim,1,()=>lance(90*k,0,0,155,12,gold));break;
   case 'Aschenpeitsche':{
    const p=[];
    for(let i=-16;i<=16;i++)p.push([i*4,24*sin(i*.27-f*9)+i*.8]);
    trail(p,9,'#7c3e45',ember);star(0,24*sin(-f*9),11,gold);break;
   }
   case 'Lavapuls':rings(3,ember);glow(0,0,48*rise,gold,.9);break;
   case 'Sengspirale':spiral(3,6,ember,8);break;
   case 'Vulkankrone':
    oval(0,28,52,10,ember,6);
    for(let i=-3;i<=3;i++){
     const x=i*17*k,y=28-(109-6*i*i)*rise;
     trail([[i*6,28],[x*.7,y-9],[x,y]],10,ember,gold);
     at(x,y,i+f*6,.68,()=>shard(true));
    }break;
   case 'Strömungsklinge':
    at(0,0,aim+f*2,1,()=>{crescent(r,17,bright);crescent(r,6,light)});break;
   case 'Tiefenbrecher':
    rings(2,mid,.35);spray(9,()=>oval(0,0,5,10,mid,3));break;
   case 'Nebelnetz':glow(0,0,74,light,.7);net(8,mid,false);break;
   case 'Brandungshieb':
    for(let i=0;i<4;i++)at(0,30-64*k+i*10,-1.3+i*.16,1,()=>crescent(58,10,cols[i%3]));break;
   case 'Polarsog':
    for(let i=0;i<7;i++){
     const a=i+f*11,d=54-i*6;
     oval(0,i*10-32,d,d*.33,i%2?frost:bright,4,a,a+5);
     star(d*cos(a),i*10-32+d*.33*sin(a),5,light);
    }break;
   case 'Flutkatapult':
    for(let i=-2;i<=2;i++)lance(i*13,38-110*rise+i*i*8,-PI/2,59,9);
    oval(0,36-105*rise,17,15,mid);break;
   case 'Dornenfächer':
    for(let i=-3;i<=3;i++)vine(0,30,i*20,-78+4*i*i,bright,true);break;
   case 'Blütenorkan':
    wheel(12,6*f,j=>at(r*(j%2?.65:1),0,.8,1,()=>{
     oval(0,0,7,14,pink);oval(0,-4,4,9,'#ffe2ef');
    }));break;
   case 'Nesselgriff':
    for(const d of [-1,1])vine(d*56,30,-d*62,-67,bright,true);break;
   case 'Wurzelhammer':
    at(-45,20,-1.6+k*1.25,1,()=>{
     trail([[0,0],[54,0]],10,'#653421','#d18b44');
     at(54,0,.2,1,()=>{
      poly(ctx,[[-14,-24],[14,-24],[18,21],[-18,21]],'#753f2b');
      stroke([[-8,-19],[-6,17],[6,9],[7,-14]],'#d18b44',4);
      oval(0,21,18,6,'#efbc69');at(9,-20,-.5,1,leaf);
     });
    });break;
   case 'Sporenmond':
    at(0,-42*k,.35,1,()=>crescent(35,29,gold));
    for(let j=0;j<20;j++)oval(50*sin(j*12),35-85*((j*.31+f)%1),3,3,j%2?gold:light);break;
   case 'Urwaldzorn':
    for(let i=-2;i<=2;i++){vine(i*23,42,-i*9,-106+7*i*i,'#986437',false);at(i*14,42-(106-7*i*i)*k,i,1.2,leaf)}break;
   case 'Chitinsalve':wheel(9,f,j=>at(r,0,j,.8,()=>shard(true)));break;
   case 'Seidenklinge':
    for(let i=-2;i<=2;i++)trail([[-65,42+i*5],[0,i*3],[66,-46+i*5]],3,mid);break;
   case 'Taumelstaub':
    for(let i=0;i<32;i++)star(r*cos(i*4+f*6),r*.5*sin(i*7+f*6)-30*f,3+i%4,i%2?venom:gold);break;
   case 'Panzersäge':
    wheel(14,9*f,()=>lance(46,0,.8,19,8));
    oval(0,0,36,36,dark,9);oval(0,0,32,32,mid,4);break;
   case 'Giftspirale':
    spiral(2,-6,venom,7);wheel(6,-6*f,()=>oval(r,0,7,7,venom,3));break;
   case 'Hornissenheer':
    wheel(8,f*5,()=>at(70-rise*31,0,2.4,1,()=>{
     oval(0,0,12,5,'#402939');oval(2,0,5,5,gold);
     for(const d of [-1,1])oval(-2,d*(6+3*sin(f*48)),4,7,light);
     lance(16,0,0,9,3,gold);
    }));break;
   case 'Quarzhieb':
    for(let i=-3;i<=3;i++)at(i*14,-i*10,-.7,.5+rise,()=>shard(false));break;
   case 'Obsidianbrecher':
    wheel(7,f,()=>lance(r,0,0,36,13,'#392454'));rings(1,dark,.5);break;
   case 'Bernsteinfalle':
    wheel(6,0,()=>at(63-39*k,0,PI,1,()=>{oval(0,0,15,12,'#dc771a');oval(-3,-3,8,6,gold)}));break;
   case 'Basaltfaust':fist(aim,true);rings(1,mid,.4);break;
   case 'Magmasplitter':spray(7,()=>{oval(0,0,13,12,ember);shard(true)});break;
   case 'Kontinentalbruch':
    wheel(7,.1,j=>trail([[0,0],[r*.4,9],[r*.61,-5],[r*1.35,j%2?6:-9]],10,'#392738',ember));break;
   case 'Windspalter':
    for(const d of [-1,1])at(d*r*.7,0,d===1?0:PI,1,()=>crescent(42,8,light));break;
   case 'Himmelslanze':
    lance(0,54*k,PI/2,147,12);rings(2,light,.25);break;
   case 'Gewitterböe':
    spiral(2,5,bright,5);bolt(-38,-73,14,24,Math.floor(f*9),2.5);break;
   case 'Orkansichel':wheel(3,-7*f,()=>crescent(r,12,mid));break;
   case 'Frostaufwind':
    for(let i=0;i<5;i++)at(39*sin(i+f*6),38-95*((i/5+f)%1),i,1,()=>snow(12));break;
   case 'Himmelsriss':
    trail([[-28,-79],[4,-34],[-12,0],[19,27],[9,74]],5+rise*21,'#453375',frost);break;
   case 'Funkenlanze':
    at(0,0,aim,1,()=>{bolt(-80,0,82,0,Math.floor(f*10),3);lance(82,0,0,41,9,gold)});break;
   case 'Gewitterkrone':
    for(let i=-2;i<=2;i++)bolt(i*26,-76+9*Math.abs(i),i*17,-16,i+Math.floor(f*12),1.6);
    oval(0,-14,40,9,gold,5);break;
   case 'Impulsnetz':net(6,gold,true);break;
   case 'Voltpranke':
    for(let i=-1;i<=1;i++)bolt(-40+i*18,-42,33+i*18,41,i+Math.floor(f*7),2.6);break;
   case 'Plasmabrand':
    glow(0,0,63,venom,.9);wheel(3,f*4,()=>oval(0,0,55,17,mid,4));star(0,0,24,light);break;
   case 'Donnernova':
    wheel(9,f,j=>bolt(0,0,r*1.35,0,j+Math.floor(f*12),2));rings(2,gold);break;
   case 'Reifklinge':
    at(0,0,aim+1.6*k,1,()=>{crescent(60,14,frost);lance(0,-60,-PI/2,110,7)});break;
   case 'Gletschersalve':wheel(8,-f,()=>at(r,0,0,1.15,shard));break;
   case 'Raureifkuss':
    heart(0,-28*k,19*rise);wheel(6,-f,()=>at(r*.72,0,0,1,()=>snow(9)));break;
   case 'Eisspeerregen':
    for(let i=-3;i<=3;i++){
     const v=(f*1.6+(i+3)*.37)%1;
     lance(i*16+12-v*26,-78+126*v,1.78,49,7);
    }break;
   case 'Winterbann':snow(62-25*k);oval(0,0,65-25*k,65-25*k,frost,3);break;
   case 'Lawinenkrone':
    for(let i=-3;i<=3;i++){
     const y=40-100*(1-clamp(f*2-Math.abs(i)*.16))**2;
     oval(i*15,y,15,13,mid);oval(i*15,y-4,14,9,light);
     lance(i*15,y-44+3*i*i,-PI/2,42,10);
    }break;
   case 'Kometenfaust':
    at(0,0,aim,1,()=>{for(let i=-1;i<=1;i++)lance(-20,i*12,0,55,6,gold);fist(0,false)});break;
   case 'Kometenschleuder':{
    const v=clamp(f*2.1);
    if(v<1)meteor(56*(1-v),-83*(1-v),2.17,1.55,ember);
    else at(0,15,0,1,()=>{
     const d=ease(clamp((f-1/2.1)*1.91));
     glow(0,0,54,ember,1-d);star(0,0,29*(1-d),gold);
     oval(0,0,84*d,30*d,gold,6*(1-d)+1);
     wheel(8,0,()=>at(d*64,0,f*8,.82,()=>shard(true)));
    });
    break;
   }
   default:ctx.restore();return false;
  }
  ctx.restore();return true;
 }
 function frame(now){
  if(!arena.isConnected||arena.closest('[hidden]'))return;
  const t=now-start,playing=(active||entrance)&&t<duration;
  if(!playing&&ambient&&t-lastAmbient<50){requestAnimationFrame(frame);return}
  lastAmbient=t;
  const w=W,h=H;resize();if(w!==W||h!==H)anchors();
  ctx.clearRect(0,0,W,H);
  if(ambient){
   const rain=['Regen','Gewitter'].includes(options.weather);
   ctx.save();for(let i=0;i<22;i++){
    const x=((i*43.93+t*.009)%(W+16))-8,y=((i*23.71+t*(rain?.12:.012))%(H+10))-5;
    ctx.globalAlpha=.16+i%4*.09;ctx.fillStyle=rain?'#addbf1':'#d3f0e7';
    ctx.fillRect(Math.round(x),Math.round(y),rain?1:2,rain?8:2);
   }ctx.restore();
  }
  scenery(t);
  if(playing&&active){
   if(t>=impact&&!impacted){impacted=true;tone(kind)}
   ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
   const f=clamp((t-impact)/(duration-impact)),scale=Math.max(.65,Math.min(1.2,W/360,H/300));
   if(reduce){
    if(t>=impact)glow(dst.x,dst.y,40,mid,.35*(1-f));
   }else{
    const charge=clamp(t/140);
    ctx.fillStyle='rgba(9,12,32,'+(.18*charge*(1-f)**3)+')';ctx.fillRect(0,0,W,H);
    if(t<impact){
     const u=clamp((t-135)/(impact-135));
     if(impact>135){
      at(src.x,src.y,0,scale,()=>{
       ctx.globalAlpha=charge*(1-u);
       if(style&&style.name==='Glimmfunke'){
        for(let i=0;i<6;i++)star(Math.cos(i*4+t*.01)*18,16-38*((i*.167+t*.004)%1),3+i%3,mid);
        return;
       }
       if(style&&style.name==='Feuersturm'){
        for(let i=0;i<5;i++)oval(0,19-i*10,12+i*6,7,i%2?mid:bright,4,t*.02+i,t*.02+i+4.8);
        return;
       }
       if(style&&style.shape==='spear'){
        at(0,0,Math.atan2(dst.y-src.y,dst.x-src.x),charge,()=>{
         poly(ctx,[[-44,0],[9,-7],[37,0],[9,7]],mid);
         poly(ctx,[[-32,0],[7,-3],[37,0]],light);
        });return;
       }
       glow(0,0,52,bright,.8);oval(0,0,43-23*charge,43-23*charge,mid,1.5);
       for(let j=0;j<8;j++){
        const a=j*TAU/8+t*.009,r=50-charge*38;
        star(Math.cos(a)*r,Math.sin(a)*r,4,light);
       }
      });
      if(t>=135){
       if(style)moveArt(u,false,scale);else cast(u,t);
       if(fx.special)for(let j=0;j<5;j++){
        const v=Math.max(0,u-j*.06);
        heart(src.x+(dst.x-src.x)*v,src.y+(dst.y-src.y)*v+Math.sin(j*2+t*.017)*18,6-j*.7);
       }
      }
     }
    }else at(dst.x,dst.y,0,scale*strength,()=>{
     if(!style){burst(f);return}
     if(fruitNames.has(fx.move)){burst(f);signature(f)}
     else moveArt(f,true,scale);
     finale(f);
    });
   }
   ctx.restore();
  }
  if(playing||ambient)requestAnimationFrame(frame);
 }
 if(active||ambient||entrance)requestAnimationFrame(frame);
}
const api={mount,toggle,effectKind,colors,get sound(){return sound}};root.MWBattleFX=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
