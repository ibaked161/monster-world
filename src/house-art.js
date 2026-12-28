/* HD building facades: nine original, transparent sprites. The selection is
   deterministic per existing house coordinate and biome; world geometry and
   the original classic renderer remain unchanged. */
(function(root){
'use strict';
const CELL=256,COLS=3,URL='assets/houses/houses-v1.webp',KEY='mw-house-art-v1';
const IDS=['cottage','woodland','stone','snow','desert','volcanic','heal','shop','arena','collector','fruitshop'];
const SERVICES=Object.freeze({heal:6,shop:7,arena:8,collector:9,fruitshop:10});
const CHIMNEYS=Object.freeze({0:[.24,.055],1:[.24,.064],3:[.27,.065],5:[.23,.055]});
const PHOTO_URL='assets/houses/photo-v1.webp',PHOTO_COLS=5;
const PHOTO_CHIMNEYS={0:[.22,.04],1:[.23,.06],3:[.23,.06],5:[.22,.06]};
let current='hd',image=null,photo=null;
const PHOTO_KEY='mw-house-photo-v1';
let photoEnabled=true;
function setPhotoMode(on){
 photoEnabled=!!on;
 try{root.localStorage?.setItem(PHOTO_KEY,on?'on':'off');}catch{}
}
try{
 const saved=root.localStorage?.getItem(PHOTO_KEY);
 // Copy the old shared setting once, before the hero can be changed independently.
 if(saved==null)setPhotoMode(root.localStorage?.getItem('mw-neon-photo-v1')!=='off');
 else photoEnabled=saved==='on';
}catch{}
function photoAtlas(){
 if(!photoEnabled||typeof root.Image!=='function')return null;
 if(!photo){
  photo=new root.Image();
  photo.src=PHOTO_URL;
  root.MWRetryImg?.(photo);
 }
 return photo.complete&&photo.naturalWidth===CELL*PHOTO_COLS&&photo.naturalHeight===CELL*2?photo:null;
}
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
// Fynn uses two standalone facades so the existing atlases retain their layout.
const fruitFacades={};
function fruitFacade(ctx,b,camera,tile){
 if(typeof root.Image!=='function')return null;
 const style=photoEnabled?'photo':'pixel';
 if(!fruitFacades[style]){
  const img=fruitFacades[style]=new root.Image();
  img.src='assets/houses/fynn-'+style+'.webp';root.MWRetryImg?.(img);
 }
 const img=fruitFacades[style];
 if(!img.complete||!img.naturalWidth)return null;
 const {x,y,w,h}=geometry(b,camera,tile),smooth=ctx.imageSmoothingEnabled;
 ctx.imageSmoothingEnabled=photoEnabled;
 ctx.drawImage(img,x,y,w,h);ctx.imageSmoothingEnabled=smooth;
 return {index:10,chimney:null};
}
function draw(ctx,b,camera,tile){
 if(b.kind==='fruitshop')return fruitFacade(ctx,b,camera,tile);
 const sheet=photoAtlas();
 if(!sheet&&current!=='hd')return null;
 if(!sheet&&b.kind==='collector'){const g=geometry(b,camera,tile);return root.MWCollectorArt?.house(ctx,g)?{index:9,chimney:null}:null;}
 if(!sheet&&!ready())return null;
 const i=variant(b),{x,y,w,h}=geometry(b,camera,tile),s=ctx.imageSmoothingEnabled,q=ctx.imageSmoothingQuality;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const cols=sheet?PHOTO_COLS:COLS;
 ctx.drawImage(sheet||image,(i%cols)*CELL,Math.floor(i/cols)*CELL,CELL,CELL,x,y,w,h);
 ctx.imageSmoothingEnabled=s;ctx.imageSmoothingQuality=q||'low';
 const c=(sheet?PHOTO_CHIMNEYS:CHIMNEYS)[i];return {index:i,chimney:c?{x:x+w*c[0],y:y+h*c[1]}:null};
}
const api={URL,KEY,CELL,IDS,mode,setMode,photoMode:()=>photoEnabled,setPhotoMode,residential,variant,geometry,ready,draw};
root.MWHouseArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
