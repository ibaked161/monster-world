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
function mount(arena,options={}){
 if(!arena?.querySelector)return;
 const back=arena.querySelector('.battle-landscape'),c=arena.querySelector('.battle-effects');if(!back||!c)return;
 const b=back.getContext('2d');if(!b)return;back.width=360;back.height=250;b.drawImage(landscape(options.area,options.night),0,0);
 const ctx=c.getContext('2d');if(!ctx)return;let W=0,H=0,dpr=1;
 const resize=()=>{const r=arena.getBoundingClientRect();const d=Math.min(root.devicePixelRatio||1,2);if(r.width===W&&r.height===H&&d===dpr)return;W=r.width;H=r.height;dpr=d;c.width=Math.round(W*d);c.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0)};
 resize();if(!W||!H)return;
 const reduce=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches,fx=options.fx,cl=colors[fx?.type]||colors.Neutral;
 const p=side=>{const el=arena.querySelector('.arena-'+side+' .sprite-wrap'),r=el?.getBoundingClientRect(),ar=arena.getBoundingClientRect();return r?{x:r.left-ar.left+r.width*.5,y:r.top-ar.top+r.height*.46}:{x:W*(side==='player'?.26:.74),y:H*(side==='player'?.67:.29)}};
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
 function frame(now){
  if(!arena.isConnected||arena.closest('[hidden]'))return;
  const t=now-start,playing=active&&t<duration;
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
  if(playing){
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
       glow(0,0,52,bright,.8);oval(0,0,43-23*charge,43-23*charge,mid,1.5);
       for(let j=0;j<8;j++){
        const a=j*TAU/8+t*.009,r=50-charge*38;
        star(Math.cos(a)*r,Math.sin(a)*r,4,light);
       }
      });
      if(t>=135)cast(u,t);
     }
    }else at(dst.x,dst.y,0,scale*strength,()=>burst(f));
   }
   ctx.restore();
  }
  if(playing||ambient)requestAnimationFrame(frame);
 }
 if(active||ambient)requestAnimationFrame(frame);
}
const api={mount,toggle,effectKind,colors,get sound(){return sound}};root.MWBattleFX=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
