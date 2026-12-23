/* Training adapter for boss_raid_web/scene.js. The portal boss clips, emitters,
   special effects and Jessie choreography run from local round snapshots. */
(()=>{
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const duration=p=>p.sequence.reduce((n,x)=>n+x[1],0);
function frame(p,t,loop){
 t=loop?Math.max(0,t)%duration(p):Math.min(Math.max(0,t),duration(p)-1);
 for(const [n,ms]of p.sequence){if(t<ms)return n;t-=ms}
 return p.sequence.at(-1)[0];
}
window.GuardianAnimation={frame};
const heroRoot='/assets/demo-battle/';
const audio={shot:heroRoot+'audio-v1/shot.wav',parry:heroRoot+'audio-v1/parry.wav',axe:heroRoot+'audio-v1/axe.wav',
  breath:'/raid-practice/art/vareth/vareth-ashen-breath-v1.wav',fire:'/raid-practice/art/vareth/vareth-fireball-v1.wav',
  impact:'/raid-practice/art/vareth/vareth-impact.wav',fleet:'/raid-practice/art/mordane/fleet-broadside.wav'};
const jessie=Object.fromEntries(Object.entries(RaidArt.jessie).map(([k,v])=>[k,{...v,file:v.src}]));
class RaidScene{
 constructor(canvas,change,finish){
  this.canvas=canvas;this.c=canvas.getContext('2d');this.change=change;this.finish=finish;
  this.fx=new RaidEffects();this.images=new Map();this.imgs={};this.allies=raidAllies(this.c,this.imgs);
  this.voices=new Set();this.speed=2;this.last=0;this.ready=false;this.loading=0;
  this.tick=this.tick.bind(this);requestAnimationFrame(this.tick);
 }
 sound(key){
  if(!this.fx.sound||document.hidden)return;
  const a=new Audio(audio[key]);a.volume=.32;this.voices.add(a);
  a.onended=a.onerror=()=>this.voices.delete(a);a.play().catch(a.onerror);
 }
 quiet(){for(const a of this.voices)a.pause();this.voices.clear()}
 stop(){this.ready=false;this.loading++;this.quiet();this.batch=null;this.current=null;this.mordaneFX=null}
 async load(id,progress){
  this.stop();const serial=this.loading;
  this.template=RaidArt.templates[id];this.bossAssets=this.template.boss;this.id=id;
  const urls=new Set([this.template.background,this.bossAssets.transition.src]);
  for(const pack of [...Object.values(this.bossAssets.phases),...Object.values(this.template.crew||{}),jessie])
   for(const clip of Object.values(pack))urls.add(clip.src);
  for(const url of [...Object.values(this.template.backgrounds||{}),...Object.values(this.template.effects||{})])urls.add(url);
  const allyFiles={gmotion:'garrick-motion-v1/motion.png',zprojectile:'zoe-v1/projectile.png'};
  for(const mode of ['idle','attack','hurt','rest','victory','defeat','guard'])allyFiles['g'+mode]='garrick-v1/'+mode+'.png';
  for(const mode of ['idle','attack','hurt','rest','victory','defeat','parry'])allyFiles['z'+mode]='zoe-v1/'+(mode==='victory'?'victory-v2':mode)+'.png';
  for(const url of Object.values(allyFiles))urls.add(heroRoot+url);
  for(const url of this.images.keys())if(!urls.has(url))this.images.delete(url);
  let done=0;
  await Promise.all([...urls].map(async url=>{
    if(!this.images.has(url)){
      const image=new Image();image.src=url;await image.decode();
      if(serial!==this.loading)return;
      this.images.set(url,image);
    }
    if(serial===this.loading)progress(++done/urls.size);
  }));
  if(serial!==this.loading)return;
  for(const [key,url] of Object.entries(allyFiles))this.imgs[key]=this.images.get(heroRoot+url);
  if(id==='mordane')this.mordaneFX=createMordaneEffects(this);
 }
 reset(state){
  this.quiet();this.state=state;this.current=this.batch=null;this.attacks={};this.reactions={};
  this.fx.reset();this.ready=true;this.clock=0;this.last=0;this.paused=false;this.layout();this.draw();
 }
 layout(){
  this.mobile=innerWidth<=760&&innerHeight>500;
  const m=this.mobile,b=this.bossAssets;
  this.canvas.width=m?1050:1400;this.canvas.height=m?860:700;
  this.fx.textScale=m?1.55:1;
  const [x,y]=m?b.mobileHome:b.home;
  this.home=m?{jessie:{x:115,y:684},zoe:{x:250,y:745},garrick:{x:395,y:698},henry:{x:521,y:631},morgan:{x:685,y:748}}:
   {jessie:{x:165,y:558},zoe:{x:320,y:586},garrick:{x:475,y:560},henry:{x:775,y:535},morgan:{x:908,y:616}};
  this.home.boss={x,y};
 }
 heroSize(){return this.mobile?265:230}
 bossSize(){return this.mobile?this.bossAssets.mobileSize:this.bossAssets.desktopSize}
 pack(id,mode,phase=this.state.phase){
  if(mode==='transform')return this.bossAssets.transition;
  const packs=id==='boss'?this.bossAssets.phases[phase]:this.template.crew?.[id]||jessie;
  return packs[mode]||packs.idle;
 }
 play(batch){
  this.batch=batch;this.queue=[...batch.events];this.state=batch.initial;
  this.next();
 }
 skip(){
  if(!this.batch)return;
  this.quiet();this.fx.reset();this.reactions={};this.complete();
 }
 complete(){
  this.state=this.batch.final;this.batch=this.current=null;this.finish(this.state);this.draw();
 }
 next(){
  const row=this.queue.shift();
  if(!row){this.complete();return}
  const {actor,type,attack_kind:kind}=row;
  const attack=type==='attack'||type==='counter',special=type==='jessie-special',counter=type==='counter';
  const variant=attack?(this.attacks[actor]||0)%2:0;
  if(attack&&!counter)this.attacks[actor]=(this.attacks[actor]||0)+1;
  let mode=({'rest-start':'rest','rest-interrupted':'hurt',potion:'rest','jessie-special':'activation',frostbite:'special'})[type]||type;
  if(attack)mode=kind==='bombardment'?'special':kind==='ashen-breath'?'attack2':
   actor==='boss'&&this.id!=='vareth'&&variant?'attack2':'attack';
  const pack=this.pack(actor,mode),mark=k=>pack.markers?.find(m=>m.event===k)?.at;
  const release=mark('release'),melee=attack&&release===undefined&&!['zoe','jessie'].includes(actor);
  const lead=melee?320:0,tail=lead;
  let len=duration(pack)+lead+tail,impact=lead+(mark('visual-impact')??duration(pack)*.52);
  if(type==='transform')impact=mark('phase-change')??len-1;
  else if(special){len=5090;impact=len}
  else if(attack&&actor==='jessie'){len=counter?1400:3150;impact=counter?505:2280}
  else if(attack&&actor==='zoe'){len=1800;impact=1040}
  else if(attack&&actor==='garrick'){len=2300;impact=1120}
  else if(!attack&&type!=='frostbite'){len=type==='guard'?710:940;impact=310}
  const beats=actor==='jessie'&&(special||attack)?JessieCombat.beats({...row,counter}):[];
  this.current={...row,attack,counter,age:0,variant,mode,pack,len,impact,release,melee,lead,tail,beats,beat:0};
  this.change(this.state,this.current,false);
  if(type==='transform')this.fx.burst('transform',this.home.boss.x,this.home.boss.y-170,this.clock);
 }
 contact(hit){
  const id=hit.target||hit.actor,p=this.positions()[id],guard=['parry','braced'].includes(hit.outcome),miss=hit.outcome==='dodge';
  const heal=['potion','rest'].includes(hit.type);
  if(heal)this.fx.burst('heal',p.x,p.y-175,this.clock,'+'+hit.amount);
  else if(hit.type==='rest-interrupted')this.fx.burst('miss',p.x,p.y-165,this.clock,'×');
  else if(hit.outcome){
   const x=p.x-(id==='boss'?90:0),y=p.y-(id==='boss'?220:140);
   this.fx.burst(guard?'parry':miss?'miss':'hit',x,y,this.clock,hit.amount?'−'+hit.amount:miss?'↷':'PARRY',false);
   if(hit.actor==='boss'&&!miss)this.fx.bossImpact(x,y,this.clock,{phase:this.state.phase,empowered:!!hit.bonus_pct,parry:guard});
   this.reactions[id]={mode:guard?'guard':miss?'idle':'hurt',at:this.clock};
   if(!miss)this.sound(guard?'parry':hit.actor==='jessie'?'shot':hit.actor==='boss'&&this.id==='vareth'?'impact':'axe');
  }
 }
 advance(dt){
  this.clock+=dt;const e=this.current;if(!e)return;
  e.age+=dt;
  if(!e.sounded&&e.release!==undefined&&e.age>=e.release){
   e.sounded=true;
   if(e.attack_kind==='bombardment')this.sound('fleet');
   else if(this.id==='vareth'&&e.actor==='boss')this.sound(e.attack_kind==='ashen-breath'?'breath':'fire');
   else if(this.id==='eirwen'&&e.actor==='boss')EirwenFX.chime({enabled:this.fx.sound,context:this.fx.audio,voices:this.tones??=new Set(),level:.35},e);
  }
  while(e.beat<e.beats.length&&e.age>=e.beats[e.beat].at){
   const hit=e.beats[e.beat++];this.state=structuredClone(this.state);
   this.state.units.find(a=>a.id===hit.target).hp=hit.hp_after;
   this.contact({...hit,actor:e.actor});
   if(e.beat<e.beats.length)this.change(this.state,e,false);
  }
  if(!e.applied&&e.age>=e.impact){
   e.applied=true;this.state=e.state;if(!e.beats.length)this.contact(e);
   this.change(this.state,e,true);
  }
  if(e.age>=e.len)this.next();
 }
 positions(){
  const e=this.current,ps=structuredClone(this.home);
  if(!e||this.fx.reduced)return ps;
  if(e.attack&&e.actor==='garrick')ps.garrick=this.allies.garrickTravel(e.age,ps.garrick,{...ps[e.target],x:ps[e.target].x-(e.target==='boss'?72:0)});
  else if(e.melee){
   const p=ps[e.actor],v=ps[e.target],s=e.actor==='boss'?this.bossSize()/410:this.heroSize()/260;
   const t=ease(e.age/e.lead)*(1-ease((e.age-e.len+e.tail)/e.tail));
   p.x+=t*(v.x+(e.pack.reach||140)*s-p.x);p.y+=t*(v.y-p.y);
  }
  return ps;
 }
 pose(u){
  const e=this.current,r=this.reactions[u.id],age=this.clock-(r?.at??-10000);
  if(e?.actor===u.id&&e.type==='transform')return {mode:'transform',age:e.age};
  if(!u.hp)return {mode:'defeat',age};
  if(e?.actor===u.id){
   const travel=e.melee&&u.id!=='garrick'&&(e.age<e.lead||e.age>e.len-e.tail);
   return {mode:travel?'motion':e.mode,age:u.id==='garrick'?e.age:Math.max(0,e.age-e.lead)};
  }
  if(age<650)return {mode:r.mode,age};
  if(this.state.winner&&(this.state.winner==='heroes')===!!u.character)return {mode:'victory',age:this.clock};
  return {mode:'idle',age:this.clock};
 }
 ally(u,p,mode,t){
  const c=this.c,a=this.allies,e=this.current;
  if(u.id==='jessie'){
   JessieCombat.draw(c,{packs:jessie,images:this.images,mode,age:t,clock:this.clock,p,variant:e?.variant||0,counter:e?.counter,reduced:this.fx.reduced});
  }else if(u.id==='garrick'){
   if(mode==='attack'){const z=a.garrickAttackPose(t);a.garrick(z.mode,z.f,p)}
   else a.garrick(mode,mode==='idle'?[0,1,2,1,0,5,4,5][floor(t/350)%8]:mode==='guard'?1:Math.min(3,floor(t/190)),p);
  }else{
   a.zFrame(mode==='guard'?'parry':mode,mode==='attack'?a.zAttack(t):mode==='idle'?[0,1,2,1,0,3,4,3][floor(t/300)%8]:mode==='guard'?2:Math.min(5,floor(t/155)),p);
  }
 }
 draw(){
  if(!this.ready)return;
  if(this.mobile!==(innerWidth<=760&&innerHeight>500))this.layout();
  const c=this.c,W=this.canvas.width,H=this.canvas.height,ps=this.positions(),e=this.current;
  const b=this.state.units.find(u=>u.id==='boss'),phase=this.state.phase,transform=e?.type==='transform'?e.age/e.len:0;
  c.save();c.translate(...this.fx.camera(this.clock));
  const paint=ph=>{
   const bg=this.images.get(this.template.backgrounds?.[ph]||this.template.background);
   const s=Math.max(W/bg.width,H/bg.height),w=bg.width*s,h=bg.height*s;
   c.drawImage(bg,(W-w)/2,0,w,h);return {x:(W-w)/2,w,h};
  };
  const map=paint(transform?1:phase);
  if(this.id==='vareth'){
   VarethFX.background(c,this.clock,W,H,{enabled:true,reduced:this.fx.reduced,phase,map:{x:map.x,y:0,width:map.w,height:map.h}},b);
   VarethFX.aura(c,ps.boss,this.bossSize(),b,this.clock,true,this.fx.reduced,phase,transform);
  }else if(this.id==='eirwen'){
   if(transform){c.save();c.globalAlpha=ease((transform-.25)/.5);paint(2);c.restore()}
   EirwenFX.back(this,c,ps,b,e,map);
  }else this.mordaneFX.background(e);
  JessieCombat.backdrop(c,e,e?.age||0,W,H,!this.fx.reduced);
  const order=[...this.state.units].sort((a,b)=>ps[a.id].y-ps[b.id].y);
  if(e?.attack)order.push(...order.splice(order.findIndex(u=>u.id===e.actor),1));
  for(const u of order){
   const p=ps[u.id],pose=this.pose(u);
   c.save();
   if(!u.hp&&pose.mode!=='transform')c.globalAlpha=.52;
   c.fillStyle='#06101855';c.beginPath();c.ellipse(p.x,p.groundY??p.y,u.id==='boss'?108:44,12,0,0,7);c.fill();
   if(u.character){
    c.translate(p.x,p.y);c.scale(this.heroSize()/230,this.heroSize()/230);c.translate(-p.x,-p.y);
    this.ally(u,p,pose.mode,pose.age);
   }else if(u.id==='boss'&&this.id==='vareth')VarethFX.sprite(c,this,u,p,pose);
   else{
    const pack=this.pack(u.id,pose.mode),[w,h]=pack.cell,[ax,ay]=pack.anchor;
    const s=u.minion?this.heroSize()/260:this.bossSize()/410;
    const f=frame(pack,pose.age,['idle','motion'].includes(pose.mode));
    c.drawImage(this.images.get(pack.src),f*w,0,w,h,p.x-ax*s,p.y-ay*s,w*s,h*s);
   }
   c.restore();
  }
  if(!this.fx.reduced&&e?.beats.length)JessieCombat.effects(c,e,e.age,{...ps,boss:{x:ps.boss.x-90,y:ps.boss.y-85}},this.heroSize()/230,false);
  if(e?.actor==='zoe'&&e.attack&&e.age>920&&e.age<1040){
   const p=ps.zoe,v=ps[e.target],q=(e.age-920)/120;
   c.drawImage(this.imgs.zprojectile,p.x+65+(v.x-p.x-130)*q,p.y-165+(v.y-p.y)*q,76,34);
  }
  if(this.id==='vareth')VarethFX.draw(c,this,ps,b);
  if(this.id==='eirwen')EirwenFX.front(this,c,ps,b,e);
  this.mordaneFX?.front(e,ps);
  for(const u of this.state.units.filter(u=>u.id!=='boss'&&u.hp)){
   const p=ps[u.id];c.font='bold '+(this.mobile?25:17)+'px system-ui';c.textAlign='center';c.lineWidth=4;
   c.strokeStyle='#07111e';c.fillStyle=u.minion?'#ffc69b':u.id==='jessie'?'#ffe3a3':'#f4efdf';
   const label=u.minion?u.name+' · '+u.hp:u.name;
   c.strokeText(label,p.x,p.y+29);c.fillText(label,p.x,p.y+29);
  }
  this.fx.front(c,this.clock);c.restore();this.fx.screen(c,this.clock);
 }
 tick(now){
  requestAnimationFrame(this.tick);
  const dt=Math.min(90,now-(this.last||now));this.last=now;
  if(!this.ready||this.paused||document.hidden)return;
  this.advance(dt*this.speed);this.draw();
 }
}
const {floor}=Math;
window.RaidScene=RaidScene;
})();
