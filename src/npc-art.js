/* NPC appearance v1. A permanent identity is the seed, never a visit counter.
 * The original 15 template IDs and color tables are intentionally stable; future
 * expansions should introduce a new version instead of reordering them. */
(function(root){
'use strict';
const W=40,H=56;
const TEMPLATES=['villager-m','worker-m','farmer-m','villager-w','scholar-w','elder-villager-w','healer-w','healer-m','merchant-w','merchant-m','elder-m','elder-w','child-m','child-w','fisher-m','rival-kai','collector-bodo'];
const SHIRTS=['#386d9c','#4f875b','#774f9b','#ac6650','#a13f49','#43898c','#92733f','#c0973e','#5765a0','#536450','#80535c','#2e596a'];
const HAIRS=['#3a2b26','#a96038','#d3a65b','#77716c','#63442f','#241c29','#a34d30','#c3b4a1'];
const SKINS=['#efc6a0','#e2b893','#c99673','#a8754f','#f0c9a3','#8a5a3a'];
const fixed={
 bodo:{template:'collector-bodo',shirt:'#b68138',hair:'#796352',skin:'#e3bc95',native:true},
 kai:{template:'rival-kai',shirt:'#2457b2',hair:'#d3482d',skin:'#f0c8a0',native:true},
 ruben:{template:'elder-m',shirt:'#7a5b9a',hair:'#e8e4dc',skin:'#e2b893'},
 lina:{template:'healer-w',shirt:'#e8e1d4',hair:'#c0643f',skin:'#efc6a0'},
 mira:{template:'merchant-w',shirt:'#3f6f9e',hair:'#3a2b26',skin:'#c99673'},
 fynn:{template:'farmer-m',shirt:'#208a68',hair:'#783726',skin:'#bd7853'},
 tom:{template:'child-m',shirt:'#d9763f',hair:'#e1b65a',skin:'#f0c9a3'},
 jost:{template:'fisher-m',shirt:'#4f7d5c',hair:'#7a7a72',skin:'#d7a77f'}
};
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function unit(id,salt){let h=hash('weedmon-npc-v1|'+id+'|'+salt);h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296;}
const pick=(arr,id,salt)=>arr[Math.floor(unit(id,salt)*arr.length)];
function identity(n){if(n?.kind==='blackmarket')return 'vesper';if(n?.role==='collector')return 'bodo';if(n?.kind==='rival'||n?.role==='rival')return 'kai';return String(n?.key||n?.id||((n?.name||n?.leader||'npc')+'@'+(n?.x||0)+','+(n?.y||0)));}
function gender(n,id){
 const name=String(n?.name||n?.leader||'');
 if(n?.gender==='w'||n?.gender==='m')return n.gender;
 if(/\b(Heilerin|Händlerin|Bürgermeisterin|Arenaleiterin|Wanderin|Jägerin|Fischerin|Anglerin|Gärtnerin|Bergsteigerin|Elektrikerin|Forscherin|Feuerspuckerin|Kommandantin)\b/i.test(name))return 'w';
 if(/\b(Heiler|Händler|Bürgermeister|Arenaleiter|Bauer|Schmied|Hirte|Fischer|Nebelfürst|Wanderer)\b/i.test(name))return 'm';
 if(/\b(Mara|Lotte|Greta|Hanna|Ida|Mira|Wila|Fenja|Rike|Nele|Senta|Edda|Hilde|Frieda|Ottilie)\b/i.test(name))return 'w';
 if(/\b(Arno|Nils|Theo|Ole|Sven|Jon|Bruno|Kurt|Paul|Hagen|Gustav|Konrad|Walter)\b/i.test(name))return 'm';
 return unit(id,1)<.5?'w':'m';
}
function profile(n){
 const id=identity(n),f=Object.prototype.hasOwnProperty.call(fixed,id)?fixed[id]:null;if(f)return {id,...f,small:id==='tom'};
 const g=gender(n,id),role=n?.role||n?.kind||'villager',small=String(n?.name)==='Kind'||(!!n?.small&&!n?.role);
 let template;
 if(role==='healer')template='healer-'+g;
 else if(role==='merchant'||role==='blackmarket')template='merchant-'+g;
 else if(role==='elder'||role==='morgrim')template='elder-'+g;
 else if(small)template='child-'+g;
 else if(/Fischer/i.test(n?.name||'')&&g==='m')template='fisher-m';
 else if(role==='commander')template='scholar-w';
 else if(role==='grunt')template=pick(['worker-m','villager-m','villager-w'],id,2);
 else if(role==='arena'||role==='road'||role==='trainer')template=pick(g==='w'?['villager-w','scholar-w']:['villager-m','worker-m'],id,2);
 else template=pick(g==='w'?['villager-w','scholar-w','elder-villager-w']:['villager-m','worker-m','farmer-m'],id,2);
 const elder=template.startsWith('elder')||template==='fisher-m',villain=['grunt','commander','morgrim'].includes(role);
 let shirt=role==='healer'?'#e8e1d4':villain?(role==='commander'?'#735296':'#40334f'):pick(role==='merchant'?['#386d9c','#71583a','#4c826a','#80535c']:SHIRTS,id,3);
 if(role==='arena'&&/^#[a-f0-9]{6}$/i.test(n?.pal?.shirt||''))shirt=n.pal.shirt;
 if(role==='blackmarket')return {id,template:'merchant-m',shirt:'#252238',hair:'#332641',skin:'#a98b78',small:false};
 return {id,template,shirt,hair:elder?pick(['#77716c','#c3b4a1','#e2e0d9'],id,4):pick(HAIRS,id,4),skin:pick(SKINS,id,5),small};
}
function signature(p){return [p.template,p.shirt,p.hair,p.skin].join('|');}
const rgb=v=>[parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16)];
function tintPixel(r,g,b,target,mid){
 // Keep the source luminance contrast while applying a different base color.
 const intensity=(r*.299+g*.587+b*.114)/mid;
 return target.map(v=>Math.max(0,Math.min(255,Math.round(v*intensity))));
}
function recolor(d,p){
 const a=d.data,shirt=rgb(p.shirt),hair=rgb(p.hair),skin=rgb(p.skin);
 for(let i=0;i<a.length;i+=4){
  if(!a[i+3])continue;
  const r=a[i],g=a[i+1],b=a[i+2],x=(i/4)%W,y=Math.floor(i/4/W)%H;
  let c=null;
  // Saturated blue cloth is intentionally keyed in the source art. Preserve
  // neutral outlines, gold buckles, bags and role-specific white uniforms.
  if(b>r*1.17&&b>g*1.08&&b-r>28)c=tintPixel(r,g,b,shirt,96);
  else if(y<25&&r>g*1.045&&g>b*1.03&&(r<155||(y<14&&r<205))&&r>36&&r-b>15)c=tintPixel(r,g,b,hair,82);
  else if(((y>=12&&y<=28)||(y>=29&&y<=43&&(x<13||x>26)))&&r>139&&g>75&&r>g&&g>b*1.06&&r-b>35)c=tintPixel(r,g,b,skin,179);
  if(c){a[i]=c[0];a[i+1]=c[1];a[i+2]=c[2];}
 }
 return d;
}
const sources=new Map(),variants=new Map(),pendingPortraits=new Map();
function source(template){
 if(!sources.has(template)&&typeof Image!=='undefined'){
  const img=new Image(),record={img,status:'loading'};sources.set(template,record);
  img.onload=()=>{record.status='ready';flushPortraits(template);};
  img.onerror=()=>{record.status='failed';flushPortraits(template);};
  img.src='assets/npcs/'+template+'.png';
  if(img.complete&&img.naturalWidth===W)record.status='ready';
 }
 return sources.get(template);
}
function getArt(p){
 const key=signature(p),prev=variants.get(key);
 if(prev){variants.delete(key);variants.set(key,prev);return prev;}
 const src=source(p.template);if(!src||src.status!=='ready'||!src.img.naturalWidth)return null;
 // Kai has deliberately authored colours and a unique silhouette, not a
 // randomly tinted trainer template. Use the same sheet in all chapters.
 if(p.native)return src.img;
 try{
  const c=document.createElement('canvas');c.width=W;c.height=H*3;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.drawImage(src.img,0,0,W,H*3);ctx.putImageData(recolor(ctx.getImageData(0,0,W,H*3),p),0,0);
  variants.set(key,c);if(variants.size>160)variants.delete(variants.keys().next().value);
  return c;
 }catch{return src.img;}
}
function draw(ctx,n,x,y,dir='down'){
 const p=profile(n),art=getArt(p),src=source(p.template);
 if(!art)return !!src&&src.status==='loading'; // do not show a different character while loading
 const h=p.small?23:28,w=p.small?16:20,row=dir==='up'?1:dir==='left'||dir==='right'?2:0;
 ctx.fillStyle='#00000033';ctx.fillRect(Math.round(x-6),Math.round(y-2),12,4);
 ctx.save();ctx.translate(Math.round(x),Math.round(y+1));if(dir==='right')ctx.scale(-1,1);
 ctx.drawImage(art,0,row*H,W,H,-w/2,-h,w,h);ctx.restore();return true;
}
function paintPortrait(p,token){
 if(typeof document==='undefined'||typeof document.querySelectorAll!=='function')return;
 const art=getArt(p);if(!art){if(source(p.template)?.status==='loading')pendingPortraits.set(token,p);return;}
 for(const c of document.querySelectorAll('[data-npc-art="'+token+'"]')){const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,W,H);ctx.drawImage(art,0,0,W,H,0,0,W,H);}
}
function flushPortraits(template){
 for(const [token,p] of pendingPortraits){if(p.template!==template)continue;pendingPortraits.delete(token);paintPortrait(p,token);}
}
function portrait(n){
 const p=profile(n),token=hash(signature(p)).toString(16);
 if(typeof document!=='undefined'&&typeof document.querySelectorAll==='function')Promise.resolve().then(()=>paintPortrait(p,token));
 return '<canvas class="npc-art-face" width="'+W+'" height="'+H+'" data-npc-art="'+token+'" aria-hidden="true"></canvas>';
}
// Small shared assets; preload once so the first encounter rarely waits.
if(typeof document!=='undefined'&&typeof Image!=='undefined')for(const t of TEMPLATES)source(t);
const api={TEMPLATES,profile,signature,recolor,draw,portrait,identity};
root.MWNpcArt=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);

