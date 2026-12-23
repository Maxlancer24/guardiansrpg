/* Original guardiansrpg.com duel choreography, driven only by recorded results. */
(() => {
 'use strict';
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
 const is=u=>u?.visual?.kind==='character'&&u.visual.id==='jessie';
 function timeline(events,unit){
  const out=[];let special=null,after=[];
  const flush=()=>{if(special)out.push(special,...after);special=null;after=[];};
  for(const e of events){
   if(e.type==='action'){
    flush();
    if(e.action==='NPC_SKILL'&&is(unit(e.actor)))special={type:'jessie-special',actor:e.actor,target:e.target,hits:[]};
    continue;
   }
   if(e.type==='skill-effect'&&e.kind==='activation'&&e.effect==='jessie_two_problems'&&is(unit(e.actor))){
    if(special?.actor!==e.actor||special.hits.length){flush();special={type:'jessie-special',actor:e.actor,target:null,hits:[]};}
    continue;
   }
   if(special){
    if(e.type==='attack'&&e.actor===special.actor&&!e.counter&&special.hits.length<2){
     special.target??=e.target;special.hits.push(e);continue;
    }
    if(e.type==='status'||e.type==='skill-effect'&&e.kind!=='activation'){after.push(e);continue;}
    flush();
   }
   out.push(e);
  }
  flush();return out;
 }
 function split(hit,first,last){
  const n=Math.floor(hit.amount/2),hp=Number.isFinite(hit.hp_after)?hit.hp_after:undefined;
  return [{...hit,at:first,amount:n,hp_after:hp===undefined?undefined:hp+hit.amount-n},
          {...hit,at:last,amount:hit.amount-n,hp_after:hp}];
 }
 function beats(e){
  if(e.type==='jessie-special'){
   const hp={},final={};
   for(const h of e.hits)if(Number.isFinite(h.hp_after)){hp[h.target]??=h.hp_before??h.hp_after+h.amount;final[h.target]=h.hp_after;}
   const result=e.hits.flatMap((h,i)=>split(h,2240+i*650,4140)).sort((a,b)=>a.at-b.at);
   for(const b of result)if(hp[b.target]!==undefined)b.hp_after=hp[b.target]=Math.max(0,hp[b.target]-b.amount);
   // Revives/absorption can make damage differ from net HP loss. The last beat
   // for each target always lands on the recorded value, including those cases.
   for(const [target,value]of Object.entries(final))result.findLast(b=>b.target===target).hp_after=value;
   return result;
  }
  return e.counter?[{...e,at:505}]:split(e,1980,2280);
 }
 function draw(c,{packs,images,mode,age,clock,p,left,variant=0,counter=false,reduced=false,contact=Infinity}){
  if(mode==='attack')mode=counter?'counter':variant?'attack_alt':'attack';
  if(mode==='idle'&&!reduced&&clock%4800>4650)mode='blink';
  const pack=packs[mode]||packs.idle;
  let time=reduced?(mode==='defeat'?Infinity:0):age;
  const loop=['idle','guard','rest','victory'].includes(mode);
  let f=GuardianAnimation.frame(pack,time,loop);
  if(mode==='guard'&&contact<360)f=contact<180?3:4;
  const [w,h]=pack.cell,[ax,ay]=pack.anchor,s=214/260;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(left){c.translate(p.x*2,0);c.scale(-1,1);}
  c.drawImage(images.get(pack.file),f*w,0,w,h,p.x-ax*s,p.y-ay*s,w*s,h*s);c.restore();
 }
 function backdrop(c,e,age,width,height,enabled){
  if(!enabled||e?.type!=='jessie-special')return;
  const fade=ease(age/400)*(1-ease((age-4540)/550));
  c.save();c.fillStyle=`rgba(2,7,17,${.72*fade})`;c.fillRect(0,0,width,height);
  c.fillStyle=`rgba(2,5,11,${.92*fade})`;c.fillRect(0,0,width,25);c.fillRect(0,height-25,width,25);c.restore();
 }
 function effects(c,e,age,ps,scale,left){
  if(!e?.beats||!ps[e.actor])return;
  const p=ps[e.actor],special=e.type==='jessie-special',dir=left?-1:1;
  const muzzle=tip=>({x:p.x+dir*(tip[0]-225)*.46*scale,y:p.y+(tip[1]-525)*.46*scale});
  if(special){
   const charge=ease((age-3490)/580)*(1-ease((age-4140)/240));
   for(const tip of [[463,158],[435,201]]){
    const m=muzzle(tip);c.save();c.globalAlpha=charge;c.fillStyle='#98ffe7';
    for(let i=0;i<10;i++){const a=i*2.4+age*.004,r=(10+55*(1-charge))*scale;c.beginPath();c.arc(m.x+Math.cos(a)*r,m.y+Math.sin(a)*r,1.8*scale,0,7);c.fill();}c.restore();
   }
  }
  e.beats.forEach((b,i)=>{
   const t=age-b.at,q=ps[b.target];if(t<0||t>400||!q)return;
   const tip=special?(b.at===4140?(i%2?[435,201]:[463,158]):i===0?[485,150]:[435,201]):e.variant?[438,102]:[432,155],m=muzzle(tip);
   const end={x:q.x,y:q.y-135*scale},k=clamp(t/90),tail=clamp((t-75)/180);
   c.save();c.globalAlpha=1-tail;
   for(const [w,color]of [[special?10:5,'#66e6ce55'],[special?4:2,'#ffcc77'],[1,'#fff5df']]){
    c.strokeStyle=color;c.lineWidth=w*scale;c.beginPath();c.moveTo(m.x+(end.x-m.x)*tail,m.y+(end.y-m.y)*tail);c.lineTo(m.x+(end.x-m.x)*k,m.y+(end.y-m.y)*k);c.stroke();
   }
   if(t<100){c.fillStyle='#fff0b5';c.shadowColor='#ffc66f';c.shadowBlur=20*scale;c.beginPath();c.arc(m.x,m.y,(8+8*Math.sin(t/100*Math.PI))*scale,0,7);c.fill();}
   c.restore();
  });
 }
 globalThis.JessieCombat={is,timeline,beats,draw,backdrop,effects};
})();
