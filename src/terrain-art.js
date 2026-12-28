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
function drawTransitions(c,t,z,wx,wy,x,y,tile,terrainAt,zoneAt,W=root.MW){
 const id=material(t,z,W.T),rank=EDGE_RANK[id];
 if(rank===undefined||!worldReady()||typeof c.clip!=='function')return 0;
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
const api={worldReady,photoSet,URL,CELL,SAMPLE,PERIOD,IDS,enabled,ready,material,roomMaterial,sample,drawNamed,drawWorld,drawTransitions};
root.MWTerrainArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
