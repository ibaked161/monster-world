/* One seamless atlas covers every overworld terrain material, all biome
   ground variants and interior wooden/stone floors. Keep game tiles and
   collision data unchanged; texture samples use absolute world coordinates. */
(function(root){
'use strict';
const CELL=256,SAMPLE=32,COLS=5,PERIOD=CELL/SAMPLE,URL='assets/terrain/terrain-v1.webp';
const IDS=Object.freeze(['grass','path','forest','fir','meadow','swamp','snow','desert','ash','volcanic','mountain','cave','rock','water','cavewater','lava','bridge','stonefloor','oak','honey','walnut','sand','snowrock','caverock','volcanicrock']);
const lookup=Object.freeze(Object.fromEntries(IDS.map((id,i)=>[id,i])));
const grass=Object.freeze({'':'grass',Wiese:'grass',Wald:'forest',Tannenwald:'fir',Blütenwiese:'meadow',Sumpf:'swamp',snow:'snow',Schneefeld:'snow',Wüste:'desert',ash:'ash',Vulkanland:'volcanic',Bergland:'mountain',Höhle:'cave',See:'grass'});
let img=null,photos=null;
function photoSet(){
 if(!root.MWWorldArt?.photoMode?.()||typeof root.Image!=='function')return null;
 if(!photos){
  photos={};
  for(const name of ['land','water']){
   const a=photos[name]=new root.Image();
   a.onload=()=>{if(photoSet())root.Game?.refreshTerrain?.()};
   a.src='assets/terrain/photo-'+name+'-v1.webp';
   root.MWRetryImg?.(a);
  }
 }
 const {land,water}=photos;
 return land?.complete&&land.naturalWidth===1280&&land.naturalHeight===1280&&
  water?.complete&&water.naturalWidth===1152&&water.naturalHeight===1152?photos:null;
}
function worldReady(){return !!photoSet()||ready();}
function enabled(){return root.MWHouseArt?.mode?.()!=='classic';}
function atlas(){if(!img&&typeof root.Image==='function'){img=new root.Image();img.src=URL;root.MWRetryImg?.(img);}return img;}
function ready(){if(!enabled())return false;const a=atlas();return !!(a&&a.complete&&a.naturalWidth===CELL*COLS);}
function material(t,zone,T=root.MW.T){
 switch(t){
  case T.GRASS:return Object.hasOwn(grass,zone)?grass[zone]:'grass';
  case T.PATH:return zone==='Höhle'?'cave':'path';
  case T.WATER:return zone==='Höhle'?'cavewater':'water';
  case T.SAND:return zone==='Wüste'?'desert':'sand';
  case T.BRIDGE:return 'bridge';
  case T.ROCK:return zone==='Höhle'?'caverock':zone==='snow'||zone==='Schneefeld'?'snowrock':zone==='Vulkanland'?'volcanicrock':'rock';
  case T.LAVA:return 'lava';
  default:return null;
 }
}
function roomMaterial(palette){return palette==='stone'?'stonefloor':palette==='walnut'?'walnut':palette==='honey'?'honey':'oak';}
function mod(n,m){return ((n%m)+m)%m;}
function sample(id,wx,wy){
 if(!Object.hasOwn(lookup,id)||!Number.isInteger(wx)||!Number.isInteger(wy))return null;const i=lookup[id];
 return {x:(i%COLS)*CELL+mod(wx,PERIOD)*SAMPLE,y:Math.floor(i/COLS)*CELL+mod(wy,PERIOD)*SAMPLE};
}
function drawNamed(ctx,id,wx,wy,x,y,tile){
 const s=sample(id,wx,wy);if(!s||!ready())return false;
 // True 32px source samples at 16 logical pixels = double-resolution ground
 // on the game's existing WORLD_DETAIL canvas, no interpolation across cells.
 ctx.drawImage(img,s.x,s.y,SAMPLE,SAMPLE,x,y,tile,tile);return true;
}
function outdoor(ctx,id,wx,wy,x,y,tile){
 const sheet=photoSet();
 if(!sheet)return drawNamed(ctx,id,wx,wy,x,y,tile);
 const s=sample(id,wx,wy);if(!s)return false;
 ctx.drawImage(sheet.land,s.x,s.y,SAMPLE,SAMPLE,x,y,tile,tile);return true;
}
function drawWorld(ctx,t,zone,wx,wy,x,y,tile){return outdoor(ctx,material(t,zone),wx,wy,x,y,tile);}
// Draw narrow, irregular joins between neighboring materials on the lower
// priority tile. At most four clipped atlas samples are drawn per boundary
// tile, on the cached terrain chunks (never every animation frame).
const EDGE_RANK={water:0,path:1,sand:2,desert:3,grass:4,meadow:5,forest:6,fir:7,swamp:8,mountain:9,ash:10,volcanic:11,snow:12};
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
// Photo terrain only. Blend matching world-space samples on cached chunks.
// The irregular edge position is shared by adjacent tiles, including chunk seams.
let brush,mask,field,pixels,failed=false;
function prepareBrush(land){
 if(failed)return false;
 if(brush)return true;
 if(!root.document?.createElement)return false;
 const canvas=root.document.createElement('canvas');canvas.width=canvas.height=SAMPLE;
 const c=canvas.getContext('2d');if(!c?.createImageData||!c.putImageData)return false;
 try{
  const side=CELL*COLS;
  canvas.width=canvas.height=side;
  c.drawImage(land,0,0);
  pixels=c.getImageData(0,0,side,side).data;
  canvas.width=canvas.height=SAMPLE;
 }catch{failed=true;return false;}
 brush=c;mask=c.createImageData(SAMPLE,SAMPLE);
 field=new Float32Array(128*128);
 for(let v=0;v<128;v++)for(let u=0;u<128;u++){
  const a=u*Math.PI/64,b=v*Math.PI/64;
  field[v*128+u]=2.15*Math.sin(3*a+2*b)+1.4*Math.cos(5*b-2*a)+
   .85*Math.sin(9*a-7*b)+.52*Math.cos(17*b+11*a)+.75*Math.sin(51*a+47*b);
 }
 return true;
}
function softEdges(c,id,wx,wy,x,y,tile,terrainAt,zoneAt,T,land){
 const ix=lookup[id],neighbors=[ix,ix,ix,ix,ix,ix,ix,ix,ix];
 let changed=false;
 for(let j=0;j<9;j++){
  if(j===4)continue;
  const nx=wx+j%3-1,ny=wy+Math.floor(j/3)-1,nt=terrainAt(nx,ny);
  if(nt!==T.GRASS&&nt!==T.SAND&&nt!==T.PATH)continue;
  const next=material(nt,zoneAt(nx,ny),T);
  if(next!==id){neighbors[j]=lookup[next];changed=true;}
 }
 if(!changed)return 0;
 if(!prepareBrush(land))return null;
 const data=mask.data;
 const sx=mod(wx,PERIOD)*SAMPLE,sy=mod(wy,PERIOD)*SAMPLE;
 const stride=CELL*COLS;
 const offsets=neighbors.map(k=>((Math.floor(k/COLS)*CELL+sy)*stride+k%COLS*CELL+sx)*4);
 for(let v=0;v<SAMPLE;v++)for(let u=0;u<SAMPLE;u++){
  const a=(sx+u)&127,b=(sy+v)&127;
  const dx=u-15.5+field[b*128+a],dy=v-15.5+field[((a+37)&127)*128+((b+13)&127)];
  const col=dx<0?-1:1,row=dy<0?-3:3;
  const p=Math.max(0,(Math.abs(dx)-2)/28),q=Math.max(0,(Math.abs(dy)-2)/28);
  const h=p*p*(3-2*p),k=q*q*(3-2*q),i=(v*SAMPLE+u)*4;
  const A=offsets[4],B=offsets[4+col],C=offsets[4+row],D=offsets[4+row+col];
  for(let m=0;m<3;m++){
   const j=(v*stride+u)*4+m;
   data[i+m]=(pixels[A+j]*(1-h)+pixels[B+j]*h)*(1-k)+(pixels[C+j]*(1-h)+pixels[D+j]*h)*k;
  }
  data[i+3]=255;
 }
 brush.putImageData(mask,0,0);c.drawImage(brush.canvas,x,y,tile,tile);
 return 1;
}
function drawTransitions(c,t,z,wx,wy,x,y,tile,terrainAt,zoneAt,W=root.MW){
 const id=material(t,z,W.T),rank=EDGE_RANK[id];
 if(rank===undefined||!worldReady()||typeof c.clip!=='function')return 0;
 const photo=photoSet();
 if(photo&&(t===W.T.GRASS||t===W.T.PATH||t===W.T.SAND)){
  const result=softEdges(c,id,wx,wy,x,y,tile,terrainAt,zoneAt,W.T,photo.land);
  if(result!==null)return result;
 }
 let count=0;
 for(let d=0;d<4;d++){
  const [dx,dy]=DIRS[d],nx=wx+dx,ny=wy+dy,nt=terrainAt(nx,ny);
  if(![W.T.GRASS,W.T.PATH,W.T.SAND,W.T.WATER].includes(nt))continue;
  const next=material(nt,zoneAt(nx,ny),W.T);
  if(!(EDGE_RANK[next]>rank))continue;
  // Eight stepped, pixel-aligned pieces make natural-looking small edges
  // instead of ruler-straight square joins. Geometry is world-coordinate stable.
  c.save();c.beginPath();
  for(let i=0;i<8;i++){
   const k=tile/8,h=Math.round((.7+W.hash(wx*8+i,wy,910+d)*2.5)*2)/2*tile/16;
   if(d===0)c.rect(x+i*k,y,k,h);
   else if(d===1)c.rect(x+tile-h,y+i*k,h,k);
   else if(d===2)c.rect(x+i*k,y+tile-h,k,h);
   else c.rect(x,y+i*k,h,k);
  }
  c.clip();outdoor(c,next,wx,wy,x,y,tile);c.restore();count++;
 }
 return count;
}
// Feather the bank inside the water tile, keeping the outer eight pixels
// independent of the animated water samples. Bridges retain a clean opening.
function photoBank(c,wx,wy,x,y,tile,terrainAt,W,z){
 const set=photoSet();if(!set||!prepareBrush(set.land))return false;
 const T=W.T,edges=[];
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  if(!dx&&!dy)continue;
  const nx=wx+dx,ny=wy+dy,t=terrainAt(nx,ny);
  if(t===T.WATER||t===T.BRIDGE||t===T.LAVA)continue;
  const id=material(t,W.cell?.(nx,ny)?.biome||z,T);
  if(!id)continue;
  const s=sample(id,wx,wy);
  edges.push({dx,dy,offset:(s.y*CELL*COLS+s.x)*4});
 }
 if(!edges.length)return true;
 const data=mask.data;
 for(let v=0;v<SAMPLE;v++)for(let u=0;u<SAMPLE;u++){
  let nearest=100,offset=0;
  for(const e of edges){
   const dx=e.dx<0?u:e.dx>0?31-u:0,dy=e.dy<0?v:e.dy>0?31-v:0;
   const d=dx*dx+dy*dy;
   if(d<nearest){nearest=d;offset=e.offset;}
  }
  const i=(v*SAMPLE+u)*4;
  if(nearest>=64){data[i+3]=0;continue;}
  const wave=field[((wy*32+v)&127)*128+((wx*32+u)&127)];
  const d=Math.sqrt(nearest)-wave*.55;
  const a=Math.max(0,Math.min(1,(6-d)/5));
  const shine=Math.max(0,1-Math.abs(d-4.5)/1.4)*.36;
  const j=offset+(v*CELL*COLS+u)*4;
  for(let m=0;m<3;m++)data[i+m]=pixels[j+m]*(1-shine)+[198,228,218][m]*shine;
  data[i+3]=255*Math.max(shine,a*a*(3-2*a));
 }
 brush.putImageData(mask,0,0);c.drawImage(brush.canvas,x,y,tile,tile);
 return true;
}
const api={photoBank,worldReady,photoSet,URL,CELL,SAMPLE,PERIOD,IDS,enabled,ready,material,roomMaterial,sample,drawNamed,drawWorld,drawTransitions};
root.MWTerrainArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
