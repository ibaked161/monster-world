/* Weedmon Mau-Mau · persistent collections and temporary hands. */
(function(root){
'use strict';
const M=root.MWMonsters,SP=M.SPECIES;
const rivals=[
 ['Bauer Hannes','Einfach','Natur','Meine stärksten Karten wachsen direkt hinterm Hof.'],
 ['Fischerin Wiebke','Mittel','Wasser','Mit einer Sieben ziehst du gleich zwei Karten.'],
 ['Schmied Bernd','Schwer','Feuer','Vergiss das Mau nicht, wenn du nur noch zwei Karten hast.']
];
const plain=k=>k.startsWith('*')?k.slice(1):k;
function collection(s){
 const c=s.cards,stock=new Map(),add=(k,n)=>{if(n>0)stock.set(k,(stock.get(k)||0)+n)};
 const known=new Set(s.shinies),live={},gloss={};
 for(const mon of [...s.team,...s.reserve]){
  live[mon.species]=(live[mon.species]||0)+1;
  if(mon.shiny)gloss[mon.species]=(gloss[mon.species]||0)+1;
 }
 for(const id of new Set([...s.caught,...known,...Object.keys(s.caughtBy),...Object.keys(live)])){
  const foil=Math.max(c.holoCaught[id]||0,known.has(id)?1:0,gloss[id]||0);
  add('*'+id,foil);add(id,Math.max(c.normalCaught[id]||0,(s.caughtBy[id]||1)-foil,(live[id]||0)-(gloss[id]||0)));
 }
 for(const [id,n] of Object.entries(c.won))add(id,n);
 for(const [id,n] of Object.entries(c.foil))add('*'+id,n);
 return stock;
}
const suits={Rot:'#ff916f',Blau:'#77c8ff',Grün:'#9be583',Gelb:'#ffdb65'};
const colors=Object.keys(suits);
const family={Feuer:'Rot',Stein:'Rot',Wasser:'Blau',Eis:'Blau',Natur:'Grün',Insekt:'Grün',Elektro:'Gelb',Luft:'Gelb'};
const marks={Rot:'◆',Blau:'●',Grün:'▲',Gelb:'★'};
const effect=n=>({1:'Wunsch',7:'+2',8:'Aussetzen'})[n]||'';
function card(key){
 const id=plain(key),s=SP[id];
 let seed=41;for(const x of id)seed=(Math.imul(seed,31)+x.charCodeAt(0))>>>0;
 return {id,key,foil:key!==id,num:1+seed%9,name:s.name,type:family[s.type],element:s.type};
}
const fits=(t,top,suit)=>t.num===1||t.type===suit||t.num===top.num;
let groups;
function newPile(){
 if(!groups){
  groups=new Map();
  for(const id of M.ORDER){
   if(SP[id].boss)continue;
   const t=card(id),k=t.element+t.num;
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(id);
  }
 }
 const pile=[];
 for(const ids of groups.values())pile.push(card(ids[Math.floor(Math.random()*ids.length)]));
 for(let i=pile.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pile[i],pile[j]]=[pile[j],pile[i]]}
 return pile;
}
function deal(mine,theirs){
 const pile=newPile();
 const top=pile.splice(pile.findIndex(t=>!effect(t.num)),1)[0];
 return {pile,hands:[[...mine,pile.pop(),pile.pop()],[...theirs,pile.pop(),pile.pop()]],top,suit:top.type,turn:0,announced:false,winner:null};
}
function allowed(g){
 return g.hands[g.turn].map((t,i)=>fits(t,g.top,g.suit)?i:-1).filter(i=>i>=0);
}
function advance(g,i,wish){
 if(g.winner!==null)return null;
 const me=g.turn,opp=1-me,h=g.hands[me],t=h[i];
 const draw=who=>{if(!g.pile.length)g.pile=newPile();const x=g.pile.pop();g.hands[who].push(x);return x};
 if(i===-1){
  if(allowed(g).length)return null;
  const x=draw(me),playable=fits(x,g.top,g.suit);
  if(!playable)g.turn=opp;
  g.announced=false;
  return {draw:true,playable};
 }
 if(!t||!fits(t,g.top,g.suit)||(t.num===1&&!colors.includes(wish)))return null;
 const forgot=h.length===2&&!g.announced;
 h.splice(i,1);g.pile.unshift(g.top);g.top=t;g.suit=t.num===1?wish:t.type;
 g.announced=false;
 if(forgot)draw(me);
 if(!h.length)g.winner=me;
 else if(t.num===7){draw(opp);draw(opp)}
 else if(t.num!==8)g.turn=opp;
 return {t,forgot,mau:h.length===1};
}
function cpu(g,level){
 const choices=allowed(g),h=g.hands[1];
 if(!choices.length)return advance(g,-1);
 const count=type=>h.filter(t=>t.type===type).length;
 const strength=t=>(t.num===7?5:t.num===8?4:t.num===1?-2:0)+
  (level===2?count(t.type)*.8:0);
 let i=choices[Math.floor(Math.random()*choices.length)];
 if(level)i=choices.reduce((a,b)=>strength(h[b])>strength(h[a])?b:a,i);
 const wish=level?colors.reduce((a,b)=>count(b)>count(a)?b:a):colors[Math.floor(Math.random()*colors.length)];
 g.announced=h.length===2;
 return advance(g,i,wish);
}
function opponents(level){
 const pool=M.ORDER.filter(id=>!SP[id].boss&&SP[id].type===rivals[level][2]&&(level===2||(!SP[id].legendary&&!SP[id].mythical))&&(level!==0||!SP[id].from));
 const pick=()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0];
 const cards=Array.from({length:4},()=>pick());
 if(Math.random()<[.07,.17,.3][level])cards[0]='*'+cards[0];
 return cards.map(card);
}
function takePrize(s,i){
 const k=s.cards.pending[i];if(!k)return false;
 const into=k.startsWith('*')?s.cards.foil:s.cards.won,id=plain(k);
 into[id]=(into[id]||0)+1;s.cards.pending=[];return true;
}
function table({state,content,show,save,close,esc}){
 const c=state.cards;
 let level=0,mode,stock,selected,hand,game,prizes,note='',ticket=0,page=0,filter='',query='',draft,help=false;
 const button=(act,txt,id='',cls='',disabled=false)=>'<button type="button" class="'+cls+'" data-duel="'+act+'" data-value="'+esc(id)+'"'+(disabled?' disabled':'')+'>'+txt+'</button>';
 function face(t){
  return '<span class="pf-face'+(t.foil?' pf-holo':'')+'" style="--suit:'+suits[t.type]+'"><img alt="" '+root.MWMonsterArt.attrs(t.id,mode!=='book')+'>'+
   '<b>'+t.num+'</b><strong>'+marks[t.type]+' '+t.type+'</strong>'+(effect(t.num)?'<em>'+effect(t.num)+'</em>':'')+(t.foil?'<i>✦</i>':'')+'</span>';
 }
 function tile(t,act,id,cls='',foot='',disabled=false){
  return button(act,face(t)+'<span class="pf-name">'+esc(t.name)+'</span>'+foot,id,'pf-card '+cls,disabled);
 }
 const rules='<div class="pf-rules"><b>Wer zuerst alle Karten ablegt, gewinnt.</b><p>Lege dieselbe Farbe oder Zahl ab. Feuer und Stein sind rot, Wasser und Eis blau, Natur und Insekt grün, Elektro und Luft gelb. Passt nichts, ziehst du eine Karte. Passt sie, spielst du sie sofort.</p><p><b>1</b> passt immer. Du wünschst dir eine Farbe.<br><b>7</b> lässt den Gegner zwei ziehen und aussetzen.<br><b>8</b> lässt den Gegner aussetzen.</p><p>Drücke vor dem Ablegen der vorletzten Karte auf „Mau!“. Sonst ziehst du eine Strafkarte. Glanzkarten funkeln und spielen nach denselben Regeln.</p><p>Bei Sieg wählst du eine der vier mitgebrachten Karten deines Gegners. Deine Karten behältst du immer.</p></div>';
 function frame(title,body,back='leave'){
  show('<section class="pf"><div class="pf-top"><div><small>♠ GOLDENE PFOTE</small><h2>'+esc(title)+'</h2></div>'+button(back,back==='leave'?'Schließen':back==='quit'?'Aufgeben':back==='prize'?'Gewinn':'Zurück')+'</div>'+body+'</section>');
  if(mode!=='book')content.scrollTop=0;
 }
 function open(index){
  ticket++;level=index;stock=collection(state);help=false;note='';
  const left=new Map(stock);c.deck=c.deck.filter(k=>{if(!left.get(k))return false;left.set(k,left.get(k)-1);return true});
  if(!c.deck.length)c.deck=[...stock.keys()].slice(0,4);
  help=!c.wins&&!c.losses&&!c.draws;
  if(c.pending.length){mode='prize';reward()}else lobby();
 }
 function fill(){
  const keys=c.deck.slice(),left=new Map(stock);
  for(const k of keys)left.set(k,left.get(k)-1);
  for(const [k,n] of left)for(let i=0;i<n&&keys.length<4;i++)keys.push(k);
  return keys;
 }
 function lobby(){
  mode='lobby';const who=rivals[level],keys=fill(),real=keys.length;
  for(let i=0;keys.length<4;i++)keys.push(M.STARTERS[i%M.STARTERS.length]);
  hand=keys.map(card);
  const total=[...stock.values()].reduce((a,b)=>a+b,0);
  frame('Weedmon Mau-Mau','<div class="pf-tabs">'+rivals.map(([name,d],i)=>button('rival',name.split(' ').pop()+'<small>'+d+'</small>',i,i===level?'pf-active':'')).join('')+'</div>'+
   '<div class="pf-host"><b>'+who[0]+' · '+who[2]+'</b><p>'+who[3]+'</p></div>'+
   '<div class="pf-row"><b>Deine vier Karten</b>'+button('edit','Sammlung · '+total)+'</div><div class="pf-hand">'+hand.map((t,i)=>tile(t,'edit',i,'',i>=real?'<small>Leihkarte</small>':'')).join('')+'</div>'+
   '<p class="pf-info">'+(note||'Ihr startet mit vier eigenen Karten und je zwei vom Stapel. Wer zuerst die Hand leer hat, gewinnt.')+'</p>'+
   button('start','Mischen &amp; spielen','','pf-main')+
   '<div class="pf-row"><span>'+c.wins+' Siege · '+c.draws+' Remis · '+c.losses+' Niederlagen</span>'+button('help',help?'Weniger':'Regeln')+'</div>'+(help?rules:''));
 }
 function book(){
  mode='book';
  const matches=[...stock.keys()].filter(k=>(filter!=='foil'||k.startsWith('*'))&&(!filter||filter==='foil'||filter==='won'&&(k.startsWith('*')?c.foil:c.won)[plain(k)])&&SP[plain(k)].name.toLowerCase().includes(query.toLowerCase()));
  const pages=Math.max(1,Math.ceil(matches.length/12));page=Math.min(page,pages-1);
  frame('Kartensammlung','<div class="pf-hand">'+Array.from({length:4},(_,i)=>draft[i]?tile(card(draft[i]),'remove',i,'','<small>Entfernen</small>'):button('none','+',i,'pf-empty',true)).join('')+'</div>'+
   '<p class="pf-info">Oben entfernen, unten hinzufügen. Fehlende Plätze werden automatisch aufgefüllt.</p>'+
   button('keep','Deck speichern · '+draft.length+'/4','','pf-main')+
   '<div class="pf-tabs">'+[['','Alle'],['foil','✦ Glanz'],['won','Gewonnen']].map(([k,label])=>button('filter',label,k,k===filter?'pf-active':'')).join('')+'</div>'+
   '<input id="pf-find" type="search" aria-label="Karten suchen" placeholder="Nach Namen suchen" value="'+esc(query)+'">'+
   '<div class="pf-row">'+button('prev','‹',0,'',page<=0)+'<span>'+matches.length+' Arten · '+(page+1)+' / '+pages+'</span>'+button('next','›',0,'',page>=pages-1)+'</div>'+
   '<div class="pf-hand">'+matches.slice(page*12,page*12+12).map(k=>{
    const n=stock.get(k),used=draft.filter(x=>x===k).length;
    return tile(card(k),'add',k,'','<small>×'+n+(used?' · '+used+' im Deck':'')+'</small>',draft.length>=4||used>=n);
   }).join('')+'</div>'+(!matches.length?'<p>Keine passenden Karten.</p>':''),'back');
  const input=content.querySelector('#pf-find');
  input.oninput=()=>{query=input.value;page=0;const pos=input.selectionStart;book();const field=content.querySelector('#pf-find');field.focus({preventScroll:true});field.setSelectionRange(pos,pos)};
 }
 function start(){
  mode='duel';help=false;const enemy=opponents(level);prizes=enemy.map(t=>t.key);
  game=deal(hand,enemy);selected=-1;note='Du beginnst. Lege eine markierte Karte ab.';render();
 }
 function render(){
  const g=game,t=g.top,player=g.hands[0],op=g.hands[1],name=rivals[level][0].split(' ').pop();
  const live=mode==='duel'&&g.turn===0,legal=live?allowed(g):[];
  const draw=live&&!legal.length,canCall=live&&player.length===2&&legal.length>0;
  let actions='';
  if(mode==='won')actions=button('prize','Gewinn wählen','','pf-main');
  else if(mode==='done')actions=button('back','Zurück zum Tisch','','pf-main');
  else if(selected>=0)actions='<b>Welche Farbe wünschst du dir?</b><div class="pf-hand">'+colors.map(type=>button('wish','<span style="color:'+suits[type]+'">'+type+'</span>',type)).join('')+'</div>'+button('cancel','Zurück zur Hand');
  else actions='<div class="pf-row"><b>Deine Hand · '+player.length+'</b>'+button('call',g.announced?'Mau! ✓':'Mau!',0,canCall?'pf-active':'',!canCall||g.announced)+button('help','Regeln')+'</div>'+
    (canCall&&!g.announced?'<small>Jetzt „Mau!“ rufen, dann die vorletzte Karte ablegen.</small>':'')+
    (help?rules:'')+'<div class="pf-hand">'+player.map((x,i)=>tile(x,'lay',i,legal.includes(i)?'pf-chosen':'','',!legal.includes(i))).join('')+'</div>';
  frame(mode==='won'?'Mau-Mau · Sieg!':mode==='done'?'Runde verloren':'Weedmon Mau-Mau',
   '<div class="pf-row"><b>'+name+' · '+op.length+' Karten</b><div class="pf-backs">'+op.slice(0,8).map(()=>'<i>♠</i>').join('')+'</div></div>'+
   '<div class="pf-felt">'+button('draw','<span>♠</span>'+(draw?'Ziehen':'Stapel'),0,'pf-stack',!draw)+
   '<div class="pf-topcard">'+face(t)+'<span>'+esc(t.name)+'</span></div></div>'+
   '<div class="pf-row"><strong style="color:'+suits[g.suit]+'">'+marks[g.suit]+' '+g.suit+' · '+t.num+'</strong><b>'+(g.winner!==null?'Rundenende':live?'Du bist dran':name+' spielt …')+'</b></div>'+
   '<p role="status" class="pf-info">'+esc(note)+(draw?' Nichts passt. Zieh eine Karte.':'')+'</p>'+actions,
   mode==='done'?'back':mode==='won'?'prize':'quit');
 }
 function after(result,side){
  if(!result)return;
  selected=-1;help=false;
  const g=game,who=side?rivals[level][0].split(' ').pop():'Du';
  if(result.draw)note=who+(side?' zieht.':' ziehst.')+(result.playable?' Die Karte passt!':'');
  else{
   const t=result.t;
   note=who+' · '+t.name+' ('+t.num+')';
   if(result.forgot)note+=' · Mau vergessen! Eine Strafkarte.';
   if(result.mau)note+=' · Mau!';
   if(g.winner===null){
    if(t.num===1)note+=' · Wunsch: '+g.suit;
    if(t.num===7)note+=side?' · Du ziehst zwei und setzt aus.':' · Gegner zieht zwei und setzt aus.';
    if(t.num===8)note+=side?' · Du setzt aus.':' · Du bist noch mal dran.';
   }
  }
  if(g.winner!==null){
   mode=g.winner===0?'won':'done';note=who+(side?' hat':' hast')+' die letzte Karte abgelegt.';
   if(g.winner===0){c.wins++;c.pending=prizes.slice()}else c.losses++;
   save();render();return;
  }
  render();
  if(g.turn===1){
   const id=++ticket;
   setTimeout(()=>{if(id===ticket&&mode==='duel'&&g.turn===1)after(cpu(g,level),1)},1050);
  }
 }
 function reward(){
  mode='prize';
  frame('Sieg!','<p>Wähle eine dieser vier Karten für deine Sammlung.</p><div class="pf-rewards">'+c.pending.map((k,i)=>tile(card(k),'take',i,'','<small>'+(k.startsWith('*')?'✦ Glanzkarte':SP[plain(k)].type)+'</small>')).join('')+'</div>');
 }
 function click(event){
  const b=event.target.closest('button[data-duel]');if(!b||b.disabled)return;
  const a=b.dataset.duel,v=b.dataset.value,i=Number(v);
  if(a==='leave'){ticket++;close();return}
  if(mode==='prize'){
   if(a==='take'&&c.pending[i]){
    const t=card(c.pending[i]);if(!takePrize(state,i))return;
    note=(t.foil?'✦ Glanzkarte ':'')+t.name+' ist jetzt in deiner Sammlung.';stock=collection(state);save();lobby();
   }return;
  }
  if(mode==='won'){reward();return}
  if(a==='back'){lobby();return}
  if(mode==='done'){lobby();return}
  if(mode==='confirm'){
   if(a==='giveup'){ticket++;c.losses++;save();note='Aufgegeben. Deine Karten bleiben bei dir.';lobby()}
   else{mode='duel';render()}return;
  }
  if(a==='help'){help=!help;if(mode==='lobby'){lobby();if(help)content.scrollTop=content.scrollHeight}else render();return}
  if(mode==='duel'){
   if(game.turn!==0)return;
   if(a==='quit'){mode='confirm';frame('Aufgeben?','<p>Das zählt als Niederlage. Du behältst alle Karten.</p>'+button('giveup','Aufgeben')+button('resume','Weiterspielen','','pf-main'),'resume');return}
   if(a==='cancel'){selected=-1;render()}
   if(a==='wish'&&selected>=0)after(advance(game,selected,v),0);
   if(a==='call'&&game.hands[0].length===2){game.announced=true;note='Mau! Jetzt ablegen.';render()}
   if(a==='draw')after(advance(game,-1),0);
   if(a==='lay'&&allowed(game).includes(i)){
    if(game.hands[0][i].num===1){selected=i;render()}
    else after(advance(game,i),0);
   }
   return;
  }
  if(mode==='lobby'){
   if(a==='rival'&&rivals[i]){level=i;lobby()}
   if(a==='edit'){content.scrollTop=0;draft=fill();page=0;filter=query='';book()}
   if(a==='start')start();
   return;
  }
  if(mode==='book'){
   if(a==='keep'){c.deck=draft.slice();save();lobby();return}
   if(a==='remove')draft.splice(i,1);
   if(a==='add'&&draft.length<4&&stock.get(v)>draft.filter(k=>k===v).length)draft.push(v);
   if(a==='prev')page=Math.max(0,page-1);
   if(a==='next')page++;
   if(a==='filter'){filter=v;page=0}
   if(a==='add'||a==='remove')content.scrollTop=0;
   book();
  }
 }
 return {open,click};
}
const api={table,card,collection,deal,advance,allowed,cpu,opponents,takePrize};
root.MWCards=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
