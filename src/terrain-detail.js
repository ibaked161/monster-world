/* Enhanced HD terrain and small environmental effects. Static shores, cliffs
   and rails are rendered into existing cached chunks; only visible liquid
   samples move. No new world objects, collision data or save fields. */
(function(root){
'use strict';
const CELL=288,PERIOD=256,SAMPLE=32,PROP_CELL=192,COLS=4;
const SHEETS=Object.freeze({
 materials:['river','lake','swamp','icewater','cavewater','oasis','lava-hot','lava-crust','shore-sand','shore-stone','cliff-rock','cliff-snow','cliff-cave','cliff-volcanic','bridge-wood','bridge-weathered'],
 props:['rail-h','rail-v','rail-gray-h','rail-gray-v','foam-h','foam-v','ripple','lava-rim','puddle-a','puddle-b','foot-snow','foot-sand','bobber','smoke','firefly','ember']
});
const ids=Object.freeze(Object.fromEntries(Object.entries(SHEETS).flatMap(([sheet,list])=>list.map((id,i)=>[id,{sheet,i}]))));
const BOUNDS=/*PACKED_BOUNDS*/{"rail-h":[6,92,180,96],"rail-v":[66,8,61,180],"rail-gray-h":[6,92,180,96],"rail-gray-v":[64,8,64,180],"foam-h":[6,150,180,38],"foam-v":[69,8,54,180],"ripple":[6,112,180,76],"lava-rim":[6,159,180,29],"puddle-a":[6,62,180,126],"puddle-b":[6,71,180,117],"foot-snow":[6,33,180,155],"foot-sand":[6,31,180,157],"bobber":[38,8,116,180],"smoke":[21,8,151,180],"firefly":[6,16,180,172],"ember":[6,19,180,169]};
const images={},masks=new Map(),DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
const url=sheet=>'assets/terrain-detail/'+sheet+'-v1.webp';
const mod=(n,m)=>((n%m)+m)%m;
function enabled(){return root.MWHouseArt?.mode?.()!=='classic';}
function ready(sheet='materials'){
 const photo=root.MWTerrainArt?.photoSet?.();
 if(photo&&sheet==='materials')return true;
 if((!enabled()&&!photo)||!Object.hasOwn(SHEETS,sheet))return false;
 if(!images[sheet]&&typeof root.Image==='function'){const img=new root.Image();img.src=url(sheet);root.MWRetryImg?.(img);images[sheet]=img;}
 const a=images[sheet];return !!(a&&a.complete&&a.naturalWidth===(sheet==='materials'?CELL:PROP_CELL)*COLS);
}
function material(t,z,T=root.MW.T){
 if(t===T.WATER)return z==='Höhle'?'cavewater':z==='Sumpf'?'swamp':z==='snow'||z==='Schneefeld'?'icewater':z==='See'?'lake':z==='Wüste'?'oasis':'river';
 if(t===T.LAVA)return z==='Vulkanland'?'lava-crust':'lava-hot';
 if(t===T.BRIDGE)return z==='snow'||z==='Schneefeld'||z==='Sumpf'||z==='Höhle'?'bridge-weathered':'bridge-wood';
 if(t===T.ROCK)return z==='Höhle'?'cliff-cave':z==='snow'||z==='Schneefeld'?'cliff-snow':z==='Vulkanland'||z==='ash'?'cliff-volcanic':'cliff-rock';
 return null;
}
function sample(id,wx,wy,dx=0,dy=0){
 const o=ids[id];if(!o||o.sheet!=='materials'||!Number.isInteger(wx)||!Number.isInteger(wy))return null;
 return [o.i%COLS*CELL+mod(wx*SAMPLE+Math.floor(dx),PERIOD),Math.floor(o.i/COLS)*CELL+mod(wy*SAMPLE+Math.floor(dy),PERIOD),SAMPLE,SAMPLE];
}
function texture(c,id,wx,wy,x,y,tile,dx=0,dy=0,clip=null){
 const s=sample(id,wx,wy,dx,dy);if(!s)return false;
 const photo=root.MWTerrainArt?.photoSet?.();
 if(!photo&&!ready('materials'))return false;
 const sheet=photo?.water||images.materials;
 if(clip){const [l,top,r,b]=clip,k=SAMPLE/tile;s[0]+=l*k;s[1]+=top*k;s[2]-=(l+r)*k;s[3]-=(top+b)*k;x+=l;y+=top;c.drawImage(sheet,...s,x,y,tile-l-r,tile-top-b);}
 else c.drawImage(sheet,...s,x,y,tile,tile);
 return true;
}
function prop(c,id,x,y,w,h,opt={}){
 const b=BOUNDS[id],o=ids[id];if(!b||o.sheet!=='props'||!ready('props'))return false;
 const s=c.imageSmoothingEnabled,q=c.imageSmoothingQuality,rot=opt.angle||0;
 if(rot){c.save();c.translate(x+w/2,y+h/2);c.rotate(rot);x=-w/2;y=-h/2;}
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(images.props,o.i%COLS*PROP_CELL+b[0],Math.floor(o.i/COLS)*PROP_CELL+b[1],b[2],b[3],x,y,w,h);
 if(rot)c.restore();c.imageSmoothingEnabled=s;c.imageSmoothingQuality=q||'low';return true;
}
function reset(){masks.clear();}
function bankMask(t,wx,wy,terrainAt,T=root.MW.T){
 const key=wx+','+wy+':'+t;let m=masks.get(key);if(m!==undefined)return m;
 m=0;for(let i=0;i<4;i++){const [dx,dy]=DIRS[i],n=terrainAt(wx+dx,wy+dy);if(n!==t&&n!==T.BRIDGE&&n!==T.WATER&&n!==T.LAVA)m|=1<<i;}
 if(masks.size>=16384)masks.clear();masks.set(key,m);return m;
}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function edgeRect(c,d,x,y,tile,i,k,w){
 if(d===0)c.rect(x+i*k,y,k,w);
 else if(d===1)c.rect(x+tile-w,y+i*k,w,k);
 else if(d===2)c.rect(x+i*k,y+tile-w,k,w);
 else c.rect(x,y+i*k,w,k);
}
// A segmented, irregular bank inside the liquid tile (never outside the
// existing blocked area). Foam overlays follow the inside edge of the bank.
function banks(c,t,z,wx,wy,x,y,tile,terrainAt,W=root.MW){
 const {T}=W,mask=bankMask(t,wx,wy,terrainAt,T),k=tile/8;
 for(let d=0;d<4;d++)if(mask&(1<<d)){
  const [dx,dy]=DIRS[d],nt=terrainAt(wx+dx,wy+dy),id=t===T.LAVA?'cliff-volcanic':nt===T.ROCK||z==='Höhle'?'shore-stone':'shore-sand';
  c.save();c.beginPath();
  for(let i=0;i<8;i++){const w=(1.1+W.hash(wx*8+i,wy,1880+d)*1.6)*tile/16;edgeRect(c,d,x,y,tile,i,k,Math.round(w*2)/2);}
  c.clip();texture(c,id,wx,wy,x,y,tile);c.restore();
  const off=tile*2.15/16,th=tile*2.15/16,horizontal=d===0||d===2;
  const px=d===1?x+tile-off-th:d===3?x+off:x,py=d===2?y+tile-off-th:d===0?y+off:y;
  if(t===T.LAVA){
   if(horizontal)prop(c,'lava-rim',px,py,tile,th);
   else prop(c,'lava-rim',px+th/2-tile/2,py+tile/2-th/2,tile,th,{angle:Math.PI/2});
  }else if(!prop(c,horizontal?'foam-h':'foam-v',px,py,horizontal?tile:th,horizontal?th:tile)){
   rect(c,px,py,horizontal?tile:.5,horizontal?.5:tile,'#d7f0eba0');
  }
 }
 return mask;
}
function cliff(c,z,wx,wy,x,y,tile,terrainAt,W=root.MW){
 if(!ready('materials'))return false;
 const T=W.T,rock=(dx,dy)=>terrainAt(wx+dx,wy+dy)===T.ROCK,id=material(T.ROCK,z,T);
 if(!rock(0,1)){
  // Fractured lower face uses the whole texture's natural grain, but is
  // clipped to the old rock tile and preserves adjacent walkable cells.
  c.save();c.beginPath();
  for(let i=0;i<8;i++){const h=tile*(.29+W.hash(wx*8+i,wy,1892)*.13);c.rect(x+i*tile/8,y+tile-h,tile/8,h);}
  c.clip();texture(c,id,wx,wy,x,y,tile);rect(c,x,y+tile-2,tile,2,'#24202c55');c.restore();
 }
 if(!rock(0,-1)){c.save();c.beginPath();for(let i=0;i<8;i++)c.rect(x+i*tile/8,y,tile/8,1+W.hash(wx*8+i,wy,1893)*1.5);c.clip();rect(c,x,y,tile,3,z==='snow'||z==='Schneefeld'?'#f6fcfdbb':'#e6d5bd66');c.restore();}
 if(!rock(-1,0))rect(c,x,y,.75,tile,'#d6c6b344');
 if(!rock(1,0))rect(c,x+tile-1,y,1,tile,'#241f2944');
 return true;
}
function bridgeAxis(wx,wy,terrainAt,T=root.MW.T){
 // The extent of this connected deck along each cardinal axis determines
 // its orientation. Bounded scans work for both procedural and repaired decks.
 function span(dx,dy){let n=1;for(const sign of [-1,1])for(let i=1;i<=12;i++){if(terrainAt(wx+dx*i*sign,wy+dy*i*sign)!==T.BRIDGE)break;n++;}return n;}
 return span(1,0)>=span(0,1)?'h':'v';
}
function bridge(c,z,wx,wy,x,y,tile,terrainAt,T=root.MW.T){
 const id=material(T.BRIDGE,z,T),axis=bridgeAxis(wx,wy,terrainAt,T),gray=id==='bridge-weathered';
 if(axis==='v'){c.save();c.translate(x+tile,y);c.rotate(Math.PI/2);texture(c,id,wy,-wx-1,0,0,tile);c.restore();}
 else texture(c,id,wx,wy,x,y,tile);
 // Only dangerous adjacent tiles get railings, so no walkway is visually
 // blocked where the game still allows the player to leave the bridge.
 const dangerous=n=>n===T.WATER||n===T.LAVA||n===T.ROCK;
 const rail=gray?'rail-gray-':'rail-',w=tile*4.4/16;
 if(axis==='h'){for(const [dy,py] of [[-1,y],[1,y+tile-w]])if(dangerous(terrainAt(wx,wy+dy))){
  rect(c,x,py,tile,w,'#34251e55');if(!prop(c,rail+'h',x,py,tile,w))rect(c,x,py,tile,1.25,'#78533b');
 }}
 else{for(const [dx,px] of [[-1,x],[1,x+tile-w]])if(dangerous(terrainAt(wx+dx,wy))){
  rect(c,px,y,w,tile,'#34251e55');if(!prop(c,rail+'v',px,y,w,tile))rect(c,px,y,1.25,tile,'#78533b');
 }}
 return true;
}
function base(c,t,z,wx,wy,x,y,tile,terrainAt,W=root.MW){
 if(!ready('materials'))return false;
 const T=W.T,id=material(t,z,T);
 if(t===T.BRIDGE)return bridge(c,z,wx,wy,x,y,tile,terrainAt,T);
 if(t!==T.WATER&&t!==T.LAVA)return false;
 texture(c,id,wx,wy,x,y,tile);
 if(t!==T.WATER||!root.MWTerrainArt?.photoBank?.(c,wx,wy,x,y,tile,terrainAt,W,z)){
  banks(c,t,z,wx,wy,x,y,tile,terrainAt,W);
 }
 return true;
}
function flow(c,t,z,wx,wy,x,y,tile,time,terrainAt,T=root.MW.T){
 if(!ready('materials')||(t!==T.WATER&&t!==T.LAVA))return false;
 // Reduced-motion uses the static cached base. Otherwise sample one seamless
 // moving UV offset; the 32px guard strip prevents a seam at an atlas wrap.
 if(!time)return true;
 const id=material(t,z,T),mask=bankMask(t,wx,wy,terrainAt,T),inset=tile*4/16,
  clip=[mask&8?inset:0,mask&1?inset:0,mask&2?inset:0,mask&4?inset:0];
 const lava=t===T.LAVA,dx=Math.floor(time/(lava?190:135)),dy=Math.floor(time/(lava?290:220)),a=c.globalAlpha;
 c.globalAlpha=(typeof a==='number'?a:1)*(lava?.50:.60);texture(c,id,wx,wy,x,y,tile,dx,dy,clip);c.globalAlpha=a===undefined?1:a;
 return true;
}
const api={CELL,PERIOD,SAMPLE,PROP_CELL,SHEETS,url,enabled,ready,material,sample,texture,prop,reset,bankMask,banks,cliff,bridgeAxis,bridge,base,flow};
root.MWTerrainDetail=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
