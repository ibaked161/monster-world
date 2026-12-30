(() => {
'use strict';
const M=MWMonsters,$=id=>document.getElementById(id);
const overlay=$('monsterOverlay'),content=$('monsterContent');

const state=M.load(localStorage);
// Bisheriger Anführer rückt auf Platz 1 (Anführer = erster Platz im Team)
try{if(!localStorage.getItem('mw-leader-v1')){if(state.team.length&&state.team[0].id!==state.activeId&&state.team.some(m=>m.id===state.activeId&&m.hp>0))M.makeLeader(state,state.activeId);localStorage.setItem('mw-leader-v1','1');}}catch{}
const later=(fn,ms)=>setTimeout(fn,ms);
let battle=null,screen='',hooks={},menuTab='team',dexPick=null,bagItem=null,tomTip=0,jostTip=0,evolveQueue=[],evolveStep=null;
const setSave=()=>{checkMessages();M.save(state,localStorage);updateHUD();hooks.onChange?.();};
const heroName=()=>esc(state.hero?.name||'Abenteurer');
const name=id=>M.SPECIES[id].name,nm=mon=>M.monName(mon);
let nickEdit=null;
function nickBox(mon){return nickEdit===mon.id?'<div class="nick-edit"><input id="nickInput" maxlength="14" placeholder="'+esc(nm(mon))+'" value="'+esc(mon.nick||'')+'" autocomplete="off" enterkeyhint="done"><button data-action="nicksave" data-id="'+mon.id+'" class="primary-action">✓</button>'+(mon.nick?'<button data-action="nickclear" data-id="'+mon.id+'" title="Spitzname entfernen">↺</button>':'')+'<button data-action="nickcancel">✕</button></div>':'';}
function nickBtn(mon){return '<button class="nick-btn" data-action="nickedit" data-id="'+mon.id+'" title="Spitzname" aria-label="Spitzname geben">✏️</button>';}
function updateHUD(){
 $('teamToggle').textContent='Team '+state.team.length+'/'+M.MAX_TEAM;
 $('stoneCount').textContent='◆ '+state.stones;
 $('goldCount').textContent='🪙 '+state.gold;
 const q=M.questInfo(state),title=$('questTitle'),hint=$('monsterHint');
 if(!state.team.length){title.textContent='Entdecke Sonnenruh';hint.textContent='Wähle dein erstes Weedmon.';}
 else if(q.finished){title.textContent='Held von Sonnenruh';hint.textContent='Erkunde die Welt und fülle deinen Weedmon-Dex.';}
 else if(!q.accepted){title.textContent='Neue Aufgabe';hint.textContent='Sprich mit Ältester Ruben im Dorf (!).';}
 else if(q.complete){title.textContent=q.quest.title+' ✓';hint.textContent='Zurück zu Ruben für deine Belohnung!';}
 else{title.textContent=q.quest.title;hint.textContent=q.quest.goal+': '+q.progress+'/'+q.quest.need;}
}
const typeClass=type=>({Natur:'nature',Feuer:'fire',Wasser:'water',Insekt:'bug',Stein:'rock',Luft:'air',Elektro:'electric',Eis:'ice',Neutral:'neutral'}[type]||'neutral');
const holoTag=mon=>mon?.shiny?'<span class="rarity holo">✦ Holo</span>':'';
const rarity=(id,quiet)=>{const d=M.SPECIES[id];if(!d)return '';const [c,l]=d.mythical?['mythical','✧ Mythisch']:d.legendary?['legendary','✦ Legendär']:d.elite?['elite','◆ Elite']:d.meteorOnly?['cosmic','☄ Kosmisch']:d.rare?['rare','★ Selten']:(d.starter||M.SPECIES[d.from]?.starter||M.SPECIES[M.SPECIES[d.from]?.from]?.starter)?['starter','🌱 Starter']:M.evoStage(id)>=2?['rare','★ Selten']:M.evoStage(id)===1?['uncommon','◈ Ungewöhnlich']:['common','● Häufig'];if(quiet&&c==='common')return '';return '<span class="rarity '+c+'">'+l+'</span>';};
const badge=type=>'<span class="type '+typeClass(type)+'">'+type+'</span>';
function art(id,cls='',detail=false){return '<img class="monster-art '+cls+'" '+MWMonsterArt.attrs(id,detail)+' alt="'+name(id)+'">';}
function xpBar(mon){
 const need=M.threshold(mon.level),max=mon.level>=M.MAX_LEVEL,percent=max?100:Math.max(0,Math.min(100,Math.round(mon.xp/need*100)));
 return '<div class="xp-caption"><span>EP</span><span>'+(max?'Max. Level':mon.xp+' / '+need)+'</span></div><div class="xp-track" role="progressbar" aria-label="Erfahrung" aria-valuenow="'+mon.xp+'" aria-valuemax="'+need+'"><span style="width:'+percent+'%"></span></div>';
}
function hp(mon){
 const max=M.maxHP(mon.species,mon.level),percent=Math.round(mon.hp/max*100);
 return '<div class="hp-caption"><span>KP</span><span>'+mon.hp+' / '+max+'</span></div><div class="hp-track" role="progressbar" aria-label="Kraftpunkte" aria-valuenow="'+mon.hp+'" aria-valuemax="'+max+'"><span class="'+(percent<25?'low':percent<55?'medium':'')+'" style="width:'+percent+'%"></span></div>';
}
const closeBtn='<button class="close-dialog" data-action="close" aria-label="Schließen">✕</button>';
function heading(eyebrow,title,extra=''){return '<div class="dialog-heading"><div><p class="eyebrow">'+eyebrow+'</p><h2>'+title+'</h2></div>'+extra+'</div>';}
function show(next,html){content.classList.toggle('cards-dialog',next==='cards');screen=next;overlay.hidden=false;content.classList.toggle('battle-dialog',next==='battle');content.innerHTML=html;}
function close(){
 if(battle&&!battle.finishing)return;
 overlay.hidden=true;screen='';battle=null;
 hooks.onClose?.();
}
/* ---------- Healer travel ---------- */
function healerPlace(npc){
 if(npc.home){const b=npc.home.houses[0];return {key:npc.home.key,label:npc.home.label,x:b.door.x,y:b.door.y};}
 const b=MW.houses.find(h=>h.kind==='heal');return {key:'home',label:'Sonnenruh',x:b.door.x,y:b.door.y};
}
/* ---------- Kopfgeld-Brett ---------- */
function bountyPlace(town){
 return h=>{
  for(let k=0;k<12;k++){
   const a=((h>>>(k%20))%360+k*47)*Math.PI/180,d=35+((h>>>3)+k*13)%60;
   const x=Math.round(town.x+Math.cos(a)*d),y=Math.round(town.y+Math.sin(a)*d);
   if(MW.isCave(x,y)||MW.settlementAt(x,y)||!MW.walk(x,y)||MW.cell(x,y).object)continue;
   return {x,y,level:hooks.levelAt?.(x,y)||5};
  }
  return null;
 };
}
let lastOffers=[];
function rumorPlace(town){
 return h=>{
  for(let k=0;k<16;k++){
   const a=((h>>>(k%20))%360+k*53)*Math.PI/180,d=45+((h>>>5)+k*17)%70;
   const x=Math.round(town.x+Math.cos(a)*d),y=Math.round(town.y+Math.sin(a)*d);
   if(MW.isCave(x,y)||MW.settlementAt(x,y)||!MW.walk(x,y)||MW.cell(x,y).object)continue;
   return {x,y,level:hooks.levelAt?.(x,y)||10};
  }
  return null;
 };
}
const strHash=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
let pendingRumor=null;
function offerRumor(npc,greet){
 if(!npc.home||state.wins<1)return false;
 const r=M.rumorOffer(state,strHash(npc.id||npc.name),npc.home,rumorPlace(npc.home));if(!r)return false;
 const dx=r.x-npc.x,dy=r.y-npc.y,d=Math.hypot(dx,dy),dir=(dy<-d*.38?'nord':dy>d*.38?'süd':'')+(dx>d*.38?'ost':dx<-d*.38?'west':''),sp=M.SPECIES[r.species];
 const what=r.legendary?'ein <strong>legendäres</strong> Weedmon':'ein <strong>seltenes</strong> Weedmon';
 pendingRumor=r;talking=npc;
 dialog(npc,greet+' Psst … ich muss dir was erzählen! Vor Kurzem habe ich '+what+' gesehen – ich bin mir fast sicher, es war ein Weedmon namens <strong>'+esc(sp.name)+'</strong>! Etwa '+Math.round(d)+' m '+(dir?({nord:'nördlich',süd:'südlich',ost:'östlich',west:'westlich',nordost:'nordöstlich',nordwest:'nordwestlich',südost:'südöstlich',südwest:'südwestlich'})[dir]+' ':'')+'von hier. Beeil dich, lange bleibt es bestimmt nicht dort!',[['rumoryes','📍 Auf die Karte setzen',true],['close','Danke für den Tipp']]);
 return true;
}

function renderBoard(note){
 const npc=talking,here=healerPlace(npc),day=Math.floor(Date.now()/86400000);
 const offers=M.bountyOffers(state,here,day,bountyPlace(here)),pos=window.Game?.hero()||here;
 const dir=(x,y)=>{const dx=x-pos.x,dy=y-pos.y,d=Math.round(Math.hypot(dx,dy)),ns=dy<-d*0.38?'Nord':dy>d*0.38?'Süd':'',ew=dx>d*0.38?'ost':dx<-d*0.38?'west':'';const w=ns?ns+(ew||'en'):ew?ew[0].toUpperCase()+ew.slice(1)+'en':'';return d+' Felder'+(w?' im '+w:'');};
 const card=(b,active)=>'<article class="bounty-card'+(active?' active':'')+'">'+art(b.species)+'<div class="team-info"><strong>'+esc(b.title)+' <small>'+name(b.species)+' · Lv. '+b.level+'</small></strong><small>'+(active?'Aushang aus '+esc(b.town)+' · ':'')+dir(b.x,b.y)+'</small><small class="bounty-reward">🪙 '+b.reward+' Taler + '+M.ITEMS[b.item].name+'</small></div>'+(active?'<div class="team-actions"><button data-action="bountyway" data-id="'+esc(b.key)+'">🧭 Ziel</button><button data-action="bountydrop" data-id="'+esc(b.key)+'" aria-label="Auftrag zurückgeben">✕</button></div>':b.taken?'<span class="active-tag">Angenommen</span>':'<button class="primary-action" data-action="bountytake" data-id="'+esc(b.key)+'"'+(state.bounties.length>=M.BOUNTY_MAX?' disabled':'')+'>Annehmen</button>')+'</article>';
 lastOffers=offers;
 show('board',heading('📋 Kopfgeld-Brett',esc(here.label))+(note?'<p class="board-note">'+note+'</p>':'')+'<p class="dialog-sub">Gefährliche Weedmons treiben in der Gegend ihr Unwesen. Stelle sie im Kampf – besiegen oder fangen zählt. Jeden Tag gibt es neue Aushänge. Du kannst bis zu '+M.BOUNTY_MAX+' Aufträge gleichzeitig annehmen.</p>'+
  '<h3>Neue Aushänge</h3><div class="team-list">'+(offers.length?offers.map(b=>card(b,false)).join(''):'<p class="dialog-sub">Heute ist hier nichts mehr zu holen. Schau morgen wieder vorbei!</p>')+'</div>'+
  (state.bounties.length?'<h3>Deine Aufträge ('+state.bounties.length+'/'+M.BOUNTY_MAX+')</h3><div class="team-list">'+state.bounties.map(b=>card(b,true)).join('')+'</div>':'')+
  '<div class="talk-buttons"><button data-action="close" class="primary-action">Fertig</button></div>');
}
/* ---------- Fotografin Elli ---------- */
function photoDay(){return Math.floor(Date.now()/86400000);}
function renderPhotoJobs(note){
 const npc=homeNpc('elli'),jobs=M.photoJobs(state,photoDay()),photos=window.Phone?.recentPhotos?.()||[],dayStart=photoDay()*86400000;
 const fit=j=>photos.find(p=>p.t>=dayStart&&M.photoFits(j,p));
 const rows=jobs.map(j=>'<article class="bounty-card photo-job'+(j.done?' active':'')+'"><span class="item-icon">'+(j.kind==='species'?'🐾':j.kind==='type'?'🎨':'✨')+'</span><div class="team-info"><strong>Foto von '+esc(j.text)+'</strong><small class="bounty-reward">🪙 '+j.reward+' Taler + '+M.ITEMS[j.item].name+'</small></div>'+(j.done?'<span class="active-tag">Erledigt ✓</span>':fit(j)?'<button class="primary-action" data-action="photogive" data-id="'+esc(j.key)+'">Foto zeigen</button>':'<span class="active-tag">Noch kein Foto</span>')+'</article>').join('');
 talking=npc;
 show('photo',heading('📷 '+esc(npc.name),'Fotoaufträge',closeBtn)+'<div class="talk compact">'+face(npc)+'<div class="talk-box"><p>'+(note||'Ich mache ein Buch über die Weedmons unserer Welt! Bring mir heute diese Fotos. Mach sie mit der Kamera-App auf deinem Handy, nur Fotos von heute zählen. Wilde Weedmons bitte, keine Begleiter!')+'</p></div></div><div class="team-list">'+rows+'</div><p class="dialog-sub">Morgen habe ich neue Wünsche. Fotos zählen, wenn sie unter den letzten 9 in deinem Album sind.</p><div class="talk-buttons"><button data-action="photocam" class="primary-action">📸 Kamera öffnen</button><button data-action="close">Tschüss!</button></div>');
}
/* ---------- Weedmon-Box ---------- */
let boxSel=null,boxSwapMode=false,boxSort='new',boxType='all',boxConfirm=false;
function boxTile(mon,where){
 const sel=boxSel===mon.id,act=where==='team'&&state.team[0]===mon;
 return '<button class="box-tile'+(sel?' sel':'')+(boxSwapMode&&!sel?' target':'')+(mon.hp<=0?' ko':'')+'" data-action="boxpick" data-id="'+mon.id+'">'+art(mon.species,mon.shiny?'shiny':'')+'<span class="box-lv">'+(mon.shiny?'✦':'')+'Lv '+mon.level+'</span>'+(act?'<span class="box-crown" title="Anführer">👑</span>':'')+(mon.fav?'<span class="box-star">★</span>':'')+'</button>';
}
function boxDetail(){
 const f=boxSel!=null&&M.findMon(state,boxSel);if(!f){boxSel=null;return '<p class="dialog-sub box-hint">Tippe ein Weedmon an, um es anzusehen oder zu tauschen.</p>';}
 const mon=f.mon,data=M.SPECIES[mon.species],inTeam=f.where==='team',max=M.maxHP(mon.species,mon.level);
 if(boxConfirm)return '<div class="box-detail confirm"><p><strong>'+nm(mon)+' (Lv. '+mon.level+') wirklich freilassen?</strong><br>Es kehrt in die Wildnis zurück. Das kann man nicht rückgängig machen.</p><div class="talk-buttons"><button data-action="boxreleaseyes" class="danger">Ja, freilassen</button><button data-action="boxreleaseno" class="primary-action">Nein, behalten</button></div></div>';
 let btns='';
 if(boxSwapMode)btns='<p class="box-swaphint">⇄ Tippe jetzt '+(inTeam?'ein Weedmon aus der Box':'ein Team-Weedmon')+' zum Tauschen an.</p><button data-action="boxswapcancel">Abbrechen</button>';
 else if(inTeam)btns=(f.i>0?'<button data-action="boxlead">👑 Anführer</button>':'')+'<button data-action="boxmove" data-id="-1"'+(f.i===0?' disabled':'')+'>◀</button><button data-action="boxmove" data-id="1"'+(f.i===state.team.length-1?' disabled':'')+'>▶</button>'+(state.reserve.length?'<button data-action="boxswap">⇄ Tauschen</button>':'')+'<button data-action="boxdeposit"'+(state.team.length<=1?' disabled':'')+'>📦 In die Box</button><button data-action="boxrelease" class="danger"'+(state.team.length<=1?' disabled':'')+'>Freilassen</button>';
 else btns='<button data-action="boxwithdraw" class="primary-action"'+(state.team.length>=M.MAX_TEAM?' disabled':'')+'>＋ Ins Team</button><button data-action="boxswap">⇄ Tauschen</button><button data-action="boxrelease" class="danger">Freilassen</button>';
 return '<div class="box-detail">'+art(mon.species,mon.shiny?'shiny':'')+'<div class="team-info"><strong>'+(mon.shiny?'<span class="shiny-star">✦</span> ':'')+esc(nm(mon))+nickBtn(mon)+' <small>Lv. '+mon.level+(inTeam?(f.i===0?' · 👑 Anführer':' · im Team'):' · in der Box')+'</small></strong>'+nickBox(mon)+'<div class="stat-badges">'+badge(data.type)+rarity(mon.species)+holoTag(mon)+'</div><small>KP '+mon.hp+' / '+max+'</small>'+xpBar(mon)+friendLine(mon)+(!boxSwapMode&&!boxConfirm?masteryLine(mon):'')+'<small class="move-list">'+M.moves(mon).map(m=>(m.special?'💖 ':'')+m.name).join(' · ')+'</small>'+(!boxSwapMode&&!boxConfirm?attackButton(mon):'')+'</div></div><div class="box-btns">'+(boxSwapMode||boxConfirm?'':'<button data-action="boxfav" class="fav-btn'+(mon.fav?' on':'')+'">'+(mon.fav?'★ Favorit':'☆ Favorit')+'</button>')+btns+'</div>';
}
function renderBox(note){
 const types=[...new Set(state.reserve.map(m=>M.SPECIES[m.species].type))].sort();
 const shinyN=state.team.filter(m=>m.shiny).length+state.reserve.filter(m=>m.shiny).length;
 if(boxType!=='all'&&!(boxType==='fav'?state.reserve.some(m=>m.fav):boxType==='shiny'?shinyN>0:types.includes(boxType)))boxType='all';
 let list=state.reserve.filter(m=>boxType==='all'||(boxType==='fav'?m.fav:boxType==='shiny'?m.shiny:M.SPECIES[m.species].type===boxType));
 if(boxSort==='level')list=[...list].sort((a,b)=>b.level-a.level);
 else if(boxSort==='name')list=[...list].sort((a,b)=>name(a.species).localeCompare(name(b.species),'de')||b.level-a.level);
 else if(boxSort==='type')list=[...list].sort((a,b)=>M.SPECIES[a.species].type.localeCompare(M.SPECIES[b.species].type)||name(a.species).localeCompare(name(b.species),'de')||b.level-a.level);
 const sorts=[['new','Neueste'],['level','Level'],['name','Name'],['type','Typ']];
 const team='<div class="box-team">'+state.team.map(m=>boxTile(m,'team')).join('')+Array.from({length:M.MAX_TEAM-state.team.length},()=>'<span class="box-tile empty"></span>').join('')+'</div>';
 const box=state.reserve.length?'<div class="box-tools"><div class="box-sorts">'+sorts.map(([k,l])=>'<button data-action="boxsort" data-id="'+k+'" class="'+(boxSort===k?'on':'')+'">'+l+'</button>').join('')+'</div>'+(types.length>1||state.reserve.some(m=>m.fav)||shinyN?'<div class="box-sorts types"><button data-action="boxtype" data-id="all" class="'+(boxType==='all'?'on':'')+'">Alle</button>'+(state.reserve.some(m=>m.fav)?'<button data-action="boxtype" data-id="fav" class="'+(boxType==='fav'?'on':'')+'">★ Favoriten</button>':'')+(shinyN?'<button data-action="boxtype" data-id="shiny" class="shiny-tab '+(boxType==='shiny'?'on':'')+'">✦ Holos ('+shinyN+')</button>':'')+types.map(t=>'<button data-action="boxtype" data-id="'+t+'" class="'+(boxType===t?'on':'')+'">'+t+'</button>').join('')+'</div>':'')+'</div>'+(boxType==='shiny'?'<p class="dialog-sub">✦ '+shinyN+' Holo-Weedmons'+(state.team.some(m=>m.shiny)?' – davon '+state.team.filter(m=>m.shiny).length+' im Team (oben)':'')+'</p>':'')+'<div class="box-grid">'+[...list.filter(m=>m.fav),...list.filter(m=>!m.fav)].map(m=>boxTile(m,'reserve')).join('')+'</div>':'<p class="dialog-sub">Deine Box ist noch leer. Gefangene Weedmons landen hier, wenn dein Team voll ist.</p>';
 show('box',heading('📦 Weedmon-Box',state.team.length+state.reserve.length+' Weedmons · '+state.caught.length+' Arten',closeBtn)+(note?'<p class="board-note">'+note+'</p>':'')+'<h3>Team ('+state.team.length+'/'+M.MAX_TEAM+')</h3>'+team+boxDetail()+'<h3>Box ('+state.reserve.length+')</h3>'+box);
}
function boxAction(action,id){
 const sel=boxSel,mon=sel!=null&&M.findMon(state,sel);let note='';
 if(action==='boxpick'){const pid=Number(id);
  if(boxSwapMode&&mon&&pid!==sel){const other=M.findMon(state,pid);if(other&&other.where!==mon.where){M.boxSwap(state,sel,pid);setSave();note=nm(other.mon)+' und '+nm(mon.mon)+' haben die Plätze getauscht.';boxSel=pid;}else note='Wähle ein Weedmon aus der anderen Gruppe.';boxSwapMode=false;}
  else{boxSel=sel===pid?null:pid;boxSwapMode=false;}
  boxConfirm=false;
 }
 else if(action==='boxsort')boxSort=id;
 else if(action==='boxtype')boxType=id;
 else if(!mon)return renderBox();
 else if(action==='boxlead'){if(M.makeLeader(state,sel)){setSave();note=nm(mon.mon)+' ist jetzt Anführer auf Platz 1 und kämpft als Erstes.';}}
 else if(action==='boxfav'){M.toggleFav(state,sel);setSave();}
 else if(action==='boxmove'){if(M.boxMove(state,sel,Number(id)))setSave();}
 else if(action==='boxswap')boxSwapMode=true;
 else if(action==='boxswapcancel')boxSwapMode=false;
 else if(action==='boxdeposit'){if(M.boxDeposit(state,sel)){setSave();note=nm(mon.mon)+' ist jetzt in der Box.';}}
 else if(action==='boxwithdraw'){if(M.boxWithdraw(state,sel)){setSave();note=nm(mon.mon)+' ist jetzt in deinem Team.';}}
 else if(action==='boxrelease')boxConfirm=true;
 else if(action==='boxreleaseno')boxConfirm=false;
 else if(action==='boxreleaseyes'){boxConfirm=false;if(M.boxRelease(state,sel)){setSave();note=nm(mon.mon)+' ist zurück in die Wildnis gelaufen. Mach\'s gut!';boxSel=null;}}
 renderBox(note);
}
function renderTravel(){
 const npc=talking,here=healerPlace(npc),pos=window.Game?.hero()||here;
 const list=state.healers.filter(h=>h.key!==here.key).map(h=>({...h,d:Math.round(Math.hypot(h.x-pos.x,h.y-pos.y))})).sort((a,b)=>a.d-b.d);
 show('talk','<div class="talk">'+face(npc)+'<div class="talk-box"><p class="eyebrow">'+esc(npc.name)+'</p><p>Wohin soll es gehen? Ich schicke dich direkt ins Heilhaus dort.</p></div></div><div class="travel-list">'+list.map(h=>'<button data-action="goto" data-id="'+esc(h.key)+'"><strong>'+esc(h.label)+'</strong><small>'+(()=>{const [a,b]=M.wildLevelRange(MW,h.x,h.y);return '<span class="lv-range">Lv '+a+'–'+b+'</span> · ';})()+h.d+' m</small></button>').join('')+'</div><div class="talk-buttons"><button data-action="close">Doch nicht</button></div>');
}
/* ---------- Messages ---------- */
function checkMessages(){
 if(!state.hero)return;
 if(state.team.length){const got=M.unlockAchievements(state);if(got.length)later(()=>hooks.say?.('⭐ Erfolg: '+got.map(a=>a.name).join(', ')+' (+'+got.reduce((n,a)=>n+a.reward,0)+' Taler)'),got.length?400:0);}
 const n=heroName(),q=M.questInfo(state),caught=state.stats.catches,species=state.caught.length,fights=M.sum(state.fought);
 if(state.team.length)M.message(state,'welcome','Ältester Ruben','Willkommen in Sonnenruh!','Hallo '+n+'! Schön, dass du da bist. Komm in der Dorfmitte bei mir vorbei, ich habe eine Aufgabe für dich. Über meinem Kopf siehst du ein „!“.');
 // Hauptaufgaben kommen als ⭐-Nachricht (storyEnsure); alte doppelte „Aufgabe:“-Nachrichten entfernen
 state.messages=state.messages.filter(m=>!/^qa\d+$/.test(m.id));
 if(!q.finished&&q.complete)M.message(state,'qc'+q.index,'Ältester Ruben','Geschafft: '+q.quest.title,'Großartig, '+n+'! Du hast „'+q.quest.title+'“ erledigt. Komm zu mir nach Sonnenruh und hol dir deine Belohnung ab!');
 if(caught>=1)M.message(state,'c1','Tom','Dein erster Fang!','Wow, '+n+'! Du hast dein erstes Weedmon gefangen! Ich habe erst zwei. Wollen wir mal tauschen? 😄');
 if(caught>=10)M.message(state,'c10','Tom','10 Fänge!','Zehn gefangene Weedmons! Schau mal in die Rangliste auf deinem Handy, du holst langsam die Profis ein!');
 if(species>=10)M.message(state,'s10','Händlerin Mira','Sammlerin des Monats','Zehn verschiedene Arten! Wenn du Supersteine brauchst: Ich habe immer welche auf Lager.');
 if(fights>=25)M.message(state,'f25','Fischer Jost','Erfahrene Kämpferin'.replace('Kämpferin',state.hero.gender==='w'?'Kämpferin':'Kämpfer'),'25 Kämpfe schon! Weiter weg von Sonnenruh werden die Weedmons stärker. Nimm genug Heiltränke mit.');
 if(state.stats.evolutions>=1)M.message(state,'evo1','Heilerin Lina','Eine Entwicklung!','Ich habe gehört, eines deiner Weedmons hat sich entwickelt! Bring es ruhig mal zum Durchchecken vorbei.');
 if(state.visited.length>=1)M.message(state,'v1','Fischer Jost','Erste Reise','Du warst schon in einem fremden Ort! In der Karten-App kannst du bekannte Orte als Ziel setzen. Ein Pfeil zeigt dir dann den Weg.');
 if(state.wins>=3)M.message(state,'jostrod','Fischer Jost','Komm mal zum Fluss','Ich stehe am Silberfluss östlich vom Dorf. Ich hätte da etwas, das dir gefallen könnte …');
 if(M.badgeCount(state)>=M.MARKET_BADGES)M.message(state,'market-tip','Unbekannt','Ein Geschäft im Schatten','Du hast genug Orden. Suche Vesper nach 20 Uhr in der Gasse östlich von Fotografin Ellis Platz in Sonnenruh. Auch in einigen Städten gibt es nachts einen Schwarzmarkt. Die Angebote wechseln jede Nacht.');
 if(state.wins>=8)M.message(state,'arena','Ältester Ruben','Arenen in den Städten','In jeder Stadt gibt es eine Arena mit einem Arenaleiter. Jeder kämpft mit einem bestimmten Typ. Besiegst du ihn, bekommst du einen Orden. Bärenburg im Osten und Silberbrück im Norden sind ganz in der Nähe!');
 {const sid=M.storyEnsure(state),sp=sid&&M.questProgress(state,sid);if(sp&&sp.done&&!state.flags.includes('told'+sid)){state.flags.push('told'+sid);later(()=>hooks.say?.('⭐ Hauptaufgabe erfüllt! Antworte Ruben im Handy mit „Erledigt“ oder geh zu ihm.'),700);}}
 if(M.rumorsExpire(state))hooks.say?.('Ein Gerücht ist verflogen – das seltene Weedmon ist weitergezogen.');
 if(state.wins>=1){M.mqEnsure(state);const p=M.mqProgress(state);if(p&&p.done&&!state.mquest.told){state.mquest.told=true;later(()=>hooks.say?.('📋 Auftrag erledigt! Antworte '+state.mquest.from+' im Handy mit „Erledigt“.'),900);}
  for(const q of state.sideQuests)if(!q.told&&M.questProgress(state,q.id)?.done){q.told=true;later(()=>hooks.say?.('📌 Bitte von '+q.from+' erfüllt! Antworte im Handy mit „Erledigt“.'),1300);}}
 if(state.opened.length>=1)M.message(state,'o1','Tom','Schatz gefunden?!','Ist das wahr, du hast eine Schatztruhe in einer Höhle gefunden? Das ist so cool!');
}
/* ---------- Cloud-Spielstand laden ---------- */
function renderCloudLoad(){
 show('cloudload',heading('Cloud-Spielstand','Mit Code weiterspielen')+'<p class="dialog-sub">Gib den Cloud-Code von deinem anderen Gerät ein. Du findest ihn dort im Handy unter <strong>☁️ Cloud</strong>. Der Spielstand auf diesem Gerät wird ersetzt.</p><input id="cloudCode" class="hero-input code-input" maxlength="19" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"><button class="primary-action" data-action="cloudload">Spielstand laden</button><p class="capture-hint" id="cloudError"></p><button class="link-button" data-action="cloudback">Zurück</button>');
}
/* ---------- Tauschen: Weedmons abgeben und empfangen ---------- */
function giveAway(id){
 const all=[...state.team,...state.reserve],mon=all.find(m=>m.id===id);if(!mon||M.prestigeInfo(mon).rank||M.prestigeInfo(mon).progress||M.hasCustomMoves(mon))return null;
 if(state.team.length===1&&state.team[0].id===id&&!state.reserve.length)return null;
 state.team=state.team.filter(m=>m.id!==id);state.reserve=state.reserve.filter(m=>m.id!==id);
 if(!state.team.length&&state.reserve.length)state.team.push(state.reserve.shift());
 if(state.activeId===id)state.activeId=(M.active(state)||state.team[0])?.id??null;
 return mon;
}
function receive(data){
 if(!data||!M.isSpecies(data.species)||M.SPECIES[data.species].boss)throw new Error('Ungültiges Weedmon vom Server.');
 const mon=M.recruit(state,data.species,Math.max(1,Math.min(M.MAX_LEVEL,data.level|0)));
 if(data.shiny){mon.shiny=true;if(!state.shinies.includes(data.species))state.shinies.push(data.species);}
 return mon;
}
/* ---------- Hero creation ---------- */
let pickGender='m',renameNote='';
function renderHero(){
 if(state.hero)pickGender=state.hero.gender;
 const rename=!!renameNote;
 show('hero',heading(rename?'Online-Rangliste':'Neues Abenteuer',rename?'Neuer Name nötig':'Wer bist du?')+'<p class="dialog-sub">'+(rename?esc(renameNote)+' Bitte wähle einen anderen Namen. Dein Spielstand bleibt erhalten.':'Bevor es losgeht: Wie heißt du, und wer bist du? <strong>Dein Name erscheint in der Online-Rangliste und kann später nicht mehr geändert werden.</strong>')+'</p><label class="hero-label" for="heroName">Dein Name</label><input id="heroName" class="hero-input" maxlength="14" autocomplete="off" autocapitalize="off" enterkeyhint="done" placeholder="Name eingeben (2–14 Zeichen)" value="'+esc(rename?'':state.hero?.name||'')+'">'+(rename?'':'<div class="gender-row">'+[['m','Mann'],['w','Frau']].map(([g,l])=>'<button class="gender-card'+(pickGender===g?' on':'')+'" data-action="gender" data-id="'+g+'"><img class="hero-preview-img" src="'+M.skinAsset('neon',g,true)+'" alt=""><strong>'+l+'</strong></button>').join('')+'</div>')+'<button class="primary-action" data-action="herodone">Los geht’s!</button><p class="capture-hint" id="heroError"></p>'+(rename?'':'<button class="link-button" data-action="cloudask">☁️ Ich habe schon einen Spielstand (Cloud-Code)</button>'));
}
/* ---------- Starter ---------- */
function renderStarter(){
 show('starter',heading('Dein Abenteuer','Wähle dein erstes Weedmon')+'<p class="dialog-sub">Hallo '+heroName()+'! Drei Begleiter warten auf dich. Welcher soll mit dir Sonnenruh erkunden?</p><div class="starter-list">'+M.STARTERS.map(id=>'<button class="starter-card" data-action="starter" data-id="'+id+'">'+art(id)+'<strong>'+name(id)+'</strong>'+badge(M.SPECIES[id].type)+'<small>Lv. 3 · '+M.SPECIES[id].move+'</small></button>').join('')+'</div>');
}
/* ---------- Menu: Team / Tasche / Dex / Aufgabe ---------- */
function tabs(){
 return '<nav class="menu-tabs three">'+[['team','Team'],['bag','Tasche'],['quest','Aufgabe']].map(([id,label])=>'<button data-action="tab" data-id="'+id+'" class="'+(menuTab===id?'on':'')+'">'+label+'</button>').join('')+'</nav>';
}
function purse(){return '<p class="inventory-line">🪙 '+state.gold+' Taler · ◆ '+state.stones+' Fangsteine <span>'+state.wins+' Siege</span></p>';}
function hearts(mon){const t=M.friendTier(mon);return '<span class="hearts">'+'♥'.repeat(t)+'<i>'+'♥'.repeat(4-t)+'</i></span>';}
function friendLine(mon){const n=M.NATURES[M.natureOf(mon)],t=M.FRIEND_TIERS[M.friendTier(mon)];return '<small class="friend-line" title="'+esc(n.text)+'">'+n.icon+' '+n.name+' · '+hearts(mon)+' '+t[1]+'</small><small class="nature-text">'+n.text+(M.friendTier(mon)>=4?' 💖 Freundschafts-Attacke verfügbar: '+M.specialMove(mon).name+'!':'')+'</small>';}
function tierUp(mon,tier){return tier?' <span class="reward">💞 '+nm(mon)+' und du seid jetzt '+M.FRIEND_TIERS[tier][1]+'!'+(tier===4?' Neue Attacke verfügbar: '+M.specialMove(mon).name+'!':'')+'</span>':'';}
/* ---------- Kampfmeisterschaft und Auren ---------- */
let masteryPick=null,masteryBack='menu';
function masteryLine(mon){const info=M.masteryInfo(mon),a=M.auraFor(state,mon),p=M.prestigeInfo(mon);return '<button class="mastery-open" data-action="masteryopen" data-id="'+mon.id+'"><span>⚔ '+esc(info.title)+' · '+info.wins+' K. o.'+(mon.level===M.MAX_LEVEL?' · ✧ '+(p.rank?'Prestige '+p.rank:'Prestige'):'')+'</span><span>'+(a?a.icon+' '+esc(a.name):'Auren')+' ›</span></button>';}
function auraMarkup(a){return a?'<span class="mon-aura aura-'+a.kind+'" aria-hidden="true" style="--aura:'+a.color+';--aura-light:'+a.accent+'"><i></i><i></i><i></i><i></i><i></i></span>':'';}
function prestigeCard(mon){const p=M.prestigeInfo(mon);if(mon.level!==M.MAX_LEVEL)return '<section class="prestige-card"><strong>✧ Prestige</strong><small>Erreichbar auf Level '+M.MAX_LEVEL+'.</small></section>';const pct=p.need?Math.floor(p.progress/p.need*100):100;return '<section class="prestige-card"><div class="prestige-head"><strong>✧ '+(p.rank?'Prestige '+p.rank+' · '+esc(p.title):'Prestige freigeschaltet')+'</strong><span>+'+p.bonus+' % Schaden</span></div><div class="prestige-ranks">'+M.PRESTIGE_TITLES.map((t,i)=>'<span class="'+(i<p.rank?'earned':'')+'" title="'+esc(t)+'">'+['I','II','III','IV','V'][i]+'</span>').join('')+'</div><div class="mastery-track"><span style="width:'+pct+'%"></span></div><small>'+(p.need?p.progress+' / '+p.need+' persönliche K. o. gegen Gegner ab Level 200':'Astralrang erreicht!')+'</small>'+(p.need?'<button class="wide-btn" data-action="prestigeclaim" '+(p.ready?'':'disabled')+'>Prestige '+(p.rank+1)+' aktivieren · +2 % Schaden</button>':'')+'<small>Dein Level, Holo-Status, Freundschaft und Meisterschaft bleiben erhalten.</small></section>'; }
function renderMastery(note=''){
 const f=M.findMon(state,masteryPick);if(!f){renderTeam();return;}const mon=f.mon,info=M.masteryInfo(mon),a=M.auraFor(state,mon);
 const prev=M.MASTERY_TIERS[info.tier].wins,pct=info.next?Math.floor(100*(info.wins-prev)/(info.next.wins-prev)):100;
 const options=Object.entries(M.AURAS).map(([id,e])=>{const unlocked=M.auraUnlocked(state,mon,id),active=mon.aura===id&&unlocked;return '<article class="aura-option'+(active?' active':'')+'"><span class="aura-swatch" style="--aura:'+e.color+';--aura-light:'+e.accent+'">'+e.icon+'</span><div><strong>'+esc(e.name)+'</strong><small>'+esc(e.desc)+'</small><small>'+(unlocked?'Freigeschaltet':e.prestige?'Ab Prestige I':e.market?'Nur auf dem Schwarzmarkt':e.wins+' besiegte Gegner')+'</small></div><button data-action="auraequip" data-id="'+id+'" '+(!unlocked||active?'disabled':'')+'>'+(active?'Aktiv':unlocked?'Anlegen':'Gesperrt')+'</button></article>';}).join('');
 show('mastery',heading('Kampfmeisterschaft',esc(nm(mon)),closeBtn)+'<div class="mastery-hero"><div class="aura-preview">'+auraMarkup(a)+art(mon.species,mon.shiny?'shiny':'',true)+'</div><div><span class="mastery-title">⚔ '+esc(info.title)+'</span><strong class="mastery-count">'+info.wins+'</strong><small>persönlich besiegte Gegner</small><div class="mastery-track"><span style="width:'+pct+'%"></span></div><small>'+(info.next?'Nächster Titel: '+esc(info.next.title)+' bei '+info.next.wins:'Höchster Meisterrang erreicht')+'</small></div></div>'+prestigeCard(mon)+(note?'<p class="board-note" role="status">'+esc(note)+'</p>':'')+'<p class="dialog-sub">Auren sind rein kosmetisch. Meisterschaft bleibt bei Entwicklungen und in der Box erhalten.</p><div class="aura-options">'+options+'</div><button class="wide-btn" data-action="auraequip" data-id="none" '+(!a?'disabled':'')+'>Aura entfernen</button><button class="wide-btn" data-action="masteryback">Zurück</button>');
}
function renderMarket(note=''){
 const offers=M.marketOffers(state);
 if(!offers.length){show('blackmarket',heading('Schwarzmarkt','Heute geschlossen',closeBtn)+'<p class="dialog-sub">Vesper handelt nur nachts, ab '+M.MARKET_BADGES+' Orden.</p><button class="wide-btn" data-action="close">Verlassen</button>');return;}
 const rows=offers.map(o=>'<article class="item-card market-item"><span class="market-icon">'+o.icon+'</span><div><strong>'+esc(o.name)+'</strong><small>'+esc(o.desc)+'</small></div><button data-action="marketbuy" data-id="'+o.id+'" '+(o.sold||state.gold<o.price?'disabled':'')+'>'+(o.sold?'Ausverkauft':o.price.toLocaleString('de-DE')+' 🪙')+'</button></article>').join('');
 show('blackmarket',heading('Vesper · Nachtmarkt','Schwarzmarkt',closeBtn)+'<div class="market-banner"><span>☾</span><div><strong>Nur solange die Nacht dauert</strong><small>Wechselnde Angebote · ein Kauf pro Angebot und Nacht</small></div></div><p class="inventory-line">🪙 '+state.gold.toLocaleString('de-DE')+' Taler</p>'+(note?'<p class="board-note" role="status">'+esc(note)+'</p>':'')+'<div class="item-list market-list">'+rows+'</div><p class="dialog-sub">Neue Waren erscheinen in der nächsten Nacht. Die Schattenriss-Aura bleibt dauerhaft freigeschaltet.</p><div class="market-banner"><span>◆</span><div><strong>Nachtgrund</strong><small>Vesper kennt einen geheimen Zugang zur verborgenen Stadt.</small></div></div><button class="wide-btn primary-action" data-action="shadowenter">◆ Nachtgrund betreten</button>');
}

function renderCityShop(note=''){const S=MWShadowCity,offers=S.offers(state,M);const rows=offers.map(o=>'<article class="item-card market-item"><span class="market-icon">'+o.icon+'</span><div><strong>'+esc(o.name)+'</strong><small>'+esc(o.desc)+'</small></div><button data-action="citybuy" data-id="'+o.id+'" '+(o.sold||state.gold<o.price?'disabled':'')+'>'+(o.sold?'Ausverkauft':o.price.toLocaleString('de-DE')+' 🪙')+'</button></article>').join('');show('cityshop',heading('Nachtgrund','Mondhändlerin Lyss',closeBtn)+'<div class="market-banner"><span>☾</span><div><strong>Der Mondbasar</strong><small>Besondere Vorräte · pro Nacht nur einmal kaufbar</small></div></div><p class="inventory-line">🪙 '+state.gold.toLocaleString('de-DE')+' Taler</p>'+(note?'<p class="board-note" role="status">'+esc(note)+'</p>':'')+(offers.length?'<div class="item-list market-list">'+rows+'</div>':'<p class="dialog-sub">Am Tag ruht der Mondbasar.</p>'));}
function teamBody(){
 const row=mon=>{
  const data=M.SPECIES[mon.species],isActive=state.activeId===mon.id&&mon.hp>0;
  return '<article class="team-card"><button class="team-art-link" data-action="beast" data-id="'+esc(mon.species)+'" aria-label="Im Bestiarium ansehen" title="Im Bestiarium ansehen">'+art(mon.species,mon.shiny?'shiny':'')+'</button>'+'<div class="team-info"><strong>'+(mon.shiny?'<span class="shiny-star">✦</span> ':'')+esc(nm(mon))+nickBtn(mon)+' <small>Lv. '+mon.level+'</small></strong>'+nickBox(mon)+'<div class="stat-badges">'+badge(data.type)+rarity(mon.species)+holoTag(mon)+(mon.status?'<span class="status-chip" style="background:'+M.STATUS[mon.status].color+'">'+M.STATUS[mon.status].name+'</span>':'')+'</div>'+hp(mon)+friendLine(mon)+masteryLine(mon)+'<small class="move-list">'+M.moves(mon).map(m=>m.name).join(' · ')+'</small>'+attackButton(mon)+xpBar(mon)+(data.evolve?'<small>Entwickelt sich ab Lv. '+data.evolve.level+'</small>':'')+'</div><div class="team-actions">'+(M.canEvolve(mon)?'<button class="evolve-btn" data-action="evolve" data-id="'+mon.id+'">Entwickeln</button>':'')+(state.team[0]===mon?'<span class="active-tag">👑 Anführer</span>':'<button data-action="lead" data-id="'+mon.id+'">👑 Anführer</button>')+(mon.hp>0?'':'<span class="active-tag faint">K. o.</span>')+(state.team.length>1?'<button data-action="reserve" data-id="'+mon.id+'">Reserve</button>':'')+'</div></article>';
 };
 return (state.eggs.length?'<p class="egg-line">'+state.eggs.map(e=>'🥚 <span>'+(e.steps>200?'Es ist ganz still …':e.steps>80?'Es wackelt ein bisschen!':'Es knackt schon!')+' <small>noch ~'+e.steps+' Schritte</small></span>').join('<br>')+'</p>':'')+'<div class="team-list">'+state.team.map(row).join('')+'</div>'+(state.reserve.length?'<h3>Reserve</h3><div class="team-list">'+state.reserve.map(mon=>'<article class="team-card">'+art(mon.species)+'<div class="team-info"><strong>'+nm(mon)+' <small>Lv. '+mon.level+'</small></strong><div class="stat-badges">'+badge(M.SPECIES[mon.species].type)+rarity(mon.species)+holoTag(mon)+'</div>'+masteryLine(mon)+attackButton(mon)+'</div><button data-action="add" data-id="'+mon.id+'" '+(state.team.length>=M.MAX_TEAM?'disabled':'')+'>Ins Team</button></article>').join('')+'</div>':'')+'<p class="dialog-sub">Im Heilhaus bei Lina wird dein Team kostenlos geheilt.</p>';
}
// The lesson is shared between the team bag and phone. No inventory change until confirmation.
let attackLesson=null;
function attackButton(mon){return '<button class="attack-manage" data-action="attackmanager" data-id="'+mon.id+'">⚔ Attacken ('+M.moves(mon).length+'/4)</button>';}
function fxLabel(m){const e=m.effect&&M.MOVE_EFFECTS[m.effect];return e?' · '+e.icon+' '+e.name+' ('+e.desc+')':'';}
function attackDetails(m){return badge(m.type)+(m.type2?badge(m.type2)+' <span>Kombi</span>':'')+' <span>Stärke '+m.power+'</span>'+fxLabel(m)+(m.status?' · '+Math.round((m.chance||0)*100)+' % '+esc(M.STATUS[m.status]?.name||m.status):'')+(m.stone?' · Frucht':'')+(m.special?' · Freundschaft':'');}
function openAttackLesson(id,item,back='bag'){
 const f=M.findMon(state,id);
 if(!f||!M.stoneMove(item)||!itemCount(item)||!M.canUse(item,f.mon))return false;
 attackLesson={id,item,back,newKey:M.stoneMove(item).key,replace:null,done:false};renderAttackLesson();return true;
}
function openMoveManager(id,back){if(!M.findMon(state,id))return;attackLesson={id,item:null,back,newKey:null,replace:null,done:false};renderAttackLesson();}
function attackBack(){
 const back=attackLesson?.back;attackLesson=null;
 if(back==='phone'){close();window.Phone?.open('items');}
 else if(back==='bag'){if(bagItem&&!itemCount(bagItem))bagItem=null;renderMenu('bag');}
 else if(back==='box')renderBox();else renderTeam();
}
function renderAttackLesson(note=''){
 const l=attackLesson,f=l&&M.findMon(state,l.id);if(!f){attackBack();return;}
 const mon=f.mon,current=M.moves(mon),available=M.availableNaturalMoves(mon);
 const candidate=l.done?null:l.item?M.stoneMove(l.item):available.find(m=>m.key===l.newKey),full=current.length>=4;
 const slots=current.map(m=>'<button class="attack-slot'+(l.replace===m.key?' selected':'')+'" data-action="attackreplace" data-id="'+esc(m.key)+'" '+(candidate&&full?'':'disabled')+'><strong>'+esc(m.name)+(l.replace===m.key?' · Vergessen':'')+'</strong><small>'+attackDetails(m)+'</small></button>').join('');
 const confirm=!!candidate&&(!full||current.some(m=>m.key===l.replace));
 const list=available.map(m=>'<button class="attack-slot'+(l.newKey===m.key?' selected':'')+'" data-action="attacknatural" data-id="'+esc(m.key)+'"><strong>'+esc(m.name)+'</strong><small>'+attackDetails(m)+'</small></button>').join('');
 show('attacklesson',heading(l.item?'🍓 Frucht':'⚔ Attackentraining',l.item?'Neue Attacke lernen':'Attacken verwalten',closeBtn)+
 '<div class="attack-mon">'+art(mon.species,mon.shiny?'shiny':'',true)+'<div><strong>'+esc(nm(mon))+'</strong><small>Level '+mon.level+' · '+current.length+'/4 Attacken</small>'+badge(M.SPECIES[mon.species].type)+'</div></div>'+
 (note?'<p class="board-note" role="status">'+esc(note)+'</p>':'')+
 (candidate?'<div class="attack-preview">'+(l.item?M.itemIcon(l.item):'')+'<small>Neue Attacke'+(l.item?' · 1 Frucht wird verbraucht':' · kostenlos')+'</small><strong>'+esc(candidate.name)+'</strong><small>'+attackDetails(candidate)+'</small></div><p class="dialog-sub">'+(full?'Tippe auf die Attacke, die dein Weedmon vergessen soll.':'Dein Weedmon hat noch einen freien Attackenplatz.')+'</p>':'')+
 '<h3>Aktive Attacken</h3><div class="attack-slots">'+slots+'</div>'+
 (candidate?'<div class="talk-buttons"><button data-action="attackconfirm" class="primary-action" '+(confirm?'':'disabled')+'>'+(full?'Attacke ersetzen':'Attacke lernen')+'</button><button data-action="attackback">Abbrechen</button></div>':'')+
 (!l.item?'<h3>Weitere bekannte Attacken</h3><p class="dialog-sub">Art-, Entwicklungs- und Freundschaftsattacken kannst du kostenlos erneut lernen. Vergessene Frucht-Attacken erfordern eine neue Frucht.</p><div class="attack-slots">'+(list||'<p class="dialog-sub">Noch keine weiteren Attacken verfügbar.</p>')+'</div>':'')+
 (!candidate?'<button class="wide-btn" data-action="attackback">Zurück</button>':''));
}
function attackAction(action,id){
 const l=attackLesson;if(!l)return;
 if(action==='attackback'||action==='close'){attackBack();return;}
 const f=M.findMon(state,l.id);if(!f){attackBack();return;}
 if(action==='attacknatural'&&!l.item&&M.availableNaturalMoves(f.mon).some(m=>m.key===id)){l.newKey=id;l.replace=null;renderAttackLesson();return;}
 if(action==='attackreplace'&&l.newKey&&!l.done&&M.moves(f.mon).length>=4&&M.moves(f.mon).some(m=>m.key===id)){l.replace=id;renderAttackLesson();return;}
 if(action==='attackconfirm'&&l.newKey&&!l.done){
  const r=l.item?M.teachStone(state,l.id,l.item,l.replace):M.learnNatural(state,l.id,l.newKey,l.replace);
  if(!r.ok){renderAttackLesson(r.reason);return;}
  setSave();l.done=!!l.item;l.newKey=null;l.replace=null;
  renderAttackLesson(nm(f.mon)+' hat '+r.learned+' gelernt!'+(r.forgotten?' '+r.forgotten+' wurde vergessen.':''));
 }
}
function itemCount(id){return id==='stone'?state.stones:state.items[id];}
function bagBody(){
 if(bagItem){
  const it=M.ITEMS[bagItem],list=[...state.team,...state.reserve];
  return '<p class="dialog-sub">'+M.itemIcon(bagItem)+' <strong>'+it.name+'</strong>: Für welches Weedmon?</p><div class="team-list">'+list.map(mon=>{
   const ok=M.canUse(bagItem,mon);
   return '<article class="team-card">'+art(mon.species)+'<div class="team-info"><strong>'+nm(mon)+' <small>Lv. '+mon.level+'</small></strong>'+hp(mon)+'</div><button data-action="useitem" data-id="'+mon.id+'" '+(ok&&itemCount(bagItem)?'':'disabled')+'>'+(it.kind==='combatStone'?'Attacke lehren':'Benutzen')+'</button></article>';
  }).join('')+'</div><button class="wide-btn" data-action="bagback">Zurück</button>';
 }
 return '<div class="item-list">'+Object.entries(M.ITEMS).map(([id,it])=>{
  const usable=M.USABLE.includes(id);
  return '<article class="item-card"><span class="item-icon '+id+'">'+M.itemIcon(id)+'</span><div><strong>'+it.name+' <small>×'+itemCount(id)+'</small></strong><small>'+it.text+'</small></div>'+(usable?'<button data-action="pickitem" data-id="'+id+'" '+(itemCount(id)?'':'disabled')+'>Benutzen</button>':'<span class="item-note">im Kampf</span>')+'</article>';
 }).join('')+'</div><p class="dialog-sub">Neue Gegenstände gibt es bei Händlerin Mira im Laden.</p>';
}
function dexBody(){
 const caught=new Set(state.caught),seen=new Set(state.seen);
 if(dexPick){
  const s=M.SPECIES[dexPick],known=seen.has(dexPick);
  const evo=s.evolve&&seen.has(s.evolve.into)?name(s.evolve.into):'???';
  return '<div class="dex-detail">'+(known?art(dexPick,'dex-big',true):'<div class="dex-unknown big">?</div>')+'<div><strong>'+(known?s.name:'???')+'</strong> '+(known?badge(s.type)+rarity(dexPick):'')+'<p>'+(caught.has(dexPick)?s.dex:known?'Gesehen, aber noch nicht gefangen.':'Noch nicht entdeckt.')+'</p>'+(s.evolve&&known?'<small>Entwickelt sich ab Lv. '+s.evolve.level+' zu '+evo+'.</small>':'')+(s.from&&known?'<small>Entwicklung von '+name(s.from)+'.</small>':'')+'</div></div><button class="wide-btn" data-action="dexback">Zurück</button>';
 }
 return '<p class="inventory-line">Gesehen '+seen.size+' · Gefangen '+caught.size+' <span>von '+M.ORDER.length+'</span></p><div class="dex-grid">'+M.ORDER.map((id,i)=>'<button class="dex-cell'+(caught.has(id)?' caught':'')+'" data-action="dex" data-id="'+id+'"><small>#'+String(i+1).padStart(2,'0')+'</small>'+(seen.has(id)?art(id,caught.has(id)?'':'silhouette'):'<div class="dex-unknown">?</div>')+'<span>'+(seen.has(id)?name(id):'???')+'</span></button>').join('')+'</div>';
}
function questBody(){
 const q=M.questInfo(state);
 const done=M.QUESTS.slice(0,state.quest.index).map(x=>'<li>✓ '+x.title+'</li>').join('');
 let current;
 if(q.finished)current='<div class="quest-card"><strong>Alle Aufgaben erledigt!</strong><p>Du bist der Held von Sonnenruh. Erkunde weiter und fülle deinen Weedmon-Dex.</p></div>';
 else if(!q.accepted)current='<div class="quest-card"><strong>Neue Aufgabe wartet</strong><p>Sprich mit Ältester Ruben in der Dorfmitte. Über ihm schwebt ein „!“.</p></div>';
 else current='<div class="quest-card"><strong>'+q.quest.title+'</strong><p>'+q.quest.goal+'.</p><div class="quest-bar"><span style="width:'+Math.round(q.progress/q.quest.need*100)+'%"></span></div><small>'+q.progress+' / '+q.quest.need+(q.complete?' · Abgeschlossen! Kehre zu Ruben zurück.':'')+'</small></div>';
 return current+(done?'<h3>Erledigt</h3><ul class="quest-done">'+done+'</ul>':'');
}
function renderMenu(tab=menuTab){
 menuTab=tab;
 const body=tab==='bag'?bagBody():tab==='dex'?dexBody():tab==='quest'?questBody():teamBody();
 const titles={team:'Weedmon-Team <small>'+state.team.length+'/'+M.MAX_TEAM+'</small>',bag:'Tasche',dex:'Weedmon-Dex',quest:'Aufgaben'};
 show('menu',heading('Dein Abenteuer',titles[tab],closeBtn)+tabs()+(tab==='team'||tab==='bag'?purse():'')+body);
}
function renderTeam(){renderMenu('team');}
/* ---------- NPC dialogs ---------- */
let talking=null,pendingOffer=null;
function offerQuest(npc,seed,intro){const o=M.sqOffer(state,seed,npc.name);if(!o)return false;pendingOffer=o;talking=npc;dialog(npc,intro+' <strong>'+esc(o.title)+':</strong> '+esc(o.ask)+'<span class="reward">Belohnung: 🪙 '+o.gold+' Taler, '+o.count+'× '+esc(M.ITEMS[o.item].name)+'</span>',[['sqaccept','👍 Mach ich!',true],['close','Gerade nicht']]);return true;}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function face(npc){
 if(!npc)return '<div class="talk-face face-chest"></div>';
 return MWNpcArt.portrait(npc);
}
function dialog(npc,text,buttons,title){
 show('talk','<div class="talk">'+(npc?.mon?'<div class="talk-face face-mon">'+art(npc.mon)+'</div>':face(npc))+'<div class="talk-box"><p class="eyebrow">'+esc(title||npc?.name||'')+'</p><p>'+text+'</p></div></div><div class="talk-buttons">'+buttons.map(([action,label,primary])=>'<button data-action="'+action+'" class="'+(primary?'primary-action':'')+'">'+label+'</button>').join('')+'</div>');
}
function rewardText(r){return [r.gold?'🪙 '+r.gold+' Taler':'',...Object.entries(r.items||{}).map(([k,v])=>v+'× '+M.ITEMS[k].name)].filter(Boolean).join(', ');}
const homeNpc=id=>MW.npcs.find(n=>n.id===id);
function caveHint(npc){
 const W=MW,x=npc.x,y=npc.y,ci=Math.floor(x/32),cj=Math.floor(y/32);let best=null,dist=Infinity;
 for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const c=W.caveEntrance(ci+i,cj+j);if(!c)continue;const d=Math.hypot(c.x-x,c.y-y);if(d<dist){dist=d;best=c;}}
 if(!best)return 'Von Höhlen in der Nähe weiß ich nichts. Such in den Bergen!';
 const dx=best.x-x,dy=best.y-y,dir=(dy<-dist*0.38?'nord':dy>dist*0.38?'süd':'')+(dx>dist*0.38?'ost':dx<-dist*0.38?'west':'');
 const word=dir?dir.charAt(0).toUpperCase()+dir.slice(1)+'en':'der Nähe';
 return 'Etwa '+Math.round(dist/10)*10+' Schritte Richtung '+word+' liegt eine Höhle in den Felsen. Ganz hinten soll eine Schatztruhe stehen!';
}
const VILLAGER_LINES=[
 s=>'Willkommen in '+esc(s.name)+'! Hier ist es ruhig, aber draußen in der Wildnis wird es gefährlich.',
 s=>'Folge einfach den Straßen. Sie verbinden alle Dörfer und Städte miteinander.',
 s=>'Je weiter du von Sonnenruh weg bist, desto stärker werden die wilden Weedmons.',
 s=>'Im Norden wird es immer kälter, im Süden immer heißer. Dort leben ganz andere Weedmons!',
 s=>'In unserem Heilhaus wird dein Team kostenlos versorgt. Vergiss das nicht!',
 s=>'Ich habe einmal einen Glutling in einem Vulkanland gesehen. Wilde Starter sind sehr selten!',
 s=>'In den Sümpfen soll es wilde Blubbis geben. Ich habe aber noch nie einen gesehen.',
 s=>'Auf den Blütenwiesen sieht man manchmal einen wilden Laubfenn.'
];
function talk(arg){
 if(!state.team.length){renderStarter();return;}
 const npc=typeof arg==='string'?homeNpc(arg):arg;if(!npc)return;
 talking=npc;const id=npc.id;
 if(id==='ruben'){
  const q=M.questInfo(state);
  if(q.finished)dialog(npc,'Dank dir ist Sonnenruh wieder ein friedlicher Ort. Ich bin stolz auf dich! Wie viele Arten hast du schon in deinem Weedmon-Dex?',[['close','Bis bald!',true]]);
  else if(!q.accepted)dialog(npc,'<strong>'+q.quest.title+'</strong><br>'+q.quest.offer,[['accept','Mach ich!',true],['close','Später']]);
  else if(q.complete){const r=M.completeQuest(state);setSave();dialog(npc,q.quest.done+'<span class="reward">Belohnung: '+rewardText(r)+'</span>',[[M.questInfo(state).finished?'close':'nextquest',M.questInfo(state).finished?'Danke!':'Gibt es noch mehr zu tun?',true]]);hooks.say?.('Aufgabe erledigt: '+q.quest.title);}
  else dialog(npc,'Wie läuft es mit „'+q.quest.title+'“? '+q.quest.goal+': '+q.progress+' von '+q.quest.need+'.',[['close','Ich bin dran!',true]]);
 }else if(npc.role==='healer'){
  const here=healerPlace(npc),isNew=M.learnHealer(state,here.key,here.label,here.x,here.y);if(isNew)setSave();
  const hurt=[...state.team,...state.reserve].some(m=>m.hp<M.maxHP(m.species,m.level));
  const travel=[['box','📦 Weedmon-Box'],['bounties','📋 Kopfgeld-Brett'],['healshop','🧪 Heilmittel & Fangsteine'],...(state.healers.length>1?[['travel','✦ Zu einem anderen Heiler reisen']]:[])];
  dialog(npc,(isNew&&state.healers.length>1?'<span class="reward">Neues Reiseziel: '+esc(here.label)+'</span>':'')+(hurt?'Willkommen im Heilhaus! Deine Weedmons sehen erschöpft aus. Soll ich sie wieder fit machen?':'Willkommen im Heilhaus! Dein Team ist topfit.')+' Von hier aus kann ich dich auch zu jedem Heilhaus schicken, in dem du schon warst.',[hurt?['heal','Ja, bitte heilen',true]:['heal','Trotzdem durchchecken',true],...travel,['close',hurt?'Nein danke':'Tschüss!']]);
 }else if(npc.role==='collector'){renderCollector('Willkommen in meiner Sammlung! Jedes Weedmon hat eine Geschichte. Was hast du dabei?',npc);}
 else if(npc.role==='fruitSeller')renderShop('Frisch vom Baum! Jede Frucht lehrt deinem Weedmon eine Attacke. Such dir ein Element aus.',npc,M.COMBAT_STONE_IDS);
 else if(npc.role==='merchant'){renderShop('Hallo! Schau dich ruhig um. Alles frisch eingetroffen!',npc,null);}
 else if(npc.role==='photographer')renderPhotoJobs();
 else if(id==='tom'){
  const tips=['Wusstest du? Wasser ist stark gegen Feuer und Stein. Mein Blubbi gewinnt fast immer gegen Glutlinge!','Wenn ein wildes Weedmon nur noch wenig KP hat, kannst du es viel leichter fangen.','Hinter den Grenzen unseres Tals geht die Welt immer weiter. Die Straßen führen zu anderen Dörfern!','Luft-Weedmons haben Angst vor Stein. Mooskrabbs sind da super!','Mira verkauft Supersteine. Die fangen viel besser als normale!','Ganz im Norden liegt Schnee auf dem Frosthang. Dort leben Weedmons vom Typ Eis!','Im Süden gibt es die Glutsenke. Da ist der Boden so heiß, dass Glutferkel darin baden.','Elektro-Weedmons sind stark gegen Wasser und Luft, aber Stein hält ihre Blitze aus.'];
  dialog(npc,tips[tomTip++%tips.length],[['close','Danke, Tom!',true]]);
 }else if(id==='jost'&&!state.keyItems.includes('rod')){
  dialog(npc,'Du siehst aus, als hättest du Geduld. Ich bin zu alt für lange Angeltouren. Hier, nimm meine alte Angel! An jedem See und Fluss kannst du damit Wasser-Weedmons fangen, die du sonst nirgends findest.',[['getrod','🎣 Angel nehmen',true]]);
 }else if(id==='jost'){
  const tips=['Der Silberfluss fließt endlos nach Norden und Süden. Weiter weg vom Dorf triffst du stärkere Weedmons, manchmal sogar schon entwickelte!','Im Mooswald im Nordwesten war es lange ganz dunkel. Ruben weiß mehr darüber.','Ein Tipp vom alten Jost: Ein Beleber weckt ein erschöpftes Weedmon auch mitten im Kampf wieder auf.','Am Ufer quaken die Teichkröts, und bei Regen kriechen Schleimschnecks heraus.','In den Bergen gibt es Höhlen. Tipp auf den dunklen Eingang in der Felswand, dann gehst du hinein.'];
  dialog(npc,tips[jostTip++%tips.length],[['close','Petri Heil!',true]]);
 }else if(npc.role==='elder'){
  dialog(npc,'Willkommen in '+esc(npc.home.label)+', Reisender! '+caveHint(npc),[['close','Danke für den Tipp!',true]]);
 }else if(npc.role==='villager'){
  const s=npc.home,line=VILLAGER_LINES[(npc.seed+(talkCount++))%VILLAGER_LINES.length](s);
  const h=(Date.now()/60000)%24,badges=new Set(state.badges.map(b=>b.key)).size,hn=esc(state.hero?.name||'');
  const greet=(h<11?'Guten Morgen':h<17?'Hallo':h<21?'Guten Abend':'Oh, so spät noch unterwegs')+(badges&&hn?', '+hn+'! Du bist doch die Person mit '+badges+' Orden. 🏅':'!');
  const prof={farmer:['Die Felder machen viel Arbeit, aber die Beeren hier schmecken den Weedmons.','Bei Regen wächst alles doppelt so schnell. Nur ich werde nass.'],angler:['Pssst … sie beißen gerade! Am Wasser findest du mit einer Angel ganz besondere Weedmons.','Morgens im Nebel fängt man die schönsten Fische.'],child:['Fang mich doch! Hihi!','Wenn ich groß bin, werde ich auch Trainer!'],social:['Ich war gerade beim Nachbarn auf einen Plausch.','Habt ihr schon gehört? Auf den Straßen ziehen Händlerkarren von Dorf zu Dorf!']}[npc.prof]||[];
  const extra=prof.length&&talkCount%2?prof[(npc.seed+talkCount)%prof.length]:(npc.home?.ci!==undefined&&npc.seed%3===0?caveHint(npc):line);
  if(offerQuest(npc,npc.seed||0,greet+' Du siehst aus, als könntest du mir helfen!'))return;
  const legendHint=Game.legendHint(npc);
  if(legendHint){dialog(npc,greet+' '+esc(legendHint),[['close','Danke für den Hinweis!',true]]);return;}
  if(offerRumor(npc,greet))return;
  dialog(npc,greet+' '+extra,[['close',h<11?'Dir auch einen schönen Tag!':h>=17?'Schönen Abend!':'Danke!',true]]);
 }
}
let talkCount=0;
function npcMarker(id){
 if(id==='jost'&&state.team.length&&!state.keyItems.includes('rod'))return '!';
 if(id!=='ruben'||!state.team.length)return '';
 const q=M.questInfo(state);
 if(q.finished)return '';
 return !q.accepted||q.complete?'!':'?';
}
function openBuilding(kind,npc,settlement){
 if(kind==='arena'){openArena(settlement);return;}
 if(kind==='heal')talk(npc||'lina');
 else if(kind==='fruitshop')talk('fynn');
 else if(kind==='shop')renderShop('Willkommen im Laden!',npc||homeNpc('mira'),null);
 else if(kind==='collector')renderCollector('Willkommen! Ich bin Sammler Bodo – zeig mir deine besonderen Weedmons!',npc||MW.collectorNpc());
}
function chestOpened(key){return state.opened.includes(key);}
function openChest(key,level,guard){
 if(!key)return;
 if(state.opened.includes(key)){hooks.say?.('Die Truhe ist leer.');return;}
 if(guard&&!state.caveBosses.includes(guard.key)){hooks.say?.('Ein Höhlenwächter versperrt die Truhe! Besiege ihn zuerst.');startEncounter(guard,'Höhle');return;}
 const loot=M.openChest(state,key,level);setSave();talking=null;
 dialog(null,'Du öffnest die Truhe und findest:<span class="reward">'+rewardText({gold:loot.gold,items:Object.fromEntries(Object.entries(loot.items).filter(([k])=>k!=='stone'))})+', '+loot.items.stone+'× Fangstein</span>',[['close','Super!',true]],'Schatztruhe');
}
function visit(s){const first=M.visit(state,s.key);if(first)setSave();return first;}
/* ---------- Shop ---------- */
let shopNpc=null;
let fruitType='Alle';
const fruitTypes=['Alle',...M.TYPES,'Neutral'];
let shopStock=null,shopTab='items';
let sellConfirm=null,sellSort='price',collectorNpc=null;
function shopSellCards(){
 const list=[...state.reserve].sort(sellSort==='price'?(a,b)=>M.sellPrice(b)-M.sellPrice(a):(a,b)=>M.SPECIES[a.species].name.localeCompare(M.SPECIES[b.species].name,'de')||b.level-a.level);
 const rar=m=>{const s=M.SPECIES[m.species];return (m.shiny?'✦ Holo · ':'')+(s.mythical?'Mythisch':s.legendary?'Legendär':s.elite?'Selten':s.from?'Entwickelt':'Gewöhnlich');};
 return '<p class="inventory-line">🐾 Ich kaufe Weedmons aus deiner Box. Seltene, Holos und starke zahlen sich aus! Team-Mitglieder und ★ Favoriten kaufe ich nicht.</p>'
  +'<div class="sell-sort"><button data-action="sellsort" data-id="price" class="'+(sellSort==='price'?'on':'')+'">Wert</button><button data-action="sellsort" data-id="name" class="'+(sellSort==='name'?'on':'')+'">Name</button></div>'
  +(list.length?'<div class="item-list">'+list.map(m=>{const p=M.sellPrice(m),c=sellConfirm===m.id;return '<article class="item-card sell-card'+(m.shiny?' shiny':'')+'"><span class="sell-art">'+art(m.species,m.shiny?'shiny':'')+'</span><div><strong>'+(m.shiny?'✦ ':'')+esc(m.nick||M.SPECIES[m.species].name)+' <small>Lv '+m.level+'</small></strong><small>'+rar(m)+(state.home.residents.includes(m.id)?' · wohnt bei dir':'')+'</small></div><div class="buy">'+(m.fav?'<button disabled>★ Favorit</button>':'<button data-action="sellmon" data-id="'+m.id+'" class="'+(c?'confirm':'')+'">'+(c?'Sicher? '+p+' 🪙':p+' 🪙')+'</button>')+'</div></article>';}).join('')+'</div>':'<p class="inventory-line">Deine Box ist leer – Team-Weedmons kaufe ich nicht.</p>');
}
function collectorOffer(m){
 const s=M.SPECIES[m.species];
 if(s.mythical)return 'Ein mythisches '+(m.shiny?'Holo-':'')+'Weedmon! Das ist kostbar. Möchtest du es wirklich verkaufen?';
 if(s.legendary&&m.shiny)return 'Bei allen Sternen! Ein legendäres Holo-Weedmon! Das ist ein echtes Sammlerstück. Bist du dir ganz sicher?';
 if(s.legendary)return 'Unglaublich, ein legendäres Weedmon! So etwas bekomme ich nicht jeden Tag angeboten. Wirklich verkaufen?';
 if(m.shiny)return 'Oh, diese Farben! Ein echtes Holo! Das bekommt einen Ehrenplatz in meiner Sammlung. Wirklich verkaufen?';
 if(s.meteorOnly)return 'Ein Weedmon aus dem Weltall! Faszinierend! Soll es bei mir einziehen?';
 if(s.elite)return 'Ein seltenes Exemplar! Möchtest du es wirklich meiner Sammlung überlassen?';
 return 'Das ist ein tolles Weedmon! Möchtest du es wirklich verkaufen?';
}
function renderCollector(greeting,npc){
 if(npc){collectorNpc=npc;sellConfirm=null;}const who=collectorNpc||MW.collectorNpc();
 show('collector',heading(esc(who.name),'🐾 Weedmon-Ankauf',closeBtn)+'<div class="talk compact">'+face(who)+'<div class="talk-box"><p>'+(greeting||'Zeig mir, was du mitgebracht hast!')+'</p></div></div><p class="inventory-line">🪙 '+state.gold+' Taler <span>Du hast</span></p>'+shopSellCards());
}
function openExhibit(slot){
 const list=(state.collectorStock||[]).slice(Math.max(0,Math.min(2,slot|0))*2,Math.max(0,Math.min(2,slot|0))*2+2);
 show('exhibit',heading('Sammler Bodo','Vitrine',closeBtn)+(list.length?'<div class="item-list">'+list.map(m=>'<article class="item-card sell-card'+(m.shiny?' shiny':'')+'"><span class="sell-art">'+art(m.species,m.shiny?'shiny':'')+'</span><div><strong>'+esc(M.SPECIES[m.species].name)+' <small>Lv '+m.level+'</small></strong><small>'+(m.shiny?'✦ Holo · ':'')+(M.SPECIES[m.species].legendary?'Legendär':'Teil von Bodos Sammlung')+'</small></div></article>').join('')+'</div>':'<p class="dialog-sub">Diese Vitrine hat noch Platz für neue Weedmons aus Bodos Ankauf.</p>'));
}
function shopPhoneCards(){
 const prev=id=>window.Phone?.cosmeticPreview?.(id)||'';
 return '<p class="inventory-line">📱 Edle Designs und Hintergründe fürs Handy. Nach dem Kauf in Einstellungen auswählen.</p><div class="item-list cosmetic-list">'+M.COSMETICS.map(c=>{const own=state.cosmetics.includes(c.id);return '<article class="item-card cosmetic-card '+c.kind+'"><span class="cos-prev">'+prev(c.id)+'</span><div><strong>'+esc(c.name)+'</strong><small>'+(c.kind==='theme'?'Handy-Design (Farben für Handy & Menüs)':'Handy-Hintergrund')+'</small></div><div class="buy">'+(own?'<button disabled>✓ Gekauft</button>':'<button data-action="buycos" data-id="'+c.id+'" '+(state.gold<c.price?'disabled':'')+'>'+c.price+' 🪙</button>')+'</div></article>';}).join('')+'</div>';
}
function shopSkinCards(){
 const badges=M.skinBadgeCount(state);
 return '<p class="dialog-sub">🏅 Deine Orden: '+badges+' · Schalte mit mehr Orden mächtigere Outfits frei.</p><div class="skin-list">'+Object.entries(M.HERO_SKINS).map(([id,skin])=>{
  const own=state.ownedSkins.includes(id),active=M.heroSkin(state)===id,locked=!own&&!M.skinUnlocked(state,id),need=skin.badges||0;
  return '<article class="skin-card'+(active?' active':'')+'"><img class="skin-preview" src="'+M.skinAsset(id,state.hero?.gender,true)+'" alt="'+esc(skin.name)+'"><div><strong>'+esc(skin.name)+'</strong><small>'+esc(skin.desc)+'</small>'+(own?'<small class="skin-owned">'+(active?'✓ Angelegt':'Besitzt du')+'</small>':'<small>🪙 '+skin.price+' Taler · einmalig</small>'+(need?'<small>'+(locked?'🔒 '+badges+'/'+need+' Orden':'✓ '+need+' Orden')+'</small>':''))+'</div><button data-action="'+(own?'equipskin':'buyskin')+'" data-id="'+id+'" '+(active||locked||!own&&state.gold<skin.price?'disabled':'')+'>'+(active?'Aktiv':own?'Anziehen':locked?'Gesperrt':'Kaufen')+'</button></article>';
 }).join('')+'</div><p class="dialog-sub">Outfits verändern nur das Aussehen. Gekaufte Skins kannst du jederzeit im Handy unter „Outfits“ wechseln.</p>';
}
function renderShop(greeting,npc,stock){
 if(npc){fruitType='Alle';shopNpc=npc;shopStock=stock||null;shopTab='items';}const who=shopNpc||homeNpc('mira');
 const fruitShop=who.role==='fruitSeller';
 const village=shopNpc?.home&&!shopNpc.home.town;
 const entries=Object.entries(M.ITEMS).filter(([id,it])=>shopStock?shopStock.includes(id)&&(!fruitShop||fruitType==='Alle'||it.move.type===fruitType):!it.secret&&!(village&&id==='superstone')&&(shopTab==='stones'?it.kind==='combatStone':it.kind!=='combatStone'));
 const tabs=fruitShop?'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:5px;margin:8px 0">'+fruitTypes.map(t=>'<button data-action="fruitfilter" data-id="'+t+'" aria-pressed="'+(fruitType===t)+'" style="padding:6px 2px;min-height:36px;'+(fruitType===t?'outline:2px solid #23b784;font-weight:bold':'')+'">'+t+'</button>').join('')+'</div>':shopStock?'':'<nav class="menu-tabs skin-tabs"><button data-action="shoptab" data-id="items" class="'+(shopTab==='items'?'on':'')+'">Items</button><button data-action="shoptab" data-id="stones" class="'+(shopTab==='stones'?'on':'')+'">Früchte</button><button data-action="shoptab" data-id="skins" class="'+(shopTab==='skins'?'on':'')+'">Outfits</button><button data-action="shoptab" data-id="phone" class="'+(shopTab==='phone'?'on':'')+'">📱 Handy</button></nav>';
 const items='<div class="item-list">'+entries.map(([id,it])=>'<article class="item-card"><span class="item-icon '+id+'">'+M.itemIcon(id)+'</span><div><strong>'+it.name+' <small>×'+itemCount(id)+'</small></strong><small>'+it.text+'</small></div><div class="buy">'+[1,10].map(n=>{const room=M.ITEM_MAX-itemCount(id),ok=state.gold>=it.price*n&&room>=n;return '<button data-action="buy" data-id="'+id+'" data-count="'+n+'" '+(ok?'':'disabled')+'>'+(n>1?n+'× '+it.price*n:it.price+' 🪙')+'</button>';}).join('')+'</div></article>').join('')+'</div>';
 show('shop',heading(esc(who.name),fruitShop?'Fynns Früchte · '+entries.length:who.kind==='nightshop'?'Nur heute Nacht':shopStock?'Heilmittel':'Laden',closeBtn)+'<div class="talk compact">'+face(who)+'<div class="talk-box"><p>'+(greeting||'Noch etwas?')+'</p></div></div><p class="inventory-line">🪙 '+state.gold+' Taler <span>Du hast</span></p>'+tabs+(!shopStock&&shopTab==='skins'?shopSkinCards():!shopStock&&shopTab==='phone'?shopPhoneCards():items)+(who.kind==='nightshop'?eggCard():''));
}
/* ---------- Battle ---------- */
function battleHP(mon,side){
 const max=M.maxHP(mon.species,mon.level),percent=Math.max(0,Math.min(100,Math.round(mon.hp/max*100)));
 const old=battle.hpVisual?.[side],from=old?.id===mon.id&&old?.species===mon.species?old.percent:percent;
 (battle.hpVisual??={})[side]={id:mon.id,species:mon.species,percent};
 const delay=battle.playFx?.damage&&battle.playFx.on===side?'.38s':'0s';
 return '<div class="hp-caption"><span>KP</span><span>'+mon.hp+' / '+max+'</span></div><div class="hp-track battle-hp" role="progressbar" aria-label="Kraftpunkte" aria-valuenow="'+mon.hp+'" aria-valuemax="'+max+'" style="--hp-from:'+from+'%;--hp-to:'+percent+'%;--hp-delay:'+delay+'"><i></i><span class="'+(percent<25?'low':percent<55?'medium':'')+'"></span></div>';
}
/* Zeigt im Kampf, ob man die Art schon besitzt (Box-Symbol) oder ob sie neu ist */
function caughtMark(mon){
 if(battle?.trainer)return '';
 const has=state.caught.includes(mon.species);
 if(has)return ' <span class="caught-mark'+(mon.shiny&&!state.shinies.includes(mon.species)?' new-shiny':'')+'" title="Schon gefangen" aria-label="Schon gefangen">✅</span>';
 return ' <span class="new-mark" title="Noch nicht gefangen">NEU</span>';
}
function statCard(mon,side){
 const st=mon.status?M.STATUS[mon.status]:null;
 return '<div class="battle-stat '+side+'"><div class="battle-name"><strong>'+(mon.shiny?'<span class="shiny-star" title="Holo">✦</span> ':'')+nm(mon)+(side==='enemy'?caughtMark(mon):'')+'</strong><span>Lv. '+mon.level+'</span></div><div class="stat-badges">'+badge(M.SPECIES[mon.species].type)+rarity(mon.species,true)+holoTag(mon)+(M.prestigeInfo(mon).rank?'<span class="prestige-chip">✧ P'+M.prestigeInfo(mon).rank+'</span>':'')+(side==='player'&&M.masteryInfo(mon).tier>0?'<span class="battle-mastery">⚔ '+esc(M.masteryInfo(mon).title)+'</span>':'')+(st?'<span class="status-chip" style="background:'+st.color+'">'+st.name+'</span>':'')+'</div>'+battleHP(mon,side)+'</div>';
}
function fxMarkup(side){
 const fx=battle.playFx;let html='';
 if(side==='enemy'&&battle.enemy.shiny&&battle.intro)html+='<span class="shiny-burst"></span>';
 if(!fx||fx.on!==side)return html;
 if(fx.damage)html+='<span class="dmg-pop'+(fx.factor>1?' strong':fx.factor<1?' weak':'')+'">−'+fx.damage+'</span>';
 if(fx.heal)html+='<span class="dmg-pop heal">+'+fx.heal+'</span>';
 if(fx.tick)html+='<span class="dmg-pop weak">−'+fx.tick+'</span>';
 
 
 return html;
}
function spriteClass(side,mon){
 const fx=battle.playFx;let cls=side==='enemy'?'enemy-sprite':'player-sprite';
 if(mon.shiny)cls+=' shiny';
 if(mon.status)cls+=' st-'+mon.status;
 if(battle.intro||(side==='enemy'&&battle.swapIn))cls+=' intro';
 if(fx&&fx.on===side&&fx.damage)cls+=' hit';
 if(fx&&fx.on===side&&fx.throw)cls+=' captured';
 if(side==='enemy'&&battle.finishing&&battle.outcome==='capture')cls+=' caught-final';
 if(fx&&fx.on===side&&fx.breakout)cls+=' breakout';
 if(fx&&fx.attacker===side)cls+=' lunge';
 if(side==='enemy'&&battle.enemy.hp===0)cls+=fx?.damage?' fainted-after':' fainted-final';
 if(side==='player'&&mon.hp===0)cls+=fx?.damage?' fainted-after':' fainted-final';
 return cls;
}
const isBoss=()=>!!(battle.wild.boss||M.SPECIES[battle.enemy.species].boss);
function battleXp(){
 const g=battle.xpGain,mon=g&&[...state.team,...state.reserve].find(m=>m.id===g.id);if(!mon)return '';
 const need=M.threshold(mon.level),up=mon.level-g.level,to=mon.level>=M.MAX_LEVEL?100:Math.round(mon.xp/need*100),from=up?0:Math.round(g.xp/M.threshold(g.level)*100);
 return '<div class="battle-xp">'+art(mon.species,mon.shiny?'shiny':'')+'<div class="battle-xp-info"><div class="xp-caption"><strong>'+nm(mon)+' · Lv. '+(up?g.level+' → '+mon.level:mon.level)+'</strong>'+(up?'<span class="lvl-up">LEVEL UP!</span>':'<span>+'+(mon.xp-g.xp)+' EP</span>')+'</div><div class="xp-track big"><span style="--from:'+from+'%;--to:'+to+'%"></span></div><small>EP '+(mon.level>=100?'Max.':mon.xp+' / '+need)+'</small></div></div>';
}
// Compact element glyphs. The type label stays visible for accessibility.
const battleGlyphs={
 fire:'M12 2C14 9 5 9 8 15Q4 14 5 10C-2 23 21 27 20 14Q20 9 16 7L16 11Q16 5 12 2ZM12 14Q17 20 12 20Q7 20 12 14Z',
 water:'M12 2C10 6 4 11 4 15A8 8 0 0 0 20 15C20 11 14 6 12 2ZM7 14L9 14Q9 18 13 18L13 20Q7 20 7 14Z',
 nature:'M3 21L5 16Q0 6 21 3Q21 22 8 18L18 7L4 22Z',
 electric:'M13 1L3 14H11L9 23L21 9H13L16 1Z',
 air:'M2 9H14A2 2 0 1 0 12 7H9A5 5 0 1 1 14 12H2ZM4 14H17A4 4 0 1 1 13 18H16A1 1 0 1 0 17 17H4Z',
 rock:'M2 16L7 6L16 3L22 15L17 21H6ZM6 15L13 12L15 6L9 8ZM9 17L16 18L19 15L15 14Z',
 bug:'M11 11Q2 0 2 10Q2 16 8 15Q2 21 8 21Q11 20 11 16ZM13 11Q22 0 22 10Q22 16 16 15Q22 21 16 21Q13 20 13 16ZM12 10L8 3L12 6L16 3Z',
 ice:'M11 1H13V5L16 3V6L13 8V10L21 6L22 8L15 12L22 16L21 18L13 14V16L16 18V21L13 19V23H11V19L8 21V18L11 16V14L3 18L2 16L9 12L2 8L3 6L11 10V8L8 6V3L11 5Z',
 neutral:'M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z'
};
function battleGlyph(move){
 const path=battleGlyphs[typeClass(move.type)];
 return '<svg class="move-glyph" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd"><path d="'+path+'"/></svg>';
}
function battleButtons(ours){
 if(battle.finishing)return battleXp()+'<button class="primary-action" data-action="end">'+(battle.outcome==='defeat'?'Zurück ins Heilhaus':evolveQueue.length?'Weiter …':'Weiter erkunden')+'</button>';
 const lock=battle.locked?' disabled':'';
 if(battle.bag){
  const usable=[...M.USABLE,'superstone'].filter(id=>itemCount(id)>0&&!M.stoneMove(id)&&!(id==='superstone'&&(battle.trainer||isBoss())));
  return '<div class="battle-actions">'+(usable.length?usable.map(id=>'<button data-action="battleitem" data-id="'+id+'"'+lock+'><strong>'+M.ITEMS[id].icon+' '+M.ITEMS[id].name+'</strong><small>×'+itemCount(id)+'</small></button>').join(''):'<p class="capture-hint">Deine Tasche ist leer.</p>')+'<button data-action="bagclose">Zurück</button></div>';
 }
 const choices=state.team.filter(m=>m.hp>0&&m.id!==ours.id),noCatch=battle.trainer||isBoss();
 return '<div class="battle-actions moves-'+M.moves(ours).length+'">'+M.moves(ours).map((move,index)=>'<button data-action="attack" data-id="'+index+'" class="attack-button attack-'+typeClass(move.type)+'"'+lock+'>'+battleGlyph(move)+'<strong>'+(move.special?'💖 ':'')+esc(move.name)+'</strong><span class="move-meta">'+badge(move.type)+(move.type2?badge(move.type2):'')+(move.status?'<em>'+M.STATUS[move.status].short+'</em>':'')+(move.effect?'<em title="'+esc(M.MOVE_EFFECTS[move.effect].desc)+'">'+M.MOVE_EFFECTS[move.effect].icon+'</em>':'')+(move.power>0?'<b class="move-power" aria-label="Stärke '+move.power+'">ST '+move.power+'</b>':'')+'</span></button>').join('')+'</div><div class="battle-actions three"><button data-action="bag"'+lock+'>Tasche</button><button class="catch-button" data-action="catch" '+(state.stones===0||noCatch||battle.locked?'disabled':'')+'>◆ Fangen <small>('+state.stones+')'+(noCatch?'':' · ~'+Math.round(catchOdds()*100)+' %')+'</small></button><button data-action="flee"'+lock+(noCatch?' disabled':'')+'>Fliehen</button></div>'+(choices.length?'<div class="switch-row"><select id="switchMonster" aria-label="Weedmon wechseln">'+choices.map(mon=>'<option value="'+mon.id+'">'+nm(mon)+' · '+mon.hp+' KP'+(mon.status?' · '+M.STATUS[mon.status].short:'')+'</option>').join('')+'</select><button data-action="switch"'+lock+'>Wechseln</button></div>':'')+'<p class="capture-hint">'+(battle.trainer?'Arenakampf: Fangen und Fliehen sind nicht möglich.':isBoss()?'Dieses Weedmon lässt sich nicht fangen und nicht abschütteln!':'Schwäche das wilde Weedmon, bevor du es fängst. Weedmons mit Statuseffekt sind leichter zu fangen.')+'</p>';
}
function renderBattle(){
 battle.playFx=battle.fx&&battle.fx!==battle.lastFx&&!battle.finishing?battle.fx:null;
 if(battle.playFx)battle.lastFx=battle.playFx;
 const ours=battle.visualOurs||M.active(state)||state.team.find(m=>m.id===state.activeId)||state.team[0],enemy=battle.enemy,boss=isBoss(),tr=battle.trainer;
 const title=tr?esc(tr.leader):name(enemy.species);
 const eyebrow=tr?(tr.kind==='arena'?'Arenakampf · '+esc(tr.type)+'-Arena':tr.kind==='road'?'Trainerkampf':'Team Nebelkralle'):boss?(battle.wild.cave?'Höhlenwächter':'Bosskampf'):M.SPECIES[enemy.species].mythical?'✧ Mythische Begegnung':M.SPECIES[enemy.species].legendary?'✦ Legendäre Begegnung':M.SPECIES[enemy.species].elite?'◆ Elite-Begegnung':enemy.shiny?'✦ Holo-Begegnung':battle.wild.fished?'🎣 Am Haken!':'Wilde Begegnung';
 const dots=tr?'<div class="trainer-dots">'+tr.team.map((m,i)=>'<i class="'+(m.hp<=0?'out':i===tr.idx?'now':'')+'"></i>').join('')+'</div>':'';
 const weather=battle.weather?'<span class="weather-chip">'+({Regen:'🌧 Regen',Gewitter:'⛈ Gewitter',Schnee:'❄ Schnee'}[battle.weather]||'')+'</span>':'';
 show('battle',heading(eyebrow,title,'<span class="battle-region">'+esc(battle.area)+weather+dots+'</span><button class="battle-sound" data-action="battlesound" aria-label="Kampf-Sound '+(MWBattleFX.sound?'ausschalten':'einschalten')+'">♪ '+(MWBattleFX.sound?'An':'Aus')+'</button>')+'<div class="arena'+(boss?' boss':M.SPECIES[enemy.species].mythical?' mythical-arena':M.SPECIES[enemy.species].legendary?' legendary-arena':M.SPECIES[enemy.species].elite?' elite-arena':'')+(tr?' trainer':'')+(battle.night?' night':'')+' area-'+battle.areaClass+'"><canvas class="battle-landscape" aria-hidden="true"></canvas><div class="arena-platform enemy-platform ring-'+typeClass(M.SPECIES[enemy.species].type)+'"></div><div class="arena-platform player-platform ring-'+typeClass(M.SPECIES[ours.species].type)+'"></div><div class="arena-enemy">'+statCard(enemy,'enemy')+'<div class="sprite-wrap">'+art(enemy.species,spriteClass('enemy',enemy),true)+fxMarkup('enemy')+'</div></div><div class="arena-player"><div class="sprite-wrap">'+auraMarkup(ours.hp>0?M.auraFor(state,ours):null)+art(ours.species,spriteClass('player',ours),true)+fxMarkup('player')+'</div>'+statCard(ours,'player')+'</div><canvas class="battle-effects" aria-hidden="true"></canvas>'+(battle.playFx?.move?'<div class="battle-move-title">'+esc(battle.playFx.move)+'</div>':'')+'</div><p class="battle-log" role="status" aria-live="polite"><span>'+battle.log+'</span></p>'+battleButtons(ours));
 MWBattleFX.mount(content.querySelector?.('.arena'),{area:battle.areaClass,night:battle.night,weather:battle.weather,intro:battle.intro,swapIn:battle.swapIn,boss,rare:enemy.shiny||M.SPECIES[enemy.species].legendary||M.SPECIES[enemy.species].mythical,fx:battle.playFx});
 battle.intro=false;battle.swapIn=false;
}
const AREA_CLASS={Sonnenruh:'village',Silberfluss:'river',Mooswald:'forest','Südwald':'forest',Ostweiden:'meadow',Frosthang:'snow',Glutsenke:'ash',Wiese:'meadow',Wald:'forest',Tannenwald:'forest',Schneefeld:'snow','Wüste':'sand',Vulkanland:'ash',Sumpf:'swamp','Blütenwiese':'village',Bergland:'mountain',See:'river','Höhle':'cave'};
function baseBattle(extra){
 for(const m of state.team)M.clearBattleMods(m);if(extra?.enemy)M.clearBattleMods(extra.enemy);for(const m of extra?.trainer?.team||[])M.clearBattleMods(m);
 return {finishing:false,outcome:'',intro:true,locked:false,fx:null,bag:false,weather:hooks.weather?.()||'',night:!!hooks.isNight?.(),...extra};
}
function startEncounter(wild,area){
 if(!state.team.length){renderStarter();return false;}
 const ours=M.active(state);
 if(!ours){M.heal(state);setSave();hooks.onDefeat?.();return false;}
 state.activeId=ours.id;M.see(state,wild.species);M.count(state.fought,wild.species);setSave();
 const enemy=M.creature(wild.species,wild.level,0,!!wild.shiny);
 const boss=wild.boss||M.SPECIES[wild.species].boss;
 const log=wild.adventureRole==='boss'?'Das entfesselte Labor-Experiment greift an!':wild.adventureRole==='duel'?'Der Revierkampf beginnt!':wild.adventureRole==='ghost'?'Ein Weedmon materialisiert sich aus dem Nebel!':wild.bounty?'📋 Gesucht: <strong>'+esc(wild.title)+'</strong>, das '+name(wild.species)+', stellt sich zum Kampf!':M.SPECIES[wild.species].boss?'Der Schattenflaum stellt sich dir in den Weg!':wild.boss?'Ein mächtiges '+name(wild.species)+' bewacht die Schatztruhe!':M.SPECIES[wild.species].mythical?'✧ Das mythische '+name(wild.species)+' erscheint!':M.SPECIES[wild.species].legendary?'✦ Das legendäre '+name(wild.species)+' erscheint!':M.SPECIES[wild.species].elite?'◆ Ein Elite-Weedmon, '+name(wild.species)+', stellt sich dir!':wild.shiny?'✦ Ein Holo-'+name(wild.species)+' erscheint! Was für ein seltener Anblick!':'Ein wildes '+name(wild.species)+' erscheint!';
 battle=baseBattle({wild,enemy,area:String(area).split(' · ')[0],areaClass:AREA_CLASS[wild.biome||area]||(String(area).startsWith('Höhle')?'cave':'')||'meadow',log});
 if(boss)battle.wild={...wild,boss:true};
 renderBattle();return true;
}
function startArena(arena){startTrainer({...arena,kind:'arena'});}
function startTrainer(tr){
 const ours=M.active(state);
 if(!ours){dialog(trainerNpc(tr),'Dein Team ist erschöpft. Lass es zuerst im Heilhaus versorgen!',[['close','Okay',true]]);return;}
 const team=tr.team.map((m,i)=>M.creature(m.species,m.level,-1-i));
 for(const m of team)M.see(state,m.species);
 const areaClass=tr.kind==='arena'?'arena':AREA_CLASS[hooks.biomeHere?.()]||'meadow';
 battle=baseBattle({wild:{key:tr.key,trainer:true},trainer:{...tr,team,idx:0},enemy:team[0],area:tr.town||hooks.regionHere?.()||'',areaClass,log:esc(tr.leader)+' schickt '+name(team[0].species)+' in den Kampf!'});
 M.count(state.fought,team[0].species);setSave();renderBattle();
}
function trainerNpc(tr){return tr.kind==='arena'?arenaNpc(tr):{id:'trainer',key:tr.key,kind:tr.kind,name:tr.leader,pal:tr.pal||{}};}
let pendingTrainer=null;
function eggCard(){
 const sp=state.items.sternsplitter||0;
 return '<h3>✧ Sternen-Ei</h3><article class="item-card egg-card"><span class="item-icon">🌠</span><div><strong>Sternen-Ei <small>du hast '+sp+'× Sternensplitter</small></strong><small>Gegen '+M.STAR_EGG_COST+' Sternensplitter. Darin schläft ein Weltraum-Weedmon – 30 % Chance auf ein Holo!</small></div><div class="buy"><button data-action="stareegg" '+(sp>=M.STAR_EGG_COST&&state.eggs.length<M.EGG_MAX?'':'disabled')+'>'+M.STAR_EGG_COST+' ✧</button></div></article>'+'<h3>🥚 Geheimnisvolles Ei</h3><article class="item-card egg-card"><span class="item-icon">🥚</span><div><strong>Weedmon-Ei <small>'+state.eggs.length+'/'+M.EGG_MAX+' unterwegs</small></strong><small>Niemand weiß, was darin schläft. Schlüpft nach etwa '+M.EGG_STEPS+' Schritten – manchmal sogar ein Holo!</small></div><div class="buy"><button data-action="buyegg"'+(state.eggs.length>=M.EGG_MAX||state.gold<M.EGG_PRICE?' disabled':'')+'>🪙 '+M.EGG_PRICE+'</button></div></article>';
}
/* ---------- Zufallsereignisse & Reisende ---------- */
let hurtPending=null;
const HEAL_ORDER=['potion','hyperpotion','superpotion'];
/* Straßen-Ereignisse: Text mit frei belegbaren Knöpfen. run() gibt Text (zweite Seite), null (schließen) oder false (Kampf läuft) zurück */
let roadPending=null;
function roadEvent(who,title,text,opts){roadPending={who,title,opts};dialog(who,text,opts.map((o,i)=>['rev'+i,o.label,!!o.primary]),title);}
function helpHurt(ev,done){
 hurtPending={ev,done};const has=HEAL_ORDER.find(id=>state.items[id]>0);
 dialog({mon:ev.species,name:'Verletztes Weedmon'},'Ein verletztes <strong>'+name(ev.species)+'</strong> (Lv. '+ev.level+') liegt im Gras und schaut dich mit großen Augen an. '+(has?'Willst du ihm einen '+M.ITEMS[has].name+' geben?':'Du hast leider keinen Heiltrank dabei.'),has?[['hurtheal','💊 '+M.ITEMS[has].name+' geben',true],['close','Weitergehen']]:[['close','Weitergehen',true]]);
}
const TRAVELER_LINES=[
 r=>'Ich bin auf dem Weg von '+r.from+' nach '+r.to+'. Die Straßen sind sicherer als die Wildnis!',
 r=>'Hast du schon das Kopfgeld-Brett im Heilhaus gesehen? Da gibt es gutes Geld.',
 r=>'Im Gebüsch raschelt es manchmal. Ich hab gehört, dort verstecken sich seltene Weedmons!',
 r=>'Nachts taucht ein seltsamer Wanderer auf … Er verkauft Dinge, die es sonst nirgends gibt.',
 r=>'Mein Weedmon ist müde. Wir machen gleich Pause in '+r.to+'.',
 r=>'Pass auf Diebe auf! Manche Weedmons klauen Taschen und rennen davon.'
];
function challenge(tr){
 if(tr.kind==='traveler'&&offerQuest(tr,(tr.seed||0)+7777,'Hey, warte mal! Du bist doch Trainer, oder?'))return;
 if(tr.kind==='traveler'){talking=tr;dialog(tr,TRAVELER_LINES[(tr.seed+(talkCount++))%TRAVELER_LINES.length](tr.route),[['close','Gute Reise!',true]]);return;}
 if(tr.kind==='cart'){talking=tr;renderShop('Willkommen an meinem Karren! Ich ziehe von Dorf zu Dorf – heute unterwegs von '+esc(tr.route.from)+' nach '+esc(tr.route.to)+'.',tr,null);return;}
 if(tr.kind==='blackmarket'){renderMarket();return;}
 if(tr.kind==='nightshop'){talking=tr;renderShop('Psst … Ich bin nur bei Nacht hier. Bei Sonnenaufgang bin ich wieder fort. Was ich habe, findest du in keinem Laden.',tr,M.NIGHT_STOCK);return;}
 if(tr.kind==='road'&&state.beaten.includes(tr.key)){const rematch=MWLegends.rematch(state,tr,M);if(rematch)tr=rematch;}
 const npc=trainerNpc(tr),beaten=!['nemesis','champion'].includes(tr.kind)&&state.beaten.includes(tr.key);talking=npc;pendingTrainer=tr;
 if(tr.kind==='hunter'){dialog(npc,esc(tr.intro)+'<span class="reward">'+tr.team.length+' Weedmons · Lv. '+tr.team[0].level+(tr.team.length>1?'–'+tr.team.at(-1).level:'')+'</span>',[['trainerfight','⚔ Herausforderung annehmen',true],['hunterescape','Entkommen']]);return;}
 if(beaten){dialog(npc,tr.kind==='road'?'Du warst echt stark! Ich trainiere weiter, dann sehen wir uns wieder.':'Grrr … Das wirst du noch bereuen!',[['close','Bis dann!',true]]);return;}
 dialog(npc,esc(tr.intro)+'<span class="reward">'+tr.team.length+' Weedmons · Lv. '+tr.team[0].level+(tr.team.length>1?'–'+tr.team[tr.team.length-1].level:'')+'</span>',[['trainerfight','Kampf!',true]]);
}
function finish(outcome,message){
 for(const m of state.team)M.clearBattleMods(m);
 if(outcome==='defeat'&&battle.trainer?.kind==='nemesis')MWLegends.rematchResult(state,battle.trainer,'loss');
 if(outcome==='defeat'&&battle.trainer?.kind==='champion'){const was=MWLegends.state(state).champion;MWLegends.championResult(state,'loss');message+='<span class="reward">'+(was?'Der Champion-Titel ist verloren. Du kannst ihn zurückerobern!':'Trainiere weiter und fordere die Liga erneut heraus.')+'</span>';}
 if(battle.trainer?.kind==='hunter'&&outcome==='defeat'){MWFrontiers.hunterResult(state,'loss');message+='<span class="reward">Der Kopfgeldjäger zieht sich zurück. Die Gilde lässt dich vorerst in Ruhe.</span>';}
 if(outcome==='defeat'&&battle.trainer?.kind==='rival'){M.rivalLost(state);rivalSpot=null;message+='<span class="reward">'+esc(battle.trainer.leader)+': „'+esc(battle.trainer.lose)+'“</span>';}
 if(battle.wild?.rumorKey&&(outcome==='win'||outcome==='capture')){M.rumorDone(state,battle.wild.rumorKey);if(state.waypoint&&state.waypoint.x===battle.wild.x&&state.waypoint.y===battle.wild.y)state.waypoint=null;}
 if(battle.wild?.bounty&&(outcome==='win'||outcome==='capture')){const b=M.completeBounty(state,battle.wild.bountyKey);if(b){message+='<span class="reward">📋 Kopfgeld für '+esc(b.title)+' kassiert: +'+b.reward+' Taler und 1× '+M.ITEMS[b.item].name+'!</span>';M.message(state,'bounty'+b.key,'Kopfgeld-Brett','Kopfgeld kassiert','Du hast '+b.title+', das '+M.SPECIES[b.species].name+', gestellt. '+b.reward+' Taler und 1× '+M.ITEMS[b.item].name+' gehören dir. Neue Aushänge gibt es jeden Tag an jedem Heilhaus.');hooks.say?.('Kopfgeld kassiert!');}}
 if(battle.wild?.thief&&(outcome==='win'||outcome==='capture')){const g=30+battle.enemy.level*8,it=['hyperpotion','superstone','revive','superpotion'][Math.floor(Math.random()*4)];state.gold+=g;state.items[it]=Math.min(M.ITEM_MAX,(state.items[it]||0)+1);message+='<span class="reward">💰 Die Diebesbeute gehört dir: +'+g+' Taler und 1× '+M.ITEMS[it].name+'!</span>';}
 battle.finishing=true;battle.outcome=outcome;battle.log=message;battle.locked=false;M.fixActive(state);
 setSave();hooks.onEncounterEnd?.(battle.wild,outcome);renderBattle();
}
function earn(mon,amount){
 if(battle&&(!battle.xpGain||battle.xpGain.id!==mon.id))battle.xpGain={id:mon.id,level:mon.level,xp:mon.xp};
 const old=mon.level,levels=M.gainXP(mon,amount),learned=levels?M.newMoves(mon,old):[];const up=levels?M.befriend(mon,2*levels):0;
 if(M.canEvolve(mon)&&!evolveQueue.includes(mon.id))evolveQueue.push(mon.id);
 return ' '+nm(mon)+' erhält '+amount+' EP.'+(levels?' Level '+mon.level+' erreicht – volle KP!':'')+learned.map(n=>' Neue Attacke verfügbar: <strong>'+n+'</strong>!').join('')+tierUp(mon,up);
}
/* EP-Teiler: das kämpfende Weedmon bekommt alles, alle anderen fitten Team-Mitglieder drei Viertel */
function earnTeam(ours,amount){
 let text=earn(ours,amount);
 const others=state.team.filter(m=>m!==ours&&m.hp>0),share=Math.max(1,Math.round(amount*0.75));
 if(!others.length)return text;
 text+=' Das restliche Team erhält je '+share+' EP.';
 for(const m of others){const old=m.level,levels=M.gainXP(m,share);if(!levels)continue;
  const learned=M.newMoves(m,old),up=M.befriend(m,2*levels);
  if(M.canEvolve(m)&&!evolveQueue.includes(m.id))evolveQueue.push(m.id);
  text+=' '+nm(m)+' erreicht Level '+m.level+'!'+learned.map(n=>' Neue Attacke verfügbar: <strong>'+n+'</strong>!').join('')+tierUp(m,up);}
 return text;
}
function effectLog(user,uname,target,tname,hit){
 const e=hit.eff||{};let t='';
 if(e.hits)t+=' '+e.hits+' Treffer!';
 if(e.heal)t+=' '+uname+' erholt sich (+'+e.heal+' KP).';
 if(e.recoil)t+=' '+uname+' erleidet Rückstoß (−'+e.recoil+').';
 if(e.boost)t+=' '+uname+'s Angriff steigt! ⬆';
 if(e.weaken)t+=' '+tname+'s Verteidigung sinkt! ⬇';
 if(e.shield)t+=' '+uname+' errichtet einen Schutz. 🛡';
 return t;
}
function chooseMove(attacker,defender){
 const list=M.moves(attacker),d=M.SPECIES[defender.species].type;
 if(Math.random()<0.35)return list[Math.floor(Math.random()*list.length)];
 return list.reduce((best,m)=>(m.power*M.effectiveness(m.type,d)>best.power*M.effectiveness(best.type,d)?m:best),list[0]);
}
function statusText(mon,hit){return hit.status?' '+nm(mon)+' ist jetzt '+M.STATUS[hit.status].name.toLowerCase()+'!':'';}
function enemyDown(log){
 const ours=M.active(state)||state.team.find(m=>m.id===state.activeId),enemy=battle.enemy,tr=battle.trainer;
 if(battle.masteryEnemy===enemy)return;battle.masteryEnemy=enemy;
 state.wins++;M.count(state.defeated,enemy.species);
 const mastery=battle.lastAttackerId!=null?M.recordMastery(state,battle.lastAttackerId,enemy.level):null;
 const bossMul=M.SPECIES[enemy.species].boss||battle.wild.boss?4:tr?2:1,gold=M.reward(enemy.level)*bossMul;state.gold+=gold;
 if(M.SPECIES[enemy.species].boss)state.stats.boss++;
 battle.locked=true;battle.log=log;renderBattle();
 let text=log+' '+name(enemy.species)+' ist besiegt! +'+gold+' Taler.'+(ours?earnTeam(ours,(12+enemy.level*4)*(tr?2:1)):'');
 if(mastery?.rankUp)text+='<span class="reward">⚔ '+esc(nm(mastery.mon))+' ist jetzt '+esc(mastery.info.title)+'!'+(mastery.aura?' Aura freigeschaltet: '+esc(M.AURAS[mastery.aura].name):'')+'</span>';
 if(mastery?.prestigeReady)text+='<span class="reward">✧ '+esc(nm(mastery.mon))+' kann einen neuen Prestige-Rang aktivieren!</span>';
 if(ours){const up=M.befriend(ours,tr?4:3);text+=tierUp(ours,up);
  if(M.natureOf(ours)==='glueckspilz'&&Math.random()<0.3){const lucky=5+enemy.level*2;state.gold+=lucky;text+=' 🍀 '+nm(ours)+' hat '+lucky+' Taler gefunden!';}}
 if(tr&&tr.idx<tr.team.length-1){
  later(()=>{if(!battle)return;tr.idx++;battle.enemy=tr.team[tr.idx];battle.lastAttackerId=null;M.count(state.fought,battle.enemy.species);battle.swapIn=true;battle.fx=null;battle.locked=false;battle.log=text+' '+esc(tr.leader)+' schickt '+name(battle.enemy.species)+' in den Kampf!';setSave();renderBattle();},1080);
  return;
 }
 if(tr?.kind==='nemesis'||tr?.kind==='champion'){
  state.gold=Math.min(999999,state.gold+tr.reward);
  if(tr.kind==='nemesis'){MWLegends.rematchResult(state,tr,'win');text+='<span class="reward">⚔ Rivale besiegt! Er wird weiter trainieren. +'+tr.reward+' Taler</span>';}
  else {const defending=MWLegends.state(state).champion;MWLegends.championResult(state,'win');text+='<span class="reward">🏆 '+(defending?'Titel verteidigt!':'Du bist Liga-Champion!')+' +'+tr.reward+' Taler</span>';}
  later(()=>battle&&finish('trainer',text),1050);return;
 }
 if(tr?.kind==='hunter'){
  state.gold+=tr.reward;MWFrontiers.hunterResult(state,'win');text+='<span class="reward">🏅 Kopfgeldjäger besiegt! +'+tr.reward+' Taler · Dein Ruf steigt.</span>';later(()=>battle&&finish('trainer',text),1050);return;
 }
 if(tr&&tr.kind!=='arena'){
  if(tr.kind==='road')MWLegends.remember(state,tr);
  state.gold+=tr.reward;if(!state.beaten.includes(tr.key))state.beaten.push(tr.key);
  if(tr.kind==='rival'){const r=M.rivalBeaten(state,tr);rivalSpot=null;state.beaten=state.beaten.filter(k=>!k.startsWith('rival'));text+='<span class="reward">'+esc(tr.leader)+': „'+esc(tr.win)+'“ +'+tr.reward+' Taler'+(r?.final?' · 10× Sternbonbon'+(r.egg?' · 🥚 seltenes Ei':''):'')+'</span>';later(()=>battle&&finish('trainer',text),1050);return;}
  const statKey={road:'trainers',grunt:'grunts',commander:'commander',morgrim:'morgrim'}[tr.kind];state.stats[statKey]=(state.stats[statKey]||0)+1;
  const outro={road:'Wow, du bist richtig gut!',grunt:'Argh! Das war nicht das letzte Mal! Team Nebelkralle vergisst nichts!',commander:'Unmöglich … Ich muss dem Nebelfürsten Bericht erstatten. Er wartet am Ende des alten Pfads im Mooswald …',morgrim:'Der Nebel … lichtet sich. Vielleicht war ich im Unrecht. Team Nebelkralle löst sich auf.'}[tr.kind];
  if(tr.kind==='morgrim')M.message(state,'morgrim','Ältester Ruben','Du hast es geschafft!','Ganz Sonnenruh hat gesehen, wie sich der Nebel lichtet! Komm zu mir, du hast dir eine große Belohnung verdient.');
  text+='<span class="reward">'+esc(tr.leader)+': „'+esc(outro)+'“ +'+tr.reward+' Taler</span>';
  later(()=>battle&&finish('trainer',text),1050);return;
 }
 if(tr){
  const first=M.addBadge(state,tr),bonus=150+tr.level*10;state.gold+=bonus;
  if(first)M.message(state,'badge'+tr.key,esc(tr.leader),tr.type+'-Orden erhalten!','Glückwunsch! Du hast mich in '+tr.town+' besiegt. Der '+tr.type+'-Orden gehört jetzt dir. Du findest ihn in der Orden-App auf deinem Handy.');
  text+=first?'<span class="reward">🏅 '+esc(tr.type)+'-Orden von '+esc(tr.town)+' erhalten! +'+bonus+' Taler</span>':' Du hast die Arena erneut gewonnen! +'+bonus+' Taler.';
  const ms=first?M.badgeMilestone(state):null;
  if(ms){const items=Object.entries(ms.items).map(([id,c])=>c+'× '+M.ITEMS[id].name).join(', ');
   text+='<span class="reward milestone">🏆 '+ms.n+' Orden! Neuer Titel: <strong>„'+esc(ms.title)+'“</strong> · +'+ms.gold+' Taler · '+items+(ms.egg?' · 🥚 ein seltenes Ei':'')+'</span>';
   M.message(state,'milestone'+ms.n,'Arena-Verband','🏆 '+ms.n+' Orden – '+ms.title+'!','Unglaublich! Du hast '+ms.n+' verschiedene Arenen bezwungen. Ab sofort trägst du den Titel „'+ms.title+'“. Als Belohnung: '+ms.gold+' Taler, '+items+(ms.egg?' und ein seltenes Weedmon-Ei, das mit etwas Glück schillert.':'.'));}
  later(()=>battle&&finish('badge',text),1050);return;
 }
 if(battle.wild.boss&&battle.wild.cave){state.caveBosses.push(battle.wild.key);text+=' Der Weg zur Schatztruhe ist frei!';}
 later(()=>battle&&finish('win',text),1050);
}
function oursFainted(log){
 const ours=state.team.find(m=>m.id===state.activeId);
 log+=' '+nm(ours)+' ist erschöpft.';M.befriend(ours,-3);
 const replacement=M.active(state);
 if(!replacement){battle.log=log;setSave();renderBattle();later(()=>battle&&finish('defeat',log+' Dein Team ist erschöpft.'),700);return true;}
 state.activeId=replacement.id;battle.log=log+' '+nm(replacement)+' übernimmt!';return false;
}
function enemyTurn(prefix){
 if(!battle||battle.finishing)return;
 const ours=M.active(state),enemy=battle.enemy;
 if(!ours){finish('defeat',prefix+' Dein Team ist erschöpft.');return;}
 let log='';
 const pre=M.statusBeforeTurn(enemy);
 if(pre&&pre.skip){log=name(enemy.species)+' '+pre.text;battle.fx=null;}
 else{
  if(pre)log=name(enemy.species)+' '+pre.text+' ';
  const move=chooseMove(enemy,ours),hit=M.strike(enemy,ours,move,Math.random,battle.weather);
  log+=name(enemy.species)+' nutzt '+move.name+' (−'+hit.damage+' KP).'+(hit.factor>1?' Sehr effektiv!':'')+statusText(ours,hit)+effectLog(enemy,name(enemy.species),ours,nm(ours),hit);
  if(ours.hp===0&&(ours.friend|0)>=100&&Math.random()<0.15){ours.hp=1;log+=' 💞 '+nm(ours)+' hält dir zuliebe durch!';}
  battle.fx={on:'player',attacker:'enemy',ko:ours.hp===0,power:move.power,special:move.special,damage:hit.damage,factor:hit.factor,type:move.type,move:move.name};
 }
 const tickE=M.statusAfterTurn(enemy);
 if(tickE)log+=' '+name(enemy.species)+' '+tickE.text+' (−'+tickE.damage+').';
 if(ours.hp>0){const tickO=M.statusAfterTurn(ours);if(tickO)log+=' '+nm(ours)+' '+tickO.text+' (−'+tickO.damage+').';}
 if(enemy.hp===0){if(ours.hp===0){if(oursFainted(log))return;log=battle.log;}enemyDown(log);return;}
 if(ours.hp===0&&battle.fx?.damage){
  const current=battle;battle.visualOurs=ours;battle.log=log;battle.locked=true;setSave();renderBattle();
  later(()=>{if(battle!==current)return;battle.visualOurs=null;battle.fx=null;if(oursFainted(log))return;battle.locked=false;setSave();renderBattle();},950);return;
 }
 if(ours.hp===0){if(oursFainted(log))return;}else battle.log=log;
 const current=battle;battle.locked=true;setSave();renderBattle();
 later(()=>{if(battle!==current||battle.finishing)return;battle.locked=false;battle.fx=null;renderBattle();},battle.fx?.damage?900:300);
}
function queueEnemy(log){battle.log=log;battle.locked=true;setSave();renderBattle();later(()=>enemyTurn(log),920);}
function attack(index){
 const ours=M.active(state),enemy=battle.enemy,move=M.moves(ours)[index];
 if(!move||battle.locked)return;
 const pre=M.statusBeforeTurn(ours);
 if(pre&&pre.skip){battle.fx=null;queueEnemy(nm(ours)+' '+pre.text);return;}
 const hit=M.strike(ours,enemy,move,Math.random,battle.weather);battle.lastAttackerId=ours.id;
 let log=(pre?nm(ours)+' '+pre.text+' ':'')+nm(ours)+' nutzt '+move.name+' (−'+hit.damage+' KP).';
 if(hit.factor>1)log+=' Sehr effektiv!';else if(hit.factor<1)log+=' Wenig effektiv.';
 if(hit.boost>1)log+=' Das Wetter verstärkt die Attacke!';
 log+=statusText(enemy,hit)+effectLog(ours,nm(ours),enemy,name(enemy.species),hit);
 battle.fx={on:'enemy',attacker:'player',ko:enemy.hp===0,power:move.power,special:move.special,damage:hit.damage,factor:hit.factor,type:move.type,move:move.name};
 if(enemy.hp===0){enemyDown(log);return;}
 queueEnemy(log);
}
// Fangglück: jeder misslungene Wurf im selben Kampf erhöht die Chance um 5 % (max. +25 %)
function catchOdds(kind='stone'){return Math.min(.95,M.captureChance(battle.enemy,(kind==='superstone'?0.3:0)+Math.min(.25,(battle.fails||0)*.05)));}
function capture(kind='stone'){
 if(battle.locked||battle.trainer||isBoss())return;
 if(kind==='stone'){if(state.stones<=0)return;state.stones--;}else{if(state.items.superstone<=0)return;state.items.superstone--;}
 const chance=catchOdds(kind),success=Math.random()<chance;if(!success)battle.fails=(battle.fails||0)+1;
 battle.locked=true;battle.bag=false;battle.fx={on:'enemy',throw:true,kind};battle.log='Du wirfst einen '+(kind==='superstone'?'Superstein':'Fangstein')+' …';
 setSave();renderBattle();
 later(()=>{
  if(!battle)return;
  if(success){
   const ours=M.active(state),e=battle.enemy,mon=M.recruit(state,e.species,e.level);
   mon.hp=Math.max(1,e.hp);if(e.status)mon.status=e.status;if(e.shiny){mon.shiny=true;if(!state.shinies.includes(e.species))state.shinies.push(e.species);}
   state.stats.catches++;if(battle.wild.fished)state.stats.fished++;M.count(state.caughtBy,mon.species);
   M.count(mon.shiny?state.cards.holoCaught:state.cards.normalCaught,mon.species);
   const added=state.team.includes(mon)?' im Team.':' in deiner Reserve.';if(ours)M.befriend(ours,1);
   battle.fx={on:'enemy',throw:true,kind};
   finish('capture',(e.shiny?'✦ ':'')+'Gefangen! '+(e.shiny?'Das Holo-':'')+nm(mon)+' ist jetzt'+added+earnTeam(ours,8+e.level*2));return;
  }
  battle.fx={on:'enemy',breakout:true};queueEnemy('Das Weedmon befreit sich aus dem Stein!'+(battle.fails>1?' Aber es wird müde – deine Chance steigt.':''));
 },1150);
}
function battleItem(id){
 if(battle.locked||!M.ITEMS[id]||M.stoneMove(id))return;
 if(id==='superstone'){capture('superstone');return;}
 const ours=M.active(state);
 let target=ours;
 if(M.ITEMS[id].kind==='revive')target=state.team.find(m=>m.hp===0);
 const before=target?target.hp:0;
 if(!M.useItem(state,id,target)){battle.log=M.ITEMS[id].kind==='revive'?'Kein Weedmon in deinem Team ist erschöpft.':M.ITEMS[id].kind==='status'?(ours.status?M.ITEMS[id].name+' hilft nicht gegen „'+M.STATUS[ours.status].name+'“.':nm(ours)+' hat keinen Statuseffekt.'):nm(ours)+' hat schon volle KP.';renderBattle();return;}
 battle.bag=false;
 battle.fx=target===ours&&target.hp>before?{on:'player',heal:target.hp-before}:null;
 queueEnemy('Du benutzt '+M.ITEMS[id].name+'. '+nm(target)+(M.ITEMS[id].kind==='revive'?' ist wieder wach!':M.ITEMS[id].kind==='status'?' ist wieder gesund!':' erholt sich (+'+(target.hp-before)+' KP).'));
}
function switchMon(id){
 const mon=state.team.find(item=>item.id===id&&item.hp>0);
 if(!mon||mon.id===state.activeId||battle.locked)return;
 state.activeId=mon.id;battle.fx=null;queueEnemy(nm(mon)+' betritt den Kampf.');
}
/* ---------- Story-Gegner ---------- */
setInterval(()=>{if(!document.hidden&&state.team.length)state.stats.playtime+=10;},10000);
let rivalSpot=null,rivalAnnounced='';
function rivalActor(x0,y0,x1,y1){
 const due=M.rivalDue(state),h=window.Game?.hero?.();if(!due||!h||!M.active(state)||MW.isCave(h.x,h.y)||MW.settlementAt(h.x,h.y)||Math.abs(h.x-111)+Math.abs(h.y-130)<28){if(!due)rivalSpot=null;return null;}
 if(!rivalSpot||rivalSpot.ch!==due.ch||Math.abs(rivalSpot.x-h.x)+Math.abs(rivalSpot.y-h.y)>30){
  rivalSpot=null;for(const [dx,dy] of [[3,1],[-3,1],[2,-3],[-2,-3],[4,0],[-4,0],[0,4],[1,3],[-1,3],[3,-2]]){const x=h.x+dx,y=h.y+dy;if(MW.walk(x,y)&&!MW.cell(x,y).object&&!MW.settlementAt(x,y)){rivalSpot={x,y,ch:due.ch};break;}}
  if(!rivalSpot)return null;
  if(rivalAnnounced!=='c'+due.ch+'@'+rivalSpot.x+','+rivalSpot.y){rivalAnnounced='c'+due.ch+'@'+rivalSpot.x+','+rivalSpot.y;later(()=>hooks.say?.('„Hey, warte mal!“ – dein Rivale '+M.RIVAL_NAME+' steht plötzlich vor dir!'),200);}
 }
 if(rivalSpot.x<x0||rivalSpot.x>x1||rivalSpot.y<y0||rivalSpot.y>y1)return null;
 return {...M.rivalTrainer(state,due),x:rivalSpot.x,y:rivalSpot.y};
}
function storyActors(x0,y0,x1,y1){
 const step=M.storyStep(state),out=[];
 const rv=rivalActor(x0,y0,x1,y1);if(rv)out.push(rv);
 if(step===7){
  for(let cj=Math.floor(y0/MW.CELL);cj<=Math.floor(y1/MW.CELL);cj++)for(let ci=Math.floor(x0/MW.CELL);ci<=Math.floor(x1/MW.CELL);ci++){
   const s=MW.settlement(ci,cj);if(!s||!s.town)continue;const key='g'+s.key;if(state.beaten.includes(key))continue;
   const x=s.x+5,y=s.y,dist=Math.abs(s.x-111)+Math.abs(s.y-127);if(x<x0||x>x1||y<y0||y>y1)continue;
   out.push({...M.villain('grunt',key,Math.max(8,6+Math.floor(dist/22))),x,y});
  }
 }
 if(step===8){const s=MW.settlement(4,1),x=s.x+5,y=s.y;if(!state.beaten.includes('vesna')&&x>=x0&&x<=x1&&y>=y0&&y<=y1)out.push({...M.villain('commander','vesna',18),x,y,town:s.label});}
 if(step===9){const x=54,y=82;if(!state.beaten.includes('morgrim')&&x>=x0&&x<=x1&&y>=y0&&y<=y1)out.push({...M.villain('morgrim','morgrim',27),x,y,town:'Mooswald'});}
 return out;
}
/* ---------- Arena ---------- */
function arenaNpc(arena){return {id:'arena',key:arena.key,kind:'arena',name:arena.leader,pal:{hair:'#2a2230',skin:'#e2b893',shirt:typeColor(arena.type)}};}
const typeColor=t=>({Natur:'#6fae4e',Feuer:'#d9603f',Wasser:'#3f8fc9',Insekt:'#c9a53f',Stein:'#8a7a62',Luft:'#8a7ac9',Elektro:'#d9c23f',Eis:'#7fc3e0'}[t]||'#4b9d89');
function openArena(settlement){
 if(!settlement)return;
 const arena=M.arenaFor(settlement,MW.hash),npc=arenaNpc(arena),won=state.badges.some(b=>b.key===arena.key);
 talking=npc;currentArena=arena;
 dialog(npc,'Willkommen in der '+badge(arena.type)+'-Arena von '+esc(arena.town)+'! Ich kämpfe mit drei '+esc(arena.type)+'-Weedmons bis Level '+(arena.level+4)+'.'+(won?'<span class="reward">🏅 Du hast meinen Orden schon. Ein Rückkampf bringt trotzdem Taler und EP!</span>':' Besiege alle drei, dann gehört der '+esc(arena.type)+'-Orden dir.'),[['arenafight',won?'Rückkampf!':'Herausfordern!',true],['close','Später']]);
}
let currentArena=null;
/* ---------- Evolution ---------- */
function runEvolution(id){
 const mon=[...state.team,...state.reserve].find(m=>m.id===id);
 if(!mon||!M.canEvolve(mon)){nextEvolution();return;}
 const from=mon.species,into=M.SPECIES[from].evolve.into;
 evolveStep={id,from,into,done:false};
 show('evolve','<div class="evolve-stage"><div class="evolve-glow"></div>'+art(from,'evolve-from',true)+art(into,'evolve-to',true)+'</div><p class="battle-log">Was? '+name(from)+' entwickelt sich!</p>');
 later(()=>{
  if(screen!=='evolve'||evolveStep?.id!==id)return;
  M.evolve(state,mon);setSave();evolveStep.done=true;
  show('evolve','<div class="evolve-stage done"><div class="evolve-glow"></div>'+art(into,'evolve-final',true)+'</div><p class="battle-log"><span>Glückwunsch! '+name(from)+' hat sich zu <strong>'+name(into)+'</strong> entwickelt!</span></p><button class="primary-action" data-action="evolvedone">Super!</button>');
 },2300);
}
function nextEvolution(){
 const id=evolveQueue.shift();
 if(id===undefined){evolveStep=null;overlay.hidden=true;screen='';hooks.onClose?.();return;}
 runEvolution(id);
}
/* ---------- Team management ---------- */
function reserveMon(id){
 if(state.team.length<=1)return;
 const index=state.team.findIndex(mon=>mon.id===id);
 if(index<0)return;
 state.reserve.push(state.team.splice(index,1)[0]);
 if(state.activeId===id)state.activeId=(M.active(state)||state.team[0]).id;
 setSave();renderTeam();
}
function addMon(id){
 if(state.team.length>=M.MAX_TEAM)return;
 const index=state.reserve.findIndex(mon=>mon.id===id);
 if(index<0)return;
 state.team.push(state.reserve.splice(index,1)[0]);
 setSave();renderTeam();
}
/* ---------- Click routing ---------- */
content.addEventListener('click',event=>{
 if(screen==='cards'){cardTable.click(event);return;}
 const button=event.target.closest('button[data-action]');
 if(!button||button.disabled)return;
 const action=button.dataset.action,id=button.dataset.id;
 if(action==='beast'&&id){close();setTimeout(()=>window.Phone?.openBeast?.(id),30);return;}
 if(action==='nickedit'||action==='nicksave'||action==='nickclear'||action==='nickcancel'){
  if(action==='nickedit')nickEdit=Number(id);
  else{if(action==='nicksave')M.setNick(state,Number(id),$('nickInput')?.value||'');else if(action==='nickclear')M.setNick(state,Number(id),'');if(action!=='nickcancel')setSave();nickEdit=null;}
  if(screen==='box')renderBox();else renderTeam();
  if(nickEdit!=null){const inp=$('nickInput');if(inp){inp.focus();inp.select?.();}}
  return;
 }
 if(screen==='hero'||screen==='cloudload'){
  if(action==='cloudask'){renderCloudLoad();return;}
  if(action==='cloudback'){renderHero();return;}
  if(action==='cloudload'){const code=$('cloudCode').value;button.disabled=true;$('cloudError').textContent='Lade Spielstand …';MWOnline.Cloud.load(code).then(()=>{$('cloudError').textContent='Geladen! Das Spiel startet neu …';later(()=>location.reload(),600);}).catch(e=>{button.disabled=false;$('cloudError').textContent=String(e.message||e).includes('fetch')?'Keine Verbindung zum Server.':String(e.message||e);});return;}
  if(action==='gender'){pickGender=id==='w'?'w':'m';const v=$('heroName').value;renderHero();$('heroName').value=v;}
  else if(action==='herodone'){
   const raw=$('heroName').value.trim(),local=window.MWOnline?MWOnline.nameProblem(raw):(raw.length<2?'Bitte gib einen Namen ein.':'');
   if(local){$('heroError').textContent=local;return;}
   button.disabled=true;$('heroError').textContent='Prüfe den Namen …';
   const check=window.MWOnline?MWOnline.checkName(raw):Promise.resolve('');
   check.then(problem=>{
    if(screen!=='hero')return;
    if(problem){button.disabled=false;$('heroError').textContent=problem;return;}
    state.hero={name:M.cleanName(raw),gender:pickGender};
    if(renameNote){renameNote='';state.online=null;state.onlineJoined=false;}
    setSave();hooks.onHero?.();if(!state.team.length)renderStarter();else close();
    window.MWOnline?.Online.submit(true);
   });
  }
  return;
 }
 if(screen==='starter'&&action==='starter'&&M.STARTERS.includes(id)&&!state.team.length){
  M.recruit(state,id,3);setSave();close();hooks.onStarter?.(name(id));return;
 }
 if(screen==='attacklesson'){attackAction(action,id);return;}
 if((screen==='menu'||screen==='box')&&action==='attackmanager'){openMoveManager(Number(id),screen);return;}
 if(action==='close'&&screen!=='battle'){close();return;}
 if((screen==='menu'||screen==='box')&&action==='masteryopen'){const f=M.findMon(state,Number(id));if(f){masteryPick=f.mon.id;masteryBack=screen;renderMastery();}return;}
 if(screen==='mastery'){if(action==='prestigeclaim'){const ok=M.claimPrestige(state,masteryPick);if(ok)setSave();renderMastery(ok?'Neuer Prestige-Rang erreicht!':'Die Voraussetzungen sind noch nicht erfüllt.');return;}if(action==='masteryback'){if(masteryBack==='box')renderBox();else renderTeam();return;}if(action==='auraequip'){const ok=M.equipAura(state,masteryPick,id);if(ok)setSave();renderMastery(ok?(id==='none'?'Aura entfernt.':'Aura ausgerüstet!'):'Noch nicht freigeschaltet.');}return;}
 if(screen==='cityshop'){if(action==='citybuy'){if(!Game.inShadowCity())return;const r=MWShadowCity.buy(state,id,M);if(r.ok)setSave();renderCityShop(r.reason);}return;}
 if(screen==='blackmarket'){if(action==='shadowenter'){close();Game.enterShadowCity();return;}if(action==='marketbuy'){const r=M.buyMarket(state,id);if(r.ok)setSave();renderMarket(r.reason);}return;}
 if(screen==='menu'){
  if(action==='tab'){dexPick=null;bagItem=null;renderMenu(id);}
  else if(action==='lead'){if(M.makeLeader(state,Number(id))){setSave();renderTeam();}}
  else if(action==='reserve')reserveMon(Number(id));
  else if(action==='add')addMon(Number(id));
  else if(action==='evolve'){evolveQueue=[Number(id)];nextEvolution();}
  else if(action==='pickitem'){bagItem=id;renderMenu('bag');}
  else if(action==='bagback'){bagItem=null;renderMenu('bag');}
  else if(action==='useitem'){if(M.stoneMove(bagItem)){openAttackLesson(Number(id),bagItem,'bag');return;}const mon=[...state.team,...state.reserve].find(m=>m.id===Number(id));if(M.useItem(state,bagItem,mon)){setSave();hooks.say?.(M.ITEMS[bagItem].name+' benutzt.');if(!(state.items[bagItem]>0))bagItem=null;}renderMenu('bag');}
  else if(action==='dex'){dexPick=id;renderMenu('dex');}
  else if(action==='dexback'){dexPick=null;renderMenu('dex');}
  return;
 }
 if(screen==='box'){
  if(action==='close'){boxSel=null;boxSwapMode=false;boxConfirm=false;close();return;}
  boxAction(action,id);return;
 }
 if(screen==='photo'){
  if(action==='close'){close();return;}
  if(action==='photocam'){close();window.Game?.camera(true);return;}
  if(action==='photogive'){const j=M.photoJobs(state,photoDay()).find(x=>x.key===id),photos=window.Phone?.recentPhotos?.()||[],dayStart=photoDay()*86400000;
   if(j&&!j.done&&photos.some(p=>p.t>=dayStart&&M.photoFits(j,p))&&M.completePhotoJob(state,j)){setSave();renderPhotoJobs('Wow, das ist perfekt! 🤩 Genau so habe ich es mir vorgestellt. Hier, deine Belohnung: '+j.reward+' Taler und 1× '+M.ITEMS[j.item].name+'.');}else renderPhotoJobs();}
  return;
 }
 if(screen==='board'){
  if(false){}
  else if(action==='bountytake'){const b=lastOffers.find(x=>x.key===id);if(b&&M.acceptBounty(state,b)){setSave();hooks.setWaypoint?.(b.x,b.y,b.title);renderBoard('Angenommen! Das Ziel ist auf deiner Karte markiert – folge dem Pfeil.');}else renderBoard();}
  else if(action==='bountydrop'){if(M.dropBounty(state,id))setSave();renderBoard('Auftrag zurückgegeben.');}
  else if(action==='bountyway'){const b=state.bounties.find(x=>x.key===id);if(b){hooks.setWaypoint?.(b.x,b.y,b.title);close();hooks.say?.('Ziel gesetzt: '+b.title);}}
  return;
 }
 if(screen==='talk'){
  if(action==='trainerfight'){if(pendingTrainer)startTrainer(pendingTrainer);return;}
  if(action==='hunterescape'){if(pendingTrainer?.kind==='hunter'){MWFrontiers.hunterResult(state,'escape');setSave();hooks.say?.('Du entkommst. Der Jäger zieht weiter.');}pendingTrainer=null;close();return;}
  if(action==='getrod'){if(!state.keyItems.includes('rod')){state.keyItems.push('rod');M.message(state,'rod','Fischer Jost','Deine Angel','Stell dich ans Ufer eines Sees oder Flusses. Dann erscheint unten der Knopf „🎣 Angeln“. Wenn der Schwimmer zuckt und „!“ erscheint, schnell ziehen! Ganz tief unten soll der seltene Laternfisch leben.');setSave();}dialog(talking,'Viel Spaß beim Angeln! Wenn der Schwimmer zuckt, musst du schnell sein.',[['close','Danke, Jost!',true]]);return;}
  if(action==='arenafight'){if(currentArena)startArena(currentArena);return;}
  if(action==='rumoryes'){const r=pendingRumor;pendingRumor=null;if(r&&M.rumorAccept(state,r)){state.waypoint={x:r.x,y:r.y,label:'Gerücht: '+M.SPECIES[r.species].name};setSave();hooks.say?.('⭐ Fundort von '+M.SPECIES[r.species].name+' ist jetzt dein Ziel auf der Karte.');}close();return;}
  if(action==='sqaccept'){if(M.sqAccept(state,pendingOffer)){setSave();hooks.say?.('📌 Neue Bitte von '+pendingOffer.from+' – steht in deinen Nachrichten.');}pendingOffer=null;close();return;}
  if(action==='accept'){M.acceptQuest(state);setSave();const q=M.questInfo(state);hooks.say?.('Neue Aufgabe: '+q.quest.title);close();}
  else if(action==='nextquest')talk('ruben');
  else if(action==='heal'){M.heal(state);const g=M.gift(state);setSave();dialog(talking||homeNpc('lina'),'Fertig! Dein Team ist wieder topfit.'+(g?' Und weil deine Tasche leer ist, schenke ich dir '+g+' Fangsteine.':'')+' Pass gut auf euch auf!',[['close','Danke!',true],['healshop','🧪 Heilmittel & Fangsteine'],...(state.healers.length>1?[['travel','✦ Zu einem anderen Heiler reisen']]:[])]);}
  else if(action==='travel')renderTravel();
  else if(action==='bounties')renderBoard();
 else if(/^rev\d$/.test(action)&&roadPending){const p=roadPending,o=p.opts[+action.slice(3)];roadPending=null;const r=o?.run?.();if(r===false)return;if(typeof r==='string'){setSave();dialog(p.who,r,[['close','Weiter',true]],p.title);}else close();}
 else if(action==='hurtheal'&&hurtPending){const {ev,done}=hurtPending;hurtPending=null;const it=HEAL_ORDER.find(i=>state.items[i]>0);
   if(it){state.items[it]--;const mon=M.recruit(state,ev.species,ev.level);mon.friend=140;M.see(state,ev.species);setSave();done?.();
    dialog({mon:ev.species,name:name(ev.species)},name(ev.species)+' springt auf und hüpft vor Freude um dich herum! Es möchte bei dir bleiben. 💞<span class="reward">'+name(ev.species)+' ist jetzt '+(state.team.includes(mon)?'in deinem Team':'in deiner Box')+' – mit hoher Freundschaft!</span>',[['close','Willkommen!',true]]);}
   else close();}
  else if(action==='box'){boxSel=null;boxSwapMode=false;boxConfirm=false;renderBox();}
  else if(action==='healshop'){const town=!!talking?.home?.town;renderShop('Tränke, Beleber, Mittel gegen jeden Statuseffekt und Fangsteine'+(town?' – hier in der Stadt sogar Supersteine':'')+'. Was brauchst du?',talking,[...M.HEALER_STOCK,'stone',...(town?['superstone']:[])]);}
  else if(action==='goto'){const h=state.healers.find(x=>x.key===id);if(h){close();hooks.teleport?.(h.x,h.y,h.label);}}
  return;
 }
 if(screen==='collector'){
  if(action==='sellsort'){sellSort=id==='name'?'name':'price';sellConfirm=null;renderCollector();return;}
  if(action==='sellmon'){const mid=+id,m=state.reserve.find(x=>x.id===mid);if(!m||m.fav){sellConfirm=null;renderCollector('Dieses Weedmon kaufe ich nicht.');return;}
   if(sellConfirm!==mid){sellConfirm=mid;renderCollector(collectorOffer(m));return;}
   sellConfirm=null;const got=M.sellMon(state,mid);if(got){setSave();renderCollector('Abgemacht! '+esc(M.SPECIES[m.species].name)+' bekommt einen Platz in meiner Sammlung. Hier sind '+got+' Taler.');}else renderCollector();return;
  }return;
 }
 if(screen==='shop'){
  if(action==='fruitfilter'&&shopNpc?.role==='fruitSeller'&&fruitTypes.includes(id)){fruitType=id;renderShop('Eine Frucht pro Attacke. Du kannst sie in der Tasche verwenden.');return;}
  if(action==='shoptab'&&!shopStock&&['items','stones','skins','phone'].includes(id)){shopTab=id;renderShop();return;}
  if(action==='buycos'){const c=M.COSMETICS.find(x=>x.id===id);if(M.buyCosmetic(state,id)){setSave();renderShop('Eine ausgezeichnete Wahl! „'+esc(c.name)+'“ gehört jetzt dir. Du findest es im Handy unter Einstellungen.');}else renderShop('Das kannst du dir leider noch nicht leisten.');return;}
  if(!shopStock&&shopTab==='skins'&&(action==='buyskin'||action==='equipskin')){
   const ok=action==='buyskin'?M.buySkin(state,id):M.equipSkin(state,id);if(ok)setSave();renderShop(ok?'Viel Spaß mit deinem Outfit!':!M.skinUnlocked(state,id)?'Du brauchst mehr Orden für dieses Outfit.':'Dieses Outfit kannst du gerade nicht auswählen.');return;
  }
  if(action==='stareegg'){renderShop(M.starEgg(state)?'Oh … es leuchtet von innen. Dieses Ei kommt von ganz weit oben.':'Dafür brauchst du '+M.STAR_EGG_COST+' Sternensplitter – und Platz für ein Ei.');setSave();return;}
  if(action==='buyegg'){renderShop(M.buyEgg(state)?'Gute Wahl … Trag es immer bei dir. Wenn du genug läufst, schlüpft es.':'Das geht gerade nicht.');setSave();return;}
  if(action==='buy'&&shopStock&&!shopStock.includes(id))return;
  if(action==='buy'&&Object.prototype.hasOwnProperty.call(M.ITEMS,id)){const count=Number(button.dataset.count)||1;renderShop(M.buy(state,id,count)?'Danke! Hier, bitteschön: '+count+'× '+M.ITEMS[id].name+'.':((id==='stone'?state.stones:(state.items[id]||0))+count>M.ITEM_MAX?'Mehr als '+M.ITEM_MAX+' passen nicht in deine Tasche.':'Das kannst du dir leider nicht leisten.'));setSave();}
  return;
 }
 if(screen==='evolve'){if(action==='evolvedone')nextEvolution();return;}
 if(screen!=='battle'||!battle)return;
 if(battle.finishing&&action==='end'){
  if(battle.outcome==='defeat'){M.heal(state);evolveQueue=[];setSave();hooks.onDefeat?.();close();return;}
  battle=null;
  if(evolveQueue.length){nextEvolution();return;}
  close();return;
 }
 if(action==='battlesound'){const on=MWBattleFX.toggle();button.textContent='♪ '+(on?'An':'Aus');button.setAttribute('aria-label','Kampf-Sound '+(on?'ausschalten':'einschalten'));return;}
 if(battle.finishing||battle.locked)return;
 if(action==='attack')attack(Number(id));
 else if(action==='catch')capture('stone');
 else if(action==='flee')finish('flee','Du konntest entkommen.');
 else if(action==='switch')switchMon(Number($('switchMonster').value));
 else if(action==='bag'){battle.bag=true;battle.fx=null;renderBattle();}
 else if(action==='bagclose'){battle.bag=false;renderBattle();}
 else if(action==='battleitem')battleItem(id);
});
$('teamToggle').addEventListener('click',()=>{if(!overlay.hidden||window.Phone?.isOpen())return;if(!state.hero)renderHero();else if(state.team.length)renderMenu('team');else renderStarter();});
content.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target?.id==='nickInput'){e.preventDefault();content.querySelector('[data-action=nicksave]')?.click();return;}if(e.key==='Enter'&&screen==='hero'){e.preventDefault();content.querySelector('[data-action=herodone]').click();}});
function init(callbacks){
 hooks=callbacks;
 if(state.team.length&&!M.active(state)){M.heal(state);setSave();hooks.onDefeat?.();}
 updateHUD();
 if(!state.hero)renderHero();else if(!state.team.length)renderStarter();
}
const cardTable=MWCards.table({state,content,show:html=>show('cards',html),save:setSave,close,esc});
window.MonsterUI={openCards:cardTable.open,roadEvent,openAttackLesson,openCityShop:renderCityShop,openPrestige:renderTeam,openShipBox:()=>{boxSel=null;boxConfirm=false;renderBox();},rarity,arenaNpcFor:s=>arenaNpc(M.arenaFor(s,MW.hash)),activeMon:()=>state.team.length?(M.active(state)||null):null,challenge,storyActors,startFishing:(w,a)=>startEncounter(w,a),giveAway,receive,name,init,startEncounter,openArena,talk,openBuilding,openExhibit,npcMarker,chestOpened,openChest,visit,bossActive:()=>M.bossActive(state),renameHero:note=>{renameNote=note||'Dieser Name ist schon vergeben.';if(window.Phone?.isOpen())Phone.close();if(overlay.hidden||screen!=='battle')renderHero();},busy:()=>!overlay.hidden||!!window.Phone?.isOpen(),getState:()=>state,helpHurt,photoJobsToday:()=>M.photoJobs(state,photoDay()).filter(j=>!j.done),eggStep:()=>{state.stats.steps++;if(!state.eggs.length)return;const h=M.eggStep(state);setSave();for(const mon of h){M.message(state,'egg'+mon.id,'Weedmon-Ei','Ein Ei ist geschlüpft!','Aus deinem Ei ist '+(mon.shiny?'ein Holo-':'ein ')+nm(mon)+' geschlüpft! Es ist jetzt '+(state.team.includes(mon)?'in deinem Team.':'in deiner Reserve.'));hooks.say?.('🥚 Das Ei ist geschlüpft: '+(mon.shiny?'✦ ':'')+nm(mon)+'!');}},levelItem:(mon,old)=>{const learned=M.newMoves(mon,old);if(M.canEvolve(mon)&&!evolveQueue.includes(mon.id))evolveQueue.push(mon.id);return learned;},befriend:(mon,n)=>{const up=M.befriend(mon,n);if(up){setSave();hooks.say?.('💞 '+nm(mon)+' und du seid jetzt '+M.FRIEND_TIERS[up][1]+'!');}return up;},save:setSave,hero:()=>state.hero,esc,typeClass,badge,hasTeam:()=>state.team.length>0};
})();




