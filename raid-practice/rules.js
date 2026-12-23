/* Offline training. Sources: RaidCombatView in main.py, combat_rules.py,
   story_accounts.py and raid_{vareth,eirwen,mordane}.py. Stats and announced
   plans are practice presets. No progression, loot or server requests. */
(function(root){
'use strict';
const bosses={
  vareth: [[1250,17,7,7],[1250,20,8,8]],
  eirwen: [[530,15,12,8],[735,17,15,10]],
  mordane:[[545,15,10,8],[790,18,10,9]]
};
const clone=structuredClone, floor=Math.floor;
const dodge=a=>a.agi<=10?floor(a.agi/2):5+floor((a.agi-10)/5);
const crit=a=>a.agi<=10?a.agi:10+floor((a.agi-10)/3);
function unit(id,[hp,str,agi,con],role){
  return {id,name:id[0].toUpperCase()+id.slice(1),hp,max:hp,str,agi,con,
    character:role==='hero'?id:null,minion:role==='crew',meter:0,rank:0,focus:false,ultra:false};
}
class Practice {
 constructor(id,rng=Math.random){
  if(!Object.hasOwn(bosses,id))throw Error('Unknown encounter');
  this.id=id;this.rng=rng;
  this.party=[unit('jessie',[305,16,15,17],'hero'),unit('garrick',[350,12,6,20],'hero'),unit('zoe',[230,13,22,12],'hero')];
  this.boss={...unit('boss',bosses[id][0]),template:id,name:id[0].toUpperCase()+id.slice(1)};
  this.crew=id==='mordane'?[unit('henry',[136,10,14,6],'crew'),unit('morgan',[165,10,7,13],'crew')]:[];
  this.units=[...this.party,...this.crew,this.boss];
  this.round=this.turn=this.phase=1;this.potions=2;this.used=false;this.winner=null;
  this.prepare();
 }
 alive(){return this.party.filter(a=>a.hp>0)}
 enemies(){return [this.boss,...this.crew].filter(a=>a.hp>0)}
 pick(list){return list[floor(this.rng()*list.length)]}
 snapshot(){return clone({units:this.units,round:this.round,turn:this.turn,phase:this.phase,
   used:this.used,potions:this.potions,winner:this.winner})}
 get volley(){return this.id==='mordane'&&this.phase===2&&this.turn%3===0}
 get breath(){return this.boss.banked_flame?.ready_round===this.round}
 get threatened(){return this.moves.filter(m=>m.act==='attack').map(m=>m.target)}
 prepare(){
  const b=this.boss,r=this.round,alive=this.alive(),active=this.units.filter(u=>u.hp>0);
  const wait=Math.min(...active.map(u=>(100-u.meter)/(1+u.agi)));
  for(const u of active)u.meter=Math.min(100,u.meter+wait*(1+u.agi));
  active.sort((a,b)=>b.meter-a.meter||b.agi-a.agi).forEach((a,i)=>a.rank=i+1);
  b.frostbite=null;
  if(this.id==='eirwen'&&this.phase===2&&this.turn%2===0)b.frostbite={id:this.pick(alive).id,penalty:80};
  if(this.id==='vareth'&&r%3===2){
   const mark=alive.slice().sort((a,b)=>b.hp-a.hp)[0];
   b.banked_flame={target:mark.id,ready_round:r+1,bonus_pct:80,contributors:[]};
  }
  // Training telegraphs. Lock all enemy orders before the player selects.
  this.moves=[];
  const move=(u,act,target,kind)=>this.moves.push({actor:u.id,act,target:target?.id,kind});
  const first=alive[(r-1)%alive.length];
  const rest=this.turn%5===4&&!this.volley&&!this.breath;
  if(rest)move(b,'rest');
  else move(b,'attack',first);
  if(alive.length>1){
    if(this.turn%4===1||rest)move(b,'guard');
    else move(b,'attack',this.pick(alive.filter(u=>u!==first)));
  }
  if(this.breath){
    const target=alive.find(u=>u.id===b.banked_flame.target);
    if(target)move(b,'attack',target,'ashen-breath');else b.banked_flame=null;
  }
  if(this.volley)for(const a of alive)move(b,'attack',a,'bombardment');
  for(const u of this.crew.filter(a=>a.hp>0)){
    if((r+(u.id==='henry'?0:2))%4===0)move(u,'guard');
    else move(u,'attack',this.pick(alive));
  }
  this.allies=alive.filter(a=>a.id!=='jessie').map(u=>{
    const threats=this.threatened.filter(id=>id===u.id).length;
    const charging=b.banked_flame&&!this.breath;
    const cold=u.id===b.frostbite?.id;
    let act='attack';
    if(!threats&&!charging&&!u.focus&&(u.hp<u.max*.55||cold))act='rest';
    if(threats&&!cold&&!charging&&(this.volley||threats>1||u.hp<85||u.id==='garrick'&&!u.focus))act='guard';
    const target=this.crew.find(c=>c.hp>0)||b;
    return {actor:u.id,act,target:act==='attack'?target.id:undefined};
  });
 }
 advice(){
  const j=this.party[0],b=this.boss;
  const threatened=this.threatened.includes('jessie'),cold=b.frostbite?.id==='jessie';
  const target=(this.crew.find(c=>c.hp>0)||b).id;
  const potion=[...this.alive()].sort((x,y)=>x.hp-y.hp).find(u=>u.hp<95);
  const result=(act,why)=>({act,why,target,potion:this.potions?potion?.id:null});
  if(!j.hp)return {act:'watch',why:'watch'};
  if(this.volley)return result('guard','volley');
  if(b.banked_flame&&!this.breath)return result('attack','weaken');
  if(cold&&!threatened)return result('rest','cold');
  if(this.breath&&b.banked_flame.target==='jessie')return result('guard','mark');
  if(j.focus&&!cold)return result('attack','focus');
  if(threatened&&this.threatened.filter(id=>id==='jessie').length>1)return result('guard','danger');
  if(!this.used&&!cold&&target==='boss'&&b.hp>130)return result('special','special');
  if(threatened&&!cold&&j.hp<120)return result('guard','danger');
  if(!threatened&&!j.focus&&j.hp<j.max*.65)return result('rest','safe');
  return result('attack',target!=='boss'?'crew':this.moves.some(m=>m.act==='rest')?'interrupt':'attack');
 }
 resolve({act,target='boss',potion}){
  const j=this.party[0],b=this.boss,find=id=>this.units.find(a=>a.id===id);
  if(this.winner||!(j.hp?['attack','guard','rest','special']:['watch']).includes(act)||
    (act==='special'&&this.used)||(['attack','special'].includes(act)&&!this.enemies().includes(find(target))))throw Error('Invalid action');
  const patient=find(potion);
  if(potion&&(!j.hp||!this.potions||!this.alive().includes(patient)||patient.hp===patient.max))throw Error('Invalid potion');
  const initial=this.snapshot(),events=[];
  const emit=(type,u,data={})=>events.push({type,actor:u.id,...data,state:this.snapshot()});
  const moves=[...this.moves,...this.allies];
  if(j.hp)moves.push({actor:j.id,act,target});
  moves.sort((x,y)=>find(x.actor).rank-find(y.actor).rank);
  const guards={},resting=new Set(),pressure={},counters={};
  for(const m of moves){
   if(m.act==='guard')guards[m.actor]=m.actor==='boss'?2:m.actor==='jessie'||find(m.actor).character?Infinity:1;
   if(m.act==='rest')resting.add(m.actor);
  }
  const frost=u=>u.id===b.frostbite?.id?0.2:1;
  const defense=u=>floor((4*u.con+u.str)*frost(u));
  const raw=u=>floor((u.str*4+5+floor(this.rng()*11))*(1+.0175*u.agi)*(u.focus?2:1));
  const apply=(u,n)=>{const damage=Math.max(0,Math.min(u.hp,floor(n)));u.hp-=damage;return damage};
  if(b.frostbite)emit('frostbite',b,{target:b.frostbite.id});
  if(potion){
    this.potions--;const amount=Math.min(50,patient.max-patient.hp);patient.hp+=amount;
    emit('potion',patient,{amount});
  }
  const strike=(u,v,kind,volleyBase)=>{
    const special=kind==='special',salvo=kind==='bombardment',breath=kind==='ashen-breath';
    const ultra=u.ultra&&!special&&!salvo;
    let damage=salvo?volleyBase:raw(u),bonus=breath?b.banked_flame.bonus_pct:0;
    if(breath){damage=floor(damage*(1+bonus/100));b.banked_flame=null}
    if(!special)u.focus=u.ultra=false;
    const parry=!special&&!ultra&&guards[v.id]>0;
    if(!parry||v.character)pressure[v.id]=(pressure[v.id]||0)+1;
    let outcome='hit',counter=0;
    if(salvo){
      if(parry){outcome='braced';damage=Math.max(Math.ceil(damage/2),damage-defense(v))}
    }else if(!ultra&&this.rng()*100<dodge(v)){
      damage=0;outcome='dodge';
    }else if(ultra){outcome='ultra-focus'}
    else{
      if(!special&&this.rng()*100<crit(u)){damage=floor(damage*1.5);outcome='critical'}
      if(parry){
        guards[v.id]--;damage-=defense(v);
        if(damage<=0){
          outcome='parry';damage=0;
          const n=counters[v.id]=(counters[v.id]||0)+1;
          counter=floor((v.str*3+v.con)*frost(v)*(v===b&&n>1?.7:1));
        }else outcome='guard-break';
      }else if(resting.has(v.id)&&v!==b&&!special){damage=floor(damage*1.5);outcome='rest-punish'}
      if(damage>0)damage=Math.max(1,damage-2.5*v.agi);
    }
    const hp_before=v.hp,amount=apply(v,floor(damage)*frost(u));
    const flame=b.banked_flame;
    if(amount&&v===b&&flame&&!flame.contributors.includes(u.id)){
      flame.contributors.push(u.id);flame.bonus_pct=Math.max(0,flame.bonus_pct-20);
    }
    const data={target:v.id,amount,outcome,hp_before,hp_after:v.hp,attack_kind:kind,bonus_pct:bonus};
    if(special)return data;
    emit('attack',u,data);
    if(counter)emit('counter',v,{target:u.id,amount:apply(u,counter),outcome:'counter',hp_after:u.hp});
  };
  let volleyBase;
  for(const m of moves){
    if(b.hp<=0||!this.alive().length)break;
    const u=find(m.actor);
    if(!u.hp)continue;
    if(u.rank===1)u.meter=0;
    if(m.act==='guard'){emit('guard',u);continue}
    if(m.act==='rest'){emit('rest-start',u);continue}
    let v=find(m.target);
    if(!v?.hp){
      if(m.kind==='ashen-breath'){b.banked_flame=null;continue}
      if(m.kind==='bombardment')continue;
      v=u.character?b:this.pick(this.alive());
    }
    if(m.act==='special'){
      this.used=true;j.focus=j.ultra=false;
      const hits=[];
      for(let i=0;i<2&&v.hp;i++)hits.push(strike(j,v,'special'));
      j.focus=true;emit('jessie-special',j,{target:v.id,hits});
    }else{
      if(m.kind==='bombardment')volleyBase??=raw(b);
      strike(u,v,m.kind,volleyBase);
    }
  }
  if(b.hp&&this.alive().length)for(const id of resting){
    const u=find(id);
    if(!u.hp)continue;
    if(pressure[id]){
      if(u===b){u.focus=pressure[id]===1;u.ultra=false}
      emit('rest-interrupted',u);continue;
    }
    const amount=Math.min(u.max-u.hp,20+u.con*3);
    u.hp+=amount;u.ultra=u.focus;u.focus=true;emit('rest',u,{amount});
  }
  if(!this.alive().length)this.winner='boss';
  else if(!b.hp&&(this.id==='vareth'||this.phase===2))this.winner='heroes';
  if(!this.winner){
    this.round++;this.turn++;
    if(this.phase===1&&(this.id==='vareth'?b.hp<=b.max*.4:!b.hp)){
      this.phase=2;this.turn=1;
      const [hp,str,agi,con]=bosses[this.id][1];
      Object.assign(b,{str,agi,con});
      if(this.id!=='vareth')Object.assign(b,{hp,max:hp,meter:0,focus:false,ultra:false});
      emit('transform',b);
    }
    this.prepare();
  }
  return {initial,events,final:this.snapshot()};
 }
}
root.RaidPractice=Practice;
})(typeof module==='object'?module.exports:window);
