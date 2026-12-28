/* Original HD scenery and wildlife. The shared texture switch changes only
   renderers. Each sheet loads on demand; classic rendering is the fallback. */
(function(root){
'use strict';
const CELL=192,COLS=4;
const SHEETS=Object.freeze({
 town:['well-rustic','well-carved','well-desert','fountain','lamp-iron','lamp-bronze','lamp-wood','stall-red','stall-teal','stall-closed','cart-side','cart-front','cart-rear','fence-h','fence-v','sign'],
 nature:['rock-moss','rock-gray','rock-red','flower-white','flower-pink','flower-yellow','reed-cattail','reed-marsh','bush-green','bush-flower','bones','herb','wood','ore','shell','nest'],
 adventure:['cave-moss','cave-snow','cave-sand','cave-basalt','stairs-down','stairs-up','chest-closed','chest-open','crystal-blue','crystal-purple','bridge-broken','warning-sign','light-off','light-on','lab','ghost'],
 special:['home-1','home-2','home-3','home-4','obstacle-rock','obstacle-hedge','obstacle-barrier','meteor','bush-rustle','rock-snow','rock-volcanic','treasure','flower-daisy','flower-purple','fern','mushrooms'],
 wildlife:['rabbit-0','rabbit-1','fox-0','fox-1','squirrel-0','squirrel-1','snowhare-0','snowhare-1','frog-0','frog-1','lizard-0','lizard-1','bat-0','bat-1','bird-0','bird-1'],
 air:['hawk-0','hawk-1','riverbird-0','riverbird-1','kingfisher-0','kingfisher-1','butterfly-white-0','butterfly-white-1','butterfly-pink-0','butterfly-pink-1','butterfly-gold-0','butterfly-gold-1','grass-tuft','clover','mushroom-tan','grass-dry'],
 obstacles:['hedge-green','hedge-forest','hedge-frost','hedge-dry','boulder-moss','boulder-frost','boulder-sand','boulder-basalt','vines-green','vines-frost','vines-dry','vines-ember','hedge-cave','boulder-cave','vines-cave','vines-marsh']
});
const lookup=Object.freeze(Object.fromEntries(Object.entries(SHEETS).flatMap(([sheet,ids])=>ids.map((id,i)=>[id,{sheet,i}]))));
const BOUNDS=/*PACKED_BOUNDS*/{"cave-moss":[6,20,180,168],"cave-snow":[6,21,180,167],"cave-sand":[6,18,180,170],"cave-basalt":[6,19,180,169],"stairs-down":[6,11,180,177],"stairs-up":[6,14,180,174],"chest-closed":[6,34,180,154],"chest-open":[6,12,180,176],"crystal-blue":[6,20,180,168],"crystal-purple":[6,10,180,178],"bridge-broken":[6,43,180,145],"warning-sign":[20,8,152,180],"light-off":[24,8,145,180],"light-on":[25,8,142,180],"lab":[6,30,180,158],"ghost":[6,31,180,157],"hawk-0":[15,8,163,180],"hawk-1":[8,56,177,132],"riverbird-0":[12,8,168,180],"riverbird-1":[11,55,171,133],"kingfisher-0":[6,10,180,178],"kingfisher-1":[7,63,179,125],"butterfly-white-0":[6,49,180,139],"butterfly-white-1":[32,50,128,138],"butterfly-pink-0":[6,48,180,140],"butterfly-pink-1":[29,53,134,135],"butterfly-gold-0":[6,50,180,138],"butterfly-gold-1":[29,53,135,135],"grass-tuft":[6,63,180,125],"clover":[6,36,180,152],"mushroom-tan":[6,49,180,139],"grass-dry":[6,39,180,149],"rock-moss":[6,31,180,157],"rock-gray":[6,25,180,163],"rock-red":[6,40,180,148],"flower-white":[6,37,180,151],"flower-pink":[6,26,180,162],"flower-yellow":[6,20,180,168],"reed-cattail":[9,8,174,180],"reed-marsh":[6,17,180,171],"bush-green":[6,30,180,158],"bush-flower":[6,27,180,161],"bones":[6,63,180,125],"herb":[6,10,180,178],"wood":[6,36,180,152],"ore":[6,26,180,162],"shell":[6,20,180,168],"nest":[6,31,180,157],"home-1":[6,17,180,171],"home-2":[6,19,180,169],"home-3":[9,8,174,180],"home-4":[6,12,180,176],"obstacle-rock":[6,49,180,139],"obstacle-hedge":[6,72,180,116],"obstacle-barrier":[6,62,180,126],"meteor":[6,58,180,130],"bush-rustle":[6,29,180,159],"rock-snow":[6,52,180,136],"rock-volcanic":[6,37,180,151],"treasure":[6,23,180,165],"flower-daisy":[6,29,180,159],"flower-purple":[6,47,180,141],"fern":[6,41,180,147],"mushrooms":[6,32,180,156],"well-rustic":[23,8,147,180],"well-carved":[28,8,136,180],"well-desert":[20,8,152,180],"fountain":[13,8,167,180],"lamp-iron":[71,8,50,180],"lamp-bronze":[62,8,68,180],"lamp-wood":[50,8,93,180],"stall-red":[6,32,180,156],"stall-teal":[6,31,180,157],"stall-closed":[6,20,180,168],"cart-side":[6,38,180,150],"cart-front":[33,8,126,180],"cart-rear":[34,8,124,180],"fence-h":[6,91,180,97],"fence-v":[53,8,86,180],"sign":[25,8,143,180],"rabbit-0":[14,8,165,180],"rabbit-1":[10,24,173,164],"fox-0":[12,46,168,142],"fox-1":[6,57,180,131],"squirrel-0":[21,41,151,147],"squirrel-1":[6,48,180,140],"snowhare-0":[23,10,146,178],"snowhare-1":[6,27,180,161],"frog-0":[26,77,140,111],"frog-1":[6,56,180,132],"lizard-0":[17,95,159,93],"lizard-1":[6,110,180,78],"bat-0":[15,47,163,141],"bat-1":[6,74,180,114],"bird-0":[15,42,162,146],"bird-1":[6,79,180,109],"hedge-green":[6,22,180,166],"hedge-forest":[6,19,180,169],"hedge-frost":[6,20,180,168],"hedge-dry":[6,22,180,166],"boulder-moss":[6,37,180,151],"boulder-frost":[6,33,180,155],"boulder-sand":[6,39,180,149],"boulder-basalt":[6,34,180,154],"vines-green":[6,34,180,154],"vines-frost":[6,34,180,154],"vines-dry":[6,38,180,150],"vines-ember":[6,35,180,153],"hedge-cave":[6,26,180,162],"boulder-cave":[6,21,180,167],"vines-cave":[6,34,180,154],"vines-marsh":[6,34,180,154]};
const images={};
const url=sheet=>'assets/world-hd/'+sheet+'-v1.webp';
function enabled(){return root.MWHouseArt?.mode?.()!=='classic';}
function atlas(sheet){if(!images[sheet]&&typeof root.Image==='function'){const img=new root.Image();img.src=url(sheet);root.MWRetryImg?.(img);images[sheet]=img;}return images[sheet];}
const PHOTO_KEY='mw-world-photo-v1';
const detailIds=['rock-snow','rock-volcanic','flower-daisy','flower-purple','fern','mushrooms','grass-tuft','clover','mushroom-tan','grass-dry','hedge-green','hedge-frost','cave-moss','cave-snow','cave-sand','cave-basalt'];
const photos=Object.create(null),photoImages=Object.create(null);
for(const [sheet,ids] of [['nature',SHEETS.nature],['detail',detailIds]]){
 ids.forEach((id,i)=>{photos[id]={sheet,i}});
}
photos['bush-rustle']=photos['bush-green'];
let photoEnabled=true;
try{photoEnabled=root.localStorage?.getItem(PHOTO_KEY)!=='off';}catch{}
function setPhotoMode(on){
 photoEnabled=!!on;
 try{root.localStorage?.setItem(PHOTO_KEY,on?'on':'off');}catch{}
 root.Game?.refreshTerrain?.();
}
function photoAtlas(sheet){
 if(!photoEnabled||typeof root.Image!=='function')return null;
 let a=photoImages[sheet];
 if(!a){
  a=photoImages[sheet]=new root.Image();
  // Existing terrain and tree chunks can still contain the fallback art.
  a.onload=()=>{if(photoEnabled)root.Game?.refreshTerrain?.()};
  a.src='assets/world-hd/photo-'+sheet+'-v1.webp';
  root.MWRetryImg?.(a);
 }
 return a.complete&&a.naturalWidth===CELL*COLS&&a.naturalHeight===CELL*4?a:null;
}
function source(id){
 if(!Object.hasOwn(lookup,id))return null;
 if(photoEnabled&&photos[id]&&photoAtlas(photos[id].sheet))return photos[id];
 if(!enabled())return null;
 const entry=lookup[id],a=atlas(entry.sheet);
 return a&&a.complete&&a.naturalWidth===CELL*COLS?entry:null;
}
function ready(id){return !!source(id);}

function pick(r,items){return items.find(([,p])=>r<p)?.[0]??items[items.length-1][0];}
function choose(kind,z,r){
 const snow=z==='snow'||z==='Schneefeld',ash=z==='ash'||z==='Vulkanland',desert=z==='Wüste';
 switch(kind){
 case 'well':return desert?'well-desert':pick(r,[['well-rustic',.55],['well-carved',.85],['fountain',1]]);
 case 'lamp':return desert||ash?pick(r,[['lamp-bronze',.75],['lamp-iron',1]]):pick(r,[['lamp-iron',.50],['lamp-bronze',.80],['lamp-wood',1]]);
 case 'stall':return r<.6?'stall-red':'stall-teal';
 case 'rock':return snow?'rock-snow':ash?'rock-volcanic':desert?'rock-red':r<.6?'rock-moss':'rock-gray';
 case 'flower':return z==='Blütenwiese'?pick(r,[['flower-pink',.35],['flower-purple',.65],['flower-yellow',.85],['flower-daisy',1]]):pick(r,[['flower-white',.35],['flower-pink',.65],['flower-yellow',.85],['flower-daisy',1]]);
 case 'reed':return r<.65?'reed-cattail':'reed-marsh';
 case 'bush':return pick(r,[['bush-green',.55],['bush-flower',.85],['bush-rustle',1]]);
 case 'cave':return snow?'cave-snow':ash?'cave-basalt':desert?'cave-sand':'cave-moss';
 case 'crystal':return r<.55?'crystal-blue':'crystal-purple';
 default:return kind;
 }
}
function obstacle(kind,z,r){
 const snow=z==='snow'||z==='Schneefeld',ash=z==='ash'||z==='Vulkanland',desert=z==='Wüste',cave=z==='Höhle',marsh=z==='Sumpf';
 if(kind==='cut')return cave?'hedge-cave':snow?'hedge-frost':desert||ash?'hedge-dry':marsh||z==='Wald'||z==='Tannenwald'||r>.55?'hedge-forest':'hedge-green';
 if(kind==='smash')return cave?'boulder-cave':snow?'boulder-frost':desert?'boulder-sand':ash?'boulder-basalt':'boulder-moss';
 return cave?'vines-cave':snow?'vines-frost':desert?'vines-dry':ash?'vines-ember':marsh?'vines-marsh':r>.83?'vines-ember':'vines-green';
}
function variant(kind,z,wx,wy,W=root.MW){return choose(kind,z,W.hash(wx,wy,877));}
// Default art uses the original tile's bottom centre; fit targets exact
// dimensions only for structural sprites (e.g. fences or home facades).
function draw(c,id,x,y,size,opt={}){
 const entry=source(id);if(!entry)return false;
 const isPhoto=entry===photos[id],{sheet,i}=entry,sx=(i%COLS)*CELL,sy=Math.floor(i/COLS)*CELL;
 const old=c.imageSmoothingEnabled,q=c.imageSmoothingQuality;
 const flip=!!opt.flip&&typeof c.scale==='function',width=opt.width,height=opt.height,b=isPhoto?photoBounds[id]:BOUNDS[id];
 let src=[sx,sy,CELL,CELL],w=size,h=size,base=opt.center?size*.51:size*188/CELL;
 if(width&&height&&b){src=[sx+b[0],sy+b[1],b[2],b[3]];w=width;h=height;base=h;}
 if(flip){c.save();c.translate(x,y);c.scale(-1,1);x=0;y=0;}
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(isPhoto?photoImages[sheet]:images[sheet],...src,Math.round(x-w/2),Math.round(y-base),w,h);
 if(flip)c.restore();
 c.imageSmoothingEnabled=old;c.imageSmoothingQuality=q||'low';return true;
}
function glow(c,x,y,r,alpha=.48){
 if(typeof c.createRadialGradient!=='function')return;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba(255,230,150,'+alpha+')');g.addColorStop(.35,'rgba(255,207,110,'+(alpha*.65)+')');g.addColorStop(1,'rgba(255,207,110,0)');
 const old=c.fillStyle;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.fillStyle=old;
}
function lamp(c,id,x,y,lit){
 if(!draw(c,id,x,y,30))return false;
 if(lit){const wood=id==='lamp-wood';glow(c,x+(wood?5:0),y-(wood?18:23),12,.8);}return true;
}
function animal(c,kind,x,y,face,moving,phase){
 const size={rabbit:15,fox:20,squirrel:15,snowhare:16,frog:13,lizard:18,bat:22,bird:22,hawk:23,riverbird:21,kingfisher:21}[kind];
 if(!size)return false;
 const frame=moving&&phase>0?1:0;
 // Art faces left; the existing world movement uses positive for right.
 const fly=['bat','bird','hawk','riverbird','kingfisher'].includes(kind);return draw(c,kind+'-'+frame,x,fly?y-(kind==='bat'?3:0):y,size,{flip:face>0,center:fly});
}
const photoBounds={"rock-moss":[6,43,180,145],"rock-gray":[6,35,180,153],"rock-red":[6,39,180,149],"flower-white":[6,29,180,159],"flower-pink":[6,9,180,179],"flower-yellow":[6,18,180,170],"reed-cattail":[8,8,177,180],"reed-marsh":[8,8,177,180],"bush-green":[6,25,180,163],"bush-flower":[6,26,180,162],"bones":[6,45,180,143],"herb":[6,28,180,160],"wood":[6,36,180,152],"ore":[6,35,180,153],"shell":[6,18,180,170],"nest":[6,25,180,163],"rock-snow":[6,18,180,170],"rock-volcanic":[6,17,180,171],"flower-daisy":[6,10,180,178],"flower-purple":[6,10,180,178],"fern":[6,24,180,164],"mushrooms":[15,8,162,180],"grass-tuft":[11,8,170,180],"clover":[6,19,180,169],"mushroom-tan":[6,12,180,176],"grass-dry":[6,11,180,177],"hedge-green":[6,42,180,146],"hedge-frost":[6,48,180,140],"cave-moss":[6,29,180,159],"cave-snow":[6,27,180,161],"cave-sand":[6,26,180,162],"cave-basalt":[6,24,180,164]};
const api={photoMode:()=>photoEnabled,setPhotoMode,photoAtlas,CELL,SHEETS,lookup,url,enabled,ready,choose,obstacle,variant,draw,glow,lamp,animal};
root.MWWorldArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
