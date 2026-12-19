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
function effectKind(type,move){if(/klaue|biss|hieb|schlag|schnitt|ramm|stoß|stich/i.test(move||'')&&!['Elektro','Eis','Wasser'].includes(type))return 'slash';return ({Feuer:'fire',Eis:'ice',Elektro:'lightning',Wasser:'water',Natur:'leaf',Insekt:'leaf',Stein:'rock',Luft:'wind',Neutral:'slash'})[type]||'slash'}
let sound=false,audio;
function tone(type){if(!sound)return;try{audio=audio||new (root.AudioContext||root.webkitAudioContext)();audio.resume();const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();osc.type=type==='lightning'?'square':type==='heal'?'sine':'triangle';osc.frequency.setValueAtTime(type==='ice'?750:type==='heal'?400:type==='lightning'?160:220,t);osc.frequency.exponentialRampToValueAtTime(type==='heal'?930:55,t+.18);gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.001,t+.22);osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.24)}catch{}}
function toggle(){sound=!sound;if(sound)tone('heal');return sound}
function mount(arena,options={}){
 if(!arena?.querySelector)return;
 const back=arena.querySelector('.battle-landscape'),c=arena.querySelector('.battle-effects');if(!back||!c)return;
 const b=back.getContext('2d');if(!b)return;back.width=360;back.height=250;b.drawImage(landscape(options.area,options.night),0,0);
 const ctx=c.getContext('2d');if(!ctx)return;let W=0,H=0,dpr=1;
 const resize=()=>{const r=arena.getBoundingClientRect();const d=Math.min(root.devicePixelRatio||1,2);if(r.width===W&&r.height===H&&d===dpr)return;W=r.width;H=r.height;dpr=d;c.width=Math.round(W*d);c.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0)};
 resize();if(!W||!H)return;
 const reduce=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches,fx=options.fx,cl=colors[fx?.type]||colors.Neutral;
 const p=side=>{const el=arena.querySelector('.arena-'+side+' .sprite-wrap'),r=el?.getBoundingClientRect(),ar=arena.getBoundingClientRect();return r?{x:r.left-ar.left+r.width*.5,y:r.top-ar.top+r.height*.46}:{x:W*(side==='player'?.26:.74),y:H*(side==='player'?.67:.29)}};
 const src=p(fx?.attacker||'player'),dst=p(fx?.on||'enemy'),kind=fx?.throw?'capture':fx?.heal?'heal':fx?.breakout?'breakout':effectKind(fx?.type,fx?.move),start=performance.now(),duration=fx?.throw?1100:900;
 const rng=rnd(Math.round(start)+743),sparks=[];let impacted=false;
 if(fx?.damage||fx?.heal||fx?.throw||fx?.breakout){const cols=kind==='heal'?['#d7ffc0','#a2ed80','#6bd9ae']:kind==='capture'?['#fff5b4','#f8d572','#e8a84e']:cl;for(let i=0;i<(reduce?10:43);i++){let a=rng()*Math.PI*2,v=45+rng()*155;sparks.push({vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.25+rng()*.3,size:2+rng()*5,color:cols[i%cols.length]})}}
 function line(a,b,col,width){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x,a.y);for(let i=1;i<7;i++){let u=i/7;ctx.lineTo(a.x+(b.x-a.x)*u+Math.sin(i*1.95)*10,a.y+(b.y-a.y)*u+Math.cos(i*2.7)*11)}ctx.lineTo(b.x,b.y);ctx.stroke()}
 function frame(now){
  if(!arena.isConnected||arena.closest('[hidden]'))return;resize();ctx.clearRect(0,0,W,H);const t=now-start,impact=kind==='heal'||kind==='breakout'?90:kind==='capture'?440:375;
  if(!reduce&&(options.weather||options.area==='snow'||options.night)){
   ctx.save();for(let i=0;i<22;i++){let x=((i*43.93+t*.009)%(W+16))-8,y=((i*23.71+t*.012)%(H+10))-5;ctx.globalAlpha=.16+i%4*.09;ctx.fillStyle=options.weather==='Regen'||options.weather==='Gewitter'?'#addbf1':'#d3f0e7';ctx.fillRect(Math.round(x),Math.round(y),options.weather==='Regen'?1:2,options.weather==='Regen'?8:2)}ctx.restore()
  }
  if(fx&&sparks.length&&t<duration){
   if(t<impact&&kind!=='heal'&&kind!=='breakout'){
    const u=Math.max(0,Math.min(1,(t-90)/(impact-90))),x=src.x+(dst.x-src.x)*u,y=src.y+(dst.y-src.y)*u-Math.sin(u*Math.PI)*18;
    ctx.save();ctx.globalAlpha=Math.min(1,t/80);
    if(kind==='lightning'){if(t>150){ctx.shadowBlur=15;ctx.shadowColor=cl[1];line({x:dst.x-5,y:0},dst,cl[2],8);line({x:dst.x-5,y:0},dst,cl[0],3)}}
    else if(kind==='slash'){if(t>175){ctx.translate(dst.x,dst.y);ctx.rotate(-.5);ctx.shadowBlur=8;ctx.shadowColor=cl[1];for(let j=0;j<3;j++){ctx.strokeStyle=cl[j];ctx.lineWidth=5-j;ctx.beginPath();ctx.moveTo(-26+j*10,-22);ctx.quadraticCurveTo(2+j*9,0,19+j*8,22);ctx.stroke()}}}
    else {ctx.shadowBlur=18;ctx.shadowColor=cl[1];for(let i=0;i<8;i++){const k=Math.max(0,u-i*.035),tx=src.x+(dst.x-src.x)*k,ty=src.y+(dst.y-src.y)*k-Math.sin(k*Math.PI)*18;ctx.fillStyle=cl[(i+1)%cl.length];let z=12-i*.9;ctx.fillRect(tx-z/2,ty-z/2,z,z)}
     if(kind==='ice'||kind==='rock'||kind==='leaf'||kind==='capture'){ctx.translate(x,y);ctx.rotate(u*2);poly(ctx,[[0,-13],[9,-4],[4,12],[-8,6],[-8,-5]],kind==='capture'?'#f8d572':cl[2]);poly(ctx,[[0,-13],[9,-4],[0,0],[-8,-5]],kind==='capture'?'#fff5b4':cl[0])}
     else{ctx.fillStyle=cl[0];ctx.fillRect(x-5,y-5,10,10);ctx.fillStyle=cl[1];ctx.fillRect(x-8,y-8,5,5)}}
    ctx.restore();
   }
   if(t>=impact){if(!impacted){impacted=true;tone(kind)}const s=(t-impact)/1000;ctx.save();for(const a of sparks){const life=1-s/a.life;if(life<=0)continue;ctx.globalAlpha=life;ctx.fillStyle=a.color;const x=dst.x+a.vx*s,y=dst.y+a.vy*s+45*s*s,z=Math.max(1,a.size*life);ctx.fillRect(x,y,z,z)}ctx.globalAlpha=Math.max(0,1-s*2.1);ctx.strokeStyle=kind==='heal'?'#a2ed80':cl[1];ctx.lineWidth=2;ctx.shadowBlur=12;ctx.shadowColor=ctx.strokeStyle;ctx.beginPath();ctx.ellipse(dst.x,dst.y,5+s*125,4+s*75,0,0,Math.PI*2);ctx.stroke();ctx.restore()}
  }
  if(t<duration||(!reduce&&(options.weather||options.area==='snow'||options.night)))requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
const api={mount,toggle,effectKind,colors,get sound(){return sound}};root.MWBattleFX=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
