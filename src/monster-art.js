/* Lightweight world sprites and lazily loaded 192px detail art. */
(function(root){
 const sheets=new Map(),canvases=new Map(),urls=new Map();
 const hdSheets=new Map(),hdUrls=new Map(),hdFailed=new Set();
 const hdIds=[...Array.from({length:500},(_,i)=>'mx'+String(1827+i).padStart(4,'0')),...Array.from({length:100},(_,i)=>'mx'+String(701+i).padStart(4,'0')),...["mx1704","mx1705","mx1706","mx1734","mx1735","mx1736","mx1674","mx1675","mx1676","mx0975","mx1054","mx1108","mx1116","mx1134","mx1148","mx1165","mx1184","mx1190","mx1019","mx1057","mx1064","mx1068","mx0903","mx0910","mx0943"],...["leafenn","hainfenn","glutling","glutdrak","blubbi","blubbon","mw280","mw290"]];
 const slots=new Map(hdIds.map((id,i)=>[id,Object.freeze({sheet:Math.floor(i/25),tile:i%25})]));
 const restored26=["mooskrabb","zitterigel","wellenhai","kaiserpingeis","raureiffuchs","donnerrabe","kristallgreif","hornkaefer","mw232","mw316","mx0001","mx0101","mx0201","mx0301","mx0401","mx0602","mx0801","mx1402","mx1701","mx2327"];
 restored26.forEach((id,i)=>slots.set(id,Object.freeze({sheet:26+Math.floor(i/25),tile:i%25})));
 const restored27=["honigwirr","honigfuerstin","pilzknirps","pilzmeister","daemmerflaum","minzhopp","glimmraupe","funkenfalter","donnerigel","wolkenschaf","teichkroet","schleimschneck","rankennatter","kieselkatz","felsbrock","sturmfalke","glutferkel","glutkeiler","flockenrobbe","gletscherrobbe","schattling","mondflatter","flossling","sumpflurch","pingeis","kristallis","kaktling","eichhorni","rindenbaer","florelle","sandskorp","felsbock","maulwurz","magmolch","irrlicht","sturmling","laternfisch","schattenflaum","knospling","rosenwacht","kleeotter","kleehain","zapfenzwerg","tannengroll","orchidechse","birkengeist","beerenmops","farnwiesel","aschefloh","ascheklaue","funkenmarder","brandmarder","kohlenkrabbe","schmelzkrabbe","sonnenskink","glutgeier","ofenmaus","fackelfant","tropfenkoala","flutkoala","perlnudel","perlwyrm","muschelkind","riffpanzer","quellpanda","schaumrochen","seifenqualle","schilfente","seidenpunkt","seidenschwinge","lackameise","panzerameise","blattzikade","chorzikade","glanzlibelle","tropfenspinne","bernsteinlaus","moosmantis","granithamster","granitkoloss","kieselschuppe","basaltwall","quarzkitz","quarzgeweih","sandgolem","obsidianeule","marmormaul","dornfossil","windspatz","wirbelfeder","wolkendachs","himmelsdachs","papierdrache","fahnenwyrm","mondkauz","segelmaki","nimbusgeist","luftkrake","voltmaus","voltknall"];
 restored27.forEach((id,i)=>slots.set(id,Object.freeze({sheet:27+Math.floor(i/25),tile:i%25})));
 const restored31=["spulenmolch","induktivyrm","stromhase","blitzlaeufer","lampenfrosch","funkenkoi","akkuwicht","magnetkrabb","schneemaus","frostnager","eissprotte","schollenwyrm","frostluchs","gletscherluchs","hagelhirsch","polarmotte","reifpanda","eiskiesel","sumpfknolle","morastwacht","moorlampion","moorkron","korallich","korallenhain","algenhund","nebelpilz","wuestenrose","glowfarn","sternwelpe","kosmowacht","prismagreif","mondhorn","nachtgalopp","sonnenphoenix","felswyvern","polarwyrm","mw151","mw152","mw153","mw154","mw155","mw156","mw157","mw158","mw159","mw160","mw161","mw162","mw163","mw164","mw165","mw166","mw167","mw168","mw169","mw170","mw171","mw172","mw173","mw174","mw175","mw176","mw177","mw178","mw179","mw180","mw181","mw182","mw183","mw184","mw185","mw186","mw187","mw188","mw189","mw190","mw191","mw192","mw193","mw194","mw195","mw196","mw197","mw198","mw199","mw200","mw201","mw202","mw203","mw204","mw205","mw206","mw207","mw208","mw209","mw210","mw211","mw212","mw213","mw214"];
 restored31.forEach((id,i)=>slots.set(id,Object.freeze({sheet:31+Math.floor(i/25),tile:i%25})));
 const restored35=["mw215","mw216","mw217","mw218","mw219","mw220","mw221","mw222","mw223","mw224","mw225","mw226","mw227","mw228","mw229","mw230","mw231","mw233","mw234","mw235","mw236","mw237","mw238","mw239","mw240","mw241","mw242","mw243","mw244","mw245","mw246","mw247","mw248","mw249","mw250","mw251","mw252","mw253","mw254","mw255","mw256","mw257","mw258","mw259","mw260","mw261","mw262","mw263","mw264","mw265","mw266","mw267","mw268","mw269","mw270","mw271","mw272","mw273","mw274","mw275","mw276","mw277","mw278","mw279","mw281","mw282","mw283","mw284","mw285","mw286","mw287","mw288","mw289","mw291","mw292","mw293","mw294","mw295","mw296","mw297","mw298","mw299","mw300","mw301","mw302","mw303","mw304","mw305","mw306","mw307","mw308","mw309","mw310","mw311","mw312","mw313","mw314","mw315","mw317","mw318"];
 restored35.forEach((id,i)=>slots.set(id,Object.freeze({sheet:35+Math.floor(i/25),tile:i%25})));
 const restored39=["mw319","mw320","mw321","mw322","mw323","mw324","mw325","mw326","mw327","mw328","mw329","mw330","mw331","mw332","mw333","mw334","mw335","mw336","mw337","mw338","mw339","mw340","mw341","mw342","mw343","mw344","mw345","mw346","mw347","mw348","mw349","mw350","mw351","mw352","mw353","mw354","mw355","mw356","mw357","mw358","mw359","mw360","mw361","mw362","mw363","mw364","mw365","mw366","mw367","mw368","mw369","mw370","mw371","mw372","mw373","mw374","mw375","mw376","mw377","mw378","mw379","mw380","mw381","mw382","mw383","mw384","mw385","mw386","mw387","mw388","mw389","mw390","mw391","mw392","mw393","mw394","mw395","mw396","mw397","mw398","mw399","mw400","mw401","mw402","mw403","mw404","mw405","mw406","mw407","mw408","mw409","mw410","mw411","mw412","mw413","mw414","mw415","mw416","mw417","mw418","mw419","mw420","mw421","mw422","mw423","mw424","mw425","mw426","mw427","mw428","mw429","mw430","mw431","mw432","mw433","mw434","mw435","mw436","mw437","mw438","mw439","mw440","mw441","mw442","mw443","mw444","mw445","mw446","mw447","mw448","mw449","mw450","mw451","mw452","mw453","mw454","mw455","mw456","mw457","mw458","mw459","mw460","mw461","mw462","mw463","mw464","mw465","mw466","mw467","mw468","mw469","mw470","mw471","mw472","mw473","mw474","mw475","mw476","mw477","mw478","mw479","mw480","mw481","mw482","mw483","mw484","mw485","mw486","mw487","mw488","mw489","mw490","mw491","mw492","mw493","mw494","mw495","mw496","mw497","mw498","mw499","mw500","mw501","mw502","mw503","mw504","mw505","mw506","mw507","mw508","mw509","mw510","mw511","mw512","mw513","mw514","mw515","mw516","mw517","mw518"];
 restored39.forEach((id,i)=>slots.set(id,Object.freeze({sheet:39+Math.floor(i/25),tile:i%25})));
 const blank='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
 const spec=id=>root.MWMonsters.SPECIES[id];
 const hdSlot=id=>slots.get(id)||null;
 function remember(map,key,value,max){if(map.has(key))map.delete(key);map.set(key,value);if(map.size>max)map.delete(map.keys().next().value);return value}
 function setNode(node,id,hd){const high=hd?hdUrl(id):null;const u=high||url(id);if(u!==blank&&node.src!==u)node.src=u;if(high)node.setAttribute?.('data-monster-art-hd-ready','1');}
 function sheet(index){
  if(sheets.has(index))return sheets.get(index);
  const img=new Image();sheets.set(index,img);
  img.onload=()=>{for(const node of document.querySelectorAll?.('img[data-monster-art]')||[]){const id=node.getAttribute('data-monster-art');if(spec(id)?.atlas===index)setNode(node,id,node.getAttribute('data-monster-art-hd')==='1');}};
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
 function cropHD(id,img){
  if(hdUrls.has(id))return remember(hdUrls,id,hdUrls.get(id),48);
  const slot=hdSlot(id);if(!slot||!img.complete||img.naturalWidth!==960||img.naturalHeight!==960)return null;
  try{const c=document.createElement('canvas');c.width=c.height=192;
   c.getContext('2d').drawImage(img,slot.tile%5*192,Math.floor(slot.tile/5)*192,192,192,0,0,192,192);
   const uri=c.toDataURL('image/png');return uri&&uri!=='data:,'?remember(hdUrls,id,uri,48):null;
  }catch{return null;}
 }
 function hdSheet(index){
  if(hdFailed.has(index))return null;
  if(hdSheets.has(index))return remember(hdSheets,index,hdSheets.get(index),5);
  const img=new Image();remember(hdSheets,index,img,5);
  img.onload=()=>{if(img.naturalWidth!==960||img.naturalHeight!==960){hdFailed.add(index);return;}
   for(const node of document.querySelectorAll?.('img[data-monster-art-hd="1"]')||[]){const id=node.getAttribute('data-monster-art');if(hdSlot(id)?.sheet!==index)continue;const u=cropHD(id,img);if(u){node.src=u;node.setAttribute?.('data-monster-art-hd-ready','1');}}
  };
  img.onerror=()=>{hdFailed.add(index);if(hdSheets.get(index)===img)hdSheets.delete(index);};
  img.src='assets/monster-hd/hd-'+String(index).padStart(2,'0')+'.webp?v=1';return img;
 }
 function hdUrl(id){
  if(hdUrls.has(id))return remember(hdUrls,id,hdUrls.get(id),48);
  const slot=hdSlot(id);if(!slot)return null;const img=hdSheet(slot.sheet);return img?cropHD(id,img):null;
 }
 function attrs(id,detail=false){
  const useHD=detail&&!!hdSlot(id),high=useHD?hdUrl(id):null;
  return 'src="'+(high||url(id))+'"'+(spec(id)?.atlas!==undefined||useHD?' data-monster-art="'+id+'"':'')+(useHD?' data-monster-art-hd="1"':'')+(high?' data-monster-art-hd-ready="1"':'');
 }
 root.MWMonsterArt={canvas,url,attrs,hdSlot};
})(typeof globalThis!=='undefined'?globalThis:this);
