/* Same encounter music as combat_web/music.js. Stream only the selected
   track. Short weapon cues are decoded once, before their animation markers. */
(()=>{
'use strict';
const root='/raid-practice/audio/',battle='/assets/demo-battle/audio-v1/';
const music={vareth:'vareth-demonic',eirwen:'battle-bloody-crescent',mordane:'the-last-judgement'};
const shared={shot:battle+'shot.wav',parry:battle+'parry.wav',
 'garrick-swing':root+'garrick-swing.wav','garrick-hit':root+'garrick-hit.wav',
 'zoe-throw':root+'zoe-throw.wav','zoe-hit':root+'zoe-hit.wav'};
// Each row is anticipation, release (or swing), and contact. Melee has
// no release marker, so its second cue counts back from visual impact.
const attacks={
 vareth:{attack:['inhale','fireball','flare'],attack2:['snarl','inferno','scorch']},
 eirwen:{attack:['crystal','lance','shatter'],attack2:['crystal','rumble','spires'],special:['crystal','frostwind','freeze']},
 mordane:{attack:[null,'sabre','cut'],attack2:[null,'chain','anchor'],special:[null,'broadside','blast'],
  henry:[null,'sabre','hook'],morgan:[null,'chain','shield']}
};
const bossClips=Object.fromEntries(Object.entries(attacks).map(([boss,rows])=>[boss,
 Object.fromEntries(Object.values(rows).flat().filter(Boolean).map(key=>[key,root+'boss/'+key+'.wav']))]));
const trims={'garrick-swing':.47,'garrick-hit':.84,'zoe-throw':.40,'zoe-hit':.74,
 inhale:.31,snarl:.46,fireball:.52,inferno:.64,flare:.78,scorch:.86,crystal:.28,lance:.46,rumble:.47,
 frostwind:.43,shatter:.73,spires:.73,freeze:.70,sabre:.39,chain:.48,cut:.74,anchor:.83,
 broadside:.62,blast:.83,hook:.58,shield:.68};
function saved(key,fallback){
 try{const v=localStorage.getItem('raid-practice-'+key);if(v!==null&&Number.isFinite(+v))return Math.max(0,Math.min(1,+v))}catch{}
 return fallback;
}
class RaidMixer{
 constructor(fx){
  this.fx=fx;fx.soundPlayer=this;
  this.level=saved('effects',.5);this.music=saved('music',.12);
  this.track=new Audio();this.track.loop=true;this.track.preload='none';
  this.buffers=new Map();this.pending=new Set();this.voices=new Set();
  document.addEventListener('visibilitychange',()=>this.sync());
  window.addEventListener('pagehide',()=>this.pause());
  window.addEventListener('pageshow',()=>this.sync());
 }
 get enabled(){return this.level>0&&!!this.active&&!this.paused}
 unlock(){
  if(!this.context){
   try{
    const c=this.context=new (window.AudioContext||window.webkitAudioContext)();
    this.bus=c.createGain();this.bus.connect(c.destination);
    this.bgm=c.createGain();this.bgm.gain.value=0;c.createMediaElementSource(this.track).connect(this.bgm).connect(c.destination);
   }catch{this.bgm=null}
  }
  this.context?.resume().catch(()=>{});
 }
 start(id){
  this.stop();this.active=id;this.paused=false;
  this.track.src=root+music[id]+'.mp3';
  this.unlock();this.sync();
 }
 adjust(key,value){
  if(key==='music')this.music=value;
  else this.level=value;
  try{localStorage.setItem('raid-practice-'+key,String(value))}catch{}
  this.unlock();this.sync();
 }
 sync(){
  if(!this.active||this.paused||document.hidden){this.pause();return}
  if(this.bgm)this.bgm.gain.setTargetAtTime(this.music,this.context.currentTime,.012);
  else this.track.volume=this.music;
  if(this.music&&this.track.paused)this.track.play().catch(()=>{});
  if(!this.music)this.track.pause();
  if(this.bus)this.bus.gain.setTargetAtTime(this.level,this.context.currentTime,.012);
  if(!this.enabled){this.quiet();return}
  for(const [key,url] of Object.entries({...shared,...bossClips[this.active]}))this.prepare(key,url);
 }
 async prepare(key,url){
  if(!this.context||this.buffers.has(key)||this.pending.has(key))return;
  this.pending.add(key);
  try{
   const res=await fetch(url);
   if(res.ok)this.buffers.set(key,await this.context.decodeAudioData(await res.arrayBuffer()));
  }catch{}finally{this.pending.delete(key)}
 }
 cue(key,rate=1,volume=1,pan=0){
  const c=this.context,clip=this.buffers.get(key);
  if(!this.enabled||document.hidden||!clip||c.state!=='running')return;
  const v=c.createBufferSource(),gain=c.createGain();
  v.buffer=clip;v.playbackRate.value=rate;
  gain.gain.value=(trims[key]??.64)*volume;
  v.connect(gain);
  if(pan&&c.createStereoPanner){
   const p=c.createStereoPanner();p.pan.value=pan;gain.connect(p).connect(this.bus);
  }else gain.connect(this.bus);
  this.voices.add(v);v.onended=()=>{this.voices.delete(v);gain.disconnect()};v.start();
  return seconds=>{
   if(!this.voices.has(v))return;
   const now=c.currentTime;
   gain.gain.setValueAtTime(gain.gain.value,now);
   gain.gain.linearRampToValueAtTime(0,now+seconds);v.stop(now+seconds);
  };
 }
 // Follow the same clock as the sprites. Never queue a delayed impact with
 // a wall-clock timer. A pause, skip or mid-flight speed change must not drift.
 attack(e,phase,speed,pan){
  if(!e.attack&&e.type!=='frostbite')return;
  const row=attacks[this.active]?.[e.actor==='boss'?e.mode:e.actor];
  if(!row)return;
  const [charge,launch,hit]=row;
  const start=e.release??(e.impact-(launch==='chain'?305:190));
  const stage=e.age>=e.impact?2:e.age>=start?1:0;
  if(stage===e.audioStage)return;
  e.audioStage=stage;
  // Shorten the trailing sound at the next marker without pitching up
  // the whole attack at 2x or 4x. Keep the breath audible through contact.
  e.fadeCue?.((launch==='inferno'&&stage===2?.26:.085)/Math.sqrt(speed));
  const pitch=(phase===2?.92:1)*(e.actor==='henry'?1.34:e.actor==='morgan'?1.18:1);
  if(stage===0){
   if(charge)e.fadeCue=this.cue(charge,pitch,1,.30);
  }else if(stage===1){
   e.fadeCue=this.cue(launch,pitch*(speed===4?1.09:1),1,e.melee?pan*.5:.19);
  }else{
   if(e.outcome==='dodge')return;
   const blocked=e.outcome==='parry',braced=e.outcome==='braced';
   if(blocked||braced||e.outcome==='guard-break')this.cue('parry',blocked?1:.86,blocked?1:.61,pan);
   if(blocked&&e.melee)return;
   const power=blocked?.28:braced?.54:e.outcome==='critical'?1.15:1;
   this.fadeHit?.(.035);
   this.fadeHit=this.cue(hit,pitch,power,pan);
  }
 }
 quiet(){for(const voice of this.voices)voice.stop();this.voices.clear()}
 pause(){this.track.pause();this.quiet()}
 stop(){this.active=null;this.pause();this.track.removeAttribute('src');this.track.load()}
}
window.RaidMixer=RaidMixer;
})();
