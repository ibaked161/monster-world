/* One seamless atlas covers every overworld terrain material, all biome
   ground variants and interior wooden/stone floors. Keep game tiles and
   collision data unchanged; texture samples use absolute world coordinates. */
(function(root){
'use strict';
const CELL=256,SAMPLE=32,COLS=5,PERIOD=CELL/SAMPLE,URL='assets/terrain/terrain-v1.webp';
const IDS=Object.freeze(['grass','path','forest','fir','meadow','swamp','snow','desert','ash','volcanic','mountain','cave','rock','water','cavewater','lava','bridge','stonefloor','oak','honey','walnut','sand','snowrock','caverock','volcanicrock']);
const lookup=Object.freeze(Object.fromEntries(IDS.map((id,i)=>[id,i])));
const grass=Object.freeze({'':'grass',Wiese:'grass',Wald:'forest',Tannenwald:'fir',Blütenwiese:'meadow',Sumpf:'swamp',snow:'snow',Schneefeld:'snow',Wüste:'desert',ash:'ash',Vulkanland:'volcanic',Bergland:'mountain',Höhle:'cave',See:'grass'});
let img=null;
function enabled(){return root.MWHouseArt?.mode?.()!=='classic';}
function atlas(){if(!img&&typeof root.Image==='function'){img=new root.Image();img.src=URL;}return img;}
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
function drawWorld(ctx,t,zone,wx,wy,x,y,tile){return drawNamed(ctx,material(t,zone),wx,wy,x,y,tile);}
const api={URL,CELL,SAMPLE,PERIOD,IDS,enabled,ready,material,roomMaterial,sample,drawNamed,drawWorld};
root.MWTerrainArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
