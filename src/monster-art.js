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
 const restored47=["mw519","mw520","mw521","mw522","mw523","mw524","mw525","mw526","mw527","mw528","mw529","mw530","mw531","mw532","mw533","mw534","mw535","mw536","mw537","mw538","mw539","mw540","mw541","mw542","mw543","mw544","mw545","mw546","mw547","mw548","mw549","mw550","mw551","mw552","mw553","mw554","mw555","mw556","mw557","mw558","mw559","mw560","mw561","mw562","mw563","mw564","mw565","mw566","mw567","mw568","mw569","mw570","mw571","mw572","mw573","mw574","mw575","mw576","mw577","mw578","mw579","mw580","mw581","mw582","mw583","mw584","mw585","mw586","mw587","mw588","mw589","mw590","mw591","mw592","mw593","mw594","mw595","mw596","mw597","mw598","mw599","mw600","mw601","mw602","mw603","mw604","mw605","mw606","mw607","mw608","mw609","mw610","mw611","mw612","mw613","mw614","mw615","mw616","mw617","mw618","mw619","mw620","mw621","mw622","mw623","mw624","mw625","mw626","mw627","mw628","mw629","mw630","mw631","mw632","mw633","mw634","mw635","mw636","mw637","mw638","mw639","mw640","mw641","mw642","mw643","mw644","mw645","mw646","mw647","mw648","mw649","mw650","mx0002","mx0003","mx0004","mx0005","mx0006","mx0007","mx0008","mx0009","mx0010","mx0011","mx0012","mx0013","mx0014","mx0015","mx0016","mx0017","mx0018","mx0019","mx0020","mx0021","mx0022","mx0023","mx0024","mx0025","mx0026","mx0027","mx0028","mx0029","mx0030","mx0031","mx0032","mx0033","mx0034","mx0035","mx0036","mx0037","mx0038","mx0039","mx0040","mx0041","mx0042","mx0043","mx0044","mx0045","mx0046","mx0047","mx0048","mx0049","mx0050","mx0051","mx0052","mx0053","mx0054","mx0055","mx0056","mx0057","mx0058","mx0059","mx0060","mx0061","mx0062","mx0063","mx0064","mx0065","mx0066","mx0067","mx0068","mx0069"];
 restored47.forEach((id,i)=>slots.set(id,Object.freeze({sheet:47+Math.floor(i/25),tile:i%25})));
 const restored55=["mx0070","mx0071","mx0072","mx0073","mx0074","mx0075","mx0076","mx0077","mx0078","mx0079","mx0080","mx0081","mx0082","mx0083","mx0084","mx0085","mx0086","mx0087","mx0088","mx0089","mx0090","mx0091","mx0092","mx0093","mx0094","mx0095","mx0096","mx0097","mx0098","mx0099","mx0100","mx0102","mx0103","mx0104","mx0105","mx0106","mx0107","mx0108","mx0109","mx0110","mx0111","mx0112","mx0113","mx0114","mx0115","mx0116","mx0117","mx0118","mx0119","mx0120","mx0121","mx0122","mx0123","mx0124","mx0125","mx0126","mx0127","mx0128","mx0129","mx0130","mx0131","mx0132","mx0133","mx0134","mx0135","mx0136","mx0137","mx0138","mx0139","mx0140","mx0141","mx0142","mx0143","mx0144","mx0145","mx0146","mx0147","mx0148","mx0149","mx0150","mx0151","mx0152","mx0153","mx0154","mx0155","mx0156","mx0157","mx0158","mx0159","mx0160","mx0161","mx0162","mx0163","mx0164","mx0165","mx0166","mx0167","mx0168","mx0169","mx0170","mx0171","mx0172","mx0173","mx0174","mx0175","mx0176","mx0177","mx0178","mx0179","mx0180","mx0181","mx0182","mx0183","mx0184","mx0185","mx0186","mx0187","mx0188","mx0189","mx0190","mx0191","mx0192","mx0193","mx0194","mx0195","mx0196","mx0197","mx0198","mx0199","mx0200","mx0202","mx0203","mx0204","mx0205","mx0206","mx0207","mx0208","mx0209","mx0210","mx0211","mx0212","mx0213","mx0214","mx0215","mx0216","mx0217","mx0218","mx0219","mx0220","mx0221","mx0222","mx0223","mx0224","mx0225","mx0226","mx0227","mx0228","mx0229","mx0230","mx0231","mx0232","mx0233","mx0234","mx0235","mx0236","mx0237","mx0238","mx0239","mx0240","mx0241","mx0242","mx0243","mx0244","mx0245","mx0246","mx0247","mx0248","mx0249","mx0250","mx0251","mx0252","mx0253","mx0254","mx0255","mx0256","mx0257","mx0258","mx0259","mx0260","mx0261","mx0262","mx0263","mx0264","mx0265","mx0266","mx0267","mx0268","mx0269","mx0270","mx0271"];
 restored55.forEach((id,i)=>slots.set(id,Object.freeze({sheet:55+Math.floor(i/25),tile:i%25})));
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
