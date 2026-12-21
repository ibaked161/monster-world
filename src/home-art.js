/* Original garden art. One small, transparent lossless atlas shared by the
   overworld, garden preview and purchase lists. Existing save IDs stay intact. */
(function(root){
'use strict';
const CELL=128, COLS=4, URL='assets/home/garden-v1.webp';
// Sizes are visual (in tiles), not collision footprints. The artwork is
// anchored at the bottom centre of the original tile, just like actors.
const entries=[
 ['blumen',1.15],['zaunfahne',1.65],['bank',1.25],['laterne',1.7],
 ['pilzring',1.2],['baum',1.8],['huette',1.48],['brunnen',1.48],
 ['teich',1.42],['statue',1.55],['beet',1.05],['rotbeere',1.05],
 ['blaukraut',1.05],['goldbeere',1.05],['sternfrucht',1.1],['keimling',.85]
];
const SPRITES=Object.freeze(Object.fromEntries(entries.map(([id,size],i)=>[id,Object.freeze({index:i,x:(i%COLS)*CELL,y:Math.floor(i/COLS)*CELL,size})])));
let image=null;
function atlas(){
 if(!image&&typeof root.Image==='function'){image=new root.Image();image.src=URL;root.MWRetryImg?.(image);}
 return image;
}
function ready(){const a=atlas();return !!(a&&a.complete&&a.naturalWidth===CELL*COLS);}
function draw(ctx,id,cx,baseline,tile,scale=1){
 const s=SPRITES[id];if(!s||!ready())return false;
 const size=tile*s.size*scale,old=ctx.imageSmoothingEnabled,q=ctx.imageSmoothingQuality;
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(image,s.x,s.y,CELL,CELL,Math.round(cx-size/2),Math.round(baseline-size*124/CELL),Math.max(1,Math.round(size)),Math.max(1,Math.round(size)));
 ctx.imageSmoothingEnabled=old;ctx.imageSmoothingQuality=q||'low';return true;
}
function decoration(ctx,id,cx,baseline,tile,night=false){
 if(!SPRITES[id]||!ready())return false;
 if(night&&id==='laterne'&&ctx.createRadialGradient){
  const y=baseline-tile*1.14,r=tile*.78,g=ctx.createRadialGradient(cx,y,0,cx,y,r);
  g.addColorStop(0,'rgba(255,215,119,.34)');g.addColorStop(1,'rgba(255,215,119,0)');
  const old=ctx.fillStyle;ctx.fillStyle=g;ctx.fillRect(cx-r,y-r,r*2,r*2);ctx.fillStyle=old;
 }
 return draw(ctx,id,cx,baseline,tile);
}
function bedBase(ctx,cx,baseline,tile){return draw(ctx,'beet',cx,baseline,tile);}
function plant(ctx,id,cx,baseline,tile,progress){
 if(!id||!SPRITES[id])return false;
 const p=Math.max(0,Math.min(1,Number(progress)||0)),mature=p>=1;
 return draw(ctx,mature?id:'keimling',cx,baseline-tile*.21,tile,mature?1:.45+.55*p);
}
function iconPosition(id){const s=SPRITES[id];return s?[(s.index%COLS)*100/(COLS-1),Math.floor(s.index/COLS)*100/(COLS-1)]:null;}
const api={URL,CELL,SPRITES,ready,draw,decoration,bedBase,plant,iconPosition};
root.MWHomeArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
