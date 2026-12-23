/* Same encounter music as combat_web/music.js. Stream only the selected
   track. Short weapon cues are decoded once, before their animation markers. */
(()=>{
'use strict';
const root='/raid-practice/audio/',battle='/assets/demo-battle/audio-v1/',art='/raid-practice/art/';
const music={vareth:'vareth-demonic',eirwen:'battle-bloody-crescent',mordane:'the-last-judgement'};
const shared={shot:battle+'shot.wav',parry:battle+'parry.wav',axe:battle+'axe.wav',
 'garrick-swing':root+'garrick-swing.wav','garrick-hit':root+'garrick-hit.wav',
 'zoe-throw':root+'zoe-throw.wav','zoe-hit':root+'zoe-hit.wav'};
const bossClips={vareth:{breath:art+'vareth/vareth-ashen-breath-v1.wav',fire:art+'vareth/vareth-fireball-v1.wav',impact:art+'vareth/vareth-impact.wav'},
 mordane:{fleet:art+'mordane/fleet-broadside.wav'}};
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
 cue(key,rate=1){
  const c=this.context,clip=this.buffers.get(key);
  if(!this.enabled||document.hidden||!clip||c.state!=='running')return;
  const v=c.createBufferSource(),gain=c.createGain();
  v.buffer=clip;v.playbackRate.value=rate;
  gain.gain.value=({'garrick-swing':.47,'garrick-hit':.84,'zoe-throw':.40,'zoe-hit':.74})[key]??.64;
  v.connect(gain).connect(this.bus);
  this.voices.add(v);v.onended=()=>{this.voices.delete(v);gain.disconnect()};v.start();
 }
 quiet(){for(const voice of this.voices)voice.stop();this.voices.clear()}
 pause(){this.track.pause();this.quiet()}
 stop(){this.active=null;this.pause();this.track.removeAttribute('src');this.track.load()}
}
window.RaidMixer=RaidMixer;
})();
