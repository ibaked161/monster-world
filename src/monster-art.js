/* Lazy shared sprite sheets for the expansion; original sprite URLs are unchanged. */
(function(root){
 const sheets=new Map(),canvases=new Map(),urls=new Map();
 const blank='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
 const spec=id=>root.MWMonsters.SPECIES[id];
 function remember(map,key,value,max){if(map.has(key))map.delete(key);map.set(key,value);if(map.size>max)map.delete(map.keys().next().value);return value}
 function sheet(index){
  if(sheets.has(index))return sheets.get(index);
  const img=new Image();sheets.set(index,img);
  img.onload=()=>{for(const node of document.querySelectorAll?.('img[data-monster-art]')||[]){const id=node.getAttribute('data-monster-art');if(spec(id)?.atlas===index){const u=url(id);if(u!==blank)node.src=u;}}};
  img.onerror=()=>{sheets.delete(index)};
  img.src='assets/monster-atlases/exp-'+index+'.png'+(index>=28&&index<=32?'?v=frontier-art-2':'');return img;
 }
 function canvas(id){
  const s=spec(id);if(s?.atlas===undefined)return null;
  if(canvases.has(id))return remember(canvases,id,canvases.get(id),256);
  const img=sheet(s.atlas);if(!img.complete||img.naturalWidth!==960)return null;
  const c=document.createElement('canvas');c.width=c.height=96;
  c.getContext('2d').drawImage(img,s.tile%10*96,Math.floor(s.tile/10)*96,96,96,0,0,96,96);
  return remember(canvases,id,c,256);
 }
 function url(id){
  if(spec(id)?.atlas===undefined)return 'assets/monsters/'+id+'.png';
  if(urls.has(id))return remember(urls,id,urls.get(id),512);
  const c=canvas(id);return c?remember(urls,id,c.toDataURL('image/png'),512):blank;
 }
 function attrs(id){return 'src="'+url(id)+'"'+(spec(id)?.atlas!==undefined?' data-monster-art="'+id+'"':'')}
 root.MWMonsterArt={canvas,url,attrs};
})(typeof globalThis!=='undefined'?globalThis:this);
