(()=>{
'use strict';
const $=s=>document.querySelector(s),es=document.documentElement.lang==='es',t=(a,b)=>es?a:b,base=es?'/es/':'/';
const encounters=[
 ['vareth','Vareth',t('Para empezar','Start here'),t('Cuando marque a un aliado, golpea al dragón para debilitar su aliento.','When he marks a teammate, hit the dragon to weaken his breath.')],
 ['eirwen','Eirwen',t('Intermedio','Intermediate'),t('Sobrevive a dos fases. Adapta tu acción cuando el hielo debilite a un guardián.','Survive two phases. Adjust your next move when frost weakens a guardian.')],
 ['mordane','Mordane',t('Avanzado','Advanced'),t('Elige a quién atacar en la cubierta y prepárate para el bombardeo de la flota.','Pick your targets on deck and brace for the fleet’s bombardment.')]
];
const acts={attack:t('Atacar','Attack'),guard:t('Bloquear','Parry'),rest:t('Descansar','Rest'),special:t('Especial','Special'),watch:t('Ver ronda','Watch round')};
const desc={
 attack:t('Dispara al objetivo. Consume Focus para hacer el doble de daño base.','Fire at the target. Spend Focus to double base damage.'),
 guard:t('Reduce el daño de cada golpe. Si lo anulas, contraatacas.','Reduce incoming damage. Block a hit completely to counter.'),
 rest:t('Recupera hasta 71 PV y gana Focus si nadie te ataca. Un golpe te hará un 50 % más de daño.','Restore up to 71 HP and gain Focus if nobody attacks you. A hit deals 50% extra damage.'),
 special:t('Dos disparos que ignoran el bloqueo. Ganas Focus. Una vez por combate.','Fire twice through blocks and gain Focus. Once per battle.'),
 watch:t('Jessie cayó. Tus aliados aún pueden ganar.','Jessie is down. Your teammates can still win.')
};
const reasons={
 watch:desc.watch,
 volley:t('El bombardeo alcanza a todos. Bloquea para reducir el daño.','Bombardment hits everyone. Parry to reduce damage.'),
 weaken:t('Cada guardián que haga daño a Vareth le quita 20 puntos de bonificación al aliento.','Each guardian who damages Vareth cuts the breath bonus by 20 percentage points.'),
 cold:t('El hielo reduce tu ataque y nadie te apunta. Recupera vida y gana Focus.','Frost weakens your shots and nobody is aiming at you. Heal and gain Focus.'),
 mark:t('Tienes la marca. Bloquea el aliento que viene hacia ti.','You’re marked. Parry the incoming breath.'),
 focus:t('Tienes Focus. Aprovecha el daño doble de tu próximo ataque.','You have Focus. Use your double damage on the next attack.'),
 danger:t('Te están apuntando. Bloquea para conservar vida y poder contraatacar.','You’re a target. Parry to save health and get a chance to counter.'),
 special:t('Tus dos disparos atraviesan el bloqueo y te dejan Focus para el próximo ataque.','Your two shots bypass blocks and give you Focus for your next attack.'),
 safe:t('Nadie te apunta. Es buen momento para recuperar vida y ganar Focus.','Nobody is aiming at you. Heal up and gain Focus.'),
 crew:t('Concentra el fuego con tus aliados para eliminar un atacante.','Focus fire with your teammates to take one attacker out of the fight.'),
 interrupt:t('El jefe intenta descansar. Atácalo para evitar que se cure.','The boss wants to rest. Attack to stop it from healing.'),
 attack:t('Suma tu daño al del equipo. Guarda las pociones para quien tenga poca vida.','Add your damage to the team’s. Save potions for anyone low on health.')
};
const how=t('Cómo jugar','How to play'),back=t('Elegir jefe','Choose boss'),round=t('Ronda','Round'),phase=t('Fase','Phase'),retry=t('Reintentar','Retry'),heal=t('Poción','Potion'),go=t('Confirmar','Confirm');
function card([id,name,level,tip]){
 const a=RaidArt.templates[id],idle=a.boss.phases[1].idle;
 return `<button class="card ${id}" data-id="${id}">
 <span class="art" style="background-image:url(${a.background})"><i style="background-image:url(${idle.src});aspect-ratio:${idle.cell.join('/')}"></i></span>
 <span class="copy"><small>${level}</small><strong>${name}</strong><span>${tip}</span><b>${t('Enfrentar a ','Fight ')}${name} &nbsp; →</b></span></button>`;
}
$('main').innerHTML=`
<nav><a href="${base}#quick-battles">‹ &nbsp; Guardians RPG</a><div>
 <a href="${base}raids/">${t('Guía de raids','Raid guide')}</a>
 <a lang="${es?'en':'es'}" href="${es?'/':'/es/'}raid-practice/">${es?'EN':'ES'}</a>
 <button id="help">${how}</button>
</div></nav>
<section id="choose">
 <small>✦ &nbsp; ${t('Práctica guiada','Guided practice')} &nbsp; ✦</small>
 <h1>Boss Raid</h1>
 <p>${t('Juegas con <b>Jessie</b>. Garrick y Zoe te ayudan con la IA. Elige un jefe y decide qué hacer en cada ronda.','You play as <b>Jessie</b>. Garrick and Zoe are your AI teammates. Choose a boss and make a move each round.')}</p>
 <div class="cards">${encounters.map(card).join('')}</div>
 <p class="note">${t('Equipo preparado · Sin cuenta · Sin gastar objetos ni recibir recompensas','Preset team · No account · No inventory costs or rewards')}</p>
</section>
<section hidden id="loading"><h1></h1><p role="status"></p><progress max="1" value="0"></progress><br><button class="leave">${back}</button></section>
<section hidden id="battle">
 <header><button class="leave">‹ ${back}</button><strong id="round"></strong>
 <div><button id="sound" aria-expanded="false" aria-controls="mix">♫ ${t('Sonido','Audio')}</button><button id="speed" aria-label="${t('Velocidad','Speed')}">2×</button></div></header>
 <div id="mix" hidden>
  <label>${t('Música','Music')} <input id="music" type="range" min="0" max="100"><output for="music"></output></label>
  <label>${t('Efectos','Effects')} <input id="effects" type="range" min="0" max="100"><output for="effects"></output></label>
 </div>
 <div class="board"><div class="left">
 <div id="boss"></div>
 <div class="stage"><canvas></canvas><div id="caption"></div></div>
 <div id="party"></div><div id="initiative"></div></div>
 <aside>
  <section id="decision">
   <div id="warning"></div>
   <div id="coach"><small>${t('Consejo','Tip')}</small><p></p><button id="hint"></button></div>
   <div id="orders"></div>
   <button id="confirm" class="primary">${go}</button>
  </section>
  <section hidden id="playing"><small>${t('En combate','In battle')}</small><p id="live"></p><button id="skip">${t('Saltar animación','Skip animation')} »</button></section>
  <section hidden id="end" role="status"><small>Boss Raid</small><h2></h2><p></p><button id="again" class="primary">${retry}</button><button class="leave">${back}</button></section>
  <details id="history"><summary>${t('Registro de combate','Battle log')}</summary><ol></ol></details>
 </aside></div>
</section>
<dialog><form method="dialog"><button aria-label="${t('Cerrar','Close')}">×</button></form><h2>${how}</h2>
<p>${t('Ganas si el grupo derrota al jefe antes de que caigan los tres. La barra roja es su vida. Las verdes muestran la de tu equipo.','Win by defeating the boss before all three guardians fall. Red is boss health. Green bars are your team’s health.')}</p>
<p>${t('1. Lee los planes de ambos bandos. En esta práctica puedes ver las intenciones enemigas por adelantado. Si alguien cae, el objetivo puede cambiar.','1. Read both teams’ plans. Training reveals enemy intentions in advance. Targets can change if someone falls.')}</p>
<p>${t('2. Selecciona la acción de Jessie. Puedes añadir una poción para curar hasta 50 PV a un guardián que siga en pie. Tienes dos para toda la raid.','2. Pick Jessie’s action. Add a potion to heal a standing guardian by up to 50 HP. You have two for the whole raid.')}</p>
<p>${t('3. Confirma. Todos actúan en orden de iniciativa. El jefe puede hacer dos acciones mientras queden dos o más guardianes, además de su mecánica especial.','3. Confirm. Everyone acts in initiative order. With two or more guardians standing, the boss can take two actions on top of its special mechanic.')}</p>
${Object.keys(acts).slice(0,4).map(k=>'<p><b>'+acts[k]+'</b> · '+desc[k]+'</p>').join('')}
<p><b>Ultra Focus</b> · ${t('Descansa con Focus para que tu próximo ataque también ignore esquivas y bloqueos.','Rest with Focus to make your next attack bypass dodges and blocks too.')}</p>
<p>${t('Los valores y las decisiones de la IA están adaptados a esta práctica local. En el portal coordinas las rondas con otros jugadores.','Stats and AI choices are tuned for this local practice. On the portal, you coordinate with other players.')}</p>
</dialog>`;
let game,choice,serial=0,log=[],entries=[];
const scene=new RaidScene($('canvas'),change,finish);
scene.fx.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const name=id=>game.units.find(u=>u.id===id)?.name||'';
function show(id){
 for(const s of ['choose','loading','battle'])$('#'+s).hidden=s!==id;
 window.scrollTo(0,0);
}
async function start(id){
 const token=++serial;
 show('loading');$('#loading h1').textContent=encounters.find(e=>e[0]===id)[1];
 $('#loading p').textContent=t('Preparando la arena…','Preparing the arena…');$('progress').value=0;
 try{
  await scene.load(id,v=>$('progress').value=v);
  if(token!==serial)return;
  reset(id);
 }catch(error){
  if(token!==serial)return;
  scene.stop();console.error(error);show('loading');$('#loading p').textContent=t('No se pudo cargar la arena. Vuelve a elegir el jefe para reintentar.','Arena unavailable. Select the boss again to retry.');
 }
}
function reset(id){
 game=new RaidPractice(id);log=[];entries=[];$('#history').open=false;
 show('battle');scene.reset(game.snapshot());finish(game.snapshot());
}
function plan(m){return acts[m.act]+(m.target?' → '+name(m.target):'')}
function bar(u){return `<div class="track"><i style="width:${100*u.hp/u.max}%"></i></div>`}
function hud(s,planning){
 const b=s.units.at(-1);
 $('#initiative').hidden=!!s.winner;
 $('#initiative').textContent=t('Orden','Order')+' · '+s.units.filter(u=>u.hp).sort((a,b)=>a.rank-b.rank).map(u=>u.name).join(' → ');
 $('#round').textContent=round+' '+s.round;
 $('#boss').innerHTML=`<div><strong>${b.name} · ${phase} ${s.phase}${b.focus?' · Focus':''}</strong><b>${b.hp} / ${b.max}</b></div>${bar(b)}`;
 $('#party').innerHTML=s.units.slice(0,3).map(u=>{
  const ai=planning&&game.allies.find(m=>m.actor===u.id);
  const intent=ai?plan(ai):u.id==='jessie'?t('Tú','You'):t('IA','AI');
  return `<div class="${u.hp?'':'down'}"><b>${u.name}</b> <span>${u.hp}/${u.max}</span>${bar(u)}<em>${!u.hp?t('Fuera','Down'):intent}${u.focus?' · '+(u.ultra?'Ultra ':'')+'Focus':''}</em></div>`;
 }).join('');
}
function warning(){
 const b=game.boss,f=b.banked_flame,c=b.frostbite;
 let msg;
 if(f)msg=(game.breath?t('Aliento ahora','Breath now'):t('Aliento en la próxima ronda','Breath next round'))+' → '+name(f.target)+' (+'+f.bonus_pct+'%)';
 else if(c)msg=name(c.id)+t(' bajo hielo · −80 % de ataque y bloqueo esta ronda',' frozen · −80% attack and parry this round');
 else if(game.id==='vareth')msg=game.phase===1?t('Vareth se enfurece al 40 % de vida.','Vareth enrages at 40% health.'):t('Vareth está furioso. Sus golpes son más fuertes.','Vareth is enraged. His hits are stronger.');
 else if(game.phase===1)msg=t('El jefe recupera vida al entrar en fase 2.','The boss refills health in phase 2.');
 else if(game.id==='eirwen')msg=t('La próxima ronda el hielo debilitará a un guardián.','Frost weakens one guardian next round.');
 else msg=game.volley?t('¡Bombardeo contra todo el grupo!','Bombardment hits everyone!'):game.turn%3===2?t('Bombardeo en la próxima ronda.','Bombardment next round.'):t('Bombardeo en dos rondas.','Bombardment in two rounds.');
 const plans=game.enemies().map(u=>'<div><b>'+u.name+'</b> · '+game.moves.filter(m=>m.actor===u.id&&!m.kind).map(plan).join(' + ')+'</div>');
 $('#warning').innerHTML='<strong>'+msg+'</strong>'+plans.join('');
}
function actionText(m){
 return acts[m.act]+(['attack','special'].includes(m.act)?' → '+name(m.target):'')+(m.potion?' + '+heal+' → '+name(m.potion):'');
}
function orders(){
 const j=game.party[0],enemies=game.enemies();
 if(!j.hp){$('#orders').innerHTML='';$('#confirm').disabled=false;$('#confirm').textContent=acts.watch;return}
 const btn=(field,k,label,disabled=false)=>`<button data-${field}="${k}" aria-pressed="${choice[field]===k}" ${disabled?'disabled':''}>${label}</button>`;
 const targets=enemies.length>1?`<small>${t('Objetivo','Target')}</small><div class="row">${enemies.map(u=>btn('target',u.id,u.name+' · '+u.hp)).join('')}</div>`:'';
 const actions=['attack','guard','rest','special'].map(k=>btn('act',k,acts[k],k==='special'&&game.used)).join('');
 const patients=game.alive().filter(u=>u.hp<u.max);
 const options=patients.map(u=>`<option value="${u.id}" ${choice.potion===u.id?'selected':''}>${u.name} +${Math.min(50,u.max-u.hp)}</option>`).join('');
 $('#orders').innerHTML=targets+`
 <small>${t('Tu acción','Your move')} · Jessie</small><div class="row">${actions}</div>
 <p>${desc[choice.act]||t('Elige una acción o usa el consejo. Después confirma.','Pick a move or use the tip. Then confirm.')}</p>
 <label>${heal} ×${game.potions}<select ${game.potions&&patients.length?'':'disabled'}><option value="">${t('Sin poción','No potion')}</option>${options}</select></label>`;
 $('#confirm').disabled=!choice.act;
 $('#confirm').textContent=go+(choice.act?' · '+actionText(choice):'');
}
function finish(s){
 const ended=!!s.winner;
 $('#playing').hidden=true;$('#decision').hidden=ended;$('#end').hidden=!ended;
 $('#caption').textContent='';hud(s,!ended);
 if(entries.length){log.unshift([round+' '+entries[0],...entries.slice(1)].join(' · '));entries=[]}
 $('#history ol').innerHTML=log.map(line=>'<li>'+line+'</li>').join('');
 $('#history').hidden=!log.length;
 if(ended){
  scene.mixer.stop();
  const won=s.winner==='heroes';
  $('#end h2').textContent=won?t('¡Victoria!','Victory!'):t('Derrota','Defeat');
  $('#end p').textContent=(won?game.boss.name+t(' cayó.',' fell.'):t('Tu equipo cayó. Prueba los consejos y cura a tus aliados antes de los golpes fuertes.','Your party fell. Try the tips and heal your teammates before heavy hits.'))+' · '+round+' '+s.round;
  return;
 }
 warning();
 const advice=game.advice();
 const opening={
  danger:t('Varios enemigos apuntan a Jessie. Si te atacan, descansar falla. Bloquea esta ronda.','Several enemies are targeting Jessie. Taking fire cancels Rest. Parry this round.'),
  special:t('El jefe va a bloquear. Usa el especial de Jessie para atravesar su defensa y cargar Focus.','The boss plans to parry. Use Jessie’s special to bypass it and charge Focus.')
 };
 $('#coach p').textContent=(game.round===1&&opening[advice.why])||reasons[advice.why];
 $('#hint').hidden=advice.act==='watch';
 $('#hint').textContent=t('Elegir ','Choose ')+actionText(advice);
 $('#hint').onclick=()=>{choice={...advice};orders()};
 choice={act:game.party[0].hp?null:'watch',target:advice.target};orders();
}
function describe(e,hit){
 const src=name(e.actor),dest=name(e.target);
 const labels={'rest-start':acts.rest,guard:acts.guard,rest:t('Descanso','Rest'),potion:heal,'rest-interrupted':t('Descanso interrumpido','Rest interrupted'),transform:phase+' 2',counter:t('Contraataque','Counter'),frostbite:t('Hielo','Frost'),'jessie-special':acts.special,'ashen-breath':t('Aliento','Breath'),bombardment:t('Bombardeo','Bombardment')};
 const outcomes={dodge:t('Esquiva','Dodge'),parry:t('Bloqueo','Parry'),critical:t('Crítico','Critical'),'guard-break':t('Bloqueo parcial','Partial block'),braced:t('Resistido','Braced'),'rest-punish':t('Vulnerable','Vulnerable'),'ultra-focus':'Ultra Focus'};
 let msg=src+' · '+(labels[e.attack_kind]||labels[e.type]||acts.attack)+(dest?' → '+dest:'');
 if(hit){
  if(e.hits)msg+=' −'+e.hits.reduce((x,h)=>x+h.amount,0);
  if(e.amount)msg+=(e.outcome?' −':' +')+e.amount;
  if(outcomes[e.outcome])msg+=' · '+outcomes[e.outcome];
 }
 return msg;
}
function change(s,e,hit){
 hud(s,false);
 $('#caption').textContent=$('#live').textContent=describe(e,hit);
}
$('#orders').onclick=e=>{
 const a=e.target.dataset;
 if(a.act||a.target){
  const field=a.act?'act':'target';choice[field]=a[field];orders();
  $('#orders [data-'+field+'="'+a[field]+'"]').focus({preventScroll:true});
 }
};
$('#orders').onchange=e=>{choice.potion=e.target.value;$('#confirm').textContent=go+(choice.act?' · '+actionText(choice):'')};
$('#confirm').onclick=()=>{
 if(scene.batch||game.winner||!choice.act)return;
 const batch=game.resolve(choice);
 entries=[batch.initial.round,...batch.events.map(e=>describe(e,true))];
 $('#decision').hidden=true;$('#playing').hidden=false;
 $('#history').open=false;
 scene.play(batch);
 if($('canvas').getBoundingClientRect().top<0)$('header').scrollIntoView();
};
$('#skip').onclick=()=>scene.skip();
$('#again').onclick=()=>{scene.mixer.start(game.id);reset(game.id)};
$('#speed').onclick=e=>{scene.speed=scene.speed===4?1:scene.speed*2;e.currentTarget.textContent=scene.speed+'×'};
const mixer=scene.mixer;
for(const [key,level] of [['music',mixer.music],['effects',mixer.level]]){
 const slider=$('#'+key),out=slider.nextElementSibling;
 slider.value=Math.round(level*100);out.value=slider.value+'%';
 slider.oninput=()=>{out.value=slider.value+'%';mixer.adjust(key,Number(slider.value)/100)};
}
$('#sound').onclick=()=>{
 $('#mix').hidden=!$('#mix').hidden;
 $('#sound').setAttribute('aria-expanded',String(!$('#mix').hidden));
 mixer.unlock();mixer.sync();
};
$('#help').onclick=()=>{scene.paused=mixer.paused=true;mixer.sync();$('dialog').showModal()};
$('dialog').onclose=()=>{scene.paused=mixer.paused=false;mixer.sync()};
document.querySelectorAll('.card').forEach(btn=>btn.onclick=()=>start(btn.dataset.id));
document.querySelectorAll('.leave').forEach(btn=>btn.onclick=()=>{serial++;scene.stop();show('choose')});
})();
