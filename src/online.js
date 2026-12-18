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
root.MWOnline={Online,nameProblem,checkName,nameError,simplify};
if(typeof module!=='undefined')module.exports=root.MWOnline;
})(typeof globalThis!=='undefined'?globalThis:window);
