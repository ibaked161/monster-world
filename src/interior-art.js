/* Interior HD art. Geometry, actions, room keys and generated floor plans are
   not changed. The single global texture mode gates all three lazy atlases. */
(function(root){
'use strict';
const CELL=192,COLS=4,MAT_CELL=256,SAMPLE=32;
const SHEETS=Object.freeze({
 furniture:['bed-single','bed-double','clinicbed','shelf','shelf-wide','cabinet','table','table-wide','desk','sofa','aquarium','fireplace','stove','plant','crate','barrel'],
 details:['banner','pillar','stairs','chest-closed','chest-open','coin','item','rare','window-rustic','window-teal','window-clinic','window-old','rug-red','rug-teal','rug-heal','rug-stone'],
 materials:['floor-oak','floor-honey','floor-walnut','floor-stone','floor-heal','floor-shop','floor-arena','floor-cellar','wall-cream','wall-heal','wall-shop','wall-arena','wall-old','wall-cellar','trim','wall-sandstone']
});
const lookup=Object.freeze(Object.fromEntries(Object.entries(SHEETS).flatMap(([sheet,ids])=>ids.map((id,i)=>[id,{sheet,i}]))));
const BOUNDS=/*PACKED_BOUNDS*/{"bed-single":[45,8,102,180],"bed-double":[13,8,166,180],"clinicbed":[18,8,156,180],"shelf":[35,8,123,180],"shelf-wide":[6,44,180,144],"cabinet":[26,8,141,180],"table":[15,8,162,180],"table-wide":[6,60,180,128],"desk":[6,10,180,178],"sofa":[6,71,180,117],"aquarium":[6,14,180,174],"fireplace":[6,27,180,161],"stove":[40,8,113,180],"plant":[10,8,173,180],"crate":[11,8,170,180],"barrel":[23,8,147,180],"banner":[17,8,158,180],"pillar":[47,8,98,180],"stairs":[6,33,180,155],"chest-closed":[6,33,180,155],"chest-open":[14,8,164,180],"coin":[6,56,180,132],"item":[36,8,120,180],"rare":[14,8,164,180],"window-rustic":[6,8,180,180],"window-teal":[21,8,151,180],"window-clinic":[14,8,164,180],"window-old":[12,8,168,180],"rug-red":[6,55,180,133],"rug-teal":[6,55,180,133],"rug-heal":[6,58,180,130],"rug-stone":[6,60,180,128]};
const images={};
const url=sheet=>'assets/interior-hd/'+sheet+'-v1.webp';
function enabled(){return root.MWHouseArt?.mode?.()!=='classic';}
function ready(sheet){
 if(!enabled()||!Object.hasOwn(SHEETS,sheet))return false;
 if(!images[sheet]&&typeof root.Image==='function'){const img=new root.Image();img.src=url(sheet);root.MWRetryImg?.(img);images[sheet]=img;}
 const a=images[sheet];return !!(a&&a.complete&&a.naturalWidth===(sheet==='materials'?MAT_CELL:CELL)*COLS);
}
function sprite(ctx,id,cx,baseline,w,h){
 if(!Object.hasOwn(lookup,id))return false;
 const {sheet,i}=lookup[id],b=BOUNDS[id];
 if(sheet==='materials'||!b||!ready(sheet))return false;
 const s=ctx.imageSmoothingEnabled,q=ctx.imageSmoothingQuality;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(images[sheet],i%COLS*CELL+b[0],Math.floor(i/COLS)*CELL+b[1],b[2],b[3],Math.round(cx-w/2),Math.round(baseline-h),w,h);
 ctx.imageSmoothingEnabled=s;ctx.imageSmoothingQuality=q||'low';return true;
}
function floor(room){
 if(room.kind==='heal')return 'floor-heal';
 if(room.kind==='collector')return 'floor-honey';
 if(room.kind==='shop')return 'floor-shop';
 if(room.kind==='arena')return 'floor-arena';
 if(room.kind==='cellar')return 'floor-cellar';
 return {oak:'floor-oak',honey:'floor-honey',walnut:'floor-walnut',stone:'floor-stone'}[room.palette]||'floor-oak';
}
function wall(room){
 if(room.kind==='heal')return 'wall-heal';
 if(room.kind==='collector'||room.kind==='shop')return 'wall-shop';
 if(room.kind==='arena')return 'wall-arena';
 if(room.kind==='cellar')return 'wall-cellar';
 if(room.kind==='abandoned')return 'wall-old';
 return room.palette==='walnut'?'wall-sandstone':'wall-cream';
}
function rug(room){return room.kind==='collector'?'rug-teal':room.kind==='heal'?'rug-heal':room.kind==='cellar'||room.kind==='abandoned'?'rug-stone':room.kind==='arena'?'rug-red':room.palette==='walnut'?'rug-teal':'rug-red';}
function windowId(room){
 if(room.kind==='cellar')return null;
 if(room.kind==='heal')return 'window-clinic';
 if(room.kind==='abandoned')return 'window-old';
 return room.palette==='walnut'||room.kind==='arena'||room.kind==='collector'?'window-teal':'window-rustic';
}
function mod(n,m){return ((n%m)+m)%m;}
function sample(id,x,y,front=false){
 const v=lookup[id];
 if(!v||v.sheet!=='materials'||!Number.isInteger(x)||!Number.isInteger(y))return null;
 const n=front?64:SAMPLE,sx=(v.i%COLS)*MAT_CELL,sy=Math.floor(v.i/COLS)*MAT_CELL;
 return [sx+mod(x,MAT_CELL/n)*n,sy+(front?0:mod(y,MAT_CELL/SAMPLE)*SAMPLE),n,front?MAT_CELL:SAMPLE];
}
function tile(ctx,id,wx,wy,x,y,w=16,h=16,front=false){
 const s=sample(id,wx,wy,front);if(!s||!ready('materials'))return false;
 const smooth=ctx.imageSmoothingEnabled,quality=ctx.imageSmoothingQuality;
 if(front){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';}
 ctx.drawImage(images.materials,...s,x,y,w,h);
 if(front){ctx.imageSmoothingEnabled=smooth;ctx.imageSmoothingQuality=quality||'low';}return true;
}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function shell(ctx,room){
 if(!ready('materials'))return false;
 const w=room.w*16,h=room.h*16,f=floor(room),a=wall(room),ex=room.exit.x*16;
 // The whole room uses the original tile extents. Inner wall edges are
 // shaded while the exit remains on its original walkable tile.
 rect(ctx,0,0,w,h,'#332b30');
 for(let y=1;y<room.h-1;y++)for(let x=1;x<room.w-1;x++)tile(ctx,f,x,y,x*16,y*16);
 for(let x=0;x<room.w;x++){
  tile(ctx,a,x,0,x*16,0,16,16,true);
  tile(ctx,a,x,room.h-1,x*16,h-16,16,16,true);
 }
 for(let y=1;y<room.h-1;y++){
  tile(ctx,a,0,y,0,y*16,16,16);
  tile(ctx,a,room.w-1,y,w-16,y*16,16,16);
 }
 // Wood skirting is drawn on the wall's inner edge, not over usable floor.
 for(let x=1;x<room.w-1;x++){tile(ctx,'trim',x,0,x*16,13,16,3);tile(ctx,'trim',x,room.h-1,x*16,h-16,16,3);}
 rect(ctx,0,0,w,2,'#382b2c');rect(ctx,0,0,2,h,'#392c2e');rect(ctx,w-2,0,2,h,'#392c2e');
 rect(ctx,0,h-2,w,2,'#392c2e');rect(ctx,13,16,3,h-32,'#443634aa');rect(ctx,w-16,16,3,h-32,'#443634aa');
 rect(ctx,16,16,w-32,2,'#251d2440');rect(ctx,16,18,1,h-34,'#251d2430');rect(ctx,w-17,18,1,h-34,'#251d2430');
 // An illuminated threshold and arrow show the usable door even in a dark cellar.
 rect(ctx,ex-1,h-16,18,16,'#3a2927');
 tile(ctx,'trim',room.exit.x,room.h-1,ex,h-16,16,16,true);
 rect(ctx,ex+1,h-15,14,13,'#d7b16b8c');rect(ctx,ex+2,h-15,12,1,'#ffecb3');
 rect(ctx,ex+7,h-8,2,4,'#fff0b0');rect(ctx,ex+5,h-5,6,1,'#fff0b0');rect(ctx,ex+6,h-4,4,1,'#fff0b0');rect(ctx,ex+7,h-3,2,1,'#fff0b0');
 return true;
}
function windows(ctx,room){
 const id=windowId(room);if(!id)return true;
 if(!ready('details'))return false;
 const w=room.w*16;
 for(const x of [32,w-32])sprite(ctx,id,x,14,18,12);
 return true;
}
function carpet(ctx,room,x,y,w,h){return sprite(ctx,rug(room),x+w/2,y+h,w,h);}
function entityId(e,claimed=false){
 if(e.type==='bed')return e.w>=2?'bed-double':'bed-single';
 if(e.type==='shelf')return e.w>=2?'shelf-wide':'shelf';
 if(e.type==='table')return e.w>=2?'table-wide':'table';
 if(e.type==='chest')return claimed?'chest-open':'chest-closed';
 return Object.hasOwn(lookup,e.type)&&lookup[e.type].sheet!=='materials'?e.type:null;
}
function entity(ctx,e,claimed=false){
 const id=entityId(e,claimed);if(!id)return false;
 const w=e.w*16,h=e.h*16,x=e.x*16+w/2,y=e.y*16+h-1;
 // Tall furniture may overhang its back edge by a few logical pixels, while
 // its feet and width remain inside its original blocked footprint.
 const tall=['shelf','cabinet','sofa','aquarium','fireplace','stove','plant','banner','pillar'].includes(e.type);
 const small=['coin','item','rare'].includes(e.type),ww=small?10:w-2,hh=small?12:h-1+(tall?4:0);
 return sprite(ctx,id,x,y,ww,hh);
}
const api={CELL,MAT_CELL,SAMPLE,SHEETS,lookup,url,enabled,ready,sprite,floor,wall,rug,windowId,sample,tile,shell,windows,carpet,entityId,entity};
root.MWInteriorArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
