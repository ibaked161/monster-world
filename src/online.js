/* Online-Rangliste über Supabase (Projekt "pixel-slay", Tabelle mw_leaderboard).
   Der Schlüssel ist öffentlich und darf im Spiel stehen: Die Datenbank erlaubt damit nur
   die geprüften Funktionen mw_name_status, mw_submit, mw_get_top und mw_get_rank. */
(function(root){
'use strict';
const ONLINE={url:'https://hkkdukxogzzafrosercd.supabase.co',key:'sb_publishable_OiPAqMuNXvZaOYwuWualEg_NSS3EuMM',submitEveryMs:60000};
/* Gesperrte Namen (Deutsch/Englisch), dieselbe Liste prüft auch der Server. */
const BAD_PARTS=['arschloch','arschgeige','arschgesicht','wichser','wixer','wichs','hurensohn','hurenkind','fotze','schlampe','missgeburt','mistgeburt','spast','schwuchtel','nutte','fick','bastard','drecksau','kanake','neger','nigger','nigga','scheisse','scheiss','kacke','pisser','spacko','behindert','vollidiot','hitler','nazi','siegheil','fuck','shit','bitch','cunt','whore','slut','fagot','retard','asshole','dickhead','motherf','pussy','penis','vagina','porn','dildo','wanker','twat','bollocks'];
const BAD_WORDS=['arsch','hure','sau','depp','idiot','opfer','mongo','penner','dick','cock','ass','fag','kkk','sex'];
function simplify(t){return String(t).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[0@4]/g,c=>({0:'o','@':'a',4:'a'})[c]).replace(/[1!]/g,'i').replace(/3/g,'e').replace(/[5$]/g,'s').replace(/7/g,'t').replace(/[^a-z ]/g,'').replace(/(.)\1+/g,'$1');}
const PARTS=BAD_PARTS.map(simplify),WORDS=BAD_WORDS.map(simplify);
function nameProblem(name){
 const n=String(name||'').trim();
 if(n.length<2)return 'Bitte mindestens 2 Zeichen eingeben.';
 if(n.length>14)return 'Höchstens 14 Zeichen.';
 if(!/^[\p{L}\p{N} _.!?-]+$/u.test(n))return 'Nur Buchstaben, Zahlen und _ . ! ? -';
 const s=simplify(n),j=s.replace(/ /g,'');
 if(PARTS.some(w=>j.includes(w))||s.split(' ').concat(j).some(w=>WORDS.includes(w)))return 'Dieser Name ist nicht erlaubt.';
 return '';
}
const nameError=m=>/vergeben/.test(m)?'Dieser Name ist schon vergeben.':/erlaubt|verboten/.test(m)?'Dieser Name ist nicht erlaubt.':/kurz/.test(m)?'Der Name ist zu kurz.':String(m).slice(0,80);
async function rpc(fn,body,timeout=8000){
 const ctl=typeof AbortController!=='undefined'?new AbortController():null,timer=ctl&&setTimeout(()=>ctl.abort(),timeout);
 try{
  const res=await fetch(ONLINE.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:ONLINE.key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:ctl?.signal});
  if(!res.ok)throw new Error((await res.json().catch(()=>({}))).message||('Fehler '+res.status));
  const text=await res.text();return text?JSON.parse(text):null;
 }finally{if(timer)clearTimeout(timer);}
}
function newIdentity(){
 const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
 const id=crypto.randomUUID?crypto.randomUUID():hex(16).replace(/^(.{8})(.{4})(.{3}).(.{3})(.{12})$/,'$1-$2-4$3-a$4-$5');
 return {id,secret:hex(24)};
}
/* Prüft den Namen beim Server. Antwort: '' (frei oder offline) oder eine Fehlermeldung. */
async function checkName(name){
 const local=nameProblem(name);if(local)return local;
 if(typeof navigator!=='undefined'&&navigator.onLine===false)return '';
 try{const s=await rpc('mw_name_status',{p_name:name},5000);return s==='ok'?'':nameError(s);}catch{return '';}
}
const Online={
 top:{},rank:{},loading:false,error:'',lastSubmit:0,lastFetch:0,lastSent:'',
 stats(s){return {caught:s.stats.catches,fights:Object.values(s.fought).reduce((a,b)=>a+b,0),wins:s.wins,species:s.caught.length,places:s.visited.length};},
 async submit(force=false){
  const UI=root.MonsterUI;if(!UI)return;const s=UI.getState();
  if(!s.hero||!s.team.length||(typeof navigator!=='undefined'&&navigator.onLine===false))return;
  if(!s.online){s.online=newIdentity();UI.save();}
  const st=this.stats(s),sig=JSON.stringify(st);
  if(!force&&(Date.now()-this.lastSubmit<ONLINE.submitEveryMs||sig===this.lastSent))return;
  this.lastSubmit=Date.now();
  try{
   await rpc('mw_submit',{p_player:s.online.id,p_secret:s.online.secret,p_name:s.hero.name,p_gender:s.hero.gender,p_caught:st.caught,p_fights:st.fights,p_wins:st.wins,p_species:st.species,p_places:st.places});
   this.lastSent=sig;this.error='';s.onlineJoined=true;
  }catch(e){
   const m=String(e.message||e);
   if(/Name/.test(m)&&!s.onlineJoined){UI.renameHero(nameError(m));return;}
   this.error=m.slice(0,80);
  }
 },
 async refresh(sort){
  if(this.loading)return;this.loading=true;
  const s=root.MonsterUI.getState();
  try{
   await this.submit(true);
   const [top,rank]=await Promise.all([rpc('mw_get_top',{p_sort:sort,p_limit:50}),s.online&&s.onlineJoined?rpc('mw_get_rank',{p_player:s.online.id,p_sort:sort}):Promise.resolve(null)]);
   // Antwort des Servers nie blind vertrauen: nur erwartete Felder übernehmen
   this.top[sort]=(Array.isArray(top)?top:[]).slice(0,100).map(r=>({name:String(r?.name??'?').slice(0,14),gender:r?.gender==='w'?'w':'m',caught:Number(r?.caught)||0,fights:Number(r?.fights)||0,wins:Number(r?.wins)||0,species:Number(r?.species)||0,places:Number(r?.places)||0}));
   this.rank[sort]=Number.isInteger(rank)?rank:null;this.lastFetch=Date.now();this.error='';
  }catch(e){
   this.error=typeof navigator!=='undefined'&&navigator.onLine===false?'Keine Internetverbindung.':'Rangliste gerade nicht erreichbar.';
  }
  this.loading=false;
 }
};
if(typeof setInterval!=='undefined'&&typeof window!=='undefined'){
 setInterval(()=>Online.submit(),15000);
 if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',()=>{if(document.hidden)Online.submit();});
}
/* ---------- Cloud-Spielstand ---------- */
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCloudCode(){const b=crypto.getRandomValues(new Uint8Array(16));let c='';for(let i=0;i<16;i++){c+=ALPH[b[i]%32];if(i%4===3&&i<15)c+='-';}return c;}
const normCloud=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/[01IO]/g,'').slice(0,16).replace(/(.{4})(?=.)/g,'$1-');
/* Geräte-Kennung: damit erkennt der Server, ob ein anderes Gerät mit demselben Cloud-Code weitergespielt hat. */
function deviceId(){try{let d=localStorage.getItem('mw-device-v1');if(!d){const b=crypto.getRandomValues(new Uint8Array(9));d=Array.from(b,x=>x.toString(36).padStart(2,'0')).join('').slice(0,16);localStorage.setItem('mw-device-v1',d);}return d;}catch{return 'x';}}
const Cloud={
 lastSig:'',lastSave:0,error:'',busy:false,conflict:null,
 payload(){const UI=root.MonsterUI,s=UI.getState();let pos=null;try{pos=JSON.parse(localStorage.getItem('mw-v1'));}catch{}return {v:1,dev:deviceId(),state:s,pos,saved:Date.now()};},
 async save(force=false,overwrite=false){
  const UI=root.MonsterUI;if(!UI)return false;const s=UI.getState();
  if(!s.cloudCode||!s.hero||(typeof navigator!=='undefined'&&navigator.onLine===false))return false;
  if(this.conflict&&!overwrite){this.error='Anderes Gerät ist weiter – bitte entscheiden.';return false;}
  const data=this.payload(),sig=JSON.stringify(data.state);
  if(!force&&(sig===this.lastSig||Date.now()-this.lastSave<120000))return false;
  this.busy=true;
  try{
   const r=await rpc('mw_cloud_save2',{p_code:s.cloudCode,p_data:data,p_base:Number(s.cloudRev)||0,p_force:!!overwrite});
   if(r?.conflict){this.conflict=r;showConflict();this.error='Anderes Gerät ist weiter.';return false;}
   if(r&&Number.isFinite(Number(r.rev)))s.cloudRev=Number(r.rev);
   this.conflict=null;this.lastSig=sig;this.lastSave=Date.now();this.error='';s.cloudSavedAt=Date.now();UI.save?.();return true;
  }
  catch(e){this.error=String(e.message||e).slice(0,80);return false;}
  finally{this.busy=false;}
 },
 // Prüft beim Start/Zurückkehren, ob ein anderes Gerät inzwischen neuer gesichert hat.
 async check(){
  const s=root.MonsterUI?.getState?.();if(!s?.cloudCode||(typeof navigator!=='undefined'&&navigator.onLine===false))return false;
  try{const r=await rpc('mw_cloud_rev',{p_code:s.cloudCode});const rev=Number(r?.rev)||0;
   if(r&&r.dev&&r.dev!==deviceId()&&rev>(Number(s.cloudRev)||0)){this.conflict={rev,saved:r.saved,updated:r.updated};showConflict();return true;}}catch{}
  return false;
 },
 async enable(){const s=root.MonsterUI.getState();if(!s.cloudCode){s.cloudCode=newCloudCode();root.MonsterUI.save();}return this.save(true);},
 async load(code){
  const c=normCloud(code);if(!/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(c))throw new Error('Der Code hat das Format XXXX-XXXX-XXXX-XXXX.');
  const r=await rpc('mw_cloud_load',{p_code:c});
  if(!r||!r.data||typeof r.data!=='object'||!r.data.state)throw new Error('Zu diesem Code gibt es keinen Spielstand.');
  const st=r.data.state;st.cloudCode=c;st.cloudRev=Number(r.data.rev)||0;if(typeof window!=='undefined')window.__mwLoading=true;
  localStorage.setItem('mw-monsters-v1',JSON.stringify(st));
  if(r.data.pos&&Number.isInteger(r.data.pos.x)&&Number.isInteger(r.data.pos.y))localStorage.setItem('mw-v1',JSON.stringify({x:r.data.pos.x,y:r.data.pos.y,interior:r.data.pos.interior}));
  return true;
 }
};
function showConflict(){
 if(typeof document==='undefined'||document.getElementById('cloudConflict'))return;
 const c=Cloud.conflict||{},t=Number(c.saved)||Date.parse(c.updated)||0;
 const when=t?new Date(t).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
 const d=document.createElement('div');d.id='cloudConflict';
 d.style.cssText='position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:20px;background:#000a;font-family:inherit';
 const btn='display:block;width:100%;margin-top:8px;box-shadow:none;padding:12px;border-radius:12px;border:0;font:inherit;font-weight:800;font-size:15px;cursor:pointer;';
 d.innerHTML='<div style="max-width:340px;width:100%;background:#fffdf6;color:#1d2420;border-radius:18px;padding:18px;box-shadow:0 10px 40px #0008">'
  +'<div style="font-size:30px;text-align:center">☁️</div><h3 style="margin:6px 0 8px;font-size:18px;text-align:center;color:#1d2420">Neuerer Spielstand gefunden</h3>'
  +'<p style="margin:0 0 6px;font-size:14px;line-height:1.4;color:#1d2420">Mit deinem Cloud-Code wurde auf einem anderen Gerät weitergespielt'+(when?' (zuletzt gesichert am '+when+')':'')+'. Der Spielstand auf diesem Gerät ist älter.</p>'
  +'<p style="margin:0 0 4px;font-size:12px;line-height:1.4;color:#6b7068">Bis du dich entscheidest, sichert dieses Gerät nichts in die Cloud – dein neuerer Fortschritt bleibt also sicher.</p>'
  +'<button data-c="load" style="'+btn+'background:#3f8f6a;color:#fff">⬇️ Neueren Spielstand laden</button>'
  +'<button data-c="keep" style="'+btn+'background:#ece7dd;color:#1d2420">Diesen hier behalten</button>'
  +'<button data-c="later" style="'+btn+'background:transparent;color:#6b7068;font-weight:600">Später entscheiden</button><p data-c="msg" style="margin:8px 0 0;font-size:12px;color:#b3412f;text-align:center"></p></div>';
 document.body.appendChild(d);
 const msg=d.querySelector('[data-c=msg]');let keepAsk=false;
 d.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b||b.disabled)return;const k=b.dataset.c;
  if(k==='later'){d.remove();return;}
  if(k==='load'){b.disabled=true;msg.style.color='#2f6b55';msg.textContent='Lade Spielstand …';
   Cloud.load(root.MonsterUI.getState().cloudCode).then(()=>{msg.textContent='Geladen! Das Spiel startet neu …';setTimeout(()=>location.reload(),600);}).catch(err=>{b.disabled=false;msg.style.color='#b3412f';msg.textContent=String(err.message||err).slice(0,80);});return;}
  if(k==='keep'){if(!keepAsk){keepAsk=true;b.textContent='Sicher? Fortschritt vom anderen Gerät geht verloren';b.style.background='#c4513f';b.style.color='#fff';return;}
   b.disabled=true;msg.textContent='Sichere …';Cloud.save(true,true).then(ok=>{if(ok)d.remove();else{b.disabled=false;msg.textContent='Sichern hat nicht geklappt: '+Cloud.error;}});}
 });
}
/* ---------- Tauschen ---------- */
async function ensureJoined(){
 const s=root.MonsterUI.getState();
 if(!s.onlineJoined)await Online.submit(true);
 if(!s.onlineJoined)throw new Error(Online.error||'Für das Tauschen musst du online sein.');
 return s;
}
const monData=m=>({species:m.species,level:m.level,shiny:!!m.shiny});
const Trade={
 async create(mon){if(mon?.moveSlots?.length)throw new Error("Individuelle Attacken können noch nicht online übertragen werden.");const s=await ensureJoined();return rpc('mw_trade_create',{p_player:s.online.id,p_secret:s.online.secret,p_mon:monData(mon)});},
 async view(code){return rpc('mw_trade_view',{p_code:String(code).toUpperCase().replace(/[^A-Z0-9]/g,'')});},
 async accept(code,mon){if(mon?.moveSlots?.length)throw new Error("Individuelle Attacken können noch nicht online übertragen werden.");const s=await ensureJoined();return rpc('mw_trade_accept',{p_player:s.online.id,p_secret:s.online.secret,p_code:String(code).toUpperCase().replace(/[^A-Z0-9]/g,''),p_mon:monData(mon)});},
 async collect(code){const s=await ensureJoined();return rpc('mw_trade_collect',{p_player:s.online.id,p_secret:s.online.secret,p_code:code});},
 async cancel(code){const s=await ensureJoined();return rpc('mw_trade_cancel',{p_player:s.online.id,p_secret:s.online.secret,p_code:code});}
};
if(typeof setInterval!=='undefined'&&typeof window!=='undefined'){
 setInterval(()=>Cloud.save(),30000);
 setTimeout(()=>Cloud.check(),2500);
 if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',()=>{if(document.hidden)Cloud.save(true);else Cloud.check();});
}
root.MWOnline={showConflict,deviceId,Online,Cloud,Trade,normCloud,nameProblem,checkName,nameError,simplify};
if(typeof module!=='undefined')module.exports=root.MWOnline;
})(typeof globalThis!=='undefined'?globalThis:window);


