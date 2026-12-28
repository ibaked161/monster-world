/* Original HD vegetation. Weighted, coordinate-stable appearances overlay
   the existing world objects; generation, collision and saves stay intact. */
(function(root){
'use strict';
const CELL=192,COLS=4,URL='assets/trees/trees-v1.webp';
const IDS=Object.freeze(['oak','birch','maple','cherry','fir','spruce','mountain-pine','snow-spruce','snow-pine','snow-oak','willow','cypress','charred','bare','saguaro','prickly-pear']);
const SIZES=[30,31,30,30,33,32,28,33,31,31,32,32,29,29,23,21];
// Cumulative thresholds; coordinates choose the same individual on every visit.
const MIX={
 meadow:[[0,.45],[1,.75],[2,.95],[3,1]],
 forest:[[0,.50],[1,.80],[2,.98],[3,1]],
 blossom:[[3,.60],[0,.80],[1,1]],
 pine:[[4,.45],[5,.90],[6,1]],
 mountain:[[6,.55],[5,.80],[4,1]],
 snowPine:[[7,.60],[8,1]],
 snowTree:[[9,1]],
 swamp:[[10,.55],[11,1]],
 dead:[[12,.65],[13,1]],
 cactus:[[14,.65],[15,1]]
};
let image=null;
function choose(kind,zone,r){
 const snow=zone==='snow'||zone==='Schneefeld',ash=zone==='ash'||zone==='Vulkanland';
 let mix;
 if(kind==='cactus')mix=MIX.cactus;
 else if(kind==='deadtree'||ash)mix=MIX.dead;
 else if(kind==='swamptree')mix=MIX.swamp;
 else if(kind==='pine')mix=snow?MIX.snowPine:zone==='Bergland'?MIX.mountain:MIX.pine;
 else if(kind==='tree')mix=snow?MIX.snowTree:zone==='Blütenwiese'?MIX.blossom:zone==='Wald'?MIX.forest:MIX.meadow;
 else return -1;
 return mix.find(([,limit])=>r<limit)?.[0]??mix[mix.length-1][0];
}
function variant(kind,zone,wx,wy,W=root.MW){return choose(kind,zone,W.hash(wx,wy,851));}
function source(){
 const photo=root.MWWorldArt?.photoAtlas?.("trees");
 if(photo)return photo;
 if(root.MWHouseArt?.mode?.()==='classic')return false;
 if(!image&&typeof root.Image==='function'){image=new root.Image();image.src=URL;root.MWRetryImg?.(image);}
 return image&&image.complete&&image.naturalWidth===CELL*COLS?image:null;
}
function ready(){return !!source();}
function geometry(i,wx,wy,W=root.MW){
 const size=Math.round(SIZES[i]*(.94+.12*W.hash(wx,wy,852)));
 return {size,offset:Math.round(size*188/CELL)};
}
function draw(ctx,kind,zone,wx,wy,x,y,sway=0){
 const sheet=source();if(!sheet)return false;
 const i=variant(kind,zone,wx,wy);
 if(i<0)return false;
 const {size,offset}=geometry(i,wx,wy),s=ctx.imageSmoothingEnabled,q=ctx.imageSmoothingQuality;
 // The wind bends the canopy slightly around its fixed root, not the tile.
 const bend=kind!=='cactus'&&sway!==0&&typeof ctx.transform==='function';
 if(bend){ctx.save();ctx.translate(x,y);ctx.transform(1,0,sway,1,0,0);}
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(sheet,(i%COLS)*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,Math.round((bend?0:x)-size*(sheet!==image&&i===6 ? .15 : .5)),Math.round((bend?0:y)-offset),size,size);
 if(bend)ctx.restore();
 ctx.imageSmoothingEnabled=s;ctx.imageSmoothingQuality=q||'low';
 return true;
}
const api={URL,CELL,IDS,choose,variant,geometry,ready,draw};
root.MWTreeArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
