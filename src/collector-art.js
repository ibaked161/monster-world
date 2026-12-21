/* Bodo's original HD shop facade and fixtures. Only loaded on demand, using
   the same Classic/HD switch as the rest of the world and interiors. */
(function(root){
'use strict';
const CELL=256,URLS={house:'assets/houses/collector-v1.webp',fixtures:'assets/interior-hd/collector-v1.webp'};
const FIXTURES=['case','counter','cabinet','banner'];
const BOUNDS=/*PACKED_BOUNDS*/{"case":[16,10,225,242],"counter":[7,73,242,179],"cabinet":[24,10,208,242],"banner":[43,10,171,242]};
const images={};
function ready(id){
 if(root.MWHouseArt?.mode?.()==='classic'||!Object.hasOwn(URLS,id))return false;
 if(!images[id]&&typeof root.Image==='function'){const img=new root.Image();img.src=URLS[id];root.MWRetryImg?.(img);images[id]=img;}
 const a=images[id];return !!(a&&a.complete&&a.naturalWidth===(id==='house'?CELL:CELL*2));
}
function smooth(ctx,draw){const s=ctx.imageSmoothingEnabled,q=ctx.imageSmoothingQuality;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';draw();ctx.imageSmoothingEnabled=s;ctx.imageSmoothingQuality=q||'low';}
function house(ctx,g){if(!ready('house'))return false;smooth(ctx,()=>ctx.drawImage(images.house,0,0,CELL,CELL,g.x,g.y,g.w,g.h));return true;}
function fixture(ctx,id,x,y,w,h){
 const i=FIXTURES.indexOf(id),b=BOUNDS[id];if(i<0||!b||!ready('fixtures'))return false;
 smooth(ctx,()=>ctx.drawImage(images.fixtures,(i%2)*CELL+b[0],Math.floor(i/2)*CELL+b[1],b[2],b[3],x,y,w,h));return true;
}
function sign(c,x,y,width){
 const w=Math.min(60,Math.max(52,Math.round(width))),l=Math.round(x-w/2),top=Math.round(y),f=Math.min(6.6,(w-5)/9);
 c.save();c.fillStyle='#33271e';c.fillRect(l,top,w,11);c.fillStyle='#b88a43';c.fillRect(l+1,top+1,w-2,9);c.fillStyle='#305748';c.fillRect(l+2,top+2,w-4,7);
 c.fillStyle='#f9e4b2';c.font='bold '+f+'px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('Weedmon-Ankauf',Math.round(x),top+5.5,w-5);c.restore();
}
const api={CELL,URLS,FIXTURES,ready,house,fixture,sign};
root.MWCollectorArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
