/* The hero's phone: Karte, Bestiarium, Nachrichten, Rangliste. */
(() => {
'use strict';
const M=MWMonsters,$=id=>document.getElementById(id);
const overlay=$('phoneOverlay'),screenEl=$('phoneScreen'),toggle=$('phoneToggle');
const esc=v=>MonsterUI.esc(v),badge=t=>MonsterUI.badge(t);
let app='home',detail=null,zoom=1,rankTab='caught';
const S=()=>MonsterUI.getState();
const APPS=[
 {id:'map',name:'Karte',icon:'🗺️',color:'#3f8f6a'},
 {id:'dex',name:'Bestiarium',icon:'📖',color:'#b5603f'},
 {id:'msg',name:'Nachrichten',icon:'💬',color:'#3f74b5'},
 {id:'rank',name:'Rangliste',icon:'🏆',color:'#c9952f'},
 {id:'badge',name:'Orden',icon:'🏅',color:'#8a4fb5'}
];
const unread=()=>S().messages.filter(m=>!m.read).length;
function updateBadge(){const n=unread();toggle.innerHTML='📱 <span>Handy</span>'+(n?'<b class="phone-badge">'+n+'</b>':'');}
function clock(){const d=new Date();return d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});}
function open(start='home'){if(MonsterUI.busy())return;app=start;detail=null;overlay.hidden=false;render();}
function close(){overlay.hidden=true;Game.updateLocation();}
function bar(title,extra=''){return '<div class="app-bar"><button class="app-back" data-p="back" aria-label="Zurück">‹</button><strong>'+title+'</strong>'+extra+'</div>';}
/* ---------- Home ---------- */
function home(){
 const s=S(),d=new Date();
 return '<div class="phone-home"><div class="home-clock"><strong>'+clock()+'</strong><span>'+d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})+'</span></div><p class="home-hello">Hallo '+esc(s.hero?.name||'Abenteurer')+'!</p><div class="app-grid">'+APPS.map(a=>'<button class="app-icon" data-app="'+a.id+'"><span style="background:'+a.color+'">'+a.icon+(a.id==='msg'&&unread()?'<b class="phone-badge">'+unread()+'</b>':'')+'</span>'+a.name+'</button>').join('')+'</div><div class="home-widget"><span>📍 '+esc(Game.region())+'</span><span>🪙 '+s.gold+'</span></div></div>';
}
/* ---------- Karte ---------- */
function places(){
 const s=S(),h=Game.hero(),list=[{label:'Sonnenruh',x:111,y:127,home:true}];
 for(const key of s.visited){const m=/^s(-?\d+),(-?\d+)$/.exec(key);if(!m)continue;const st=MW.settlement(+m[1],+m[2]);if(st)list.push({label:st.label,x:st.x,y:st.y,town:st.town});}
 for(const p of list)p.d=Math.round(Math.hypot(p.x-h.x,p.y-h.y));
 return h.cave?list:list.sort((a,b)=>a.d-b.d);
}
function mapApp(){
 const s=S(),h=Game.hero(),wp=s.waypoint;
 return bar('Karte','<span class="app-sub">'+esc(Game.region())+'</span>')+'<div class="map-wrap"><canvas id="phoneMap" width="256" height="256" aria-label="Karte der Umgebung"></canvas><div class="map-zoom"><button data-p="zoomin" aria-label="Hineinzoomen">+</button><button data-p="zoomout" aria-label="Herauszoomen">−</button></div></div>'+
 '<div class="map-legend"><span><i style="background:#fff1a7"></i>Du</span><span><i style="background:#f1c47b"></i>Dorf</span><span><i style="background:#ffd36a"></i>Stadt</span><span><i style="background:#ff5fd2"></i>Höhle</span><span><i style="background:#ff5f5f"></i>Ziel</span></div>'+
 (h.cave?'<p class="app-note">In Höhlen gibt es keinen Empfang. Die Karte zeigt nur die Höhle.</p>':'')+
 (wp?'<div class="wp-card"><span>🎯 Ziel: <strong>'+esc(wp.label)+'</strong></span><button data-p="clearwp">Löschen</button></div>':'')+
 (h.cave?'':'<p class="app-note">Tipp auf die Karte, um einen Wegpunkt zu setzen. Tippst du auf ein Dorf oder eine Stadt, wird der Ort zum Ziel.</p>')+'<h3 class="app-h">Bekannte Orte</h3><div class="place-list">'+places().map(p=>'<div class="place"><div><strong>'+esc(p.label)+'</strong><small>'+(h.cave?'':p.d+' m entfernt')+'</small></div><button data-p="setwp" data-x="'+p.x+'" data-y="'+p.y+'" data-label="'+esc(p.label)+'"'+(h.cave?' disabled':'')+'>Als Ziel</button></div>').join('')+'</div><p class="app-note">Neue Orte erscheinen hier, sobald du sie besucht hast.</p>';
}
function pickOnMap(e){
 const cv=e.currentTarget,r=cv.getBoundingClientRect(),px=(e.clientX-r.left)*cv.width/r.width,py=(e.clientY-r.top)*cv.height/r.height;
 const wp=Game.mapPick(px,py);if(!wp)return;
 S().waypoint={x:wp.x,y:wp.y,label:wp.label};MonsterUI.save();render();
}
/* ---------- Bestiarium ---------- */
const known=id=>S().seen.includes(id)||S().caught.includes(id);
const HABITAT_NAMES={default:'Grüne Weiten'};
function habitats(id){return Object.entries(M.POOLS).filter(([,l])=>l.includes(id)).map(([k])=>HABITAT_NAMES[k]||k);}
function weakTo(type){return Object.keys(M.STRONG).filter(t=>M.STRONG[t].includes(type));}
function statBar(label,v){return '<div class="stat-row"><span>'+label+'</span><div><i style="width:'+Math.min(100,v*9)+'%"></i></div></div>';}
function dexApp(){
 const s=S(),total=M.ORDER.length,found=M.ORDER.filter(known).length;
 if(detail){
  const id=detail,sp=M.SPECIES[id],i=M.ORDER.indexOf(id)+1;
  if(!known(id))return bar('#'+String(i).padStart(2,'0')+' ???')+'<div class="beast-unknown">?</div><p class="app-note">Über dieses Monster weißt du noch nichts. Kämpfe gegen es oder fange es, um Infos freizuschalten.</p>';
  const hab=habitats(id),evo=sp.evolve,from=sp.from;
  return bar('#'+String(i).padStart(2,'0')+' '+esc(sp.name))+'<div class="beast-hero"><img src="assets/monsters/'+id+'.png" alt="'+esc(sp.name)+'">'+(s.shinies.includes(id)?'<img class="shiny" src="assets/monsters/'+id+'.png" alt="Schillernd">':'')+'<div>'+badge(sp.type)+(s.shinies.includes(id)?'<span class="owned shiny-owned">✦ schillernd gefangen</span>':'')+(s.caught.includes(id)?'<span class="owned">◆ gefangen</span>':'<span class="owned faint">nur gesehen</span>')+'</div></div>'+
  '<p class="beast-text">'+esc(sp.dex||'')+'</p>'+
  '<div class="beast-counts"><div><strong>'+(s.fought[id]||0)+'</strong><small>bekämpft</small></div><div><strong>'+(s.defeated[id]||0)+'</strong><small>besiegt</small></div><div><strong>'+(s.caughtBy[id]||0)+'</strong><small>gefangen</small></div></div>'+
  '<h3 class="app-h">Werte</h3>'+statBar('KP',sp.hp)+statBar('Angriff',sp.attack)+statBar('Verteidigung',sp.defense)+
  '<h3 class="app-h">Typ</h3><p class="beast-line">Stark gegen: '+((M.STRONG[sp.type]||[]).map(badge).join(' ')||'–')+'</p><p class="beast-line">Anfällig für: '+(weakTo(sp.type).map(badge).join(' ')||'–')+'</p>'+
  '<h3 class="app-h">Attacken</h3>'+M.learnset(id).map(m=>'<p class="beast-line move-row"><span>Lv. '+m.level+'</span><strong>'+esc(m.name)+'</strong> '+badge(m.type)+(m.status?' <em>'+M.STATUS[m.status].name+'</em>':'')+'<small>'+m.power+'</small></p>').join('')+
  (evo||from?'<h3 class="app-h">Entwicklung</h3><p class="beast-line">'+(from?'Entwickelt sich aus '+(known(from)?esc(M.SPECIES[from].name):'???')+'. ':'')+(evo?'Entwickelt sich ab Lv. '+evo.level+' zu '+(known(evo.into)?esc(M.SPECIES[evo.into].name):'???')+'.':'')+'</p>':'')+
  '<h3 class="app-h">Lebensraum</h3><p class="beast-line">'+(sp.boss?'Mooswald (einzigartig)':hab.length?esc(hab.join(', ')):'Nur durch Entwicklung')+'</p>';
 }
 return bar('Bestiarium','<span class="app-sub">'+found+'/'+total+'</span>')+'<div class="dex-progress"><span style="width:'+Math.round(found/total*100)+'%"></span></div><p class="app-note">Entdeckt '+found+' · Gefangen '+s.caught.length+' von '+total+' Arten</p><div class="beast-grid">'+M.ORDER.map((id,i)=>known(id)?'<button class="beast'+(s.caught.includes(id)?' caught':'')+(s.shinies.includes(id)?' has-shiny':'')+'" data-beast="'+id+'"><small>#'+String(i+1).padStart(2,'0')+(s.shinies.includes(id)?' ✦':'')+'</small><img src="assets/monsters/'+id+'.png" alt=""><span>'+esc(M.SPECIES[id].name)+'</span></button>':'<button class="beast unknown" data-beast="'+id+'"><small>#'+String(i+1).padStart(2,'0')+'</small><b>?</b><span>???</span></button>').join('')+'</div>';
}
/* ---------- Nachrichten ---------- */
function fmtTime(t){if(!t)return '';const d=new Date(t),now=new Date();return d.toDateString()===now.toDateString()?d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'});}
const initials=n=>esc(n.split(' ').map(w=>w[0]).join('').slice(-2));
function msgApp(){
 const s=S();
 if(detail){
  const m=s.messages.find(x=>x.id===detail);if(!m)return bar('Nachrichten');
  if(!m.read){m.read=true;MonsterUI.save();}
  return bar(esc(m.from))+'<div class="chat"><p class="chat-title">'+esc(m.title)+'</p><div class="bubble">'+esc(m.text)+'<small>'+fmtTime(m.t)+'</small></div></div>';
 }
 const list=[...s.messages].reverse();
 return bar('Nachrichten',unread()?'<span class="app-sub">'+unread()+' neu</span>':'')+(list.length?'<div class="msg-list">'+list.map(m=>'<button class="msg'+(m.read?'':' new')+'" data-msg="'+esc(m.id)+'"><span class="avatar">'+initials(m.from)+'</span><div><strong>'+esc(m.from)+'</strong><span>'+esc(m.title)+'</span></div><small>'+fmtTime(m.t)+'</small></button>').join('')+'</div>':'<p class="app-note">Noch keine Nachrichten.</p>');
}
/* ---------- Rangliste (online) ---------- */
const RANK_LABELS={caught:'Gefangen',fights:'Kämpfe',species:'Arten'};
function rankApp(){
 const s=S(),O=MWOnline.Online,mine=O.stats(s),rows=O.top[rankTab],rank=O.rank[rankTab],myName=(s.hero?.name||'').toLowerCase();
 const status=O.loading&&!rows?'<p class="app-note">Lade Rangliste …</p>':O.error?'<p class="app-note warn">'+esc(O.error)+'</p>':'';
 const list=rows?(rows.length?'<ol class="rank-list">'+rows.map((r,i)=>'<li class="'+(r.name.toLowerCase()===myName?'me':'')+'"><span class="pos">'+(i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="who">'+esc(r.name)+'</span><strong>'+r[rankTab]+'</strong></li>').join('')+'</ol>':'<p class="app-note">Noch niemand in der Rangliste. Sei die erste Person!</p>'):'';
 const me=rank?'<p class="rank-me">Du bist auf <strong>Platz '+rank+'</strong> · '+RANK_LABELS[rankTab]+': <strong>'+mine[rankTab]+'</strong></p>':'<p class="rank-me">'+(O.loading?'Deine Werte werden gemeldet …':'Deine Werte werden gemeldet, sobald du online bist.')+'</p>';
 return bar('Rangliste','<button class="app-refresh" data-p="rankrefresh" aria-label="Aktualisieren">⟳</button>')+'<p class="app-note">Online gegen alle Spielerinnen und Spieler von Monster World.</p><div class="rank-tabs">'+Object.entries(RANK_LABELS).map(([k,l])=>'<button data-rank="'+k+'" class="'+(rankTab===k?'on':'')+'">'+l+'</button>').join('')+'</div>'+me+status+list+
 '<h3 class="app-h">Deine Statistik</h3><div class="beast-counts wide"><div><strong>'+mine.fights+'</strong><small>Kämpfe</small></div><div><strong>'+s.wins+'</strong><small>Siege</small></div><div><strong>'+mine.caught+'</strong><small>gefangen</small></div><div><strong>'+mine.species+'</strong><small>Arten</small></div><div><strong>'+s.visited.length+'</strong><small>Orte</small></div><div><strong>'+s.opened.length+'</strong><small>Truhen</small></div></div>';
}
function loadRank(force){
 const O=MWOnline.Online;
 if(!force&&O.top[rankTab]&&Date.now()-O.lastFetch<15000)return;
 O.refresh(rankTab).then(()=>{if(!overlay.hidden&&app==='rank')render();});
 if(!overlay.hidden&&app==='rank')render();
}
/* ---------- Orden ---------- */
const TYPE_COLORS={Natur:'#6fae4e',Feuer:'#d9603f',Wasser:'#3f8fc9',Insekt:'#c9a53f',Stein:'#8a7a62',Luft:'#8a7ac9',Elektro:'#d9c23f',Eis:'#7fc3e0'};
function badgeApp(){
 const s=S(),have=new Set(s.badges.map(b=>b.type));
 return bar('Orden','<span class="app-sub">'+s.badges.length+' gesammelt</span>')+'<p class="app-note">Besiege Arenaleiter in den Städten. Jede Arena gehört zu einem Typ. Sammle alle 8 Typen!</p><div class="medal-grid">'+M.TYPES.map(t=>'<div class="medal'+(have.has(t)?' got':'')+'" style="--c:'+TYPE_COLORS[t]+'"><span>'+(have.has(t)?'🏅':'?')+'</span><small>'+t+'</small></div>').join('')+'</div>'+
 '<h3 class="app-h">Deine Orden</h3>'+(s.badges.length?'<div class="place-list">'+[...s.badges].reverse().map(b=>'<div class="place"><div><strong>'+esc(b.type)+'-Orden</strong><small>'+esc(b.town)+' · '+esc(b.leader)+'</small></div><span class="medal-mini" style="background:'+TYPE_COLORS[b.type]+'">🏅</span></div>').join('')+'</div>':'<p class="app-note">Noch keine Orden. Die nächste Arena findest du in einer Stadt. Städte sind auf der Karte größer markiert.</p>');
}
/* ---------- Rendering and input ---------- */
function render(){
 $('phoneTime').textContent=clock();
 screenEl.className='phone-screen app-'+app;
 screenEl.innerHTML=app==='badge'?badgeApp():app==='map'?mapApp():app==='dex'?dexApp():app==='msg'?msgApp():app==='rank'?rankApp():home();
 if(app==='map'){const cv=$('phoneMap');Game.renderMap(cv,zoom);cv.addEventListener('pointerdown',pickOnMap);}
 screenEl.scrollTop=0;updateBadge();
}
overlay.addEventListener('click',e=>{
 if(e.target===overlay){close();return;}
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const p=b.dataset.p;
 if(b.dataset.app){app=b.dataset.app;detail=null;render();if(app==='rank')loadRank();return;}
 if(b.dataset.beast){detail=b.dataset.beast;render();return;}
 if(b.dataset.msg){detail=b.dataset.msg;render();return;}
 if(b.dataset.rank){rankTab=b.dataset.rank;render();loadRank();return;}
 if(p==='rankrefresh'){loadRank(true);return;}
 if(p==='close'){close();return;}
 if(p==='home'){app='home';detail=null;render();return;}
 if(p==='back'){if(detail)detail=null;else app='home';render();return;}
 if(p==='zoomin'){zoom=Math.max(0.5,zoom/2);render();return;}
 if(p==='zoomout'){zoom=Math.min(4,zoom*2);render();return;}
 if(p==='setwp'){S().waypoint={x:+b.dataset.x,y:+b.dataset.y,label:b.dataset.label};MonsterUI.save();render();return;}
 if(p==='clearwp'){S().waypoint=null;MonsterUI.save();render();return;}
});
toggle.addEventListener('click',()=>{if(overlay.hidden)open();else close();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden)close();});
setInterval(()=>{if(!overlay.hidden)$('phoneTime').textContent=clock();},20000);
window.Phone={open,close,isOpen:()=>!overlay.hidden,badge:updateBadge};
updateBadge();
})();
