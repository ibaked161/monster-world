/* HD building facades: nine original, transparent sprites. The selection is
   deterministic per existing house coordinate and biome; world geometry and
   the original classic renderer remain unchanged. */
(function(root){
'use strict';
const CELL=256,COLS=3,URL='assets/houses/houses-v1.webp',KEY='mw-house-art-v1';
const IDS=['cottage','woodland','stone','snow','desert','volcanic','heal','shop','arena','collector'];
const SERVICES=Object.freeze({heal:6,shop:7,arena:8,collector:9});
const CHIMNEYS=Object.freeze({0:[.24,.055],1:[.24,.064],3:[.27,.065],5:[.23,.055]});
let current='hd',image=null;
try{if(root.localStorage?.getItem(KEY)==='classic')current='classic';}catch{}
const indexCache=new WeakMap();
function mode(){return current;}
function setMode(next){
 if(next!=='hd'&&next!=='classic')return false;
 current=next;try{root.localStorage?.setItem(KEY,next);}catch{}return true;
}
function residential(biome,r){
 // Regional homes are tied to the environment, with three weighted designs
 // in the temperate biomes and woodland homes favoured in forests.
 if(/Schnee|Frost|Tannenwald/.test(biome))return 3;
 if(/Wüste/.test(biome))return 4;
 if(/Vulkan|Glutsenke/.test(biome))return 5;
 if(/Wald|Moos/.test(biome))return r<.75?1:r<.9?0:2;
 return r<.5?0:r<.8?1:2;
}
function variant(b,W=root.MW){
 if(Object.hasOwn(SERVICES,b.kind))return SERVICES[b.kind];
 const cached=indexCache.get(b);if(cached!==undefined)return cached;
 const biome=W.cell(b.x,b.y).biome||W.region(b.x,b.y),i=residential(biome,W.hash(b.x,b.y,849));
 indexCache.set(b,i);return i;
}
function atlas(){
 if(!image&&typeof root.Image==='function'){image=new root.Image();image.src=URL;root.MWRetryImg?.(image);}
 return image;
}
function ready(){const a=atlas();return !!(a&&a.complete&&a.naturalWidth===CELL*COLS);}
function geometry(b,camera,tile){
 // Keep the doorway bottom over its actual walkable world tile and keep
 // the facade within the same visual footprint and roof tap zone.
 const w=b.w*tile+8,h=b.h*tile+16,base=(b.y+b.h)*tile-camera.y,cx=(b.door.x+.5)*tile-camera.x;
 return {x:Math.round(cx-w/2),y:Math.round(base-h*252/CELL),w,h};
}
function draw(ctx,b,camera,tile){
 if(current!=='hd')return null;
 if(b.kind==='collector'){const g=geometry(b,camera,tile);return root.MWCollectorArt?.house(ctx,g)?{index:9,chimney:null}:null;}
 if(!ready())return null;
 const i=variant(b),{x,y,w,h}=geometry(b,camera,tile),s=ctx.imageSmoothingEnabled,q=ctx.imageSmoothingQuality;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(image,(i%COLS)*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,w,h);
 ctx.imageSmoothingEnabled=s;ctx.imageSmoothingQuality=q||'low';
 const c=CHIMNEYS[i];return {index:i,chimney:c?{x:x+w*c[0],y:y+h*c[1]}:null};
}
const api={URL,KEY,CELL,IDS,mode,setMode,residential,variant,geometry,ready,draw};
root.MWHouseArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
