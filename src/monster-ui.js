(() => {
'use strict';
const M=MWMonsters,$=id=>document.getElementById(id);
const overlay=$('monsterOverlay'),content=$('monsterContent');
const sprite=id=>'assets/monsters/'+id+'.png';
const state=M.load(localStorage);
let battle=null,screen='',hooks={};
const setSave=()=>{M.save(state,localStorage);updateHUD();};
function updateHUD(){
 $('teamToggle').textContent='Team '+state.team.length+'/'+M.MAX_TEAM;
 $('stoneCount').textContent='◆ '+state.stones;
 $('monsterHint').textContent=state.team.length?'Tippe auf ein wildes Monster, um zu kämpfen.':'Wähle dein erstes Monster.';
}
const typeClass=type=>({Natur:'nature',Feuer:'fire',Wasser:'water',Insekt:'bug',Stein:'rock',Luft:'air',Neutral:'neutral'}[type]||'neutral');
const badge=type=>'<span class="type '+typeClass(type)+'">'+type+'</span>';
function art(id,cls=''){return '<img class="monster-art '+cls+'" src="'+sprite(id)+'" alt="'+M.SPECIES[id].name+'">';}
function hp(mon){
 const max=M.maxHP(mon.species,mon.level),percent=Math.round(mon.hp/max*100);
 return '<div class="hp-caption"><span>KP</span><span>'+mon.hp+' / '+max+'</span></div><div class="hp-track" role="progressbar" aria-label="Kraftpunkte" aria-valuenow="'+mon.hp+'" aria-valuemax="'+max+'"><span class="'+(percent<25?'low':percent<55?'medium':'')+'" style="width:'+percent+'%"></span></div>';
}
function show(next,html){
 screen=next;overlay.hidden=false;content.innerHTML=html;
}
function close(){
 if(battle&&battle.finishing===false)return;
 overlay.hidden=true;screen='';battle=null;
 hooks.onClose?.();
}
function renderStarter(){
 show('starter','<div class="dialog-heading"><div><p class="eyebrow">Dein Abenteuer</p><h2>Wähle dein erstes Monster</h2></div></div><p class="dialog-sub">Drei Begleiter warten auf dich. Welcher soll mit dir Sonnenruh erkunden?</p><div class="starter-list">'+M.STARTERS.map(id=>'<button class="starter-card" data-action="starter" data-id="'+id+'">'+art(id)+'<strong>'+M.SPECIES[id].name+'</strong>'+badge(M.SPECIES[id].type)+'<small>Lv. 3 · '+M.SPECIES[id].move+'</small></button>').join('')+'</div>');
}
function renderTeam(){
 const row=mon=>{
  const data=M.SPECIES[mon.species],isActive=state.activeId===mon.id&&mon.hp>0;
  return '<article class="team-card">'+art(mon.species)+'<div class="team-info"><strong>'+data.name+' <small>Lv. '+mon.level+'</small></strong>'+badge(data.type)+hp(mon)+'<small>EP '+mon.xp+' / '+M.threshold(mon.level)+'</small></div><div class="team-actions">'+(isActive?'<span class="active-tag">Aktiv</span>':mon.hp>0?'<button data-action="lead" data-id="'+mon.id+'">Aktiv</button>':'<span class="active-tag faint">K. o.</span>')+(state.team.length>1?'<button data-action="reserve" data-id="'+mon.id+'">Reserve</button>':'')+'</div></article>';
 };
 show('team','<div class="dialog-heading"><div><p class="eyebrow">Deine Begleiter</p><h2>Monsterteam <small>'+state.team.length+'/'+M.MAX_TEAM+'</small></h2></div><button class="close-dialog" data-action="close" aria-label="Schließen">✕</button></div><p class="inventory-line">◆ '+state.stones+' Fangsteine <span>'+state.wins+' gewonnene Kämpfe</span></p><div class="team-list">'+state.team.map(row).join('')+'</div>'+(state.reserve.length?'<h3>Reserve</h3><div class="team-list">'+state.reserve.map(mon=>'<article class="team-card">'+art(mon.species)+'<div class="team-info"><strong>'+M.SPECIES[mon.species].name+' <small>Lv. '+mon.level+'</small></strong>'+badge(M.SPECIES[mon.species].type)+'</div><button data-action="add" data-id="'+mon.id+'" '+(state.team.length>=M.MAX_TEAM?'disabled':'')+'>Ins Team</button></article>').join('')+'</div>':'')+'<p class="dialog-sub">Kehre zum Dorf zurück, um dein Team zu heilen und Fangsteine aufzufüllen.</p>');
}
function statCard(mon,side){
 return '<div class="battle-stat '+side+'"><div class="battle-name"><strong>'+M.SPECIES[mon.species].name+'</strong><span>Lv. '+mon.level+'</span></div>'+badge(M.SPECIES[mon.species].type)+hp(mon)+'</div>';
}
function renderBattle(){
 const ours=M.active(state)||state.team.find(m=>m.id===state.activeId)||state.team[0],enemy=battle.enemy;
 const choices=state.team.filter(m=>m.hp>0&&m.id!==ours.id);
 let buttons='';
 if(battle.finishing){
  buttons='<button class="primary-action" data-action="end">'+(battle.outcome==='defeat'?'Zurück nach Sonnenruh':'Weiter erkunden')+'</button>';
 }else{
  buttons='<div class="battle-actions">'+M.moves(ours).map((move,index)=>'<button data-action="attack" data-id="'+index+'" class="attack-button"><strong>'+move.name+'</strong>'+badge(move.type)+'</button>').join('')+'<button class="catch-button" data-action="catch" '+(state.stones===0?'disabled':'')+'>◆ Fangen <small>('+state.stones+')</small></button><button data-action="flee">Fliehen</button></div>'+(choices.length?'<div class="switch-row"><select id="switchMonster" aria-label="Monster wechseln">'+choices.map(mon=>'<option value="'+mon.id+'">'+M.SPECIES[mon.species].name+' · '+mon.hp+' KP</option>').join('')+'</select><button data-action="switch">Wechseln</button></div>':'')+'<p class="capture-hint">Schwäche das wilde Monster, bevor du es fängst.</p>';
 }
 show('battle','<div class="dialog-heading"><div><p class="eyebrow">Wilde Begegnung</p><h2>'+M.SPECIES[enemy.species].name+'</h2></div><span class="battle-region">'+battle.area+'</span></div><div class="arena"><div class="arena-enemy">'+statCard(enemy,'enemy')+art(enemy.species,'enemy-sprite')+'</div><div class="arena-player">'+art(ours.species,'player-sprite')+statCard(ours,'player')+'</div></div><p class="battle-log" role="status" aria-live="polite">'+battle.log+'</p>'+buttons);
}
function startEncounter(wild,area){
 if(!state.team.length){renderStarter();return false;}
 const ours=M.active(state);
 if(!ours){M.heal(state);setSave();hooks.onDefeat?.();return false;}
 state.activeId=ours.id;
 battle={wild,enemy:M.creature(wild.species,wild.level,0),area,log:'Ein wildes '+M.SPECIES[wild.species].name+' erscheint!',finishing:false,outcome:''};
 renderBattle();return true;
}
function finish(outcome,message){
 battle.finishing=true;battle.outcome=outcome;battle.log=message;
 setSave();hooks.onEncounterEnd?.(battle.wild,outcome);renderBattle();
}
function earn(mon,amount){
 const levels=M.gainXP(mon,amount);
 return ' '+M.SPECIES[mon.species].name+' erhält '+amount+' EP.'+(levels?' Level '+mon.level+' erreicht!':'');
}
function enemyTurn(prefix){
 const ours=M.active(state),enemy=battle.enemy;
 if(!ours){finish('defeat',prefix+' Dein Team ist erschöpft.');return;}
 const choices=M.moves(enemy),move=choices[Math.random()<0.65?1:0];
 const hit=M.strike(enemy,ours,move);
 let log=prefix+' '+M.SPECIES[enemy.species].name+' nutzt '+move.name+' (−'+hit.damage+' KP).';
 if(ours.hp===0){
  log+=' '+M.SPECIES[ours.species].name+' ist erschöpft.';
  const replacement=M.active(state);
  if(!replacement){finish('defeat',log);return;}
  state.activeId=replacement.id;log+=' '+M.SPECIES[replacement.species].name+' übernimmt!';
 }
 battle.log=log;setSave();renderBattle();
}
function attack(index){
 const ours=M.active(state),enemy=battle.enemy,move=M.moves(ours)[index];
 if(!move)return;
 const hit=M.strike(ours,enemy,move);
 let log=M.SPECIES[ours.species].name+' nutzt '+move.name+' (−'+hit.damage+' KP).';
 if(hit.factor>1)log+=' Sehr effektiv!';else if(hit.factor<1)log+=' Wenig effektiv.';
 if(enemy.hp===0){
  state.wins++;finish('win',log+' Gewonnen!'+earn(ours,12+enemy.level*4));return;
 }
 enemyTurn(log);
}
function capture(){
 if(state.stones<=0)return;
 state.stones--;
 if(Math.random()<M.captureChance(battle.enemy)){
  const ours=M.active(state),mon=M.recruit(state,battle.enemy.species,battle.enemy.level);
  mon.hp=Math.max(1,battle.enemy.hp);
  const added=state.team.includes(mon)?' im Team.':' in deiner Reserve.';
  finish('capture','Gefangen! '+M.SPECIES[mon.species].name+' ist jetzt'+added+earn(ours,8+battle.enemy.level*2));return;
 }
 enemyTurn('Das Monster befreit sich aus dem Fangstein!');
}
function switchMon(id){
 const mon=state.team.find(item=>item.id===id&&item.hp>0);
 if(!mon||mon.id===state.activeId)return;
 state.activeId=mon.id;enemyTurn(M.SPECIES[mon.species].name+' betritt den Kampf.');
}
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
content.addEventListener('click',event=>{
 const button=event.target.closest('button[data-action]');
 if(!button||button.disabled)return;
 const action=button.dataset.action,id=button.dataset.id;
 if(screen==='starter'&&action==='starter'&&M.STARTERS.includes(id)&&!state.team.length){
  M.recruit(state,id,3);setSave();close();hooks.onStarter?.(M.SPECIES[id].name);return;
 }
 if(screen==='team'){
  if(action==='close')close();
  else if(action==='lead'){const mon=state.team.find(m=>m.id===Number(id)&&m.hp>0);if(mon){state.activeId=mon.id;setSave();renderTeam();}}
  else if(action==='reserve')reserveMon(Number(id));
  else if(action==='add')addMon(Number(id));
  return;
 }
 if(screen!=='battle'||!battle)return;
 if(battle.finishing&&action==='end'){
  if(battle.outcome==='defeat'){M.heal(state);setSave();hooks.onDefeat?.();}
  close();return;
 }
 if(battle.finishing)return;
 if(action==='attack')attack(Number(id));
 else if(action==='catch')capture();
 else if(action==='flee')finish('flee','Du konntest entkommen.');
 else if(action==='switch')switchMon(Number($('switchMonster').value));
});
$('teamToggle').addEventListener('click',()=>{if(!overlay.hidden)return;if(state.team.length)renderTeam();else renderStarter();});
function init(callbacks){
 hooks=callbacks;
 if(state.team.length&&!M.active(state)){M.heal(state);setSave();hooks.onDefeat?.();}
 updateHUD();
 if(!state.team.length)renderStarter();
}
function healAtHome(){
 if(!state.team.length)return false;
 const changed=state.stones<M.REFILL||[...state.team,...state.reserve].some(mon=>mon.hp<M.maxHP(mon.species,mon.level));
 M.heal(state);setSave();return changed;
}
window.MonsterUI={init,startEncounter,healAtHome,busy:()=>!overlay.hidden,hasTeam:()=>state.team.length>0};
})();
