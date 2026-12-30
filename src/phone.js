/* The hero's phone: Karte, Bestiarium, Nachrichten, Rangliste. */
(() => {
'use strict';
const M=MWMonsters,$=id=>document.getElementById(id);
const overlay=$('phoneOverlay'),screenEl=$('phoneScreen'),toggle=$('phoneToggle');
const esc=v=>MonsterUI.esc(v),badge=t=>MonsterUI.badge(t);
let app='home',detail=null,zoom=1,rankTab='fights';
const S=()=>MonsterUI.getState();
let adventureSite=null,adventureMsg='',labPos=0;
const APPS=[
 {id:'adventure',name:'Handwerk',icon:'🛠️',color:'#647f4e'},
 {id:'frontiers',name:'Expedition',icon:'🌀',color:'#6650a3'},
 {id:'legends',name:'Horizont',icon:'🧭',color:'#426b78'},
 {id:'map',name:'Karte',icon:'🗺️',color:'#3f8f6a'},
 {id:'dex',name:'Bestiarium',icon:'📖',color:'#a0522d'},
 {id:'msg',name:'Nachrichten',icon:'💬',color:'#3f74b5'},
 {id:'rank',name:'Rangliste',icon:'🏆',color:'#c9952f'},
 {id:'badge',name:'Orden',icon:'🏅',color:'#8a4fb5'},
 {id:'items',name:'Items',icon:'🎒',color:'#b5603f'},
 {id:'cam',name:'Kamera',icon:'📷',color:'#4a5560'},
 {id:'ach',name:'Erfolge',icon:'⭐',color:'#d98a2f'},
 {id:'trade',name:'Tausch',icon:'🔁',color:'#2f8a8a'},
 {id:'skins',name:'Outfits',icon:'🧥',color:'#3c8375'},
 {id:'home',name:'Zuhause',icon:'🏡',color:'#7a9a4a'},
 {id:'daily',name:'Bonus',icon:'📅',color:'#c9733a'},
 {id:'stats',name:'Statistik',icon:'📊',color:'#5a6ab0'},
 {id:'radar',name:'Radar',icon:'📡',color:'#2f6f5a'},
 {id:'weather',name:'Wetter',icon:'⛅',color:'#3a7fc0'},
 {id:'settings',name:'Einstellungen',icon:'⚙️',color:'#5f6b78'}
];
const unread=()=>{const s=S(),ready=new Set(M.readyQuests(s).map(q=>q.id));return s.messages.filter(m=>!m.read||ready.has(m.id)).length;};
function updateBadge(){const n=unread();toggle.innerHTML='📱 <span>Handy</span>'+(n?'<b class="phone-badge">'+n+'</b>':'');}
function clock(){const d=new Date();return d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});}
function openBeast(id){if(MonsterUI.busy())return;app='dex';detail=id;overlay.hidden=false;applyTheme();render();}
function open(start='home'){if(MonsterUI.busy())return;app=start;detail=null;overlay.hidden=false;applyTheme();render();}
function close(){fusionPick=null;editMode=false;openFolder=null;overlay.hidden=true;Game.updateLocation();}
/* ---------- Einstellungen: Design + Cloud ---------- */
const THEMES=[
 {id:'hell',name:'Hell',text:'Standard',sw:['#f4f1ea','#2f6b55','#1d2420']},
 {id:'dunkel',name:'Dunkel',text:'Darkmode',sw:['#181d1b','#3f8f6a','#e8ece6']},
 {id:'nacht',name:'Mitternacht',text:'Dunkelblau',sw:['#141a2e','#4a6fc9','#e6eaf6']},
 {id:'retro',name:'Retro',text:'Wie ein alter Handheld',sw:['#9bbc0f','#306230','#0f380f']},
 {id:'sakura',name:'Sakura',text:'Rosa',sw:['#f6e9ee','#b5486f','#2d1d23']},
 {id:'ozean',name:'Ozean',text:'Blau',sw:['#e8f1f4','#2f7f9e','#1b2a30']},
 {id:'lavendel',name:'Lavendel',text:'Zartlila',sw:['#f1ecf7','#7a52b3','#251d2e']},
 {id:'sonne',name:'Sonnig',text:'Warmes Orange',sw:['#fbf1e2','#c9741e','#2b2118']},
 {id:'minze',name:'Minze',text:'Frisch',sw:['#e9f6f1','#2e9b7a','#1a2a25']},
 {id:'amethyst',name:'Amethyst',text:'Dunkel & Lila',sw:['#1a1424','#9a6ad6','#ece4f6']},
 {id:'glut',name:'Glut',text:'Dunkel & Feuerrot',sw:['#1c1412','#e0643a','#f6e6e0']},
 {id:'graphit',name:'Graphit',text:'Tiefschwarz',sw:['#121314','#4f8fc9','#e8eaec']},
 {id:'gold',name:'Goldrausch',text:'Schwarz & Gold',sw:['#16130d','#d4a53a','#f3e7c8']},
 {id:'aurora',name:'Polarlicht',text:'Nachtblau & Türkis',sw:['#0f1a20','#3cd6b0','#e2f4f0']},
 {id:'cyber',name:'Cyber',text:'Neon-Pink',sw:['#140c22','#ff3df0','#f1e6ff']},
 {id:'smaragd',name:'Smaragd',text:'Edles Grün',sw:['#0e1a14','#2fbf7a','#e3f2ea']},
 {id:'marmor',name:'Marmor',text:'Elegant & schlicht',sw:['#f3f3f2','#3d4654','#1d2026']}
];
const THEME_KEY='mw-theme-v1',WALL_KEY='mw-wall-v1';
/* Hintergründe für den Startbildschirm – unabhängig vom Design */
const STARS='radial-gradient(1.5px 1.5px at 20% 15%,#fff,transparent),radial-gradient(1px 1px at 70% 25%,#fff,transparent),radial-gradient(1.5px 1.5px at 40% 40%,#fffbe0,transparent),radial-gradient(1px 1px at 85% 55%,#fff,transparent),radial-gradient(1px 1px at 12% 65%,#fff,transparent),radial-gradient(1.5px 1.5px at 55% 75%,#fff,transparent),radial-gradient(1px 1px at 30% 88%,#fff,transparent),radial-gradient(1px 1px at 90% 85%,#fff,transparent)';
const WALLS=[
 {id:'standard',name:'Standard',bg:'linear-gradient(160deg,#2f6b55,#1b3d4f 55%,#2a2350)'},
 {id:'icon',name:'Glutfuchs',bg:'linear-gradient(#0003,#0006),url(assets/icons/icon-512.png) center/cover'},
 {id:'sunrise',name:'Sonnenaufgang',bg:'radial-gradient(circle at 50% 78%,#ffe08a 0,#ffb35c 18%,transparent 40%),linear-gradient(180deg,#3d5a9e,#9a6fb0 45%,#f08a5d 75%,#3f6b3a 76%,#2e5230)'},
 {id:'night',name:'Sternennacht',bg:STARS+',radial-gradient(circle at 84% 9%,#fff7d0 0,#fff7d0 3.5%,#fff7d055 4.5%,transparent 6%),linear-gradient(180deg,#0b1030,#1c2a5e 60%,#2d3f6e)'},
 {id:'forest',name:'Wald',bg:'repeating-linear-gradient(100deg,transparent 0 22px,#0000001a 22px 30px),linear-gradient(180deg,#a8d8a0,#4f8f4f 50%,#1f4a2a)'},
 {id:'lava',name:'Vulkan',bg:'radial-gradient(ellipse at 50% 110%,#ffb03a 0,#e2502a 30%,transparent 60%),linear-gradient(180deg,#1a0f12,#4a1a18 55%,#7a2a18)'},
 {id:'ocean',name:'Meer',bg:'repeating-radial-gradient(ellipse at 50% 120%,#ffffff14 0 6px,transparent 6px 18px),linear-gradient(180deg,#7fd0f0,#2f8fc0 45%,#13405f)'},
 {id:'candy',name:'Bonbon',bg:'repeating-linear-gradient(45deg,#ff9fc5 0 18px,#ffd1e3 18px 36px)'},
 {id:'snow',name:'Schnee',bg:STARS.replace(/#fffbe0|#fff/g,'#ffffff')+',linear-gradient(180deg,#9fc3e8,#dfeefa 70%,#ffffff)'},
 {id:'neon',name:'Neon',bg:'linear-gradient(90deg,#ff2bd61f 1px,transparent 1px) 0 0/22px 22px,linear-gradient(#2bf0ff1f 1px,transparent 1px) 0 0/22px 22px,linear-gradient(180deg,#140a2e,#2a0f4a 60%,#4a1060)'},
 {id:'herbst',name:'Herbstlaub',bg:'radial-gradient(circle,#ffb347 0 5px,transparent 6px) 0 0/80px 110px,radial-gradient(circle,#e2572b 0 4px,transparent 5px) 40px 55px/80px 110px,radial-gradient(circle,#f5c242 0 3px,transparent 4px) 20px 80px/80px 110px,linear-gradient(180deg,#f3c27a,#c8642e 55%,#5a2a1a)'},
 {id:'wueste',name:'Wüste',bg:'radial-gradient(circle at 75% 22%,#fff3c4 0 7%,#ffd98a55 9%,transparent 14%),radial-gradient(ellipse 90% 30% at 20% 85%,#d99a4e 60%,transparent 61%),radial-gradient(ellipse 80% 25% at 85% 95%,#c4803c 60%,transparent 61%),linear-gradient(180deg,#f7b267,#f4845f 45%,#e8b46a 70%)'},
 {id:'lavendel',name:'Lavendelfeld',bg:'repeating-linear-gradient(80deg,#7d5bb5 0 6px,#a98ad6 6px 14px) 0 100%/100% 42% no-repeat,radial-gradient(circle at 50% 45%,#fff4d6 0 6%,#fff4d655 9%,transparent 14%),linear-gradient(180deg,#f9c5d1,#c6b1e6 58%,#5a3e8a)'},
 {id:'regenbogen',name:'Regenbogen',bg:'radial-gradient(circle at 50% 100%,transparent 38%,#ff6b6b99 38% 42%,#ffb84d99 42% 46%,#ffe66d99 46% 50%,#6bd98899 50% 54%,#5ab0ff99 54% 58%,#a67bff99 58% 62%,transparent 62%),linear-gradient(180deg,#9fd8ff,#e8f7ff)'},
 {id:'w-aurora',name:'Nordlichter',bg:STARS+',linear-gradient(170deg,transparent 18%,#3cf5a866 30%,transparent 44%),linear-gradient(195deg,transparent 28%,#8a5cff66 40%,transparent 55%),linear-gradient(160deg,transparent 38%,#2ee6d055 49%,transparent 62%),linear-gradient(180deg,#050a1c,#0c1d3a 60%,#10334a 85%,#0a1a1f)'},
 {id:'w-galaxy',name:'Galaxie',bg:STARS+',radial-gradient(ellipse 70% 22% at 50% 45%,#ffffffdd 0,#ffd6f5aa 7%,#c96bff77 22%,transparent 60%),radial-gradient(circle at 25% 28%,#4b2bff66,transparent 42%),radial-gradient(circle at 78% 72%,#ff3d9a55,transparent 45%),linear-gradient(180deg,#05030f,#140a33)'},
 {id:'w-goldrain',name:'Goldregen',bg:'radial-gradient(circle,#ffe08a 0 1.5px,transparent 2px) 0 0/26px 34px,radial-gradient(circle,#ffcf4d99 0 1px,transparent 1.5px) 13px 17px/26px 34px,repeating-linear-gradient(115deg,transparent 0 40px,#d4a53a26 40px 42px),radial-gradient(ellipse at 50% 0,#d4a53a44,transparent 60%),linear-gradient(180deg,#0d0b08,#2a2010 60%,#4a3510)'},
 {id:'w-sakuramoon',name:'Kirschblütenmond',bg:'radial-gradient(circle at 70% 22%,#fff6f2 0 11%,#ffd9e4aa 12.5%,transparent 20%),radial-gradient(circle,#ffb7cf 0 2px,transparent 2.5px) 0 0/40px 46px,radial-gradient(circle,#ff8fb4 0 1.5px,transparent 2px) 20px 23px/40px 46px,linear-gradient(180deg,#1b1640,#3c2a5e 55%,#6a3a6e)'},
 {id:'w-crystal',name:'Kristallhöhle',bg:'conic-gradient(from 200deg at 30% 70%,#5ef2ff66,#8a5cff77,#2ad4c066,#ff7ae666,#5ef2ff66),conic-gradient(from 40deg at 75% 30%,#8a5cff55,#5ef2ff55,#ff7ae655,#8a5cff55),linear-gradient(180deg,#0b1026,#1d1550)'},
];
const owns=id=>{try{return M.ownsCosmetic(S(),id);}catch{return true;}};
const price=id=>M.COSMETICS.find(c=>c.id===id)?.price;
function wall(){try{const w=localStorage.getItem(WALL_KEY),x=WALLS.find(v=>v.id===w);return x&&owns(x.id)?x:WALLS[0];}catch{return WALLS[0];}}
function theme(){try{const t=localStorage.getItem(THEME_KEY);return THEMES.some(x=>x.id===t)&&owns(t)?t:'hell';}catch{return 'hell';}}
function cosmeticPreview(id){const t=THEMES.find(x=>x.id===id);if(t)return '<span class="theme-sw">'+t.sw.map(c=>'<i style="background:'+c+'"></i>').join('')+'</span>';const w=WALLS.find(x=>x.id===id);return w?'<span class="wall-prev" style="background:'+w.bg+'"></span>':'';}
/* Die Kästchen im Spiel (Logo, Team, Handy, Karte, Ort, Aufgabe unten) übernehmen das Handy-Design */
function hudTheme(){
 const root=document.documentElement;if(!root?.style)return;const t=THEMES.find(x=>x.id===theme());
 const on=t&&t.id!=='hell';root.classList?.toggle('hud-themed',!!on);if(!on)return;
 const [bg,acc,txt]=t.sw,lum=h=>{const n=parseInt(h.slice(1),16);return ((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/255000;};
 const dark=lum(bg)<.5,set=(k,v)=>root.style.setProperty(k,v);
 set('--hud-bg',bg+(dark?'ee':'f2'));set('--hud-text',txt);set('--hud-acc',acc);set('--hud-line',acc+(dark?'aa':'99'));
 set('--hud-sub',txt+'b3');set('--hud-shadow',dark?'#0000008c':acc+'55');
 set('--hud-btn',acc);set('--hud-btn-text',lum(acc)>.62?'#14110a':'#ffffff');set('--hud-press',acc+'55');
}
function applyTheme(){hudTheme();const mo=document.getElementById?.('monsterOverlay');if(mo?.classList)for(const t of THEMES)mo.classList.toggle('t-'+t.id,t.id===theme()&&t.id!=='hell');const ph=overlay.querySelector?.('.phone');if(!ph)return;for(const t of THEMES)ph.classList.toggle('t-'+t.id,t.id===theme()&&t.id!=='hell');}
let fromSettings=false;
function settingsApp(){
 const cur=theme(),houseMode=MWHouseArt.mode(),sway=!!window.Game?.treeSway?.(),fps=window.Game?.perfMode?.()||'30';
 const seg=(p,opts,curId)=>'<div class="set-seg">'+opts.map(([id,l])=>'<button class="seg'+(id===curId?' on':'')+'" data-p="'+p+'" data-id="'+id+'" aria-pressed="'+(id===curId)+'">'+l+'</button>').join('')+'</div>';
 const row=(title,sub,ctrl)=>'<div class="set-row"><div class="set-lbl"><b>'+title+'</b><small>'+sub+'</small></div>'+ctrl+'</div>';
 const themeTile=t=>{const lock=!owns(t.id),on=t.id===cur;return '<button class="set-theme'+(on?' on':'')+(lock?' locked':'')+'" data-p="theme" data-id="'+t.id+'"'+(lock?' disabled':'')+'><span class="set-sw" style="background:conic-gradient('+t.sw[0]+' 0 33%,'+t.sw[1]+' 0 66%,'+t.sw[2]+' 0)">'+(on?'<i style="color:#fff!important;text-shadow:0 1px 2px #000a!important">✓</i>':lock?'<i>🔒</i>':'')+'</span><b>'+t.name+'</b><small>'+(lock?price(t.id)+' 🪙':on?'Aktiv':t.text)+'</small></button>';};
 const wallTile=w=>{const lock=!owns(w.id),on=w.id===wall().id;return '<button class="set-wall'+(on?' on':'')+(lock?' locked':'')+'" data-p="wall" data-id="'+w.id+'"'+(lock?' disabled':'')+'><span style="background:'+w.bg+'">'+(on?'<i style="color:#fff!important;text-shadow:0 1px 2px #000a!important">✓</i>':lock?'<i>🔒</i>':'')+'</span><small>'+w.name+(lock?'<br>'+price(w.id)+' 🪙':'')+'</small></button>';};
 const ownT=THEMES.filter(t=>owns(t.id)),shopT=THEMES.filter(t=>!owns(t.id)),ownW=WALLS.filter(w=>owns(w.id)),shopW=WALLS.filter(w=>!owns(w.id));
 const ver=esc(document.querySelector?.('.brand small')?.textContent||'');
 return bar('Einstellungen')+'<div class="set-wrap">'+
  '<h3 class="set-h">🎮 Grafik</h3><div class="set-group">'+
   row('Texturen',houseMode==='hd'?'Detailreiche Welt':'Ursprünglicher Look',seg('houseart',[['classic','Klassisch'],['hd','HD']],houseMode))+
   row('Held','Neon (männlich)',seg('herolook',[['on','Foto'],['off','Pixel']],window.Game?.photoMode?.()?'on':'off'))+
   row('Häuser','Fassaden',seg('houselook',[['on','Foto'],['off','Pixel']],MWHouseArt.photoMode()?'on':'off'))+
   row('Open World','Natur, Boden & Wasser',seg('worldlook',[['on','Foto'],['off','Pixel']],MWWorldArt.photoMode()?'on':'off'))+
   row('Bäume im Wind',sway?'Bäume schwanken':'Still – spart Leistung',seg('sway',[['on','An'],['off','Aus']],sway?'on':'off'))+
   row('Bildrate',fps==='30'?'Kühler, schont Akku':'Am flüssigsten',seg('perf',[['30','30'],['60','60']],fps))+
  '</div><p class="set-foot">Im Stillstand und hinter Menüs senkt das Spiel die Bildrate automatisch. Dein Spielstand bleibt bei allen Einstellungen unverändert.</p>'+
  '<h3 class="set-h">🎨 Design</h3><div class="set-group set-pad"><div class="set-themes">'+ownT.map(themeTile).join('')+'</div>'+
   (shopT.length?'<p class="set-sub">✨ Beim Händler</p><div class="set-themes">'+shopT.map(themeTile).join('')+'</div>':'')+
  '</div>'+
  '<h3 class="set-h">🖼️ Hintergrund</h3><div class="set-group set-pad"><div class="set-walls">'+ownW.map(wallTile).join('')+'</div>'+
   (shopW.length?'<p class="set-sub">✨ Beim Händler</p><div class="set-walls">'+shopW.map(wallTile).join('')+'</div>':'')+
  '</div>'+
  '<h3 class="set-h">⚙️ Weiteres</h3><div class="set-group">'+
   '<button class="set-link" data-p="opencloud"><span>☁️ Cloud-Speicher</span><small>Sichern & laden ›</small></button>'+
   '<div class="set-row"><div class="set-lbl"><b>ℹ️ Version</b></div><small class="set-val">Weedmon · '+ver+'</small></div>'+'<div class="set-row"><div class="set-lbl"><b>📐 Anzeige</b><small>'+(()=>{try{return screen.width+'×'+screen.height+' · Fenster '+innerHeight+' · '+(document.documentElement.classList.contains('tall')?'Vollbild an':'Vollbild aus')+(navigator.standalone?' · Homescreen':'');}catch{return '–';}})()+'</small></div></div>'+
  '</div></div>';
}
function bar(title,extra=''){return '<div class="app-bar"><button class="app-back" data-p="back" aria-label="Zurück">‹</button><strong>'+title+'</strong>'+extra+'</div>';}
/* ---------- Home ---------- */
/* App-Anordnung: lange auf ein Symbol drücken → Bearbeiten-Modus (wackeln), dann per Ziehen umsortieren */
const ORDER_KEY='mw-apps-v1';let editMode=false,suppressClick=false,openFolder=null;
/* Layout: Liste aus App-IDs und Ordnern {f,name,apps:[ids]} */
function loadLayout(){
 let raw=[];try{raw=JSON.parse(localStorage.getItem(ORDER_KEY)||'[]');}catch{}if(!Array.isArray(raw))raw=[];
 const valid=new Set(APPS.map(a=>a.id)),seen=new Set(),out=[];
 for(const e of raw){
  if(typeof e==='string'){if(valid.has(e)&&!seen.has(e)){seen.add(e);out.push(e);}}
  else if(e&&typeof e==='object'&&Array.isArray(e.apps)){const apps=e.apps.filter(id=>valid.has(id)&&!seen.has(id));apps.forEach(id=>seen.add(id));
   if(apps.length>1)out.push({f:String(e.f||'f'+Date.now()),name:String(e.name||'Ordner').slice(0,18),apps});else if(apps.length)out.push(apps[0]);}
 }
 for(const a of APPS)if(!seen.has(a.id))out.push(a.id);
 return out;
}
function saveLayout(l){try{localStorage.setItem(ORDER_KEY,JSON.stringify(l));}catch{}}
const appById=id=>APPS.find(a=>a.id===id);
function appIconHtml(a){return '<button class="app-icon" data-app="'+a.id+'"><span style="background:'+a.color+'">'+a.icon+(a.id==='msg'&&unread()?'<b class="phone-badge">'+unread()+'</b>':'')+'</span>'+a.name+'</button>';}
function folderIconHtml(f){const n=f.apps.includes('msg')?unread():0;return '<button class="app-icon folder-icon" data-folder="'+esc(f.f)+'"><span class="folder-face">'+f.apps.slice(0,9).map(id=>'<i style="background:'+appById(id).color+'">'+appById(id).icon+'</i>').join('')+(n?'<b class="phone-badge">'+n+'</b>':'')+'</span>'+esc(f.name)+'</button>';}
function home(){
 const s=S(),d=new Date(),layout=loadLayout(),folder=openFolder&&layout.find(e=>typeof e==='object'&&e.f===openFolder);if(!folder)openFolder=null;
 return (editMode?'<div class="edit-bar"><button data-p="resetapps">Standard</button><span>Ziehen · auf App ziehen = Ordner</span><button data-p="editdone">Fertig</button></div>':'')+'<div class="phone-home'+(editMode?' editing':'')+'"><div class="home-clock"><strong>'+clock()+'</strong><span>'+d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})+'</span></div><p class="home-hello">Hallo '+esc(s.hero?.name||'Abenteurer')+'!</p><div class="app-grid" data-grid="home">'+layout.map(e=>typeof e==='string'?appIconHtml(appById(e)):folderIconHtml(e)).join('')+'</div><div class="home-widget"><span>📍 '+esc(Game.region())+'</span><span>🪙 '+s.gold+'</span></div></div>'
  +(folder?'<div class="folder-view"><div class="folder-panel"><button class="folder-name" data-p="renamefolder">'+esc(folder.name)+' <small>✏️</small></button><div class="app-grid" data-grid="folder">'+folder.apps.map(id=>appIconHtml(appById(id))).join('')+'</div>'+(editMode?'<p class="folder-hint">Zum Herausnehmen eine App aus dem Ordner ziehen.</p>':'')+'</div></div>':'');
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
 '<div class="map-legend"><span><b class="legend-arrow">➤</b>Du</span><span><i style="background:#f1c47b"></i>Dorf</span><span><i style="background:#ffd36a"></i>Stadt</span><span><i style="background:#ff5fd2"></i>Höhle</span><span><i style="background:#ff5f5f"></i>Ziel</span>'+(window.MonsterUI?.getState().bounties.length?'<span><i style="background:#ff8a3d"></i>Kopfgeld</span>':'')+(window.MonsterUI?.getState().rumors?.length?'<span><i style="background:#ffd36a"></i>Gerücht</span>':'')+(window.MonsterUI?.getState().home?.level?'<span><i style="background:#7fd36a"></i>Zuhause</span>':'')+'</div>'+
 (h.cave?'<p class="app-note">In Höhlen gibt es keinen Empfang. Die Karte zeigt nur die Höhle.</p>':'')+
 (wp?'<div class="wp-card"><span>🎯 Ziel: <strong>'+esc(wp.label)+'</strong></span><button data-p="autowp" class="wp-go">🧭 Hinlaufen</button><button data-p="clearwp">Löschen</button></div>':'')+
 (h.cave?'':'<p class="app-note">Tipp auf die Karte, um einen Wegpunkt zu setzen. Tippst du auf ein Dorf oder eine Stadt, wird der Ort zum Ziel.</p>')+'<h3 class="app-h">Bekannte Orte</h3><div class="place-list">'+places().map(p=>'<div class="place"><div><strong>'+esc(p.label)+'</strong><small>'+(h.cave?'':(()=>{const [a,b]=M.wildLevelRange(MW,p.x,p.y);return 'Lv '+a+'–'+b+' · ';})()+p.d+' m entfernt')+'</small></div><button data-p="setwp" data-x="'+p.x+'" data-y="'+p.y+'" data-label="'+esc(p.label)+'"'+(h.cave?' disabled':'')+'>Als Ziel</button></div>').join('')+'</div><p class="app-note">Neue Orte erscheinen hier, sobald du sie besucht hast.</p>';
}
function pickOnMap(e){
 const cv=e.currentTarget,r=cv.getBoundingClientRect(),px=(e.clientX-r.left)*cv.width/r.width,py=(e.clientY-r.top)*cv.height/r.height;
 const wp=Game.mapPick(px,py);if(!wp)return;
 S().waypoint={x:wp.x,y:wp.y,label:wp.label};MonsterUI.save();render();
}
/* ---------- Bestiarium ---------- */
const known=id=>S().seen.includes(id)||S().caught.includes(id);
const HABITAT_NAMES={default:'Grüne Weiten'};
/* Entwicklungskette: alle Stufen mit Level, unbekannte als ??? */
function evoChain(id){
 const SP=M.SPECIES;
 let root=id,guard=0;while(SP[root].from&&SP[SP[root].from]&&guard++<8)root=SP[root].from;
 const chain=[root];guard=0;while(SP[chain[chain.length-1]].evolve&&guard++<8)chain.push(SP[chain[chain.length-1]].evolve.into);
 if(chain.length<2)return '<h3 class="app-h">Entwicklung</h3><p class="beast-line">Dieses Weedmon entwickelt sich nicht weiter.</p>';
 const stage=x=>'<div class="evo-stage'+(x===id?' here':'')+'">'+(known(x)?'<img '+MWMonsterArt.attrs(x)+' alt="">':'<span class="evo-unknown">?</span>')+'<small>'+(known(x)?esc(SP[x].name):'???')+'</small></div>';
 let html='';chain.forEach((x,k)=>{html+=k?'<div class="evo-step"><div class="evo-arrow">➜<small>Lv. '+SP[chain[k-1]].evolve.level+'</small></div>'+stage(x)+'</div>':stage(x);});
 const ev=SP[id].evolve;
 return '<h3 class="app-h">Entwicklung</h3><div class="evo-chain">'+html+'</div><p class="beast-line">'+(ev?'Entwickelt sich ab <strong>Level '+ev.level+'</strong> zu '+(known(ev.into)?esc(SP[ev.into].name):'???')+'.':'Letzte Entwicklungsstufe.')+'</p>';
}
function habitats(id){return Object.entries(M.POOLS).filter(([,l])=>l.includes(id)).map(([k])=>HABITAT_NAMES[k]||k);}
function weakTo(type){return Object.keys(M.STRONG).filter(t=>M.STRONG[t].includes(type));}
function statBar(label,v){return '<div class="stat-row"><span>'+label+'</span><div><i style="width:'+Math.min(100,v*9)+'%"></i></div></div>';}
function dexApp(){
 const s=S(),total=M.ORDER.length,found=M.ORDER.filter(known).length;
 if(detail){
  const id=detail,sp=M.SPECIES[id],i=M.ORDER.indexOf(id)+1;
  if(!known(id))return bar('#'+String(i).padStart(2,'0')+' ???')+'<div class="beast-unknown">?</div><p class="app-note">Über dieses Weedmon weißt du noch nichts. Kämpfe gegen es oder fange es, um Infos freizuschalten.</p>';
  const hab=habitats(id),evo=sp.evolve,from=sp.from;
  return bar('#'+String(i).padStart(2,'0')+' '+esc(sp.name))+'<div class="beast-hero"><img '+MWMonsterArt.attrs(id,true)+' alt="'+esc(sp.name)+'">'+(s.shinies.includes(id)?'<img class="shiny" '+MWMonsterArt.attrs(id,true)+' alt="Holo">':'')+'<div>'+badge(sp.type)+MonsterUI.rarity(id)+(s.shinies.includes(id)?'<span class="owned shiny-owned">✦ als Holo gefangen</span>':'')+(s.caught.includes(id)?'<span class="owned">◆ gefangen</span>':'<span class="owned faint">nur gesehen</span>')+'</div></div>'+
  '<p class="beast-text">'+esc(sp.dex||'')+'</p>'+evoChain(id)+
  '<div class="beast-counts"><div><strong>'+(s.fought[id]||0)+'</strong><small>bekämpft</small></div><div><strong>'+(s.defeated[id]||0)+'</strong><small>besiegt</small></div><div><strong>'+(s.caughtBy[id]||0)+'</strong><small>gefangen</small></div></div>'+
  '<h3 class="app-h">Werte</h3>'+statBar('KP',sp.hp)+statBar('Angriff',sp.attack)+statBar('Verteidigung',sp.defense)+
  '<h3 class="app-h">Typ</h3><p class="beast-line">Stark gegen: '+((M.STRONG[sp.type]||[]).map(badge).join(' ')||'–')+'</p><p class="beast-line">Anfällig für: '+(weakTo(sp.type).map(badge).join(' ')||'–')+'</p>'+
  '<h3 class="app-h">Attacken</h3>'+M.learnset(id).map(m=>'<p class="beast-line move-row"><span>Lv. '+m.level+'</span><strong>'+esc(m.name)+'</strong> '+badge(m.type)+(m.status?' <em>'+M.STATUS[m.status].name+'</em>':'')+'<small>'+m.power+'</small></p>').join('')+
  (()=>{const f=Object.values(M.FIELD).filter(F=>F.types.includes(sp.type));return f.length?'<h3 class="app-h">Feld-Fähigkeit</h3><p class="beast-line">'+f.map(F=>F.icon+' '+F.name+' – räumt '+F.obstacle+' weg (ab Lv '+M.FIELD_LEVEL+', im Team).').join(' ')+'</p>':'';})()+
  (M.mountTypes(id).length?'<h3 class="app-h">Reittier</h3><p class="beast-line">'+M.mountTypes(id).map(t=>({land:'🐾 Man kann darauf reiten.',swim:'🌊 Trägt dich übers Wasser.',fly:'🪽 Kann mit dir fliegen (ab '+M.FLY_BADGES+' Orden).'})[t]).join(' ')+'</p>':'')+
  '<h3 class="app-h">Lebensraum</h3><p class="beast-line">'+(sp.mythical?(from?'Durch Entwicklung von '+esc(M.SPECIES[from].name)+' · ab Level '+sp.minLevel:'Mythischer Schrein in Nachtgrund · ab Level 100'):sp.boss?'Mooswald (einzigartig)':sp.from?'Durch Entwicklung'+(hab.length?' · '+esc(hab.join(', ')):''):sp.fishOnly?'Beim Angeln':sp.night?'Nachts in der Wildnis':hab.length?esc(hab.join(', '))+(sp.legendary?' · Extrem selten ab Level 42':sp.elite?' · Elite ab Level 24':sp.rare?' · Selten, ab Level 18':''):'Wildnis')+'</p>';
 }
 return bar('Bestiarium','<span class="app-sub">'+found+'/'+total+'</span>')+'<div class="dex-progress"><span style="width:'+Math.round(found/total*100)+'%"></span></div><p class="app-note">Entdeckt '+found+' · Gefangen '+s.caught.length+' von '+total+' Arten</p><div class="beast-grid">'+M.ORDER.map((id,i)=>known(id)?'<button class="beast'+(s.caught.includes(id)?' caught':'')+(s.shinies.includes(id)?' has-shiny':'')+'" data-beast="'+id+'"><small>#'+String(i+1).padStart(2,'0')+(s.shinies.includes(id)?' ✦':'')+'</small><img loading="lazy" '+MWMonsterArt.attrs(id)+' alt=""><span>'+esc(M.SPECIES[id].name)+'</span></button>':'<button class="beast unknown" data-beast="'+id+'"><small>#'+String(i+1).padStart(2,'0')+'</small><b>?</b><span>???</span></button>').join('')+'</div>';
}
/* ---------- Nachrichten ---------- */
function fmtTime(t){if(!t)return '';const d=new Date(t),now=new Date();return d.toDateString()===now.toDateString()?d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'});}
const initials=n=>esc(n.split(' ').map(w=>w[0]).join('').slice(-2));
function msgApp(){
 const s=S(),ready=new Set(M.readyQuests(s).map(q=>q.id));
 if(detail&&detail.startsWith('chat:')){
  const from=detail.slice(5),msgs=s.messages.filter(m=>m.from===from);if(!msgs.length){detail=null;return msgApp();}
  if(msgs.some(m=>!m.read)){msgs.forEach(m=>m.read=true);MonsterUI.save();}
  const body=msgs.map(m=>{
   let extra='';
   if(m.done)extra='<div class="bubble me">Erledigt! ✅</div><div class="bubble">'+esc(m.done)+'</div>';
   else if(M.questFor(s,m.id)){const p=M.questProgress(s,m.id);extra='<div class="mq-box"><div class="mq-prog"><span>Fortschritt</span><strong>'+p.cur+' / '+p.goal+'</strong></div><div class="dex-progress"><span style="width:'+Math.round(p.cur/p.goal*100)+'%"></span></div>'+(p.done?'<button class="mq-done" data-p="mqclaim" data-q="'+esc(m.id)+'">✅ Erledigt</button>':'<button class="mq-done" disabled>Noch nicht erledigt</button>')+'</div>';}
   return '<div class="chat-msg"><p class="chat-title">'+esc(m.title)+(M.canDeleteMessage(s,m.id)?' <button class="msg-x" data-p="msgdel" data-q="'+esc(m.id)+'" aria-label="Nachricht löschen">🗑️</button>':'')+'</p><div class="bubble">'+esc(m.text)+'<small>'+fmtTime(m.t)+'</small></div>'+extra+'</div>';
  }).join('');
  const deletable=msgs.filter(m=>M.canDeleteMessage(s,m.id)).length;
  return bar(esc(from))+'<div class="chat">'+body+(deletable?'<button class="msg-del" data-p="msgdelchat">🗑️ Chat leeren ('+deletable+')</button>'+(deletable<msgs.length?'<p class="app-note">Offene Aufträge bleiben stehen.</p>':''):'')+'</div>';
 }
 const threads=new Map();s.messages.forEach((m,i)=>{const t=threads.get(m.from)||{from:m.from,last:m,i:0,unread:0,ready:0,count:0};t.last=m;t.i=i;t.count++;if(!m.read)t.unread++;if(ready.has(m.id))t.ready++;threads.set(m.from,t);});
 const list=[...threads.values()].sort((a,b)=>b.i-a.i),delRead=s.messages.filter(m=>m.read&&M.canDeleteMessage(s,m.id)).length;
 return bar('Nachrichten',unread()?'<span class="app-sub">'+unread()+' neu</span>':'')+(list.length?'<div class="msg-list">'+list.map(t=>'<button class="msg'+(t.unread||t.ready?' new':'')+'" data-chat="'+esc(t.from)+'"><span class="avatar">'+initials(t.from)+'</span><div><strong>'+esc(t.from)+'</strong><span>'+(t.ready?'✅ Bereit zum Abgeben · ':'')+esc(t.last.title)+'</span></div><small>'+fmtTime(t.last.t)+(t.unread?'<b class="msg-count">'+t.unread+'</b>':'')+'</small></button>').join('')+'</div>':'<p class="app-note">Noch keine Nachrichten.</p>')+(delRead?'<button class="msg-del" data-p="msgdelread">🗑️ Alle gelesenen löschen ('+delRead+')</button><p class="app-note">Offene Aufträge werden nicht gelöscht.</p>':'');
}
/* ---------- Rangliste (online) ---------- */
const RANK_LABELS={fights:'Kämpfe',caught:'Gefangen',species:'Arten'};
function rankApp(){
 const s=S(),O=MWOnline.Online,mine=O.stats(s),rows=O.top[rankTab],rank=O.rank[rankTab],myName=(s.hero?.name||'').toLowerCase();
 const status=O.loading&&!rows?'<p class="app-note">Lade Rangliste …</p>':O.error?'<p class="app-note warn">'+esc(O.error)+'</p>':'';
 const list=rows?(rows.length?'<ol class="rank-list">'+rows.map((r,i)=>'<li class="'+(r.name.toLowerCase()===myName?'me':'')+'"><span class="pos">'+(i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="who">'+esc(r.name)+'</span><strong>'+r[rankTab]+'</strong></li>').join('')+'</ol>':'<p class="app-note">Noch niemand in der Rangliste. Sei die erste Person!</p>'):'';
 const me=rank?'<p class="rank-me">Du bist auf <strong>Platz '+rank+'</strong> · '+RANK_LABELS[rankTab]+': <strong>'+mine[rankTab]+'</strong></p>':'<p class="rank-me">'+(O.loading?'Deine Werte werden gemeldet …':'Deine Werte werden gemeldet, sobald du online bist.')+'</p>';
 return bar('Rangliste','<button class="app-refresh" data-p="rankrefresh" aria-label="Aktualisieren">⟳</button>')+'<p class="app-note">Online gegen alle Spielerinnen und Spieler von Weedmon.</p><div class="rank-tabs">'+Object.entries(RANK_LABELS).map(([k,l])=>'<button data-rank="'+k+'" class="'+(rankTab===k?'on':'')+'">'+l+'</button>').join('')+'</div>'+me+status+list+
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
function milestoneCard(s){
 const n=M.badgeCount(s),title=M.badgeTitle(s),next=M.BADGE_MILESTONES.find(m=>m.n>n),prev=[...M.BADGE_MILESTONES].reverse().find(m=>m.n<=n);
 const from=prev?prev.n:0,pct=next?Math.round((n-from)/(next.n-from)*100):100;
 return '<div class="milestone-card"><div><strong>'+(title?'🏆 '+esc(title):'🏟️ Noch kein Titel')+'</strong><small>'+n+' verschiedene Arenen bezwungen</small></div>'+(next?'<div class="ms-next"><small>Nächster Titel bei '+next.n+' Orden: „'+esc(next.title)+'“ (+'+next.gold+' Taler'+(next.egg?', seltenes Ei':'')+')</small><div class="dex-progress"><span style="width:'+pct+'%"></span></div></div>':'<small>Du hast alle Titel erreicht!</small>')+'</div>';
}
function badgeApp(){
 const s=S(),have=new Set(s.badges.map(b=>b.type)),cnt={};for(const b of s.badges)cnt[b.type]=(cnt[b.type]||0)+1;
 return bar('Orden','<span class="app-sub">'+s.badges.length+' gesammelt</span>')+'<p class="app-note">Besiege Arenaleiter in den Städten. Jede Arena gehört zu einem Typ. Sammle alle 8 Typen – weitere Arenen desselben Typs zählen mit!</p>'+milestoneCard(s)+'<div class="medal-grid">'+M.TYPES.map(t=>'<div class="medal'+(have.has(t)?' got':'')+'" style="--c:'+TYPE_COLORS[t]+'"><span>'+(have.has(t)?'🏅':'?')+'</span><small>'+t+'</small>'+(cnt[t]?'<b class="medal-count" style="background:'+TYPE_COLORS[t]+' !important;color:#fff !important">×'+cnt[t]+'</b>':'')+'</div>').join('')+'</div>'+
 '<h3 class="app-h">Deine Orden</h3>'+(s.badges.length?'<div class="place-list">'+[...s.badges].reverse().map(b=>'<div class="place"><div><strong>'+esc(b.type)+'-Orden</strong><small>'+esc(b.town)+' · '+esc(b.leader)+'</small></div><span class="medal-mini" style="background:'+TYPE_COLORS[b.type]+'">🏅</span></div>').join('')+'</div>':'<p class="app-note">Noch keine Orden. Die nächste Arena findest du in einer Stadt. Städte sind auf der Karte größer markiert.</p>');
}
/* ---------- Items ---------- */
let itemPick=null,itemMsg='';
const ITEM_GROUPS=[['Heilung',['potion','hyperpotion','superpotion','revive']],['Statuseffekte',['antidote','burnheal','poisonheal','iceheal','paraheal']],['Fangsteine',['stone','superstone']],['Früchte',M.COMBAT_STONE_IDS]];
const count=id=>id==='stone'?S().stones:(S().items[id]||0);
function itemsApp(){
 const s=S(),note=itemMsg?'<p class="app-note">'+itemMsg+'</p>':'';
 if(itemPick){
  const it=M.ITEMS[itemPick],all=[...s.team,...s.reserve];
  return bar(esc(it.name))+note+'<p class="app-note">'+M.itemIcon(itemPick)+esc(it.text)+' Du hast noch <strong>'+count(itemPick)+'</strong>. Für welches Weedmon?</p><div class="trade-list">'+all.map(m=>{const ok=M.canUse(itemPick,m),max=M.maxHP(m.species,m.level),st=m.status?M.STATUS[m.status]:null;
   return '<button class="trade-mon item-target" data-p="useon" data-id="'+m.id+'"'+(ok&&count(itemPick)?'':' disabled')+'><img '+MWMonsterArt.attrs(m.species)+' alt=""'+(m.shiny?' class="shiny"':'')+'><span><strong>'+esc(M.monName(m))+' · Lv. '+m.level+'</strong><small>'+m.hp+' / '+max+' KP'+(st?' · '+st.name:'')+'</small><i class="mini-hp"><b style="width:'+Math.round(m.hp/max*100)+'%"></b></i></span></button>';}).join('')+'</div>';
 }
 return bar('Items','<span class="app-sub">🪙 '+s.gold+'</span>')+note+ITEM_GROUPS.map(([title,ids])=>'<h3 class="app-h">'+title+'</h3><div class="item-grid">'+ids.map(id=>{const it=M.ITEMS[id],n=count(id),usable=M.USABLE.includes(id);
  return '<button class="item-tile'+(n?'':' empty')+'" data-p="'+(usable?'pickitem':'iteminfo')+'" data-id="'+id+'"><span class="item-icon '+id+'">'+M.itemIcon(id)+'</span><strong>'+esc(it.name)+'</strong><small>'+esc(it.text)+'</small><em>×'+n+'</em></button>';}).join('')+'</div>').join('')+
 '<p class="app-note">Heiltränke und Statusmittel gibt es bei jedem Heiler und im Laden. Fangsteine benutzt du im Kampf.</p>';
}
/* ---------- Kamera und Album ---------- */
const PHOTO_KEY='mw-photos-v1';
const safeImg=v=>typeof v==='string'&&/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v)?v:'';
function loadPhotos(){
 const out={species:{},recent:[]};
 try{const p=JSON.parse(localStorage.getItem(PHOTO_KEY));if(p&&typeof p==='object'){
  for(const [id,v] of Object.entries(p.species||{}))if(M.isSpecies(id)&&v&&safeImg(v.img))out.species[id]={img:v.img,t:+v.t||0,place:String(v.place||'').slice(0,40)};
  for(const r of Array.isArray(p.recent)?p.recent.slice(0,9):[])if(r&&safeImg(r.img))out.recent.push({img:r.img,t:+r.t||0,place:String(r.place||'').slice(0,40),species:(Array.isArray(r.species)?r.species:[]).filter(M.isSpecies),night:r.night===true,weather:String(r.weather||'').slice(0,12)});
 }}catch{}
 return out;
}
function savePhotos(p){try{localStorage.setItem(PHOTO_KEY,JSON.stringify(p));return true;}catch{p.recent=p.recent.slice(0,3);try{localStorage.setItem(PHOTO_KEY,JSON.stringify(p));}catch{}return false;}}
function addPhoto(img,species,place,meta={}){
 if(!safeImg(img))return [];
 const p=loadPhotos(),s=S(),t=Date.now(),fresh=[];
 for(const id of species){if(!p.species[id]){p.species[id]={img,t,place};fresh.push(id);}if(!s.photos.includes(id))s.photos.push(id);}
 p.recent.unshift({img,t,place,species,night:!!meta.night,weather:String(meta.weather||'').slice(0,12)});p.recent=p.recent.slice(0,9);
 savePhotos(p);MonsterUI.save();return fresh;
}
let photoView=null;
function camApp(){
 const p=loadPhotos(),s=S();
 if(photoView){const ph=photoView;return bar('Foto')+'<div class="photo-full"><img src="'+ph.img+'" alt="Foto"><p>'+esc(ph.place||'')+' · '+fmtTime(ph.t)+'</p>'+(ph.species?.length?'<p>Im Bild: '+ph.species.map(id=>esc(M.SPECIES[id]?.name||id)).join(', ')+'</p>':'')+'</div>';}
 const list=M.ORDER.filter(id=>p.species[id]);
 return bar('Kamera','<span class="app-sub">'+s.photos.length+' Arten</span>')+'<button class="cam-open" data-p="camera">📷 Kamera öffnen</button><p class="app-note">Richte die Kamera auf Weedmons in der Welt und drück den Auslöser. Jede fotografierte Art landet im Album.</p>'+
 '<h3 class="app-h">Album</h3>'+(list.length?'<div class="album">'+list.map(id=>'<button data-photo="s:'+id+'"><img src="'+p.species[id].img+'" alt=""><span>'+esc(M.SPECIES[id].name)+'</span></button>').join('')+'</div>':'<p class="app-note">Noch keine Weedmons fotografiert.</p>')+
 (p.recent.length?'<h3 class="app-h">Letzte Fotos</h3><div class="album recent">'+p.recent.map((r,i)=>'<button data-photo="r:'+i+'"><img src="'+r.img+'" alt=""><span>'+fmtTime(r.t)+'</span></button>').join('')+'</div>':'')+'<p class="app-note">Fotos werden nur auf diesem Gerät gespeichert.</p>';
}
/* ---------- Erfolge ---------- */
function achApp(){
 const list=M.achievements(S()),done=list.filter(a=>a.done).length;
 return bar('Erfolge','<span class="app-sub">'+done+'/'+list.length+'</span>')+'<div class="dex-progress"><span style="width:'+Math.round(done/list.length*100)+'%"></span></div><div class="ach-list">'+list.map(a=>'<div class="ach'+(a.done?' done':'')+'"><span class="ach-icon">'+a.icon+'</span><div><strong>'+esc(a.name)+'</strong><small>'+esc(a.desc)+'</small><div class="ach-bar"><i style="width:'+Math.round(a.value/a.goal*100)+'%"></i></div></div><em>'+(a.done?'✓':a.value+'/'+a.goal)+'</em></div>').join('')+'</div>';
}
/* ---------- Tausch ---------- */
let tradeMode='',tradeView=null,tradeMsg='',tradeBusy=false;
function monRow(m,action){const p=M.prestigeInfo(m),lock=p.rank||p.progress||M.hasCustomMoves(m);return '<button class="trade-mon" data-p="'+action+'" data-id="'+m.id+'" '+(lock?'disabled title="Prestige und individuelle Attacken sind noch nicht übertragbar"':'')+'><img '+MWMonsterArt.attrs(m.species)+' alt=""'+(m.shiny?' class="shiny"':'')+'><span><strong>'+(m.shiny?'✦ ':'')+esc(M.monName(m))+'</strong><small>Lv. '+m.level+(lock?' · Fortschritt geschützt':'')+'</small></span></button>';}
function tradeApp(){
 const s=S(),all=[...s.team,...s.reserve],note=tradeMsg?'<p class="app-note'+(/Fehler|nicht|keine|Ungültig|Unbekannt/i.test(tradeMsg)?' warn':'')+'">'+tradeMsg+'</p>':'';
 if(tradeMode==='offer')return bar('Weedmon anbieten')+note+'<p class="app-note">Welches Weedmon willst du anbieten? Es verlässt dein Team, bis der Tausch fertig ist oder du ihn abbrichst. Weedmons mit Prestige-Fortschritt oder individuell erlernten Attacken bleiben zum Schutz vor Verlust beim Besitzer.</p><div class="trade-list">'+all.map(m=>monRow(m,'offerpick')).join('')+'</div>';
 if(tradeMode==='accept'&&tradeView){const o=tradeView.offer;return bar('Tausch annehmen')+note+'<div class="trade-offer"><img '+MWMonsterArt.attrs(o.species)+' alt=""'+(o.shiny?' class="shiny"':'')+'><div><strong>'+(o.shiny?'✦ ':'')+esc(M.SPECIES[o.species]?.name||o.species)+' · Lv. '+o.level+'</strong><small>Angebot von '+esc(tradeView.from)+'</small></div></div><p class="app-note">Was gibst du dafür? Weedmons mit Prestige-Fortschritt oder individuellen Attacken sind vorerst vom Tausch ausgeschlossen.</p><div class="trade-list">'+all.map(m=>monRow(m,'acceptpick')).join('')+'</div>';}
 return bar('Tausch')+note+
 '<div class="trade-actions"><button data-p="tradeoffer">Weedmon anbieten</button></div>'+
 '<h3 class="app-h">Code von Freunden eingeben</h3><div class="code-row"><input id="tradeCode" maxlength="9" placeholder="z. B. K7QF-2MXA" autocapitalize="characters" autocomplete="off" spellcheck="false"><button data-p="tradelook">Ansehen</button></div>'+
 '<h3 class="app-h">Deine Angebote</h3>'+(s.trades.length?'<div class="place-list">'+s.trades.map(t=>'<div class="place trade-pending"><img '+MWMonsterArt.attrs(t.mon.species)+' alt=""><div><strong>'+esc(M.SPECIES[t.mon.species].name)+' · Lv. '+t.mon.level+'</strong><small>Code: <b class="code">'+fmtCode(t.code)+'</b></small></div><div class="trade-btns"><button data-p="tradecopy" data-code="'+t.code+'">Kopieren</button><button data-p="tradecancel" data-code="'+t.code+'">Zurück</button></div></div>').join('')+'</div><button class="wide-app" data-p="tradecheck">Status prüfen</button>':'<p class="app-note">Keine offenen Angebote. Biete ein Weedmon an und schick den Code an einen Freund. Er gibt dir dafür eines seiner Weedmons.</p>')+
 '<p class="app-note">Tauschen braucht eine Internetverbindung. Angebote laufen nach 7 Tagen ab.</p>';
}
async function tradeRun(fn){if(tradeBusy)return;tradeBusy=true;tradeMsg='Bitte warten …';render();try{await fn();}catch(e){const m=String(e.message||e);tradeMsg=/fetch|Network|Load failed/i.test(m)?'Keine Verbindung zum Server.':esc(m);}tradeBusy=false;if(!overlay.hidden&&app==='trade')render();}
async function checkTrades(silent){
 const s=S();if(!s.trades.length)return;
 for(const t of [...s.trades]){
  const r=await MWOnline.Trade.collect(t.code);
  if(r?.status==='done'&&r.mon){const m=MonsterUI.receive(r.mon);s.trades=s.trades.filter(x=>x.code!==t.code);s.stats.trades++;M.message(s,'tr'+t.code,'Tauschbörse','Tausch abgeschlossen!',r.from+' hat dein '+M.SPECIES[t.mon.species].name+' genommen. Du hast dafür '+M.monName(m)+' (Lv. '+m.level+') bekommen!');tradeMsg='Tausch fertig: Du hast '+esc(M.monName(m))+' bekommen!';}
  else if(r?.status==='expired'||r?.status==='cancelled'){const m=MonsterUI.receive(t.mon);s.trades=s.trades.filter(x=>x.code!==t.code);tradeMsg=esc(M.monName(m))+' ist zurück, das Angebot ist abgelaufen.';}
 }
 MonsterUI.save();if(!silent&&!tradeMsg.startsWith('Tausch fertig'))tradeMsg=tradeMsg==='Bitte warten …'?'Noch hat niemand getauscht.':tradeMsg;
}
/* ---------- Cloud ---------- */
let cloudMsg='';
function cloudApp(){
 const s=S(),C=MWOnline.Cloud;
 return bar('Cloud')+(C.conflict?'<p class="app-note warn">☁️ Auf einem anderen Gerät wurde mit deinem Code weitergespielt. Dieses Gerät sichert erst wieder, wenn du entschieden hast.</p><button class="wide-app" data-p="cloudconflict">Jetzt entscheiden</button>':'')+(cloudMsg?'<p class="app-note'+(/nicht|Fehler|keine/i.test(cloudMsg)?' warn':'')+'">'+cloudMsg+'</p>':'')+
 (s.cloudCode?'<div class="cloud-card"><small>Dein Cloud-Code</small><strong class="code big">'+s.cloudCode+'</strong><button data-p="cloudcopy">Code kopieren</button></div><p class="app-note">Dein Spielstand wird automatisch alle paar Minuten gesichert.'+(s.cloudSavedAt?' Zuletzt: '+fmtTime(s.cloudSavedAt)+'.':'')+' Mit diesem Code kannst du auf einem anderen Gerät weiterspielen: Beim Start auf „Ich habe schon einen Spielstand“ tippen.</p><button class="wide-app" data-p="cloudsave">Jetzt sichern</button><p class="app-note warn">Gib den Code niemandem! Wer ihn hat, kann deinen Spielstand laden.</p>':'<p class="app-note">Sichere deinen Spielstand online. Du bekommst einen Code, mit dem du auf jedem Gerät weiterspielen kannst.</p><button class="wide-app" data-p="cloudon">Cloud-Speicher einschalten</button>')+
 '<h3 class="app-h">Anderen Spielstand laden</h3><div class="code-row"><input id="cloudLoadCode" maxlength="19" placeholder="XXXX-XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off" spellcheck="false"><button data-p="cloudload">Laden</button></div><p class="app-note">Achtung: Der Spielstand auf diesem Gerät wird dabei ersetzt.</p>';
}
const fmtCode=c=>c.length===8?c.slice(0,4)+'-'+c.slice(4):c;
async function copy(text){try{await navigator.clipboard.writeText(text);return true;}catch{return false;}}
/* ---------- Wardrobe ---------- */
function skinsApp(){
 const s=S(),active=M.heroSkin(s),badges=M.skinBadgeCount(s);
 return bar('Outfits','<span class="app-sub">'+s.ownedSkins.length+'/'+Object.keys(M.HERO_SKINS).length+'</span>')+'<p class="app-note">🏅 Deine Orden: '+badges+' · Neue Rüstungen werden mit deinem Fortschritt freigeschaltet.</p><div class="skin-list">'+Object.entries(M.HERO_SKINS).map(([id,skin])=>{
  const own=s.ownedSkins.includes(id),locked=!own&&!M.skinUnlocked(s,id),need=skin.badges||0;
  return '<article class="skin-card'+(active===id?' active':'')+'"><img class="skin-preview" src="'+M.skinAsset(id,s.hero?.gender,true)+'" alt="'+esc(skin.name)+'"><div><strong>'+esc(skin.name)+'</strong><small>'+esc(skin.desc)+'</small><small>'+(!own?'Im Laden · '+skin.price+' Taler'+(need?' · '+(locked?'🔒 '+badges+'/'+need+' Orden':'✓ '+need+' Orden'):''):active===id?'✓ Angelegt':'Freigeschaltet')+'</small></div><button data-p="equipskin" data-id="'+id+'" '+(!own||active===id?'disabled':'')+'>'+(!own?(locked?'🔒':'Im Laden'):active===id?'Aktiv':'Anziehen')+'</button></article>';
 }).join('')+'</div><p class="app-note">Kaufe neue Outfits beim Händler. Gekaufte Outfits bleiben dir dauerhaft erhalten; der Wechsel ist kostenlos.</p>';
}
/* ---------- Rendering and input ---------- */
function frontiersApp(){
 const F=MWFrontiers,s=S(),f=F.state(s),rank=F.fame(s),sig=Game.frontierSignals(),h=Game.hero(),v=Game.localVillage(),info=F.villageInfo(s,v);
 const distance=p=>Math.round(Math.hypot(p.x-h.x,p.y-h.y));
 const dest=p=>'<button class="wide-app" data-p="setwp" data-x="'+p.x+'" data-y="'+p.y+'" data-label="Dimensionstor">🧭 Tor als Ziel setzen</button>';
 let html=bar('Expedition')+'<section class="frontier-hero"><span>Ruf · '+rank.score+'</span><strong>'+esc(rank.label)+'</strong><div class="frontier-meter">'+[1,2,3].map(n=>'<i class="'+(n<=rank.rank?'lit':'')+'"></i>').join('')+'</div><small>'+f.rifts+' Dimensionen · '+f.huntersWon+' Jäger besiegt · '+F.villageCount(s)+' Städte aufgebaut</small></section>';
 html+='<h3 class="app-h">🌀 Dimensionstore</h3>';
 if(sig.realm){const p=sig.realm;html+='<section class="frontier-card"><strong>'+esc(F.REALMS[p.kind].name)+'</strong><p>'+esc(F.REALMS[p.kind].law)+'</p><small>Wächter '+p.cleared.length+'/2 · '+(p.claimed?'Kern gesichert':'Kern wartet')+'</small></section>';}
 else if(sig.portal){const p=sig.portal;html+='<section class="frontier-card rift-active"><strong>'+esc(F.REALMS[p.kind].name)+'</strong><p>'+distance(p)+' m entfernt · noch '+Math.max(1,Math.ceil((p.expires-Date.now())/60000))+' Min.</p><small>'+esc(F.REALMS[p.kind].law)+'</small></section>'+dest(p);}
 else html+='<p class="app-note">In der Wildnis können sich ab Team-Level 5 zufällig Dimensionstore öffnen. Das Radar meldet sie. Besiege oder fange beide Wächter, um den Dimensionskern zu erhalten.</p>';
 html+='<h3 class="app-h">⚔️ Jägergilde</h3><section class="frontier-card"><strong>'+(!rank.rank?'Noch nicht gesucht':rank.rank===1?'Bronze-Jäger':rank.rank===2?'Silber-Jäger':'Gold-Jäger')+'</strong><p>'+ (sig.hunter?'⚠️ '+esc(sig.hunter.leader)+' verfolgt dich – '+distance(sig.hunter)+' m entfernt!':!rank.rank?'Erreiche mindestens 20 Ruf und Team-Level 12.':'Jäger passen ihre Teams an deine Stärke an. Dörfer und Städte sind sichere Zufluchtsorte.')+'</p><small>'+f.huntersWon+' Siege · '+f.huntersLost+' Niederlagen · '+f.huntersEscaped+' entkommen'+(f.hunterNext>Date.now()?' · Pause '+Math.ceil((f.hunterNext-Date.now())/60000)+' Min.':'')+'</small></section>';
 html+='<h3 class="app-h">🏘️ Siedlungen aufbauen</h3>';
 if(!info)html+='<p class="app-note">Besuche ein kleines Dorf und öffne diese App vor Ort. Mit Talern und gesammelten Rohstoffen finanzierst du das Wachstum.</p>';
 else {
  html+='<section class="frontier-card"><strong>'+esc(v.name)+'</strong><div class="frontier-meter">'+[0,1,2].map(n=>'<i class="'+(n<=info.level?'lit':'')+'"></i>').join('')+'</div><small>'+esc(info.current.name)+'</small>';
  if(info.next){html+='<p>'+esc(info.next.desc)+'</p><div class="frontier-cost"><span>🪙 '+s.gold+'/'+info.next.gold+'</span>'+Object.entries(info.next.materials).map(([k,n])=>'<span>'+esc(MWAdventure.MATERIALS[k])+' '+(s.adventure.materials[k]||0)+'/'+n+'</span>').join('')+'</div><button class="wide-app" data-p="villagegrow" data-key="'+esc(v.key)+'" '+(info.can?'':'disabled')+'>Ausbauen: '+esc(info.next.name)+'</button>';}
  else html+='<p>✓ Voll ausgebaut. Arena und Weedmon-Ankauf sind geöffnet.</p>';
  html+='</section>';
 }
 const grown=Object.entries(f.villages).slice(-8).reverse();
 if(grown.length)html+='<h3 class="app-h">Deine Siedlungen</h3><div class="place-list">'+grown.map(([key,n])=>{const [ci,cj]=key.slice(1).split(',').map(Number),town=MW.settlement(ci,cj);if(!town)return '';return '<div class="place"><div><strong>'+esc(town.name)+'</strong><small>'+esc(F.VILLAGE_STAGES[n].name)+'</small></div><button data-p="setwp" data-x="'+town.x+'" data-y="'+town.y+'" data-label="'+esc(town.label)+'">Ziel</button></div>';}).join('')+'</div>';
 return html;
}
let fusionPick=null;
function legendsApp(){
 const L=MWLegends,s=S(),f=L.state(s),here=Game.expeditionHere(),h=Game.hero(),t=Date.now();
 const button=(act,id,label,disabled=false)=>'<button class="wide-app" data-p="'+act+'" data-id="'+esc(id)+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
 const card=(title,body)=>'<section class="frontier-card"><strong>'+title+'</strong>'+body+'</section>';
 const point=(p,label)=>'<button class="wide-app" data-p="setwp" data-x="'+p.x+'" data-y="'+p.y+'" data-label="'+esc(label)+'">🧭 Als Ziel setzen</button>';
 let html=bar('Horizont')+'<section class="frontier-hero"><strong>Jenseits des Horizonts</strong><small>'+f.completed+' Entdeckungen · '+f.legendCount+' Legenden · '+f.defenses+' Titelverteidigungen</small></section>';
 const desc={cave:'Begehbare Höhle mit täglich wechselndem Labyrinth und Wächter.',island:'Schwebende Insel, deren Ankerpunkt sich jeden Spieltag verändert.',kingdom:'Verborgenes Reich mit Königin, Händler und Heilung.',legend:'Ein seltenes legendäres Weedmon wartet auf seinen Entdecker.'};
 const need={cave:'Gewinne zuerst einen Kampf.',island:'Kaufe zuerst die Himmelswind.',kingdom:'Sammle zwei Hinweise von verschiedenen Dorfbewohnern ('+f.clues+'/2).',legend:'Gewinne drei Kämpfe und sprich mit Dorfbewohnern.'};
 for(const k of L.KINDS){
  const p=L.active(s,k,t),complete=p&&f.cleared[k]===(k==='cave'?L.tick(t):p.epoch);let body='<p>'+desc[k]+'</p>';
  if(!L.unlocked(s,k))body+='<small>🔒 '+need[k]+'</small>';
  else if(p){body+='<small>'+Math.round(Math.hypot(p.x-h.x,p.y-h.y))+' m · '+(complete?'✓ Entdeckt':k==='legend'?esc(M.SPECIES[p.species].name)+' · Lv. '+p.level:'Wächter Lv. '+p.level)+'</small>';if(!complete||k!=='legend')body+=point(p,L.LABEL[k]);}
  else if(k==='legend'&&!f.sites.legend)body+='<small>Sprich mit Dorfbewohnern, nachdem du beide Auralis-Hinweise hast.</small>';
  else body+=button('expfind',k,'Signal suchen',!!here||h.cave);
  html+=card(({island:'☁️',cave:'💎',kingdom:'🏰',legend:'✦'})[k]+' '+L.LABEL[k],body);
 }
 const n=f.ship+1,shipName=['Nicht im Besitz','Himmelswind','Himmelswind · Sanitätskabine','Himmelswind · Navigationsdeck'];
 let ship='<p>'+shipName[f.ship]+'</p>';
 if(n<=3)ship+='<small>'+['','Kauf ab 4 Orden','Bett und Heilung','Reisen zu bekannten Heilern'][n]+' · '+L.SHIP_COST[n]+' Taler</small>'+button('shipupgrade','',n===1?'Luftschiff kaufen':'Ausbauen',s.badges.length<4||s.gold<L.SHIP_COST[n]||(n>1&&here!=='ship'));
 if(f.ship&&here!=='ship')ship+=button('shipboard','','An Bord gehen',!!here||h.cave);
 if(here==='ship'&&L.active(s,'island'))ship+=button('shipisland','','Zur Wandelinsel fliegen');
 if(here==='ship'&&f.ship>=3)ship+='<h3 class="app-h">Reiseziele</h3>'+s.healers.map(x=>button('shiptravel',x.key,esc(x.label))).join('');
 html+=card('🛩 Eigenes Luftschiff',ship);
 let rivals=f.nemeses.length?'<p>Erneut herausfordern, sobald sie ihr Training beendet haben.</p>':'<p>Besiegte Straßentrainer merken sich die Niederlage und trainieren weiter.</p>';
 for(const r of [...f.nemeses].reverse().slice(0,8)){rivals+='<div class="place"><div><strong>'+esc(r.leader)+'</strong><small>Rivalenrang '+r.rank+' · '+(r.next<=t?'Bereit':Math.ceil((r.next-t)/60000)+' Min. Training')+'</small></div>'+point(r,'Rivale '+r.leader)+'</div>';}
 html+=card('⚔️ Nemesis-System',rivals);
 const ready=L.championTrainer(s,M,t);
 const pairA=L.fusionCandidates(s,'hainfenn'),pairB=L.fusionCandidates(s,'glutdrak');
 const options=(xs)=>xs.map(m=>'<option value="'+m.id+'">'+esc(M.monName(m))+' · Lv. '+m.level+' (#'+m.id+')</option>').join('');
 let fusion='<div class="trade-mon"><img '+MWMonsterArt.attrs('gluthain',true)+' alt="Gluthain"><div><strong>Gluthain</strong><small>Feuer · Natur-Attacke · HD</small></div></div><p>Hainfenn + Glutdrak, beide mindestens Lv. 15. 2 Orden · 500 Taler. Keine Holos, Favoriten, Gartenbewohner oder individuell trainierten Weedmons.</p>';
 if(fusionPick){const a=pairA.find(m=>m.id===fusionPick.a),b=pairB.find(m=>m.id===fusionPick.b);if(a&&b){fusion+='<p class="app-note warn">Diese Fusion ist dauerhaft. '+esc(M.monName(a))+' und '+esc(M.monName(b))+' werden durch ein Gluthain ersetzt. Möchtest du das wirklich?</p>'+button('fuseconfirm','','Dauerhaft fusionieren')+button('fusecancel','','Abbrechen');}else fusionPick=null;}
 if(!fusionPick){if(pairA.length&&pairB.length){fusion+='<label>Hainfenn <select id="fuseA">'+options(pairA)+'</select></label><label>Glutdrak <select id="fuseB">'+options(pairB)+'</select></label>'+button('fuseprepare','','Fusion vorbereiten',s.badges.length<2||s.gold<L.FUSION_COST);}else fusion+='<small>Dir fehlen passende Weedmons.</small>';}
 html+=card('🧬 Fusion',fusion);
 html+=card('🏆 Liga-Champion','<p>'+(f.champion?'Du bist Champion · '+f.defenses+' Titelverteidigungen':'Erringe den Titel nach 12 verschiedenen Orden.')+'</p><small>'+(ready?esc(ready.leader)+' · '+ready.team.length+' Weedmons':s.badges.length<12?s.badges.length+'/12 Orden':'Nächste Herausforderung in '+Math.ceil(Math.max(0,f.championNext-t)/60000)+' Min.')+'</small>'+button('championfight','',f.champion?'Titel verteidigen':'Liga herausfordern',!ready));
 return html;
}
function adventureApp(){
 const A=MWAdventure,S0=S(),s=S0.adventure,p=adventureSite;
 const cost=c=>Object.entries(c).map(([k,v])=>v+'× '+A.MATERIALS[k]).join(' · ');
 const btn=(id,label,disabled=false)=>'<button data-p="adv" data-id="'+id+'" '+(disabled?'disabled':'')+' style="display:block;width:100%;margin:7px 0;padding:12px;border-radius:10px">'+label+'</button>';
 const note=adventureMsg?'<p class="app-note" role="status">'+esc(adventureMsg)+'</p>':'';
 let html=bar(p?A.LABEL[p.kind]:'Handwerk')+note;
 if(!p){
  html+='<h3 class="app-h">Rohstoffe</h3><div class="item-grid">'+Object.entries(A.MATERIALS).map(([k,v])=>'<div class="item-tile"><strong>'+v+'</strong><em>×'+s.materials[k]+'</em></div>').join('')+'</div><h3 class="app-h">Herstellen</h3>';
  for(const [id,v] of Object.entries(A.RECIPES))html+=btn('craft:'+id,v.label+' · '+cost(v.cost),!A.canPay(s,v.cost)||(id==='stone'?S0.stones:id==='bait'?s.bait:(S0.items[id]||0))>=(id==='bait'?99:420));
  html+='<h3 class="app-h">Köder ('+s.bait+')</h3>'+btn('bait','Köder einsetzen',!s.bait||!Game.canBait()||!MonsterUI.hasTeam())+'<p class="app-note">Lockt draußen ein wildes Weedmon an. Sammelstellen wachsen alle drei Minuten nach.</p><h3 class="app-h">Mondphase</h3><p class="app-note">'+(A.fullMoon(Date.now())?'🌕 Vollmond – Geisterdörfer sind sichtbar.':A.moon(Date.now())?'🌕 Heute Nacht ist Vollmond.':'🌘 Kein Vollmond. Jede fünfte Spielnacht erscheint das Geisterdorf.')+'</p>';
  if(Game.canBait()){
   const h=Game.hero(),near=A.sitesIn(h.x-48,h.y-48,h.x+48,h.y+48,s).filter(q=>q.kind!=='material'&&!s.done[q.id]).sort((a,b)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(b.x-h.x,b.y-h.y)).slice(0,6);
   if(near.length)html+='<h3 class="app-h">Entdeckungen in der Nähe</h3>'+near.map(q=>'<div class="place"><span>'+A.LABEL[q.kind]+' · '+Math.round(Math.hypot(q.x-h.x,q.y-h.y))+' m</span><button data-p="setwp" data-x="'+q.x+'" data-y="'+q.y+'" data-label="'+A.LABEL[q.kind]+'">🎯</button></div>').join('');
  }
  return html;
 }
 if(A.COSTS[p.kind]){
  if(s.done[p.id])return html+'<p class="app-note">✓ Bereits repariert.</p>';
  return html+'<p class="app-note">'+(p.kind==='bridge'?'Repariere den Übergang und überquere den Fluss zu Fuß.':'Entzünde das Leuchtfeuer erneut. Belohnung: 75 Taler.')+'</p><p>'+cost(A.COSTS[p.kind])+'</p>'+btn('repair','Reparieren',!A.canPay(s,A.COSTS[p.kind]));
 }
 if(p.kind==='lab'){
  const step=s.lab[p.id]||0,correct=MW.hash(p.x,p.y,997)<.5?'blue':'red';
  if(s.done[p.id])return html+'<p class="app-note">✓ Labor gesichert. Die Kammer ist leer.</p>';
  const layout=A.labLayout(p),here=layout[labPos]||layout[0];
  const icon={entry:'🚪',key:step>0?'✓':'🔑',trap:step>1?'✓':'⚡',boss:'👁',floor:'·'};
  html+='<p class="app-note">Verlassener Forschungsbunker · Sicherheitsstufe '+(step+1)+'/3</p><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:8px;background:#172d32;border-radius:12px">';
  for(let y=0;y<5;y++)for(let x=0;x<5;x++){const i=layout.findIndex(q=>q.x===x&&q.y===y),q=layout[i];if(!q){html+='<span style="aspect-ratio:1;background:#33414b;border-radius:4px"></span>';continue;}const can=Math.abs(q.x-here.x)+Math.abs(q.y-here.y)===1&&!(q.kind==='boss'&&step<2)&&!(here.kind==='trap'&&step<2&&i>labPos)&&!(here.kind==='key'&&step===0&&i>labPos);html+='<button data-p="adv" data-id="walk:'+i+'" '+(can?'':'disabled')+' style="aspect-ratio:1;min-width:0;padding:0;border-radius:5px;background:'+(i===labPos?'#7dbb8b':'#50656b')+';color:white;opacity:1">'+(i===labPos?'🧍':icon[q.kind])+'</button>';}
  html+='</div><p class="app-note">Tippe auf benachbarte Felder. Finde den Schlüssel, deaktiviere die Falle und erreiche die Experiment-Kammer.</p>';
  if(here.kind==='key'&&step===0)return html+btn('key','Kiste nach dem Schlüssel durchsuchen');
  if(here.kind==='trap'&&step===1)return html+'<p>Am Terminal blinkt eine '+(correct==='blue'?'blaue':'rote')+' Warnleuchte. Gleiche die Farbe ab, um die Falle abzuschalten.</p>'+btn('blue','Blauen Schalter drücken')+btn('red','Roten Schalter drücken');
  if(here.kind==='boss'&&step===2)return html+'<p>Das Experiment ist aus seiner Kapsel entkommen. Besiege es für 100 zusätzliche Taler und zwei Supersteine.</p>'+btn('boss','Boss herausfordern',!MonsterUI.hasTeam());
  return html;

 }
 if(p.kind==='duel'){
  if(s.done[p.id])return html+'<p>Der Revierkampf ist vorbei.</p>';
  const a=A.encounter(p,'first'),b=A.encounter(p,'second'),winner=a.level>b.level?a:b.level>a.level?b:MW.hash(p.x,p.y,998)<.5?a:b;
  html+='<div class="place-list">'+[a,b].map(m=>'<div class="place"><img '+MWMonsterArt.attrs(m.species)+' alt=""><strong>'+esc(M.monName(m))+' · Lv. '+m.level+'</strong></div>').join('')+'</div>';
  if(s.help[p.id])html+='<p class="app-note">'+esc(M.SPECIES[winner.species].name)+' hat sich durchgesetzt.</p>'+btn('winner','Sieger herausfordern',!MonsterUI.hasTeam());
  else html+=btn('observe','Zuschauen')+btn('support1',esc(M.SPECIES[a.species].name)+' unterstützen',!MonsterUI.hasTeam())+btn('support2',esc(M.SPECIES[b.species].name)+' unterstützen',!MonsterUI.hasTeam());
  return html;
 }
 if(p.kind==='ghost'){
  if(!A.fullMoon(Date.now()))return html+'<p class="app-note">Der Mond ist untergegangen. Das Dorf verschwindet.</p>';
  return html+'<p>🌫️ Geisterwächterin Niva: „Nur im Licht des vollen Mondes kehren wir zurück. Hüte dich vor dem Nebel!“</p>'+(s.done[p.id]?'<p>Du hast den Nebel besänftigt.</p>':btn('ghost','Nebel-Weedmon begegnen',!MonsterUI.hasTeam()));
 }
 return html;
}
function adventureAction(id){
 const A=MWAdventure,S0=S(),s=S0.adventure,p=adventureSite;
 const say=t=>{adventureMsg=t;render();};
 const save=()=>MonsterUI.save();
 const fight=(mon,role,area)=>{if(!MonsterUI.hasTeam())return;close();MonsterUI.startEncounter({...mon,adventureRole:role},area);};
 if(id.startsWith('craft:')){if(A.craft(S0,id.slice(6))){save();say('Hergestellt!');}else say('Nicht genügend Rohstoffe oder kein Platz.');return;}
 if(id==='bait'&&!p){if(!s.bait||!Game.canBait()||!MonsterUI.hasTeam())return;const h=Game.hero(),w=M.areaWild(MW,h.x,h.y,Math.random(),false);s.bait--;save();fight({...w,x:h.x,y:h.y,key:'bait:'+Date.now()},'bait',Game.region());return;}
 if(!p)return;
 if(id==='repair'){if(A.repair(S0,p)){Game.refreshTerrain();save();say('Repariert!');}else say('Nicht genügend Materialien.');return;}
 if(p.kind==='lab'&&!s.done[p.id]){
  const step=s.lab[p.id]||0,layout=A.labLayout(p),here=layout[labPos]||layout[0];
  if(id.startsWith('walk:')){const i=Number(id.slice(5)),q=layout[i];if(q&&Math.abs(q.x-here.x)+Math.abs(q.y-here.y)===1&&!(q.kind==='boss'&&step<2)&&!(here.kind==='trap'&&step<2&&i>labPos)&&!(here.kind==='key'&&step===0&&i>labPos)){labPos=i;say('');}return;}
  if(id==='key'&&step===0&&here.kind==='key'){s.lab[p.id]=1;save();say('Laborschlüssel gefunden!');return;}
  if((id==='blue'||id==='red')&&step===1&&here.kind==='trap'){const correct=MW.hash(p.x,p.y,997)<.5?'blue':'red';if(id===correct){s.lab[p.id]=2;save();say('Sicherheitsfalle deaktiviert!');}else{const m=M.active(S0);if(m)m.hp=Math.max(1,m.hp-5);save();say('Falle ausgelöst! Dein aktives Weedmon verliert bis zu 5 KP.');}return;}
  if(id==='boss'&&step===2&&here.kind==='boss'){fight({...A.encounter(p,'boss'),boss:true},'boss','Höhle');return;}
 }
 if(p.kind==='duel'&&!s.done[p.id]){
  const a=A.encounter(p,'first'),b=A.encounter(p,'second'),winner=a.level>b.level?a:b.level>a.level?b:MW.hash(p.x,p.y,998)<.5?a:b;
  if(id==='observe'){s.help[p.id]=1;save();say('Du beobachtest den Kampf aus sicherer Entfernung.');return;}
  if(id==='winner'&&s.help[p.id]){fight(winner,'duel',Game.region());return;}
  if((id==='support1'||id==='support2')&&!s.help[p.id]){fight(id==='support1'?b:a,'duel',Game.region());return;}
 }
 if(id==='ghost'&&p.kind==='ghost'&&!s.done[p.id]&&A.fullMoon(Date.now())){fight(A.encounter(p,'ghost'),'ghost',Game.region());return;}
}
let listScroll=0,restoreScroll=null;
let dailyMsg='';
function dailyApp(){
 const s=S(),st=M.dailyStatus(s),cur=st.claimed?st.index:st.index;
 const cells=M.DAILY.map((r,i)=>{const done=st.claimed?i<=st.index:i<st.index,now=!st.claimed&&i===st.index;const ink=r.big?' style="color:#3a2608 !important;opacity:1 !important"':'';return '<div class="dl-day'+(done?' done':'')+(now?' now':'')+(r.big?' big':'')+'"><small'+ink+'>Tag '+(i+1)+'</small><span>'+(done?'✅':r.big?'🎁':r.gold?'🪙':r.stones?'⚪':'🎀')+'</span><em'+ink+'>'+esc(r.text)+'</em></div>';}).join('');
 return bar('Tagesbonus','<span class="app-sub">Serie: '+(st.claimed?st.streak:st.streak)+' Tage</span>')
  +'<p class="app-note">Hol dir jeden Tag deinen Bonus ab. Am 7. Tag wartet die große Belohnung! '+(st.broken?'<strong>Du hast einen Tag verpasst – die Serie beginnt neu.</strong>':'')+'</p><div class="dl-grid">'+cells+'</div>'
  +(st.claimed?'<p class="app-note dl-ok">✅ Heute schon abgeholt. Komm morgen wieder!</p>':'<button class="mq-done dl-claim" data-p="dailyclaim">🎁 Tag '+(st.index+1)+' abholen</button>')
  +(dailyMsg?'<p class="app-note dl-ok">'+dailyMsg+'</p>':'')+'<p class="app-note">Längste Serie: '+(s.daily.best||0)+' Tage · Insgesamt abgeholt: '+s.stats.dailies+'×</p>';
}
function statsApp(){
 const s=S(),all=[...s.team,...s.reserve],h=Math.floor(s.stats.playtime/3600),m=Math.floor(s.stats.playtime%3600/60);
 const byType={};for(const [id,n] of Object.entries(s.caughtBy||{})){const t=M.SPECIES[id]?.type;if(t)byType[t]=(byType[t]||0)+n;}
 const max=Math.max(1,...Object.values(byType)),types=Object.entries(byType).sort((a,b)=>b[1]-a[1]);
 const fav=[...all].sort((a,b)=>(b.friend|0)-(a.friend|0)||b.level-a.level)[0],top=[...all].sort((a,b)=>b.level-a.level)[0];
 const tile=(icon,label,val)=>'<div class="st-tile"><span>'+icon+'</span><strong>'+val+'</strong><small>'+label+'</small></div>';
 const monCard=(mon,label,extra)=>mon?'<div class="st-mon"><img '+MWMonsterArt.attrs(mon.species)+' alt=""'+(mon.shiny?' class="shiny"':'')+'><div><small>'+label+'</small><strong>'+(mon.shiny?'✦ ':'')+esc(mon.nick||M.monName(mon))+'</strong><small>'+extra+'</small></div></div>':'';
 return bar('Statistik')
  +'<div class="st-grid">'+tile('⏱️','Spielzeit',(h?h+' Std ':'')+m+' Min')+tile('👣','Gelaufen',(s.stats.steps>=1000?(s.stats.steps/1000).toFixed(1).replace('.',',')+' km':s.stats.steps+' m'))+tile('⚔️','Siege',s.wins)+tile('🎯','Gefangen',s.stats.catches)
  +tile('📖','Arten',s.caught.length+'/'+M.ORDER.length)+tile('✦','Holo-Arten',s.shinies.length)+tile('🏅','Orden',s.badges.length)+tile('🧢','Trainer besiegt',s.stats.trainers)
  +tile('🎣','Geangelt',s.stats.fished)+tile('✨','Entwickelt',s.stats.evolutions)+tile('🥚','Geschlüpft',s.stats.eggs)+tile('📋','Aufträge',s.stats.mquests+s.stats.sidequests)
  +tile('🧺','Ernten',s.stats.harvests)+tile('💰','Kopfgelder',s.stats.bounties)+tile('🔁','Getauscht',s.stats.trades)+tile('📅','Beste Serie',(s.daily.best||0)+' Tage')+'</div>'
  +'<h3 class="app-h">Lieblinge</h3>'+monCard(fav,'💚 Lieblings-Weedmon','Freundschaft '+'♥'.repeat(M.friendTier?M.friendTier(fav):0)+' · Lv '+(fav?.level||0))+monCard(top,'💪 Stärkstes Weedmon','Level '+(top?.level||0))
  +'<h3 class="app-h">Fänge nach Typ</h3>'+(types.length?'<div class="st-bars">'+types.map(([t,n])=>'<div class="st-bar"><span>'+esc(t)+'</span><i style="width:'+Math.max(4,Math.round(n/max*100))+'%;background:'+(TYPE_COLORS[t]||'#888')+'"></i><b>'+n+'</b></div>').join('')+'</div>':'<p class="app-note">Noch keine Fänge.</p>');
}
const RADAR_KIND={rift:['🌀','Dimensionstor','#9df4ff'],hunter:['⚠','Kopfgeldjäger','#ed5964'],legend:['🌟','Legendär','#ffd36a'],shiny:['✨','Holo','#ffe680'],elite:['💎','Selten','#c8a9ff'],nest:['🪺','Nest','#d9a66a'],meteor:['☄️','Sternschnuppe','#9fc3ff'],rumor:['⭐','Gerücht','#ffd36a'],bounty:['💰','Kopfgeld','#ff8a5c'],secret:['🗝️','Versteckte Truhe','#8fe0c0']};
function radarApp(){
 const scan=window.Game?.radarScan?.();if(!scan)return bar('Radar')+'<p class="app-note">Radar nicht verfügbar.</p>';
 if(scan.cave)return bar('Radar')+'<p class="app-note">📡 Kein Signal – in Höhlen und Häusern funktioniert das Radar nicht.</p>';
 const R=45,dots=scan.list.map(sg=>{const k=RADAR_KIND[sg.kind],x=50+sg.dx/R*46,y=50+sg.dy/R*46;return '<i class="rd-dot '+sg.kind+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%;background:'+k[2]+'"></i>';}).join('');
 const bars=d=>{const n=d<8?5:d<15?4:d<25?3:d<35?2:1;return '<span class="rd-bars">'+[1,2,3,4,5].map(i=>'<i class="'+(i<=n?'on':'')+'" style="height:'+(3+i*3)+'px"></i>').join('')+'</span>';};
 const list=scan.list.map(sg=>{const k=RADAR_KIND[sg.kind],known=sg.species&&(sg.kind==='nest'||sg.kind==='rumor'||sg.kind==='bounty'||sg.d<10);return '<div class="place rd-item"><div><strong>'+k[0]+' '+esc(sg.label)+(known?' · '+esc(M.SPECIES[sg.species].name):'')+'</strong><small>'+(sg.dir||'ganz nah')+' · '+sg.d+' m</small></div>'+bars(sg.d)+'<button data-p="setwp" data-x="'+sg.x+'" data-y="'+sg.y+'" data-label="'+esc(k[1])+'">Ziel</button></div>';}).join('');
 return bar('Radar','<span class="app-sub">'+scan.list.length+' Signale</span>')+'<div class="radar"><div class="rd-sweep"></div><i class="rd-ring r1"></i><i class="rd-ring r2"></i><i class="rd-ring r3"></i><i class="rd-me"></i>'+dots+'<span class="rd-n">N</span></div><p class="app-note">Reichweite 45 m. Je mehr Balken, desto näher. Arten verraten sich erst aus der Nähe (unter 10 m).</p>'+(list?'<div class="place-list">'+list+'</div>':'<p class="app-note">Gerade keine besonderen Signale. Lauf ein Stück weiter!</p>');
}
const WICON={'':'☀️',Regen:'🌧️',Gewitter:'⛈️',Schnee:'❄️'},WNAME={'':'Klar',Regen:'Regen',Gewitter:'Gewitter',Schnee:'Schnee'};
function weatherApp(){
 const f=window.Game?.forecast?.();if(!f)return bar('Wetter');
 if(f.cave)return bar('Wetter')+'<p class="app-note">⛰️ In der Höhle gibt es kein Wetter.</p>';
 const night=h=>h>=20||h<5,cur=f.here[0];
 const mons=(w,h)=>{const l=[...(M.WEATHER_MONS[w]||[]),...(night(h)?M.NIGHT_MONS:[])];return [...new Set(l)].map(id=>M.SPECIES[id]?.name).filter(Boolean);};
 const now=mons(cur.w,cur.hour);
 return bar('Wetter')+'<div class="wx-now"><span class="wx-big">'+(night(cur.hour)&&!cur.w?'🌙':WICON[cur.w])+'</span><div><strong>'+WNAME[cur.w]+(night(cur.hour)?' · Nacht':'')+'</strong><small>'+String(cur.hour).padStart(2,'0')+':00 Uhr hier</small></div></div>'
  +(now.length?'<p class="app-note">Jetzt häufiger unterwegs: <strong>'+now.map(esc).join(', ')+'</strong></p>':'<p class="app-note">Gerade keine besonderen Wetter-Weedmons.</p>')
  +'<h3 class="app-h">Vorhersage hier</h3><div class="wx-row">'+f.here.map((x,i)=>'<div class="wx-slot'+(i?'':' on')+'"><small>'+(i?'in '+x.inMin+' Min':'jetzt')+'</small><span>'+(night(x.hour)&&!x.w?'🌙':WICON[x.w])+'</span><small>'+String(x.hour).padStart(2,'0')+':00</small></div>').join('')+'</div>'
  +'<h3 class="app-h">In der Umgebung (ca. 160 m)</h3>'+(f.near.length?'<div class="place-list">'+f.near.map(n=>'<div class="place"><div><strong>'+WICON[n.w]+' '+WNAME[n.w]+' im '+esc(n.dir)+'</strong><small>'+(n.inMin?'in etwa '+n.inMin+' Min':'gerade jetzt')+(M.WEATHER_MONS[n.w]?' · '+M.WEATHER_MONS[n.w].filter((v,i,a)=>a.indexOf(v)===i).map(id=>M.SPECIES[id]?.name).join(', '):'')+'</small></div></div>').join('')+'</div>':'<p class="app-note">Ringsum bleibt es ruhig.</p>')
  +'<p class="app-note">🌧️ Regen lockt Wasser- und Sumpf-Weedmons, ⛈️ Gewitter Elektro-Weedmons, 🌙 nachts kommen Nacht-Weedmons. Ein Zeitfenster dauert 4 Minuten (4 Spielstunden).</p>';
}
function render(){
 $('phoneTime').textContent=clock();
 screenEl.className='phone-screen app-'+app;
 if(screenEl.style)screenEl.style.background=app==='home'?wall().bg:'';
 screenEl.innerHTML=app==='legends'?legendsApp():app==='frontiers'?frontiersApp():app==='adventure'?adventureApp():app==='skins'?skinsApp():app==='items'?itemsApp():app==='cam'?camApp():app==='ach'?achApp():app==='trade'?tradeApp():app==='cloud'?cloudApp():app==='settings'?settingsApp():app==='badge'?badgeApp():app==='map'?mapApp():app==='dex'?dexApp():app==='msg'?msgApp():app==='rank'?rankApp():app==='daily'?dailyApp():app==='stats'?statsApp():app==='radar'?radarApp():app==='weather'?weatherApp():home();
 if(app==='map'){const cv=$('phoneMap');Game.renderMap(cv,zoom);cv.addEventListener('pointerdown',pickOnMap);}
 screenEl.scrollTop=restoreScroll??0;restoreScroll=null;updateBadge();
}
(function appDrag(){
 let timer=0,drag=null,start=null,mergeT=0;
 const enter=()=>{editMode=true;suppressClick=true;navigator.vibrate?.(30);const top=screenEl.scrollTop;render();screenEl.scrollTop=top;};
 const keyOf=n=>n.dataset.app||('folder:'+n.dataset.folder);
 screenEl.addEventListener('pointerdown',e=>{
  const ic=e.target.closest('.app-icon');if(!ic||app!=='home')return;start={x:e.clientX,y:e.clientY,key:keyOf(ic)};
  if(editMode){beginDrag(e,ic);return;}
  clearTimeout(timer);timer=setTimeout(()=>{enter();const sel=start.key.startsWith('folder:')?'[data-folder="'+start.key.slice(7)+'"]':'[data-app="'+start.key+'"]';const n=screenEl.querySelector('.folder-view '+sel)||screenEl.querySelector(sel);if(n)beginDrag(e,n);},480);
 });
 function beginDrag(e,ic){
  e.preventDefault();const r=ic.getBoundingClientRect(),ghost=ic.cloneNode(true);ghost.classList.add('app-ghost');
  ghost.style.left=r.left+'px';ghost.style.top=r.top+'px';ghost.style.width=r.width+'px';document.body.appendChild(ghost);
  ic.classList.add('app-hole');drag={ic,ghost,dx:e.clientX-r.left,dy:e.clientY-r.top,moved:false,merge:null,fromFolder:!!ic.closest('.folder-view'),out:false};
 }
 const setMerge=n=>{if(drag.merge===n)return;drag.merge?.classList.remove('merge-target');drag.merge=n;n?.classList.add('merge-target');};
 window.addEventListener('pointermove',e=>{
  if(start&&!drag&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)clearTimeout(timer);
  if(!drag)return;e.preventDefault();drag.moved=true;
  drag.ghost.style.left=(e.clientX-drag.dx)+'px';drag.ghost.style.top=(e.clientY-drag.dy)+'px';
  drag.ghost.style.display='none';const el=document.elementFromPoint(e.clientX,e.clientY);drag.ghost.style.display='';
  if(drag.fromFolder){const panel=screenEl.querySelector('.folder-panel');drag.out=!el||!panel||!panel.contains(el);panel?.classList.toggle('drop-out',drag.out);}
  const under=el?.closest('.app-icon');
  if(!under||under===drag.ic||under.parentElement!==drag.ic.parentElement){setMerge(null);clearTimeout(mergeT);drag.pending=null;return;}
  const sp=under.querySelector('span').getBoundingClientRect(),inner=e.clientX>sp.left+sp.width*.1&&e.clientX<sp.right-sp.width*.1&&e.clientY>sp.top+sp.height*.08&&e.clientY<sp.bottom-sp.height*.08;
  const canMerge=!drag.fromFolder&&!drag.ic.dataset.folder,mode=inner&&canMerge?'merge':'move',key=mode+keyOf(under);
  if(drag.pending===key)return;drag.pending=key;clearTimeout(mergeT);setMerge(null);
  // kurz verweilen: mitten auf einer App → Ordner, am Rand → Platz tauschen
  const d=drag;mergeT=setTimeout(()=>{if(drag!==d)return;if(mode==='merge'){setMerge(under);return;}
   const g=under.parentElement,kids=[...g.children];g.insertBefore(d.ic,kids.indexOf(under)>kids.indexOf(d.ic)?under.nextSibling:under);d.pending=null;},mode==='merge'?260:320);
 },{passive:false});
 const end=()=>{clearTimeout(timer);clearTimeout(mergeT);start=null;if(!drag)return;const d=drag;drag=null;d.ghost.remove();d.ic.classList.remove('app-hole');d.merge?.classList.remove('merge-target');
  if(!d.moved)return;suppressClick=true;
  let layout=loadLayout();const homeGrid=screenEl.querySelector('[data-grid="home"]'),folderGrid=screenEl.querySelector('[data-grid="folder"]');
  const fromDom=g=>[...g.children].map(keyOf);
  if(d.fromFolder){
   const f=layout.find(e=>typeof e==='object'&&e.f===openFolder);if(!f)return;const id=d.ic.dataset.app;
   if(d.out){f.apps=f.apps.filter(x=>x!==id);const idx=layout.indexOf(f);layout.splice(idx+1,0,id);if(f.apps.length<2){layout[layout.indexOf(f)]=f.apps[0];openFolder=null;}}
   else f.apps=fromDom(folderGrid);
   saveLayout(layout);render();return;
  }
  if(d.merge){
   const target=d.merge,src=d.ic.dataset.app;layout=layout.filter(e=>e!==src);
   if(target.dataset.folder){const f=layout.find(e=>typeof e==='object'&&e.f===target.dataset.folder);f.apps.push(src);}
   else{const t=target.dataset.app,idx=layout.indexOf(t);layout[idx]={f:'f'+Date.now().toString(36),name:'Ordner',apps:[t,src]};openFolder=layout[idx].f;}
   saveLayout(layout);render();return;
  }
  const order=fromDom(homeGrid),folders=new Map(layout.filter(e=>typeof e==='object').map(f=>[f.f,f]));
  saveLayout(order.map(k=>k.startsWith('folder:')?folders.get(k.slice(7)):k).filter(Boolean));
 };
 window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
 screenEl.addEventListener('contextmenu',e=>{if(e.target.closest('.app-icon'))e.preventDefault();});
})();
overlay.addEventListener('click',e=>{
 if(suppressClick){suppressClick=false;if(e.target.closest('.app-icon')){e.preventDefault();return;}}
 if(e.target===overlay){close();return;}
 if(app==='home'&&openFolder&&e.target.classList?.contains('folder-view')){openFolder=null;render();return;}
 if(editMode&&app==='home'&&!e.target.closest('.edit-bar')&&!e.target.closest('.folder-name')){if(!e.target.closest('.app-icon')&&!e.target.closest('.folder-panel')){editMode=false;render();}return;}
 {const fo=e.target.closest('[data-folder]');if(fo?.dataset?.folder&&app==='home'){openFolder=fo.dataset.folder;render();return;}}
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const p=b.dataset.p;
 if(p==='editdone'){editMode=false;render();return;}
 if(p==='resetapps'){saveLayout([]);openFolder=null;render();return;}
 if(p==='renamefolder'){const l=loadLayout(),f=l.find(x=>typeof x==='object'&&x.f===openFolder);if(f){const n=prompt('Name des Ordners',f.name);if(n&&n.trim()){f.name=n.trim().slice(0,18);saveLayout(l);}}render();return;}
 if(b.dataset.app==='home'){close();window.MWHome?.open();return;}
 if(b.dataset.app){adventureSite=null;adventureMsg='';app=b.dataset.app;detail=null;photoView=null;itemPick=null;itemMsg='';tradeMode='';tradeMsg='';cloudMsg='';render();if(app==='rank')loadRank();if(app==='trade'&&S().trades.length)tradeRun(()=>checkTrades(true));return;}
 if(b.dataset.photo){const [k,v]=b.dataset.photo.split(':'),p=loadPhotos();photoView=k==='s'?{...p.species[v],species:[v]}:p.recent[+v];render();return;}
 if(b.dataset.beast){listScroll=screenEl.scrollTop;detail=b.dataset.beast;render();return;}
 if(b.dataset.chat){listScroll=screenEl.scrollTop;detail='chat:'+b.dataset.chat;render();screenEl.scrollTop=screenEl.scrollHeight;return;}
 if(b.dataset.rank){rankTab=b.dataset.rank;render();loadRank();return;}
 if(app==='legends'){
  if(p==='fuseprepare'){fusionPick={a:Number($('fuseA').value),b:Number($('fuseB').value)};render();return;}
  if(p==='fusecancel'){fusionPick=null;render();return;}
  if(p==='fuseconfirm'){const mon=fusionPick&&MWLegends.fuse(S(),fusionPick.a,fusionPick.b,M);fusionPick=null;if(mon){MonsterUI.save();close();return;}render();return;}
  if(p==='expfind'){Game.expeditionSurvey(b.dataset.id);render();return;}
  if(p==='shipupgrade'){if(MWLegends.state(S()).ship===0||Game.expeditionHere()==='ship'){if(MWLegends.upgrade(S())){MonsterUI.save();if(Game.expeditionHere()==='ship'){close();Game.refreshShip();return;}}}render();return;}
  if(p==='shipboard'){close();Game.enterShip();return;}
  if(p==='shipisland'){close();Game.shipIsland();return;}
  if(p==='shiptravel'){close();Game.shipTravel(b.dataset.id);return;}
  if(p==='championfight'){const tr=MWLegends.championTrainer(S(),M);if(tr){close();MonsterUI.challenge(tr);}return;}
 }
 if(p==='villagegrow'&&app==='frontiers'){Game.growVillage(b.dataset.key);render();return;}
 if(p==='adv'&&app==='adventure'){adventureAction(b.dataset.id);return;}
 if(p==='rankrefresh'){loadRank(true);return;}
 if(p==='close'){close();return;}
 if(p==='home'){app='home';detail=null;fromSettings=false;render();return;}
 if(p==='msgdel'){const top=screenEl.scrollTop;if(M.deleteMessages(S(),[b.dataset.q]))MonsterUI.save();render();screenEl.scrollTop=top;return;}
 if(p==='msgdelchat'){const st=S(),from=detail.slice(5);if(M.deleteMessages(st,st.messages.filter(m=>m.from===from).map(m=>m.id)))MonsterUI.save();render();return;}
 if(p==='msgdelread'){const st=S();if(M.deleteMessages(st,st.messages.filter(m=>m.read).map(m=>m.id)))MonsterUI.save();render();return;}
 if(p==='dailyclaim'){const r=M.dailyClaim(S());if(r){MonsterUI.save();dailyMsg='🎉 '+esc(r.text)+(r.big?(r.egg?' – das Ei liegt in deinem Korb!':''):'')+' erhalten!';}render();return;}
 if(p==='mqclaim'){const top=screenEl.scrollTop,r=M.questClaim(S(),b.dataset.q);if(r){MonsterUI.save();}render();screenEl.scrollTop=r?screenEl.scrollHeight:top;return;}
 if(p==='worldlook'&&app==='settings'){const top=screenEl.scrollTop;MWWorldArt.setPhotoMode(b.dataset.id==='on');render();screenEl.scrollTop=top;return;}
 if(p==='houselook'&&app==='settings'){const top=screenEl.scrollTop;MWHouseArt.setPhotoMode(b.dataset.id==='on');render();screenEl.scrollTop=top;return;}
 if(p==='herolook'&&app==='settings'){const top=screenEl.scrollTop;Game.setPhotoMode(b.dataset.id==='on');render();screenEl.scrollTop=top;return;}
 if(p==='sway'&&app==='settings'){const top=screenEl.scrollTop;Game.setTreeSway(b.dataset.id==='on');render();screenEl.scrollTop=top;return;}
 if(p==='perf'&&app==='settings'){const top=screenEl.scrollTop;Game.setPerfMode(b.dataset.id);render();screenEl.scrollTop=top;return;}
 if(p==='houseart'&&app==='settings'){const top=screenEl.scrollTop;MWHouseArt.setMode(b.dataset.id);Game.refreshTerrain();render();screenEl.scrollTop=top;return;}
 if(p==='wall'){try{localStorage.setItem(WALL_KEY,b.dataset.id);}catch{}render();return;}
 if(p==='theme'){try{localStorage.setItem(THEME_KEY,b.dataset.id);}catch{}applyTheme();render();return;}
 if(p==='opencloud'){app='cloud';fromSettings=true;render();return;}
 if(p==='back'){if(itemPick){itemPick=null;itemMsg='';}else if(detail){detail=null;restoreScroll=listScroll;}else if(photoView)photoView=null;else if(tradeMode){tradeMode='';tradeView=null;}else if(app==='cloud'&&fromSettings){app='settings';fromSettings=false;}else app='home';render();return;}
 if(p==='equipskin'&&app==='skins'){if(M.equipSkin(S(),b.dataset.id))MonsterUI.save();render();return;}
 if(p==='camera'){close();Game.camera(true);return;}
 if(p==='pickitem'){if(!count(b.dataset.id)){itemMsg='Davon hast du gerade nichts. Kauf Nachschub bei einem Heiler oder im Laden.';render();return;}itemPick=b.dataset.id;itemMsg='';render();return;}
 if(p==='iteminfo'){itemMsg=esc(M.ITEMS[b.dataset.id].name)+' benutzt du im Kampf über „Fangen“ oder die Tasche.';render();return;}
 if(p==='useon'){const s=S(),m=[...s.team,...s.reserve].find(x=>x.id===+b.dataset.id),before=m?m.hp:0;if(M.stoneMove(itemPick)){if(m&&count(itemPick)&&M.canUse(itemPick,m)){const item=itemPick;itemPick=null;close();MonsterUI.openAttackLesson(m.id,item,'phone');}return;}if(m&&M.useItem(s,itemPick,m)){const it=M.ITEMS[itemPick];const old=m.level;itemMsg=it.kind==='level'?esc(M.monName(m))+' ist jetzt Level '+m.level+'! ★'+MonsterUI.levelItem(m,old-1).map(n=>' Neue Attacke: '+esc(n)+'!').join(''):it.kind==='friend'?esc(M.monName(m))+' knuspert den Keks und strahlt dich an! ♥':it.kind==='status'?esc(M.monName(m))+' ist wieder gesund!':it.kind==='revive'?esc(M.monName(m))+' ist wieder wach!':esc(M.monName(m))+' erholt sich (+'+(m.hp-before)+' KP).';MonsterUI.save();if(!count(itemPick))itemPick=null;}render();return;}
 if(p==='tradeoffer'){tradeMode='offer';tradeMsg='';render();return;}
 if(p==='offerpick'){const id=+b.dataset.id,s=S(),mon=[...s.team,...s.reserve].find(m=>m.id===id);if(!mon)return;
  if(M.prestigeInfo(mon).rank||M.prestigeInfo(mon).progress||M.hasCustomMoves(mon)){tradeMsg='Prestige und individuelle Attacken können noch nicht übertragen werden.';render();return;}
  if(s.team.length+s.reserve.length<2){tradeMsg='Du brauchst mindestens zwei Weedmons, um eines anzubieten.';render();return;}
  tradeRun(async()=>{const code=await MWOnline.Trade.create(mon);if(!/^[A-Z2-9]{6,8}$/.test(String(code)))throw new Error('Ungültige Antwort vom Server.');MonsterUI.giveAway(id);s.trades.push({code,mon:{species:mon.species,level:mon.level,shiny:!!mon.shiny},t:Date.now()});MonsterUI.save();tradeMode='';tradeMsg='Angebot erstellt! Schick deinem Freund den Code <b class="code">'+fmtCode(code)+'</b>.';});return;}
 if(p==='tradelook'){const code=($('tradeCode').value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==8&&code.length!==6){tradeMsg='Ein Tauschcode hat 8 Zeichen (z. B. K7QF-2MXA).';render();return;}
  tradeRun(async()=>{const v=await MWOnline.Trade.view(code);if(!v){tradeMsg='Zu diesem Code gibt es kein Angebot.';return;}if(v.status!=='open'){tradeMsg='Dieses Angebot ist nicht mehr verfügbar.';return;}if(!v.offer||!M.isSpecies(v.offer.species)){tradeMsg='Ungültiges Angebot.';return;}v.offer.level=Math.max(1,Math.min(100,v.offer.level|0));v.from=String(v.from||'?').slice(0,14);tradeView={...v,code};tradeMode='accept';tradeMsg='';});return;}
 if(p==='acceptpick'){const id=+b.dataset.id,s=S(),mon=[...s.team,...s.reserve].find(m=>m.id===id);if(!mon||!tradeView)return;
  if(M.prestigeInfo(mon).rank||M.prestigeInfo(mon).progress||M.hasCustomMoves(mon)){tradeMsg='Prestige und individuelle Attacken können noch nicht übertragen werden.';render();return;}
  if(s.team.length+s.reserve.length<2){tradeMsg='Du brauchst mindestens zwei Weedmons zum Tauschen.';render();return;}
  tradeRun(async()=>{const got=await MWOnline.Trade.accept(tradeView.code,mon);MonsterUI.giveAway(id);const m=MonsterUI.receive(got);s.stats.trades++;M.message(s,'ta'+tradeView.code,'Tauschbörse','Tausch abgeschlossen!','Du hast '+M.monName(mon)+' an '+tradeView.from+' gegeben und '+M.monName(m)+' (Lv. '+m.level+') bekommen!');MonsterUI.save();tradeMode='';tradeView=null;tradeMsg='Getauscht! '+esc(M.monName(m))+' ist jetzt bei dir.';});return;}
 if(p==='tradecancel'){const code=b.dataset.code;tradeRun(async()=>{const s=S(),t=s.trades.find(x=>x.code===code);try{await MWOnline.Trade.cancel(code);}catch(e){if(/angenommen/.test(e.message)){await checkTrades();return;}throw e;}if(t){MonsterUI.receive(t.mon);s.trades=s.trades.filter(x=>x.code!==code);MonsterUI.save();tradeMsg=esc(M.SPECIES[t.mon.species].name)+' ist wieder bei dir.';}});return;}
 if(p==='tradecheck'){tradeRun(()=>checkTrades(false));return;}
 if(p==='tradecopy'){copy(fmtCode(b.dataset.code)).then(ok=>{tradeMsg=ok?'Code kopiert!':'Code: '+b.dataset.code;render();});return;}
 if(p==='cloudon'||p==='cloudsave'){cloudMsg='Sichere …';render();(p==='cloudon'?MWOnline.Cloud.enable():MWOnline.Cloud.save(true)).then(ok=>{cloudMsg=ok?'Gesichert!':'Sichern hat nicht geklappt: '+(MWOnline.Cloud.error||'keine Verbindung');MonsterUI.save();if(app==='cloud')render();});return;}
 if(p==='cloudconflict'){MWOnline.showConflict?.();return;}
 if(p==='cloudcopy'){copy(S().cloudCode).then(ok=>{cloudMsg=ok?'Code kopiert!':'Bitte notiere den Code von Hand.';render();});return;}
 if(p==='cloudload'){const code=$('cloudLoadCode').value;cloudMsg='Lade …';render();MWOnline.Cloud.load(code).then(()=>{cloudMsg='Geladen! Das Spiel startet neu …';render();setTimeout(()=>location.reload(),700);}).catch(e=>{const m=String(e.message||e);cloudMsg=/fetch|Network|Load failed/i.test(m)?'Keine Verbindung zum Server.':esc(m);render();});return;}
 if(p==='zoomin'){zoom=Math.max(0.5,zoom/2);render();return;}
 if(p==='zoomout'){zoom=Math.min(4,zoom*2);render();return;}
 if(p==='setwp'){S().waypoint={x:+b.dataset.x,y:+b.dataset.y,label:b.dataset.label};MonsterUI.save();render();return;}
 if(p==='autowp'){close();Game.autoTravel?.();return;}
 if(p==='clearwp'){S().waypoint=null;MonsterUI.save();render();return;}
});
toggle.addEventListener('click',()=>{if(overlay.hidden)open();else close();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden)close();});
setInterval(()=>{if(!overlay.hidden)$('phoneTime').textContent=clock();},20000);
setTimeout(function dailyPop(){try{const s=S();if(!s.team.length||M.dailyStatus(s).claimed)return;if(MonsterUI.busy()){setTimeout(dailyPop,4000);return;}open('daily');}catch{}},2500);
setInterval(()=>{if(!overlay.hidden&&app==='radar'){const top=screenEl.scrollTop;render();screenEl.scrollTop=top;}},2500);
applyTheme();
$('mapShortcut')?.addEventListener('click',e=>{e.stopPropagation();if(window.MonsterUI?.busy?.())return;open('map');});
window.Phone={openBeast,cosmeticPreview,openAdventure:p=>{adventureSite=p;adventureMsg='';labPos=0;open('adventure');},applyTheme,recentPhotos:()=>loadPhotos().recent.map(r=>({t:r.t,species:Array.isArray(r.species)?r.species:[],night:!!r.night,weather:r.weather||''})),addPhoto,open,close,isOpen:()=>!overlay.hidden,badge:updateBadge};
updateBadge();
})();



