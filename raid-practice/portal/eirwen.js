/* The Frozen Citadel. All spell positions follow the active raid layout. */
(() => {
 'use strict';
 const tau=2*Math.PI, clamp=v=>Math.max(0,Math.min(1,v)), mix=(a,b,t)=>a+(b-a)*t;
 function glow(c,x,y,r,color,alpha){
  c.save();c.globalAlpha*=clamp(alpha);c.globalCompositeOperation='lighter';
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
 }
 function polygon(c,color,...coords){
  c.fillStyle=color;c.beginPath();c.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
  c.closePath();c.fill();
 }
 function shard(c,x,y,size,angle=0,wide=.27){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size*wide,size);
  polygon(c,'#80bfff',0,-1,1,0,0,.42,-1,0);
  polygon(c,'#d2fdff',0,-1,.05,.08,-1,0);
  polygon(c,'#3674da',.05,.08,1,0,0,.42);
  polygon(c,'#fff',0,-1,-.67,-.06,-1,0);
  c.restore();
 }
 function glyph(c,x,y,r,rotation){
  c.save();c.translate(x,y);c.rotate(rotation);c.strokeStyle='#d5fcff';c.lineWidth=Math.max(1,r*.09);
  c.beginPath();
  for(let i=0;i<6;i++){
   c.rotate(tau/6);c.moveTo(0,0);c.lineTo(0,r);
   c.moveTo(-r*.25,r*.8);c.lineTo(0,r*.52);c.lineTo(r*.25,r*.8);
  }
  c.stroke();c.restore();
 }
 function ring(c,x,y,r,t,alpha){
  c.save();c.translate(x,y);c.scale(1,.21);c.rotate(t);c.globalAlpha*=alpha;
  c.lineWidth=2;c.strokeStyle='#b5edff';
  for(const k of [1,.9,.62]){c.beginPath();c.arc(0,0,r*k,0,tau);c.stroke();}
  for(let j=0;j<12;j++){
   c.rotate(tau/12);c.beginPath();c.moveTo(0,r);c.lineTo(r*.32,r*.54);c.lineTo(0,r*.62);c.stroke();
   polygon(c,'#fff',0,r*1.12,3,r*.94,0,r*.82,-3,r*.94);
  }c.restore();
 }
 function snow(c,t,n,depth,wind){
  const {width:w,height:h}=c.canvas;
  c.save();c.fillStyle='#d7faff';
  for(let i=0;i<n;i++){
   const z=((i*53)%97)/97;
   const y=(i*67.81+t*(37+z*51)*depth)%(h+48)-24;
   const x=(i*253.32+t*(27+z*56)*depth*wind+Math.sin(i+t)*18+50)%(w+60)-30;
   c.globalAlpha=.22+.46*z;
   c.beginPath();c.ellipse(x,y,(.6+z)*depth,(.7+z)*depth*wind,-.85,0,tau);c.fill();
  }c.restore();
 }
 function back(s,c,ps,b,e,bg){
  if(!s.fx.enabled)return;
  const p=ps.boss, t=s.fx.reduced?0:s.clock/1000,storm=s.state.phase===2;
  const ice=storm?'#927cff':'#4ce3ff';
  glow(c,bg.x+bg.w*.453,bg.h*.085,128,ice,.16+.05*Math.sin(t*1.5));
  for(const u of [.373,.628]){
   const x=bg.x+bg.w*u, y=bg.h*.54;
   glow(c,x,y,65+5*Math.sin(7*t+u*9),storm?'#92ccff':'#ff9a42',.52+.14*Math.sin(12*t+u*5));
   for(let i=0;i<9;i++){
    const a=(i/9+t*.48)%1;
    glow(c,x+Math.sin(9*a+i)*10,y-a*64,4,storm?'#c7ecff':'#ffce89',1-a);
   }
  }
  snow(c,t,s.fx.reduced?24:storm?172:95,1,storm?2.35:.95);
  if(b.hp>0){
   glow(c,p.x,p.y-158,225,ice,.21+.05*Math.sin(2*t));
   ring(c,p.x,p.groundY??p.y,storm?159:134,-t*.23,.58);
   if(storm)for(let i=0;i<7;i++){
    const a=i*tau/7+t*.21;
    const x=p.x+Math.cos(a)*183,y=p.y-176+Math.sin(a)*153;
    glow(c,x,y,28,ice,.32);shard(c,x,y,17+Math.cos(a)*4,Math.sin(a)*.35);
   }
  }
 }
 function shatter(c,x,y,t,scale){
  if(t<0||t>=1)return;
  c.save();c.globalAlpha*=1-t*t;
  glow(c,x,y,scale*(90+88*t),'#5ddaff',1-t);
  for(let i=0;i<26;i++){
   const a=i*2.4,dist=(32+i%9*13)*Math.sqrt(t)*scale;
   shard(c,x+Math.cos(a)*dist,y+Math.sin(a)*dist+45*t*t,scale*(3+i%7),a+t*5);
  }c.restore();
 }
 function spell(c,e,p,v,z){
  const t=e.age, land=e.impact, u=clamp((t-e.release)/(land-e.release));
  const [ax,ay]=e.pack.anchor,[ex,ey]=e.pack.emitters[2];
  const x=p.x+(ex-ax)*z,y=p.y+(ey-ay)*z;
  const tx=v.x,ty=v.y-105;
  if(t<e.release){
   glow(c,p.x-82*z,p.y-245*z,75,'#66cbff',t/e.release*.95);
   return;
  }
  if(e.type==='frostbite'){
   glow(c,x,y,90,'#cbfaff',1-u);
   if(u<1)for(let i=0;i<16;i++){
    const q=clamp(u*1.36-i*.026);
    const gx=mix(x,tx,q),gy=mix(y,ty,q)+Math.sin(q*7+i*.27)*24;
    glow(c,gx,gy,14,'#66cdff',.53);
    if(i%3===0)shard(c,gx,gy,6,4*q);
   }
   ring(c,tx,v.y,115,.003*t,.85);
   glow(c,tx,ty,164,'#59c4ff',.52);
   glyph(c,tx,ty,82+45*(1-u),u*tau/6);
   shatter(c,tx,ty,(t-land)/500,1.4);
  }else if(e.variant){
   const k=clamp((t-land+135)/150),fade=clamp((e.len-t)/180);
   ring(c,tx,v.y,90*u,t*.004,fade);
   c.save();c.globalAlpha=fade*.79;
   for(let i=-2;i<=2;i++){
    const d=clamp(k-.11*Math.abs(i));
    const h=(150-36*Math.abs(i))*d;
    if(d>0)shard(c,tx+26*i,v.y-.40*h,h,i*.19,.16);
   }c.restore();
   glow(c,tx,v.y-21,118,'#72efff',fade*u*.69);
   shatter(c,tx,ty,(t-land)/350,1.2);
  }else{
   if(u<1){
    const bx=mix(x,tx,u),by=mix(y,ty,u)-Math.sin(u*Math.PI)*42;
    for(let i=1;i<=12;i++){
     const a=Math.max(0,u-i*.013);
     glow(c,mix(x,tx,a),mix(y,ty,a)-Math.sin(a*Math.PI)*42,31-i,'#36abff',.58-i*.043);
    }
    glow(c,bx,by,60,'#b5faff',.85);
    shard(c,bx,by,73,Math.atan2(ty-y-Math.cos(Math.PI*u)*132,tx-x)+Math.PI/2,.16);
   }
   shatter(c,tx,ty,(t-land)/350,1);
  }
 }
 function front(s,c,ps,b,e){
  const p=ps.boss,t=s.fx.reduced?0:s.clock*.001,z=s.bossSize()/410,storm=s.state.phase===2;
  const f=b.frostbite,v=f&&ps[f.id];
  if(v&&b.hp>0&&s.state.units.some(u=>u.id===f.id&&u.hp>0)){
   const y=v.y-s.heroSize()*1.22;
   c.save();c.globalAlpha=.75;ring(c,v.x,v.y,67,.25*t,.8);
   for(const i of [-2,-1,1,2])shard(c,v.x+i*24,v.y-10,28+12*Math.abs(i)+3*Math.sin(t+i),i*.14);
   c.restore();glow(c,v.x,y,36,'#37caff',.62);
   c.save();c.fillStyle='#07213bc9';c.strokeStyle='#80e5ff';c.lineWidth=1.5;
   c.beginPath();c.arc(v.x,y,22,0,tau);c.fill();c.stroke();c.restore();
   glyph(c,v.x,y,17,t*.32);
  }
  if(!s.fx.enabled)return;
  if(b.hp>0&&s.pose(b).mode==='idle'){
   const x=p.x-(storm?89:81)*z,y=p.y-((storm?283:263)+5*Math.sin(t*2.2))*z;
   glow(c,x,y,50,'#59eaff',.77);shard(c,x,y,22*z,.15*Math.sin(t),.46);
  }
  if(e?.actor==='boss'&&e.type==='transform'){
   const u=e.age/e.len,x=p.x,y=p.y-177;
   glow(c,x,y,430,'#75ccff',Math.sin(Math.PI*u)**3*.75);
   if(!s.fx.reduced){
    shatter(c,x,y,(u-.47)*2,3);
    for(let i=0;i<22;i++){
     const a=i*2.4+u*4,r=110+(i%7)*22;
     shard(c,x+Math.cos(a)*r,p.y-((i*.28+u)%1)*430,15*Math.sin(Math.PI*u)+.1,u*5);
    }
   }
  }
  if(e?.actor==='boss'&&ps[e.target]&&(e.type==='frostbite'||e.attack))
   spell(c,e,p,ps[e.target],z);
  if(!s.fx.reduced)snow(c,t,storm?32:18,1.7,storm?2:1);
 }
 function chime(audio,e,contact=false){
  const ctx=audio?.context;
  if(!audio?.enabled||ctx?.state!=='running'||document.hidden)return;
  const base=contact?145:e.type==='frostbite'?466:e.variant?392:659;
  [1,1.5,2.02,3.01].forEach((ratio,i)=>{
   const tone=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+i*.032;
   tone.frequency.setValueAtTime(base*ratio,start);
   if(contact)tone.frequency.exponentialRampToValueAtTime(52*ratio,start+.16);
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.exponentialRampToValueAtTime((contact ? .115 : .047)/(1+i),start+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,start+.57);
   const level=ctx.createGain();level.gain.value=audio.level;
   tone.connect(gain).connect(level).connect(ctx.destination);
   tone.soundGain=level;tone.clipGain=1;audio.voices.add(tone);
   tone.onended=()=>{audio.voices.delete(tone);tone.disconnect();gain.disconnect();level.disconnect();};
   tone.start(start);tone.stop(start+.6);
  });
  return true;
 }
 window.EirwenFX={back,front,chime};
})();
