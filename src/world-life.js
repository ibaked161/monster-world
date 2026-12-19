/* Transient world life: no new save fields and no changes to encounter generation. */
(function(root){
'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),mod=(v,n)=>((v%n)+n)%n;
function hash(x,y,s=0){let a=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,1274126177);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296;}
function wind(t,x=0,y=0){return Math.sin(t*.0013+x*.035+y*.021)*.7+Math.sin(t*.0028+x*.07)*.3;}
function wildMotion(mon,t,night=false,pinned=false,near=false){
 const seed=hash(mon.x,mon.y,317),p=mod(t+seed*9700,10500),angle=seed*6.283+p*.0014;
 if(pinned||mon.boss||mon.bounty)return {dx:0,dy:0,bob:pinned?0:Math.abs(Math.sin(t*.003))*1,face:1,mode:'watch'};
 const rest=night?3600:2200;
 if(p<rest&&!near)return {dx:0,dy:0,bob:Math.sin(t*.002)*.45,face:seed>.5?1:-1,mode:night?'sleep':'rest'};
 if(p<rest+2100&&!near)return {dx:Math.sin((p-rest)/2100*Math.PI)*3,dy:0,bob:Math.sin(p*.009)*.6,face:seed>.5?1:-1,mode:'feed'};
 const local=clamp((p-rest-2100)/1800,0,1)*clamp((10500-p)/1500,0,1),travel=Math.sin(Math.PI*clamp((p-rest-2100)/(10500-rest-2100),0,1));
 return {dx:Math.sin(angle)*4*local,dy:Math.cos(angle)*2*local,bob:Math.abs(Math.sin(p*.012))*1.65*local,face:Math.cos(angle)>.0?-1:1,mode:'roam',travel,returning:p>(10500+rest+2100)/2};
}
function npcMotion(n,t,night=false,held=false){
 if(held||(n.role!=='villager'&&n.id!=='tom'))return {dx:0,dy:0,dir:n.dir||'down',bob:0};
 const seed=hash(n.x,n.y,339),p=mod(t+seed*13000,16000),duration=night?3000:6000;
 if(p>=duration)return {dx:0,dy:0,dir:n.dir||'down',bob:0};
 const f=p/duration,a=Math.sin(f*Math.PI),dir=seed>.5?1:-1;
 return {dx:dir*a*(night?3:6),dy:Math.sin(f*2*Math.PI)*1.5,dir:(f<.5?dir:-dir)>0?'right':'left',bob:Math.abs(Math.sin(p*.018))*.9};
}
function pixel(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
function ground(c,wx,wy,x,y,t,terrain,zone,colors){
 const h=hash(wx,wy,310),s=wind(t,wx*16,wy*16),px=x+2+Math.floor(hash(wx,wy,311)*10),py=y+4+Math.floor(hash(wx,wy,312)*9);
 if(terrain==='water'){
  const p=mod(t*.0011+h*3,3);if(h>.28){const a=Math.round(p*5);pixel(c,x+2+a,y+5+Math.floor(h*5),4+Math.floor(h*3),1,'#a5e0dc66');if(p<1.4)pixel(c,x+3+a,y+6+Math.floor(h*5),2,1,'#e1f8e98a');}
  if(h>.92){c.strokeStyle='#c9f3ee77';c.lineWidth=.6;c.beginPath();c.ellipse(x+8,y+8,2+p*2,.7+p*.7,0,0,Math.PI*2);c.stroke();}
  return;
 }
 if(terrain==='lava'){if(h>.6){const p=mod(t*.003+h*4,4);pixel(c,px,py-p,1,1,'#ffd57c');if(p<2)pixel(c,px-2,py+2-p,1,1,'#ffb251');}return;}
 if(terrain!=='grass')return;
 if(zone==='Schneefeld'||zone==='snow'){if(h>.73){pixel(c,px-1,py,4,1,'#b7cbd85c');pixel(c,px,py-1,2,1,'#ffffffaa');}return;}
 if(zone==='Wüste'){if(h>.70){pixel(c,px,py,3,1,'#a98a4b70');pixel(c,px+2,py-1,1,1,'#f9df9f');}return;}
 if(zone==='Höhle'||zone==='Vulkanland'||zone==='ash')return;
 if(h>.60){
  const shift=Math.round(s*1.6);pixel(c,px-3,py+1,7,1,colors[4]+'55');pixel(c,px-2,py-1,1,3,colors[4]);pixel(c,px,py-3,1,5,colors[4]);pixel(c,px+2,py-2,1,4,colors[4]);pixel(c,px+shift,py-4,1,2,colors[3]);pixel(c,px+2+shift,py-3,1,2,colors[3]);
  if((zone==='Blütenwiese'||h>.88)&&h>.80){
   const flower=h>.96?'#fff5b8':h>.91?'#f6c371':'#e6a3c6';
   pixel(c,px+shift,py-5,2,2,flower);pixel(c,px+shift,py-5,1,1,'#fff0c4');
   if(zone==='Blütenwiese'||h>.95){pixel(c,px-4,py-1,1,3,colors[4]);pixel(c,px-4+shift,py-3,2,2,flower);}
  }
 }
}
function smoke(c,x,y,t,seed,night){
 for(let i=0;i<5;i++){const p=mod(t*.00065+i*.2+seed,1),dx=wind(t-p*1200,x,y)*p*10;
  c.globalAlpha=(1-p)*(.16+(!night?.12:0));const size=2+Math.floor(p*4);pixel(c,x+dx-size/2,y-p*23,size,size,'#c7d4d7');pixel(c,x+dx-size/2-1,y-p*23+1,size+2,Math.max(1,size-2),'#c7d4d7');
 }c.globalAlpha=1;
}
/* Original hand-pixelled bird sprites: body, feathered wings, tail and three flap poses.
   Each row is a transparent/coloured pixel mask, shared by the species palettes. */
const BIRD_PALETTES=[
 {o:'#30252b',d:'#684033',m:'#a96a36',l:'#e2a353',h:'#ffe0a2',b:'#f5c46b',e:'#0e2028'}, // golden woodland hawk
 {o:'#233344',d:'#416477',m:'#6e9fb3',l:'#c7e4eb',h:'#f4f9ee',b:'#e9ae55',e:'#152630'}, // silver-wing river bird
 {o:'#203246',d:'#225d78',m:'#249ca3',l:'#67d5c1',h:'#ffc681',b:'#ec9a52',e:'#122231'} // jewel-wing kingfisher
];
// The masks are offset from the same wing root. Portraits use a three-quarter overhead angle.
const BIRD_WINGS=[
 [ // raised: long tapered silhouette, primaries separated at the outer edge
  [-7,-9,'oo'],[-7,-8,'odoo'],[-6,-7,'oddoo'],[-6,-6,'odmdoo'],
  [-5,-5,'odmmdoo'],[-4,-4,'odmlmdo'],[-4,-3,'odmlldo'],[-3,-2,'odmmdo'],[-2,-1,'oddo']
 ],
 [ // extended: broad feather fan
  [-9,-7,'oo'],[-8,-6,'odoo'],[-8,-5,'odmdoo'],[-7,-4,'odmldoo'],
  [-6,-3,'odmllmdoo'],[-5,-2,'odmllmmdo'],[-4,-1,'odmmddoo']
 ],
 [ // lowered: shorter, folded silhouette
  [-8,-5,'oo'],[-7,-4,'odoo'],[-7,-3,'odmdoo'],[-6,-2,'odmllmdoo'],[-5,-1,'odmmddoo']
 ]
];
const BIRD_BODY=[
 [-9,-4,'oo'],[-8,-3,'odoo'],[-9,-2,'odmmoooo'],
 [-10,-1,'odmdommmdoooo'],[-11,0,'odddomllmmlmhoob'],
 [-10,1,'odmdommlmlhheeob'],[-9,2,'odmdoommlhhmooo'],
 [-8,3,'odoooodmmdoo'],[-7,4,'oo   ooooo']
];
function birdPixels(c,rows,pal,x,y,flipX,flipY){
 for(const [ox,oy,mask] of rows){
  for(let i=0;i<mask.length;){
   const code=mask[i],start=i;while(i<mask.length&&mask[i]===code)i++;
   if(!pal[code])continue;
   const left=flipX?x-ox-i+1:x+ox+start;
   pixel(c,left,y+(flipY?-oy:oy),i-start,1,pal[code]);
  }
 }
}
function drawBird(c,x,y,phase,direction,species){
 const pal=BIRD_PALETTES[species],pose=phase>.42?0:phase<-.42?2:1,flip=direction<0;
 x=Math.round(x);y=Math.round(y);
 // Far wing, near wing, body: the head and eye always stay above the feather roots.
 birdPixels(c,BIRD_WINGS[pose],pal,x,y-1,flip,false);
 birdPixels(c,BIRD_WINGS[pose],pal,x,y+1,flip,true);
 birdPixels(c,BIRD_BODY,pal,x,y,flip,false);
}
/* A flock is born at the edge of the current view, but then travels through
   the world at a fixed speed. Camera motion never changes its actual path. */
const BIRD_SPEED=88,BIRD_INTERVAL=24000,BIRD_FLIGHT=13000;
let flock=null,lastFlockTime=-Infinity,nextFlockAt=0,flockNumber=0;
function birdPositions(f,t,cameraX,cameraY){
 const elapsed=t-f.started,px=f.x+f.direction*BIRD_SPEED*elapsed/1000;
 const py=f.y+Math.sin(elapsed*.0012)*6;
 return [2,1,0].map(i=>({x:px-f.direction*i*25-cameraX,y:py+(i%2?7:-i*4)+Math.sin(elapsed*.004+i)*2-cameraY,phase:Math.sin(elapsed*.012+i*.83)}));
}
function birds(c,zone,t,w,h,cameraX,cameraY,eligible){
 // A clock restart (e.g. developer preview) must not leave an old flock alive.
 if(t<lastFlockTime){flock=null;nextFlockAt=t;flockNumber=0;}
 lastFlockTime=t;
 if(flock&&t-flock.started>=BIRD_FLIGHT)flock=null;
 if(!flock&&eligible&&t>=nextFlockAt){
  const n=flockNumber++,direction=n%2===0?1:-1;
  flock={started:t,direction,x:cameraX+(direction>0?-65:w+65),y:cameraY+h*(.28+hash(n,21,811)*.23),type:zone==='Silberfluss'?1:Math.floor(hash(n,24,810)*BIRD_PALETTES.length)};
  nextFlockAt=t+BIRD_INTERVAL;
 }
 if(!flock||!eligible)return;
 for(const p of birdPositions(flock,t,cameraX,cameraY)){
  if(p.x<-15||p.x>w+15||p.y<-15||p.y>h+15)continue;
  drawBird(c,p.x,p.y,p.phase,flock.direction,flock.type);
 }
}
function air(c,zone,t,w,h,night,cameraX=0,cameraY=0){
 const snow=zone==='snow'||zone==='Schneefeld',desert=zone==='Wüste',lava=zone==='ash'||zone==='Vulkanland',swamp=zone==='Sumpf',cave=zone==='Höhle';
 if(cave)return;
 const count=Math.min(24,Math.max(8,Math.floor(w*h/3700)));
 for(let i=0;i<count;i++){
  const a=hash(i,8,425),b=hash(i,19,426),p=t*.001+a*40;
  const x=mod(a*w+t*(desert?.036:snow?.014:.008)+Math.sin(p*1.4)*12,w+20)-10,y=mod(b*h+t*(lava?-.021:snow?.022:desert?.005:.012)+Math.sin(p)*5,h+20)-10;
  if(swamp){const fade=.13+Math.sin(p)*.04;c.globalAlpha=fade;pixel(c,x,y,18,2,'#b4d2a7');pixel(c,x+4,y-2,15,2,'#b4d2a7');c.globalAlpha=1;continue;}
  if(night&&!snow&&!desert&&!lava){const f=Math.sin(p*2.7);if(f>.15){c.globalAlpha=.3+f*.4;pixel(c,x-1,y-1,3,3,'#e5f591');pixel(c,x,y,1,1,'#fffddb');c.globalAlpha=1;}continue;}
  if(snow){pixel(c,x,y,1+(a>.6),1,'#ffffffbb');continue;}
  if(lava){if(Math.sin(p*2)>.1)pixel(c,x,y,1,2,'#ffc075');continue;}
  if(desert){pixel(c,x,y,3+(a>.5?3:0),1,'#f7dda273');continue;}
  if(a>.44){pixel(c,x,y,2,1,a>.8?'#efcd7a':'#b0d27c');pixel(c,x+1,y+1,1,1,'#6d9d54');}
 }
 // Sparse flocks travel independently of catchable Weedmons and the camera.
 birds(c,zone,t,w,h,cameraX,cameraY,!night&&!lava&&!desert&&!swamp&&!snow);
}
function footprint(c,x,y,dir,zone,age){if(age<0||age>7500)return;const snow=zone==='Schneefeld'||zone==='snow';if(!snow&&zone!=='Wüste')return;
 c.globalAlpha=(1-age/7500)*.62;const col=snow?'#819aab':'#b38d4f';const side=dir==='left'||dir==='right';
 pixel(c,x+(side?-2:-3),y+(side?-3:-1),2,side?2:3,col);pixel(c,x+(side?1:2),y+(side?1:-3),2,side?2:3,col);c.globalAlpha=1;
}
const api={hash,wind,drawBird,birdPositions,wildMotion,npcMotion,ground,smoke,air,footprint};root.MWLife=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
