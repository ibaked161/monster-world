/* Pfotenduell – four cards each, a neutral guardian, simultaneous edge captures. */
(function(root){
'use strict';
const M=root.MWMonsters,SP=M.SPECIES;
const rivals=[
 ['Bauer Hannes','Einfach','Natur','Meine stärksten Karten wachsen direkt hinterm Hof.'],
 ['Fischerin Wiebke','Mittel','Wasser','Pass auf die Strömung auf. Eine Ecke kann alles drehen.'],
 ['Schmied Bernd','Schwer','Feuer','Zeig mir, was deine Kanten aushalten.']
];
const steps=[-3,1,3,-1],plain=k=>k.startsWith('*')?k.slice(1):k;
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
function card(key){
 const id=plain(key),s=SP[id],foil=id!==key;
 let seed=41;for(const x of id)seed=(Math.imul(seed,31)+x.charCodeAt(0))>>>0;
 const edges=[1,2,2,1];
 // Strength changes distribution and total. Even mythical cards have weak sides.
 let points=9+Math.min(6,Math.floor((s.hp+s.attack+s.defense)/15))+(foil?1:0);
 while(points>0){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const i=seed>>>30;if(edges[i]<9){edges[i]++;points--}
 }
 return {id,key,foil,edges,name:s.name,type:s.type};
}
function adjacent(i,d){
 if((d===1&&i%3===2)||(d===3&&i%3===0))return -1;
 const j=i+steps[d];return j>=0&&j<9?j:-1;
}
function play(board,i,c,side){
 if(!Number.isInteger(i)||i<0||i>8||board[i]||!c)return null;
 const next=board.slice(),flips=[];next[i]={...c,side};
 for(let d=0;d<4;d++){
  const j=adjacent(i,d),t=board[j];
  if(t&&t.side!==side&&c.edges[d]>t.edges[(d+2)%4]){
   next[j]={...t,side};flips.push(j);
  }
 }
 return {board:next,flips};
}
const score=(b,side)=>b.filter(t=>t?.side===side).length;
function choose(board,hand,level,reply,rand=Math.random){
 let best=-Infinity,choice;
 hand.forEach((c,h)=>board.forEach((t,i)=>{
  if(t)return;
  const out=play(board,i,c,2),b=out.board;
  let v=rand()*(level===0?8:.33);
  if(level>0){
   v+=score(b,2)-score(b,1);
   for(let d=0;d<4;d++){const j=adjacent(i,d);if(j>=0&&!b[j])v+=(c.edges[d]-5)*.045}
   if(level===2&&reply.length){
    let worst=0;
    for(const r of reply)b.forEach((cell,j)=>{
     if(!cell){const after=play(b,j,r,1).board;
      worst=Math.max(worst,score(after,1)-score(b,1)+score(b,2)-score(after,2))}
    });
    v-=worst*.85;
   }
  }else v+=out.flips.length;
  if(v>best){best=v;choice={h,i}}
 }));
 return choice;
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
 let level=0,mode,stock,selected,hand,enemy,prizes,board,changes=[],turn,note='',ticket=0,page=0,filter='',query='',draft,help=false;
 const button=(act,txt,id='',cls='',disabled=false)=>'<button type="button" class="'+cls+'" data-duel="'+act+'" data-value="'+esc(id)+'"'+(disabled?' disabled':'')+'>'+txt+'</button>';
 function face(t){
  const [n,e,s,w]=t.edges;
  return '<span class="pf-face'+(t.foil?' pf-holo':'')+'"><img alt="" '+root.MWMonsterArt.attrs(t.id,mode!=='book')+'>'+
   '<b class="pf-n">'+n+'</b><b class="pf-e">'+e+'</b><b class="pf-s">'+s+'</b><b class="pf-w">'+w+'</b>'+(t.foil?'<i>✦</i>':'')+'</span>';
 }
 function tile(t,act,id,cls='',foot='',disabled=false){
  return button(act,face(t)+'<span class="pf-name">'+esc(t.name)+'</span>'+foot,id,'pf-card '+cls,disabled);
 }
 const rules='<div class="pf-rules"><b>So geht’s</b><p>Wähle eine Handkarte und tippe auf ein freies Feld. Verglichen werden die Zahlen an den Kanten, die sich berühren.</p><p>Eine 7 schlägt eine 5. Bei Gleichstand bleibt die Karte liegen. Du kannst mehrere Nachbarn auf einmal übernehmen, auch den goldenen Wächter in der Mitte.</p><p>Nach acht Zügen gewinnt die Mehrheit. Bei Sieg gehört dir eine gegnerische Karte deiner Wahl. ✦ Glanzkarten haben einen zusätzlichen Stärkepunkt. Du verlierst nie eigene Karten.</p></div>';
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
  frame('Pfotenduell','<div class="pf-tabs">'+rivals.map(([name,d],i)=>button('rival',name.split(' ').pop()+'<small>'+d+'</small>',i,i===level?'pf-active':'')).join('')+'</div>'+
   '<div class="pf-host"><b>'+who[0]+' · '+who[2]+'</b><p>'+who[3]+'</p></div>'+
   '<div class="pf-row"><b>Deine vier Karten</b>'+button('edit','Sammlung · '+total)+'</div><div class="pf-hand">'+hand.map((t,i)=>tile(t,'edit',i,'',i>=real?'<small>Leihkarte</small>':'')).join('')+'</div>'+
   '<p class="pf-info">'+(note||'Mehr Felder als dein Gegner besetzen und eine seiner Karten gewinnen.')+'</p>'+
   button('start','Duell starten','','pf-main')+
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
  mode='duel';turn=1;help=false;enemy=opponents(level);prizes=enemy.map(t=>t.key);
  board=Array(9).fill(null);board[4]={...card(M.STARTERS[Math.floor(Math.random()*M.STARTERS.length)]),edges:[4,4,4,4],side:0};
  selected=-1;changes=[];note='Wähle eine Karte. Höhere Kanten übernehmen Nachbarn.';render();
 }
 function render(){
  const name=rivals[level][0].split(' ').pop(),ready=turn===1&&selected>=0;
  frame('Pfotenduell','<div class="pf-score"><b>◆ Du · '+score(board,1)+'</b><span>'+enemy.length+' auf der Hand</span><b>● '+name+' · '+score(board,2)+'</b></div>'+
   '<div class="pf-board">'+board.map((t,i)=>{
    if(t)return '<div class="pf-slot pf-side'+t.side+(changes.includes(i)?' pf-flip':'')+'" aria-label="'+esc(t.name)+'">'+face(t)+'<span class="pf-owner">'+['♛','◆','●'][t.side]+'</span>'+'</div>';
    const n=ready?play(board,i,hand[selected],1).flips.length:0;
    return button('place',n?'+'+n:'◇',i,'pf-slot'+(ready?' pf-ready':'')+(n?' pf-gain':''),!ready)
   }).join('')+'</div><p role="status" class="pf-info">'+esc(note)+'</p>'+
   '<div class="pf-hand">'+hand.map((t,i)=>tile(t,'select',i,selected===i?'pf-chosen':'','',turn!==1)).join('')+'</div>'+
   (mode==='won'?button('prize','Gewinn wählen','','pf-main'):mode==='done'?button('back','Zurück zum Tisch','','pf-main'):button('help',help?'Regeln schließen':'Spielregeln'))+(help?rules:''),mode==='done'?'back':mode==='won'?'prize':'quit');
 }
 function place(i,h,side){
  const pile=side===1?hand:enemy,t=pile[h],out=play(board,i,t,side);if(!out)return;
  pile.splice(h,1);board=out.board;changes=out.flips.concat(i);selected=-1;turn=3-side;
  note=(side===1?'Du':rivals[level][0].split(' ').pop())+': '+t.name+' · '+out.flips.length+' übernommen. '+(side===1?'Gegenzug …':'Du bist dran.');
  if(!board.includes(null)){
   const a=score(board,1),b=score(board,2);turn=0;mode='done';
   c[a>b?'wins':a<b?'losses':'draws']++;
   if(a>b)c.pending=prizes.slice();
   save();note=(a>b?'Sieg!':a===b?'Unentschieden.':'Niederlage.')+' '+a+' : '+b;
   if(a>b)mode='won';render();
   return;
  }
  render();
  if(turn===2){
   const id=++ticket;
   setTimeout(()=>{if(id!==ticket||mode!=='duel'||turn!==2)return;const m=choose(board,enemy,level,hand);place(m.i,m.h,2)},750);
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
  if(a==='help'){help=!help;if(mode==='lobby')lobby();else render();if(help)content.scrollTop=content.scrollHeight;return}
  if(mode==='duel'){
   if(turn!==1)return;
   if(a==='quit'){mode='confirm';frame('Aufgeben?','<p>Das zählt als Niederlage. Du behältst alle Karten.</p>'+button('giveup','Aufgeben')+button('resume','Weiterspielen','','pf-main'),'resume');return}
   if(a==='select'&&hand[i]){selected=i;changes=[];note=hand[i].name+' · Tippe auf ein Feld. + zeigt mögliche Übernahmen.';render()}
   if(a==='place'&&hand[selected]){help=false;place(i,selected,1)}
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
const api={table,card,collection,play,score,choose,opponents,takePrize};
root.MWCards=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
