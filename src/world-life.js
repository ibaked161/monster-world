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
 if(zone==='Wüste'){if(h>.87&&root.MWWorldArt?.draw(c,'grass-dry',px,py+1,7))return;if(h>.70){pixel(c,px,py,3,1,'#a98a4b70');pixel(c,px+2,py-1,1,1,'#f9df9f');}return;}
 if(zone==='Höhle'||zone==='Vulkanland'||zone==='ash')return;
 if(h>.60){
  if(root.MWWorldArt?.draw(c,h>.985?'mushrooms':h>.965?'mushroom-tan':h>.91?'fern':h>.85?'clover':'grass-tuft',px+(t?s*.45:0),py+1,7))return;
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
  c.globalAlpha=(1-p)*(.16+(!night?.12:0));const size=2+Math.floor(p*4);if(!root.MWTerrainDetail?.prop(c,'smoke',x+dx-size,y-p*23,size*2,size*2)){pixel(c,x+dx-size/2,y-p*23,size,size,'#c7d4d7');pixel(c,x+dx-size/2-1,y-p*23+1,size+2,Math.max(1,size-2),'#c7d4d7');}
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
function drawBird(c,x,y,phase,direction,species,artType){
 const pal=BIRD_PALETTES[species],pose=phase>.42?0:phase<-.42?2:1,flip=direction<0;
 x=Math.round(x);y=Math.round(y);
 if(root.MWWorldArt?.animal(c,artType||['hawk','riverbird','kingfisher'][species],x,y,direction,true,phase)||root.MWWorldArt?.animal(c,'bird',x,y,direction,true,phase))return;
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
  flock.artType=flock.type===0&&hash(n,21,812)<.35?'bird':null;
  nextFlockAt=t+BIRD_INTERVAL;
 }
 if(!flock||!eligible)return;
 for(const p of birdPositions(flock,t,cameraX,cameraY)){
  if(p.x<-15||p.x>w+15||p.y<-15||p.y>h+15)continue;
  drawBird(c,p.x,p.y,p.phase,flock.direction,flock.type,flock.artType);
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
  if(night&&!snow&&!desert&&!lava){const f=Math.sin(p*2.7);if(f>.15){c.globalAlpha=.3+f*.4;if(!root.MWTerrainDetail?.prop(c,'firefly',x-3,y-3,6,6)){pixel(c,x-1,y-1,3,3,'#e5f591');pixel(c,x,y,1,1,'#fffddb');}c.globalAlpha=1;}continue;}
  if(snow){pixel(c,x,y,1+(a>.6),1,'#ffffffbb');continue;}
  if(lava){if(Math.sin(p*2)>.1&&!root.MWTerrainDetail?.prop(c,'ember',x-1.5,y-1.5,4,4))pixel(c,x,y,1,2,'#ffc075');continue;}
  if(desert){pixel(c,x,y,3+(a>.5?3:0),1,'#f7dda273');continue;}
  if(a>.44){pixel(c,x,y,2,1,a>.8?'#efcd7a':'#b0d27c');pixel(c,x+1,y+1,1,1,'#6d9d54');}
 }
 // Sparse flocks travel independently of catchable Weedmons and the camera.
 birds(c,zone,t,w,h,cameraX,cameraY,!night&&!lava&&!desert&&!swamp&&!snow);
}
function footprint(c,x,y,dir,zone,age){if(age<0||age>7500)return;const snow=zone==='Schneefeld'||zone==='snow';if(!snow&&zone!=='Wüste')return;
 c.globalAlpha=(1-age/7500)*.62;const col=snow?'#819aab':'#b38d4f';const side=dir==='left'||dir==='right';
 if(root.MWTerrainDetail?.prop(c,snow?'foot-snow':'foot-sand',x-3.5,y-3.5,7,7,{angle:dir==='right'?Math.PI/2:dir==='left'?-Math.PI/2:dir==='down'?Math.PI:0})){c.globalAlpha=1;return;}
 pixel(c,x+(side?-2:-3),y+(side?-3:-1),2,side?2:3,col);pixel(c,x+(side?1:2),y+(side?1:-3),2,side?2:3,col);c.globalAlpha=1;
}

/* Small ambient animals. They live at world coordinates, never participate in
   encounters, and don't add any fields to saved games. */
const FAUNA={
 rabbit:{pal:{o:'#4a3b3b',d:'#8e7770',m:'#cbb7a7',l:'#f5e3cd',h:'#e5a5a5',e:'#292c35'},rows:[
  [0,-12,'oo  oo'],[0,-11,'oho oho'],[1,-10,'oho oho'],[1,-9,'omoomo'],
  [-4,-8,'oooommmoo'],[-5,-7,'olmmlllloo'],[-6,-6,'olmmllllmeo'],[-7,-5,'oommlllllmmo'],
  [-7,-4,'odmmllllmmmo'],[-6,-3,'odmmmllmmmoo'],[-5,-2,'odddmmmmdoo'],[-4,-1,'oooo oooo']]},
 fox:{pal:{o:'#413039',d:'#8e4832',m:'#c9733e',l:'#efaa5e',h:'#fff1d2',e:'#272d35'},rows:[
  [2,-11,'oo  oo'],[1,-10,'odo odo'],[2,-9,'ommommo'],[0,-8,'oommmmmoo'],
  [-7,-7,'oo  odmmmmmlmoo'],[-9,-6,'oholommmmllllmeo'],[-11,-5,'ohhllmmmmllllhhmo'],
  [-11,-4,'ohhlldmmmmmmhhho'],[-10,-3,'oodddmmdddmmmoo'],[-7,-2,'ooooooddddmoo'],[-3,-1,'odo   odo']]},
 squirrel:{pal:{o:'#493039',d:'#8d5337',m:'#be7946',l:'#efaf6c',h:'#f7d8ac',e:'#292a31'},rows:[
  [-7,-13,'oooo'],[-8,-12,'omlloo'],[-9,-11,'odmllmo'],[-9,-10,'odmmllmo  oo'],
  [-9,-9,'odmmmllo oho'],[-8,-8,'odmmmdmooomo'],[-7,-7,'ooddmmmmmmlloo'],[-5,-6,'odmmmmmlllleo'],
  [-5,-5,'odmmmllllhhmo'],[-4,-4,'odmmmllhhmoo'],[-4,-3,'odmmllhhooo'],[-3,-2,'odmmddoo'],[-3,-1,'ooo ooo']]},
 frog:{pal:{o:'#284135',d:'#476c39',m:'#75a94a',l:'#a6ce65',h:'#e4e6a3',e:'#182b26'},rows:[
  [-3,-7,'ooo  ooo'],[-4,-6,'olmoooleo'],[-5,-5,'odmllllmmoo'],[-6,-4,'odmllllllmmoo'],
  [-7,-3,'odmmlhhhhhmmdo'],[-7,-2,'odmmhhhhhmddoo'],[-8,-1,'oooooddddoooo']]},
 lizard:{pal:{o:'#4b4934',d:'#827442',m:'#b1aa63',l:'#d8cf80',h:'#eee5ac',e:'#333529'},rows:[
  [1,-7,'oo'],[0,-6,'ommoo'],[-4,-5,'oommllmeo'],[-7,-4,'odmmlllhmoo'],
  [-11,-3,'odmmmllllmmo'],[-10,-2,'ooddmmmddoo'],[-4,-1,'odo  odo']]},
 bat:{pal:{o:'#282638',d:'#4a4057',m:'#74647d',l:'#9f8ca6',h:'#d5b9c9',e:'#ffdc9a'},rows:[
  [-3,-8,'oo oo'],[-3,-7,'ohomo'],[-3,-6,'omlmo'],[-4,-5,'omllmeo'],[-3,-4,'ommmmo'],[-2,-3,'oddo'],[-1,-2,'oo']]},
 snowhare:{pal:{o:'#4e6570',d:'#829daa',m:'#ccdce2',l:'#f4f6ed',h:'#e7b5bd',e:'#28343c'},rows:null}
};
FAUNA.snowhare.rows=FAUNA.rabbit.rows;
const BAT_WINGS=[
 [[-10,-9,'oo'],[-10,-8,'odoo'],[-9,-7,'odmdoo'],[-8,-6,'odmldoo'],[-7,-5,'odmmdoo'],[-6,-4,'oodoo']],
 [[-12,-6,'oo'],[-11,-5,'odoo'],[-10,-4,'odmdoo'],[-9,-3,'odmldoo'],[-7,-2,'odmdoo']],
 [[-10,-3,'oo'],[-10,-2,'odoo'],[-8,-1,'odmdoo'],[-6,0,'oddoo']]
];
function drawWildlife(c,a,x,y){
 const def=FAUNA[a.kind];if(!def)return;
 const pal=def.pal,flip=a.face<0,phase=a.moving?Math.sin(a.phase):0,bat=a.kind==='bat';
 const hop=bat?6+Math.sin(a.phase)*1.6:a.moving?((a.kind==='rabbit'||a.kind==='snowhare'||a.kind==='frog')?Math.max(0,phase)*3:Math.abs(phase)):0;
 x=Math.round(x);y=Math.round(y);const shade=bat?'#20312d28':'#20312d40';pixel(c,x-4,y-2,8,1,shade);pixel(c,x-6,y-1,12,1,shade);pixel(c,x-4,y,8,1,shade);
 const by=Math.round(y-hop);
 if(root.MWWorldArt?.animal(c,a.kind,x,by,a.face,a.moving,phase))return;
 if(bat){
  const wing=BAT_WINGS[phase>.4?0:phase<-.4?2:1];birdPixels(c,wing,pal,x,by,false,false);birdPixels(c,wing,pal,x,by,true,false);
  birdPixels(c,def.rows,pal,x,by,flip,false);return;
 }
 birdPixels(c,def.rows,pal,x,by,flip,false);
 // Two alternate footfall frames, drawn below the body.
 if(a.moving&&a.kind!=='frog'){
  const f=phase>0?1:-1;pixel(c,x-3+f,by-1,2,1,pal.d);pixel(c,x+2-f,by-1,2,1,pal.o);
 }
}
const FAUNA_STEP=8,faunaCache=new Map();
function animalTile(W,x,y){
 if(W.isCave(x,y))return false;
 const c=W.cell(x,y);
 return !c.blocked&&(!c.object||c.object==='flower')&&(c.t===W.T.GRASS||c.t===W.T.SAND);
}
function wetAt(W,x,y){return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>W.cell(x+dx,y+dy).t===W.T.WATER);}
function animalKind(W,x,y,z,seed,night){
 if(z==='Höhle')return null;
 const snow=z==='snow'||z==='Schneefeld',dry=z==='Wüste'||z==='Vulkanland'||z==='ash';
 if(dry)return night?null:'lizard';
 if(snow)return night?(seed>.55?'snowhare':null):'snowhare';
 if(wetAt(W,x,y)||z==='Sumpf')return seed<.74?'frog':night?'bat':'rabbit';
 if(night)return seed<.51?'bat':seed<.86?'fox':null;
 const trees=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>['tree','pine','swamptree'].includes(W.cell(x+dx,y+dy).object));
 return seed<.20?'fox':trees||z==='Wald'||z==='Tannenwald'?seed<.67?'squirrel':'rabbit':seed<.83?'rabbit':'squirrel';
}
function animalAnchor(W,bx,by,night,zoneAt){
 const seed=hash(bx,by,1410);if(seed<(night?.46:.28))return null;
 const salt=night?1500:1420;
 for(let i=0;i<16;i++){
  const x=bx*FAUNA_STEP+1+Math.floor(hash(bx,by,salt+i*2)*6),y=by*FAUNA_STEP+1+Math.floor(hash(bx,by,salt+i*2+1)*6);
  if(!animalTile(W,x,y))continue;const z=zoneAt(x,y),kind=animalKind(W,x,y,z,hash(bx,by,1490),night);
  if(!kind)continue;
  const px=(x+.5)*W.TILE,py=(y+.73)*W.TILE;
  return {kind,bx,by,originX:x,originY:y,x:px,y:py,tx:px,ty:py,face:seed>.5?1:-1,seed,phase:0,last:null,wait:0,moving:false,seen:0,turn:0};
 }
 return null;
}
function animalGoal(W,a,hx,hy,flee,t){
 const x=Math.floor(a.x/W.TILE),y=Math.floor(a.y/W.TILE);
 const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy],i)=>({x:x+dx,y:y+dy,i})).filter(p=>Math.abs(p.x-a.originX)+Math.abs(p.y-a.originY)<=3&&animalTile(W,p.x,p.y));
 if(!opts.length){a.wait=t+1800;return;}
 const dist=p=>Math.hypot((p.x+.5)*W.TILE-hx,(p.y+.73)*W.TILE-hy);
 opts.sort((p,q)=>flee?dist(q)-dist(p):hash(a.bx,a.by,1610+a.turn*7+p.i)-hash(a.bx,a.by,1610+a.turn*7+q.i));
 const q=opts[0];a.turn++;a.tx=(q.x+.5)*W.TILE;a.ty=(q.y+.73)*W.TILE;
 if(flee&&dist(q)<=Math.hypot(a.x-hx,a.y-hy)){a.tx=a.x;a.ty=a.y;a.wait=t+400;}
}
function moveAnimal(W,a,t,hx,hy,reduced){
 if(a.last===null){a.last=t;a.wait=t+700+a.seed*2000;}
 const dt=clamp((t-a.last)/1000,0,.1);a.last=t;a.seen=t;
 if(reduced){a.moving=false;a.phase=0;return;}
 const near=Math.hypot(a.x-hx,a.y-hy)<28,arrived=Math.hypot(a.tx-a.x,a.ty-a.y)<.2;
 if(arrived&&(near||t>=a.wait))animalGoal(W,a,hx,hy,near,t);
 const dx=a.tx-a.x,dy=a.ty-a.y,d=Math.hypot(dx,dy),speed=near?(a.kind==='frog'?33:55):a.kind==='bat'?25:a.kind==='fox'?19:12;
 a.moving=d>.2||a.kind==='bat';
 if(d>.2){const step=Math.min(d,speed*dt);a.x+=dx/d*step;a.y+=dy/d*step;if(Math.abs(dx)>.2)a.face=dx>0?1:-1;if(step===d)a.wait=t+(near?0:900+hash(a.bx,a.by,1700+a.turn)*2800);}
 a.phase+=dt*(near?22:14);
}
function wildlifeIn(W,x0,y0,x1,y1,t,night,hx,hy,zoneAt,reduced=false){
 if(x1-x0>100||y1-y0>100)return [];
 const out=[];
 for(let by=Math.floor((y0-3)/FAUNA_STEP);by<=Math.floor((y1+3)/FAUNA_STEP);by++)for(let bx=Math.floor((x0-3)/FAUNA_STEP);bx<=Math.floor((x1+3)/FAUNA_STEP);bx++){
  const key=bx+','+by+':'+(night?1:0);let a=faunaCache.get(key);
  if(a===undefined){a=animalAnchor(W,bx,by,night,zoneAt);faunaCache.set(key,a);}
  if(!a)continue;moveAnimal(W,a,t,hx,hy,reduced);
  if(a.x/W.TILE>=x0-1&&a.x/W.TILE<=x1+1&&a.y/W.TILE>=y0-1&&a.y/W.TILE<=y1+1)out.push(a);
 }
 if(faunaCache.size>420){for(const [k,a] of faunaCache){if(!a||t-a.seen>20000)faunaCache.delete(k);if(faunaCache.size<=300)break;}while(faunaCache.size>420)faunaCache.delete(faunaCache.keys().next().value);}
 return out;
}

const api={hash,wind,drawBird,drawWildlife,wildlifeIn,birdPositions,wildMotion,npcMotion,ground,smoke,air,footprint};root.MWLife=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
